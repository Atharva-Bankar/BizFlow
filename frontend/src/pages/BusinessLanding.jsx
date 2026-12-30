import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp, Users, Calendar, CreditCard, ShieldCheck, CheckCircle2,
  ArrowRight, RotateCw, Sparkles, Star, ChevronRight, BarChart3,
  Briefcase, Play, Eye, EyeOff, LayoutDashboard, Sun, Moon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';



const BusinessLanding = () => {
  const { user, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Interactive 3D Portal Login state
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [showPw, setShowPw] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [rotatingText, setRotatingText] = useState('');
  const [error, setError] = useState('');



  const handleRotateSignIn = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setIsRotating(true);
    setRotatingText('Authenticating credentials...');

    try {
      await login(email, password);
      setRotatingText('Rotating into Live Dashboard...');
      sessionStorage.setItem('bizflow_rotate_entry', 'true');
      setTimeout(() => {
        navigate('/dashboard');
      }, 620);
    } catch (err) {
      setIsRotating(false);
      setError(err.response?.data?.message || 'Login failed. Please verify credentials.');
    }
  };

  return (
    <div className="biz-page">
      {/* ─── Top Announcement Banner (Inspired by Image 1) ───────────────── */}
      <div className="biz-announcement-bar">
        <div className="biz-announcement-inner">
          <span className="announcement-pill">
            <Sparkles size={12} />
            JOIN NOW!
          </span>
          <span className="announcement-text">
            <strong>UPGRADE YOUR SKILLS. UPGRADE YOUR BUSINESS.</strong> Experience the next-generation enterprise operations platform.
          </span>
          <a href="#portal" className="announcement-link">
            <span>Try 3D Portal</span>
            <ChevronRight size={13} />
          </a>
        </div>
      </div>

      {/* ─── Navigation Header ─────────────────────────────────────────── */}
      <header className="biz-header">
        <div className="biz-container biz-header-inner">
          <Link to="/" className="biz-brand">
            <span className="biz-brand-name">Biz<span>Flow</span></span>
            <span className="biz-brand-tag">ENTERPRISE OS</span>
          </Link>

          <nav className="biz-nav-links">
            <a href="#features">Features</a>
            <a href="#showcase">Platform Preview</a>
            <a href="#portal">3D Portal</a>
            <a href="#editorial">About</a>
            <a href="#pricing">Pricing</a>
          </nav>

          <div className="biz-header-actions">
            <button 
              type="button" 
              className="biz-theme-btn" 
              onClick={toggleTheme} 
              aria-label="Toggle visual theme"
              title="Toggle Theme"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {user ? (
              <button 
                type="button" 
                className="btn btn-primary biz-header-btn" 
                onClick={() => navigate('/dashboard')}
              >
                <LayoutDashboard size={15} />
                <span>Go to Dashboard</span>
              </button>
            ) : (
              <div className="biz-auth-btns">
                <Link to="/login" className="biz-login-link">Sign In</Link>
                <a href="#portal" className="btn btn-primary biz-header-btn">
                  <span>Launch 3D Access</span>
                  <ArrowRight size={15} />
                </a>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ─── Hero Section (Inspired by Image 1 & 2) ────────────────────── */}
      <section className="biz-hero">
        <div className="biz-container">
          <div className="biz-hero-content">
            <div className="biz-hero-badge">
              <span className="hero-badge-dot" />
              <span>THE MODERN BUSINESS OPERATIONS PLATFORM</span>
            </div>

            <h1 className="biz-hero-title">
              SCALE YOUR BUSINESS.<br />
              <em>UPGRADE YOUR WORKFLOW.</em>
            </h1>

            <p className="biz-hero-sub">
              Master practical tools across client management, automated bookings, team tasks, 
              live financial reports, and real-time revenue analytics — crafted in a bold, elegant design.
            </p>

            <div className="biz-hero-cta-group">
              <a href="#portal" className="btn btn-primary biz-hero-primary-btn">
                <span>Sign In & Rotate to Dashboard</span>
                <ArrowRight size={18} />
              </a>
              <a href="#showcase" className="biz-hero-secondary-btn">
                <Play size={16} />
                <span>Explore Live Preview</span>
              </a>
            </div>

            <div className="biz-hero-trust-row">
              <div className="biz-trust-avatars">
                <span className="avatar-chip">AR</span>
                <span className="avatar-chip">SC</span>
                <span className="avatar-chip">JD</span>
                <span className="avatar-chip">MK</span>
              </div>
              <div className="biz-trust-text">
                <div className="stars-row">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={14} className="star-filled" fill="currentColor" />
                  ))}
                </div>
                <span>Trusted by over <strong>1,400+ business leaders</strong> worldwide</span>
              </div>
            </div>
          </div>

          {/* ─── Realistic Laptop Mockup (Directly reflecting Image 2) ───── */}
          <div className="biz-laptop-showcase" id="showcase">
            <div className="laptop-wrapper">
              <div className="laptop-lid">
                <div className="laptop-camera" />
                <div className="laptop-screen">
                  {/* Laptop Mockup Dashboard UI */}
                  <div className="mock-dash-header">
                    <div className="mock-dash-brand">
                      <span>Biz</span>Flow
                      <span className="mock-live-pill">LIVE WORKSPACE</span>
                    </div>
                    <div className="mock-dash-tabs">
                      <span className="active">Overview</span>
                      <span>Bookings</span>
                      <span>Invoices</span>
                      <span>Reports</span>
                    </div>
                  </div>

                  <div className="mock-kpi-grid">
                    <div className="mock-kpi-card highlight">
                      <div className="mock-kpi-title">TOTAL REVENUE</div>
                      <div className="mock-kpi-val">$148,250.00</div>
                      <div className="mock-kpi-badge positive">+28.4% this month</div>
                    </div>
                    <div className="mock-kpi-card">
                      <div className="mock-kpi-title">ACTIVE BOOKINGS</div>
                      <div className="mock-kpi-val">1,842</div>
                      <div className="mock-kpi-badge">98% fulfillment</div>
                    </div>
                    <div className="mock-kpi-card">
                      <div className="mock-kpi-title">CLIENT RATING</div>
                      <div className="mock-kpi-val">4.9 / 5.0</div>
                      <div className="mock-kpi-badge positive">99.4% satisfaction</div>
                    </div>
                  </div>

                  <div className="mock-charts-row">
                    <div className="mock-chart-panel">
                      <div className="mock-panel-head">
                        <span>Monthly Performance Trend</span>
                        <span className="mock-badge-sm">FY 2026</span>
                      </div>
                      <div className="mock-bars">
                        {[45, 62, 78, 55, 88, 95, 82, 100].map((h, i) => (
                          <div key={i} className="mock-bar-col">
                            <div className="mock-bar-fill" style={{ height: `${h}%` }} />
                            <span>M{i + 1}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mock-feed-panel">
                      <div className="mock-panel-head">
                        <span>Recent Activity</span>
                        <span className="mock-badge-sm">Real-time</span>
                      </div>
                      <div className="mock-feed-list">
                        <div className="mock-feed-item">
                          <CheckCircle2 size={13} className="text-success" />
                          <div><strong>Payment Received</strong> - $1,250.00</div>
                        </div>
                        <div className="mock-feed-item">
                          <Calendar size={13} className="text-primary" />
                          <div><strong>New Booking</strong> - Sarah Connor</div>
                        </div>
                        <div className="mock-feed-item">
                          <TrendingUp size={13} className="text-accent" />
                          <div><strong>Invoice Settled</strong> - INV-4920</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="laptop-base" />
              <div className="laptop-notch" />
            </div>

            {/* Floating Glass Badges */}
            <div className="floating-metric-badge badge-top-right">
              <Sparkles size={16} className="text-accent" />
              <div>
                <strong>3D Transition Flow</strong>
                <span>Smooth Flip & Launch</span>
              </div>
            </div>

            <div className="floating-metric-badge badge-bottom-left">
              <ShieldCheck size={16} className="text-success" />
              <div>
                <strong>Enterprise Grade</strong>
                <span>Role-Based Access Control</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Interactive 3D Portal & Quick Login Section ───────────────── */}
      <section className="biz-portal-section" id="portal">
        <div className="biz-container">
          <div className="biz-section-header">
            <span className="biz-tag">INTERACTIVE ACCESS</span>
            <h2 className="biz-section-title">Experience the 3D Rotation Portal</h2>
            <p className="biz-section-sub">
              Click below to test the seamless 3D rotational transition directly into the live BizFlow Dashboard.
            </p>
          </div>

          <div className="biz-3d-portal-container">
            <div className={`portal-3d-card ${isRotating ? 'card-rotating-out' : ''}`}>
              <div className="portal-header">
                <div className="portal-brand">
                  Biz<span>Flow</span>
                </div>
                <div className="portal-badge">
                  <Sparkles size={13} />
                  <span>3D TRANSITION READY</span>
                </div>
              </div>



              {error && <div className="alert alert-danger" style={{ marginBottom: 16 }}>{error}</div>}

              <form onSubmit={handleRotateSignIn} className="portal-form">
                <div className="form-group auth-field">
                  <label className="auth-label">EMAIL ADDRESS</label>
                  <input
                    type="email"
                    className="form-control auth-input"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    disabled={isRotating}
                  />
                </div>

                <div className="form-group auth-field">
                  <label className="auth-label">PASSWORD</label>
                  <div className="auth-password-wrap">
                    <input
                      type={showPw ? 'text' : 'password'}
                      className="form-control auth-input"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      disabled={isRotating}
                    />
                    <button
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowPw(v => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className={`btn btn-primary portal-submit-btn ${isRotating ? 'is-spinning' : ''}`}
                  disabled={isRotating}
                >
                  {isRotating ? (
                    <span className="submit-rotate-state">
                      <RotateCw className="spin-rotate-icon" size={18} />
                      <span>{rotatingText || 'Rotating to Dashboard...'}</span>
                    </span>
                  ) : (
                    <span className="submit-default-state">
                      <span>Sign in & Rotate to Dashboard</span>
                      <ArrowRight size={18} />
                    </span>
                  )}
                </button>
              </form>

              <div className="portal-footer-hint">
                <span>⚡ Experience physical 3D perspective flip on click</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Business Features & Modules Grid (Inspired by Image 1) ─────── */}
      <section className="biz-features-section" id="features">
        <div className="biz-container">
          <div className="biz-section-header">
            <span className="biz-tag">COMPREHENSIVE CAPABILITIES</span>
            <h2 className="biz-section-title">Built for Scalable Operations</h2>
            <p className="biz-section-sub">
              Every tool required to run, monetize, and accelerate your business — consolidated into a unified hub.
            </p>
          </div>

          <div className="biz-features-grid">
            <div className="biz-feature-card">
              <div className="feature-icon-wrap">
                <Users size={24} />
              </div>
              <h3 className="feature-title">CRM & Client Intelligence</h3>
              <p className="feature-desc">
                Maintain rich customer records, contact histories, engagement tiers, and lifetime booking value in seconds.
              </p>
              <div className="feature-perk">✓ 360° Customer Profiles</div>
            </div>

            <div className="biz-feature-card">
              <div className="feature-icon-wrap">
                <Calendar size={24} />
              </div>
              <h3 className="feature-title">Smart Booking Management</h3>
              <p className="feature-desc">
                Eliminate scheduling friction with instant status tracking, service assignments, and automated reminders.
              </p>
              <div className="feature-perk">✓ Drag-and-drop Calendar Flow</div>
            </div>

            <div className="biz-feature-card">
              <div className="feature-icon-wrap">
                <CreditCard size={24} />
              </div>
              <h3 className="feature-title">Invoicing & Instant Payments</h3>
              <p className="feature-desc">
                Generate professional branded invoices, track pending dues, log expenses, and settle accounts automatically.
              </p>
              <div className="feature-perk">✓ Automated Balance Reconciliations</div>
            </div>

            <div className="biz-feature-card">
              <div className="feature-icon-wrap">
                <BarChart3 size={24} />
              </div>
              <h3 className="feature-title">Real-Time Revenue Analytics</h3>
              <p className="feature-desc">
                Gain instant clarity over monthly cash flows, expense ratios, profit margins, and peak service demand.
              </p>
              <div className="feature-perk">✓ Dynamic Interactive Charts</div>
            </div>

            <div className="biz-feature-card">
              <div className="feature-icon-wrap">
                <Briefcase size={24} />
              </div>
              <h3 className="feature-title">Employee & Task Workflow</h3>
              <p className="feature-desc">
                Allocate assignments across team members, monitor completion deadlines, and optimize overall workload.
              </p>
              <div className="feature-perk">✓ Team Capacity Balancing</div>
            </div>

            <div className="biz-feature-card">
              <div className="feature-icon-wrap">
                <ShieldCheck size={24} />
              </div>
              <h3 className="feature-title">Audit Logs & Governance</h3>
              <p className="feature-desc">
                Maintain compliance and complete transparency with immutable action logs, security alerts, and role guardrails.
              </p>
              <div className="feature-perk">✓ Role-Based Access Security</div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Editorial Luxury Showcase (Directly reflecting Image 2) ───── */}
      <section className="biz-editorial-section" id="editorial">
        <div className="biz-container">
          <div className="editorial-watermark" aria-hidden="true">BIZFLOW</div>
          <div className="editorial-grid">
            <div className="editorial-col-left">
              <span className="editorial-tag">VISIT OUR PLATFORM</span>
              <h2 className="editorial-heading">
                Designed with timeless editorial poise, built for extreme enterprise power.
              </h2>
              <p className="editorial-body">
                We believe business software shouldn’t look like cluttered spreadsheets. 
                BizFlow pairs high-contrast editorial typography and warm organic tones with 
                blazing performance and 3D fluid transitions.
              </p>
              <div className="editorial-signature">
                <strong>BizFlow Core Architecture</strong>
                <span>Designed for modern creators, operators & founders</span>
              </div>
            </div>

            <div className="editorial-col-right">
              <div className="editorial-stat-card">
                <div className="stat-number">99.8%</div>
                <div className="stat-label">System Reliability & Uptime</div>
              </div>
              <div className="editorial-stat-card">
                <div className="stat-number">$3.8M+</div>
                <div className="stat-label">Processed In Invoices & Bookings</div>
              </div>
              <div className="editorial-stat-card">
                <div className="stat-number">1,400+</div>
                <div className="stat-label">Active Operations Teams</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Transparent Pricing Section ──────────────────────────────── */}
      <section className="biz-pricing-section" id="pricing">
        <div className="biz-container">
          <div className="biz-section-header">
            <span className="biz-tag">SIMPLE PRICING</span>
            <h2 className="biz-section-title">Transparent Plans for Every Stage</h2>
            <p className="biz-section-sub">
              No hidden fees. Scale up or adjust anytime as your operations expand.
            </p>
          </div>

          <div className="biz-pricing-grid">
            <div className="pricing-card">
              <div className="pricing-title">Starter</div>
              <div className="pricing-price">$29<span>/mo</span></div>
              <p className="pricing-sub">Essential operations for solo founders and boutique agencies.</p>
              <ul className="pricing-list">
                <li>✓ Up to 250 Active Bookings</li>
                <li>✓ Customer Management (CRM)</li>
                <li>✓ Invoices & Basic Payments</li>
                <li>✓ Email Notifications</li>
              </ul>
              <a href="#portal" className="btn btn-secondary pricing-btn">Get Started</a>
            </div>

            <div className="pricing-card featured">
              <div className="featured-ribbon">MOST POPULAR</div>
              <div className="pricing-title">Professional</div>
              <div className="pricing-price">$79<span>/mo</span></div>
              <p className="pricing-sub">Engineered for growing teams needing full workflow orchestration.</p>
              <ul className="pricing-list">
                <li>✓ Unlimited Bookings & Orders</li>
                <li>✓ Employee Workload Scheduling</li>
                <li>✓ Advanced Financial Analytics</li>
                <li>✓ 3D Portal & Custom Domains</li>
                <li>✓ Real-Time Socket Notifications</li>
              </ul>
              <a href="#portal" className="btn btn-primary pricing-btn">Start Professional</a>
            </div>

            <div className="pricing-card">
              <div className="pricing-title">Enterprise</div>
              <div className="pricing-price">$199<span>/mo</span></div>
              <p className="pricing-sub">Dedicated security, multi-location compliance, and 24/7 SLA.</p>
              <ul className="pricing-list">
                <li>✓ Everything in Professional</li>
                <li>✓ Complete Audit Trails & Security</li>
                <li>✓ Multi-Branch Governance</li>
                <li>✓ Custom API & Webhook Integrations</li>
                <li>✓ Dedicated Success Manager</li>
              </ul>
              <a href="#portal" className="btn btn-secondary pricing-btn">Contact Enterprise</a>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Footer ────────────────────────────────────────────────────── */}
      <footer className="biz-footer">
        <div className="biz-container biz-footer-inner">
          <div className="biz-footer-col">
            <div className="biz-brand">
              <span className="biz-brand-name">Biz<span>Flow</span></span>
            </div>
            <p className="footer-tagline">
              The modern business operations platform. Manage smarter, grow faster.
            </p>
            <div className="footer-copyright">
              © {new Date().getFullYear()} BizFlow Inc. All rights reserved.
            </div>
          </div>

          <div className="biz-footer-links-col">
            <h4>Platform</h4>
            <a href="#features">Features</a>
            <a href="#showcase">Live Preview</a>
            <a href="#portal">3D Access Portal</a>
            <a href="#pricing">Pricing</a>
          </div>

          <div className="biz-footer-links-col">
            <h4>Quick Access</h4>
            <Link to="/login">Sign In</Link>
            <Link to="/register">Create Account</Link>
            <a href="#portal">3D Access Portal</a>
          </div>

          <div className="biz-footer-links-col">
            <h4>Experience</h4>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Smooth 3D rotational transitions powered by CSS 3D perspective physics.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default BusinessLanding;
