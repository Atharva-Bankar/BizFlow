import { useState } from 'react';
import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react';

const PRESET_RANGES = [
  { label: 'All Time', value: '' },
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: 'This Week', value: 'thisWeek' },
  { label: 'Last Week', value: 'lastWeek' },
  { label: 'This Month', value: 'thisMonth' },
  { label: 'Last Month', value: 'lastMonth' },
  { label: 'This Quarter', value: 'thisQuarter' },
  { label: 'This Year', value: 'thisYear' },
  { label: 'Custom Range', value: 'custom' },
];

const DateRangeFilter = ({ selectedRange, onRangeChange, startDate, endDate, onCustomDateChange }) => {
  const [showCustom, setShowCustom] = useState(selectedRange === 'custom');

  const handleSelect = (e) => {
    const val = e.target.value;
    onRangeChange(val);
    setShowCustom(val === 'custom');
  };

  return (
    <div className="date-range-filter" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
      <div className="filter-select-wrapper" style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
        <CalendarIcon size={14} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)', pointerEvents: 'none' }} />
        <select
          className="filter-select"
          value={selectedRange}
          onChange={handleSelect}
          style={{ paddingLeft: '32px' }}
        >
          {PRESET_RANGES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {showCustom && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <input
            type="date"
            className="filter-select"
            value={startDate || ''}
            onChange={(e) => onCustomDateChange(e.target.value, endDate)}
            aria-label="Start date"
          />
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>to</span>
          <input
            type="date"
            className="filter-select"
            value={endDate || ''}
            onChange={(e) => onCustomDateChange(startDate, e.target.value)}
            aria-label="End date"
          />
        </div>
      )}
    </div>
  );
};

export default DateRangeFilter;
