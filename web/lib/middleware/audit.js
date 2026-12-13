import { db } from '../db/repository.js';
import { clientIp } from './security.js';

/** `admin` is the resolved admin object from requireAdmin (or null/undefined for system actions). */
export async function recordAudit(request, admin, { action, resource, resourceId = '', details = '' }) {
  try {
    await db.auditLogs.create({
      adminId: admin?.id || 'system',
      adminEmail: admin?.email || 'system',
      action,
      resource,
      resourceId: String(resourceId || ''),
      details: String(details || '').slice(0, 500),
      ip: clientIp(request),
      userAgent: String(request.headers.get('user-agent') || '').slice(0, 200),
    });
  } catch (err) {
    console.error('[AuditLog] Failed to persist audit log:', err.message);
  }
}
