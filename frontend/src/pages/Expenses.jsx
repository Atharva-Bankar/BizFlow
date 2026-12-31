import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, TrendingDown } from 'lucide-react';
import { expensesAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate } from '../utils/formatters';

const CATEGORIES = ['salary', 'rent', 'utilities', 'marketing', 'equipment', 'software', 'travel', 'other'];
const EMPTY_FORM = { title: '', category: '', amount: '', date: new Date().toISOString().split('T')[0], paymentMethod: 'cash', description: '', status: 'approved' };

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [categoryTotals, setCategoryTotals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editExpense, setEditExpense] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const fetchExpenses = useCallback(async () => {
    try {
      const res = await expensesAPI.getAll({ category: categoryFilter, startDate, endDate, page, limit: 10 });
      setExpenses(res.data.expenses);
      setCategoryTotals(res.data.categoryTotals || []);
    } catch { setError('Failed to load expenses'); }
    finally { setLoading(false); }
  }, [categoryFilter, startDate, endDate, page]);

  useEffect(() => {
    let active = true;
    expensesAPI.getAll({ category: categoryFilter, startDate, endDate, page, limit: 10 })
      .then((res) => {
        if (!active) return;
        setExpenses(res.data.expenses);
        setCategoryTotals(res.data.categoryTotals || []);
      })
      .catch(() => { if (active) setError('Failed to load expenses'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [categoryFilter, startDate, endDate, page]);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const openAdd = () => { setForm(EMPTY_FORM); setEditExpense(null); setShowModal(true); };
  const openEdit = (e) => { setForm({ title: e.title, category: e.category, amount: e.amount, date: e.date?.split('T')[0] || '', paymentMethod: e.paymentMethod, description: e.description || '', status: e.status }); setEditExpense(e); setShowModal(true); };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setFormLoading(true);
    const payload = { ...form, amount: Number(form.amount) };
    try {
      if (editExpense) { await expensesAPI.update(editExpense._id, payload); setSuccessMsg('Expense updated'); }
      else { await expensesAPI.create(payload); setSuccessMsg('Expense added'); }
      setShowModal(false);
      fetchExpenses();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to save expense'); }
    finally { setFormLoading(false); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await expensesAPI.delete(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Expense deleted');
      fetchExpenses();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to delete expense'); }
    finally { setDeleteLoading(false); }
  };

  const totalExpenses = categoryTotals.reduce((s, c) => s + c.total, 0);
  const filtered = search ? expenses.filter(e => e.title.toLowerCase().includes(search.toLowerCase())) : expenses;

  return (
    <div>
      <div className="page-header">
        <div><h1>Expenses</h1><p>Track and categorize your business expenses</p></div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Expense</button>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      {/* Category Summary */}
      {categoryTotals.length > 0 && (
        <div className="card card-body" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontWeight: 700, fontSize: '14px' }}>Category Breakdown</h3>
            <span style={{ fontWeight: 800, fontSize: '16px', color: 'var(--danger)' }}>Total: {formatCurrency(totalExpenses)}</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {categoryTotals.map(c => (
              <div key={c._id} style={{ background: 'var(--bg)', borderRadius: 'var(--radius)', padding: '8px 14px', textAlign: 'center' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize', marginBottom: '2px' }}>{c._id}</div>
                <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--danger)' }}>{formatCurrency(c.total)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="filters-bar" style={{ padding: '16px 20px 0' }}>
          <div className="search-box">
            <Search />
            <input placeholder="Search expenses..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c}</option>)}
          </select>
          <input className="filter-select" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} title="From date" />
          <input className="filter-select" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} title="To date" />
        </div>

        {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
          <EmptyState icon={TrendingDown} title="No expenses found" message="Start tracking your business expenses." action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add Expense</button>} />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>Title</th><th>Category</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(e => (
                  <tr key={e._id}>
                    <td style={{ fontWeight: 600 }}>{e.title}</td>
                    <td><span className="badge badge-secondary" style={{ textTransform: 'capitalize' }}>{e.category}</span></td>
                    <td style={{ fontWeight: 700, color: 'var(--danger)' }}>{formatCurrency(e.amount)}</td>
                    <td style={{ textTransform: 'capitalize', fontSize: '12px' }}>{e.paymentMethod?.replace('-', ' ')}</td>
                    <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatDate(e.date)}</td>
                    <td><StatusBadge status={e.status} /></td>
                    <td>
                      <div className="table-actions">
                        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(e)}><Edit2 size={15} /></button>
                        <button className="btn btn-ghost btn-icon" style={{ color: 'var(--danger)' }} onClick={() => setDeleteTarget(e)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editExpense ? 'Edit Expense' : 'Add Expense'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title <span className="required">*</span></label>
            <input className="form-control" name="title" value={form.title} onChange={handleChange} required placeholder="e.g. Office Rent - October" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Category <span className="required">*</span></label>
              <select className="form-control" name="category" value={form.category} onChange={handleChange} required>
                <option value="">Select category</option>
                {CATEGORIES.map(c => <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Amount (₹) <span className="required">*</span></label>
              <input className="form-control" type="number" name="amount" value={form.amount} onChange={handleChange} required min="0" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date <span className="required">*</span></label>
              <input className="form-control" type="date" name="date" value={form.date} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <select className="form-control" name="paymentMethod" value={form.paymentMethod} onChange={handleChange}>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank-transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" name="description" value={form.description} onChange={handleChange} placeholder="Additional details..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? 'Saving...' : 'Save Expense'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Expense" message={`Delete "${deleteTarget?.title}"?`} confirmText="Delete" loading={deleteLoading} />
    </div>
  );
};

export default Expenses;