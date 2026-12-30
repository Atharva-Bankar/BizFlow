import { Calendar, CreditCard, FileText, UserPlus, Clock } from 'lucide-react';
import { formatDate, timeAgo } from '../utils/formatters';

const TYPE_ICONS = {
  customer_created: UserPlus,
  booking: Calendar,
  invoice: FileText,
  payment: CreditCard,
  default: Clock
};

const ActivityTimeline = ({ items = [], title = 'Activity History' }) => {
  if (!items || items.length === 0) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
        No recent activity recorded.
      </div>
    );
  }

  return (
    <div className="activity-timeline">
      {items.map((item, index) => {
        const IconComponent = TYPE_ICONS[item.type] || TYPE_ICONS.default;
        const badgeClass = item.badge ? `badge-${item.badge}` : 'badge-primary';

        return (
          <div key={item.id || index} className="timeline-item">
            <div className="timeline-marker">
              <div className="timeline-icon">
                <IconComponent size={14} />
              </div>
              {index < items.length - 1 && <div className="timeline-line" />}
            </div>

            <div className="timeline-content">
              <div className="timeline-header">
                <span className="timeline-title">{item.title}</span>
                <span className="timeline-time">{timeAgo(item.date)}</span>
              </div>
              {item.description && (
                <p className="timeline-description">{item.description}</p>
              )}
              <div className="timeline-footer">
                <span className="timeline-date">{formatDate(item.date)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ActivityTimeline;
