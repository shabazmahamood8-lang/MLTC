import { Router } from 'express';
import { z } from 'zod';
import { db, withTransactionLock } from '../db/store.ts';
import { requireAuth, requireVerifiedEmail, requireRoles } from '../middleware/auth.ts';
import { rateLimit, safeErrorMessage } from '../middleware/security.ts';
import { logAudit } from '../services/auditService.ts';
import {
  generateReceiptNumber,
  initiateSslCommerzSession,
  initiateBkashCheckout,
} from '../services/paymentService.ts';

const router = Router();

function getBaseUrl(req: { headers: Record<string, unknown>; protocol: string }) {
  if (process.env.APP_URL?.trim()) return process.env.APP_URL.trim().replace(/\/$/, '');
  const host = (req.headers['x-forwarded-host'] as string) || (req.headers.host as string) || 'localhost:3000';
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  return `${proto}://${host}`;
}

const createEnrollmentSchema = z.object({
  courseId: z.string().min(1),
  batchId: z.string().min(1),
  phone: z.string().min(8).max(20),
  address: z.string().min(4).max(300),
  paymentPlan: z.enum(['full', 'installment']),
  paymentMethod: z.enum(['sslcommerz', 'bkash', 'bangla_qr']),
  initialAmount: z.number().positive(),
  qrReference: z.string().optional(),
  proofNote: z.string().optional(),
});

router.post('/', requireAuth, requireVerifiedEmail, rateLimit(10, 60_000), async (req, res) => {
  try {
    const parsed = createEnrollmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid enrollment data.' });
    }
    const user = req.user!;
    const data = parsed.data;

    const result = await withTransactionLock(async () => {
      const course = await db.findById('courses', data.courseId);
      if (!course || course.status !== 'published') {
        return { error: 'Selected course is not available for enrollment.', status: 404 as const };
      }

      const batch = await db.findById('batches', data.batchId);
      if (!batch || batch.courseId !== course._id || !['upcoming', 'ongoing'].includes(batch.status)) {
        return { error: 'Selected batch is not open for this course.', status: 400 as const };
      }
      if (batch.enrolledCount >= batch.maxSeats) {
        return { error: 'Selected batch has no available seats remaining.', status: 409 as const };
      }

      // Duplicate enrollment check across active or pending records
      const existingEnrollment = await db.findOne('enrollments', {
        studentId: user._id,
        courseId: course._id,
        status: { $in: ['pending_payment', 'pending_approval', 'active', 'completed'] },
      });
      if (existingEnrollment) {
        return {
          error: 'Duplicate enrollment rejected: you already have an active or pending enrollment for this course.',
          status: 409 as const,
        };
      }

      const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });
      const minInitial = Math.max(10000, course.minInitialPayment || 10000, settings?.minInitialPayment || 10000);

      const expectedAmount = data.paymentPlan === 'full' ? course.fee : data.initialAmount;
      if (data.paymentPlan === 'installment' && expectedAmount < minInitial) {
        return {
          error: `Initial down payment must be at least BDT ${minInitial.toLocaleString()}.`,
          status: 400 as const,
        };
      }
      if (expectedAmount > course.fee) {
        return {
          error: `Payment amount cannot exceed total course fee of BDT ${course.fee.toLocaleString()}.`,
          status: 400 as const,
        };
      }
      if (data.paymentMethod === 'bangla_qr' && (!data.qrReference || data.qrReference.trim().length < 4)) {
        return {
          error: 'Please enter the Bangla QR transaction reference ID after scanning and paying.',
          status: 400 as const,
        };
      }

      const enrollment = await db.create('enrollments', {
        studentId: user._id,
        courseId: course._id,
        batchId: batch._id,
        fullName: user.fullName,
        email: user.email,
        phone: data.phone.trim(),
        address: data.address.trim(),
        paymentPlan: data.paymentPlan,
        totalFee: course.fee,
        totalPaid: 0,
        remainingBalance: course.fee,
        status: data.paymentMethod === 'bangla_qr' ? 'pending_approval' : 'pending_payment',
      });

      const payment = await db.create('payments', {
        receiptNumber: generateReceiptNumber(),
        studentId: user._id,
        enrollmentId: enrollment._id,
        courseId: course._id,
        paymentType: data.paymentPlan === 'full' ? 'full' : 'initial',
        method: data.paymentMethod,
        amount: expectedAmount,
        status: data.paymentMethod === 'bangla_qr' ? 'pending_verification' : 'pending',
        ...(data.paymentMethod === 'bangla_qr'
          ? {
              qrReference: data.qrReference!.trim(),
              transactionId: `BQR-${data.qrReference!.trim()}`,
              proofNote: data.proofNote?.trim() || '',
            }
          : {
              transactionId: `TXN-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`,
            }),
      });

      await logAudit({
        actor: user,
        action: 'ENROLLMENT_CREATED',
        entityType: 'Enrollment',
        entityId: enrollment._id,
        summary: `Enrollment initiated for ${course.title} (${batch.name}) via ${data.paymentMethod} for BDT ${expectedAmount}.`,
      });

      return { status: 201 as const, enrollment, payment, course };
    });

    if ('error' in result) {
      return res.status(result.status).json({ error: result.error });
    }

    const baseUrl = getBaseUrl(req);
    if (data.paymentMethod === 'sslcommerz') {
      const gw = await initiateSslCommerzSession({
        payment: result.payment,
        customerName: user.fullName,
        customerEmail: user.email,
        customerPhone: data.phone.trim(),
        customerAddress: data.address.trim(),
        courseTitle: result.course.title,
        baseUrl,
      });
      if (!gw.configured || gw.error) {
        return res.status(gw.configured ? 502 : 503).json({
          error: gw.error,
          requiresGatewayConfig: !gw.configured,
          enrollment: result.enrollment,
          payment: result.payment,
        });
      }
      return res.status(201).json({
        enrollment: result.enrollment,
        payment: result.payment,
        gatewayUrl: gw.gatewayUrl,
      });
    }

    if (data.paymentMethod === 'bkash') {
      const gw = await initiateBkashCheckout({ payment: result.payment, baseUrl });
      if (!gw.configured || gw.error) {
        return res.status(gw.configured ? 502 : 503).json({
          error: gw.error,
          requiresGatewayConfig: !gw.configured,
          enrollment: result.enrollment,
          payment: result.payment,
        });
      }
      return res.status(201).json({
        enrollment: result.enrollment,
        payment: result.payment,
        gatewayUrl: gw.gatewayUrl,
      });
    }

    return res.status(201).json({
      message:
        'Enrollment submitted! Your Bangla QR payment is Pending Verification by our Accounts team before enrollment activation.',
      enrollment: result.enrollment,
      payment: result.payment,
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.get('/my', requireAuth, async (req, res) => {
  const enrollments = await db.find(
    'enrollments',
    { studentId: req.user!._id },
    { sort: { createdAt: -1 } }
  );
  const courses = await db.find('courses', {});
  const batches = await db.find('batches', {});
  const mentors = await db.find('mentors', {});
  const plans = await db.find('installmentPlans', { studentId: req.user!._id });
  const installments = await db.find('installments', { studentId: req.user!._id }, { sort: { installmentNumber: 1 } });

  const courseMap = new Map(courses.map((c) => [c._id, c]));
  const batchMap = new Map(batches.map((b) => [b._id, b]));
  const mentorMap = new Map(mentors.map((m) => [m._id, m]));
  const planMap = new Map(plans.map((p) => [p.enrollmentId, p]));

  const enriched = enrollments.map((e) => {
    const course = courseMap.get(e.courseId);
    const batch = batchMap.get(e.batchId);
    const mentor = (batch?.mentorId && mentorMap.get(batch.mentorId)) || (course?.mentorId && mentorMap.get(course.mentorId)) || null;
    const plan = planMap.get(e._id) || null;
    const insts = installments.filter((i) => i.enrollmentId === e._id);
    return {
      ...e,
      course,
      batch,
      mentor,
      installmentPlan: plan,
      installments: insts,
    };
  });

  res.json({ enrollments: enriched });
});

router.get('/', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));

  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') filter.status = status;

  let rows = await db.find('enrollments', filter, { sort: { createdAt: -1 } });
  const courses = await db.find('courses', {});
  const batches = await db.find('batches', {});
  const courseMap = new Map(courses.map((c) => [c._id, c]));
  const batchMap = new Map(batches.map((b) => [b._id, b]));

  let enriched = rows.map((e) => ({
    ...e,
    courseTitle: courseMap.get(e.courseId)?.title || 'Unknown Course',
    batchName: batchMap.get(e.batchId)?.name || 'Unknown Batch',
  }));

  if (search) {
    enriched = enriched.filter(
      (e) =>
        e.fullName.toLowerCase().includes(search) ||
        e.email.toLowerCase().includes(search) ||
        e.phone.toLowerCase().includes(search) ||
        e.courseTitle.toLowerCase().includes(search)
    );
  }

  const total = enriched.length;
  const paginated = enriched.slice((page - 1) * limit, page * limit);
  res.json({ enrollments: paginated, total, page, limit });
});

const statusUpdateSchema = z.object({
  status: z.enum(['active', 'rejected', 'cancelled', 'completed']),
  reason: z.string().max(300).optional(),
});

router.patch('/:id/status', requireAuth, requireRoles('super_admin', 'admin'), async (req, res) => {
  const parsed = statusUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid status update payload.' });
  }
  const existing = await db.findById('enrollments', req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Enrollment not found.' });
  }

  const nextStatus = parsed.data.status;
  const wasCounted = ['active', 'completed'].includes(existing.status);
  const willBeCounted = ['active', 'completed'].includes(nextStatus);

  const updated = await db.updateById('enrollments', existing._id, {
    status: nextStatus,
    ...(nextStatus === 'active' ? { approvedBy: req.user!._id, approvedAt: new Date().toISOString() } : {}),
    ...(parsed.data.reason ? { rejectionReason: parsed.data.reason } : {}),
  });

  if (!wasCounted && willBeCounted) {
    const batch = await db.findById('batches', existing.batchId);
    if (batch) {
      await db.updateById('batches', batch._id, { enrolledCount: batch.enrolledCount + 1 });
    }
  } else if (wasCounted && !willBeCounted) {
    const batch = await db.findById('batches', existing.batchId);
    if (batch && batch.enrolledCount > 0) {
      await db.updateById('batches', batch._id, { enrolledCount: batch.enrolledCount - 1 });
    }
  }

  await logAudit({
    actor: req.user,
    action: 'ENROLLMENT_STATUS_UPDATED',
    entityType: 'Enrollment',
    entityId: existing._id,
    summary: `Updated enrollment status from ${existing.status} to ${nextStatus}.`,
    metadata: { reason: parsed.data.reason },
  });

  res.json({ enrollment: updated });
});

export default router;
