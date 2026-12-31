import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, CheckSquare } from 'lucide-react';
import { tasksAPI, employeesAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = { title: '', description: '', assignedTo: '', priority: 'medium', dueDate: '', status: 'pending' };

const Tasks = () => {
  const { isAdmin } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [employees, setEmployees] = useState([]);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await tasksAPI.getAll({ status: statusFilter, priority: priorityFilter, limit: 50 });
      setTasks(res.data.tasks);
    } catch { setError('Failed to load tasks'); }
    finally { setLoading(false); }
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    let active = true;
    tasksAPI.getAll({ status: statusFilter, priority: priorityFilter, limit: 50 })
      .then((res) => { if (active) setTasks(res.data.tasks); })
      .catch(() => { if (active) setError('Failed to load tasks'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [statusFilter, priorityFilter]);
  useEffect(() => { employeesAPI.getAll({ limit: 100, status: 'active' }).then(r => setEmployees(r.data.employees || [])); }, []);

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const openAdd = () => { setForm(EMPTY_FORM); setEditTask(null); setShowModal(true); };
  const openEdit = (t) => {
    setForm({ title: t.title, description: t.description || '', assignedTo: t.assignedTo?._id || '', priority: t.priority, dueDate: t.dueDate?.split('T')[0] || '', status: t.status });
    setEditTask(t);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      if (editTask) { await tasksAPI.update(editTask._id, form); setSuccessMsg('Task updated'); }
      else { await tasksAPI.create(form); setSuccessMsg('Task created'); }
      setShowModal(false);
      fetchTasks();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to save task'); }
    finally { setFormLoading(false); }
  };

  const handleQuickStatus = async (task, newStatus) => {
    try {
      await tasksAPI.update(task._id, { status: newStatus });
      fetchTasks();
    } catch { setError('Failed to update status'); }
  };

  const handleDelete = async () => {
    setDeleteLoading(true);
    try {
      await tasksAPI.delete(deleteTarget._id);
      setDeleteTarget(null);
      setSuccessMsg('Task deleted');
      fetchTasks();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to delete task'); }
    finally { setDeleteLoading(false); }
  };

  // Group tasks by status for kanban-style columns
  const columns = [
    { key: 'pending', label: 'Pending', color: '#D97706', bg: 'rgba(254, 243, 199, 0.4)', border: '#FEF3C7', badgeBg: '#FEF3C7', badgeColor: '#92400E' },
    { key: 'in-progress', label: 'In Progress', color: '#4F46E5', bg: 'rgba(238, 242, 255, 0.5)', border: '#E0E7FF', badgeBg: '#EEF2FF', badgeColor: '#3730A3' },
    { key: 'completed', label: 'Completed', color: '#059669', bg: 'rgba(236, 253, 245, 0.5)', border: '#D1FAE5', badgeBg: '#ECFDF5', badgeColor: '#065F46' },
  ];

  const filteredTasks = tasks.filter(t => {
    if (statusFilter && t.status !== statusFilter) return false;
    if (priorityFilter && t.priority !== priorityFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="page-header">
        <div><h1>Task Management</h1><p>Assign and track tasks for your team</p></div>
        {isAdmin() && <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Create Task</button>}
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="filters-bar" style={{ marginBottom: '20px' }}>
        <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
        <select className="filter-select" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
          <option value="">All Priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      {loading ? <LoadingSpinner /> : filteredTasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title="No tasks found" message="Create a task and assign it to a team member." action={isAdmin() ? <button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Create Task</button> : null} />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
          {columns.map(col => {
            const colTasks = filteredTasks.filter(t => t.status === col.key);
            return (
              <div key={col.key} style={{ background: col.bg, border: `1px solid ${col.border}`, borderRadius: 'var(--radius-lg)', padding: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: col.color }} />
                    <h3 style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)' }}>{col.label}</h3>
                  </div>
                  <span style={{ background: col.badgeBg, color: col.badgeColor, borderRadius: '99px', padding: '2px 9px', fontSize: '11.5px', fontWeight: 700 }}>{colTasks.length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {colTasks.length === 0 ? (
                    <div style={{ padding: '24px', background: 'rgba(255,255,255,0.6)', borderRadius: 'var(--radius)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12.5px', border: '1px dashed var(--border)' }}>No tasks</div>
                  ) : colTasks.map(task => (
                    <div key={task._id} className="card card-body" style={{ padding: '14px', background: '#FFFFFF', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                        <h4 style={{ fontWeight: 700, fontSize: '13px', flex: 1, marginRight: '8px' }}>{task.title}</h4>
                        <StatusBadge status={task.priority} />
                      </div>
                      {task.description && <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{task.description}</p>}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)' }}>
                        <span>👤 {task.assignedTo?.name || 'Unassigned'}</span>
                        {task.dueDate && <span>📅 {formatDate(task.dueDate)}</span>}
                      </div>
                      <div style={{ display: 'flex', gap: '4px', marginTop: '10px', borderTop: '1px solid var(--border)', paddingTop: '10px' }}>
                        {col.key !== 'in-progress' && <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => handleQuickStatus(task, 'in-progress')}>▶ Start</button>}
                        {col.key !== 'completed' && <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => handleQuickStatus(task, 'completed')}>✓ Done</button>}
                        {isAdmin() && <>
                          <button className="btn btn-ghost btn-icon" onClick={() => openEdit(task)}><Edit2 size={13} /></button>
                          <button className="btn btn-ghost btn-icon" style={{ color: 'var(--danger)' }} onClick={() => setDeleteTarget(task)}><Trash2 size={13} /></button>
                        </>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editTask ? 'Edit Task' : 'Create Task'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title <span className="required">*</span></label>
            <input className="form-control" name="title" value={form.title} onChange={handleChange} required placeholder="Task title" />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-control" name="description" value={form.description} onChange={handleChange} placeholder="Task details..." />
          </div>
          <div className="form-group">
            <label className="form-label">Assign To <span className="required">*</span></label>
            <select className="form-control" name="assignedTo" value={form.assignedTo} onChange={handleChange} required>
              <option value="">Select employee</option>
              {employees.map(e => <option key={e._id} value={e._id}>{e.name} – {e.position}</option>)}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-control" name="priority" value={form.priority} onChange={handleChange}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-control" name="status" value={form.status} onChange={handleChange}>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input className="form-control" type="date" name="dueDate" value={form.dueDate} onChange={handleChange} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formLoading}>{formLoading ? 'Saving...' : 'Save Task'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        title="Delete Task" message={`Delete "${deleteTarget?.title}"?`} confirmText="Delete" loading={deleteLoading} />
    </div>
  );
};

export default Tasks;
