import {useAuth} from '../context/AuthContext';
import { useState, useEffect, useCallback } from 'react';
import { Plus, CreditCard, Search } from 'lucide-react';
import { paymentsAPI, customersAPI, invoicesAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatCard from '../components/StatCard';
import { formatCurrency, formatDate } from '../utils/formatters';
import { DollarSign, Clock, RotateCcw } from 'lucide-react';

const EMPTY_FORM = { customer: '', invoice: '', amount: '', paymentMethod: 'cash', status: 'paid', notes: '' };

const Payments = () => {
  const { isCustomer } = useAuth();
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const fetchPayments = useCallback(async () => {
    try {
      const res = await paymentsAPI.getAll({ status: statusFilter, page, limit: 10 });
      setPayments(res.data.payments);
      setSummary(res.data.summary || {});
    } catch { setError('Failed to load payments'); }
    finally { setLoading(false); }
  }, [statusFilter, page]);

  useEffect(() => {
    let active = true;
    paymentsAPI.getAll({ status: statusFilter, page, limit: 10 })
      .then((res) => {
        if (!active) return;
        setPayments(res.data.payments);
        setSummary(res.data.summary || {});
      })
      .catch(() => { if (active) setError('Failed to load payments'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, page]);
  useEffect(() => {
    if (isCustomer()) return;
    customersAPI.getAll({ limit: 100 }).then(r => setCustomers(r.data.customers || []));
    invoicesAPI.getAll({ limit: 100, paymentStatus: 'pending' }).then(r => setInvoices(r.data.invoices || []));
  }, [showModal, isCustomer]);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      await paymentsAPI.create({ ...form, amount: Number(form.amount) });
      setSuccessMsg('Payment recorded successfully');
      setShowModal(false);
      fetchPayments();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to record payment'); }
    finally { setFormLoading(false); }
  };

  const filtered = search ? payments.filter(p => p.customer?.name?.toLowerCase().includes(search.toLowerCase()) || p.invoice?.invoiceNumber?.toLowerCase().includes(search.toLowerCase())) : payments;

  return (
    <div>
      <div className="page-header">
        <div><h1>Payments</h1><p>Track and record all payment transactions</p></div>
{!isCustomer() && (        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15} /> Record Payment</button>)}
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <StatCard title="Total Received" value={summary.totalReceived} isCurrency icon={DollarSign} />
        <StatCard title="Pending Amount" value={summary.totalPending} isCurrency icon={Clock} />
        <StatCard title="Refunded" value={summary.totalRefunded} isCurrency icon={RotateCcw} />
      </div>

      <div className="card">
        <div className="filters-bar" style={{ padding: '16px 20px 0' }}>
          <div className="search-box">
            <Search />
            <input placeholder="Search by customer or invoice..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
          <EmptyState icon={CreditCard} title="No payments found" message="Try changing the filters." action={!isCustomer() && <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={14} /> Record Payment</button>} />
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead><tr><th>Invoice</th><th>Customer</th><th>Amount</th><th>Method</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p._id}>
                    <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{p.invoice?.invoiceNumber || '—'}</td>
                    <td style={{ fontWeight: 600 }}>{p.customer?.name || '—'}</td>
                    <td style={{ fontWeight: 700 }}>{formatCurrency(p.amount)}</td>
                    <td style={{ textTransform: 'capitalize' }}>{p.paymentMethod?.replace('-', ' ')}</td>
                    <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatDate(p.paymentDate)}</td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Record Payment">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Customer <span className="required">*</span></label>
            <select className="form-control" name="customer" value={form.customer} onChange={e=>setForm({...form,customer:e.target.value,invoice:''})} required>
              <option value="">Select customer</option>
              {customers.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Invoice <span className="required">*</span></label>
            <select className="form-control" name="invoice" value={form.invoice} onChange={handleChange} required>
              <option value="">Select invoice</option>
              {invoices.filter(inv=>inv.customer?._id===form.customer).map(inv => <option key={inv._id} value={inv._id}>{inv.invoiceNumber} – {formatCurrency(inv.total-inv.paidAmount)}</option>)}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Amount (₹) <span className="required">*</span></label>
              <input className="form-control" type="number" name="amount" value={form.amount} onChange={handleChange} required min="0.01" step="0.01" placeholder="0" />
            </div>
            <div className="form-group">
              <label className="form-label">Payment Method</label>
              <select className="form-control" name="paymentMethod" value={form.paymentMethod} onChange={handleChange}>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="upi">UPI</option>
                <option value="bank-transfer">Bank Transfer</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" name="status" value={form.status} onChange={handleChange}>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-control" name="notes" value={form.notes} onChange={handleChange} placeholder="Transaction reference, notes..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? 'Saving...' : 'Record Payment'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Payments;