import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';

export default function SendWhatsAppModal({ lead, onClose }) {
  const { showToast } = useToast();
  const [mode, setMode] = useState('template'); // 'template' | 'session'
  const [statusLoading, setStatusLoading] = useState(true);
  const [watiConfigured, setWatiConfigured] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateName, setSelectedTemplateName] = useState('');
  const [paramValues, setParamValues] = useState({});
  const [sessionMessage, setSessionMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const buildDefaultParams = (paramNames) => {
    const datePart = lead?.inspectionDateAndTime ? String(lead.inspectionDateAndTime).split(' ')[0] : '';
    const timePart = lead?.inspectionDateAndTime && String(lead.inspectionDateAndTime).includes(' ')
      ? String(lead.inspectionDateAndTime).split(' ').slice(1).join(' ')
      : '';
    const address = [lead?.projectName, lead?.flatNo ? `Unit ${lead.flatNo}` : '', lead?.city]
      .filter(Boolean)
      .join(', ');
    const amt = lead?.totalRevenue ?? lead?.inspectionCost;
    const defaults = {
      first_name: lead?.customerName || '',
      name: lead?.customerName || '',
      customer_name: lead?.customerName || '',
      phone: lead?.phone || '',
      customer_phone: lead?.phone || '',
      booking_id: lead?.currentBookingId ? String(lead.currentBookingId) : '',
      service_name: lead?.inspectionType || 'Property Inspection',
      property_address: address || 'Your Property',
      total_amount: amt != null ? `INR ${amt}` : 'Paid',
      booking_date: datePart,
      booking_time: timePart,
      new_date: datePart,
      new_time: timePart,
      completion_date: datePart,
      completion_time: timePart,
      technician_name: lead?.inspectionDoneBy || 'PropCheck Engineer',
      technician_phone: '+91 8822 22 8822',
      report_status: lead?.reportStatus || 'Available on Portal',
      lead_stage: lead?.currentBookingStatus || lead?.leadStage || '',
    };
    const next = {};
    (paramNames || []).forEach((p) => {
      next[p] = defaults[p] ?? '';
    });
    return next;
  };

  useEffect(() => {
    let active = true;
    const loadWati = async () => {
      setStatusLoading(true);
      setErrorMsg('');
      try {
        const statusRes = await client.get('/wati/status');
        if (!active) return;
        const configured = Boolean(statusRes.data?.configured);
        setWatiConfigured(configured);

        if (configured) {
          const tplRes = await client.get('/wati/templates');
          if (!active) return;
          if (tplRes.data?.result && Array.isArray(tplRes.data.templates)) {
            setTemplates(tplRes.data.templates);
            if (tplRes.data.templates.length > 0) {
              const first = tplRes.data.templates[0];
              setSelectedTemplateName(first.elementName);
              setParamValues(buildDefaultParams(first.parameters));
            }
          } else {
            setErrorMsg(tplRes.data?.error || 'Could not load approved Wati templates.');
          }
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(err.response?.data?.error || 'Failed to check Wati status.');
      } finally {
        if (active) setStatusLoading(false);
      }
    };
    loadWati();
    return () => { active = false; };
  }, [lead]);

  const selectedTemplate = templates.find((t) => t.elementName === selectedTemplateName) || null;

  const handleTemplateChange = (name) => {
    setSelectedTemplateName(name);
    const tpl = templates.find((t) => t.elementName === name);
    setParamValues(buildDefaultParams(tpl?.parameters || []));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!lead?.phone) {
      showToast('Lead has no phone number.', 'error');
      return;
    }

    setSending(true);
    setErrorMsg('');
    try {
      if (mode === 'template') {
        if (!selectedTemplateName) {
          setErrorMsg('Please select an approved template.');
          setSending(false);
          return;
        }
        const parameters = Object.entries(paramValues).map(([name, value]) => ({
          name,
          value: String(value ?? ''),
        }));
        const res = await client.post('/wati/send-template', {
          leadId: lead.id,
          phone: lead.phone,
          templateName: selectedTemplateName,
          broadcastName: `portal_${selectedTemplateName}_${lead.id}`,
          parameters,
        });
        showToast(`WhatsApp template "${selectedTemplateName}" sent to ${res.data?.whatsappNumber || lead.phone}`, 'success');
        onClose();
      } else {
        if (!sessionMessage.trim()) {
          setErrorMsg('Please enter a message to send.');
          setSending(false);
          return;
        }
        const res = await client.post('/wati/send-session', {
          leadId: lead.id,
          phone: lead.phone,
          messageText: sessionMessage.trim(),
        });
        showToast(`WhatsApp message sent to ${res.data?.whatsappNumber || lead.phone}`, 'success');
        onClose();
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.info || 'Failed to send WhatsApp message.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', margin: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>💬 Send WhatsApp via Wati</h2>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              To: <strong>{lead?.customerName || 'Customer'}</strong> ({lead?.phone || 'No phone'})
            </p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onClose} style={{ padding: '0.35rem 0.75rem' }}>
            ✕
          </button>
        </div>

        {statusLoading ? (
          <div style={{ padding: '1.5rem 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            Connecting to Wati...
          </div>
        ) : !watiConfigured ? (
          <div style={{
            padding: '1rem', borderRadius: '0.5rem', backgroundColor: '#fef3c7',
            border: '1px solid #f59e0b', color: '#92400e', fontSize: '0.9rem'
          }}>
            <strong>Wati API Token not configured yet.</strong>
            <div style={{ marginTop: '0.35rem' }}>
              Set <code>WATI_ENABLED=true</code> and <code>WATI_API_TOKEN</code> on the backend server to enable live WhatsApp messaging.
            </div>
          </div>
        ) : (
          <form onSubmit={handleSend}>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              <button
                type="button"
                className={mode === 'template' ? 'btn btn-primary' : 'btn btn-secondary'}
                onClick={() => setMode('template')}
                style={{ flex: 1 }}
              >
                Approved Template
              </button>
              <button
                type="button"
                className={mode === 'session' ? 'btn btn-primary' : 'btn btn-secondary'}
                onClick={() => setMode('session')}
                style={{ flex: 1 }}
              >
                Session Message (24h)
              </button>
            </div>

            {errorMsg && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                {errorMsg}
              </div>
            )}

            {mode === 'template' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    Approved Wati Template ({templates.length})
                  </label>
                  <select
                    value={selectedTemplateName}
                    onChange={(e) => handleTemplateChange(e.target.value)}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: '0.45rem', border: '1px solid var(--border-color)' }}
                  >
                    {templates.map((tpl) => (
                      <option key={tpl.elementName} value={tpl.elementName}>
                        {tpl.elementName} {tpl.category ? `(${tpl.category})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedTemplate?.body && (
                  <div style={{
                    backgroundColor: '#f8fafc', border: '1px solid #e2e8f0',
                    borderRadius: '0.5rem', padding: '0.75rem', fontSize: '0.85rem', whiteSpace: 'pre-wrap'
                  }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '0.25rem' }}>
                      Template Preview
                    </div>
                    {selectedTemplate.body}
                  </div>
                )}

                {selectedTemplate?.parameters?.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Template Parameters</div>
                    {selectedTemplate.parameters.map((param) => (
                      <div key={param}>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                          {`{{${param}}}`}
                        </label>
                        <input
                          type="text"
                          value={paramValues[param] ?? ''}
                          onChange={(e) => setParamValues((prev) => ({ ...prev, [param]: e.target.value }))}
                          placeholder={`Enter ${param}`}
                          style={{ width: '100%', padding: '0.5rem 0.65rem', borderRadius: '0.4rem', border: '1px solid var(--border-color)' }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Message Text (works within 24h customer reply window)
                </label>
                <textarea
                  value={sessionMessage}
                  onChange={(e) => setSessionMessage(e.target.value)}
                  rows={4}
                  placeholder="Type your WhatsApp reply..."
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '0.45rem', border: '1px solid var(--border-color)', fontFamily: 'inherit' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={sending}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={sending}
                style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
              >
                {sending ? 'Sending...' : 'Send WhatsApp'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
