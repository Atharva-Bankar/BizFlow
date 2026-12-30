import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, UserCheck, Briefcase, Calendar, ShoppingCart,
  FileText, CreditCard, TrendingDown, BarChart2, Bell, Settings,
  CheckSquare, LogOut, X, ShieldAlert
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/formatters';

const adminLinks = [
  { section: 'Main', links: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  ]},
  { section: 'People', links: [
    { to: '/customers', icon: Users, label: 'Customers' },
    { to: '/employees', icon: UserCheck, label: 'Employees' },
  ]},
  { section: 'Operations', links: [
    { to: '/services', icon: Briefcase, label: 'Services' },
    { to: '/bookings', icon: Calendar, label: 'Bookings' },
    { to: '/orders', icon: ShoppingCart, label: 'Orders' },
    { to: '/tasks', icon: CheckSquare, label: 'Tasks' },
  ]},
  { section: 'Finance', links: [
    { to: '/invoices', icon: FileText, label: 'Invoices' },
    { to: '/payments', icon: CreditCard, label: 'Payments' },
    { to: '/expenses', icon: TrendingDown, label: 'Expenses' },
    { to: '/reports', icon: BarChart2, label: 'Reports' },
  ]},
  { section: 'System', links: [
    { to: '/notifications', icon: Bell, label: 'Notifications' },
    { to: '/audit-logs', icon: ShieldAlert, label: 'Audit Logs' },
    { to: '/settings', icon: Settings, label: 'Settings' },
  ]},
];

const staffLinks = [
  { section: 'Main', links: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/customers', icon: Users, label: 'Customers' },
  ]},
  { section: 'Operations', links: [
    { to: '/services', icon: Briefcase, label: 'Services' },
    { to: '/bookings', icon: Calendar, label: 'Bookings' },
    { to: '/orders', icon: ShoppingCart, label: 'Orders' },
    { to: '/tasks', icon: CheckSquare, label: 'My Tasks' },
  ]},
  { section: 'System', links: [
    { to: '/notifications', icon: Bell, label: 'Notifications' },
  ]},
];

const customerLinks = [
  { section: 'Main', links: [
    { to: '/services', icon: Briefcase, label: 'Services' },
    { to: '/bookings', icon: Calendar, label: 'My Bookings' },
  ]},
  { section: 'Finance', links: [
    { to: '/invoices', icon: FileText, label: 'My Invoices' },
    { to: '/payments', icon: CreditCard, label: 'My Payments' },
  ]},
  { section: 'System', links: [
    { to: '/notifications', icon: Bell, label: 'Notifications' },
  ]},
];

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout, isAdmin, isStaff } = useAuth();

  const links = isAdmin() ? adminLinks : isStaff() ? staffLinks : customerLinks;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
          onClick={onClose}
        />
      )}

      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-logo">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div className="sidebar-logo-text">Biz<span>Flow</span></div>
              <div className="sidebar-logo-sub">Business Platform</div>
            </div>
            <button
              onClick={onClose}
              style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', display: 'none' }}
              className="mobile-close-btn"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <nav className="sidebar-nav">
          {links.map((section) => (
            <div key={section.section}>
              <div className="sidebar-section-label">{section.section}</div>
              {section.links.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                  onClick={() => { if (window.innerWidth < 768) onClose(); }}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{getInitials(user?.name)}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-role">{user?.role}</div>
            </div>
            <button
              onClick={logout}
              style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px' }}
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;