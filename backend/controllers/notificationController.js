const Notification = require('../models/Notification');
// New and legacy unaddressed notices are admin-only, not public.
function audience(user) {
  const personal = { user: user._id };
  return user.role === 'admin' ? { $or: [personal, { user: null }] } : personal;
}
async function getNotifications(req, res, next) {
  try {
    const query = audience(req.user);
    const [rows, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).limit(50).lean(),
      Notification.countDocuments({ ...query, isRead: false, readBy: { $ne: req.user._id } }),
    ]);
    const notifications = rows.map(({ readBy = [], ...item }) => ({
      ...item,
      isRead: item.isRead || readBy.some((id) => id.equals(req.user._id)),
    }));
    res.json({ success: true, notifications, unreadCount });
  } catch (err) {
    next(err);
  }
}
function mark(all) {
  return async (req, res, next) => {
    try {
      const query = audience(req.user);
      if (!all) query._id = req.params.id;
      const result = await Notification.updateMany(query, { $addToSet: { readBy: req.user._id } });
      if (!all && !result.matchedCount)
        return res.status(404).json({ success: false, message: 'Notification not found' });
      res.json({ success: true, message: 'Marked as read' });
    } catch (err) {
      next(err);
    }
  };
}
module.exports = { getNotifications, markAsRead: mark(false), markAllAsRead: mark(true) };
