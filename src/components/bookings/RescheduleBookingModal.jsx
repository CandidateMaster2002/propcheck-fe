import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { BookingTypeBadge } from './BookingStatusBadge';
import TimeSlotSelector, { formatBookingDateButton } from './TimeSlotSelector';

const STANDARD_CITIES = ['Bangalore', 'Hyderabad', 'Delhi NCR', 'Mumbai', 'Pune'];

export default function RescheduleBookingModal({ booking, onClose, onSuccess }) {
  const { id: currentUserId, role } = useAuth();
  const { showToast } = useToast();
  const initialEmpNo = booking?.engineerEmployeeNumber || booking?.currentAssignedEngineer || '';
  const initialEmpName = booking?.engineerName || booking?.inspectionDoneBy || '';
  const bookingStatus = booking?.status || booking?.currentBookingStatus;
  const hasEngineerAlready = Boolean(
    initialEmpNo || bookingStatus === 'CONFIRMED' || bookingStatus === 'CONFLICT'
  );
  const canAssignEngineer = role !== 'SALES' && hasEngineerAlready;

  const [date, setDate] = useState(booking?.date || '');
  const [slot, setSlot] = useState(booking?.slot || '');
  const [slotTime, setSlotTime] = useState(booking?.slotTime || '');

  const [calendarData, setCalendarData] = useState([]);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [showAllDates, setShowAllDates] = useState(false);

  const [engineers, setEngineers] = useState([]);
  const [loadingEngineers, setLoadingEngineers] = useState(false);
  const [selectedEmpNo, setSelectedEmpNo] = useState(initialEmpNo);
  const [autoUnselectedMsg, setAutoUnselectedMsg] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const isNonStandard = booking?.city && !STANDARD_CITIES.includes(booking.city);

  useEffect(() => {
    setDate(booking?.date || '');
    setSlot(booking?.slot || '');
    setSlotTime(booking?.slotTime || '');
    setSelectedEmpNo(booking?.engineerEmployeeNumber || booking?.currentAssignedEngineer || '');
    setAutoUnselectedMsg('');
  }, [booking?.id]);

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
              morningAvailable: true, eveningAvailable: true, anyAvailable: true,
            });
          }
          setCalendarData(mock);
        } else {
          const start = new Date().toISOString().split('T')[0];
          const c = booking.city ? encodeURIComponent(booking.city) : '';
          const res = await client.get(`/bookings/availability-calendar?city=${c}&bookingType=${booking.bookingType}&startDate=${start}&days=21`);
          setCalendarData(Array.isArray(res.data) ? res.data : []);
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

  // Fetch available engineers whenever selected date/slot changes
  useEffect(() => {
    if (!canAssignEngineer || !booking?.city || !date || !slot) {
      setEngineers([]);
      return;
    }

    let active = true;
    const fetchEngineers = async () => {
      setLoadingEngineers(true);
      try {
        const res = await client.get(
          `/bookings/available-engineers?city=${encodeURIComponent(booking.city)}&date=${encodeURIComponent(date)}&slot=${encodeURIComponent(slot)}`
        );
        if (!active) return;
        const list = Array.isArray(res.data) ? [...res.data] : [];

        // If viewing the original date & slot, include the currently assigned engineer if not already listed
        const isSameDateSlot = date === booking?.date && slot === booking?.slot;
        if (
          isSameDateSlot &&
          initialEmpNo &&
          !list.some((e) => e.employeeNumber === initialEmpNo)
        ) {
          list.unshift({
            employeeNumber: initialEmpNo,
            name: initialEmpName || `Engineer #${initialEmpNo}`,
            jobTitle: 'Current Assigned',
            mappedCity: booking.city,
          });
        }

        setEngineers(list);

        // Auto-unselect if previously selected engineer is unavailable on this date/slot
        setSelectedEmpNo((prev) => {
          if (prev && !list.some((e) => e.employeeNumber === prev)) {
            const prevName = prev === initialEmpNo && initialEmpName ? initialEmpName : `Engineer #${prev}`;
            setAutoUnselectedMsg(`Since ${prevName} is not available on ${date} (${slot}), they were unselected. Select another engineer or save without one.`);
            return '';
          }
          setAutoUnselectedMsg('');
          return prev;
        });
      } catch (err) {
        if (!active) return;
        console.error('Failed to fetch available engineers:', err);
        setEngineers([]);
    } finally {
      if (active) setLoadingEngineers(false);
    }
    };

    fetchEngineers();
    return () => { active = false; };
  }, [canAssignEngineer, booking?.city, booking?.date, booking?.slot, initialEmpNo, initialEmpName, date, slot]);

  const dateOrSlotChanged =
    date !== (booking?.date || '') ||
    slot !== (booking?.slot || '') ||
    slotTime !== (booking?.slotTime || '');
  const engineerChanged = canAssignEngineer && selectedEmpNo !== initialEmpNo;
  const nothingChanged = !dateOrSlotChanged && !engineerChanged;

  const handleSubmit = async () => {
    if (!date || !slot || !slotTime) return;
    if (nothingChanged) {
      showToast('No changes made.', 'info');
      onClose();
      return;
    }
    setSubmitting(true);
    try {
      if (dateOrSlotChanged) {
        await client.put(`/bookings/${booking.id}/reschedule`, {
          date,
          slot,
          slotTime,
          requestedByUserId: currentUserId,
        });
      }

      if (canAssignEngineer && selectedEmpNo && (dateOrSlotChanged || engineerChanged)) {
        await client.put(`/bookings/${booking.id}/assign-engineer`, {
          engineerEmployeeNumber: selectedEmpNo,
          cityHeadUserId: currentUserId,
        });
      }

      showToast(
        dateOrSlotChanged && selectedEmpNo && engineerChanged
          ? 'Date & engineer updated ✅'
          : dateOrSlotChanged && selectedEmpNo
          ? 'Date updated (engineer kept) ✅'
          : dateOrSlotChanged
          ? 'Booking date updated ✅'
          : 'Engineer updated ✅',
        'success'
      );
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
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '680px' }}>
        <div className="modal-header">
          <h2 style={{ marginBottom: 0 }}>
            {canAssignEngineer ? 'Change Date / Engineer' : 'Reschedule Booking'}
          </h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          {/* Current Booking Info */}
          <div className="booking-summary-mini" style={{ marginBottom: '1rem', backgroundColor: '#f9fafb', border: '1px solid var(--border-color)' }}>
            <div><span className="field-label">Customer</span><strong>{booking.customerName || '—'}</strong></div>
            <div><span className="field-label">City</span>{booking.city}</div>
            <div><span className="field-label">Type</span><BookingTypeBadge type={booking.bookingType} /></div>
            <div>
              <span className="field-label">Current Appointment</span>
              {booking.date || '—'} · {booking.slotTime || '—'}
            </div>
          </div>

          {/* Date Selection */}
          <div className="form-group">
            <label>Select Date</label>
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
                        transition: 'all 0.15s',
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
                      color: 'var(--text-muted)', fontWeight: 500, fontSize: '0.8125rem',
                    }}
                  >
                    + More dates
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Time Slot Selector */}
          <TimeSlotSelector
            hasDate={Boolean(date)}
            selectedDayData={selectedDayData}
            selectedSlot={slot}
            selectedTime={slotTime}
            label="Select Time Slot"
            onSelect={(nextSlot, nextTime) => {
              setSlot(nextSlot);
              setSlotTime(nextTime);
            }}
          />

          {/* Optional Engineer Selection based on chosen Date & Slot */}
          {canAssignEngineer && date && slot && (
            <div style={{ marginTop: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <label style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem' }}>
                  Engineer for Selected Date (Optional)
                </label>
                {selectedEmpNo && (
                  <button
                    type="button"
                    onClick={() => setSelectedEmpNo('')}
                    style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '0.78rem', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Clear selection
                  </button>
                )}
              </div>

              {!selectedEmpNo && (
                <div className="alert alert-warning" style={{ marginBottom: '0.65rem', fontSize: '0.8125rem', padding: '0.6rem 0.85rem' }}>
                  ⚠️ <strong>No engineer selected.</strong>{' '}
                  {autoUnselectedMsg || 'Selecting an engineer is optional — if saved without one, the booking will remain Pending Assignment.'}
                </div>
              )}

              {loadingEngineers ? (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>
                  Checking engineer availability…
                </div>
              ) : engineers.length === 0 ? (
                <div style={{ fontSize: '0.85rem', color: '#92400e', backgroundColor: '#fef3c7', padding: '0.6rem 0.85rem', borderRadius: '0.5rem' }}>
                  No engineers available on this date and slot.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', maxHeight: '220px', overflowY: 'auto' }}>
                  {engineers.map(eng => {
                    const isSelected = selectedEmpNo === eng.employeeNumber;
                    return (
                      <div
                        key={eng.employeeNumber}
                        onClick={() => {
                          setSelectedEmpNo(eng.employeeNumber);
                          setAutoUnselectedMsg('');
                        }}
                        style={{
                          padding: '0.5rem 0.85rem',
                          border: `2px solid ${isSelected ? 'var(--primary-color)' : 'var(--border-color)'}`,
                          borderRadius: '0.5rem',
                          cursor: 'pointer',
                          backgroundColor: isSelected ? '#eef2ff' : 'white',
                          transition: 'all 0.15s',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {eng.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {eng.jobTitle} · {eng.mappedCity || eng.kekaCity}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Selection Summary */}
          {isFormValid && (
            <div style={{
              marginTop: '1rem',
              padding: '0.7rem 1rem',
              borderRadius: '0.625rem',
              backgroundColor: '#f0fdf4',
              border: '1px solid #bbf7d0',
              color: '#166534',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              flexWrap: 'wrap',
            }}>
              <span>
                📅 <strong>{selectedDateInfo.primary} ({selectedDateInfo.secondary})</strong> · {slot === 'MORNING' ? '🌅 Morning' : '🌆 Evening'} at <strong>{slotTime}</strong>
              </span>
              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                {selectedEmpNo ? 'Engineer selected' : 'No engineer selected'}
              </span>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !isFormValid}>
            {submitting ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
