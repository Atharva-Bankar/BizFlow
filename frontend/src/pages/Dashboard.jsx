import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DollarSign, TrendingDown, TrendingUp, Users, UserCheck, Calendar, Clock, CheckCircle, Plus, ArrowUpRight } from 'lucide-react';
import { AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { dashboardAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import DateRangeFilter from '../components/DateRangeFilter';
import { formatCurrency, formatDate, formatMonth } from '../utils/formatters';

const BOOKING_COLORS = {
  pending: 'var(--warning)',
  confirmed: 'var(--primary)',
  'in-progress': 'var(--info)',
  completed: 'var(--success)',
  cancelled: 'var(--danger)',
};

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [revenueData, setRevenueData] = useState([]);
  const [bookingsByStatus, setBookingsByStatus] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [popularServices, setPopularServices] = useState([]);
  const [employeeWorkload, setEmployeeWorkload] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('monthly');
  const [selectedRange, setSelectedRange] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      dashboardAPI.getStats({ range: selectedRange, startDate, endDate }),
      dashboardAPI.getBookingData(),
      dashboardAPI.getRecentData(),
    ])
      .then(([statsRes, bookingRes, recentRes]) => {
        if (!active) return;
        setStats(statsRes.data.stats);
        setBookingsByStatus(bookingRes.data.bookingsByStatus || []);
        setRecentBookings(recentRes.data.recentBookings || []);
        setRecentPayments(recentRes.data.recentPayments || []);
        setPopularServices(recentRes.data.popularServices || []);
        setEmployeeWorkload(recentRes.data.employeeWorkload || []);
      })
      .catch((err) => {
        console.error('Dashboard error:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [selectedRange, startDate, endDate]);

  useEffect(() => {
    let active = true;
    dashboardAPI.getRevenue({ period })
      .then((res) => {
        if (!active) return;
        const rev = res.data.revenueData || [];
        const exp = res.data.expenseData || [];
        const months = [...new Set([...rev.map(r => r._id), ...exp.map(e => e._id)])].sort();
        setRevenueData(months.map(m => ({
          month: formatMonth(m),
          Revenue: rev.find(r => r._id === m)?.revenue || 0,
          Expenses: exp.find(e => e._id === m)?.expenses || 0,
        })));
      })
      .catch(() => { /* silent */ });
    return () => { active = false; };
  }, [period]);

  if (loading) return <LoadingSpinner />;

  const pieData = bookingsByStatus.map(b => ({ name: b._id, value: b.count, color: BOOKING_COLORS[b._id] || '#94A3B8' }));

  return (
    <div>
      <div className="hero-banner">
        <div>
          <div className="hero-tag">YOUR BUSINESS COMMAND CENTRE</div>
          <h1 className="hero-title">
            Make today <em>feel lighter</em>, {user?.name?.split(' ')[0] || 'there'}.
          </h1>
          <p className="hero-subtitle">
            Manage bookings, customers, finances and growth from one place.
          </p>
          <div className="hero-actions">
            <button className="btn btn-primary" onClick={() => navigate('/bookings')}>
              <Plus size={14} /> New Booking
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/invoices')}>
              View Invoices <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Date Range Filtering Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ fontFamily: 'Fraunces, serif', fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
          Business Performance Overview
        </h2>
        <DateRangeFilter
          selectedRange={selectedRange}
          onRangeChange={(r) => setSelectedRange(r)}
          startDate={startDate}
          endDate={endDate}
          onCustomDateChange={(s, e) => { setStartDate(s); setEndDate(e); }}
        />
      </div>

      <div className="stats-grid" style={{ marginBottom: '28px' }}>
        <StatCard title="Total Revenue" value={stats?.totalRevenue} isCurrency icon={DollarSign} />
        <StatCard title="Total Expenses" value={stats?.totalExpenses} isCurrency icon={TrendingDown} />
        <StatCard title="Net Profit" value={stats?.netProfit} isCurrency icon={TrendingUp} />
        <StatCard title="Total Customers" value={stats?.totalCustomers} icon={Users} />
        <StatCard title="Total Employees" value={stats?.totalEmployees} icon={UserCheck} />
        <StatCard title="Total Bookings" value={stats?.totalBookings} icon={Calendar} />
        <StatCard title="Pending Payments" value={stats?.pendingPayments} isCurrency icon={Clock} />
        <StatCard title="Completed Orders" value={stats?.completedOrders} icon={CheckCircle} />
      </div>

      {/* Charts Row */}
      <div className="dashboard-charts" style={{ marginBottom: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Revenue & Expenses</h3>
            <div style={{ display: 'flex', gap: '6px' }}>
              {['monthly', 'weekly'].map(p => (
                <button key={p} className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setPeriod(p)}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="card-body">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent-warm)" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="var(--accent-warm)" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}K` : v}`} />
                  <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{ borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow)', fontSize: '13px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="Revenue" stroke="var(--primary)" strokeWidth={2.5} fill="url(#revGrad)" />
                  <Area type="monotone" dataKey="Expenses" stroke="var(--accent-warm)" strokeWidth={2.5} fill="url(#expGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Bookings by Status</h3>
          </div>
          <div className="card-body">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="48%" outerRadius={85} innerRadius={48} dataKey="value" paddingAngle={4}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--text-primary)', boxShadow: 'var(--shadow)', fontSize: '13px' }} />
                  <Legend formatter={v => v.charAt(0).toUpperCase() + v.slice(1)} wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Services & Employee Workload */}
      <div className="dashboard-bottom" style={{ marginBottom: '24px' }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Popular Services</h3></div>
          <div className="card-body">
            {popularServices.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '20px' }}>No data yet</p>
            ) : (
              popularServices.map((s, i) => (
                <div className="popular-service-row" key={i}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="popular-service-rank">{i + 1}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{s.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{s.totalBookings} bookings</div>
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--success)' }}>{formatCurrency(s.totalRevenue)}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3 className="card-title">Employee Workload</h3></div>
          <div className="card-body">
            {employeeWorkload.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '20px' }}>No data yet</p>
            ) : (
              employeeWorkload.map((e, i) => (
                <div className="employee-workload-row" key={i}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{e.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{e.position}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: '13px' }}>{e.totalBookings} assigned</div>
                    <div style={{ fontSize: '12px', color: 'var(--success)' }}>{e.completed} completed</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Bookings & Transactions */}
      <div className="dashboard-bottom">
        <div className="card">
          <div className="card-header"><h3 className="card-title">Recent Bookings</h3></div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr><th>Customer</th><th>Service</th><th>Date</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recentBookings.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>No bookings yet</td></tr>
                ) : recentBookings.map(b => (
                  <tr key={b._id}>
                    <td style={{ fontWeight: 600 }}>{b.customer?.name || 'N/A'}</td>
                    <td>{b.service?.name || 'N/A'}</td>
                    <td>{formatDate(b.date)}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(b.price)}</td>
                    <td><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3 className="card-title">Recent Transactions</h3></div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr><th>Invoice</th><th>Customer</th><th>Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recentPayments.length === 0 ? (
                  <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>No transactions yet</td></tr>
                ) : recentPayments.map(p => (
                  <tr key={p._id}>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{p.invoice?.invoiceNumber || 'N/A'}</td>
                    <td>{p.customer?.name || 'N/A'}</td>
                    <td style={{ fontWeight: 700 }}>{formatCurrency(p.amount)}</td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;