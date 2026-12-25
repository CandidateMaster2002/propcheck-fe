import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import client from '../api/client';
import { BookingStatusBadge, BookingTypeBadge, SlotBadge } from '../components/bookings/BookingStatusBadge';
import SidebarLayout from '../components/layout/SidebarLayout';

const CITIES = ['All', 'Bangalore', 'Hyderabad', 'Delhi NCR', 'Mumbai', 'Pune', 'Chennai', 'Others'];

const getDatesBetween = (start, end) => {
  const dates = [];
  let current = new Date(start);
  const endD = new Date(end);
  while (current <= endD) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
};

// --- Quick Modal for Booking Details ---
const BookingDetailModal = ({ bookingId, slotInfo, onClose }) => {
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    client.get(`/bookings/${bookingId}`)
      .then(res => setBooking(res.data))
      .catch(() => {}) // Handle silently, could be mock data issue
      .finally(() => setLoading(false));
  }, [bookingId]);

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
        <div className="modal-header">
          <h2 style={{ marginBottom: 0 }}>Booking #{bookingId}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Loading...</div>
          ) : !booking ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Could not load booking details.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <BookingStatusBadge status={booking.status} />
                <BookingTypeBadge type={booking.bookingType} />
              </div>
              <div className="booking-summary-mini" style={{ gridTemplateColumns: '1fr', gap: '1rem', backgroundColor: '#f9fafb', border: '1px solid var(--border-color)' }}>
                <div><span className="field-label">Customer</span><div style={{ fontWeight: 600, fontSize: '1rem' }}>{booking.customerName || `Lead #${booking.leadId}`}</div></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div><span className="field-label">Date</span>{booking.date}</div>
                  <div><span className="field-label">Slot</span><SlotBadge slot={booking.slot} /> ({booking.slotTime})</div>
                  <div><span className="field-label">City</span>{booking.city}</div>
                  <div><span className="field-label">Engineer</span>{booking.engineerName || booking.engineerEmployeeNumber || 'Not Assigned'}</div>
                </div>
              </div>
              {booking.conflictReason && (
                <div className="alert alert-error">
                  <strong>Conflict Reason:</strong> {booking.conflictReason}
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', paddingTop: '0.25rem' }}>
                {(slotInfo?.zohoLeadId) && (
                  <a
                    href={`https://crm.zoho.in/crm/org60015112021/tab/Leads/${slotInfo.zohoLeadId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary"
                    style={{ textDecoration: 'none', fontSize: '0.85rem', padding: '0.45rem 0.9rem' }}
                  >
                    🔗 Open in Zoho CRM ↗
                  </a>
                )}
                {(slotInfo?.leadId || booking.leadId) && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      onClose();
                      navigate(`/leads/${slotInfo?.leadId || booking.leadId}`);
                    }}
                    style={{ fontSize: '0.85rem', padding: '0.45rem 0.9rem' }}
                  >
                    📋 View Lead Details
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function MasterSchedulePage() {
  const { role, city: userCity } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const getDefaultDates = () => {
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 6);
    return {
      start: today.toISOString().split('T')[0],
      end: nextWeek.toISOString().split('T')[0],
    };
  };

  const [startDate, setStartDate] = useState(getDefaultDates().start);
  const [endDate, setEndDate] = useState(getDefaultDates().end);
  const [cityFilter, setCityFilter] = useState(role === 'CITY_HEAD' ? (userCity || 'All') : 'All');
  const [engineerFilter, setEngineerFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncingKeka, setSyncingKeka] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const fetchSchedule = useCallback(async () => {
    if (!startDate || !endDate) return;
    setLoading(true);
    try {
      const cityQuery = cityFilter !== 'All' ? `&city=${encodeURIComponent(cityFilter)}` : '';
      const res = await client.get(`/schedule/matrix?startDate=${startDate}&endDate=${endDate}${cityQuery}`);
      setSchedules(res.data || []);
      
      // If the current engineer filter is not in the new list, clear it
      if (engineerFilter && !(res.data || []).some(e => e.employeeNumber === engineerFilter)) {
        setEngineerFilter('');
      }
    } catch (err) {
      showToast('Failed to load master schedule.', 'error');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, cityFilter, showToast, engineerFilter]);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  const handleSyncKeka = async () => {
    setSyncingKeka(true);
    try {
      const res = await client.post('/keka/sync');
      const d = res.data || {};
      showToast(
        `Keka synced: ${d.engineersSynced ?? 0} engineers, ${d.leavesSynced ?? 0} leaves, ${d.conflictsDetected ?? 0} conflicts.`,
        'success'
      );
      await fetchSchedule();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to sync from Keka.', 'error');
    } finally {
      setSyncingKeka(false);
    }
  };

  // Derived data
  const dateColumns = useMemo(() => getDatesBetween(startDate, endDate), [startDate, endDate]);
  
  const uniqueEngineers = useMemo(() => {
    return schedules.map(s => ({ empNo: s.employeeNumber, name: s.name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [schedules]);

  const scheduleSummary = useMemo(() => {
    let bookedEngineers = 0;
    let leaveEngineers = 0;
    let conflictEngineers = 0;

    for (const eng of schedules) {
      let hasBooked = false;
      let hasLeave = false;
      let hasConflict = false;
      const days = Object.values(eng.schedule || {});
      for (const day of days) {
        for (const slot of [day?.MORNING, day?.EVENING]) {
          if (!slot) continue;
          if (slot.status === 'CONFIRMED') hasBooked = true;
          else if (slot.status === 'LEAVE') hasLeave = true;
          else if (slot.status === 'CONFLICT') hasConflict = true;
        }
      }
      if (hasBooked) bookedEngineers++;
      if (hasLeave) leaveEngineers++;
      if (hasConflict) conflictEngineers++;
    }

    return { bookedEngineers, leaveEngineers, conflictEngineers };
  }, [schedules]);

  const displayedSchedules = useMemo(() => {
    let filtered = schedules;
    if (engineerFilter) {
      filtered = filtered.filter(s => s.employeeNumber === engineerFilter);
    }
    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(eng => {
        const days = Object.values(eng.schedule || {});
        return days.some(day =>
          [day?.MORNING, day?.EVENING].some(slot => {
            if (!slot) return false;
            if (statusFilter === 'BOOKED') return slot.status === 'CONFIRMED';
            if (statusFilter === 'LEAVE') return slot.status === 'LEAVE';
            if (statusFilter === 'CONFLICT') return slot.status === 'CONFLICT';
            return true;
          })
        );
      });
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(s =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.employeeNumber || '').toLowerCase().includes(q) ||
        (s.jobTitle || '').toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [schedules, engineerFilter, statusFilter, searchQuery]);

  const renderCell = (slotInfo) => {
    if (!slotInfo) {
      return <td style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', minWidth: '34px', padding: '0.25rem' }}></td>;
    }

    const { status, label, bookingId } = slotInfo;
    let bg = '#ffffff';
    let color = '#94a3b8';
    let border = '1px solid #e2e8f0';
    let cursor = 'default';
    let initial = 'F';
    let title = 'Free';

    if (status === 'LEAVE') {
      bg = '#fef08a';
      color = '#854d0e';
      border = '1px solid #fde047';
      initial = 'L';
      title = `Leave (Keka): ${label || 'On Leave'}`;
    } else if (status === 'CONFIRMED') {
      bg = '#d1fae5';
      color = '#065f46';
      border = '1px solid #a7f3d0';
      cursor = 'pointer';
      initial = 'B';
      title = `Booked: ${label || `Booking #${bookingId}`}`;
    } else if (status === 'CONFLICT') {
      bg = '#fee2e2';
      color = '#991b1b';
      border = '1px solid #f87171';
      cursor = 'pointer';
      initial = '⚠ C';
      title = `Conflict: ${label || 'Overlaps Leave'}`;
    }

    return (
      <td
        title={title}
        onClick={() => bookingId ? setSelectedBooking({ bookingId, leadId: slotInfo.leadId, zohoLeadId: slotInfo.zohoLeadId }) : null}
        style={{
          backgroundColor: bg,
          color,
          cursor,
          padding: '0.35rem 0.15rem',
          textAlign: 'center',
          fontSize: '0.75rem',
          fontWeight: status === 'AVAILABLE' ? 500 : 700,
          border,
          minWidth: '34px',
          transition: 'filter 0.15s',
          userSelect: 'none',
        }}
        onMouseOver={e => bookingId && (e.currentTarget.style.filter = 'brightness(0.94)')}
        onMouseOut={e => bookingId && (e.currentTarget.style.filter = 'none')}
      >
        {initial}
      </td>
    );
  };

  return (
    <SidebarLayout activeKey="schedule">
      <div className="app-container">
        <div className="dashboard-container" style={{ maxWidth: '98%', padding: '1.5rem' }}>
          {/* Header */}
          <header className="dashboard-header" style={{ marginBottom: '1.5rem' }}>
            <div>
              <h1 style={{ marginBottom: 0 }}>Engineer Master Schedule</h1>
              <p style={{ color: 'var(--text-muted)' }}>Matrix view of engineer availability and bookings</p>
            </div>
          </header>

        {/* Filters Panel */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          marginBottom: '1rem',
          background: '#f8fafc',
          padding: '0.9rem 1rem',
          borderRadius: '0.65rem',
          border: '1px solid #e2e8f0',
        }}>
          <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 260px' }}>
              <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '0.85rem', pointerEvents: 'none' }}>
                🔍
              </span>
              <input
                type="text"
                placeholder="Search engineer by name, designation, city, or ID..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.55rem 0.85rem 0.55rem 2.15rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  fontSize: '0.875rem',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <button className="btn btn-secondary" onClick={handleSyncKeka} disabled={syncingKeka || loading} style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}>
              {syncingKeka ? 'Syncing Keka...' : '🔄 Sync Keka'}
            </button>
            <button className="btn btn-primary" onClick={fetchSchedule} disabled={loading} style={{ padding: '0.55rem 1.1rem', fontSize: '0.85rem' }}>
              {loading ? 'Refreshing...' : '↻ Refresh'}
            </button>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '0.75rem',
            alignItems: 'end',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: '#fff', width: '100%', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: '#fff', width: '100%', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>City</label>
              <select
                value={cityFilter}
                onChange={e => setCityFilter(e.target.value)}
                disabled={role === 'CITY_HEAD'}
                style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: '#fff', width: '100%', boxSizing: 'border-box' }}
              >
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>Engineer</label>
              <select
                value={engineerFilter}
                onChange={e => setEngineerFilter(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', background: '#fff', width: '100%', boxSizing: 'border-box' }}
              >
                <option value="">All Engineers ({schedules.length})</option>
                {uniqueEngineers.map(e => <option key={e.empNo} value={e.empNo}>{e.name}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Smart Status Filter Pills & Legend */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '0.65rem',
          fontSize: '0.78rem',
          color: '#475569',
        }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { key: 'ALL', label: `All (${schedules.length})`, activeBg: '#4f46e5', activeColor: '#fff', bg: '#f1f5f9', color: '#334155' },
              { key: 'BOOKED', label: `🟢 Booked (${scheduleSummary.bookedEngineers})`, activeBg: '#059669', activeColor: '#fff', bg: '#ecfdf5', color: '#065f46' },
              { key: 'LEAVE', label: `🟡 On Leave (${scheduleSummary.leaveEngineers})`, activeBg: '#d97706', activeColor: '#fff', bg: '#fefce8', color: '#854d0e' },
              { key: 'CONFLICT', label: `🔴 Conflicts (${scheduleSummary.conflictEngineers})`, activeBg: '#dc2626', activeColor: '#fff', bg: '#fef2f2', color: '#991b1b' },
            ].map(pill => {
              const active = statusFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setStatusFilter(pill.key)}
                  style={{
                    padding: '0.3rem 0.7rem',
                    borderRadius: '999px',
                    border: 'none',
                    background: active ? pill.activeBg : pill.bg,
                    color: active ? pill.activeColor : pill.color,
                    fontWeight: 600,
                    fontSize: '0.76rem',
                    cursor: 'pointer',
                  }}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center', fontWeight: 500 }}>
            <span><strong>F</strong> Free</span>
            <span><strong>B</strong> Booked</span>
            <span><strong>L</strong> Leave</span>
            <span><strong>⚠ C</strong> Conflict</span>
            <span>· M/E = Morning/Evening</span>
          </div>
        </div>

        {/* Matrix Grid */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto', maxHeight: '72vh' }}>
            {displayedSchedules.length === 0 && !loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No schedule data found for the selected filters.
              </div>
            ) : (
              <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
                  {/* Date Header Row */}
                  <tr>
                    <th rowSpan={2} style={{ minWidth: '165px', padding: '0.5rem 0.65rem', textAlign: 'left', backgroundColor: '#f8fafc', borderRight: '1px solid #e2e8f0', borderBottom: '2px solid #cbd5e1', zIndex: 11, left: 0, position: 'sticky', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>
                      ENGINEER
                    </th>
                    <th rowSpan={2} style={{ minWidth: '95px', padding: '0.5rem 0.55rem', textAlign: 'left', backgroundColor: '#f8fafc', borderRight: '1px solid #e2e8f0', borderBottom: '2px solid #cbd5e1', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>
                      DESIG.
                    </th>
                    <th rowSpan={2} style={{ minWidth: '85px', padding: '0.5rem 0.55rem', textAlign: 'left', backgroundColor: '#f8fafc', borderRight: '2px solid #cbd5e1', borderBottom: '2px solid #cbd5e1', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>
                      CITY
                    </th>
                    {dateColumns.map(date => (
                      <th key={date} colSpan={2} style={{ textAlign: 'center', borderBottom: '1px solid #e2e8f0', borderRight: '2px solid #cbd5e1', padding: '0.4rem 0.2rem', backgroundColor: '#f8fafc', fontSize: '0.72rem', fontWeight: 700, color: '#1e293b', whiteSpace: 'nowrap' }}>
                        {new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase()}
                      </th>
                    ))}
                  </tr>
                  {/* Slots Header Row */}
                  <tr>
                    {dateColumns.map(date => (
                      <React.Fragment key={`slots-${date}`}>
                        <th style={{ textAlign: 'center', fontSize: '0.68rem', fontWeight: 600, padding: '0.28rem 0.15rem', borderRight: '1px solid #e2e8f0', borderBottom: '2px solid #cbd5e1', backgroundColor: '#ffffff', color: '#64748b' }}>
                          M
                        </th>
                        <th style={{ textAlign: 'center', fontSize: '0.68rem', fontWeight: 600, padding: '0.28rem 0.15rem', borderRight: '2px solid #cbd5e1', borderBottom: '2px solid #cbd5e1', backgroundColor: '#ffffff', color: '#64748b' }}>
                          E
                        </th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayedSchedules.map((eng) => (
                    <tr key={eng.employeeNumber} style={{ borderBottom: '1px solid #e2e8f0' }}>
                      {/* Frozen Engineer Name Column */}
                      <td style={{ padding: '0.45rem 0.65rem', backgroundColor: '#ffffff', borderRight: '1px solid #e2e8f0', position: 'sticky', left: 0, zIndex: 5, fontWeight: 600, fontSize: '0.82rem', color: '#0f172a', whiteSpace: 'nowrap' }}>
                        {eng.name}
                      </td>
                      {/* Designation Column */}
                      <td style={{ padding: '0.45rem 0.55rem', backgroundColor: '#ffffff', borderRight: '1px solid #e2e8f0', fontSize: '0.75rem', color: '#475569', whiteSpace: 'nowrap' }}>
                        {eng.jobTitle || '—'}
                      </td>
                      {/* City Column */}
                      <td style={{ padding: '0.45rem 0.55rem', backgroundColor: '#ffffff', borderRight: '2px solid #cbd5e1', fontSize: '0.75rem', color: '#475569', whiteSpace: 'nowrap' }}>
                        {eng.city || '—'}
                      </td>
                      
                      {/* Schedule Cells */}
                      {dateColumns.map(date => {
                        const daySchedule = eng.schedule?.[date];
                        return (
                          <React.Fragment key={`${eng.employeeNumber}-${date}`}>
                            {renderCell(daySchedule?.MORNING)}
                            {renderCell(daySchedule?.EVENING)}
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {selectedBooking && (
        <BookingDetailModal 
          bookingId={selectedBooking.bookingId}
          slotInfo={selectedBooking}
          onClose={() => setSelectedBooking(null)} 
        />
      )}
      </div>
    </SidebarLayout>
  );
}
