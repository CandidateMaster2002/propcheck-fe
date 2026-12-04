import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import TimeSlotSelector, { formatBookingDateButton } from './TimeSlotSelector';

const STANDARD_CITIES = ['Bangalore', 'Hyderabad', 'Delhi NCR', 'Mumbai', 'Pune'];
const REINSPECTION_ELIGIBLE_TYPES = [
  'Inspection+Re-Inspection',
  'Inspection+Re-Inspection+Interior',
];

export default function CreateBookingModal({ lead, onClose, onSuccess }) {
  const { id: currentUserId, role } = useAuth();
  const { showToast } = useToast();

  const isCustomer = role === 'CUSTOMER';
  
  // Form State
  const [bookingType, setBookingType] = useState(lead?.defaultBookingType || 'INSPECTION');
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [slotTime, setSlotTime] = useState('');

  // Status State
  const [calendarData, setCalendarData] = useState([]);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [showAllDates, setShowAllDates] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Derived Values
  const city = lead?.city || '';
  const isNonStandard = city && !STANDARD_CITIES.includes(city);
  const canOfferReinspection = REINSPECTION_ELIGIBLE_TYPES.includes(lead?.inspectionType);

  // Auto-reset booking type if reinspection isn't allowed
  useEffect(() => {
    if (bookingType === 'REINSPECTION' && !canOfferReinspection) {
      setBookingType('INSPECTION');
    }
  }, [canOfferReinspection, bookingType]);

  // Live Availability Calendar Check
  useEffect(() => {
    if (!bookingType) return;
    
    const fetchCal = async () => {
      setLoadingCalendar(true);
      try {
        if (isNonStandard && city) {
          const mock = [];
          for (let i = 0; i < 21; i++) {
            const d = new Date(); d.setDate(d.getDate() + i);
            mock.push({
              date: d.toISOString().split('T')[0],
              morningAvailable: true, eveningAvailable: true, anyAvailable: true
            });
          }
          setCalendarData(mock);
        } else {
          const start = new Date().toISOString().split('T')[0];
          const c = city ? encodeURIComponent(city) : '';
          const res = await client.get(`/bookings/availability-calendar?city=${c}&bookingType=${bookingType}&startDate=${start}&days=21`);
          
          if (Array.isArray(res.data)) {
            setCalendarData(res.data);
          } else {
            setCalendarData([]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch calendar:', err);
        setCalendarData([]);
      } finally {
        setLoadingCalendar(false);
      }
    };
    fetchCal();
  }, [city, bookingType, isNonStandard]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!lead || !date || !slot || !slotTime) return;
    
    setSubmitting(true);
    try {
      await client.post('/bookings', {
        leadId: lead.id,
        bookingType,
        city,
        date,
        slot,
        slotTime,
        createdByUserId: currentUserId,
      });
      showToast('Booking created successfully ✅', 'success');
      onSuccess?.();
      onClose();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data?.message || 'Something went wrong';
      showToast(errorMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const isFormValid = lead && date && slot && slotTime;

  const visibleDates = showAllDates ? calendarData : calendarData.slice(0, 6);
  const selectedDayData = calendarData.find(d => d.date === date);
  const selectedDateInfo = formatBookingDateButton(date);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div className="modal-header">
          <h2 style={{ marginBottom: 0 }}>Book New Inspection</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body" style={{ paddingBottom: '2rem' }}>
          {/* Display Selected Customer Info */}
          <div style={{ backgroundColor: '#f9fafb', padding: '1rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.25rem' }}>Customer</div>
            <div style={{ fontWeight: 600, fontSize: '1.125rem' }}>{lead.customerName}</div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{lead.city} · {lead.inspectionType}</div>
          </div>

          {/* Type */}
          <div className="form-group">
            <label>Booking Type</label>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => { setBookingType('INSPECTION'); setDate(''); setSlot(''); setSlotTime(''); }}
                style={{
                  flex: 1, padding: '0.75rem 1rem', borderRadius: '0.625rem', fontWeight: 600, cursor: 'pointer',
                  border: `1.5px solid ${bookingType === 'INSPECTION' ? 'var(--primary-color)' : 'var(--border-color)'}`,
                  backgroundColor: bookingType === 'INSPECTION' ? '#eef2ff' : 'white',
                  color: bookingType === 'INSPECTION' ? 'var(--primary-color)' : 'var(--text-main)',
                  transition: 'all 0.15s'
                }}
              >
                🔍 Inspection
              </button>
              {canOfferReinspection && (
                <button
                  type="button"
                  onClick={() => { setBookingType('REINSPECTION'); setDate(''); setSlot(''); setSlotTime(''); }}
                  style={{
                    flex: 1, padding: '0.75rem 1rem', borderRadius: '0.625rem', fontWeight: 600, cursor: 'pointer',
                    border: `1.5px solid ${bookingType === 'REINSPECTION' ? 'var(--primary-color)' : 'var(--border-color)'}`,
                    backgroundColor: bookingType === 'REINSPECTION' ? '#eef2ff' : 'white',
                    color: bookingType === 'REINSPECTION' ? 'var(--primary-color)' : 'var(--text-main)',
                    transition: 'all 0.15s'
                  }}
                >
                  🔄 Re-Inspection
                </button>
              )}
            </div>
          </div>

          {/* Date Selection */}
          <div className="form-group" style={{ marginTop: '1.5rem' }}>
            <label>Select Date</label>
            {loadingCalendar ? (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Loading dates...</div>
            ) : calendarData.length === 0 ? (
              <div style={{ fontSize: '0.875rem', color: 'var(--error-color)', marginTop: '0.5rem' }}>
                Unable to load calendar. Please check city and try again.
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                {visibleDates.map(day => {
                  const isSelected = date === day.date;
                  const isDisabled = !day.anyAvailable;
                  const dateLabel = formatBookingDateButton(day.date);
                  return (
                    <button
                      key={day.date}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => { setDate(day.date); setSlot(''); setSlotTime(''); }}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        minWidth: '84px',
                        padding: '0.5rem 0.85rem',
                        borderRadius: '0.625rem',
                        cursor: isDisabled ? 'not-allowed' : 'pointer',
                        border: `1.5px solid ${isSelected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                        backgroundColor: isDisabled ? '#f3f4f6' : isSelected ? '#eef2ff' : 'white',
                        color: isDisabled ? '#9ca3af' : isSelected ? 'var(--primary-color)' : 'var(--text-main)',
                        transition: 'all 0.15s'
                      }}
                    >
                      <span style={{ fontWeight: isSelected ? 600 : 500, fontSize: '0.85rem', lineHeight: 1.25 }}>
                        {dateLabel.primary}
                      </span>
                      <span style={{ fontSize: '0.7rem', opacity: isDisabled ? 0.7 : 0.75, marginTop: '0.1rem', lineHeight: 1.1 }}>
                        {dateLabel.secondary}
                      </span>
                    </button>
                  );
                })}
                {!showAllDates && calendarData.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllDates(true)}
                    style={{
                      padding: '0.5rem 0.9rem', borderRadius: '0.625rem', cursor: 'pointer',
                      border: '1.5px dashed var(--border-color)', backgroundColor: 'transparent',
                      color: 'var(--text-muted)', fontWeight: 500, fontSize: '0.8125rem'
                    }}
                  >
                    + More dates
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Direct One-Click Morning & Evening Time Selector */}
          <TimeSlotSelector
            hasDate={Boolean(date)}
            selectedDayData={selectedDayData}
            selectedSlot={slot}
            selectedTime={slotTime}
            onSelect={(nextSlot, nextTime) => {
              setSlot(nextSlot);
              setSlotTime(nextTime);
            }}
          />

          {/* Selection Summary */}
          {isFormValid && (
            <div style={{
              marginTop: '1.25rem',
              padding: '0.75rem 1rem',
              borderRadius: '0.625rem',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#166534',
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              flexWrap: 'wrap',
            }}>
              <span>
                📅 <strong>{selectedDateInfo.primary} ({selectedDateInfo.secondary})</strong> · {slot === 'MORNING' ? '🌅 Morning' : '🌆 Evening'} at <strong>{slotTime}</strong>
              </span>
              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Ready to confirm</span>
            </div>
          )}

          {/* Availability Checks & Alerts */}
          <div style={{ marginTop: '1.5rem' }}>
            {lead && lead.paymentStatus !== 'Fully Paid' && role !== 'CITY_HEAD' && role !== 'CITY_LEAD' && role !== 'ADMIN' && (
              <div className="alert alert-danger" style={{ marginTop: '1rem', fontSize: '0.875rem', backgroundColor: '#fee2e2', color: '#991b1b', border: '1px solid #f87171', padding: '0.75rem', borderRadius: '0.5rem' }}>
                ⛔ <strong>Scheduling Restricted:</strong> This lead has status <em>"{lead.paymentStatus === 'Unpaid' ? 'Data Not Updated' : (lead.paymentStatus || 'Data Not Updated')}"</em>. Partially paid leads can only be scheduled by a <strong>City Lead</strong>.
              </div>
            )}
            {isCustomer && (lead?.paymentStatus === 'Fully Paid' && isNonStandard) && (
              <div className="alert alert-warning" style={{ marginTop: '1rem', fontSize: '0.8125rem' }}>
                ℹ️ Your booking will be reviewed and approved by our team before confirmation.
              </div>
            )}
          </div>

          <div style={{ marginTop: '2rem' }}>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '1rem', fontSize: '1rem' }}
              disabled={!isFormValid || submitting || (lead?.paymentStatus !== 'Fully Paid' && role !== 'CITY_HEAD' && role !== 'CITY_LEAD' && role !== 'ADMIN')}
              title={lead?.paymentStatus !== 'Fully Paid' && role !== 'CITY_HEAD' && role !== 'CITY_LEAD' && role !== 'ADMIN' ? 'Only City Lead has permission to schedule inspections for partially paid leads.' : undefined}
            >
              {submitting ? 'Creating Booking...' : 'Confirm & Book Inspection'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
