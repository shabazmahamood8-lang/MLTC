import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { requireAuth, requireRoles } from '../middleware/auth.ts';
import { safeErrorMessage } from '../middleware/security.ts';
import { logAudit } from '../services/auditService.ts';
import { queueSmsNotification, dispatchSmsLog } from '../services/smsService.ts';

const router = Router();

async function ensureMentorCanAccessBatch(userId: string, role: string, batchId: string): Promise<boolean> {
  if (['super_admin', 'admin'].includes(role)) return true;
  if (role !== 'mentor') return false;
  const mentor = await db.findOne('mentors', { userId });
  if (!mentor) return false;
  const batch = await db.findById('batches', batchId);
  if (!batch) return false;
  return batch.mentorId === mentor._id || mentor.assignedCourseIds.includes(batch.courseId);
}

router.get('/my', requireAuth, async (req, res) => {
  const records = await db.find(
    'attendanceRecords',
    { studentId: req.user!._id },
    { sort: { attendanceDate: -1 } }
  );
  const courses = await db.find('courses', {});
  const batches = await db.find('batches', {});
  const sessions = await db.find('attendanceSessions', {});

  const courseMap = new Map(courses.map((c) => [c._id, c.title]));
  const batchMap = new Map(batches.map((b) => [b._id, b.name]));
  const sessionMap = new Map(sessions.map((s) => [s._id, s.sessionTitle]));

  const presentCount = records.filter((r) => r.status === 'present' || r.status === 'late').length;
  const absentCount = records.filter((r) => r.status === 'absent').length;
  const totalCount = records.length;
  const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  res.json({
    summary: { presentCount, absentCount, totalCount, percentage },
    records: records.map((r) => ({
      ...r,
      courseTitle: courseMap.get(r.courseId) || 'Course',
      batchName: batchMap.get(r.batchId) || 'Batch',
      sessionTitle: sessionMap.get(r.sessionId) || 'Class Session',
    })),
  });
});

router.get('/sessions', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  const sessions = await db.find('attendanceSessions', {}, { sort: { attendanceDate: -1, createdAt: -1 } });
  const courses = await db.find('courses', {});
  const batches = await db.find('batches', {});
  const courseMap = new Map(courses.map((c) => [c._id, c.title]));
  const batchMap = new Map(batches.map((b) => [b._id, b]));

  let visible = sessions;
  if (req.user!.role === 'mentor') {
    const mentor = await db.findOne('mentors', { userId: req.user!._id });
    visible = sessions.filter((s) => {
      const b = batchMap.get(s.batchId);
      return mentor && (b?.mentorId === mentor._id || mentor.assignedCourseIds.includes(s.courseId));
    });
  }

  res.json({
    sessions: visible.map((s) => ({
      ...s,
      courseTitle: courseMap.get(s.courseId) || '',
      batchName: batchMap.get(s.batchId)?.name || '',
    })),
  });
});

const createSessionSchema = z.object({
  courseId: z.string().min(1),
  batchId: z.string().min(1),
  sessionTitle: z.string().min(2).max(150),
  attendanceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

router.post('/sessions', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  try {
    const parsed = createSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid session payload.' });
    }
    const allowed = await ensureMentorCanAccessBatch(req.user!._id, req.user!.role, parsed.data.batchId);
    if (!allowed) {
      return res.status(403).json({ error: 'You are not assigned to this batch.' });
    }

    const session = await db.create('attendanceSessions', {
      courseId: parsed.data.courseId,
      batchId: parsed.data.batchId,
      sessionTitle: parsed.data.sessionTitle.trim(),
      attendanceDate: parsed.data.attendanceDate,
      createdBy: req.user!._id,
      finalized: false,
    });
    res.status(201).json({ session });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.get('/sessions/:id', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  const session = await db.findById('attendanceSessions', req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found.' });
  const allowed = await ensureMentorCanAccessBatch(req.user!._id, req.user!.role, session.batchId);
  if (!allowed) return res.status(403).json({ error: 'Forbidden.' });

  const enrollments = await db.find('enrollments', { batchId: session.batchId, status: 'active' });
  const records = await db.find('attendanceRecords', { sessionId: session._id });
  const users = await db.find('users', {});
  const userMap = new Map(users.map((u) => [u._id, u]));
  const recordByStudent = new Map(records.map((r) => [r.studentId, r]));

  const roster = enrollments.map((e) => {
    const student = userMap.get(e.studentId);
    const existing = recordByStudent.get(e.studentId);
    return {
      studentId: e.studentId,
      studentName: student?.fullName || e.fullName,
      phone: student?.phone || e.phone,
      smsConsent: student?.smsConsent !== false,
      status: existing?.status || null,
      remarks: existing?.remarks || '',
      recordId: existing?._id || null,
    };
  });

  res.json({ session, roster });
});

const markAttendanceSchema = z.object({
  entries: z.array(
    z.object({
      studentId: z.string().min(1),
      status: z.enum(['present', 'absent', 'late', 'excused']),
      remarks: z.string().max(200).optional(),
    })
  ),
});

router.post('/sessions/:id/mark', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  try {
    const session = await db.findById('attendanceSessions', req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found.' });
    const allowed = await ensureMentorCanAccessBatch(req.user!._id, req.user!.role, session.batchId);
    if (!allowed) return res.status(403).json({ error: 'Forbidden.' });

    const parsed = markAttendanceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid attendance payload.' });
    }

    for (const entry of parsed.data.entries) {
      const existing = await db.findOne('attendanceRecords', {
        sessionId: session._id,
        studentId: entry.studentId,
      });

      if (existing) {
        if (existing.status !== entry.status || (entry.remarks || '') !== (existing.remarks || '')) {
          await db.updateById('attendanceRecords', existing._id, {
            status: entry.status,
            remarks: entry.remarks || '',
            markedBy: req.user!._id,
          });
          if (session.finalized) {
            await logAudit({
              actor: req.user,
              action: 'ATTENDANCE_CORRECTED',
              entityType: 'AttendanceRecord',
              entityId: existing._id,
              summary: `Corrected finalized attendance for student ${entry.studentId} from ${existing.status} to ${entry.status}.`,
              metadata: { sessionId: session._id, previousStatus: existing.status, newStatus: entry.status },
            });
          }
        }
      } else {
        await db.create('attendanceRecords', {
          sessionId: session._id,
          studentId: entry.studentId,
          courseId: session.courseId,
          batchId: session.batchId,
          attendanceDate: session.attendanceDate,
          status: entry.status,
          markedBy: req.user!._id,
          remarks: entry.remarks || '',
        });
      }
    }

    res.json({ message: 'Attendance records saved.' });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.post('/sessions/:id/finalize', requireAuth, requireRoles('super_admin', 'admin', 'mentor'), async (req, res) => {
  const session = await db.findById('attendanceSessions', req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found.' });
  const allowed = await ensureMentorCanAccessBatch(req.user!._id, req.user!.role, session.batchId);
  if (!allowed) return res.status(403).json({ error: 'Forbidden.' });

  const records = await db.find('attendanceRecords', { sessionId: session._id });
  if (records.length === 0) {
    return res.status(400).json({ error: 'Cannot finalize an attendance session with no marked students.' });
  }

  const course = await db.findById('courses', session.courseId);
  const courseName = course?.title || 'Language Course';

  const updated = await db.updateById('attendanceSessions', session._id, {
    finalized: true,
    finalizedAt: new Date().toISOString(),
    finalizedBy: req.user!._id,
  });

  let queuedCount = 0;
  let deduplicatedCount = 0;

  for (const record of records) {
    if (record.status !== 'present' && record.status !== 'absent') continue;
    const student = await db.findById('users', record.studentId);
    if (!student || student.smsConsent === false || !student.phone) continue;

    const message =
      record.status === 'present'
        ? `Dear ${student.fullName}, your attendance for today's ${courseName} class has been recorded as PRESENT. Thank you.`
        : `Dear ${student.fullName}, you were absent from your ${courseName} class today (${session.attendanceDate}). Please contact Mission Language Training Center if you need assistance.`;

    const smsResult = await queueSmsNotification({
      idempotencyKey: `attendance_${session._id}_${student._id}`,
      studentId: student._id,
      recipientName: student.fullName,
      phone: student.phone,
      eventType: record.status === 'present' ? 'attendance_present' : 'attendance_absent',
      message,
    });
    if (smsResult.deduplicated) deduplicatedCount++;
    else queuedCount++;
  }

  await logAudit({
    actor: req.user,
    action: 'ATTENDANCE_FINALIZED',
    entityType: 'AttendanceSession',
    entityId: session._id,
    summary: `Finalized attendance session "${session.sessionTitle}" (${records.length} records). Queued ${queuedCount} SMS notifications.`,
  });

  res.json({
    session: updated,
    smsQueued: queuedCount,
    smsDeduplicated: deduplicatedCount,
    message: `Attendance finalized. ${queuedCount} SMS notification(s) queued.`,
  });
});

router.get('/sms-logs', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  const logs = await db.find('smsLogs', {}, { sort: { createdAt: -1 } });
  res.json({ logs });
});

router.post('/sms-logs/:id/retry', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const updated = await dispatchSmsLog(req.params.id);
  if (!updated) return res.status(404).json({ error: 'SMS log not found.' });
  res.json({ log: updated });
});

export default router;
