import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, ShoppingCart, X } from 'lucide-react';
import { ordersAPI, customersAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate } from '../utils/formatters';

const EMPTY_FORM = { customer: '', status: 'pending', paymentStatus: 'pending', notes: '', items: [{ name: '', quantity: 1, price: '' }] };

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editOrder, setEditOrder] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState([]);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await ordersAPI.getAll({ status: statusFilter, page, limit: 10 });
      setOrders(res.data.orders);
    } catch { setError('Failed to load orders'); }
    finally { setLoading(false); }
  }, [statusFilter, page]);

  useEffect(() => {
    let active = true;
    ordersAPI.getAll({ status: statusFilter, page, limit: 10 })
      .then((res) => { if (active) setOrders(res.data.orders); })
      .catch(() => { if (active) setError('Failed to load orders'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, page]);
  useEffect(() => { customersAPI.getAll({ limit: 100 }).then(r => setCustomers(r.data.customers || [])); }, []);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  const handleItemChange = (i, field, value) => {
    setForm(prev => {
      const items = [...prev.items];
      items[i] = { ...items[i], [field]: value };
      return { ...prev, items };
    });
  };
  const addItem = () => setForm(prev => ({ ...prev, items: [...prev.items, { name: '', quantity: 1, price: '' }] }));
  const removeItem = (i) => setForm(prev => ({ ...prev, items: prev.items.filter((_, idx) => idx !== i) }));

  const totalAmount = form.items.reduce((s, item) => s + (Number(item.quantity) * Number(item.price) || 0), 0);

  const openAdd = () => { setForm(EMPTY_FORM); setEditOrder(null); setShowModal(true); };
  const openEdit = (o) => {
    setForm({ customer: o.customer?._id || '', status: o.status, paymentStatus: o.paymentStatus, notes: o.notes || '', items: o.items.map(i => ({ name: i.name, quantity: i.quantity, price: i.price })) });
    setEditOrder(o);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    const payload = { ...form, totalAmount, items: form.items.map(i => ({ ...i, quantity: Number(i.quantity), price: Number(i.price) })) };
    try {
      if (editOrder) { await ordersAPI.update(editOrder._id, payload); setSuccessMsg('Order updated'); }
      else { await ordersAPI.create(payload); setSuccessMsg('Order created'); }
      setShowModal(false);
      fetchOrders();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to save order'); }
    finally { setFormLoading(false); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await ordersAPI.delete(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Order deleted');
      fetchOrders();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to delete order'); }
    finally { setDeleteLoading(false); }
  };

  const filtered = search ? orders.filter(o => o.orderNumber?.toLowerCase().includes(search.toLowerCase()) || o.customer?.name?.toLowerCase().includes(search.toLowerCase())) : orders;

  return (
    <div>
      <div className="page-header">
        <div><h1>Orders</h1><p>Manage product and service orders</p></div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> New Order</button>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="card">
        <div className="filters-bar" style={{ padding: '16px 20px 0' }}>
          <div className="search-box">
            <Search />
            <input placeholder="Search by order number or customer..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
          <EmptyState icon={ShoppingCart} title="No orders found" message="Create your first order." action={<button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> New Order</button>} />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>Order #</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(o => (
                  <tr key={o._id}>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{o.orderNumber}</td>
                    <td style={{ fontWeight: 600 }}>{o.customer?.name || '—'}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{o.items?.length} item{o.items?.length !== 1 ? 's' : ''}</td>
                    <td style={{ fontWeight: 700 }}>{formatCurrency(o.totalAmount)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td><StatusBadge status={o.paymentStatus} /></td>
                    <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatDate(o.createdAt)}</td>
                    <td>
                      <div className="table-actions">
                        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(o)}><Edit2 size={15} /></button>
                        <button className="btn btn-ghost btn-icon" style={{ color: 'var(--danger)' }} onClick={() => setDeleteTarget(o)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editOrder ? 'Edit Order' : 'New Order'} size="lg">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Customer <span className="required">*</span></label>
            <select className="form-control" name="customer" value={form.customer} onChange={handleChange} required>
              <option value="">Select customer</option>
              {customers.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Order Items <span className="required">*</span></label>
              <button type="button" className="btn btn-ghost btn-sm" onClick={addItem}><Plus size={13} /> Add Item</button>
            </div>
            {form.items.map((item, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                <input className="form-control" placeholder="Item name" value={item.name} onChange={e => handleItemChange(i, 'name', e.target.value)} required />
                <input className="form-control" type="number" placeholder="Qty" value={item.quantity} onChange={e => handleItemChange(i, 'quantity', e.target.value)} min="1" required />
                <input className="form-control" type="number" placeholder="Price ₹" value={item.price} onChange={e => handleItemChange(i, 'price', e.target.value)} min="0" required />
                {form.items.length > 1 && <button type="button" className="btn btn-ghost btn-icon" style={{ color: 'var(--danger)' }} onClick={() => removeItem(i)}><X size={15} /></button>}
              </div>
            ))}
            <div style={{ textAlign: 'right', fontWeight: 700, fontSize: '15px', color: 'var(--primary)', marginTop: '8px' }}>
              Total: {formatCurrency(totalAmount)}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Order Status</label>
              <select className="form-control" name="status" value={form.status} onChange={handleChange}>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Payment Status</label>
              <select className="form-control" name="paymentStatus" value={form.paymentStatus} onChange={handleChange}>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? 'Saving...' : 'Save Order'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Order" message={`Delete order ${deleteTarget?.orderNumber}?`} confirmText="Delete" loading={deleteLoading} />
    </div>
  );
};

export default Orders;
