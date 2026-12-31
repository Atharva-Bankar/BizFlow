import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit2, Trash2, Users } from 'lucide-react';
import { customersAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate } from '../utils/formatters';

const EMPTY_FORM = { name: '', email: '', phone: '', address: '', city: '', state: '', dateOfBirth: '', status: 'active', notes: '' };

const CustomerForm = ({ form, onChange, onSubmit, loading, onClose }) => (
  <form onSubmit={onSubmit}>
    <div className="form-row">
      <div className="form-group">
        <label className="form-label">Full Name <span className="required">*</span></label>
        <input className="form-control" name="name" value={form.name} onChange={onChange} required placeholder="John Doe" />
      </div>
      <div className="form-group">
        <label className="form-label">Email <span className="required">*</span></label>
        <input className="form-control" type="email" name="email" value={form.email} onChange={onChange} required placeholder="john@example.com" />
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label className="form-label">Phone</label>
        <input className="form-control" name="phone" value={form.phone} onChange={onChange} placeholder="+91 9876543210" />
      </div>
      <div className="form-group">
        <label className="form-label">Status</label>
        <select className="form-control" name="status" value={form.status} onChange={onChange}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
    </div>
    <div className="form-group">
      <label className="form-label">Address</label>
      <input className="form-control" name="address" value={form.address} onChange={onChange} placeholder="Street address" />
    </div>
    <div className="form-row">
      <div className="form-group">
        <label className="form-label">City</label>
        <input className="form-control" name="city" value={form.city} onChange={onChange} placeholder="Mumbai" />
      </div>
      <div className="form-group">
        <label className="form-label">State</label>
        <input className="form-control" name="state" value={form.state} onChange={onChange} placeholder="Maharashtra" />
      </div>
    </div>
    <div className="form-group">
      <label className="form-label">Date of Birth</label>
      <input className="form-control" type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={onChange} />
    </div>
    <div className="form-group">
      <label className="form-label">Notes</label>
      <textarea className="form-control" name="notes" value={form.notes} onChange={onChange} placeholder="Additional notes..." rows={3} />
    </div>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
      <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Save Customer'}</button>
    </div>
  </form>
);

const Customers = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editCustomer, setEditCustomer] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const fetchCustomers = useCallback(async () => {
    try {
      const res = await customersAPI.getAll({ search, status: statusFilter, page, limit: 10 });
      setCustomers(res.data.customers);
      setPagination(res.data.pagination);
    } catch { setError('Failed to load customers'); }
    finally { setLoading(false); }
  }, [search, statusFilter, page]);

  useEffect(() => {
    let active = true;
    customersAPI.getAll({ search, status: statusFilter, page, limit: 10 })
      .then((res) => {
        if (!active) return;
        setCustomers(res.data.customers);
        setPagination(res.data.pagination);
      })
      .catch(() => { if (active) setError('Failed to load customers'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, statusFilter, page]);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const openAdd = () => { setForm(EMPTY_FORM); setEditCustomer(null); setShowModal(true); };
  const openEdit = (c) => {
    setForm({ name: c.name, email: c.email, phone: c.phone || '', address: c.address || '', city: c.city || '', state: c.state || '', dateOfBirth: c.dateOfBirth ? c.dateOfBirth.split('T')[0] : '', status: c.status, notes: c.notes || '' });
    setEditCustomer(c);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (editCustomer) {
        await customersAPI.update(editCustomer._id, form);
        setSuccessMsg('Customer updated successfully');
      } else {
        await customersAPI.create(form);
        setSuccessMsg('Customer added successfully');
      }
      setShowModal(false);
      fetchCustomers();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save customer');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await customersAPI.delete(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Customer deleted');
      fetchCustomers();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to delete customer'); }
    finally { setDeleteLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p>Manage your customer relationships and history</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Customer</button>
        </div>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="card">
        <div className="filters-bar" style={{ padding: '16px 20px 0' }}>
          <div className="search-box">
            <Search />
            <input placeholder="Search by name, email or phone..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {loading ? <LoadingSpinner /> : customers.length === 0 ? (
          <EmptyState icon={Users} title="No customers found" message="Add your first customer to get started." action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add Customer</button>} />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Status</th><th>Created</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c._id}>
                      <td><span style={{ fontWeight: 600 }}>{c.name}</span></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{c.email}</td>
                      <td>{c.phone || '—'}</td>
                      <td>{c.city || '—'}</td>
                      <td><StatusBadge status={c.status} /></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{formatDate(c.createdAt)}</td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-ghost btn-icon" title="View" onClick={() => navigate(`/customers/${c._id}`)}><Eye size={15} /></button>
                          <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => openEdit(c)}><Edit2 size={15} /></button>
                          <button className="btn btn-ghost btn-icon" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => setDeleteTarget(c)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">Showing {customers.length} of {pagination.total} customers</span>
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editCustomer ? 'Edit Customer' : 'Add Customer'}>
        <CustomerForm form={form} onChange={handleChange} onSubmit={handleSubmit} loading={formLoading} onClose={() => setShowModal(false)} />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Customer"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleteLoading}
      />
    </div>
  );
};

export default Customers;