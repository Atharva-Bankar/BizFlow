import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, Edit2, Trash2, UserCheck } from 'lucide-react';
import { employeesAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate } from '../utils/formatters';

const EMPTY_FORM = { name: '', email: '', phone: '', position: '', department: '', salary: '', joiningDate: '', status: 'active', address: '', skills: '' };

const EmployeeForm = ({ form, onChange, onSubmit, loading, onClose }) => (
  <form onSubmit={onSubmit}>
    <div className="form-row">
      <div className="form-group">
        <label className="form-label">Full Name <span className="required">*</span></label>
        <input className="form-control" name="name" value={form.name} onChange={onChange} required placeholder="Employee name" />
      </div>
      <div className="form-group">
        <label className="form-label">Email <span className="required">*</span></label>
        <input className="form-control" type="email" name="email" value={form.email} onChange={onChange} required placeholder="employee@company.com" />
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
          <option value="on-leave">On Leave</option>
        </select>
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label className="form-label">Position <span className="required">*</span></label>
        <input className="form-control" name="position" value={form.position} onChange={onChange} required placeholder="e.g. Senior Consultant" />
      </div>
      <div className="form-group">
        <label className="form-label">Department <span className="required">*</span></label>
        <input className="form-control" name="department" value={form.department} onChange={onChange} required placeholder="e.g. Sales" />
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label className="form-label">Salary (₹)</label>
        <input className="form-control" type="number" name="salary" value={form.salary} onChange={onChange} placeholder="65000" min="0" />
      </div>
      <div className="form-group">
        <label className="form-label">Joining Date</label>
        <input className="form-control" type="date" name="joiningDate" value={form.joiningDate} onChange={onChange} />
      </div>
    </div>
    <div className="form-group">
      <label className="form-label">Address</label>
      <input className="form-control" name="address" value={form.address} onChange={onChange} placeholder="Street address" />
    </div>
    <div className="form-group">
      <label className="form-label">Skills <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(comma separated)</span></label>
      <input className="form-control" name="skills" value={form.skills} onChange={onChange} placeholder="Sales, Excel, Communication" />
    </div>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
      <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
      <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Saving...' : 'Save Employee'}</button>
    </div>
  </form>
);

const Employees = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editEmployee, setEditEmployee] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await employeesAPI.getAll({ search, status: statusFilter, page, limit: 10 });
      setEmployees(res.data.employees);
      setPagination(res.data.pagination);
    } catch { setError('Failed to load employees'); }
    finally { setLoading(false); }
  }, [search, statusFilter, page]);

  useEffect(() => {
    let active = true;
    employeesAPI.getAll({ search, status: statusFilter, page, limit: 10 })
      .then((res) => {
        if (!active) return;
        setEmployees(res.data.employees);
        setPagination(res.data.pagination);
      })
      .catch(() => { if (active) setError('Failed to load employees'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, statusFilter, page]);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const openAdd = () => { setForm(EMPTY_FORM); setEditEmployee(null); setShowModal(true); };
  const openEdit = (e) => {
    setForm({
      name: e.name, email: e.email, phone: e.phone || '', position: e.position, department: e.department,
      salary: e.salary || '', joiningDate: e.joiningDate ? e.joiningDate.split('T')[0] : '',
      status: e.status, address: e.address || '', skills: (e.skills || []).join(', ')
    });
    setEditEmployee(e);
    setShowModal(true);
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setFormLoading(true);
    const payload = { ...form, skills: form.skills ? form.skills.split(',').map(s => s.trim()).filter(Boolean) : [], salary: Number(form.salary) || 0 };
    try {
      if (editEmployee) { await employeesAPI.update(editEmployee._id, payload); setSuccessMsg('Employee updated'); }
      else { await employeesAPI.create(payload); setSuccessMsg('Employee added'); }
      setShowModal(false);
      fetchEmployees();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to save employee'); }
    finally { setFormLoading(false); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await employeesAPI.delete(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Employee deleted');
      fetchEmployees();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to delete employee'); }
    finally { setDeleteLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Employees</h1><p>Manage your team members and their assignments</p></div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Employee</button>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="card">
        <div className="filters-bar" style={{ padding: '16px 20px 0' }}>
          <div className="search-box">
            <Search />
            <input placeholder="Search by name, position..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on-leave">On Leave</option>
          </select>
        </div>

        {loading ? <LoadingSpinner /> : employees.length === 0 ? (
          <EmptyState icon={UserCheck} title="No employees found" message="Add your first team member." action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add Employee</button>} />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr><th>Name</th><th>Position</th><th>Department</th><th>Salary</th><th>Joined</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {employees.map(e => (
                    <tr key={e._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{e.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{e.email}</div>
                      </td>
                      <td>{e.position}</td>
                      <td>{e.department}</td>
                      <td style={{ fontWeight: 600 }}>{formatCurrency(e.salary)}</td>
                      <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatDate(e.joiningDate)}</td>
                      <td><StatusBadge status={e.status} /></td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-ghost btn-icon" title="View" onClick={() => navigate(`/employees/${e._id}`)}><Eye size={15} /></button>
                          <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => openEdit(e)}><Edit2 size={15} /></button>
                          <button className="btn btn-ghost btn-icon" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => setDeleteTarget(e)}><Trash2 size={15} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">Showing {employees.length} of {pagination.total} employees</span>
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editEmployee ? 'Edit Employee' : 'Add Employee'}>
        <EmployeeForm form={form} onChange={handleChange} onSubmit={handleSubmit} loading={formLoading} onClose={() => setShowModal(false)} />
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Employee" message={`Delete "${deleteTarget?.name}"? This cannot be undone.`} confirmText="Delete" loading={deleteLoading} />
    </div>
  );
};

export default Employees;