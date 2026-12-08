import { db } from '../db/store.ts';
import type { UserDoc, UserRole } from '../types/domain.ts';

export async function logAudit(params: {
  actor?: Pick<UserDoc, '_id' | 'fullName' | 'role'> | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.create('auditLogs', {
      actorId: params.actor?._id || 'system',
      actorName: params.actor?.fullName || 'Automated System',
      actorRole: (params.actor?.role || 'system') as UserRole | 'system',
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      summary: params.summary,
      metadata: params.metadata || {},
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}
