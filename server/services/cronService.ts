import cron from 'node-cron';
import { db } from '../db/store.ts';
import { retryFailedSmsQueue, queueSmsNotification } from './smsService.ts';
import { sendEmail } from './emailService.ts';

export async function runMaintenanceJobs() {
  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);

  // 1. Expire past-due notices
  const activeNotices = await db.find('notices', { status: 'published' });
  for (const notice of activeNotices) {
    if (notice.expiryDate && notice.expiryDate < today) {
      await db.updateById('notices', notice._id, { status: 'expired' });
    }
  }
  const scheduledNotices = await db.find('notices', { status: 'scheduled' });
  for (const notice of scheduledNotices) {
    if (notice.publishDate <= today) {
      await db.updateById('notices', notice._id, { status: 'published' });
    }
  }

  // 2. Mark overdue installments and send due/overdue reminders
  const settings = await db.findOne('websiteSettings', { singletonKey: 'primary' });
  const graceDays = settings?.gracePeriodDays ?? 5;
  const openInstallments = await db.find('installments', { status: { $in: ['pending', 'partial'] } });

  for (const inst of openInstallments) {
    const due = new Date(inst.dueDate);
    const graceDeadline = new Date(due);
    graceDeadline.setDate(graceDeadline.getDate() + graceDays);
    const nowDate = new Date();

    if (nowDate > graceDeadline && inst.status !== 'overdue') {
      await db.updateById('installments', inst._id, { status: 'overdue' });
      const student = await db.findById('users', inst.studentId);
      if (student && student.smsConsent !== false) {
        const balance = inst.dueAmount - inst.paidAmount;
        await queueSmsNotification({
          idempotencyKey: `overdue_inst_${inst._id}`,
          studentId: student._id,
          recipientName: student.fullName,
          phone: student.phone,
          eventType: 'overdue_reminder',
          message: `Dear ${student.fullName}, your ${inst.label} installment of BDT ${balance} (due ${inst.dueDate}) is overdue. Please settle at Mission Language Training Center.`,
        });
        await sendEmail({
          recipientEmail: student.email,
          recipientName: student.fullName,
          eventType: 'installment_reminder',
          subject: `Overdue Installment Reminder: ${inst.label}`,
          bodyPreview: `Your ${inst.label} installment of BDT ${balance} was due on ${inst.dueDate}.`,
          html: `<p>Dear ${student.fullName},</p><p>Your <strong>${inst.label}</strong> installment of <strong>BDT ${balance.toLocaleString()}</strong> was due on ${inst.dueDate}. Please complete payment via your Student Dashboard.</p>`,
        });
      }
    }
  }

  // 3. Auto-submit expired exam attempts
  const inProgressAttempts = await db.find('examAttempts', { status: 'in_progress' });
  for (const attempt of inProgressAttempts) {
    if (new Date(attempt.expiresAt).getTime() + 30_000 < Date.now()) {
      await db.updateById('examAttempts', attempt._id, {
        status: 'auto_submitted',
        submittedAt: nowIso,
      });
    }
  }

  // 4. Retry failed SMS deliveries safely
  await retryFailedSmsQueue();
}

export function startScheduledJobs() {
  // Run every 15 minutes
  cron.schedule('*/15 * * * *', () => {
    void runMaintenanceJobs().catch((err) => console.error('Scheduled job error:', err));
  });
  // Run initial check 5 seconds after startup
  setTimeout(() => {
    void runMaintenanceJobs().catch((err) => console.error('Startup maintenance error:', err));
  }, 5000);
}
