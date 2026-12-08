import { db, withTransactionLock } from '../db/store.ts';
import type { SMSLogDoc } from '../types/domain.ts';

function isSmsConfigured(): boolean {
  return Boolean(process.env.SMS_API_URL?.trim() && process.env.SMS_API_KEY?.trim());
}

export async function dispatchSmsLog(smsId: string): Promise<SMSLogDoc | null> {
  const existing = await db.findById('smsLogs', smsId);
  if (!existing || existing.status === 'sent') return existing;

  const now = new Date().toISOString();
  if (!isSmsConfigured()) {
    return db.updateById('smsLogs', smsId, {
      status: 'failed',
      attempts: existing.attempts + 1,
      lastAttemptAt: now,
      providerResponse: 'SMS gateway not configured (missing SMS_API_URL or SMS_API_KEY).',
    });
  }

  try {
    const response = await fetch(process.env.SMS_API_URL!.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.SMS_API_KEY!.trim()}`,
      },
      body: JSON.stringify({
        api_key: process.env.SMS_API_KEY!.trim(),
        api_secret: process.env.SMS_API_SECRET?.trim() || '',
        senderid: process.env.SMS_SENDER_ID?.trim() || 'MLTC',
        number: existing.phone,
        message: existing.message,
      }),
    });

    const text = await response.text();
    if (!response.ok) {
      return db.updateById('smsLogs', smsId, {
        status: 'failed',
        attempts: existing.attempts + 1,
        lastAttemptAt: now,
        providerResponse: `HTTP ${response.status}: ${text.slice(0, 300)}`,
      });
    }

    return db.updateById('smsLogs', smsId, {
      status: 'sent',
      attempts: existing.attempts + 1,
      lastAttemptAt: now,
      sentAt: now,
      providerResponse: text.slice(0, 300) || 'Gateway accepted SMS request',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'SMS gateway network error';
    return db.updateById('smsLogs', smsId, {
      status: 'failed',
      attempts: existing.attempts + 1,
      lastAttemptAt: now,
      providerResponse: msg,
    });
  }
}

export async function queueSmsNotification(params: {
  idempotencyKey: string;
  studentId?: string;
  recipientName: string;
  phone: string;
  eventType: SMSLogDoc['eventType'];
  message: string;
}): Promise<{ log: SMSLogDoc; deduplicated: boolean }> {
  return withTransactionLock(async () => {
    const existing = await db.findOne('smsLogs', { idempotencyKey: params.idempotencyKey });
    if (existing) {
      return { log: existing, deduplicated: true };
    }
    const created = await db.create('smsLogs', {
      idempotencyKey: params.idempotencyKey,
      studentId: params.studentId,
      recipientName: params.recipientName,
      phone: params.phone,
      eventType: params.eventType,
      message: params.message,
      status: 'queued',
      attempts: 0,
    });
    // Process immediately in background without blocking caller
    void dispatchSmsLog(created._id);
    return { log: created, deduplicated: false };
  });
}

export async function retryFailedSmsQueue(): Promise<number> {
  const failed = await db.find('smsLogs', { status: 'failed' });
  let retried = 0;
  for (const item of failed) {
    if (item.attempts < 3 && isSmsConfigured()) {
      await dispatchSmsLog(item._id);
      retried++;
    }
  }
  return retried;
}
