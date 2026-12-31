import {useAuth} from '../context/AuthContext';
import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, Calendar } from 'lucide-react';
import { bookingsAPI, customersAPI, servicesAPI, employeesAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate } from '../utils/formatters';

const BOOKING_STATUSES = ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled'];
const EMPTY_FORM = { customer: '', service: '', employee: '', date: '', time: '', price: '', status: 'pending', notes: '' };

const Bookings = () => {
  const { isCustomer, isAdmin }=useAuth();
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editBooking, setEditBooking] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);

  const fetchBookings = useCallback(async () => {
    try {
      const res = await bookingsAPI.getAll({ status: statusFilter, startDate, endDate, page, limit: 10 });
      setBookings(res.data.bookings);
      setPagination(res.data.pagination);
    } catch { setError('Failed to load bookings'); }
    finally { setLoading(false); }
  }, [statusFilter, startDate, endDate, page]);

  useEffect(() => {
    let active = true;
    bookingsAPI.getAll({ status: statusFilter, startDate, endDate, page, limit: 10 })
      .then((res) => {
        if (!active) return;
        setBookings(res.data.bookings);
        setPagination(res.data.pagination);
      })
      .catch(() => { if (active) setError('Failed to load bookings'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, startDate, endDate, page]);

  useEffect(() => {
    if (!isCustomer()) customersAPI.getAll({ limit: 100 }).then(r => setCustomers(r.data.customers || []));
    servicesAPI.getAll({ limit: 100, status: 'active' }).then(r => setServices(r.data.services || []));
    if (!isCustomer()) employeesAPI.getAll({ limit: 100, status: 'active' }).then(r => setEmployees(r.data.employees || []));
  }, [isCustomer]);

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(prev => {
      const next = { ...prev, [name]: value };
      // Auto-fill price from service
      if (name === 'service') {
        const svc = services.find(s => s._id === value);
        if (svc) next.price = svc.price;
      }
      return next;
    });
  };

  const openAdd = () => { setForm(EMPTY_FORM); setEditBooking(null); setShowModal(true); };
  const openEdit = (b) => {
    setForm({
      customer: b.customer?._id || '', service: b.service?._id || '', employee: b.employee?._id || '',
      date: b.date ? b.date.split('T')[0] : '', time: b.time || '', price: b.price, status: b.status, notes: b.notes || ''
    });
    setEditBooking(b);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    const payload = { ...form, price: Number(form.price) };
    try {
      if (editBooking) { await bookingsAPI.update(editBooking._id, payload); setSuccessMsg('Booking updated'); }
      else { await bookingsAPI.create(payload); setSuccessMsg('Booking created'); }
      setShowModal(false);
      fetchBookings();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to save booking'); }
    finally { setFormLoading(false); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await bookingsAPI.delete(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Booking deleted');
      fetchBookings();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to delete booking'); }
    finally { setDeleteLoading(false); }
  };

  const filtered = search
    ? bookings.filter(b =>
        b.customer?.name?.toLowerCase().includes(search.toLowerCase()) ||
        b.service?.name?.toLowerCase().includes(search.toLowerCase()) ||
        b.employee?.name?.toLowerCase().includes(search.toLowerCase())
      )
    : bookings;

  return (
    <div>
      <div className="page-header">
        <div><h1>Bookings</h1><p>Manage appointments and service bookings</p></div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> New Booking</button>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="card">
        <div className="filters-bar" style={{ padding: '16px 20px 0' }}>
          <div className="search-box">
            <Search />
            <input placeholder="Search customer, service, employee..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            {BOOKING_STATUSES.map(s => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
          </select>
          <input className="filter-select" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder="From" title="Start date" />
          <input className="filter-select" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} placeholder="To" title="End date" />
          {(startDate || endDate || statusFilter) && (
            <button className="btn btn-ghost btn-sm" onClick={() => { setStartDate(''); setEndDate(''); setStatusFilter(''); }}>Clear</button>
          )}
        </div>

        {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
          <EmptyState icon={Calendar} title="No bookings found" message="Create your first booking." action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> New Booking</button>} />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr><th>Customer</th><th>Service</th><th>Employee</th><th>Date & Time</th><th>Amount</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {filtered.map(b => (
                    <tr key={b._id}>
                      <td style={{ fontWeight: 600 }}>{b.customer?.name || '—'}</td>
                      <td>{b.service?.name || '—'}</td>
                      <td>{b.employee?.name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{formatDate(b.date)}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{b.time}</div>
                      </td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(b.price)}</td>
                      <td><StatusBadge status={b.status} /></td>
                      <td>
                        <div className="table-actions">
{!isCustomer() && (                          <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => openEdit(b)}><Edit2 size={15} /></button>)}
{isAdmin() && (                          <button className="btn btn-ghost btn-icon" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => setDeleteTarget(b)}><Trash2 size={15} /></button>)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">Showing {filtered.length} of {pagination.total} bookings</span>
                <div className="pagination-controls">
                  <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button>
                  {Array.from({ length: pagination.pages }, (_, i) => (
                    <button key={i} className={`pagination-btn ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
                  ))}
                  <button className="pagination-btn" disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)}>›</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editBooking ? 'Edit Booking' : 'New Booking'}>
        <form onSubmit={handleSubmit}>
{!isCustomer() && (          <div className="form-group">
            <label className="form-label">Customer <span className="required">*</span></label>
            <select className="form-control" name="customer" value={form.customer} onChange={handleChange} required>
              <option value="">Select customer</option>
              {customers.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>)}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Service <span className="required">*</span></label>
              <select className="form-control" name="service" value={form.service} onChange={handleChange} required>
                <option value="">Select service</option>
                {services.map(s => <option key={s._id} value={s._id}>{s.name} – ₹{s.price}</option>)}
              </select>
            </div>
{!isCustomer() && (            <div className="form-group">
              <label className="form-label">Assign Employee</label>
              <select className="form-control" name="employee" value={form.employee} onChange={handleChange}>
                <option value="">Unassigned</option>
                {employees.map(e => <option key={e._id} value={e._id}>{e.name}</option>)}
              </select>
            </div>)}
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date <span className="required">*</span></label>
              <input className="form-control" type="date" name="date" value={form.date} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Time <span className="required">*</span></label>
              <input className="form-control" type="time" name="time" value={form.time} onChange={handleChange} required /> <small>India time (IST)</small>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Price (₹) <span className="required">*</span></label>
              <input className="form-control" type="number" name="price" value={form.price} onChange={handleChange} readOnly min="0" />
            </div>
{!isCustomer() && (            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" name="status" value={form.status} onChange={handleChange}>
                {BOOKING_STATUSES.map(s => <option key={s} value={s}>{s.replace('-', ' ')}</option>)}
              </select>
            </div>)}
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-control" name="notes" value={form.notes} onChange={handleChange} placeholder="Additional notes..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? 'Saving...' : 'Save Booking'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Booking" message="Are you sure you want to delete this booking?" confirmText="Delete" loading={deleteLoading} />
    </div>
  );
};

export default Bookings;