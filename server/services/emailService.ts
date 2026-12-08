import nodemailer from 'nodemailer';
import { db } from '../db/store.ts';
import type { EmailLogDoc } from '../types/domain.ts';

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export async function sendEmail(params: {
  recipientEmail: string;
  recipientName?: string;
  eventType: EmailLogDoc['eventType'];
  subject: string;
  html: string;
  bodyPreview: string;
  actionUrl?: string;
}): Promise<{ log: EmailLogDoc; smtpConfigured: boolean }> {
  const fromAddress = process.env.EMAIL_FROM?.trim() || 'Mission Language Training Center <noreply@missionltc.edu.bd>';
  const configured = isSmtpConfigured();

  const log = await db.create('emailLogs', {
    recipientEmail: params.recipientEmail,
    recipientName: params.recipientName || '',
    eventType: params.eventType,
    subject: params.subject,
    bodyPreview: params.bodyPreview,
    actionUrl: params.actionUrl,
    status: 'queued',
  });

  if (!configured) {
    const updated = await db.updateById('emailLogs', log._id, {
      status: 'queued',
      providerResponse: 'SMTP_HOST / SMTP_USER / SMTP_PASS not configured. Verification link stored in Email Logs for preview.',
    });
    return { log: updated || log, smtpConfigured: false };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!.trim(),
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!.trim(),
      },
    });

    const info = await transporter.sendMail({
      from: fromAddress,
      to: params.recipientEmail,
      subject: params.subject,
      html: params.html,
    });

    const updated = await db.updateById('emailLogs', log._id, {
      status: 'sent',
      providerResponse: `Accepted: ${info.messageId}`,
      sentAt: new Date().toISOString(),
    });
    return { log: updated || log, smtpConfigured: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown SMTP delivery error';
    const updated = await db.updateById('emailLogs', log._id, {
      status: 'failed',
      providerResponse: msg,
    });
    return { log: updated || log, smtpConfigured: true };
  }
}
