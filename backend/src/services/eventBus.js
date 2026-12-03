import { EventEmitter } from 'events';

class AdminEventBus extends EventEmitter {}

export const adminEventBus = new AdminEventBus();
adminEventBus.setMaxListeners(50);

export function emitAdminEvent(type, summary, payload = {}) {
  adminEventBus.emit('admin-event', {
    type,
    summary,
    payload,
    timestamp: new Date().toISOString(),
  });
}
