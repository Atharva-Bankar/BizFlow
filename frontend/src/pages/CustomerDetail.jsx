import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, Clock, TrendingUp, CheckCircle2, XCircle } from 'lucide-react';
import { customersAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import ActivityTimeline from '../components/ActivityTimeline';
import { formatCurrency, formatDate } from '../utils/formatters';

const CustomerDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('timeline');

  useEffect(() => {
    customersAPI.getById(id)
      .then(res => setData(res.data))
      .catch(() => navigate('/customers'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading) return <LoadingSpinner />;
  if (!data) return null;

  const { customer, bookings, orders, invoices, payments, stats, lastBooking, timeline } = data;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('/customers')} aria-label="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1>{customer.name}</h1>
            <p>Customer 360 Overview & Complete Lifetime History</p>
          </div>
        </div>
        <StatusBadge status={customer.status} />
      </div>

      {/* Customer 360 Summary Cards Row */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card stat-card-lime">
          <p className="stat-card-label">Total Spending</p>
          <p className="stat-card-value">{formatCurrency(stats?.totalSpending)}</p>
        </div>
        <div className="stat-card stat-card-rose">
          <p className="stat-card-label">Outstanding Balance</p>
          <p className="stat-card-value">{formatCurrency(stats?.outstanding)}</p>
        </div>
        <div className="stat-card stat-card-mint">
          <p className="stat-card-label">Completed Bookings</p>
          <p className="stat-card-value">{stats?.completedBookings || 0} / {stats?.totalBookings || 0}</p>
        </div>
        <div className="stat-card stat-card-lavender">
          <p className="stat-card-label">Avg Transaction Value</p>
          <p className="stat-card-value">{formatCurrency(stats?.averageTransactionValue)}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 290px) minmax(0, 1fr)', gap: '18px' }}>
        {/* Profile Details Column */}
        <div>
          <div className="card card-body" style={{ textAlign: 'center', marginBottom: '16px' }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              background: 'var(--dark)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', margin: '0 auto 12px', fontSize: '24px',
              fontFamily: 'Fraunces, serif', fontWeight: 800, color: '#D9E872'
            }}>
              {customer.name.charAt(0)}
            </div>
            <h3 style={{ fontFamily: 'Fraunces, serif', fontWeight: 700, fontSize: '18px' }}>{customer.name}</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {[customer.city, customer.state].filter(Boolean).join(', ') || 'Location not provided'}
            </p>
            {lastBooking && (
              <div style={{ marginTop: '12px', padding: '8px 12px', background: 'var(--bg)', borderRadius: 'var(--radius)', fontSize: '12px', color: 'var(--text-secondary)' }}>
                <strong>Last Booking:</strong> {lastBooking.service?.name} on {formatDate(lastBooking.date)}
              </div>
            )}
          </div>

          <div className="card card-body">
            <h4 style={{ fontWeight: 800, marginBottom: '14px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--text-muted)' }}>
              Customer Details
            </h4>
            {[
              { icon: Mail, value: customer.email },
              { icon: Phone, value: customer.phone || 'Not provided' },
              { icon: MapPin, value: `${customer.address || ''} ${customer.city || ''} ${customer.state || ''}`.trim() || 'Not provided' },
              { icon: Calendar, value: customer.dateOfBirth ? formatDate(customer.dateOfBirth) : 'Not provided' },
            ].map(({ icon: Icon, value }, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'flex-start' }}>
                <Icon size={15} style={{ color: 'var(--primary)', marginTop: '2px', flexShrink: 0 }} />
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{value}</span>
              </div>
            ))}
            {customer.notes && (
              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Notes:</span>
                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>{customer.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* 360 Tabs Column */}
        <div className="card">
          <div className="tabs" style={{ padding: '0 20px' }}>
            {[
              ['timeline', 'Activity Timeline'],
              ['bookings', `Bookings (${bookings.length})`],
              ['invoices', `Invoices (${invoices.length})`],
              ['payments', `Payments (${payments.length})`],
              ['orders', `Orders (${orders.length})`]
            ].map(([key, label]) => (
              <div
                key={key}
                className={`tab ${activeTab === key ? 'active' : ''}`}
                onClick={() => setActiveTab(key)}
              >
                {label}
              </div>
            ))}
          </div>

          {activeTab === 'timeline' && (
            <div style={{ padding: '24px' }}>
              <ActivityTimeline items={timeline || []} />
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Employee</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No bookings found</td></tr>
                  ) : bookings.map(b => (
                    <tr key={b._id}>
                      <td style={{ fontWeight: 600 }}>{b.service?.name}</td>
                      <td>{b.employee?.name || '—'}</td>
                      <td>{formatDate(b.date)}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(b.price)}</td>
                      <td><StatusBadge status={b.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Date</th>
                    <th>Due Date</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No invoices found</td></tr>
                  ) : invoices.map(i => (
                    <tr key={i._id}>
                      <td style={{ fontWeight: 700, color: 'var(--dark)' }}>{i.invoiceNumber}</td>
                      <td>{formatDate(i.invoiceDate)}</td>
                      <td>{formatDate(i.dueDate)}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(i.total)}</td>
                      <td><StatusBadge status={i.paymentStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Invoice #</th>
                    <th>Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No payments found</td></tr>
                  ) : payments.map(p => (
                    <tr key={p._id}>
                      <td>{formatDate(p.paymentDate)}</td>
                      <td style={{ fontWeight: 600 }}>{p.invoice?.invoiceNumber || '—'}</td>
                      <td style={{ textTransform: 'capitalize' }}>{p.paymentMethod?.replace('-', ' ')}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(p.amount)}</td>
                      <td><StatusBadge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>No orders found</td></tr>
                  ) : orders.map(o => (
                    <tr key={o._id}>
                      <td style={{ fontWeight: 700, color: 'var(--dark)' }}>{o.orderNumber}</td>
                      <td>{formatDate(o.createdAt)}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(o.totalAmount)}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td><StatusBadge status={o.paymentStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerDetail;
