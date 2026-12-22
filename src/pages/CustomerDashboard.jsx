import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';

const formatDate = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (isNaN(date)) return isoString;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || amount === '') return '—';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
};

const PaymentBadge = ({ status }) => {
  let bgColor = '#e0e7ff', color = '#3730a3', label = status || 'Data Not Updated';
  if (status === 'Fully Paid') { bgColor = '#dcfce7'; color = '#166534'; label = 'Fully Paid'; }
  else if (status === 'Partially Paid') { bgColor = '#fef08a'; color = '#854d0e'; label = 'Partially Paid'; }
  else if (status === 'Unpaid' || status === 'Data Not Updated' || !status) { bgColor = '#fee2e2'; color = '#991b1b'; label = 'Data Not Updated'; }
  else if (status === 'Refunded') { bgColor = '#f3f4f6'; color = '#374151'; label = 'Refunded'; }
  
  return (
    <span style={{ 
      padding: '0.35rem 1rem', 
      borderRadius: '9999px', 
      fontSize: '0.875rem', 
      fontWeight: 600, 
      backgroundColor: bgColor, 
      color: color, 
      whiteSpace: 'nowrap',
      display: 'inline-block'
    }}>
      {label}
    </span>
  );
};

const Field = ({ label, value, highlightRed }) => (
  <div style={{ display: 'flex', flexDirection: 'column' }}>
    <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>{label}</span>
    <span style={{ fontWeight: 500, color: highlightRed ? 'var(--error-color)' : 'inherit', wordBreak: 'break-word' }}>
      {value === null || value === undefined || value === '' ? '—' : value}
    </span>
  </div>
);

const STAGE_LABELS = {
  PENDING_APPROVAL: { label: 'Under Review', color: '#c2410c', bg: '#fff7ed' },
  PENDING_ENGINEER_ASSIGNMENT: { label: 'Booking Confirmed (Awaiting Engineer)', color: '#1d4ed8', bg: '#eff6ff' },
  CONFIRMED: { label: 'Engineer Allotted', color: '#047857', bg: '#ecfdf5' },
  CONFLICT: { label: 'Schedule Update Needed', color: '#991b1b', bg: '#fef2f2' },
  INSPECTION_DONE: { label: 'Inspection Completed (Validation Pending)', color: '#b45309', bg: '#fef3c7' },
  VALIDATOR_ALLOTTED: { label: 'Validator Allotted (Review In Progress)', color: '#6d28d9', bg: '#f5f3ff' },
  VALIDATION_DONE: { label: 'Quality Verified (Report Ready)', color: '#166534', bg: '#dcfce7' },
  APPROVED: { label: 'Quality Verified (Report Ready)', color: '#166534', bg: '#dcfce7' },
  REPORT_SENT: { label: 'Report Sent (Ready to View & Download)', color: '#047857', bg: '#ecfdf5' },
  ON_HOLD: { label: 'On Hold', color: '#475569', bg: '#f1f5f9' },
  POSTPONED: { label: 'On Hold', color: '#475569', bg: '#f1f5f9' },
  CANCELLED: { label: 'Cancelled', color: '#374151', bg: '#f3f4f6' },
};

export default function CustomerDashboard() {
  const { id: currentUserId, logout, name, email } = useAuth();
  const navigate = useNavigate();
  
  const [lead, setLead] = useState(null);
  const [activeBooking, setActiveBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMyData = async () => {
      if (!email) {
        setError('No email found in session.');
        setLoading(false);
        return;
      }
      try {
        const [leadRes, bookingsRes] = await Promise.all([
          client.get(`/leads/me?email=${encodeURIComponent(email)}`),
          currentUserId ? client.get(`/bookings/my?userId=${currentUserId}`).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
        ]);
        const data = leadRes.data;
        const myLead = Array.isArray(data) ? data[0] : data;
        setLead(myLead);
        const list = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];
        const active = list.find(b => !['CANCELLED', 'POSTPONED_CANCELLED'].includes(b.status)) || list[0] || null;
        setActiveBooking(active);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load your dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchMyData();
  }, [email, currentUserId]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="app-container">
        <div className="center-container" style={{ color: 'var(--text-muted)' }}>
          Loading your dashboard...
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="app-container">
        <div className="dashboard-container">
          <header className="dashboard-header">
            <div>
              <h1 style={{ marginBottom: 0 }}>Welcome, {name || 'Customer'}</h1>
            </div>
            <button className="btn btn-secondary" onClick={handleLogout}>Log Out</button>
          </header>
          <div className="alert alert-error">{error || 'No records found for your account.'}</div>
        </div>
      </div>
    );
  }

  const bookingStatus = activeBooking?.status || lead.currentBookingStatus;
  const stageInfo = STAGE_LABELS[bookingStatus] || null;
  const targetBookingId = activeBooking?.id || lead.currentBookingId;
  const isReportReady =
    ['VALIDATION_DONE', 'APPROVED', 'REPORT_SENT'].includes(bookingStatus) ||
    lead.reportStatus === 'Yes' ||
    lead.reportStatus === 'Completed' ||
    lead.reportStatus === 'Report Sent' ||
    Boolean(lead.reportUrl);

  const scheduleDisplay = activeBooking?.date
    ? `${activeBooking.date}${activeBooking.slotTime ? ` (${activeBooking.slotTime})` : activeBooking.slot ? ` (${activeBooking.slot})` : ''}`
    : formatDate(lead.inspectionDateAndTime);
  const inspectorDisplay = activeBooking?.engineerName || lead.assignedEngineerName || lead.inspectionDoneBy;
  const reportStatusDisplay = stageInfo ? stageInfo.label : (lead.reportStatus || 'Not Started');

  return (
    <div className="app-container">
      <div className="dashboard-container" style={{ maxWidth: '900px' }}>
        <header className="dashboard-header" style={{ alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ marginBottom: '0.5rem', fontSize: '2rem' }}>Welcome, {name || 'Customer'}</h1>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Here is the status of your property inspection.</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary" onClick={() => navigate('/my-bookings')}>📅 My Bookings</button>
              <button className="btn btn-secondary" onClick={() => navigate('/profile')}>Profile</button>
            </div>
            <PaymentBadge status={lead.paymentStatus} />
          </div>
        </header>

        {/* Property Details */}
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Property Details</h2>
          <div className="dashboard-grid" style={{ marginBottom: 0, gap: '1.5rem' }}>
            <Field label="Project Name" value={lead.projectName} />
            <Field label="BHK Type" value={lead.bhkType} />
            <Field label="Flat No" value={lead.flatNo} />
            <Field label="City" value={lead.city} />
          </div>
        </div>

        {/* Inspection Details */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Inspection Details</h2>
            {stageInfo && (
              <span style={{
                padding: '0.35rem 0.9rem',
                borderRadius: '9999px',
                fontSize: '0.8125rem',
                fontWeight: 600,
                backgroundColor: stageInfo.bg,
                color: stageInfo.color,
              }}>
                {stageInfo.label}
              </span>
            )}
          </div>
          <div className="dashboard-grid" style={{ marginBottom: 0, gap: '1.5rem' }}>
            <Field label="Inspection Date & Time" value={scheduleDisplay} />
            <Field label="Assigned Engineer" value={inspectorDisplay} />
            <Field label="Current Stage" value={reportStatusDisplay} />
          </div>
          
          {/* View & Download Report Button(s) */}
          {isReportReady && (
            <div style={{ marginTop: '2rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {lead.inspectionBookingId && lead.reInspectionBookingId ? (
                <>
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate(`/reports/${lead.inspectionBookingId}`, { state: { booking: activeBooking || { id: lead.inspectionBookingId } } })}
                  >
                    📄 View & Download Inspection Report
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ backgroundColor: '#7c3aed', borderColor: '#7c3aed' }}
                    onClick={() => navigate(`/reports/${lead.reInspectionBookingId}`, { state: { booking: activeBooking || { id: lead.reInspectionBookingId } } })}
                  >
                    🔁 View & Download Re-Inspection Report
                  </button>
                </>
              ) : (
                <>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => {
                      if (targetBookingId) {
                        navigate(`/reports/${targetBookingId}`, { state: { booking: activeBooking || { id: targetBookingId } } });
                      } else if (lead.reportUrl) {
                        window.open(lead.reportUrl, '_blank');
                      } else {
                        alert('Report download link is not currently available from the system.');
                      }
                    }}
                  >
                    📄 View & Download Inspection Report
                  </button>
                  {lead.reInspectionReportUrl && (
                    <button
                      className="btn btn-primary"
                      style={{ backgroundColor: '#7c3aed', borderColor: '#7c3aed' }}
                      onClick={() => window.open(lead.reInspectionReportUrl, '_blank')}
                    >
                      🔁 View & Download Re-Inspection Report
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Payment Details */}
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Payment Details</h2>
          <div className="dashboard-grid" style={{ marginBottom: 0, gap: '1.5rem' }}>
            <Field label="Estimate No" value={lead.estimateNo} />
            <Field label="Amount Paid" value={formatCurrency(lead.receivedAmount)} />
            <Field 
              label="Pending Amount" 
              value={formatCurrency(lead.pendingAmount)} 
              highlightRed={lead.pendingAmount > 0} 
            />
            <Field label="Payment Status" value={<PaymentBadge status={lead.paymentStatus} />} />
          </div>
        </div>

      </div>
    </div>
  );
}
