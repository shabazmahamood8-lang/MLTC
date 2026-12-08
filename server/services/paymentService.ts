import crypto from 'crypto';
import { db, withTransactionLock } from '../db/store.ts';
import { logAudit } from './auditService.ts';
import type { PaymentDoc, UserDoc } from '../types/domain.ts';

export function generateReceiptNumber(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `MLTC-${stamp}-${suffix}`;
}

export function isSslCommerzConfigured(): boolean {
  return Boolean(process.env.SSLCOMMERZ_STORE_ID?.trim() && process.env.SSLCOMMERZ_STORE_PASSWORD?.trim());
}

export function isBkashConfigured(): boolean {
  return Boolean(
    process.env.BKASH_APP_KEY?.trim() &&
      process.env.BKASH_APP_SECRET?.trim() &&
      process.env.BKASH_USERNAME?.trim() &&
      process.env.BKASH_PASSWORD?.trim()
  );
}

export async function initiateSslCommerzSession(params: {
  payment: PaymentDoc;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  courseTitle: string;
  baseUrl: string;
}) {
  if (!isSslCommerzConfigured()) {
    return {
      configured: false as const,
      error:
        'SSLCommerz credentials (SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWORD) are not configured on the server.',
    };
  }
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === 'true';
  const endpoint = isLive
    ? 'https://securepay.sslcommerz.com/gwprocess/v4/api.php'
    : 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php';

  const form = new URLSearchParams({
    store_id: process.env.SSLCOMMERZ_STORE_ID!.trim(),
    store_passwd: process.env.SSLCOMMERZ_STORE_PASSWORD!.trim(),
    total_amount: String(params.payment.amount),
    currency: 'BDT',
    tran_id: params.payment.transactionId || params.payment.receiptNumber,
    success_url: `${params.baseUrl}/api/payments/sslcommerz/success`,
    fail_url: `${params.baseUrl}/api/payments/sslcommerz/fail`,
    cancel_url: `${params.baseUrl}/api/payments/sslcommerz/cancel`,
    ipn_url: `${params.baseUrl}/api/payments/sslcommerz/ipn`,
    shipping_method: 'NO',
    product_name: params.courseTitle,
    product_category: 'Education',
    product_profile: 'non-physical-goods',
    cus_name: params.customerName,
    cus_email: params.customerEmail,
    cus_add1: params.customerAddress || 'Chittagong',
    cus_city: 'Chittagong',
    cus_country: 'Bangladesh',
    cus_phone: params.customerPhone,
    value_a: params.payment._id,
  });

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const data = (await resp.json()) as Record<string, unknown>;
  if (data.status !== 'SUCCESS' || !data.GatewayPageURL) {
    return {
      configured: true as const,
      error: String(data.failedreason || 'Failed to initiate SSLCommerz session.'),
    };
  }
  await db.updateById('payments', params.payment._id, {
    gatewaySessionKey: String(data.sessionkey || ''),
    gatewayRawResponse: data,
  });
  return {
    configured: true as const,
    gatewayUrl: String(data.GatewayPageURL),
  };
}

export async function validateSslCommerzTransaction(valId: string, expectedAmount: number) {
  if (!isSslCommerzConfigured()) return { valid: false, reason: 'SSLCommerz not configured' };
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === 'true';
  const base = isLive
    ? 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php'
    : 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php';

  const url = new URL(base);
  url.searchParams.set('val_id', valId);
  url.searchParams.set('store_id', process.env.SSLCOMMERZ_STORE_ID!.trim());
  url.searchParams.set('store_passwd', process.env.SSLCOMMERZ_STORE_PASSWORD!.trim());
  url.searchParams.set('format', 'json');

  const resp = await fetch(url.toString());
  const data = (await resp.json()) as Record<string, unknown>;
  const status = String(data.status || '');
  const paidAmt = Number(data.amount || 0);
  if ((status === 'VALID' || status === 'VALIDATED') && Math.abs(paidAmt - expectedAmount) < 1) {
    return { valid: true, data };
  }
  return { valid: false, reason: `Validation status: ${status}`, data };
}

async function getBkashToken(): Promise<string> {
  const baseUrl = (process.env.BKASH_BASE_URL || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta').replace(/\/$/, '');
  const resp = await fetch(`${baseUrl}/tokenized/checkout/token/grant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      username: process.env.BKASH_USERNAME!.trim(),
      password: process.env.BKASH_PASSWORD!.trim(),
    },
    body: JSON.stringify({
      app_key: process.env.BKASH_APP_KEY!.trim(),
      app_secret: process.env.BKASH_APP_SECRET!.trim(),
    }),
  });
  const data = (await resp.json()) as { id_token?: string; statusMessage?: string };
  if (!data.id_token) {
    throw new Error(data.statusMessage || 'Unable to acquire bKash token.');
  }
  return data.id_token;
}

export async function initiateBkashCheckout(params: {
  payment: PaymentDoc;
  baseUrl: string;
}) {
  if (!isBkashConfigured()) {
    return {
      configured: false as const,
      error:
        'bKash credentials (BKASH_APP_KEY, BKASH_APP_SECRET, BKASH_USERNAME, BKASH_PASSWORD) are not configured on the server.',
    };
  }
  const baseUrl = (process.env.BKASH_BASE_URL || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta').replace(/\/$/, '');
  const idToken = await getBkashToken();
  const resp = await fetch(`${baseUrl}/tokenized/checkout/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: idToken,
      'X-APP-Key': process.env.BKASH_APP_KEY!.trim(),
    },
    body: JSON.stringify({
      mode: '0011',
      payerReference: params.payment.studentId,
      callbackURL: `${params.baseUrl}/api/payments/bkash/callback?paymentRecordId=${params.payment._id}`,
      amount: String(params.payment.amount),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: params.payment.receiptNumber,
    }),
  });
  const data = (await resp.json()) as Record<string, unknown>;
  if (!data.bkashURL || !data.paymentID) {
    return {
      configured: true as const,
      error: String(data.statusMessage || 'Failed to create bKash payment.'),
    };
  }
  await db.updateById('payments', params.payment._id, {
    gatewaySessionKey: String(data.paymentID),
    gatewayRawResponse: data,
  });
  return {
    configured: true as const,
    gatewayUrl: String(data.bkashURL),
  };
}

export async function executeAndVerifyBkash(bkashPaymentId: string) {
  if (!isBkashConfigured()) return { valid: false, reason: 'bKash not configured' };
  const baseUrl = (process.env.BKASH_BASE_URL || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta').replace(/\/$/, '');
  const idToken = await getBkashToken();
  const execResp = await fetch(`${baseUrl}/tokenized/checkout/execute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: idToken,
      'X-APP-Key': process.env.BKASH_APP_KEY!.trim(),
    },
    body: JSON.stringify({ paymentID: bkashPaymentId }),
  });
  const execData = (await execResp.json()) as Record<string, unknown>;
  if (execData.transactionStatus === 'Completed' && execData.trxID) {
    return { valid: true, trxId: String(execData.trxID), data: execData };
  }
  return { valid: false, reason: String(execData.statusMessage || 'bKash execution failed'), data: execData };
}

/**
 * Atomically finalizes a verified payment, prevents duplicate execution and overpayment,
 * generates/updates InstallmentPlan & Installment rows, and activates enrollment.
 */
export async function settleVerifiedPayment(params: {
  paymentId: string;
  actor?: UserDoc | null;
  transactionId?: string;
  gatewayValidationId?: string;
  gatewayRawResponse?: Record<string, unknown>;
  allowOverpaymentAdjustment?: boolean;
}) {
  return withTransactionLock(async () => {
    const payment = await db.findById('payments', params.paymentId);
    if (!payment) {
      throw new Error('Payment record not found.');
    }
    if (payment.status === 'paid') {
      const enrollment = await db.findById('enrollments', payment.enrollmentId);
      return { payment, enrollment, alreadySettled: true };
    }

    const enrollment = await db.findById('enrollments', payment.enrollmentId);
    if (!enrollment) {
      throw new Error('Enrollment record not found.');
    }

    if (!params.allowOverpaymentAdjustment && enrollment.totalPaid + payment.amount > enrollment.totalFee) {
      throw new Error(
        `Payment exceeds remaining course balance of BDT ${enrollment.remainingBalance.toLocaleString()}.`
      );
    }

    const now = new Date().toISOString();
    const updatedPayment = await db.updateById('payments', payment._id, {
      status: 'paid',
      paidAt: now,
      verifiedAt: now,
      verifiedBy: params.actor?._id,
      ...(params.transactionId ? { transactionId: params.transactionId } : {}),
      ...(params.gatewayValidationId ? { gatewayValidationId: params.gatewayValidationId } : {}),
      ...(params.gatewayRawResponse ? { gatewayRawResponse: params.gatewayRawResponse } : {}),
    });

    const newTotalPaid = enrollment.totalPaid + payment.amount;
    const newRemaining = Math.max(0, enrollment.totalFee - newTotalPaid);
    const shouldActivate = enrollment.status === 'pending_payment' || enrollment.status === 'pending_approval';
    const nextEnrollmentStatus =
      newRemaining === 0 && enrollment.status === 'active'
        ? 'active'
        : shouldActivate
          ? 'active'
          : enrollment.status;

    const updatedEnrollment = await db.updateById('enrollments', enrollment._id, {
      totalPaid: newTotalPaid,
      remainingBalance: newRemaining,
      status: nextEnrollmentStatus,
      ...(shouldActivate && params.actor ? { approvedBy: params.actor._id, approvedAt: now } : {}),
    });

    // Increment batch seat count only once when enrollment transitions from pending_payment -> active
    if (enrollment.status === 'pending_payment' && nextEnrollmentStatus === 'active') {
      const batch = await db.findById('batches', enrollment.batchId);
      if (batch) {
        await db.updateById('batches', batch._id, {
          enrolledCount: batch.enrolledCount + 1,
        });
      }
    }

    // Create or update InstallmentPlan & Installments
    let plan = await db.findOne('installmentPlans', { enrollmentId: enrollment._id });
    if (!plan && enrollment.paymentPlan === 'installment' && newRemaining > 0) {
      const course = await db.findById('courses', enrollment.courseId);
      const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });
      const configuredCount = Math.max(1, course?.installmentCount || settings?.defaultInstallmentCount || 4);
      const minInst = settings?.minInstallmentAmount || 5000;
      const calcCount = Math.max(1, Math.min(configuredCount, Math.ceil(newRemaining / minInst)));
      const perInstallment = Math.floor(newRemaining / calcCount);
      const remainder = newRemaining - perInstallment * calcCount;

      plan = await db.create('installmentPlans', {
        enrollmentId: enrollment._id,
        studentId: enrollment.studentId,
        courseId: enrollment.courseId,
        totalFee: enrollment.totalFee,
        initialPaid: newTotalPaid,
        remainingBalance: newRemaining,
        installmentAmount: perInstallment,
        numberOfInstallments: calcCount,
        gracePeriodDays: settings?.gracePeriodDays ?? 5,
        lateFeeAmount: settings?.lateFeeAmount ?? 500,
        status: 'active',
      });

      const baseDate = new Date();
      for (let i = 1; i <= calcCount; i++) {
        const dueDate = new Date(baseDate);
        dueDate.setMonth(dueDate.getMonth() + i);
        const amt = i === calcCount ? perInstallment + remainder : perInstallment;
        await db.create('installments', {
          planId: plan._id,
          enrollmentId: enrollment._id,
          studentId: enrollment.studentId,
          installmentNumber: i,
          label: `Month ${i}`,
          dueAmount: amt,
          paidAmount: 0,
          lateFeeApplied: 0,
          dueDate: dueDate.toISOString().slice(0, 10),
          status: 'pending',
        });
      }
    } else if (plan && payment.paymentType !== 'initial') {
      // Allocate payment across unpaid installments in sequence
      let unallocated = payment.amount;
      const installments = await db.find(
        'installments',
        { planId: plan._id },
        { sort: { installmentNumber: 1 } }
      );
      for (const inst of installments) {
        if (unallocated <= 0) break;
        if (inst.status === 'paid') continue;
        const owed = inst.dueAmount + inst.lateFeeApplied - inst.paidAmount;
        if (owed <= 0) continue;
        const applied = Math.min(unallocated, owed);
        const newInstPaid = inst.paidAmount + applied;
        const fullyPaid = newInstPaid >= inst.dueAmount + inst.lateFeeApplied;
        await db.updateById('installments', inst._id, {
          paidAmount: newInstPaid,
          status: fullyPaid ? 'paid' : 'partial',
          ...(fullyPaid ? { paidAt: now } : {}),
        });
        unallocated -= applied;
      }

      await db.updateById('installmentPlans', plan._id, {
        remainingBalance: newRemaining,
        status: newRemaining === 0 ? 'completed' : 'active',
      });
    }

    await logAudit({
      actor: params.actor,
      action: 'PAYMENT_VERIFIED',
      entityType: 'Payment',
      entityId: payment._id,
      summary: `Verified payment ${payment.receiptNumber} of BDT ${payment.amount.toLocaleString()} via ${payment.method}. Remaining balance: BDT ${newRemaining.toLocaleString()}.`,
      metadata: { enrollmentId: enrollment._id, amount: payment.amount, newTotalPaid, newRemaining },
    });

    return { payment: updatedPayment, enrollment: updatedEnrollment, alreadySettled: false };
  });
}
