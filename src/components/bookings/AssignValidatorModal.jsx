import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AssignValidatorModal({ booking, onClose, onSuccess }) {
  const { id: currentUserId } = useAuth();
  const { showToast } = useToast();

  const [validators, setValidators] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const bookingId = booking?.currentBookingId || booking?.id;
  const excludeEmpNo = booking?.engineerEmployeeNumber || '';

  useEffect(() => {
    const loadValidators = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (booking?.city) params.set('city', booking.city);
        if (excludeEmpNo) params.set('excludeEmployeeNumber', excludeEmpNo);
        const res = await client.get(`/bookings/validators?${params.toString()}`);
        setValidators(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load eligible validators (City Leads & Engineers).');
      } finally {
        setLoading(false);
      }
    };
    loadValidators();
  }, [booking?.city, excludeEmpNo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedKey) return;
    const chosen = validators.find((v) =>
      v.validatorType === 'CITY_HEAD'
        ? `CH-${v.userId}` === selectedKey
        : `ENG-${v.employeeNumber}` === selectedKey
    );
    if (!chosen) return;

    setSubmitting(true);
    setError('');
    try {
      await client.post(`/bookings/${bookingId}/assign-validator`, {
        requestedByUserId: currentUserId,
        validatorUserId: chosen.validatorType === 'CITY_HEAD' ? chosen.userId : null,
        validatorEmployeeNumber: chosen.validatorType === 'ENGINEER' ? chosen.employeeNumber : null,
      });
      showToast(`Validator ${chosen.name} allotted and synced to Mobile App.`, 'success');
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to allot validator.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem',
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>Allot Validator</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer' }}>×</button>
        </div>

        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Only a <strong>City Lead</strong> or another active <strong>Engineer</strong> can be allotted as Validator.
          {excludeEmpNo ? ` Inspection engineer (#${excludeEmpNo}) is excluded.` : ''}
        </p>

        {error && (
          <div style={{
            padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem',
            backgroundColor: '#fef2f2', color: '#991b1b', fontSize: '0.875rem',
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Validator (City Lead / Engineer)</label>
            {loading ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Loading eligible validators…</p>
            ) : (
              <select
                className="select-input"
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                required
              >
                <option value="">-- Choose City Lead or Engineer --</option>
                {validators.map((v) => {
                  const key = v.validatorType === 'CITY_HEAD' ? `CH-${v.userId}` : `ENG-${v.employeeNumber}`;
                  return (
                    <option key={key} value={key}>{v.label}</option>
                  );
                })}
              </select>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting || !selectedKey}>
              {submitting ? 'Allotting…' : 'Allot Validator'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
