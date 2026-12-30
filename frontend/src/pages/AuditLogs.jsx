import { useState, useEffect, useCallback } from 'react';
import { Search, ShieldAlert, Filter, Clock, User, Layers } from 'lucide-react';
import { auditLogsAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate, timeAgo } from '../utils/formatters';

const MODULES = [
  'auth', 'customer', 'employee', 'service', 'booking',
  'order', 'invoice', 'payment', 'expense', 'task', 'settings'
];

const ACTIONS = [
  'LOGIN', 'LOGOUT', 'CREATE', 'UPDATE', 'DELETE',
  'STATUS_CHANGE', 'DOWNLOAD_PDF', 'PAYMENT_RECORDED'
];

const ACTION_COLORS = {
  LOGIN: 'badge-primary',
  LOGOUT: 'badge-secondary',
  CREATE: 'badge-success',
  UPDATE: 'badge-info',
  DELETE: 'badge-danger',
  STATUS_CHANGE: 'badge-warning',
  DOWNLOAD_PDF: 'badge-primary',
  PAYMENT_RECORDED: 'badge-success'
};

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditLogsAPI.getAll({
        search,
        module: moduleFilter,
        action: actionFilter,
        page,
        limit: 15
      });
      setLogs(res.data.logs || []);
      setPagination(res.data.pagination || {});
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setLoading(false);
    }
  }, [search, moduleFilter, actionFilter, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Audit Activity Logs</h1>
          <p>Traceable compliance record of user actions, transactions, and state changes</p>
        </div>
      </div>

      <div className="card">
        <div className="filters-bar" style={{ padding: '16px 20px 0' }}>
          <div className="search-box">
            <Search />
            <input
              placeholder="Search by description or user name..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>

          <select
            className="filter-select"
            value={moduleFilter}
            onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}
          >
            <option value="">All Modules</option>
            {MODULES.map((m) => (
              <option key={m} value={m} style={{ textTransform: 'capitalize' }}>
                {m}
              </option>
            ))}
          </select>

          <select
            className="filter-select"
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
          >
            <option value="">All Actions</option>
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a.replace('_', ' ')}
              </option>
            ))}
          </select>

          {(search || moduleFilter || actionFilter) && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => { setSearch(''); setModuleFilter(''); setActionFilter(''); setPage(1); }}
            >
              Reset
            </button>
          )}
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No audit logs found"
            message="No system activities match your current filter parameters."
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Module</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 600, fontSize: '12.5px' }}>{formatDate(log.createdAt)}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{timeAgo(log.createdAt)}</div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{log.userName || log.user?.name || 'System'}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{log.user?.role || 'Service'}</div>
                      </td>
                      <td>
                        <span className={`badge ${ACTION_COLORS[log.action] || 'badge-primary'}`}>
                          {log.action.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-secondary" style={{ textTransform: 'capitalize' }}>
                          {log.module}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '13px', maxWidth: '420px' }}>
                        {log.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.pages > 1 && (
              <div className="pagination">
                <span className="pagination-info">
                  Showing {logs.length} of {pagination.total} audit entries
                </span>
                <div className="pagination-controls">
                  <button
                    className="pagination-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    ‹
                  </button>
                  {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => (
                    <button
                      key={i}
                      className={`pagination-btn ${page === i + 1 ? 'active' : ''}`}
                      onClick={() => setPage(i + 1)}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <button
                    className="pagination-btn"
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
