function emitNotification(io, notification) {
  if (!io || !notification) return;
  const doc = typeof notification.toObject === 'function' ? notification.toObject() : notification;
  const { readBy: _readBy, ...payload } = doc;
  const target = payload.user ? String(payload.user) : 'role:admin';
  io.to(target).emit('notification:new', { ...payload, isRead: false });
}

module.exports = { emitNotification };
