import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Briefcase, DollarSign, Award, CheckCircle, Clock } from 'lucide-react';
import { employeesAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate } from '../utils/formatters';

const EmployeeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('bookings');

  useEffect(() => {
    employeesAPI.getById(id)
      .then(res => setData(res.data))
      .catch(() => navigate('/employees'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const { employee, bookings, tasks, stats } = data;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('/employees')} aria-label="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1>{employee.name}</h1>
            <p>{employee.position} • {employee.department} Department</p>
          </div>
        </div>
        <StatusBadge status={employee.status} />
      </div>

      {/* Performance Metric Cards */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card stat-card-lime">
          <p className="stat-card-label">Revenue Generated</p>
          <p className="stat-card-value">{formatCurrency(stats?.totalRevenue)}</p>
        </div>
        <div className="stat-card stat-card-mint">
          <p className="stat-card-label">Booking Completion Rate</p>
          <p className="stat-card-value">{stats?.completionRate || 0}%</p>
        </div>
        <div className="stat-card stat-card-lavender">
          <p className="stat-card-label">Completed Bookings</p>
          <p className="stat-card-value">{stats?.completedBookings || 0} / {stats?.totalBookings || 0}</p>
        </div>
        <div className="stat-card stat-card-peach">
          <p className="stat-card-label">Tasks Finished</p>
          <p className="stat-card-value">{stats?.completedTasks || 0} / {stats?.totalTasks || 0}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '20px' }}>
        {/* Profile Card */}
        <div>
          <div className="card card-body" style={{ textAlign: 'center', marginBottom: '16px' }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              background: 'var(--dark)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', margin: '0 auto 12px', fontSize: '24px',
              fontFamily: 'Fraunces, serif', fontWeight: 800, color: '#D9E872'
            }}>
              {employee.name.charAt(0)}
            </div>
            <h3 style={{ fontFamily: 'Fraunces, serif', fontWeight: 700, fontSize: '18px' }}>{employee.name}</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{employee.position}</p>
            {employee.skills?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center', marginTop: '12px' }}>
                {employee.skills.map(s => (
                  <span key={s} className="badge badge-primary">{s}</span>
                ))}
              </div>
            )}
          </div>

          <div className="card card-body">
            <h4 style={{ fontWeight: 800, marginBottom: '14px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text-muted)' }}>
              Employment Details
            </h4>
            {[
              { icon: Mail, value: employee.email },
              { icon: Phone, value: employee.phone || 'Not provided' },
              { icon: MapPin, value: employee.address || 'Not provided' },
              { icon: Briefcase, value: `${employee.department} Dept.` },
              { icon: DollarSign, value: `Base Salary: ${formatCurrency(employee.salary)}/mo` },
            ].map(({ icon: Icon, value }) => (
              <div key={value} style={{ display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'flex-start' }}>
                <Icon size={15} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tabular Details */}
        <div className="card">
          <div className="tabs" style={{ padding: '0 20px' }}>
            <div className={`tab ${activeTab === 'bookings' ? 'active' : ''}`} onClick={() => setActiveTab('bookings')}>
              Assigned Bookings ({bookings.length})
            </div>
            <div className={`tab ${activeTab === 'tasks' ? 'active' : ''}`} onClick={() => setActiveTab('tasks')}>
              Tasks Assigned ({tasks.length})
            </div>
          </div>

          <div className="table-wrapper">
            {activeTab === 'bookings' && (
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Service</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No bookings assigned to this employee</td></tr>
                  ) : bookings.map(b => (
                    <tr key={b._id}>
                      <td style={{ fontWeight: 600 }}>{b.customer?.name}</td>
                      <td>{b.service?.name}</td>
                      <td>{formatDate(b.date)}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(b.price)}</td>
                      <td><StatusBadge status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === 'tasks' && (
              <table className="table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Priority</th>
                    <th>Due Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.length === 0 ? (
                    <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No tasks assigned</td></tr>
                  ) : tasks.map(t => (
                    <tr key={t._id}>
                      <td style={{ fontWeight: 600 }}>{t.title}</td>
                      <td><StatusBadge status={t.priority} /></td>
                      <td>{formatDate(t.dueDate)}</td>
                      <td><StatusBadge status={t.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDetail;
