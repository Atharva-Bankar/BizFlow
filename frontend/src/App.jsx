import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import DashboardLayout from './layouts/DashboardLayout';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import BusinessLanding from './pages/BusinessLanding';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Employees from './pages/Employees';
import EmployeeDetail from './pages/EmployeeDetail';
import Services from './pages/Services';
import Bookings from './pages/Bookings';
import Orders from './pages/Orders';
import Invoices from './pages/Invoices';
import Payments from './pages/Payments';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import Tasks from './pages/Tasks';
import Notifications from './pages/Notifications';
import AuditLogs from './pages/AuditLogs';
import Settings from './pages/Settings';

// Route Guards
const ProtectedRoute = ({ children, roles = [] }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles.length > 0 && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
};

const Home = () => useAuth().isCustomer() ? <Navigate to="/bookings" replace /> : <Dashboard />;
const AppRoutes = () => (
  <Routes>
    {/* Public Business Webpage */}
    <Route path="/" element={<BusinessLanding />} />
    <Route path="/business" element={<BusinessLanding />} />

    {/* Public Auth Routes */}
    <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
    <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

    {/* Protected Dashboard Routes */}
    <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
      <Route path="/dashboard" element={<Home />} />
      <Route path="/customers" element={<ProtectedRoute roles={['admin', 'staff']}><Customers /></ProtectedRoute>} />
      <Route path="/customers/:id" element={<ProtectedRoute roles={['admin', 'staff']}><CustomerDetail /></ProtectedRoute>} />
      <Route path="/employees" element={<ProtectedRoute roles={['admin', 'staff']}><Employees /></ProtectedRoute>} />
      <Route path="/employees/:id" element={<ProtectedRoute roles={['admin', 'staff']}><EmployeeDetail /></ProtectedRoute>} />
      <Route path="/services" element={<Services />} />
      <Route path="/bookings" element={<Bookings />} />
      <Route path="/orders" element={<ProtectedRoute roles={['admin', 'staff']}><Orders /></ProtectedRoute>} />
      <Route path="/invoices" element={<ProtectedRoute roles={['admin', 'staff', 'customer']}><Invoices /></ProtectedRoute>} />
      <Route path="/payments" element={<ProtectedRoute roles={['admin', 'staff', 'customer']}><Payments /></ProtectedRoute>} />
      <Route path="/expenses" element={<ProtectedRoute roles={['admin']}><Expenses /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute roles={['admin']}><Reports /></ProtectedRoute>} />
      <Route path="/tasks" element={<ProtectedRoute roles={['admin', 'staff']}><Tasks /></ProtectedRoute>} />
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/audit-logs" element={<ProtectedRoute roles={['admin']}><AuditLogs /></ProtectedRoute>} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/profile" element={<Settings />} />
    </Route>

    {/* Catch All */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

const App = () => (
  <ErrorBoundary>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </ErrorBoundary>
);

export default App;