import { db } from '../db/repository.js';

export async function recordAudit(req, { action, resource, resourceId = '', details = '' }) {
  try {
    await db.auditLogs.create({
      adminId: req.admin?.id || 'system',
      adminEmail: req.admin?.email || 'system',
      action,
      resource,
      resourceId: String(resourceId || ''),
      details: String(details || '').slice(0, 500),
      ip: req.ip || req.socket?.remoteAddress || '',
      userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
    });
  } catch (err) {
    console.error('[AuditLog] Failed to persist audit log:', err.message);
  }
}
