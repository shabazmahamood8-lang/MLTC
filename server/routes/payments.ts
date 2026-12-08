import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/store.ts';
import { requireAuth, requireVerifiedEmail, requireRoles } from '../middleware/auth.ts';
import { rateLimit, safeErrorMessage } from '../middleware/security.ts';
import { logAudit } from '../services/auditService.ts';
import {
  generateReceiptNumber,
  initiateSslCommerzSession,
  validateSslCommerzTransaction,
  initiateBkashCheckout,
  executeAndVerifyBkash,
  settleVerifiedPayment,
} from '../services/paymentService.ts';

const router = Router();

function getBaseUrl(req: { headers: Record<string, unknown>; protocol: string }) {
  if (process.env.APP_URL?.trim()) return process.env.APP_URL.trim().replace(/\/$/, '');
  const host = (req.headers['x-forwarded-host'] as string) || (req.headers.host as string) || 'localhost:3000';
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  return `${proto}://${host}`;
}

const installmentPaymentSchema = z.object({
  enrollmentId: z.string().min(1),
  amount: z.number().positive(),
  method: z.enum(['sslcommerz', 'bkash', 'bangla_qr']),
  qrReference: z.string().optional(),
  proofNote: z.string().optional(),
});

router.post('/installment', requireAuth, requireVerifiedEmail, rateLimit(15, 60_000), async (req, res) => {
  try {
    const parsed = installmentPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid payment payload.' });
    }
    const user = req.user!;
    const data = parsed.data;
    const enrollment = await db.findById('enrollments', data.enrollmentId);
    if (!enrollment || enrollment.studentId !== user._id) {
      return res.status(404).json({ error: 'Enrollment not found.' });
    }
    if (!['active', 'pending_approval'].includes(enrollment.status)) {
      return res.status(400).json({ error: 'Installment payments require an active enrollment.' });
    }
    if (enrollment.remainingBalance <= 0) {
      return res.status(400).json({ error: 'This enrollment has already been paid in full.' });
    }

    const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });
    const minInstallment = Math.max(5000, settings?.minInstallmentAmount || 5000);

    if (data.amount < minInstallment) {
      return res.status(400).json({
        error: `Installment payment must be at least BDT ${minInstallment.toLocaleString()}.`,
      });
    }
    if (data.amount > enrollment.remainingBalance) {
      return res.status(400).json({
        error: `Overpayment is not permitted. Remaining balance is BDT ${enrollment.remainingBalance.toLocaleString()}.`,
      });
    }
    if (data.method === 'bangla_qr' && (!data.qrReference || data.qrReference.trim().length < 4)) {
      return res.status(400).json({ error: 'Bangla QR transaction reference is required.' });
    }

    const payment = await db.create('payments', {
      receiptNumber: generateReceiptNumber(),
      studentId: user._id,
      enrollmentId: enrollment._id,
      courseId: enrollment.courseId,
      paymentType: 'installment',
      method: data.method,
      amount: data.amount,
      status: data.method === 'bangla_qr' ? 'pending_verification' : 'pending',
      ...(data.method === 'bangla_qr'
        ? {
            qrReference: data.qrReference!.trim(),
            transactionId: `BQR-${data.qrReference!.trim()}`,
            proofNote: data.proofNote?.trim() || '',
          }
        : {
            transactionId: `INST-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`,
          }),
    });

    const course = await db.findById('courses', enrollment.courseId);
    const baseUrl = getBaseUrl(req);

    if (data.method === 'sslcommerz') {
      const gw = await initiateSslCommerzSession({
        payment,
        customerName: user.fullName,
        customerEmail: user.email,
        customerPhone: user.phone,
        customerAddress: enrollment.address,
        courseTitle: course?.title || 'Language Course Installment',
        baseUrl,
      });
      if (!gw.configured || gw.error) {
        return res.status(gw.configured ? 502 : 503).json({
          error: gw.error,
          requiresGatewayConfig: !gw.configured,
          payment,
        });
      }
      return res.status(201).json({ payment, gatewayUrl: gw.gatewayUrl });
    }

    if (data.method === 'bkash') {
      const gw = await initiateBkashCheckout({ payment, baseUrl });
      if (!gw.configured || gw.error) {
        return res.status(gw.configured ? 502 : 503).json({
          error: gw.error,
          requiresGatewayConfig: !gw.configured,
          payment,
        });
      }
      return res.status(201).json({ payment, gatewayUrl: gw.gatewayUrl });
    }

    return res.status(201).json({
      message: 'Installment submitted via Bangla QR and marked Pending Verification.',
      payment,
    });
  } catch (err) {
    return res.status(400).json({ error: safeErrorMessage(err) });
  }
});

// SSLCommerz server callbacks & IPN
router.post('/sslcommerz/success', async (req, res) => {
  try {
    const valId = String(req.body?.val_id || '');
    const paymentId = String(req.body?.value_a || '');
    const payment = await db.findById('payments', paymentId);
    if (!payment) return res.redirect('/student/payments?payment=not_found');

    const validation = await validateSslCommerzTransaction(valId, payment.amount);
    if (!validation.valid) {
      await db.updateById('payments', payment._id, {
        status: 'failed',
        gatewayRawResponse: validation.data || { reason: validation.reason },
      });
      return res.redirect('/student/payments?payment=validation_failed');
    }

    await settleVerifiedPayment({
      paymentId: payment._id,
      transactionId: String(req.body?.bank_tran_id || payment.transactionId || ''),
      gatewayValidationId: valId,
      gatewayRawResponse: validation.data,
    });
    return res.redirect(`/student/payments?payment=success&receipt=${payment.receiptNumber}`);
  } catch {
    return res.redirect('/student/payments?payment=error');
  }
});

router.post('/sslcommerz/ipn', async (req, res) => {
  try {
    const valId = String(req.body?.val_id || '');
    const paymentId = String(req.body?.value_a || '');
    const payment = await db.findById('payments', paymentId);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    if (payment.status === 'paid') return res.json({ status: 'already_settled' });

    const validation = await validateSslCommerzTransaction(valId, payment.amount);
    if (!validation.valid) {
      await db.updateById('payments', payment._id, { status: 'failed' });
      return res.status(400).json({ error: validation.reason });
    }
    await settleVerifiedPayment({
      paymentId: payment._id,
      gatewayValidationId: valId,
      gatewayRawResponse: validation.data,
    });
    return res.json({ status: 'validated_and_settled' });
  } catch (err) {
    return res.status(500).json({ error: safeErrorMessage(err) });
  }
});

router.post('/sslcommerz/fail', async (req, res) => {
  const paymentId = String(req.body?.value_a || '');
  if (paymentId) {
    await db.updateById('payments', paymentId, { status: 'failed', gatewayRawResponse: req.body });
  }
  res.redirect('/student/payments?payment=failed');
});

router.post('/sslcommerz/cancel', async (req, res) => {
  const paymentId = String(req.body?.value_a || '');
  if (paymentId) {
    await db.updateById('payments', paymentId, { status: 'failed', gatewayRawResponse: req.body });
  }
  res.redirect('/student/payments?payment=cancelled');
});

// bKash server callback
router.get('/bkash/callback', async (req, res) => {
  const paymentRecordId = String(req.query.paymentRecordId || '');
  const bkashPaymentId = String(req.query.paymentID || '');
  const status = String(req.query.status || '');
  const payment = await db.findById('payments', paymentRecordId);
  if (!payment) return res.redirect('/student/payments?payment=not_found');

  if (status !== 'success' || !bkashPaymentId) {
    await db.updateById('payments', payment._id, { status: 'failed' });
    return res.redirect('/student/payments?payment=cancelled');
  }

  const verification = await executeAndVerifyBkash(bkashPaymentId);
  if (!verification.valid) {
    await db.updateById('payments', payment._id, {
      status: 'failed',
      gatewayRawResponse: verification.data,
    });
    return res.redirect('/student/payments?payment=validation_failed');
  }

  await settleVerifiedPayment({
    paymentId: payment._id,
    transactionId: verification.trxId,
    gatewayValidationId: bkashPaymentId,
    gatewayRawResponse: verification.data,
  });
  return res.redirect(`/student/payments?payment=success&receipt=${payment.receiptNumber}`);
});

router.get('/my', requireAuth, async (req, res) => {
  const payments = await db.find('payments', { studentId: req.user!._id }, { sort: { createdAt: -1 } });
  const courses = await db.find('courses', {});
  const courseMap = new Map(courses.map((c) => [c._id, c.title]));
  res.json({
    payments: payments.map((p) => ({
      ...p,
      courseTitle: courseMap.get(p.courseId) || 'Course',
    })),
  });
});

router.get('/:id/receipt', requireAuth, async (req, res) => {
  const payment = await db.findById('payments', req.params.id);
  if (!payment) return res.status(404).json({ error: 'Receipt not found.' });
  const isPrivileged = ['super_admin', 'admin', 'accountant'].includes(req.user!.role);
  if (!isPrivileged && payment.studentId !== req.user!._id) {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  const enrollment = await db.findById('enrollments', payment.enrollmentId);
  const course = await db.findById('courses', payment.courseId);
  const student = await db.findById('users', payment.studentId);
  const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });

  res.json({
    receipt: {
      receiptNumber: payment.receiptNumber,
      amount: payment.amount,
      method: payment.method,
      status: payment.status,
      transactionId: payment.transactionId || payment.qrReference || 'Pending',
      paidAt: payment.paidAt || payment.createdAt,
      paymentType: payment.paymentType,
      studentName: student?.fullName || enrollment?.fullName || '',
      studentEmail: student?.email || enrollment?.email || '',
      studentPhone: student?.phone || enrollment?.phone || '',
      courseTitle: course?.title || '',
      totalFee: enrollment?.totalFee || 0,
      totalPaid: enrollment?.totalPaid || 0,
      remainingBalance: enrollment?.remainingBalance || 0,
      instituteName: settings?.instituteName || 'Mission Language Training Center',
      instituteAddress: settings?.address || 'Chittagong, Bangladesh',
      institutePhone: settings?.phone || '',
    },
  });
});

router.get('/', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const method = typeof req.query.method === 'string' ? req.query.method : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') filter.status = status;
  if (method && method !== 'all') filter.method = method;

  const payments = await db.find('payments', filter, { sort: { createdAt: -1 } });
  const users = await db.find('users', {});
  const courses = await db.find('courses', {});
  const userMap = new Map(users.map((u) => [u._id, u]));
  const courseMap = new Map(courses.map((c) => [c._id, c]));

  let enriched = payments.map((p) => ({
    ...p,
    studentName: userMap.get(p.studentId)?.fullName || 'Student',
    studentEmail: userMap.get(p.studentId)?.email || '',
    courseTitle: courseMap.get(p.courseId)?.title || 'Course',
  }));

  if (search) {
    enriched = enriched.filter(
      (p) =>
        p.receiptNumber.toLowerCase().includes(search) ||
        (p.transactionId || '').toLowerCase().includes(search) ||
        p.studentName.toLowerCase().includes(search) ||
        p.courseTitle.toLowerCase().includes(search)
    );
  }

  res.json({ payments: enriched });
});

router.post('/:id/verify', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (req, res) => {
  try {
    const result = await settleVerifiedPayment({
      paymentId: req.params.id,
      actor: req.user,
    });
    res.json({
      message: result.alreadySettled ? 'Payment was already verified.' : 'Payment verified and balances updated.',
      payment: result.payment,
      enrollment: result.enrollment,
    });
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

router.post('/:id/reject', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (req, res) => {
  const payment = await db.findById('payments', req.params.id);
  if (!payment) return res.status(404).json({ error: 'Payment not found.' });
  if (payment.status === 'paid') {
    return res.status(400).json({ error: 'Cannot reject an already settled payment. Use refund instead.' });
  }
  const updated = await db.updateById('payments', payment._id, {
    status: 'failed',
    verifiedBy: req.user!._id,
    verifiedAt: new Date().toISOString(),
  });
  await logAudit({
    actor: req.user,
    action: 'PAYMENT_REJECTED',
    entityType: 'Payment',
    entityId: payment._id,
    summary: `Rejected pending payment ${payment.receiptNumber}.`,
  });
  res.json({ payment: updated });
});

router.post('/:id/refund', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (req, res) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : 'Administrative refund';
  const payment = await db.findById('payments', req.params.id);
  if (!payment || payment.status !== 'paid') {
    return res.status(400).json({ error: 'Only paid transactions can be refunded.' });
  }
  const enrollment = await db.findById('enrollments', payment.enrollmentId);
  const updated = await db.updateById('payments', payment._id, {
    status: 'refunded',
    refundedBy: req.user!._id,
    refundedAt: new Date().toISOString(),
    refundReason: reason,
  });
  if (enrollment) {
    const newPaid = Math.max(0, enrollment.totalPaid - payment.amount);
    const newRemaining = Math.max(0, enrollment.totalFee - newPaid);
    await db.updateById('enrollments', enrollment._id, {
      totalPaid: newPaid,
      remainingBalance: newRemaining,
    });
  }
  await logAudit({
    actor: req.user,
    action: 'PAYMENT_REFUNDED',
    entityType: 'Payment',
    entityId: payment._id,
    summary: `Refunded BDT ${payment.amount} (${payment.receiptNumber}). Reason: ${reason}`,
  });
  res.json({ payment: updated });
});

const adjustmentSchema = z.object({
  enrollmentId: z.string().min(1),
  amount: z.number().positive(),
  note: z.string().min(3).max(300),
  allowOverpayment: z.boolean().optional(),
});

router.post('/adjustment', requireAuth, requireRoles('super_admin', 'admin', 'accountant'), async (req, res) => {
  try {
    const parsed = adjustmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid adjustment.' });
    }
    const enrollment = await db.findById('enrollments', parsed.data.enrollmentId);
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found.' });

    const payment = await db.create('payments', {
      receiptNumber: generateReceiptNumber(),
      studentId: enrollment.studentId,
      enrollmentId: enrollment._id,
      courseId: enrollment.courseId,
      paymentType: 'adjustment',
      method: 'manual_adjustment',
      amount: parsed.data.amount,
      status: 'pending_verification',
      proofNote: parsed.data.note,
      transactionId: `ADJ-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`,
    });

    const settled = await settleVerifiedPayment({
      paymentId: payment._id,
      actor: req.user,
      allowOverpaymentAdjustment: Boolean(parsed.data.allowOverpayment),
    });

    res.status(201).json(settled);
  } catch (err) {
    res.status(400).json({ error: safeErrorMessage(err) });
  }
});

export default router;
