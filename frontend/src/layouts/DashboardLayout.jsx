import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Navbar from '../components/Navbar';
import { Sparkles, Check } from 'lucide-react';

const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rotatedIn, setRotatedIn] = useState(false);
  const [showRotateToast, setShowRotateToast] = useState(false);

  useEffect(() => {
    const wasRotated = sessionStorage.getItem('bizflow_rotate_entry');
    if (wasRotated) {
      sessionStorage.removeItem('bizflow_rotate_entry');
      setRotatedIn(true);
      setShowRotateToast(true);
      const timer = setTimeout(() => setShowRotateToast(false), 3800);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div className={`app-layout ${rotatedIn ? 'dashboard-stage-entering' : ''}`}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-content">
        <Navbar onMenuToggle={() => setSidebarOpen(v => !v)} />
        <main className="page-content">
          {showRotateToast && (
            <div className="rotate-transition-banner" role="status">
              <span className="rotate-transition-badge">
                <Sparkles size={14} className="sparkle-icon" />
                3D ROTATION SUCCESS
              </span>
              <span>Workspace synchronized • Interactive Dashboard active</span>
              <button 
                type="button" 
                className="rotate-toast-close" 
                onClick={() => setShowRotateToast(false)}
                aria-label="Close message"
              >
                <Check size={14} />
              </button>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
