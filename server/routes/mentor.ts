import { Router } from 'express';
import { db } from '../db/store.ts';
import { requireAuth, requireRoles } from '../middleware/auth.ts';

const router = Router();

router.get('/dashboard', requireAuth, requireRoles('mentor', 'admin', 'super_admin'), async (req, res) => {
  const mentor = await db.findOne('mentors', { userId: req.user!._id });
  const allBatches = await db.find('batches', {});
  const allCourses = await db.find('courses', {});
  const enrollments = await db.find('enrollments', { status: 'active' });
  const users = await db.find('users', {});

  const myBatches = mentor
    ? allBatches.filter((b) => b.mentorId === mentor._id || mentor.assignedCourseIds.includes(b.courseId))
    : [];
  const myBatchIds = new Set(myBatches.map((b) => b._id));
  const myCourseIds = new Set([
    ...(mentor?.assignedCourseIds || []),
    ...myBatches.map((b) => b.courseId),
  ]);

  const myCourses = allCourses.filter((c) => myCourseIds.has(c._id));
  const myEnrollments = enrollments.filter((e) => myBatchIds.has(e.batchId));
  const userMap = new Map(users.map((u) => [u._id, u]));
  const courseMap = new Map(allCourses.map((c) => [c._id, c.title]));
  const batchMap = new Map(allBatches.map((b) => [b._id, b.name]));

  const myStudents = myEnrollments.map((e) => ({
    studentId: e.studentId,
    fullName: userMap.get(e.studentId)?.fullName || e.fullName,
    email: userMap.get(e.studentId)?.email || e.email,
    phone: userMap.get(e.studentId)?.phone || e.phone,
    courseTitle: courseMap.get(e.courseId) || '',
    batchName: batchMap.get(e.batchId) || '',
  }));

  res.json({
    mentor,
    courses: myCourses,
    batches: myBatches.map((b) => ({ ...b, courseTitle: courseMap.get(b.courseId) || '' })),
    students: myStudents,
  });
});

export default router;
