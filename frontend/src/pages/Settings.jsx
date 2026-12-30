import { useState, useEffect } from 'react';
import { settingsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const Settings = () => {
  const { user, updateUser, isAdmin } = useAuth();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('account');

  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  useEffect(() => {
    if (isAdmin()) {
      settingsAPI.get().then(r => setSettings(r.data.settings)).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const handleSettingsChange = e => setSettings(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const saveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await settingsAPI.update(settings);
      setSuccessMsg('Settings saved');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to save settings'); }
    finally { setSaving(false); }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await authAPI.updateProfile(profile);
      updateUser(res.data.user);
      setSuccessMsg('Profile updated');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { setError('Failed to update profile'); }
    finally { setProfileSaving(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirmPassword) { setError('Passwords do not match'); return; }
    if (pw.newPassword.length < 6) { setError('Password must be at least 6 characters'); return; }
    setPwSaving(true);
    try {
      await authAPI.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setSuccessMsg('Password changed successfully');
      setPw({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) { setError(err.response?.data?.message || 'Failed to change password'); }
    finally { setPwSaving(false); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <div className="page-header">
        <div><h1>Settings</h1><p>Manage your account and business preferences</p></div>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-danger" onClick={() => setError('')}>{error}</div>}

      <div className="settings-layout">
        <div className="card card-body" style={{ height: 'fit-content' }}>
          {[
            { key: 'business', label: 'Business Settings', show: isAdmin() },
            { key: 'account', label: 'Account Profile', show: true },
            { key: 'password', label: 'Change Password', show: true },
          ].filter(t => t.show).map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              style={{
                display: 'block', width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                background: activeTab === t.key ? 'var(--primary-light)' : 'none',
                color: activeTab === t.key ? 'var(--primary)' : 'var(--text-primary)',
                border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '13px', fontWeight: 600,
                marginBottom: '4px', transition: 'var(--transition)'
              }}
            >{t.label}</button>
          ))}
        </div>

        <div className="card card-body">
          {activeTab === 'business' && settings && (
            <form onSubmit={saveSettings}>
              <h3 style={{ fontWeight: 700, marginBottom: '20px', fontSize: '15px' }}>Business Information</h3>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Business Name</label>
                  <input className="form-control" name="businessName" value={settings.businessName || ''} onChange={handleSettingsChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Business Email</label>
                  <input className="form-control" type="email" name="email" value={settings.email || ''} onChange={handleSettingsChange} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-control" name="phone" value={settings.phone || ''} onChange={handleSettingsChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency Symbol</label>
                  <input className="form-control" name="currencySymbol" value={settings.currencySymbol || ''} onChange={handleSettingsChange} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Default Tax Rate (%)</label>
                  <input className="form-control" type="number" name="taxRate" value={settings.taxRate || 0} onChange={handleSettingsChange} min="0" max="100" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Business Address</label>
                <textarea className="form-control" name="address" value={settings.address || ''} onChange={handleSettingsChange} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button>
            </form>
          )}

          {activeTab === 'account' && (
            <form onSubmit={saveProfile}>
              <h3 style={{ fontWeight: 700, marginBottom: '20px', fontSize: '15px' }}>Account Information</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px', padding: '16px', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', fontWeight: 800, color: '#fff' }}>
                  {user?.name?.charAt(0)}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '15px' }}>{user?.name}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>{user?.role}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{user?.email}</div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-control" value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-control" value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-control" value={user?.email} disabled />
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Email cannot be changed</p>
              </div>
              <button type="submit" className="btn btn-primary" disabled={profileSaving}>{profileSaving ? 'Saving...' : 'Update Profile'}</button>
            </form>
          )}

          {activeTab === 'password' && (
            <form onSubmit={changePassword}>
              <h3 style={{ fontWeight: 700, marginBottom: '20px', fontSize: '15px' }}>Change Password</h3>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input className="form-control" type="password" value={pw.currentPassword} onChange={e => setPw(p => ({ ...p, currentPassword: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input className="form-control" type="password" value={pw.newPassword} onChange={e => setPw(p => ({ ...p, newPassword: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input className="form-control" type="password" value={pw.confirmPassword} onChange={e => setPw(p => ({ ...p, confirmPassword: e.target.value }))} required />
              </div>
              <button type="submit" className="btn btn-primary" disabled={pwSaving}>{pwSaving ? 'Changing...' : 'Change Password'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;