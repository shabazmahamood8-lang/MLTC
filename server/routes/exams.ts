import { Router } from 'express';
import { z } from 'zod';
import { db, withTransactionLock } from '../db/store.ts';
import { requireAuth, requireRoles } from '../middleware/auth.ts';
import { safeErrorMessage } from '../middleware/security.ts';
import { logAudit } from '../services/auditService.ts';
import type { QuestionDoc } from '../types/domain.ts';

const router = Router();

function gradeObjectiveQuestion(q: QuestionDoc, selected: string[]): number {
  if (q.type === 'short_answer') return 0;
  const expected = [...q.correctAnswers].map((s) => s.trim().toLowerCase()).sort();
  const actual = [...selected].map((s) => s.trim().toLowerCase()).sort();
  if (expected.length === 0 || expected.length !== actual.length) return 0;
  const allMatch = expected.every((val, idx) => val === actual[idx]);
  return allMatch ? q.marks : 0;
}

// Student: list exams for actively enrolled courses/batches
router.get('/student/board', requireAuth, async (req, res) => {
  const enrollments = await db.find('enrollments', {
    studentId: req.user!._id,
    status: { $in: ['active', 'completed'] },
  });
  const batchIds = new Set(enrollments.map((e) => e.batchId));
  const exams = await db.find('exams', { status: 'published' }, { sort: { examDate: 1 } });
  const myExams = exams.filter((ex) => batchIds.has(ex.batchId));

  const courses = await db.find('courses', {});
  const batches = await db.find('batches', {});
  const attempts = await db.find('examAttempts', { studentId: req.user!._id });
  const results = await db.find('examResults', { studentId: req.user!._id, published: true });

  const courseMap = new Map(courses.map((c) => [c._id, c.title]));
  const batchMap = new Map(batches.map((b) => [b._id, b.name]));

  res.json({
    exams: myExams.map((ex) => {
      const exAttempts = attempts.filter((a) => a.examId === ex._id);
      const publishedResult = results.find((r) => r.examId === ex._id) || null;
      return {
        ...ex,
        courseTitle: courseMap.get(ex.courseId) || '',
        batchName: batchMap.get(ex.batchId) || '',
        attemptsUsed: exAttempts.length,
        activeAttempt: exAttempts.find((a) => a.status === 'in_progress') || null,
        publishedResult,
      };
    }),
    results: results.map((r) => ({
      ...r,
      courseTitle: courseMap.get(r.courseId) || '',
      examTitle: exams.find((e) => e._id === r.examId)?.title || 'Exam',
    })),
  });
});

// Student: start or resume an exam attempt
router.post('/:id/start', requireAuth, async (req, res) => {
  try {
    const exam = await db.findById('exams', req.params.id);
    if (!exam || exam.status !== 'published') {
      return res.status(404).json({ error: 'Exam not found or not published.' });
    }
    const enrollment = await db.findOne('enrollments', {
      studentId: req.user!._id,
      batchId: exam.batchId,
      status: { $in: ['active', 'completed'] },
    });
    if (!enrollment) {
      return res.status(403).json({ error: 'You are not enrolled in the batch assigned to this exam.' });
    }

    const result = await withTransactionLock(async () => {
      const attempts = await db.find('examAttempts', { examId: exam._id, studentId: req.user!._id });
      const inProgress = attempts.find((a) => a.status === 'in_progress');
      if (inProgress) {
        if (new Date(inProgress.expiresAt).getTime() + 30_000 < Date.now()) {
          await db.updateById('examAttempts', inProgress._id, {
            status: 'auto_submitted',
            submittedAt: new Date().toISOString(),
          });
        } else {
          return { attempt: inProgress };
        }
      }

      const refreshedAttempts = await db.find('examAttempts', { examId: exam._id, studentId: req.user!._id });
      if (refreshedAttempts.length >= exam.maxAttempts) {
        return { error: `Maximum allowed attempts (${exam.maxAttempts}) reached for this exam.` };
      }

      const startedAt = new Date();
      const expiresAt = new Date(startedAt.getTime() + exam.durationMinutes * 60_000);
      const attempt = await db.create('examAttempts', {
        examId: exam._id,
        studentId: req.user!._id,
        attemptNumber: refreshedAttempts.length + 1,
        startedAt: startedAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        status: 'in_progress',
      });
      return { attempt };
    });

    if ('error' in result) {
      return res.status(403).json({ error: result.error });
    }

    const questions = await db.find('questions', { examId: exam._id }, { sort: { order: 1 } });
    const savedAnswers = await db.find('examAnswers', { attemptId: result.attempt._id });

    // Never expose correctAnswers to student!
    const safeQuestions = questions.map((q) => ({
      _id: q._id,
      order: q.order,
      type: q.type,
      prompt: q.prompt,
      options: q.options,
      marks: q.marks,
    }));

    return res.json({
      exam,
      attempt: result.attempt,
      questions: safeQuestions,
      savedAnswers,
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

const saveAnswerSchema = z.object({
  questionId: z.string().min(1),
  selectedAnswers: z.array(z.string()).default([]),
  shortAnswerText: z.string().max(4000).optional(),
});

router.post('/attempts/:attemptId/answer', requireAuth, async (req, res) => {
  const attempt = await db.findById('examAttempts', req.params.attemptId);
  if (!attempt || attempt.studentId !== req.user!._id) {
    return res.status(404).json({ error: 'Exam attempt not found.' });
  }
  if (attempt.status !== 'in_progress') {
    return res.status(400).json({ error: 'This exam attempt has already been submitted.' });
  }
  if (new Date(attempt.expiresAt).getTime() + 30_000 < Date.now()) {
    return res.status(400).json({ error: 'Exam time has expired.' });
  }
  const parsed = saveAnswerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid answer payload.' });
  }

  const existing = await db.findOne('examAnswers', {
    attemptId: attempt._id,
    questionId: parsed.data.questionId,
  });

  if (existing) {
    const updated = await db.updateById('examAnswers', existing._id, {
      selectedAnswers: parsed.data.selectedAnswers,
      shortAnswerText: parsed.data.shortAnswerText || '',
    });
    return res.json({ answer: updated });
  }

  const created = await db.create('examAnswers', {
    attemptId: attempt._id,
    examId: attempt.examId,
    questionId: parsed.data.questionId,
    studentId: req.user!._id,
    selectedAnswers: parsed.data.selectedAnswers,
    shortAnswerText: parsed.data.shortAnswerText || '',
    isGraded: false,
  });
  return res.json({ answer: created });
});

router.post('/attempts/:attemptId/submit', requireAuth, async (req, res) => {
  return withTransactionLock(async () => {
    const attempt = await db.findById('examAttempts', req.params.attemptId);
    if (!attempt || attempt.studentId !== req.user!._id) {
      return res.status(404).json({ error: 'Exam attempt not found.' });
    }
    if (attempt.status !== 'in_progress') {
      return res.status(409).json({ error: 'Exam attempt has already been submitted.' });
    }

    const exam = await db.findById('exams', attempt.examId);
    if (!exam) return res.status(404).json({ error: 'Exam not found.' });

    const isAutoExpired = new Date(attempt.expiresAt).getTime() + 30_000 < Date.now();
    const questions = await db.find('questions', { examId: exam._id });
    const answers = await db.find('examAnswers', { attemptId: attempt._id });
    const answerByQ = new Map(answers.map((a) => [a.questionId, a]));

    let obtainedMarks = 0;
    for (const q of questions) {
      const ans = answerByQ.get(q._id);
      if (q.type !== 'short_answer') {
        const awarded = ans ? gradeObjectiveQuestion(q, ans.selectedAnswers) : 0;
        obtainedMarks += awarded;
        if (ans) {
          await db.updateById('examAnswers', ans._id, {
            awardedMarks: awarded,
            isGraded: true,
          });
        }
      }
    }

    const totalMarks = exam.totalMarks || questions.reduce((s, q) => s + q.marks, 0) || 100;
    const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;

    await db.updateById('examAttempts', attempt._id, {
      status: isAutoExpired ? 'auto_submitted' : 'submitted',
      submittedAt: new Date().toISOString(),
    });

    const result = await db.create('examResults', {
      examId: exam._id,
      attemptId: attempt._id,
      studentId: req.user!._id,
      courseId: exam.courseId,
      totalMarks,
      obtainedMarks,
      percentage,
      passed: obtainedMarks >= exam.passingMarks,
      published: Boolean(exam.resultsPublished),
      ...(exam.resultsPublished ? { publishedAt: new Date().toISOString() } : {}),
    });

    return res.json({
      message: exam.resultsPublished
        ? 'Exam submitted and graded.'
        : 'Exam submitted successfully. Results will appear once published by your instructor.',
      attemptId: attempt._id,
      resultId: result._id,
    });
  });
});

// Admin & Mentor: Exam & Question CRUD
router.get('/manage', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  const exams = await db.find('exams', {}, { sort: { createdAt: -1 } });
  const courses = await db.find('courses', {});
  const batches = await db.find('batches', {});
  const questions = await db.find('questions', {});
  const courseMap = new Map(courses.map((c) => [c._id, c.title]));
  const batchMap = new Map(batches.map((b) => [b._id, b]));

  let visible = exams;
  if (req.user!.role === 'mentor') {
    const mentor = await db.findOne('mentors', { userId: req.user!._id });
    visible = exams.filter((ex) => {
      const batch = batchMap.get(ex.batchId);
      return mentor && (batch?.mentorId === mentor._id || mentor.assignedCourseIds.includes(ex.courseId));
    });
  }

  res.json({
    exams: visible.map((ex) => ({
      ...ex,
      courseTitle: courseMap.get(ex.courseId) || '',
      batchName: batchMap.get(ex.batchId)?.name || '',
      questionCount: questions.filter((q) => q.examId === ex._id).length,
    })),
  });
});

const createExamSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(1000).default(''),
  instructions: z.string().max(2000).default(''),
  courseId: z.string().min(1),
  batchId: z.string().min(1),
  examDate: z.string().min(4),
  startTime: z.string().min(2),
  endTime: z.string().min(2),
  durationMinutes: z.number().int().min(1),
  totalMarks: z.number().positive(),
  passingMarks: z.number().min(0),
  maxAttempts: z.number().int().min(1).default(1),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  questions: z
    .array(
      z.object({
        type: z.enum(['mcq_single', 'mcq_multi', 'true_false', 'short_answer']),
        prompt: z.string().min(2),
        options: z.array(z.string()).default([]),
        correctAnswers: z.array(z.string()).default([]),
        marks: z.number().positive(),
      })
    )
    .optional(),
});

router.post('/manage', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  try {
    const parsed = createExamSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid exam payload.' });
    }
    const { questions, ...examFields } = parsed.data;
    const exam = await db.create('exams', {
      ...examFields,
      resultsPublished: false,
      createdBy: req.user!._id,
    });
    if (questions && questions.length > 0) {
      let order = 1;
      for (const q of questions) {
        await db.create('questions', {
          examId: exam._id,
          order: order++,
          type: q.type,
          prompt: q.prompt,
          options: q.options,
          correctAnswers: q.correctAnswers,
          marks: q.marks,
        });
      }
    }
    await logAudit({
      actor: req.user,
      action: 'EXAM_CREATED',
      entityType: 'Exam',
      entityId: exam._id,
      summary: `Created exam "${exam.title}".`,
    });
    res.status(201).json({ exam });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.get('/manage/:id', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  const exam = await db.findById('exams', req.params.id);
  if (!exam) return res.status(404).json({ error: 'Exam not found.' });
  const questions = await db.find('questions', { examId: exam._id }, { sort: { order: 1 } });
  const results = await db.find('examResults', { examId: exam._id });
  const users = await db.find('users', {});
  const answers = await db.find('examAnswers', { examId: exam._id });
  const userMap = new Map(users.map((u) => [u._id, u]));

  res.json({
    exam,
    questions,
    results: results.map((r) => ({
      ...r,
      studentName: userMap.get(r.studentId)?.fullName || 'Student',
      studentEmail: userMap.get(r.studentId)?.email || '',
      answers: answers.filter((a) => a.attemptId === r.attemptId),
    })),
  });
});

router.patch('/manage/:id', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  const exam = await db.findById('exams', req.params.id);
  if (!exam) return res.status(404).json({ error: 'Exam not found.' });
  const { status, resultsPublished, title, durationMinutes, passingMarks } = req.body;
  const updates: Record<string, unknown> = {};
  if (status) updates.status = status;
  if (title) updates.title = title;
  if (durationMinutes) updates.durationMinutes = Number(durationMinutes);
  if (passingMarks !== undefined) updates.passingMarks = Number(passingMarks);

  if (typeof resultsPublished === 'boolean') {
    updates.resultsPublished = resultsPublished;
    if (resultsPublished) {
      updates.resultsPublishedAt = new Date().toISOString();
      await db.updateMany('examResults', { examId: exam._id }, {
        published: true,
        publishedAt: new Date().toISOString(),
      });
    } else {
      await db.updateMany('examResults', { examId: exam._id }, { published: false });
    }
  }

  const updated = await db.updateById('exams', exam._id, updates);
  res.json({ exam: updated });
});

router.delete('/manage/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const ok = await db.deleteById('exams', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Exam not found.' });
  await db.deleteMany('questions', { examId: req.params.id });
  res.json({ message: 'Exam deleted.' });
});

router.post('/results/:resultId/grade', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  const result = await db.findById('examResults', req.params.resultId);
  if (!result) return res.status(404).json({ error: 'Exam result not found.' });
  const exam = await db.findById('exams', result.examId);
  const answerGrades = Array.isArray(req.body?.answerGrades)
    ? (req.body.answerGrades as { answerId: string; awardedMarks: number }[])
    : [];

  for (const ag of answerGrades) {
    await db.updateById('examAnswers', ag.answerId, {
      awardedMarks: Number(ag.awardedMarks),
      isGraded: true,
    });
  }

  const allAnswers = await db.find('examAnswers', { attemptId: result.attemptId });
  const obtainedMarks = allAnswers.reduce((s, a) => s + (a.awardedMarks || 0), 0);
  const percentage = result.totalMarks > 0 ? Math.round((obtainedMarks / result.totalMarks) * 100) : 0;

  const updated = await db.updateById('examResults', result._id, {
    obtainedMarks,
    percentage,
    passed: obtainedMarks >= (exam?.passingMarks ?? 0),
    teacherFeedback: typeof req.body?.teacherFeedback === 'string' ? req.body.teacherFeedback : result.teacherFeedback,
    gradedBy: req.user!._id,
  });

  res.json({ result: updated });
});

export default router;
