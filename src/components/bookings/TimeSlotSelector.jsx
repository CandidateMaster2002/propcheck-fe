import React from 'react';

export const SLOT_GROUPS = [
  {
    key: 'MORNING',
    title: 'Morning',
    icon: '🌅',
    windowLabel: '09:30 – 10:30',
    accentBg: '#fffbeb',
    accentBorder: '#fde68a',
    accentText: '#92400e',
    availKey: 'morningAvailable',
    times: [
      { value: '09:30', sublabel: '9:30 AM' },
      { value: '10:00', sublabel: '10:00 AM' },
      { value: '10:30', sublabel: '10:30 AM' },
    ],
  },
  {
    key: 'EVENING',
    title: 'Evening',
    icon: '🌆',
    windowLabel: '13:30 – 14:30',
    accentBg: '#eef2ff',
    accentBorder: '#c7d2fe',
    accentText: '#3730a3',
    availKey: 'eveningAvailable',
    times: [
      { value: '13:30', sublabel: '1:30 PM' },
      { value: '14:00', sublabel: '2:00 PM' },
      { value: '14:30', sublabel: '2:30 PM' },
    ],
  },
];

/**
 * Formats a YYYY-MM-DD date string into a readable chip label without UTC shift.
 */
export function formatBookingDateButton(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  const formatted = target.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
  const weekday = target.toLocaleDateString('en-GB', { weekday: 'short' });

  if (target.getTime() === today.getTime()) return { primary: 'Today', secondary: formatted };
  if (target.getTime() === tomorrow.getTime()) return { primary: 'Tomorrow', secondary: formatted };
  return { primary: formatted, secondary: weekday };
}

/**
 * Direct one-step Time Slot Selector displaying Morning and Evening times
 * separately so users can pick slot + time in a single click.
 */
export default function TimeSlotSelector({
  hasDate,
  selectedDayData,
  selectedSlot,
  selectedTime,
  onSelect,
  label = 'Select Time Slot',
}) {
  return (
    <div className="form-group" style={{ marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.625rem' }}>
        <label style={{ marginBottom: 0 }}>{label}</label>
        {!hasDate && (
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Select a date above first
          </span>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '0.875rem',
          opacity: hasDate ? 1 : 0.55,
          pointerEvents: hasDate ? 'auto' : 'none',
          transition: 'opacity 0.15s ease',
        }}
      >
        {SLOT_GROUPS.map((group) => {
          const isGroupAvailable = hasDate ? Boolean(selectedDayData?.[group.availKey]) : true;
          const isGroupSelected = selectedSlot === group.key && Boolean(selectedTime);

          return (
            <div
              key={group.key}
              style={{
                borderRadius: '0.75rem',
                border: `1.5px solid ${
                  isGroupSelected
                    ? 'var(--primary-color)'
                    : isGroupAvailable
                      ? 'var(--border-color)'
                      : '#e5e7eb'
                }`,
                backgroundColor: !isGroupAvailable ? '#f9fafb' : isGroupSelected ? '#f8faff' : '#ffffff',
                padding: '0.875rem',
                transition: 'all 0.15s ease',
              }}
            >
              {/* Group Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '0.75rem',
                  paddingBottom: '0.5rem',
                  borderBottom: '1px solid #f1f5f9',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '1.65rem',
                      height: '1.65rem',
                      borderRadius: '0.45rem',
                      backgroundColor: group.accentBg,
                      border: `1px solid ${group.accentBorder}`,
                      fontSize: '0.9rem',
                    }}
                  >
                    {group.icon}
                  </span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-main)', lineHeight: 1.2 }}>
                      {group.title}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.2, marginTop: '0.1rem' }}>
                      {group.windowLabel}
                    </div>
                  </div>
                </div>

                {hasDate && (
                  <span
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 600,
                      padding: '0.15rem 0.5rem',
                      borderRadius: '9999px',
                      backgroundColor: isGroupAvailable ? '#ecfdf5' : '#fef2f2',
                      color: isGroupAvailable ? '#047857' : '#b91c1c',
                      border: `1px solid ${isGroupAvailable ? '#a7f3d0' : '#fecaca'}`,
                    }}
                  >
                    {isGroupAvailable ? 'Available' : 'Full'}
                  </span>
                )}
              </div>

              {/* Direct Time Chips */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                {group.times.map((t) => {
                  const isSelected = selectedSlot === group.key && selectedTime === t.value;
                  const disabled = !hasDate || !isGroupAvailable;

                  return (
                    <button
                      key={t.value}
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelect(group.key, t.value)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '0.55rem 0.35rem',
                        borderRadius: '0.5rem',
                        border: `1.5px solid ${
                          isSelected
                            ? 'var(--primary-color)'
                            : disabled
                              ? '#e5e7eb'
                              : '#d1d5db'
                        }`,
                        backgroundColor: disabled
                          ? '#f3f4f6'
                          : isSelected
                            ? 'var(--primary-color)'
                            : '#ffffff',
                        color: disabled
                          ? '#9ca3af'
                          : isSelected
                            ? '#ffffff'
                            : 'var(--text-main)',
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        boxShadow: isSelected ? '0 2px 6px rgba(79, 70, 229, 0.25)' : 'none',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: '0.875rem', lineHeight: 1.2 }}>
                        {t.value}
                      </span>
                      <span
                        style={{
                          fontSize: '0.6875rem',
                          fontWeight: 400,
                          opacity: isSelected ? 0.9 : 0.75,
                          marginTop: '0.15rem',
                          lineHeight: 1.1,
                        }}
                      >
                        {t.sublabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
