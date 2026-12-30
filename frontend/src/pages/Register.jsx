import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
import GoogleSignIn from '../components/GoogleSignIn';

const Register = () => {
  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleGoogleCredential = async (credential) => {
    setError('');
    setGoogleLoading(true);
    try {
      await googleLogin(credential);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Google sign-in could not be completed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password, role: 'customer' });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Start managing your business operations with editorial clarity and speed."
      headlineLine1="EMPOWER,"
      headlineLine2="YOUR SCALE."
      supportingStatement="Unified client relations, bookings, automated invoices, and team synchronization in one platform."
      badge="ENTERPRISE WORKSPACE"
      edition="EDITION NO. 04"
    >
      {/* Official Google Sign-In */}
      <div className="auth-google-wrapper">
        <GoogleSignIn
          onCredential={handleGoogleCredential}
          onError={() => setError('Google sign-in could not be completed. Please try again.')}
          disabled={googleLoading || loading}
        />
      </div>

      <div className="auth-divider-editorial">
        <span>or register with email</span>
      </div>

      {error && (
        <div className="alert alert-danger auth-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="auth-form-editorial">
        <div className="form-group auth-field">
          <label className="form-label auth-label" htmlFor="reg-name">
            FULL NAME
          </label>
          <input
            id="reg-name"
            name="name"
            type="text"
            className="form-control auth-input"
            placeholder="Alex Rivera"
            value={form.name}
            onChange={handleChange}
            required
            autoComplete="name"
            autoFocus
            disabled={loading}
          />
        </div>

        <div className="form-group auth-field">
          <label className="form-label auth-label" htmlFor="reg-email">
            EMAIL ADDRESS
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            className="form-control auth-input"
            placeholder="name@business.com"
            value={form.email}
            onChange={handleChange}
            required
            autoComplete="email"
            disabled={loading}
          />
        </div>

        <div className="form-group auth-field">
          <label className="form-label auth-label" htmlFor="reg-password">
            PASSWORD
          </label>
          <div className="auth-password-wrap">
            <input
              id="reg-password"
              name="password"
              type={showPw ? 'text' : 'password'}
              className="form-control auth-input"
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={handleChange}
              required
              minLength={6}
              autoComplete="new-password"
              disabled={loading}
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              disabled={loading}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="form-group auth-field">
          <label className="form-label auth-label" htmlFor="reg-confirm">
            CONFIRM PASSWORD
          </label>
          <input
            id="reg-confirm"
            name="confirmPassword"
            type="password"
            className="form-control auth-input"
            placeholder="Repeat password"
            value={form.confirmPassword}
            onChange={handleChange}
            required
            autoComplete="new-password"
            disabled={loading}
          />
        </div>

        <button
          id="reg-submit"
          type="submit"
          className="btn btn-primary auth-submit"
          disabled={loading || googleLoading}
        >
          {loading ? (
            'Creating account...'
          ) : (
            <span className="submit-default-state">
              <span>Create BizFlow Account</span>
              <ArrowRight size={17} />
            </span>
          )}
        </button>
      </form>

      <p className="auth-footer-editorial">
        Already have an account?{' '}
        <Link to="/login" className="auth-link">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;