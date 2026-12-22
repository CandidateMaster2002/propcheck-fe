import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import LeadsTable from '../components/LeadsTable';
import ConflictWidget from '../components/bookings/ConflictWidget';
import CreateBookingModal from '../components/bookings/CreateBookingModal';

import AssignEngineerModal from '../components/bookings/AssignEngineerModal';
import AssignValidatorModal from '../components/bookings/AssignValidatorModal';
import RescheduleBookingModal from '../components/bookings/RescheduleBookingModal';
import DateFilterControl from '../components/DateFilterControl';
import { filterLeadsByDate, getDefaultDatePresetForStatus, getTodayYmd, loadSavedFilters, saveFilters } from '../utils/leadDateFilter';

export default function CityHeadDashboard() {
  const { logout, name, city, id: userId, role, canValidate } = useAuth();
  const navigate = useNavigate();

  const initialFilters = useMemo(
    () =>
      loadSavedFilters('propcheck_filters_cityhead', {
        searchQuery: '',
        selectedCity: city || 'Hyderabad',
        ownerFilter: 'All',
        bookingFilter: 'ALL',
        dateField: 'INSPECTION',
        datePreset: 'ALL',
        customDate: getTodayYmd(),
        rangeStart: getTodayYmd(),
        rangeEnd: getTodayYmd(),
      }),
    [city]
  );

  const [leads, setLeads] = useState([]);
  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [bookingFilter, setBookingFilter] = useState(initialFilters.bookingFilter);
  const [dateField, setDateField] = useState(initialFilters.dateField || 'INSPECTION');
  const [datePreset, setDatePreset] = useState(initialFilters.datePreset);
  const [customDate, setCustomDate] = useState(initialFilters.customDate);
  const [rangeStart, setRangeStart] = useState(initialFilters.rangeStart);
  const [rangeEnd, setRangeEnd] = useState(initialFilters.rangeEnd);
  const [debouncedSearch, setDebouncedSearch] = useState(initialFilters.searchQuery);
  const [bookingLeadTarget, setBookingLeadTarget] = useState(null);
  
  // States for modals
  const [assignEngineerTarget, setAssignEngineerTarget] = useState(null);
  const [assignValidatorTarget, setAssignValidatorTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  
  const [selectedCity, setSelectedCity] = useState(initialFilters.selectedCity);
  const [ownerFilter, setOwnerFilter] = useState(initialFilters.ownerFilter);

  useEffect(() => {
    saveFilters('propcheck_filters_cityhead', {
      searchQuery,
      selectedCity,
      ownerFilter,
      bookingFilter,
      dateField,
      datePreset,
      customDate,
      rangeStart,
      rangeEnd,
    });
  }, [searchQuery, selectedCity, ownerFilter, bookingFilter, dateField, datePreset, customDate, rangeStart, rangeEnd]);
  const [allUsers, setAllUsers] = useState([]);
  const salesUsers = allUsers.filter(u => u.role === 'SALES');

  const [loadingLeads, setLoadingLeads] = useState(false);

  const displayedLeads = useMemo(
    () =>
      filterLeadsByDate(leads, {
        bookingFilter,
        dateField,
        datePreset,
        customDate,
        rangeStart,
        rangeEnd,
      }),
    [leads, bookingFilter, dateField, datePreset, customDate, rangeStart, rangeEnd]
  );

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await client.get('/users');
        setAllUsers(response.data || []);
      } catch (err) {
        console.error('Failed to fetch users', err);
      }
    };
    fetchUsers();
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(searchQuery), 500);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const fetchLeads = useCallback(async () => {
    setLoadingLeads(true);
    try {
      const params = new URLSearchParams();
      // Only append city if selectedCity is not empty ("All")
      if (selectedCity) params.append('city', selectedCity);
      if (debouncedSearch) params.append('search', debouncedSearch);
      params.append('bookingFilter', bookingFilter);
      if (ownerFilter !== 'All') params.append('owner', ownerFilter);

      const response = await client.get(`/leads?${params.toString()}`);
      setLeads(response.data);
    } catch (err) {
      console.error('Failed to fetch leads', err);
    } finally {
      setLoadingLeads(false);
    }
  }, [selectedCity, debouncedSearch, bookingFilter, ownerFilter]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleLeadAction = async (action, lead) => {
    const bookingId = lead.currentBookingId || lead.id;
    
    if (action === 'VIEW_REPORT') {
      navigate(`/reports/${bookingId}`, { state: { booking: lead } });
      return;
    }

    if (action === 'ASSIGN_VALIDATOR') {
      setAssignValidatorTarget({ ...lead, id: bookingId });
      return;
    }

    if (action === 'BOOK_RECHECK') {
      setBookingLeadTarget({ ...lead, defaultBookingType: 'REINSPECTION' });
      return;
    }
    
    // Open Modals for complex actions
    if (action === 'RESCHEDULE') {
      const rawDt = lead.inspectionDateAndTime || '';
      const datePart = lead.date || (rawDt ? rawDt.split(/[T ]/)[0] : '');
      const timeMatch = rawDt.match(/\b(\d{2}:\d{2})/);
      const timePart = lead.slotTime || (timeMatch ? timeMatch[1] : '');
      const assumedSlot = timePart && parseInt(timePart.split(':')[0], 10) >= 13 ? 'EVENING' : 'MORNING';
      setRescheduleTarget({
        ...lead,
        id: bookingId,
        bookingType: lead.bookingType || lead.currentBookingType || lead.inspectionType || 'INSPECTION',
        date: datePart,
        slot: lead.slot || (timePart ? assumedSlot : ''),
        slotTime: timePart,
        engineerEmployeeNumber: lead.engineerEmployeeNumber || lead.currentAssignedEngineer || '',
        engineerName: lead.engineerName || lead.inspectionDoneBy || '',
      });
      return;
    }
    
    if (action === 'ASSIGN_ENGINEER') {
      const slotTimeStr = lead.inspectionDateAndTime ? new Date(lead.inspectionDateAndTime).toLocaleTimeString('en-US', { hour12: false }) : '';
      const assumedSlot = (slotTimeStr && parseInt(slotTimeStr.split(':')[0]) >= 13) ? 'EVENING' : 'MORNING';
      setAssignEngineerTarget({
        ...lead,
        id: bookingId,
        leadId: lead.id,
        date: lead.inspectionDateAndTime ? lead.inspectionDateAndTime.split('T')[0] : new Date().toISOString().split('T')[0],
        slot: lead.slot || assumedSlot
      });
      return;
    }

    // Direct API actions for simple state changes
    try {
      if (action === 'POSTPONE') {
        const remark = window.prompt('Enter reason to put this booking On Hold (optional):', 'Put on hold via portal');
        if (remark === null) return;
        await client.put(`/bookings/for-lead/${lead.id}/postpone?remark=${encodeURIComponent(remark.trim() || 'Put on hold via portal')}`);
      } else if (action === 'CANCEL') {
        await client.put(`/bookings/for-lead/${lead.id}/cancel`);
      } else if (action === 'MARK_DONE') {
        await client.put(`/bookings/for-lead/${lead.id}/mark-done`);
      } else if (action === 'MARK_VALIDATION_DONE') {
        await client.put(`/bookings/for-lead/${lead.id}/mark-validation-done`);
      } else if (action === 'REPORT_SENT') {
        await client.put(`/bookings/for-lead/${lead.id}/report-sent`);
      }
      fetchLeads(); // refresh immediately
    } catch (err) {
      console.error('Action failed:', err);
      alert(err.response?.data?.error || 'Action failed');
    }
  };

  return (
    <div className="app-container">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div>
            <h1 style={{ marginBottom: 0 }}>City Lead Dashboard</h1>
            <p style={{ color: 'var(--text-muted)' }}>
              Welcome back, {name || 'City Lead'} | Managing: {city || 'Unassigned'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/profile')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.4rem 0.9rem 0.4rem 0.45rem',
              borderRadius: '999px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#0f172a',
              fontWeight: 600,
              fontSize: '0.875rem',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
            }}
          >
            <span
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                background: '#eef2ff',
                color: '#4338ca',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              {(name || 'CL').trim().slice(0, 2).toUpperCase()}
            </span>
            <span>Profile</span>
          </button>
        </header>

        {/* Clean Navigation Bar */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-primary">
            📋 Customers ({displayedLeads.length})
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/schedule')}>
            🗓️ Engineers Schedule
          </button>
          {(role === 'ADMIN' || role === 'SUPER_ADMIN') && (
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/admin')}>
              🛡️ Admin Portal
            </button>
          )}
        </div>

        <ConflictWidget city={selectedCity} />

        <div className="card" style={{ padding: '1rem 1.15rem', borderRadius: '0.85rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)' }}>
          {/* Compact Unified Filters Panel */}
          <div style={{ 
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem', 
            marginBottom: '0.75rem', 
            background: '#f8fafc', 
            padding: '0.85rem 1rem', 
            borderRadius: '0.7rem', 
            border: '1px solid #e2e8f0' 
          }}>
            <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: '1 1 280px' }}>
                <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: '0.85rem', pointerEvents: 'none' }}>
                  🔍
                </span>
                <input
                  type="text"
                  placeholder="Search by customer name, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.52rem 0.85rem 0.52rem 2.15rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    fontSize: '0.875rem',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
              {(searchQuery || ownerFilter !== 'All' || bookingFilter !== 'ALL' || datePreset !== 'ALL') && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setOwnerFilter('All');
                    setBookingFilter('ALL');
                    setDatePreset('ALL');
                  }}
                  style={{ padding: '0.48rem 0.8rem', fontSize: '0.8rem', whiteSpace: 'nowrap' }}
                >
                  ✕ Reset
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={fetchLeads}
                disabled={loadingLeads}
                title="Refresh Leads"
                style={{
                  width: '36px',
                  height: '36px',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '0.5rem',
                  fontSize: '1rem',
                }}
              >
                {loadingLeads ? '…' : '↻'}
              </button>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '0.75rem',
            }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-muted)' }}>City</label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                style={{ padding: '0.6rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
              >
                <option value="">All</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Bangalore">Bangalore</option>
                <option value="Pune">Pune</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="Chennai">Chennai</option>
                <option value="Others">Others</option>
              </select>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-muted)' }}>Lead Owner</label>
              <select
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                style={{ padding: '0.6rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
              >
                <option value="All">All</option>
                {salesUsers.map(user => (
                  <option key={user.id} value={user.name}>{user.name}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-muted)' }}>Booking Status</label>
              <select
                value={bookingFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setBookingFilter(next);
                  setDatePreset(getDefaultDatePresetForStatus(next));
                }}
                style={{ padding: '0.6rem', borderRadius: '0.5rem', border: '1px solid var(--border-color)' }}
              >
                <option value="ALL">All Leads</option>
                <option value="UNBOOKED">Unbooked (Never booked)</option>
                <option value="PENDING_ENGINEER">Date Allotted (Engineer Not Allotted)</option>
                <option value="ENGINEER_ALLOTTED">Engineer Allotted</option>
                <option value="INSPECTION_DONE">Inspection Done</option>
                <option value="VALIDATOR_ALLOTTED">Validator Allotted</option>
                <option value="VALIDATION_DONE">Validation Done</option>
                <option value="REPORT_SENT">Report Sent</option>
                <option value="POSTPONED">On Hold</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            <DateFilterControl
              bookingFilter={bookingFilter}
              dateField={dateField}
              setDateField={setDateField}
              datePreset={datePreset}
              setDatePreset={setDatePreset}
              customDate={customDate}
              setCustomDate={setCustomDate}
              rangeStart={rangeStart}
              setRangeStart={setRangeStart}
              rangeEnd={rangeEnd}
              setRangeEnd={setRangeEnd}
            />
            </div>
          </div>

          <LeadsTable 
            leads={displayedLeads}
            users={allUsers}
            loading={loadingLeads} 
            emptyMessage={`No leads found for ${selectedCity || 'All Cities'}.`}
            onBookClick={(lead) => setBookingLeadTarget(lead)}
            onAction={handleLeadAction}
            onRowClick={(id) => navigate('/leads/' + id)}
          />
        </div>

        {bookingLeadTarget && (
          <CreateBookingModal 
            lead={bookingLeadTarget} 
            onClose={() => setBookingLeadTarget(null)}
            onSuccess={fetchLeads}
          />
        )}
        
        {assignEngineerTarget && (
          <AssignEngineerModal 
            booking={assignEngineerTarget}
            onClose={() => setAssignEngineerTarget(null)}
            onSuccess={fetchLeads}
          />
        )}

        {assignValidatorTarget && (
          <AssignValidatorModal
            booking={assignValidatorTarget}
            onClose={() => setAssignValidatorTarget(null)}
            onSuccess={fetchLeads}
          />
        )}
        
        {rescheduleTarget && (
          <RescheduleBookingModal
            booking={rescheduleTarget}
            onClose={() => setRescheduleTarget(null)}
            onSuccess={fetchLeads}
          />
        )}
      </div>
    </div>
  );
}
