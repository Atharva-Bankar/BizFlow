import { getStatusVariant } from '../utils/formatters';

const StatusBadge = ({ status }) => {
  const variant = getStatusVariant(status);
  return (
    <span className={`badge badge-${variant}`}>
      {status?.replace(/-/g, ' ')}
    </span>
  );
};

export default StatusBadge;
