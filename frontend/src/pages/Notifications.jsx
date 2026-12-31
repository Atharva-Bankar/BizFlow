import { useState, useEffect } from 'react';
import { Bell, CalendarDays, Check, CheckSquare2, CreditCard, FileText, UserRound } from 'lucide-react';
import { notificationsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { timeAgo } from '../utils/formatters';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    notificationsAPI.getAll()
      .then((res) => {
        if (!active) return;
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => { /* silent */ })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* silent */ }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      setSuccessMsg('All notifications marked as read');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { /* silent */ }
  };

  const typeColors = {
    booking: 'var(--primary)', payment: 'var(--success)', invoice: 'var(--warning)',
    customer: 'var(--info)', task: 'var(--danger)', system: 'var(--text-muted)',
  };
  const typeIcons = { booking: CalendarDays, payment: CreditCard, invoice: FileText, customer: UserRound, task: CheckSquare2, system: Bell };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
          <p>{unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}</p>
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-secondary" onClick={handleMarkAllRead}><Check size={15} /> Mark all as read</button>
        )}
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {loading ? <LoadingSpinner /> : notifications.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" message="You're all caught up! Notifications will appear here when there's activity." />
      ) : (
        <div className="card">
          {notifications.map((n, i) => (
            <div
              key={n._id}
              style={{
                display: 'flex', gap: '14px', padding: '16px 20px',
                borderBottom: i < notifications.length - 1 ? '1px solid var(--border)' : 'none',
                background: n.isRead ? 'transparent' : 'var(--primary-light)',
                cursor: n.isRead ? 'default' : 'pointer',
                transition: 'var(--transition)',
              }}
              onClick={() => !n.isRead && handleMarkRead(n._id)}
            >
              <div style={{ width: '40px', height: '40px', borderRadius: 'var(--radius)', background: 'var(--bg-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {(() => { const Icon = typeIcons[n.type] || Bell; return <Icon size={18} color={typeColors[n.type] || 'var(--text-muted)'} />; })()}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h4 style={{ fontWeight: 700, fontSize: '14px' }}>{n.title}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{timeAgo(n.createdAt)}</span>
                    {!n.isRead && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--primary)', flexShrink: 0 }} />}
                  </div>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '3px' }}>{n.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
