import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { BookingTypeBadge } from './BookingStatusBadge';
import TimeSlotSelector, { formatBookingDateButton } from './TimeSlotSelector';

const STANDARD_CITIES = ['Bangalore', 'Hyderabad', 'Delhi NCR', 'Mumbai', 'Pune'];

export default function RescheduleBookingModal({ booking, onClose, onSuccess }) {
  const { id: currentUserId } = useAuth();
  const { showToast } = useToast();

  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [slotTime, setSlotTime] = useState('');
  
  const [calendarData, setCalendarData] = useState([]);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [showAllDates, setShowAllDates] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isNonStandard = booking?.city && !STANDARD_CITIES.includes(booking.city);

  useEffect(() => {
    if (!booking?.bookingType) return;
    
    const fetchCal = async () => {
      setLoadingCalendar(true);
      try {
        if (isNonStandard && booking.city) {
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
          const c = booking.city ? encodeURIComponent(booking.city) : '';
          const res = await client.get(`/bookings/availability-calendar?city=${c}&bookingType=${booking.bookingType}&startDate=${start}&days=21`);
          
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
  }, [booking?.city, booking?.bookingType, isNonStandard]);

  const handleSubmit = async () => {
    if (!date || !slot || !slotTime) return;
    setSubmitting(true);
    try {
      await client.put(`/bookings/${booking.id}/reschedule`, {
        date,
        slot,
        slotTime,
        requestedByUserId: currentUserId,
      });
      showToast('Booking rescheduled ✅', 'success');
      onSuccess();
      onClose();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data?.message || 'Something went wrong';
      showToast(errorMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!booking) return null;

  const isFormValid = date && slot && slotTime;

  const visibleDates = showAllDates ? calendarData : calendarData.slice(0, 6);
  const selectedDayData = calendarData.find(d => d.date === date);
  const selectedDateInfo = formatBookingDateButton(date);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '650px' }}>
        <div className="modal-header">
          <h2 style={{ marginBottom: 0 }}>Reschedule Booking</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          {/* Current Booking Info */}
          <div className="booking-summary-mini" style={{ marginBottom: '1.5rem', backgroundColor: '#f9fafb', border: '1px solid var(--border-color)' }}>
            <div><span className="field-label">Customer</span><strong>{booking.customerName || '—'}</strong></div>
            <div><span className="field-label">City</span>{booking.city}</div>
            <div><span className="field-label">Type</span><BookingTypeBadge type={booking.bookingType} /></div>
            <div>
              <span className="field-label">Current Appointment</span>
              {booking.date} · {booking.slotTime}
            </div>
          </div>

          <div className="alert alert-warning" style={{ marginBottom: '1.5rem', fontSize: '0.8125rem' }}>
            ⚠️ Rescheduling will remove the assigned engineer (if any). The City Lead will need to assign a new engineer after rescheduling.
          </div>

          {/* New Date */}
          <div className="form-group">
            <label>New Date</label>
            {loadingCalendar ? (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Loading dates...</div>
            ) : calendarData.length === 0 ? (
              <div style={{ fontSize: '0.875rem', color: 'var(--error-color)', marginTop: '0.5rem' }}>
                Unable to load calendar. Please close and try again.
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
            label="Select New Time Slot"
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
              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Ready to reschedule</span>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !isFormValid}>
            {submitting ? 'Rescheduling…' : 'Confirm Reschedule'}
          </button>
        </div>
      </div>
    </div>
  );
}
