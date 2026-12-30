import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, RotateCw, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/AuthLayout';
import GoogleSignIn from '../components/GoogleSignIn';



const Login = () => {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [form,setForm] = useState({email:'',password:''});
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [rotatingLabel, setRotatingLabel] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const executeRotateAndNavigate = () => {
    setIsRotating(true);
    sessionStorage.setItem('bizflow_rotate_entry', 'true');
    setTimeout(() => {
      navigate('/dashboard');
    }, 620);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setRotatingLabel('Authenticating...');
    try {
      await login(form.email, form.password);
      setRotatingLabel('Launching workspace...');
      executeRotateAndNavigate();
    } catch (err) {
      setIsRotating(false);
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
      setLoading(false);
    }
  };



  const handleGoogleCredential = async (credential) => {
    setError('');
    setGoogleLoading(true);
    setRotatingLabel('Connecting Google account...');
    try {
      await googleLogin(credential);
      executeRotateAndNavigate();
    } catch (err) {
      setError(err.response?.data?.message || 'Google sign-in could not be completed. Please try again.');
      setGoogleLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Enter your credentials to access your workspace."
      headlineLine1="BUSINESS,"
      headlineLine2="IN  MOTION."
      supportingStatement="Your business. Your customers. Everything flowing together."
      badge="BUSINESS MANAGEMENT PLATFORM"
      edition="EDITION NO. 04"
      isRotating={isRotating}
    >


      {/* Official Google Sign-In */}
      <div className="auth-google-wrapper">
        <GoogleSignIn
          onCredential={handleGoogleCredential}
          onError={() => setError('Google sign-in could not be completed. Please try again.')}
          disabled={googleLoading || loading || isRotating}
        />
      </div>

      <div className="auth-divider-editorial">
        <span>or sign in with email</span>
      </div>

      {error && (
        <div className="alert alert-danger auth-error" role="alert">
          {error}
        </div>
      )}

      {/* Email / Password Form */}
      <form onSubmit={handleSubmit} className="auth-form-editorial">
        <div className="form-group auth-field">
          <label className="form-label auth-label" htmlFor="login-email">
            EMAIL ADDRESS
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            className="form-control auth-input"
            placeholder="name@business.com"
            value={form.email}
            onChange={handleChange}
            required
            autoComplete="email"
            autoFocus
            disabled={loading || isRotating}
          />
        </div>

        <div className="form-group auth-field">
          <div className="auth-label-row">
            <label className="form-label auth-label" htmlFor="login-password">
              PASSWORD
            </label>
          </div>
          <div className="auth-password-wrap">
            <input
              id="login-password"
              name="password"
              type={showPw ? 'text' : 'password'}
              className="form-control auth-input"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              required
              autoComplete="current-password"
              disabled={loading || isRotating}
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              disabled={loading || isRotating}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <button
          id="login-submit"
          type="submit"
          className={`btn btn-primary auth-submit ${loading || isRotating ? 'button-rotating' : ''}`}
          disabled={loading || googleLoading || isRotating}
        >
          {loading || isRotating ? (
            <span className="submit-rotate-state">
              <RotateCw className="spin-rotate-icon" size={17} />
              <span>{rotatingLabel || 'Rotating to Dashboard...'}</span>
            </span>
          ) : (
            <span className="submit-default-state">
              <span>Sign in to Dashboard</span>
              <ArrowRight size={17} />
            </span>
          )}
        </button>
      </form>

      <p className="auth-footer-editorial">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="auth-link">
          Create account
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;