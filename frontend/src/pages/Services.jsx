import {useAuth} from '../context/AuthContext';
import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, Briefcase } from 'lucide-react';
import { servicesAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency } from '../utils/formatters';

const CATEGORIES = ['Consulting', 'Finance', 'Marketing', 'HR', 'Technology', 'Legal', 'Operations', 'Other'];
const EMPTY_FORM = { name: '', description: '', category: '', price: '', duration: '', status: 'active' };

const Services = () => {
  const { isCustomer, isAdmin }=useAuth();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editService, setEditService] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const fetchServices = useCallback(async () => {
    try {
      const res = await servicesAPI.getAll({ search, category: categoryFilter, status: statusFilter, page, limit: 12 });
      setServices(res.data.services);
    } catch { setError('Failed to load services'); }
    finally { setLoading(false); }
  }, [search, categoryFilter, statusFilter, page]);

  useEffect(() => {
    let active = true;
    servicesAPI.getAll({ search, category: categoryFilter, status: statusFilter, page, limit: 12 })
      .then((res) => { if (active) setServices(res.data.services); })
      .catch(() => { if (active) setError('Failed to load services'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, categoryFilter, statusFilter, page]);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const openAdd = () => { setForm(EMPTY_FORM); setEditService(null); setShowModal(true); };
  const openEdit = (s) => { setForm({ name: s.name, description: s.description || '', category: s.category, price: s.price, duration: s.duration, status: s.status }); setEditService(s); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    const payload = { ...form, price: Number(form.price), duration: Number(form.duration) };
    try {
      if (editService) { await servicesAPI.update(editService._id, payload); setSuccessMsg('Service updated'); }
      else { await servicesAPI.create(payload); setSuccessMsg('Service created'); }
      setShowModal(false);
      fetchServices();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to save service'); }
    finally { setFormLoading(false); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await servicesAPI.delete(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Service deleted');
      fetchServices();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to delete service'); }
    finally { setDeleteLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Services</h1><p>Manage your service catalogue and pricing</p></div>
{isAdmin() && (        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Service</button>)}
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="filters-bar">
        <div className="search-box">
          <Search />
          <input placeholder="Search services..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select className="filter-select" value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
{!isCustomer() && (        <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>)}
      </div>

      {loading ? <LoadingSpinner /> : services.length === 0 ? (
        <EmptyState icon={Briefcase} title="No services found" message="Try changing the filters." action={isAdmin() && <button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add Service</button>} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {services.map(s => (
            <div className="card" key={s._id}>
              <div className="card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                  <div>
                    <span className="badge badge-primary" style={{ marginBottom: '8px' }}>{s.category}</span>
                    <h3 style={{ fontWeight: 700, fontSize: '15px' }}>{s.name}</h3>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '14px', minHeight: '36px' }}>{s.description || 'No description provided'}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '18px', color: 'var(--primary)' }}>{formatCurrency(s.price)}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{s.duration} minutes</div>
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
{isAdmin() && <>                    <button className="btn btn-ghost btn-icon" onClick={() => openEdit(s)} title="Edit"><Edit2 size={15} /></button>
                    <button className="btn btn-ghost btn-icon" style={{ color: 'var(--danger)' }} onClick={() => setDeleteTarget(s)} title="Delete"><Trash2 size={15} /></button></>}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editService ? 'Edit Service' : 'Add Service'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Service Name <span className="required">*</span></label>
            <input className="form-control" name="name" value={form.name} onChange={handleChange} required placeholder="e.g. Business Consulting" />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" name="description" value={form.description} onChange={handleChange} placeholder="Service description..." />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category <span className="required">*</span></label>
              <select className="form-control" name="category" value={form.category} onChange={handleChange} required>
                <option value="">Select category</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" name="status" value={form.status} onChange={handleChange}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Price (₹) <span className="required">*</span></label>
              <input className="form-control" type="number" name="price" value={form.price} onChange={handleChange} required min="0" placeholder="5000" />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (minutes) <span className="required">*</span></label>
              <input className="form-control" type="number" name="duration" value={form.duration} onChange={handleChange} required min="1" placeholder="60" />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? 'Saving...' : 'Save Service'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Service" message={`Delete "${deleteTarget?.name}"?`} confirmText="Delete" loading={deleteLoading} />
    </div>
  );
};

export default Services;