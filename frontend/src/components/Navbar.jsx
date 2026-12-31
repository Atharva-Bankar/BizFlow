import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, Search, Menu, LogOut, User, Settings, ChevronDown,
  Sun, Moon, Users, UserCheck, Briefcase, Calendar, ShoppingCart, FileText, Loader2, Globe
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { io } from 'socket.io-client';
import { notificationsAPI, searchAPI } from '../services/api';
import { getInitials, timeAgo } from '../utils/formatters';

const Navbar = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Global Search state
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const notifsRef = useRef(null);
  const userMenuRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    let active = true;
    notificationsAPI.getAll()
      .then((res) => {
        if (!active) return;
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => { /* silent */ });

    const token = localStorage.getItem('bizflow_token');
    if (!token) return () => { active = false; };

    const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '');
    const socketOrigin = apiUrl ? apiUrl.replace(/\/api\/?$/, '') : window.location.origin;
    const socket = io(socketOrigin, {
      auth: { token },
      reconnectionAttempts: 3,
      transports: ['websocket', 'polling'],
    });
    socket.on('notification:new', (notice) => {
      if (!active || !notice?._id) return;
      setNotifications((prev) => (prev.some((n) => n._id === notice._id) ? prev : [notice, ...prev].slice(0, 50)));
      setUnreadCount((prev) => prev + 1);
    });
    return () => {
      active = false;
      socket.disconnect();
    };
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (notifsRef.current && !notifsRef.current.contains(e.target)) setShowNotifs(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setShowUserMenu(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearchResults(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Debounced global search
  useEffect(() => {
    if (!search || search.trim().length < 2) {
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      if (active) setSearchLoading(true);
      try {
        const res = await searchAPI.global(search.trim());
        if (!active) return;
        setSearchResults(res.data.results);
        setShowSearchResults(true);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  const fetchNotifications = async () => {
    try {
      const res = await notificationsAPI.getAll();
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch { /* silent */ }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch { /* silent */ }
  };

  const handleMarkRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* silent */ }
  };

  const handleNavigateResult = (path) => {
    setShowSearchResults(false);
    setSearch('');
    navigate(path);
  };

  const typeColors = {
    booking: 'var(--primary)', payment: 'var(--success)', invoice: 'var(--warning)',
    customer: 'var(--info)', task: 'var(--danger)', system: 'var(--text-muted)',
  };

  const hasAnyResults = searchResults && (
    searchResults.customers?.length > 0 ||
    searchResults.employees?.length > 0 ||
    searchResults.services?.length > 0 ||
    searchResults.bookings?.length > 0 ||
    searchResults.orders?.length > 0 ||
    searchResults.invoices?.length > 0
  );

  return (
    <header className="navbar">
      <button className="navbar-menu-btn" onClick={onMenuToggle} aria-label="Toggle menu">
        <Menu size={20} />
      </button>

      {/* Global Categorized Search */}
      <div className="navbar-search" ref={searchRef}>
        <Search className="navbar-search-icon" />
        <input
          type="text"
          placeholder={user?.role === 'customer' ? 'Search services...' : 'Search customers, employees, services, invoices...'}
          value={search}
          onChange={e => { setSearch(e.target.value); setShowSearchResults(true); }}
          onFocus={() => { if (searchResults) setShowSearchResults(true); }}
          aria-label="Global Search"
        />
        {searchLoading && (
          <Loader2 size={16} className="spinner" style={{ position: 'absolute', right: '14px', top: '12px', color: 'var(--text-muted)', pointerEvents: 'none' }} />
        )}

        {/* Global Search Results Dropdown */}
        {showSearchResults && search && search.trim().length >= 2 && (
          <div className="search-results-dropdown">
            {searchLoading ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                Searching across database...
              </div>
            ) : !hasAnyResults ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No matching results found for "{search}"
              </div>
            ) : (
              <div className="search-results-list">
                {/* Customers */}
                {searchResults.customers?.length > 0 && (
                  <div className="search-category">
                    <div className="search-category-title"><Users size={12} /> Customers</div>
                    {searchResults.customers.map(c => (
                      <div key={c._id} className="search-result-item" onClick={() => handleNavigateResult(`/customers/${c._id}`)}>
                        <span className="search-result-name">{c.name}</span>
                        <span className="search-result-meta">{c.email} • {c.city || 'Customer'}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Employees */}
                {searchResults.employees?.length > 0 && (
                  <div className="search-category">
                    <div className="search-category-title"><UserCheck size={12} /> Employees</div>
                    {searchResults.employees.map(e => (
                      <div key={e._id} className="search-result-item" onClick={() => handleNavigateResult(`/employees/${e._id}`)}>
                        <span className="search-result-name">{e.name}</span>
                        <span className="search-result-meta">{e.position} • {e.department}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Invoices */}
                {searchResults.invoices?.length > 0 && (
                  <div className="search-category">
                    <div className="search-category-title"><FileText size={12} /> Invoices</div>
                    {searchResults.invoices.map(inv => (
                      <div key={inv._id} className="search-result-item" onClick={() => handleNavigateResult(`/invoices`)}>
                        <span className="search-result-name">{inv.invoiceNumber}</span>
                        <span className="search-result-meta">{inv.customer?.name} • ₹{inv.total?.toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Services */}
                {searchResults.services?.length > 0 && (
                  <div className="search-category">
                    <div className="search-category-title"><Briefcase size={12} /> Services</div>
                    {searchResults.services.map(s => (
                      <div key={s._id} className="search-result-item" onClick={() => handleNavigateResult(`/services`)}>
                        <span className="search-result-name">{s.name}</span>
                        <span className="search-result-meta">{s.category} • ₹{s.price?.toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Bookings */}
                {searchResults.bookings?.length > 0 && (
                  <div className="search-category">
                    <div className="search-category-title"><Calendar size={12} /> Bookings</div>
                    {searchResults.bookings.map(b => (
                      <div key={b._id} className="search-result-item" onClick={() => handleNavigateResult(`/bookings`)}>
                        <span className="search-result-name">{b.customer?.name} - {b.service?.name}</span>
                        <span className="search-result-meta">₹{b.price?.toLocaleString('en-IN')} • {b.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Orders */}
                {searchResults.orders?.length > 0 && (
                  <div className="search-category">
                    <div className="search-category-title"><ShoppingCart size={12} /> Orders</div>
                    {searchResults.orders.map(o => (
                      <div key={o._id} className="search-result-item" onClick={() => handleNavigateResult(`/orders`)}>
                        <span className="search-result-name">{o.orderNumber}</span>
                        <span className="search-result-meta">{o.customer?.name} • ₹{o.totalAmount?.toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="navbar-right">
        {/* Business Webpage Link */}
        <button
          className="navbar-icon-btn navbar-site-btn"
          onClick={() => navigate('/')}
          aria-label="View Business Webpage"
          title="View Business Webpage"
        >
          <Globe size={18} />
        </button>

        {/* Dark Mode Toggle */}
        <button
          className="navbar-icon-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} style={{ color: '#FBBF24' }} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <div style={{ position: 'relative' }} ref={notifsRef}>
          <button
            className="navbar-icon-btn"
            onClick={() => { setShowNotifs(v => !v); setShowUserMenu(false); fetchNotifications(); }}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="navbar-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>

          {showNotifs && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <h4>Notifications</h4>
                {unreadCount > 0 && (
                  <button className="notif-mark-all" onClick={handleMarkAllRead}>Mark all read</button>
                )}
              </div>
              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                    No notifications
                  </div>
                ) : (
                  notifications.slice(0, 10).map(n => (
                    <div
                      key={n._id}
                      className={`notif-item ${!n.isRead ? 'unread' : ''}`}
                      onClick={() => handleMarkRead(n._id)}
                    >
                      <div className="notif-dot" style={{ background: typeColors[n.type] || 'var(--primary)' }} />
                      <div>
                        <div className="notif-item-title">{n.title}</div>
                        <div className="notif-item-msg">{n.message}</div>
                        <div className="notif-item-time">{timeAgo(n.createdAt)}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="notif-footer">
                <button className="btn btn-ghost btn-sm" onClick={() => { navigate('/notifications'); setShowNotifs(false); }}>
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User menu */}
        <div style={{ position: 'relative' }} ref={userMenuRef}>
          <button
            className="navbar-user-btn"
            onClick={() => { setShowUserMenu(v => !v); setShowNotifs(false); }}
          >
            <div className="navbar-avatar">{getInitials(user?.name)}</div>
            <span className="navbar-user-name" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {user?.name?.split(' ')[0]}
              <ChevronDown size={14} />
            </span>
          </button>

          {showUserMenu && (
            <div className="user-menu-dropdown">
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)' }}>{user?.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{user?.role}</div>
              </div>
              {[
                { icon: User, label: 'Profile', action: () => navigate('/profile') },
                { icon: Settings, label: 'Settings', action: () => navigate('/settings') },
              ].map(item => (
                <button
                  key={item.label}
                  onClick={() => { item.action(); setShowUserMenu(false); }}
                  className="user-menu-item"
                >
                  <item.icon size={14} />
                  {item.label}
                </button>
              ))}
              <div style={{ borderTop: '1px solid var(--border)' }}>
                <button
                  onClick={() => { logout(); navigate('/login'); }}
                  className="user-menu-item"
                  style={{ color: 'var(--danger)' }}
                >
                  <LogOut size={14} />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;