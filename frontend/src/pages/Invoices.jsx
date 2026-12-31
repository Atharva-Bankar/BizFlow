import {useAuth} from '../context/AuthContext';
import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, Download, FileText, X } from 'lucide-react';
import { invoicesAPI, customersAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate, downloadBlob } from '../utils/formatters';

const EMPTY_FORM = {
  customer: '', invoiceDate: new Date().toISOString().split('T')[0],
  dueDate: '', taxRate: 18, discount: 0, paymentStatus: 'pending', notes: '',
  items: [{ description: '', quantity: 1, price: '' }]
};

const Invoices = () => {
  const { isCustomer, isAdmin }=useAuth();
  const [invoices, setInvoices] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editInvoice, setEditInvoice] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState([]);
  const [pdfLoading, setPdfLoading] = useState(null);

  const fetchInvoices = useCallback(async () => {
    try {
      const res = await invoicesAPI.getAll({ search, paymentStatus: statusFilter, page, limit: 10 });
      setInvoices(res.data.invoices);
      setPagination(res.data.pagination);
    } catch { setError('Failed to load invoices'); }
    finally { setLoading(false); }
  }, [search, statusFilter, page]);

  useEffect(() => {
    let active = true;
    invoicesAPI.getAll({ search, paymentStatus: statusFilter, page, limit: 10 })
      .then((res) => {
        if (!active) return;
        setInvoices(res.data.invoices);
        setPagination(res.data.pagination);
      })
      .catch(() => { if (active) setError('Failed to load invoices'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, statusFilter, page]);
  useEffect(() => {
    if (!isCustomer()) customersAPI.getAll({ limit: 100 }).then(r => setCustomers(r.data.customers || []));
  }, [isCustomer]);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const handleItemChange = (i, field, value) => setForm(prev => {
    const items = [...prev.items];
    items[i] = { ...items[i], [field]: value };
    return { ...prev, items };
  });
  const addItem = () => setForm(prev => ({ ...prev, items: [...prev.items, { description: '', quantity: 1, price: '' }] }));
  const removeItem = (i) => setForm(prev => ({ ...prev, items: prev.items.filter((_, idx) => idx !== i) }));

  const subtotal = form.items.reduce((s, item) => s + (Number(item.quantity) * Number(item.price) || 0), 0);
  const taxAmount = (subtotal * Number(form.taxRate)) / 100;
  const total = subtotal + taxAmount - Number(form.discount || 0);

  const openAdd = () => { setForm(EMPTY_FORM); setEditInvoice(null); setShowModal(true); };
  const openEdit = (inv) => {
    setForm({
      customer: inv.customer?._id || '', invoiceDate: inv.invoiceDate?.split('T')[0] || '',
      dueDate: inv.dueDate?.split('T')[0] || '', taxRate: inv.taxRate, discount: inv.discount || 0,
      paymentStatus: inv.paymentStatus, notes: inv.notes || '',
      items: inv.items.map(i => ({ description: i.description, quantity: i.quantity, price: i.price }))
    });
    setEditInvoice(inv);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    const payload = { ...form, items: form.items.map(i => ({ ...i, quantity: Number(i.quantity), price: Number(i.price) })), taxRate: Number(form.taxRate), discount: Number(form.discount) };
    try {
      if (editInvoice) { await invoicesAPI.update(editInvoice._id, payload); setSuccessMsg('Invoice updated'); }
      else { await invoicesAPI.create(payload); setSuccessMsg('Invoice created'); }
      setShowModal(false);
      fetchInvoices();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to save invoice'); }
    finally { setFormLoading(false); }
  };

  const handleDownloadPDF = async (inv) => {
    setPdfLoading(inv._id);
    try {
      const res = await invoicesAPI.downloadPDF(inv._id);
      downloadBlob(res.data, `${inv.invoiceNumber}.pdf`);
    } catch { setError('Failed to download PDF'); }
    finally { setPdfLoading(null); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await invoicesAPI.delete(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Invoice deleted');
      fetchInvoices();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to delete invoice'); }
    finally { setDeleteLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1>Invoices</h1><p>Generate and manage invoices with PDF download</p></div>
{!isCustomer() && (        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Create Invoice</button>)}
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="card">
        <div className="filters-bar" style={{ padding: '16px 20px 0' }}>
          <div className="search-box">
            <Search />
            <input placeholder="Search invoice # or customer..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? <LoadingSpinner /> : invoices.length === 0 ? (
          <EmptyState icon={FileText} title="No invoices found" message="Try changing the filters." action={!isCustomer() && <button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Create Invoice</button>} />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead><tr><th>Invoice #</th><th>Customer</th><th>Date</th><th>Due Date</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {invoices.map(inv => (
                    <tr key={inv._id}>
                      <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{inv.invoiceNumber}</td>
                      <td style={{ fontWeight: 600 }}>{inv.customer?.name || '—'}</td>
                      <td style={{ fontSize: '12px' }}>{formatDate(inv.invoiceDate)}</td>
                      <td style={{ fontSize: '12px' }}>{formatDate(inv.dueDate)}</td>
                      <td style={{ fontWeight: 700 }}>{formatCurrency(inv.total)}</td>
                      <td><StatusBadge status={inv.paymentStatus} /></td>
                      <td>
                        <div className="table-actions">
                          <button className="btn btn-ghost btn-icon" title="Download PDF" onClick={() => handleDownloadPDF(inv)} disabled={pdfLoading === inv._id}>
                            {pdfLoading === inv._id ? <span className="spinner" style={{ width: '14px', height: '14px', borderWidth: '2px' }} /> : <Download size={15} />}
                          </button>
{!isCustomer() && (                          <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => openEdit(inv)}><Edit2 size={15} /></button>)}
{isAdmin() && (                          <button className="btn btn-ghost btn-icon" title="Delete" style={{ color: 'var(--danger)' }} onClick={() => setDeleteTarget(inv)}><Trash2 size={15} /></button>)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">Showing {invoices.length} of {pagination.total}</span>
                <div className="pagination-controls">
                  <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button>
                  {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => (
                    <button key={i} className={`pagination-btn ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
                  ))}
                  <button className="pagination-btn" disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)}>›</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editInvoice ? 'Edit Invoice' : 'Create Invoice'} size="lg">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Customer <span className="required">*</span></label>
              <select className="form-control" name="customer" value={form.customer} onChange={handleChange} disabled={!!editInvoice} required>
                <option value="">Select customer</option>
                {customers.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>

          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Invoice Date</label>
              <input className="form-control" type="date" name="invoiceDate" value={form.invoiceDate} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date <span className="required">*</span></label>
              <input className="form-control" type="date" name="dueDate" value={form.dueDate} onChange={handleChange} required />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Line Items</label>
              <button type="button" className="btn btn-ghost btn-sm" onClick={addItem}><Plus size={13} /> Add Row</button>
            </div>
            {form.items.map((item, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '3fr 1fr 1fr auto', gap: '8px', marginBottom: '8px' }}>
                <input className="form-control" placeholder="Description" value={item.description} onChange={e => handleItemChange(i, 'description', e.target.value)} required />
                <input className="form-control" type="number" placeholder="Qty" value={item.quantity} onChange={e => handleItemChange(i, 'quantity', e.target.value)} min="1" required />
                <input className="form-control" type="number" placeholder="Price ₹" value={item.price} onChange={e => handleItemChange(i, 'price', e.target.value)} min="0" required />
                {form.items.length > 1 && <button type="button" className="btn btn-ghost btn-icon" style={{ color: 'var(--danger)' }} onClick={() => removeItem(i)}><X size={15} /></button>}
              </div>
            ))}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Tax Rate (%)</label>
              <input className="form-control" type="number" name="taxRate" value={form.taxRate} onChange={handleChange} min="0" max="100" />
            </div>
            <div className="form-group">
              <label className="form-label">Discount (₹)</label>
              <input className="form-control" type="number" name="discount" value={form.discount} onChange={handleChange} min="0" />
            </div>
          </div>

          <div style={{ background: 'var(--bg)', borderRadius: 'var(--radius)', padding: '12px 16px', marginBottom: '16px', display: 'flex', justifyContent: 'flex-end', gap: '24px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Subtotal</div>
              <div style={{ fontWeight: 600 }}>{formatCurrency(subtotal)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Tax ({form.taxRate}%)</div>
              <div style={{ fontWeight: 600 }}>{formatCurrency(taxAmount)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Total</div>
              <div style={{ fontWeight: 800, fontSize: '16px', color: 'var(--primary)' }}>{formatCurrency(total)}</div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-control" name="notes" value={form.notes} onChange={handleChange} placeholder="Payment terms, thank you message..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? 'Saving...' : editInvoice ? 'Update Invoice' : 'Create Invoice'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Invoice" message={`Delete invoice ${deleteTarget?.invoiceNumber}?`} confirmText="Delete" loading={deleteLoading} />
    </div>
  );
};

export default Invoices;