import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const ToggleSwitch = ({ checked, disabled, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    style={{
      position: 'relative',
      width: '52px',
      height: '28px',
      borderRadius: '999px',
      border: 'none',
      backgroundColor: checked ? '#16a34a' : '#cbd5e1',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.6 : 1,
      transition: 'background-color 0.2s ease',
      flexShrink: 0,
      padding: 0,
    }}
  >
    <span
      style={{
        position: 'absolute',
        top: '3px',
        left: checked ? '27px' : '3px',
        width: '22px',
        height: '22px',
        borderRadius: '50%',
        backgroundColor: '#ffffff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        transition: 'left 0.2s ease',
      }}
    />
  </button>
);

export default function Settings() {
  const navigate = useNavigate();
  const { name: adminName } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingZoho, setSyncingZoho] = useState(false);
  const [settings, setSettings] = useState({
    emailAutomationEnabled: true,
    whatsappAutomationEnabled: false,
    zohoPushEnabled: false,
    zohoConfigured: false,
    smtpConfigured: false,
    smtpUsername: '',
    watiEnvEnabled: false,
    watiTokenConfigured: false,
    watiApiUrl: '',
    updatedAt: null,
    updatedBy: null,
  });

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await client.get('/settings');
      setSettings(res.data);
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to load automation settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleToggle = async (field, nextValue) => {
    setSaving(true);
    const prev = settings[field];
    setSettings((s) => ({ ...s, [field]: nextValue }));
    try {
      const res = await client.put('/settings', {
        emailAutomationEnabled: field === 'emailAutomationEnabled' ? nextValue : settings.emailAutomationEnabled,
        whatsappAutomationEnabled: field === 'whatsappAutomationEnabled' ? nextValue : settings.whatsappAutomationEnabled,
        zohoPushEnabled: field === 'zohoPushEnabled' ? nextValue : settings.zohoPushEnabled,
        updatedBy: adminName || 'Admin',
      });
      setSettings(res.data);
      const label =
        field === 'emailAutomationEnabled'
          ? 'Email Automation'
          : field === 'whatsappAutomationEnabled'
          ? 'WhatsApp Automation'
          : 'Zoho CRM Two-Way Push';
      showToast(`${label} turned ${nextValue ? 'ON' : 'OFF'}`, 'success');
    } catch (err) {
      setSettings((s) => ({ ...s, [field]: prev }));
      showToast(err.response?.data?.error || 'Failed to update settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleManualZohoSync = async () => {
    setSyncingZoho(true);
    try {
      const res = await client.post('/leads/sync');
      showToast(`Zoho CRM sync complete (${res.data?.synced ?? 0} leads updated).`, 'success');
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to sync Zoho leads.', 'error');
    } finally {
      setSyncingZoho(false);
    }
  };

  return (
    <div className="app-container">
      <div className="dashboard-container" style={{ maxWidth: '820px' }}>
        <header className="dashboard-header" style={{ marginBottom: '1.5rem' }}>
          <div>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="btn btn-secondary"
              style={{ marginBottom: '0.75rem', padding: '0.35rem 0.75rem', fontSize: '0.875rem' }}
            >
              ← Back to Admin Dashboard
            </button>
            <h1 style={{ marginBottom: '0.25rem' }}>⚙️ Automation Settings</h1>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Control automated Email and WhatsApp notifications across Zoho sync and booking stages.
            </p>
          </div>
        </header>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
            Loading settings...
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Email Automation Card */}
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.5rem' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>📧 Email Messaging Automation</h2>
                  <span
                    style={{
                      padding: '0.2rem 0.65rem',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: settings.emailAutomationEnabled ? '#dcfce7' : '#f1f5f9',
                      color: settings.emailAutomationEnabled ? '#166534' : '#475569',
                    }}
                  >
                    {settings.emailAutomationEnabled ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p style={{ margin: '0 0 0.65rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  Automatically sends customer &amp; engineer emails on Zoho Lead Won sync (login credentials),
                  booking confirmation/approval, engineer assignment, reschedule, hold, cancellation, inspection done, and report ready.
                </p>
                <div style={{ fontSize: '0.82rem', color: settings.smtpConfigured ? '#15803d' : '#b45309' }}>
                  {settings.smtpConfigured
                    ? `✓ Gmail SMTP configured (${settings.smtpUsername})`
                    : '⚠ SMTP credentials not configured on backend'}
                </div>
              </div>
              <ToggleSwitch
                checked={settings.emailAutomationEnabled}
                disabled={saving}
                onChange={(val) => handleToggle('emailAutomationEnabled', val)}
                label="Toggle Email Messaging Automation"
              />
            </div>

            {/* WhatsApp Automation Card */}
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.5rem' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>💬 WhatsApp Messaging Automation (Wati)</h2>
                  <span
                    style={{
                      padding: '0.2rem 0.65rem',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: settings.whatsappAutomationEnabled ? '#dcfce7' : '#f1f5f9',
                      color: settings.whatsappAutomationEnabled ? '#166534' : '#475569',
                    }}
                  >
                    {settings.whatsappAutomationEnabled ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p style={{ margin: '0 0 0.65rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  Automatically sends approved Wati WhatsApp templates on configured booking &amp; inspection stages.
                  Turn OFF while testing on a cloned database to prevent automated messages to real customer numbers.
                </p>
                <div style={{ fontSize: '0.82rem', color: settings.watiEnvEnabled && settings.watiTokenConfigured ? '#15803d' : '#b45309' }}>
                  {settings.watiEnvEnabled && settings.watiTokenConfigured
                    ? `✓ Wati API enabled & token configured (${settings.watiApiUrl})`
                    : `⚠ Wati env check: WATI_ENABLED=${String(settings.watiEnvEnabled)}, Token=${settings.watiTokenConfigured ? 'Set' : 'Missing'}`}
                </div>
              </div>
              <ToggleSwitch
                checked={settings.whatsappAutomationEnabled}
                disabled={saving}
                onChange={(val) => handleToggle('whatsappAutomationEnabled', val)}
                label="Toggle WhatsApp Messaging Automation"
              />
            </div>

            {/* Zoho CRM Two-Way Push Card */}
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.5rem' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
                  <h2 style={{ margin: 0, fontSize: '1.15rem' }}>🔄 Zoho CRM Two-Way Push</h2>
                  <span
                    style={{
                      padding: '0.2rem 0.65rem',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: settings.zohoPushEnabled ? '#dcfce7' : '#f1f5f9',
                      color: settings.zohoPushEnabled ? '#166534' : '#475569',
                    }}
                  >
                    {settings.zohoPushEnabled ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p style={{ margin: '0 0 0.65rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  Automatically pushes Portal CRUD updates (inspection date/time, assigned engineer, remarks,
                  report status &amp; URL) back to Zoho CRM. Keep OFF while testing on a cloned database.
                </p>
                <div style={{ fontSize: '0.82rem', color: settings.zohoConfigured ? '#15803d' : '#b45309' }}>
                  {settings.zohoConfigured
                    ? '✓ Zoho CRM OAuth credentials configured'
                    : '⚠ Zoho CRM refresh token not configured on backend'}
                </div>
              </div>
              <ToggleSwitch
                checked={settings.zohoPushEnabled}
                disabled={saving}
                onChange={(val) => handleToggle('zohoPushEnabled', val)}
                label="Toggle Zoho CRM Two-Way Push"
              />
            </div>

            {/* Manual Zoho CRM Sync Fallback Card */}
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{ flex: 1 }}>
                <h2 style={{ margin: '0 0 0.4rem', fontSize: '1.15rem' }}>📥 Manual Zoho CRM Pull Sync</h2>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  Zoho CRM already syncs in real time via webhooks. Use this only as an Admin fallback to manually pull recently modified Lead Won records.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={syncingZoho}
                onClick={handleManualZohoSync}
                style={{ whiteSpace: 'nowrap' }}
              >
                {syncingZoho ? 'Syncing...' : '🔄 Sync Zoho Now'}
              </button>
            </div>

            {settings.updatedAt && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                Last updated: {new Date(settings.updatedAt).toLocaleString()} {settings.updatedBy ? `by ${settings.updatedBy}` : ''}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
