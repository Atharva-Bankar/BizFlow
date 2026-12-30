import { formatCurrency } from '../utils/formatters';

const StatCard = ({ title, value, icon: Icon, isCurrency = false, prefix = '', suffix = '' }) => {
  const displayValue = isCurrency ? formatCurrency(value) : `${prefix}${Number(value || 0).toLocaleString('en-IN')}${suffix}`;

  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <div>
          <p className="stat-card-label">{title}</p>
          <p className="stat-card-value">{displayValue}</p>
        </div>
        {Icon && (
          <div className="stat-card-icon">
            <Icon size={20} />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;