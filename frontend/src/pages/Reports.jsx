import { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { reportsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { formatCurrency, formatMonth, exportToCSV } from '../utils/formatters';

const FILTERS = [
  { label: 'Today', value: 'today' }, { label: 'This Week', value: 'week' },
  { label: 'This Month', value: 'month' }, { label: 'Last Month', value: 'lastMonth' },
  { label: 'This Year', value: 'year' },
];

const PIE_COLORS = ['var(--primary)', 'var(--primary-hover)', '#8FB493', 'var(--accent-warm)', 'var(--info)'];
const STATUS_COLORS = {
  pending: 'var(--warning)',
  confirmed: 'var(--primary)',
  'in-progress': 'var(--info)',
  completed: 'var(--success)',
  cancelled: 'var(--danger)',
};

const Reports = () => {
  const [activeReport, setActiveReport] = useState('revenue');
  const [filter, setFilter] = useState('year');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const reports = [
    { key: 'revenue', label: 'Revenue' },
    { key: 'expenses', label: 'Expenses' },
    { key: 'profit', label: 'Profit' },
    { key: 'bookings', label: 'Bookings' },
    { key: 'customers', label: 'Customers' },
  ];

  useEffect(() => {
    let active = true;
    const fn = {
      revenue: reportsAPI.getRevenue,
      expenses: reportsAPI.getExpenses,
      profit: reportsAPI.getProfit,
      bookings: reportsAPI.getBookings,
      customers: reportsAPI.getCustomers,
    }[activeReport];
    fn({ filter })
      .then((res) => { if (active) setData(res.data); })
      .catch(() => { if (active) setData(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [activeReport, filter]);

  const handleExportCSV = () => {
    if (!data) return;
    const rows = data.data || data.profitData || data.newCustomers || data.monthly || [];
    exportToCSV(rows, `bizflow-${activeReport}-${filter}.csv`);
  };

  const renderChart = () => {
    if (!data) return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No data for this period.</div>;

    if (activeReport === 'revenue') {
      const chartData = (data.data || []).map(d => ({ month: formatMonth(d._id), Revenue: d.total, Bookings: d.count }));
      return (
        <div>
          <div style={{ display: 'flex', gap: '20px', marginBottom: '16px' }}>
            <div className="stat-card" style={{ flex: 1 }}>
              <p className="stat-card-label">Total Revenue</p>
              <p className="stat-card-value">{formatCurrency(data.totalRevenue)}</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="revGrad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => (v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K` : `₹${Math.round(v)}`)} />
              <Tooltip formatter={v => formatCurrency(v)} contentStyle={{ borderRadius: '8px', fontSize: '13px' }} />
              <Area type="monotone" dataKey="Revenue" stroke="var(--primary)" strokeWidth={2} fill="url(#revGrad2)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (activeReport === 'expenses') {
      const pieData = (data.byCategory || []).map((c, i) => ({ name: c._id, value: c.total, color: PIE_COLORS[i % PIE_COLORS.length] }));
      const monthlyData = (data.monthly || []).map(d => ({ month: formatMonth(d._id), Expenses: d.total }));
      return (
        <div>
          <div style={{ display: 'flex', gap: '20px', marginBottom: '16px' }}>
            <div className="stat-card" style={{ flex: 1 }}>
              <p className="stat-card-label">Total Expenses</p>
              <p className="stat-card-value" style={{ color: 'var(--danger)' }}>{formatCurrency(data.totalExpenses)}</p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={90} innerRadius={40} dataKey="value" paddingAngle={3}>
                  {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={v => formatCurrency(v)} contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend formatter={v => v.charAt(0).toUpperCase() + v.slice(1)} wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => (v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K` : `₹${Math.round(v)}`)} />
                <Tooltip formatter={v => formatCurrency(v)} contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Bar dataKey="Expenses" fill="var(--accent-warm)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      );
    }

    if (activeReport === 'profit') {
      const chartData = (data.profitData || []).map(d => ({ month: formatMonth(d.month), Revenue: d.revenue, Expenses: d.expenses, Profit: d.profit }));
      return (
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => (v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}K` : `₹${Math.round(v)}`)} />
            <Tooltip formatter={v => formatCurrency(v)} contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey="Revenue" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Expenses" fill="var(--accent-warm)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Profit" fill="var(--success)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      );
    }

    if (activeReport === 'bookings') {
      const statusData = (data.byStatus || []).map((b, i) => ({ name: b._id, value: b.count, color: STATUS_COLORS[b._id] || PIE_COLORS[i % PIE_COLORS.length] }));
      const monthlyData = (data.monthly || []).map(d => ({ month: formatMonth(d._id), Bookings: d.count }));
      return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" outerRadius={90} dataKey="value" paddingAngle={3}>
                {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
              <Line type="monotone" dataKey="Bookings" stroke="var(--primary)" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      );
    }

    if (activeReport === 'customers') {
      const chartData = (data.newCustomers || []).map(d => ({ month: formatMonth(d._id), 'New Customers': d.count }));
      const topCustomers = data.topCustomers || [];
      return (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Bar dataKey="New Customers" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div>
              <h4 style={{ fontWeight: 700, marginBottom: '10px', fontSize: '13px' }}>Top Customers</h4>
              {topCustomers.slice(0, 6).map((c, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: '13px' }}>
                  <span style={{ fontWeight: 500 }}>{c.name}</span>
                  <span style={{ fontWeight: 700, color: 'var(--success)' }}>{formatCurrency(c.totalSpent)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Reports & Analytics</h1><p>Detailed business insights and performance metrics</p></div>
        <button className="btn btn-secondary" onClick={handleExportCSV}><Download size={15} /> Export CSV</button>
      </div>

      {/* Report Tabs */}
      <div className="tabs" style={{ marginBottom: '20px' }}>
        {reports.map(r => (
          <div key={r.key} className={`tab ${activeReport === r.key ? 'active' : ''}`} onClick={() => setActiveReport(r.key)}>{r.label}</div>
        ))}
      </div>

      {/* Time Filters */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {FILTERS.map(f => (
          <button key={f.value} className={`btn btn-sm ${filter === f.value ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(f.value)}>{f.label}</button>
        ))}
      </div>

      <div className="card card-body">
        {loading ? <LoadingSpinner /> : renderChart()}
      </div>
    </div>
  );
};

export default Reports;