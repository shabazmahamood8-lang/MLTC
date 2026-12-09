import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { requireAuth, requireRoles } from '../middleware/auth.ts';
import { hashPassword, sanitizeUserForClient } from '../services/authService.ts';
import { logAudit } from '../services/auditService.ts';
import { safeErrorMessage } from '../middleware/security.ts';

const router = Router();

// Admin Dashboard Real Statistics & Charts
router.get('/overview', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (_req, res) => {
  const users = await db.find('users', {});
  const students = users.filter((u) => u.role === 'student');
  const enrollments = await db.find('enrollments', {});
  const activeStudentIds = new Set(enrollments.filter((e) => e.status === 'active').map((e) => e.studentId));
  const pendingEnrollments = enrollments.filter((e) => ['pending_payment', 'pending_approval'].includes(e.status)).length;
  const courses = await db.find('courses', {});
  const activeCourses = courses.filter((c) => c.status === 'published').length;
  const mentors = await db.find('mentors', {});
  const payments = await db.find('payments', {});
  const paidPayments = payments.filter((p) => p.status === 'paid');
  const totalRevenue = paidPayments.reduce((sum, p) => sum + p.amount, 0);
  const pendingPayments = payments.filter((p) => p.status === 'pending_verification' || p.status === 'pending').length;
  const overdueInstallments = await db.count('installments', { status: 'overdue' });
  const today = new Date().toISOString().slice(0, 10);
  const todaysAttendance = await db.count('attendanceRecords', { attendanceDate: today });
  const upcomingExams = (await db.find('exams', { status: 'published' })).filter((e) => e.examDate >= today).length;

  // Monthly revenue chart computed directly from paid records
  const revenueByMonthMap = new Map<string, number>();
  for (const p of paidPayments) {
    const monthKey = (p.paidAt || p.createdAt).slice(0, 7);
    revenueByMonthMap.set(monthKey, (revenueByMonthMap.get(monthKey) || 0) + p.amount);
  }
  const monthlyRevenue = Array.from(revenueByMonthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amount]) => ({ month, amount }));

  // Course enrollment breakdown
  const courseMap = new Map(courses.map((c) => [c._id, c.title]));
  const enrollmentByCourseMap = new Map<string, number>();
  for (const e of enrollments.filter((en) => en.status === 'active' || en.status === 'completed')) {
    const title = courseMap.get(e.courseId) || 'Other';
    enrollmentByCourseMap.set(title, (enrollmentByCourseMap.get(title) || 0) + 1);
  }
  const enrollmentsByCourse = Array.from(enrollmentByCourseMap.entries()).map(([course, count]) => ({ course, count }));

  res.json({
    stats: {
      totalStudents: students.length,
      activeStudents: activeStudentIds.size,
      pendingEnrollments,
      totalCourses: courses.length,
      activeCourses,
      totalMentors: mentors.length,
      totalRevenue,
      pendingPayments,
      overduePayments: overdueInstallments,
      todaysAttendance,
      upcomingExams,
    },
    charts: {
      monthlyRevenue,
      enrollmentsByCourse,
    },
  });
});

// Categories CRUD
router.get('/categories', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  res.json({ categories: await db.find('courseCategories', {}, { sort: { name: 1 } }) });
});

router.post('/categories', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    if (name.length < 2) return res.status(400).json({ error: 'Category name is required.' });
    const slug = (String(req.body?.slug || name))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const created = await db.create('courseCategories', {
      name,
      slug,
      description: String(req.body?.description || ''),
      isActive: req.body?.isActive !== false,
    });
    await logAudit({ actor: req.user, action: 'CATEGORY_CREATED', entityType: 'CourseCategory', entityId: created._id, summary: `Created category ${name}` });
    res.status(201).json({ category: created });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/categories/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const updated = await db.updateById('courseCategories', req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Category not found.' });
  res.json({ category: updated });
});

router.delete('/categories/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const ok = await db.deleteById('courseCategories', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Category not found.' });
  res.json({ message: 'Category deleted.' });
});

// Courses CRUD
router.get('/courses', requireAuth, requireRoles('super_admin', 'admin', 'accountant', 'mentor'), async (_req, res) => {
  const courses = await db.find('courses', {}, { sort: { createdAt: -1 } });
  const categories = await db.find('courseCategories', {});
  const mentors = await db.find('mentors', {});
  const catMap = new Map(categories.map((c) => [c._id, c.name]));
  const mentorMap = new Map(mentors.map((m) => [m._id, m.fullName]));
  res.json({
    courses: courses.map((c) => ({
      ...c,
      categoryName: catMap.get(c.categoryId) || c.categoryName || '',
      mentorName: (c.mentorId && mentorMap.get(c.mentorId)) || '',
    })),
  });
});

const courseSchema = z.object({
  title: z.string().min(2).max(150),
  slug: z.string().min(2).max(160).optional(),
  categoryId: z.string().min(1),
  shortDescription: z.string().min(5).max(300),
  description: z.string().min(10),
  thumbnailUrl: z.string().optional(),
  fee: z.number().min(0),
  minInitialPayment: z.number().min(10000).default(10000),
  installmentAmount: z.number().min(5000).default(5000),
  installmentCount: z.number().int().min(1).default(4),
  duration: z.string().min(2),
  classSchedule: z.string().min(2),
  classType: z.enum(['Offline', 'Online', 'Hybrid']).default('Offline'),
  mentorId: z.string().optional(),
  syllabus: z.array(z.object({ module: z.string(), topics: z.array(z.string()) })).default([]),
  learningOutcomes: z.array(z.string()).default([]),
  enrollmentInstructions: z.string().default(''),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
  featured: z.boolean().default(false),
});

router.post('/courses', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  try {
    const parsed = courseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid course fields.' });
    }
    const slug = (parsed.data.slug || parsed.data.title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const cat = await db.findById('courseCategories', parsed.data.categoryId);
    const created = await db.create('courses', {
      ...parsed.data,
      slug,
      categoryName: cat?.name || '',
    });
    await logAudit({ actor: req.user, action: 'COURSE_CREATED', entityType: 'Course', entityId: created._id, summary: `Created course "${created.title}".` });
    res.status(201).json({ course: created });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/courses/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.categoryId) {
      const cat = await db.findById('courseCategories', String(updates.categoryId));
      if (cat) updates.categoryName = cat.name;
    }
    const updated = await db.updateById('courses', req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'Course not found.' });
    await logAudit({ actor: req.user, action: 'COURSE_UPDATED', entityType: 'Course', entityId: updated._id, summary: `Updated course "${updated.title}".` });
    res.json({ course: updated });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.delete('/courses/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const existingEnrollments = await db.count('enrollments', { courseId: req.params.id });
  if (existingEnrollments > 0) {
    const archived = await db.updateById('courses', req.params.id, { status: 'archived' });
    return res.json({ message: 'Course has enrollments so it was safely archived instead of deleted.', course: archived });
  }
  const ok = await db.deleteById('courses', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Course not found.' });
  res.json({ message: 'Course deleted.' });
});

// Batches CRUD
router.get('/batches', requireAuth, requireRoles('super_admin', 'admin', 'accountant', 'mentor'), async (_req, res) => {
  const batches = await db.find('batches', {}, { sort: { createdAt: -1 } });
  const courses = await db.find('courses', {});
  const mentors = await db.find('mentors', {});
  const courseMap = new Map(courses.map((c) => [c._id, c.title]));
  const mentorMap = new Map(mentors.map((m) => [m._id, m.fullName]));
  res.json({
    batches: batches.map((b) => ({
      ...b,
      courseTitle: courseMap.get(b.courseId) || '',
      mentorName: (b.mentorId && mentorMap.get(b.mentorId)) || '',
    })),
  });
});

router.post('/batches', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  try {
    const created = await db.create('batches', {
      name: String(req.body.name || '').trim(),
      code: String(req.body.code || '').trim().toUpperCase(),
      courseId: String(req.body.courseId || ''),
      mentorId: req.body.mentorId ? String(req.body.mentorId) : undefined,
      schedule: String(req.body.schedule || '').trim(),
      startDate: String(req.body.startDate || '').trim(),
      endDate: req.body.endDate ? String(req.body.endDate) : undefined,
      maxSeats: Number(req.body.maxSeats || 25),
      enrolledCount: 0,
      status: req.body.status || 'upcoming',
    });
    res.status(201).json({ batch: created });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/batches/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  try {
    const updated = await db.updateById('batches', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Batch not found.' });
    res.json({ batch: updated });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.delete('/batches/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const ok = await db.deleteById('batches', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Batch not found.' });
  res.json({ message: 'Batch deleted.' });
});

// Mentors CRUD (also optionally creates mentor login account if password provided)
router.get('/mentors', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  res.json({ mentors: await db.find('mentors', {}, { sort: { createdAt: -1 } }) });
});

router.post('/mentors', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const rawPassword = typeof req.body.password === 'string' ? req.body.password : '';
    if (rawPassword.length > 0 && rawPassword.length < 8) {
      return res.status(400).json({ error: 'Mentor portal password must be at least 8 characters.' });
    }
    let userId = req.body.userId ? String(req.body.userId) : undefined;
    if (!userId && rawPassword.length >= 8) {
      const existingUser = await db.findOne('users', { email });
      if (existingUser) {
        userId = existingUser._id;
      } else {
        const user = await db.create('users', {
          fullName: String(req.body.fullName || '').trim(),
          email,
          phone: String(req.body.phone || '').trim(),
          passwordHash: hashPassword(rawPassword),
          role: 'mentor',
          emailVerified: true,
          isActive: true,
          smsConsent: true,
        });
        userId = user._id;
      }
    }

    const created = await db.create('mentors', {
      userId,
      fullName: String(req.body.fullName || '').trim(),
      email,
      phone: String(req.body.phone || '').trim(),
      profileImageUrl: req.body.profileImageUrl || '',
      designation: String(req.body.designation || 'Language Instructor'),
      specialization: String(req.body.specialization || ''),
      experience: String(req.body.experience || ''),
      education: String(req.body.education || ''),
      biography: String(req.body.biography || ''),
      assignedCourseIds: Array.isArray(req.body.assignedCourseIds) ? req.body.assignedCourseIds : [],
      status: req.body.status || 'active',
    });
    res.status(201).json({ mentor: created });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/mentors/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  try {
    const mentor = await db.findById('mentors', req.params.id);
    if (!mentor) return res.status(404).json({ error: 'Mentor not found.' });

    const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
    const updates: Record<string, unknown> = {};
    if (typeof req.body.fullName === 'string' && req.body.fullName.trim()) updates.fullName = req.body.fullName.trim();
    if (typeof req.body.phone === 'string' && req.body.phone.trim()) updates.phone = req.body.phone.trim();
    if (typeof req.body.designation === 'string') updates.designation = req.body.designation.trim();
    if (typeof req.body.specialization === 'string') updates.specialization = req.body.specialization.trim();
    if (typeof req.body.experience === 'string') updates.experience = req.body.experience.trim();
    if (typeof req.body.education === 'string') updates.education = req.body.education.trim();
    if (typeof req.body.biography === 'string') updates.biography = req.body.biography.trim();
    if (Array.isArray(req.body.assignedCourseIds)) updates.assignedCourseIds = req.body.assignedCourseIds;
    if (req.body.status === 'active' || req.body.status === 'inactive') updates.status = req.body.status;

    if (newPassword.length > 0) {
      if (newPassword.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters.' });
      }
      let targetUserId = mentor.userId;
      if (!targetUserId) {
        const existingUser = await db.findOne('users', { email: mentor.email.toLowerCase() });
        if (existingUser) {
          targetUserId = existingUser._id;
        } else {
          const createdUser = await db.create('users', {
            fullName: mentor.fullName,
            email: mentor.email.toLowerCase(),
            phone: mentor.phone,
            passwordHash: hashPassword(newPassword),
            role: 'mentor',
            emailVerified: true,
            isActive: true,
            smsConsent: true,
          });
          targetUserId = createdUser._id;
        }
      }
      if (targetUserId) {
        await db.updateById('users', targetUserId, { passwordHash: hashPassword(newPassword), isActive: true });
        updates.userId = targetUserId;
        await logAudit({
          actor: req.user,
          action: 'ADMIN_RESET_PASSWORD',
          entityType: 'Mentor',
          entityId: mentor._id,
          summary: `Reset portal password for mentor ${mentor.email}.`,
        });
      }
    }

    const updated = Object.keys(updates).length > 0
      ? await db.updateById('mentors', mentor._id, updates)
      : mentor;
    return res.json({ mentor: updated, message: newPassword ? 'Mentor portal password updated.' : 'Mentor updated.' });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.delete('/mentors/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const ok = await db.deleteById('mentors', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Mentor not found.' });
  res.json({ message: 'Mentor deleted.' });
});

// Students Management
router.get('/students', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const users = await db.find('users', { role: 'student' }, { sort: { createdAt: -1 } });
  const profiles = await db.find('studentProfiles', {});
  const enrollments = await db.find('enrollments', {});

  const profMap = new Map(profiles.map((p) => [p.userId, p]));
  let list = users.map((u) => {
    const myEnr = enrollments.filter((e) => e.studentId === u._id);
    return {
      ...sanitizeUserForClient(u),
      profile: profMap.get(u._id) || null,
      enrollmentCount: myEnr.length,
      totalPaid: myEnr.reduce((s, e) => s + e.totalPaid, 0),
      remainingBalance: myEnr.reduce((s, e) => s + e.remainingBalance, 0),
    };
  });

  if (search) {
    list = list.filter(
      (s) =>
        s.fullName.toLowerCase().includes(search) ||
        s.email.toLowerCase().includes(search) ||
        s.phone.toLowerCase().includes(search) ||
        (s.profile?.studentCode || '').toLowerCase().includes(search)
    );
  }
  res.json({ students: list });
});

router.post('/students', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    const user = await db.create('users', {
      fullName: String(req.body.fullName || '').trim(),
      email,
      phone: String(req.body.phone || '').trim(),
      passwordHash: hashPassword(password),
      role: 'student',
      emailVerified: Boolean(req.body.emailVerified ?? true),
      isActive: true,
      smsConsent: req.body.smsConsent !== false,
    });
    const studentCode = `MLTC-${new Date().getFullYear()}-${String((await db.count('studentProfiles')) + 1001)}`;
    const profile = await db.create('studentProfiles', {
      userId: user._id,
      studentCode,
      address: String(req.body.address || ''),
      educationLevel: String(req.body.educationLevel || ''),
      targetCountry: String(req.body.targetCountry || ''),
    });
    res.status(201).json({ student: sanitizeUserForClient(user), profile });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/students/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const updates: Record<string, unknown> = {};
  if (typeof req.body.fullName === 'string' && req.body.fullName.trim()) updates.fullName = req.body.fullName.trim();
  if (typeof req.body.phone === 'string' && req.body.phone.trim()) updates.phone = req.body.phone.trim();
  if (typeof req.body.isActive === 'boolean') updates.isActive = req.body.isActive;
  if (typeof req.body.emailVerified === 'boolean') updates.emailVerified = req.body.emailVerified;
  if (typeof req.body.smsConsent === 'boolean') updates.smsConsent = req.body.smsConsent;

  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  if (newPassword.length > 0) {
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    updates.passwordHash = hashPassword(newPassword);
  }

  const updated = await db.updateById('users', req.params.id, updates);
  if (!updated) return res.status(404).json({ error: 'Student not found.' });
  if (newPassword.length >= 8) {
    await logAudit({
      actor: req.user,
      action: 'ADMIN_RESET_PASSWORD',
      entityType: 'User',
      entityId: updated._id,
      summary: `Admin reset password for student ${updated.email}.`,
    });
  }
  return res.json({ student: sanitizeUserForClient(updated) });
});

// Installment Plans & Installments view for Admin/Accountant
router.get('/installments', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (_req, res) => {
  const plans = await db.find('installmentPlans', {}, { sort: { createdAt: -1 } });
  const installments = await db.find('installments', {}, { sort: { dueDate: 1 } });
  const users = await db.find('users', {});
  const courses = await db.find('courses', {});
  const userMap = new Map(users.map((u) => [u._id, u]));
  const courseMap = new Map(courses.map((c) => [c._id, c.title]));

  res.json({
    plans: plans.map((p) => ({
      ...p,
      studentName: userMap.get(p.studentId)?.fullName || '',
      studentPhone: userMap.get(p.studentId)?.phone || '',
      courseTitle: courseMap.get(p.courseId) || '',
      installments: installments.filter((i) => i.planId === p._id),
    })),
  });
});

// Notices CRUD
router.get('/notices', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  res.json({ notices: await db.find('notices', {}, { sort: { createdAt: -1 } }) });
});

router.post('/notices', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const created = await db.create('notices', {
    title: String(req.body.title || '').trim(),
    category: req.body.category || 'general',
    description: String(req.body.description || '').trim(),
    attachmentUrl: req.body.attachmentUrl || '',
    targetAudience: req.body.targetAudience || 'all',
    courseId: req.body.courseId || undefined,
    publishDate: req.body.publishDate || new Date().toISOString().slice(0, 10),
    expiryDate: req.body.expiryDate || undefined,
    status: req.body.status || 'published',
    createdBy: req.user!._id,
  });
  res.status(201).json({ notice: created });
});

router.patch('/notices/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const updated = await db.updateById('notices', req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Notice not found.' });
  res.json({ notice: updated });
});

router.delete('/notices/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  await db.deleteById('notices', req.params.id);
  res.json({ message: 'Notice deleted.' });
});

// Reviews CRUD
router.get('/reviews', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  res.json({ reviews: await db.find('reviews', {}, { sort: { createdAt: -1 } }) });
});

router.patch('/reviews/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const updated = await db.updateById('reviews', req.params.id, {
    ...req.body,
    moderatedBy: req.user!._id,
    moderatedAt: new Date().toISOString(),
  });
  if (!updated) return res.status(404).json({ error: 'Review not found.' });
  res.json({ review: updated });
});

router.delete('/reviews/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  await db.deleteById('reviews', req.params.id);
  res.json({ message: 'Review deleted.' });
});

// Success Stories CRUD
router.get('/success-stories', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  res.json({ stories: await db.find('successStories', {}, { sort: { createdAt: -1 } }) });
});

router.post('/success-stories', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const created = await db.create('successStories', {
    studentName: String(req.body.studentName || '').trim(),
    courseName: String(req.body.courseName || '').trim(),
    achievement: String(req.body.achievement || '').trim(),
    studentImageUrl: req.body.studentImageUrl || '',
    description: String(req.body.description || '').trim(),
    status: req.body.status || 'published',
    featured: Boolean(req.body.featured),
  });
  res.status(201).json({ story: created });
});

router.patch('/success-stories/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const updated = await db.updateById('successStories', req.params.id, req.body);
  res.json({ story: updated });
});

router.delete('/success-stories/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  await db.deleteById('successStories', req.params.id);
  res.json({ message: 'Success story deleted.' });
});

// Website Settings (CMS)
router.get('/settings', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });
  res.json({ settings });
});

router.put('/settings', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });
  if (!settings) return res.status(404).json({ error: 'Settings record missing.' });
  const body = { ...req.body };
  delete body._id;
  delete body.singletonKey;
  if (body.minInitialPayment !== undefined) body.minInitialPayment = Math.max(10000, Number(body.minInitialPayment));
  if (body.minInstallmentAmount !== undefined) body.minInstallmentAmount = Math.max(5000, Number(body.minInstallmentAmount));
  const updated = await db.updateById('websiteSettings', settings._id, body);
  await logAudit({ actor: req.user, action: 'SETTINGS_UPDATED', entityType: 'WebsiteSettings', entityId: settings._id, summary: 'Updated website CMS and payment configuration.' });
  res.json({ settings: updated });
});

// Contact Messages
router.get('/contact-messages', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  res.json({ messages: await db.find('contactMessages', {}, { sort: { createdAt: -1 } }) });
});

router.patch('/contact-messages/:id', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const updated = await db.updateById('contactMessages', req.params.id, req.body);
  res.json({ message: updated });
});

// Email Logs & Audit Logs
router.get('/email-logs', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  res.json({ logs: await db.find('emailLogs', {}, { sort: { createdAt: -1 } }) });
});

router.get('/audit-logs', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  res.json({ logs: await db.find('auditLogs', {}, { sort: { createdAt: -1 }, limit: 200 }) });
});

// Admin Users Management
router.get('/users', requireAuth, requireRoles('super_admin', 'admin'), async (_req, res) => {
  const users = await db.find('users', { role: { $in: ['super_admin', 'admin', 'accountant', 'mentor'] } }, { sort: { createdAt: -1 } });
  res.json({ users: users.map(sanitizeUserForClient) });
});

router.post('/users', requireAuth, requireRoles('super_admin'), async (req, res) => {
  try {
    const role = req.body.role as 'admin' | 'accountant' | 'mentor';
    if (!['admin', 'accountant', 'mentor'].includes(role)) {
      return res.status(400).json({ error: 'Invalid staff role.' });
    }
    const password = String(req.body.password || '');
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    const created = await db.create('users', {
      fullName: String(req.body.fullName || '').trim(),
      email: String(req.body.email || '').trim().toLowerCase(),
      phone: String(req.body.phone || '').trim(),
      passwordHash: hashPassword(password),
      role,
      emailVerified: true,
      isActive: true,
      smsConsent: true,
    });
    await logAudit({ actor: req.user, action: 'STAFF_USER_CREATED', entityType: 'User', entityId: created._id, summary: `Created ${role} user ${created.email}.` });
    res.status(201).json({ user: sanitizeUserForClient(created) });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.patch('/users/:id', requireAuth, requireRoles('super_admin'), async (req, res) => {
  if (req.params.id === req.user!._id && req.body.isActive === false) {
    return res.status(400).json({ error: 'Cannot deactivate your own Super Admin account.' });
  }
  const updates: Record<string, unknown> = {};
  if (typeof req.body.fullName === 'string' && req.body.fullName.trim()) updates.fullName = req.body.fullName.trim();
  if (typeof req.body.phone === 'string' && req.body.phone.trim()) updates.phone = req.body.phone.trim();
  if (typeof req.body.isActive === 'boolean') updates.isActive = req.body.isActive;
  if (typeof req.body.emailVerified === 'boolean') updates.emailVerified = req.body.emailVerified;
  if (typeof req.body.role === 'string' && ['admin', 'accountant', 'mentor', 'super_admin'].includes(req.body.role)) {
    if (req.params.id === req.user!._id && req.body.role !== 'super_admin') {
      return res.status(400).json({ error: 'Cannot demote your own Super Admin role.' });
    }
    updates.role = req.body.role;
  }
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
  if (newPassword.length > 0) {
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    updates.passwordHash = hashPassword(newPassword);
  }

  const updated = await db.updateById('users', req.params.id, updates);
  if (!updated) return res.status(404).json({ error: 'User not found.' });
  if (newPassword.length >= 8) {
    await logAudit({
      actor: req.user,
      action: 'ADMIN_RESET_PASSWORD',
      entityType: 'User',
      entityId: updated._id,
      summary: `Super Admin reset password for ${updated.email}.`,
    });
  }
  return res.json({ user: sanitizeUserForClient(updated) });
});

// Reports & CSV Export (financial reports restricted to super_admin, admin, accountant)
router.get('/reports', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (req, res) => {
  const type = String(req.query.type || 'payments');
  const from = typeof req.query.from === 'string' ? req.query.from : '';
  const to = typeof req.query.to === 'string' ? req.query.to : '';
  const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : '';

  const courses = await db.find('courses', {});
  const users = await db.find('users', {});
  const courseMap = new Map(courses.map((c) => [c._id, c.title]));
  const userMap = new Map(users.map((u) => [u._id, u]));

  let rows: Record<string, unknown>[] = [];
  if (type === 'payments' || type === 'revenue') {
    const payments = await db.find('payments', {}, { sort: { createdAt: -1 } });
    rows = payments
      .filter((p) => (!courseId || p.courseId === courseId) && (!from || p.createdAt.slice(0, 10) >= from) && (!to || p.createdAt.slice(0, 10) <= to))
      .map((p) => ({
        Receipt: p.receiptNumber,
        Date: (p.paidAt || p.createdAt).slice(0, 10),
        Student: userMap.get(p.studentId)?.fullName || '',
        Course: courseMap.get(p.courseId) || '',
        Method: p.method,
        Type: p.paymentType,
        AmountBDT: p.amount,
        Status: p.status,
        TransactionId: p.transactionId || p.qrReference || '',
      }));
  } else if (type === 'outstanding') {
    const enrollments = await db.find('enrollments', { status: 'active' });
    rows = enrollments
      .filter((e) => e.remainingBalance > 0 && (!courseId || e.courseId === courseId))
      .map((e) => ({
        Student: e.fullName,
        Phone: e.phone,
        Course: courseMap.get(e.courseId) || '',
        TotalFee: e.totalFee,
        TotalPaid: e.totalPaid,
        RemainingBalance: e.remainingBalance,
        Plan: e.paymentPlan,
      }));
  } else if (type === 'enrollments') {
    const enrollments = await db.find('enrollments', {}, { sort: { createdAt: -1 } });
    rows = enrollments
      .filter((e) => (!courseId || e.courseId === courseId) && (!from || e.createdAt.slice(0, 10) >= from) && (!to || e.createdAt.slice(0, 10) <= to))
      .map((e) => ({
        Date: e.createdAt.slice(0, 10),
        Student: e.fullName,
        Email: e.email,
        Phone: e.phone,
        Course: courseMap.get(e.courseId) || '',
        Status: e.status,
        PaidBDT: e.totalPaid,
        RemainingBDT: e.remainingBalance,
      }));
  } else if (type === 'attendance') {
    const records = await db.find('attendanceRecords', {}, { sort: { attendanceDate: -1 } });
    rows = records
      .filter((r) => (!courseId || r.courseId === courseId) && (!from || r.attendanceDate >= from) && (!to || r.attendanceDate <= to))
      .map((r) => ({
        Date: r.attendanceDate,
        Student: userMap.get(r.studentId)?.fullName || '',
        Course: courseMap.get(r.courseId) || '',
        Status: r.status,
        Remarks: r.remarks || '',
      }));
  } else if (type === 'exams') {
    const results = await db.find('examResults', {}, { sort: { createdAt: -1 } });
    const exams = await db.find('exams', {});
    const examMap = new Map(exams.map((ex) => [ex._id, ex.title]));
    rows = results
      .filter((r) => !courseId || r.courseId === courseId)
      .map((r) => ({
        Exam: examMap.get(r.examId) || '',
        Student: userMap.get(r.studentId)?.fullName || '',
        Course: courseMap.get(r.courseId) || '',
        ObtainedMarks: r.obtainedMarks,
        TotalMarks: r.totalMarks,
        Percentage: `${r.percentage}%`,
        Result: r.passed ? 'Pass' : 'Fail',
        Published: r.published ? 'Yes' : 'No',
      }));
  }

  res.json({ rows });
});

export default router;
