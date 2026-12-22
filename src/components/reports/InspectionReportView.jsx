import React, { useState, useMemo } from 'react';
import client from '../../api/client';

/**
 * 270° Speedometer Gauge — matches the B2C Portal (/inspections/[id]) component
 */
function SpeedometerGauge({ label, progress = 0, threshold = 80 }) {
  const pct = Math.min(Math.max(Math.round(Number(progress) || 0), 0), 100);
  const isZero = pct <= 0;
  const isHigh = pct >= threshold;

  const cx = 100, cy = 84, r = 68, nLen = 50;
  const toRad = (d) => (d * Math.PI) / 180;

  const needleAngle = 225 - (pct / 100) * 270;
  const nx = cx + nLen * Math.cos(toRad(needleAngle));
  const ny = cy - nLen * Math.sin(toRad(needleAngle));

  const pt = (deg) => ({
    x: +(cx + r * Math.cos(toRad(deg))).toFixed(2),
    y: +(cy - r * Math.sin(toRad(deg))).toFixed(2),
  });
  const p225 = pt(225);
  const p157 = pt(157.5);
  const p90 = pt(90);
  const p22 = pt(22.5);
  const p315 = pt(-45);

  const seg = (a, b, large = 0) =>
    `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`;

  const badgeBg = isHigh ? '#dcfce7' : '#fee2e2';
  const badgeTxt = isHigh ? '#15803d' : '#dc2626';

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      backgroundColor: '#F8FAFC', borderRadius: '8px',
      padding: '16px 8px 12px', width: '100%', boxSizing: 'border-box',
    }}>
      {label && (
        <div style={{
          fontSize: '13px', fontWeight: 500, color: '#64748b',
          textAlign: 'center', lineHeight: 1.4, marginBottom: '8px',
          minHeight: '36px', display: 'flex', alignItems: 'center',
        }}>
          {label}
        </div>
      )}

      <svg viewBox="0 0 200 190" width="200" height="190" style={{ maxWidth: '100%', display: 'block' }}>
        <path
          d={seg(p225, p315, 1)}
          fill="none" stroke="#E2E8F0" strokeWidth="13" strokeLinecap="round"
        />

        {!isZero && (
          <>
            <path d={seg(p225, p157)} fill="none" stroke="#E63535" strokeWidth="13" strokeLinecap="butt" />
            <path d={seg(p157, p90)} fill="none" stroke="#FB9D4B" strokeWidth="13" strokeLinecap="butt" />
            <path d={seg(p90, p22)} fill="none" stroke="#FBC02D" strokeWidth="13" strokeLinecap="butt" />
            <path d={seg(p22, p315)} fill="none" stroke="#16A34A" strokeWidth="13" strokeLinecap="butt" />

            <line
              x1={cx} y1={cy} x2={nx} y2={ny}
              stroke="#1F2937" strokeWidth="2.5" strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r="5" fill="#1F2937" />
          </>
        )}

        <text
          x={cx} y={cy + 20}
          textAnchor="middle"
          fontSize="24" fontWeight="700" fill="#1A1717"
          fontFamily="-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif"
        >
          {pct}%
        </text>

        {!isZero && (
          <g transform={`translate(${cx}, 158)`}>
            <rect
              x="-42" y="-13" width="84" height="22" rx="5"
              fill={badgeBg} stroke={isHigh ? '#86efac' : '#fca5a5'} strokeWidth="0.8"
            />
            <text
              x="0" y="3"
              textAnchor="middle"
              fontSize="11" fontWeight="600" fill={badgeTxt}
              fontFamily="-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif"
            >
              {isHigh ? '▲ Good' : '▼ Needs Fix'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

const cardStyle = {
  backgroundColor: '#ffffff',
  borderRadius: '8px',
  boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
  border: '1px solid #e5e7eb',
  padding: '1.5rem',
};

const cardTitleStyle = {
  fontSize: '1rem',
  fontWeight: 600,
  color: '#111827',
  marginBottom: '1rem',
  paddingBottom: '0.625rem',
  borderBottom: '1px solid #e5e7eb',
};

const fieldLabelStyle = {
  fontSize: '0.75rem',
  fontWeight: 500,
  color: '#6b7280',
  marginBottom: '0.2rem',
};

const fieldValueStyle = {
  fontSize: '0.9375rem',
  color: '#111827',
  fontWeight: 400,
};

function FieldRow({ label, value }) {
  return (
    <div style={{ marginBottom: '0.85rem' }}>
      <div style={fieldLabelStyle}>{label}</div>
      <div style={fieldValueStyle}>
        {value || <span style={{ color: '#9ca3af' }}>N/A</span>}
      </div>
    </div>
  );
}

const CATEGORY_MAP = {
  'Floor Tiles': 'Flooring', 'Floor (Tiles)': 'Flooring', 'Flooring (Tiles)': 'Flooring',
  'Wooden Flooring': 'Flooring', 'Stone Flooring': 'Flooring', 'Marble Flooring': 'Flooring',
  'Vitrified Tiles': 'Flooring', 'Ceramic Tiles': 'Flooring', 'Granite Flooring': 'Flooring', 'Flooring': 'Flooring',
  'Wall Finish': 'Wall Finish', 'Wall Paint': 'Wall Finish', 'Putty': 'Wall Finish', 'Paint': 'Wall Finish',
  'Ceiling Finish': 'Ceiling Finish', 'Ceiling': 'Ceiling Finish', 'False Ceiling': 'Ceiling Finish', 'POP': 'Ceiling Finish',
  'Doors': 'Doors', 'Door': 'Doors', 'Main Door': 'Doors', 'Internal Door': 'Doors', 'Balcony Door': 'Doors',
  'Windows': 'Windows', 'Window': 'Windows', 'Aluminium Window': 'Windows', 'UPVC Window': 'Windows',
  'Electrical': 'Electrical', 'Electrical Work': 'Electrical', 'Switch Board': 'Electrical', 'Switchboard': 'Electrical',
  'Plumbing': 'Plumbing', 'Plumbing Work': 'Plumbing', 'CP Fitting': 'Plumbing', 'CP Fittings': 'Plumbing',
  'Sanitary': 'Sanitary Ware', 'Sanitary Ware': 'Sanitary Ware', 'Sanitaryware': 'Sanitary Ware',
  'Wall Tiles': 'Wall Tiles', 'Dado Tiles': 'Wall Tiles',
  'Modular Kitchen': 'Modular Kitchen', 'Kitchen': 'Modular Kitchen',
  'Counter Top': 'Counter Top', 'Countertop': 'Counter Top',
  'Handrails': 'Handrails', 'Handrail': 'Handrails', 'Railing': 'Handrails', 'Railings': 'Handrails',
};

function mapCategory(raw) {
  if (!raw) return 'Other';
  if (CATEGORY_MAP[raw]) return CATEGORY_MAP[raw];
  const lower = String(raw).toLowerCase();
  for (const [k, v] of Object.entries(CATEGORY_MAP)) {
    if (k.toLowerCase() === lower) return v;
  }
  if (lower.includes('floor') || (lower.includes('tile') && !lower.includes('wall'))) return 'Flooring';
  return raw;
}

function getItemPhotos(q) {
  return q?.pictures || q?.images || q?.defectImages || q?.issueImages || [];
}

function getSeverityStripColor(issueType) {
  const t = String(issueType || 'MINOR').toUpperCase();
  if (t === 'MAJOR') return '#0655a2';
  if (t === 'COSMETIC') return '#dce8f4';
  return '#6b9ed1';
}

export default function InspectionReportView({
  booking,
  b2cProperty = null,
  b2cLoading = false,
  b2cError = '',
  onValidate,
  isValidator = false,
}) {
  const [expandedSpaces, setExpandedSpaces] = useState(() => new Set([0]));
  const [reportedIssueModal, setReportedIssueModal] = useState(null);
  const [lightboxImg, setLightboxImg] = useState(null);
  const [officialLoading, setOfficialLoading] = useState(false);
  const [officialError, setOfficialError] = useState('');

  // Category-wise web report filters
  const [spaceFilter, setSpaceFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [issuesOnly, setIssuesOnly] = useState(false);
  const [photosOnly, setPhotosOnly] = useState(false);
  const [searchText, setSearchText] = useState('');

  const [remarks, setRemarks] = useState('');
  const [validating, setValidating] = useState(false);

  const property = useMemo(() => {
    const p = b2cProperty || {};
    const detailList = Array.isArray(p.inspectionData?.inspectionDetail)
      ? p.inspectionData.inspectionDetail
      : Array.isArray(p.inspectionDetail)
      ? p.inspectionDetail
      : Array.isArray(booking?.inspectionDetail)
      ? booking.inspectionDetail
      : [];
    let weightedAvg = 0;
    let weightedScore = 0;
    detailList.forEach((sp) => {
      const insp = sp.inspection || sp;
      const qList = (insp.quality || sp.quality || []).filter((q) => !q.inspectionFor || q.inspectionFor === 'quality');
      const isSat = (q) => {
        const a = String(q.answer || q.selectedAnser || q.status || '').trim().toLowerCase();
        return a === 'satisfactory' || a === 'na' || a === 'n/a' || a === 'not applicable';
      };
      const maj = qList.filter((q) => String(q.issueType || '').toUpperCase() === 'MAJOR');
      const min = qList.filter((q) => String(q.issueType || '').toUpperCase() === 'MINOR');
      const cos = qList.filter((q) => String(q.issueType || '').toUpperCase() === 'COSMETIC');
      weightedAvg += maj.length * 0.6 + min.length * 0.3 + cos.length * 0.1;
      weightedScore += maj.filter(isSat).length * 0.6 + min.filter(isSat).length * 0.3 + cos.filter(isSat).length * 0.1;
    });
    const computedInsScore = weightedAvg > 0
      ? Math.round((weightedScore / weightedAvg) * 100)
      : Math.round(p.inspectionData?.overallhealthrating ?? p.overallhealthrating ?? booking?.insScore ?? 0);

    return {
      _id: p._id || booking?.b2cPropertyId || null,
      propertyName: p.propertyName || booking?.projectName || 'N/A',
      propertyType: p.propertyType || 'Apartment',
      address: p.address || booking?.address || '',
      city: p.city || booking?.city || '',
      unitNo: p.unitNo || booking?.flatNo || booking?.unitNo || '',
      bedrooms: p.bedrooms || p.bedroom || booking?.bhkType || '',
      size: p.size || '',
      bookingStatus: p.bookingStatus || booking?.status || booking?.currentBookingStatus || 'Pending',
      inspectionDate: p.inspectionDate || booking?.date || booking?.inspectionDateAndTime || null,
      inspectionTime: p.inspectionTime || booking?.slotTime || '',
      ownerName: p.ownerName || booking?.customerName || 'N/A',
      ownerPhone: p.ownerPhone || booking?.phone || '',
      ownerEmail: p.ownerEmail || booking?.email || '',
      inspectorId: p.inspectorId || null,
      validatorId: p.validatorId || null,
      reportUrl: p.reportUrl || booking?.reportUrl || '',
      videoUrl: p.videoUrl || '',
      insScore: computedInsScore,
      reInsScore: Math.round(
        p.inspectionData?.overallhealthrating_reinsp ?? p.overallhealthrating_reinsp ?? 0
      ),
      inspectionDetail: detailList,
    };
  }, [b2cProperty, booking]);

  const currentStatus = booking?.status || booking?.currentBookingStatus || property.bookingStatus;
  const isValidated = ['VALIDATION_DONE', 'REPORT_SENT', 'APPROVED'].includes(currentStatus);

  const toggleSpace = (index) => {
    setExpandedSpaces((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedSpaces(new Set(property.inspectionDetail.map((_, i) => i)));
  };

  const collapseAll = () => {
    setExpandedSpaces(new Set());
  };

  const handleValidateClick = async () => {
    if (!onValidate) return;
    setValidating(true);
    try {
      await onValidate(booking?.id, remarks);
    } finally {
      setValidating(false);
    }
  };

  const handleOfficialPdfReport = async () => {
    if (property.reportUrl) {
      window.open(property.reportUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const targetId = booking?.currentBookingId || booking?.id;
    if (!targetId) {
      window.print();
      return;
    }
    const win = window.open('', '_blank');
    if (!win) {
      setOfficialError('Popup blocked. Please allow popups for this site.');
      return;
    }
    setOfficialLoading(true);
    setOfficialError('');
    try {
      const res = await client.get(`/bookings/${targetId}/official-report`);
      const html = res.data?.data?.reportHtml;
      if (html) {
        win.document.open();
        win.document.write(html);
        win.document.close();
      } else {
        win.close();
        setOfficialError(res.data?.message || 'Official report HTML not available.');
      }
    } catch (err) {
      win.close();
      setOfficialError(err.response?.data?.message || 'Failed to generate official PropChk PDF report.');
    } finally {
      setOfficialLoading(false);
    }
  };

  // Build normalized, filterable category-wise data across all spaces
  const spaceOptions = useMemo(() => {
    return property.inspectionDetail.map((sp, i) => ({
      index: i,
      name: (sp.spaceName || sp.type || sp.Type || sp.inspectionTypes || `Space ${i + 1}`).toUpperCase(),
    }));
  }, [property.inspectionDetail]);

  const { filteredSpaces, allCategories, totalChecks, filteredCount, totalSnags } = useMemo(() => {
    const catSet = new Set();
    let total = 0;
    let snags = 0;
    let matched = 0;
    const qLower = searchText.trim().toLowerCase();

    const spacesOut = property.inspectionDetail.map((sp, idx) => {
      const insp = sp.inspection || sp;
      const spaceName = (sp.spaceName || sp.type || sp.Type || sp.inspectionTypes || `Space ${idx + 1}`).toUpperCase();
      const quality = (insp.quality || sp.quality || []).filter(
        (q) => !q.inspectionFor || q.inspectionFor === 'quality'
      );

      const catMap = new Map();
      quality.forEach((item, qIdx) => {
        total++;
        const rawCat = item.sideBand || item.element || (item.item?.includes(':') ? item.item.split(':')[0].trim() : 'Other');
        const category = mapCategory(rawCat);
        catSet.add(category);

        const sev = String(item.issueType || 'MINOR').toUpperCase();
        const ans = String(item.answer || item.selectedAnser || item.status || '').trim();
        const isIssue = ans.toLowerCase() === 'unsatisfactory' || Boolean(item.issue || item.remarks);
        if (isIssue) snags++;

        const photos = getItemPhotos(item);

        if (spaceFilter !== 'ALL' && spaceName !== spaceFilter) return;
        if (categoryFilter !== 'ALL' && category !== categoryFilter) return;
        if (severityFilter !== 'ALL' && sev !== severityFilter) return;
        if (issuesOnly && !isIssue) return;
        if (photosOnly && photos.length === 0) return;
        if (qLower) {
          const hay = `${item.item || ''} ${item.issue || ''} ${item.remarks || ''} ${category} ${spaceName}`.toLowerCase();
          if (!hay.includes(qLower)) return;
        }

        matched++;
        if (!catMap.has(category)) catMap.set(category, []);
        catMap.get(category).push({
          serialNo: qIdx + 1,
          item: item.item || `Item ${qIdx + 1}`,
          answer: ans || '—',
          severity: sev,
          isIssue,
          remarks: item.issue || item.remarks || '',
          photos,
        });
      });

      const categories = Array.from(catMap.entries()).map(([category, items]) => ({ category, items }));
      return { spaceName, categories };
    }).filter((s) => s.categories.length > 0);

    return {
      filteredSpaces: spacesOut,
      allCategories: Array.from(catSet).sort(),
      totalChecks: total,
      filteredCount: matched,
      totalSnags: snags,
    };
  }, [property.inspectionDetail, spaceFilter, categoryFilter, severityFilter, issuesOnly, photosOnly, searchText]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Top Action Header */}
      <div
        style={{
          ...cardStyle,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700, color: '#0f172a' }}>
              {property.propertyName} {property.unitNo ? `— Unit ${property.unitNo}` : ''}
            </h1>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '3px 10px',
                borderRadius: '999px',
                backgroundColor: isValidated ? '#dcfce7' : '#fef3c7',
                color: isValidated ? '#166534' : '#b45309',
              }}
            >
              {currentStatus}
            </span>
          </div>
          <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>
            {property.city ? `${property.city} · ` : ''}
            {property.bedrooms ? `${property.bedrooms} · ` : ''}
            Customer: <strong style={{ color: '#334155' }}>{property.ownerName}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={officialLoading}
            onClick={handleOfficialPdfReport}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '8px',
              border: 'none',
              background: '#0655a2',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: officialLoading ? 'wait' : 'pointer',
            }}
          >
            {officialLoading ? 'Generating PDF Report…' : '📄 Official PropChk Report / Save PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              padding: '0.55rem 1.1rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: 'pointer',
            }}
          >
            🖨️ Print Web View
          </button>
        </div>
      </div>

      {officialError && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.85rem' }}>
          {officialError}
        </div>
      )}

      {/* Property + Customer / Inspector / Validator Info Grid (matches B2C) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
        <div style={cardStyle}>
          <div style={cardTitleStyle}>Property Information</div>
          <FieldRow label="Property / Project" value={property.propertyName} />
          <FieldRow label="Type" value={property.propertyType} />
          <FieldRow label="Unit / Flat No." value={property.unitNo} />
          <FieldRow label="City" value={property.city} />
          <FieldRow label="Address" value={property.address} />
          <FieldRow
            label="Inspection Schedule"
            value={
              property.inspectionDate
                ? `${String(property.inspectionDate).split('T')[0]} ${property.inspectionTime || ''}`.trim()
                : 'Not Scheduled'
            }
          />
        </div>

        <div style={cardStyle}>
          <div style={cardTitleStyle}>Customer Information</div>
          <FieldRow label="Name" value={property.ownerName} />
          <FieldRow label="Phone" value={property.ownerPhone} />
          <FieldRow label="Email" value={property.ownerEmail} />

          <div style={{ ...cardTitleStyle, marginTop: '1.25rem' }}>Inspector Information</div>
          {property.inspectorId ? (
            <>
              <FieldRow
                label="Name"
                value={property.inspectorId.name || property.inspectorId.userName}
              />
              <FieldRow label="Phone" value={property.inspectorId.phone} />
            </>
          ) : (
            <div style={{ fontSize: '0.875rem', color: '#9ca3af', marginBottom: '1rem' }}>
              {booking?.engineerEmployeeNumber
                ? `Engineer #${booking.engineerEmployeeNumber}`
                : 'No inspector assigned yet.'}
            </div>
          )}

          <div style={{ ...cardTitleStyle, marginTop: '1.25rem' }}>Validator Information</div>
          {property.validatorId ? (
            <>
              <FieldRow
                label="Name"
                value={property.validatorId.name || property.validatorId.userName}
              />
              <FieldRow label="Phone" value={property.validatorId.phone} />
            </>
          ) : (
            <div style={{ fontSize: '0.875rem', color: '#9ca3af' }}>
              {booking?.validatorName || 'No validator assigned yet.'}
            </div>
          )}
        </div>
      </div>

      {/* Unit Health (exact B2C SpeedometerGauge) */}
      <div style={cardStyle}>
        <div style={cardTitleStyle}>Unit Health</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: '13px', fontWeight: 500, color: '#64748b', marginBottom: '8px', minHeight: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {`Post ${property.propertyType === 'Villa' ? 'Internal' : 'External'} Inspection Score`}
            </div>
            <SpeedometerGauge label="" progress={property.insScore} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ fontSize: '13px', fontWeight: 500, color: '#64748b', marginBottom: '8px', minHeight: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {`Post ${property.propertyType === 'Villa' ? 'Internal' : 'External'} Recheck Score`}
            </div>
            <SpeedometerGauge label="" progress={property.reInsScore} />
          </div>
        </div>
      </div>

      {/* Category-Wise Quality Report & Filters (Web App View matching Official PDF) */}
      {property.inspectionDetail.length > 0 && (
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #e5e7eb' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0655a2' }}>
                Category-Wise Quality Inspection Report
              </h2>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.2rem' }}>
                Showing <strong>{filteredCount}</strong> of <strong>{totalChecks}</strong> checks ({totalSnags} snags)
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', fontSize: '0.75rem', fontWeight: 600 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><span style={{ width: 11, height: 11, background: '#0655a2', display: 'inline-block', borderRadius: 2 }} /> Major</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><span style={{ width: 11, height: 11, background: '#6b9ed1', display: 'inline-block', borderRadius: 2 }} /> Minor</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><span style={{ width: 11, height: 11, background: '#dce8f4', border: '1px solid #94a3b8', display: 'inline-block', borderRadius: 2 }} /> Cosmetic</span>
            </div>
          </div>

          {/* Filters Bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', marginBottom: '1rem', padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <select value={spaceFilter} onChange={(e) => setSpaceFilter(e.target.value)} style={{ padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', background: '#fff' }}>
              <option value="ALL">All Spaces ({spaceOptions.length})</option>
              {spaceOptions.map((s) => (
                <option key={s.index} value={s.name}>{s.name}</option>
              ))}
            </select>

            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', background: '#fff' }}>
              <option value="ALL">All Categories ({allCategories.length})</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} style={{ padding: '0.45rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', background: '#fff' }}>
              <option value="ALL">All Severities</option>
              <option value="MAJOR">Major</option>
              <option value="MINOR">Minor</option>
              <option value="COSMETIC">Cosmetic</option>
            </select>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 500, cursor: 'pointer', padding: '0.35rem 0.6rem', background: issuesOnly ? '#fee2e2' : '#fff', color: issuesOnly ? '#991b1b' : '#334155', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
              <input type="checkbox" checked={issuesOnly} onChange={(e) => setIssuesOnly(e.target.checked)} />
              Issues Only
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.82rem', fontWeight: 500, cursor: 'pointer', padding: '0.35rem 0.6rem', background: photosOnly ? '#e0e7ff' : '#fff', color: photosOnly ? '#3730a3' : '#334155', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
              <input type="checkbox" checked={photosOnly} onChange={(e) => setPhotosOnly(e.target.checked)} />
              With Photos
            </label>

            <input
              type="text"
              placeholder="Search issue or item…"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ flex: '1 1 180px', padding: '0.45rem 0.7rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', background: '#fff' }}
            />

            {(spaceFilter !== 'ALL' || categoryFilter !== 'ALL' || severityFilter !== 'ALL' || issuesOnly || photosOnly || searchText) && (
              <button
                type="button"
                onClick={() => { setSpaceFilter('ALL'); setCategoryFilter('ALL'); setSeverityFilter('ALL'); setIssuesOnly(false); setPhotosOnly(false); setSearchText(''); }}
                style={{ padding: '0.45rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}
              >
                Reset
              </button>
            )}
          </div>

          {filteredSpaces.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
              No inspection items match the selected filters.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {filteredSpaces.map((sp) => (
                <div key={sp.spaceName} style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden' }}>
                  {/* Space Banner matching B2C PDF */}
                  <div style={{ background: '#0655a2', color: '#ffffff', padding: '0.6rem 1rem', fontWeight: 700, fontSize: '0.9rem', letterSpacing: '0.02em' }}>
                    QUALITY CHECK: {sp.spaceName}
                  </div>

                  {sp.categories.map((cat) => (
                    <div key={cat.category}>
                      {/* Category Sub-banner matching B2C PDF */}
                      <div style={{ background: '#f8b516', color: '#1e293b', padding: '0.4rem 1rem', fontWeight: 700, fontSize: '0.84rem' }}>
                        {cat.category} ({cat.items.length})
                      </div>

                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                          <thead>
                            <tr style={{ background: '#4b5563', color: '#ffffff' }}>
                              <th style={{ width: '56px', padding: '0.45rem 0.6rem', textAlign: 'center', fontSize: '0.75rem' }}>S. NO.</th>
                              <th style={{ padding: '0.45rem 0.75rem', textAlign: 'left', fontSize: '0.75rem' }}>ISSUE / CHECK ITEM</th>
                              <th style={{ width: '110px', padding: '0.45rem 0.6rem', textAlign: 'center', fontSize: '0.75rem' }}>SEVERITY</th>
                              <th style={{ width: '120px', padding: '0.45rem 0.6rem', textAlign: 'center', fontSize: '0.75rem' }}>STATUS</th>
                              <th style={{ width: '210px', padding: '0.45rem 0.75rem', textAlign: 'center', fontSize: '0.75rem' }}>PICTURE</th>
                            </tr>
                          </thead>
                          <tbody>
                            {cat.items.map((row) => (
                              <tr key={row.serialNo} style={{ borderBottom: '1px solid #e2e8f0', background: row.isIssue ? '#fffbeb' : '#ffffff' }}>
                                <td style={{
                                  textAlign: 'center',
                                  fontWeight: 700,
                                  color: row.severity === 'COSMETIC' ? '#1e293b' : '#ffffff',
                                  background: getSeverityStripColor(row.severity),
                                  padding: '0.6rem 0.4rem',
                                }}>
                                  {row.serialNo}
                                </td>
                                <td style={{ padding: '0.65rem 0.85rem', verticalAlign: 'middle' }}>
                                  <div style={{ fontWeight: 600, color: '#0f172a' }}>{row.item}</div>
                                  {row.remarks && (
                                    <div style={{ marginTop: '0.25rem', color: '#b91c1c', fontSize: '0.8rem' }}>
                                      <strong>Remark:</strong> {row.remarks}
                                    </div>
                                  )}
                                </td>
                                <td style={{ textAlign: 'center', padding: '0.5rem' }}>
                                  <span style={{
                                    padding: '2px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700,
                                    background: row.severity === 'MAJOR' ? '#dbeafe' : row.severity === 'COSMETIC' ? '#f1f5f9' : '#e0f2fe',
                                    color: row.severity === 'MAJOR' ? '#1e40af' : '#334155',
                                  }}>
                                    {row.severity}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'center', padding: '0.5rem' }}>
                                  <span style={{
                                    padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 600,
                                    background: row.isIssue ? '#fee2e2' : '#dcfce7',
                                    color: row.isIssue ? '#991b1b' : '#166534',
                                  }}>
                                    {row.answer}
                                  </span>
                                </td>
                                <td style={{ padding: '0.5rem', textAlign: 'center' }}>
                                  {row.photos.length > 0 ? (
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
                                      {row.photos.map((pic, pIdx) => (
                                        <img
                                          key={pIdx}
                                          src={pic}
                                          alt={`Check ${row.serialNo}`}
                                          onClick={() => setLightboxImg(pic)}
                                          style={{ width: '92px', height: '92px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1', cursor: 'zoom-in' }}
                                        />
                                      ))}
                                    </div>
                                  ) : (
                                    <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>—</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* List of Spaces — exact B2C table & expandable detail cards */}
      <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '0.875rem 1.25rem',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#111827' }}>
            List of Spaces ({property.inspectionDetail.length})
          </h2>
          {property.inspectionDetail.length > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={expandAll}
                style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                Expand All
              </button>
              <button
                type="button"
                onClick={collapseAll}
                style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
              >
                Collapse All
              </button>
            </div>
          )}
        </div>

        {b2cLoading ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
            Syncing live inspection checklist & photos from B2C portal...
          </div>
        ) : property.inspectionDetail.length === 0 ? (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
            {property.reportUrl ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ fontWeight: 600, color: '#0f172a' }}>
                  Pre-Portal Zoho Record — Detailed checklist is not in B2C, but the historical PDF report is available.
                </div>
                <button
                  type="button"
                  onClick={() => window.open(property.reportUrl, '_blank', 'noopener,noreferrer')}
                  style={{
                    padding: '0.6rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#0655a2',
                    color: '#ffffff',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                  }}
                >
                  📄 Open Historical PDF Report
                </button>
              </div>
            ) : (
              b2cError || 'No B2C inspection checklist data has been synced for this property yet.'
            )}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa' }}>
                  {['No.', 'Space', 'Area Measurement', 'Quality', 'Brand Check', 'Material Check', 'Dimension Check', ''].map((h, idx) => (
                    <th
                      key={idx}
                      style={{
                        padding: '0.625rem 1rem',
                        textAlign: idx >= 2 && idx <= 6 ? 'center' : 'left',
                        borderBottom: '2px solid #dee2e6',
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        color: '#495057',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {property.inspectionDetail.map((space, i) => {
                  const insp = space.inspection || {};
                  const isExpanded = expandedSpaces.has(i);
                  const hasReport = Boolean(insp.report?.issue || (insp.report?.pictures?.length ?? 0) > 0);
                  const spaceName =
                    space.inspectionTypes === 'COMMON_AREA' || space.inspectionTypes === 'EXTERNAL'
                      ? space.otherSpaceName || 'Other Space'
                      : space.inspectionTypes || `Space ${i + 1}`;

                  const checkIcon = (
                    <span style={{ color: '#6CBE00', fontSize: '16px', fontWeight: 700 }}>✓</span>
                  );
                  const dashIcon = <span style={{ color: '#aaa' }}>–</span>;

                  return (
                    <React.Fragment key={`space-${i}`}>
                      <tr
                        onClick={() => toggleSpace(i)}
                        style={{
                          cursor: 'pointer',
                          backgroundColor: isExpanded ? '#f0f4ff' : '#ffffff',
                        }}
                      >
                        <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', borderBottom: '1px solid #dee2e6' }}>
                          {i + 1}
                        </td>
                        <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', borderBottom: '1px solid #dee2e6', fontWeight: 600 }}>
                          {spaceName}
                          {hasReport && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setReportedIssueModal({
                                  spaceName,
                                  issue: insp.report?.issue || '',
                                  pictures: insp.report?.pictures || [],
                                });
                              }}
                              title="View reported issue"
                              style={{
                                marginLeft: '6px',
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: '#d97706',
                                fontSize: '15px',
                                padding: 0,
                              }}
                            >
                              ⚠
                            </button>
                          )}
                        </td>
                        <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', borderBottom: '1px solid #dee2e6', textAlign: 'center' }}>
                          {(insp.measurement?.length ?? 0) > 0 ? checkIcon : dashIcon}
                        </td>
                        <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', borderBottom: '1px solid #dee2e6', textAlign: 'center' }}>
                          {(insp.quality?.length ?? 0) > 0 ? checkIcon : dashIcon}
                        </td>
                        <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', borderBottom: '1px solid #dee2e6', textAlign: 'center' }}>
                          {(insp.brand?.length ?? 0) > 0 ? checkIcon : dashIcon}
                        </td>
                        <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', borderBottom: '1px solid #dee2e6', textAlign: 'center' }}>
                          {(insp.material?.length ?? 0) > 0 ? checkIcon : dashIcon}
                        </td>
                        <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', borderBottom: '1px solid #dee2e6', textAlign: 'center' }}>
                          {(insp.dimension?.length ?? 0) > 0 ? checkIcon : dashIcon}
                        </td>
                        <td style={{ padding: '0.625rem 1rem', fontSize: '0.875rem', borderBottom: '1px solid #dee2e6', textAlign: 'center', color: '#0066cc' }}>
                          {isExpanded ? '▲' : '▼'}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr>
                          <td colSpan={8} style={{ borderBottom: '2px solid #dee2e6', padding: 0 }}>
                            <div
                              style={{
                                borderTop: '2px solid #f1f5f7',
                                padding: '12px',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                                gap: '10px',
                              }}
                            >
                              {(insp.images?.length ?? 0) > 0 && (
                                <div style={{ gridColumn: '1 / -1', backgroundColor: '#F2F8FF', borderRadius: '4px' }}>
                                  <h5 style={{ margin: 0, padding: '12px 15px', fontSize: '0.875rem', fontWeight: 600, color: '#000', backgroundColor: '#FDB93F', borderTopLeftRadius: '4px', borderTopRightRadius: '4px' }}>
                                    Pictures of the space ✓
                                  </h5>
                                  <div style={{ padding: '10px 15px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                    {insp.images.map((img, j) => (
                                      <a key={j} href={img} target="_blank" rel="noopener noreferrer">
                                        <div
                                          style={{
                                            width: '100px',
                                            height: '100px',
                                            backgroundImage: `url(${img})`,
                                            backgroundSize: 'cover',
                                            backgroundPosition: 'center',
                                            backgroundColor: '#f8f9fa',
                                            borderRadius: '6px',
                                            border: '1px solid #dee2e6',
                                          }}
                                        />
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {(insp.measurement?.length ?? 0) > 0 && (
                                <div style={{ backgroundColor: '#F2F8FF', borderRadius: '4px' }}>
                                  <h5 style={{ margin: 0, padding: '12px 15px', fontSize: '0.875rem', fontWeight: 600, color: '#000', backgroundColor: '#FDB93F', borderTopLeftRadius: '4px', borderTopRightRadius: '4px' }}>
                                    Area Measurement ✓
                                  </h5>
                                  <div style={{ padding: '8px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
                                      <thead>
                                        <tr>
                                          {['No.', 'Length (mm)', 'Breadth (mm)', 'Total (in²)'].map((h) => (
                                            <th key={h} style={{ padding: '4px 8px', textAlign: 'left', borderBottom: '1px solid #eff2f7', fontWeight: 600, color: '#555', fontSize: '0.75rem' }}>
                                              {h}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {insp.measurement.map((m, j) => (
                                          <tr key={j}>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{j + 1}</td>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{m.length || '–'}</td>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{m.breadth || '–'}</td>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{m.total || '–'}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}

                              {(insp.brand?.length ?? 0) > 0 && (
                                <div style={{ backgroundColor: '#F2F8FF', borderRadius: '4px' }}>
                                  <h5 style={{ margin: 0, padding: '12px 15px', fontSize: '0.875rem', fontWeight: 600, color: '#000', backgroundColor: '#FDB93F', borderTopLeftRadius: '4px', borderTopRightRadius: '4px' }}>
                                    Brand Check ✓
                                  </h5>
                                  <div style={{ padding: '8px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
                                      <thead>
                                        <tr>
                                          {['No.', 'Item', 'Brand'].map((h) => (
                                            <th key={h} style={{ padding: '4px 8px', textAlign: 'left', borderBottom: '1px solid #eff2f7', fontWeight: 600, color: '#555', fontSize: '0.75rem' }}>
                                              {h}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {insp.brand.map((b, j) => (
                                          <tr key={j}>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{j + 1}</td>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{b.item || b.name || '–'}</td>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{b.selectedBrand || b.selectedAnser || b.answer || b.brand || '–'}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}

                              {(insp.material?.length ?? 0) > 0 && (
                                <div style={{ backgroundColor: '#F2F8FF', borderRadius: '4px' }}>
                                  <h5 style={{ margin: 0, padding: '12px 15px', fontSize: '0.875rem', fontWeight: 600, color: '#000', backgroundColor: '#FDB93F', borderTopLeftRadius: '4px', borderTopRightRadius: '4px' }}>
                                    Material Check ✓
                                  </h5>
                                  <div style={{ padding: '8px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
                                      <thead>
                                        <tr>
                                          {['No.', 'Item', 'Material'].map((h) => (
                                            <th key={h} style={{ padding: '4px 8px', textAlign: 'left', borderBottom: '1px solid #eff2f7', fontWeight: 600, color: '#555', fontSize: '0.75rem' }}>
                                              {h}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {insp.material.map((m, j) => (
                                          <tr key={j}>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{j + 1}</td>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{m.item || m.name || '–'}</td>
                                            <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{m.selectedMaterial || m.selectedAnser || m.answer || m.material || '–'}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}

                              {(insp.dimension?.length ?? 0) > 0 && (
                                <div style={{ backgroundColor: '#F2F8FF', borderRadius: '4px' }}>
                                  <h5 style={{ margin: 0, padding: '12px 15px', fontSize: '0.875rem', fontWeight: 600, color: '#000', backgroundColor: '#FDB93F', borderTopLeftRadius: '4px', borderTopRightRadius: '4px' }}>
                                    Dimension Check ✓
                                  </h5>
                                  <div style={{ padding: '8px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
                                      <thead>
                                        <tr>
                                          {['No.', 'Item', 'Value'].map((h) => (
                                            <th key={h} style={{ padding: '4px 8px', textAlign: 'left', borderBottom: '1px solid #eff2f7', fontWeight: 600, color: '#555', fontSize: '0.75rem' }}>
                                              {h}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {insp.dimension.map((d, j) => {
                                          const bVal = d.breadth || d.bredth;
                                          const dimDisplay = d.singleField || (d.length && bVal ? `${d.length} × ${bVal}` : d.selectedAnser || d.value || '–');
                                          return (
                                            <tr key={j}>
                                              <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{j + 1}</td>
                                              <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{d.item || d.name || '–'}</td>
                                              <td style={{ padding: '6px 8px', borderTop: '1px solid #eff2f7' }}>{dimDisplay}</td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              )}

                              {(insp.quality?.length ?? 0) > 0 && (
                                <div style={{ gridColumn: '1 / -1', backgroundColor: '#F2F8FF', borderRadius: '4px' }}>
                                  <h5 style={{ margin: 0, padding: '12px 15px', fontSize: '0.875rem', fontWeight: 600, color: '#000', backgroundColor: '#FDB93F', borderTopLeftRadius: '4px', borderTopRightRadius: '4px' }}>
                                    Quality ✓
                                  </h5>
                                  <div style={{ padding: '10px 15px' }}>
                                    <ol style={{ margin: 0, paddingLeft: '17px' }}>
                                      {insp.quality.map((q, j) => (
                                        <li key={j} style={{ color: '#363636', fontSize: '12px', lineHeight: '22px', marginBottom: '10px' }}>
                                          <strong style={{ fontSize: '13px' }}>{q.item || `Item ${j + 1}`}</strong>
                                          <span style={{ display: 'block', paddingLeft: '14px', marginTop: '4px', marginBottom: '3px' }}>
                                            › {q.selectedAnser || q.status || '–'}
                                          </span>
                                          {(q.pictures?.length ?? 0) > 0 && (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '5px' }}>
                                              {q.pictures.map((pic, k) => (
                                                <a key={k} href={pic} target="_blank" rel="noopener noreferrer">
                                                  <div
                                                    style={{
                                                      width: '100px',
                                                      height: '100px',
                                                      backgroundImage: `url(${pic})`,
                                                      backgroundSize: 'cover',
                                                      backgroundPosition: 'center',
                                                      backgroundColor: '#f8f9fa',
                                                      borderRadius: '6px',
                                                      border: '1px solid #dee2e6',
                                                    }}
                                                  />
                                                </a>
                                              ))}
                                            </div>
                                          )}
                                          {q.issue && (
                                            <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#b91c1c' }}>
                                              <strong>Reported issue:- </strong>
                                              {q.issue}
                                            </p>
                                          )}
                                        </li>
                                      ))}
                                    </ol>
                                  </div>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QC Validation Notice (Mobile App Only) */}
      {!isValidated && (
        <div style={{ ...cardStyle, border: '1px solid #fde68a', backgroundColor: '#fffbeb' }}>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: '#92400e', marginBottom: '0.35rem' }}>
            Pending Mobile App Validation
          </div>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#78350f' }}>
            Validation can only be performed by the allotted Validator (City Lead or another Engineer) in the mobile app.
          </p>
        </div>
      )}

      {/* Reported Issue Popup (matches B2C ⚠ icon click) */}
      {reportedIssueModal && (
        <div
          onClick={() => setReportedIssueModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '10px',
              maxWidth: '520px',
              width: '100%',
              padding: '1.25rem',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                ⚠ Reported Issue — {reportedIssueModal.spaceName}
              </h3>
              <button
                type="button"
                onClick={() => setReportedIssueModal(null)}
                style={{ border: 'none', background: 'none', fontSize: '1.1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#334155', margin: '0 0 1rem' }}>
              {reportedIssueModal.issue || 'No text description provided.'}
            </p>
            {reportedIssueModal.pictures?.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {reportedIssueModal.pictures.map((pic, idx) => (
                  <a key={idx} href={pic} target="_blank" rel="noopener noreferrer">
                    <img
                      src={pic}
                      alt={`Issue ${idx + 1}`}
                      style={{ width: '96px', height: '96px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e2e8f0' }}
                    />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {/* Photo Lightbox */}
      {lightboxImg && (
        <div
          onClick={() => setLightboxImg(null)}
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.85)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1.5rem',
          }}
        >
          <img
            src={lightboxImg}
            alt="Inspection photo"
            style={{ maxWidth: '92vw', maxHeight: '88vh', borderRadius: '8px', boxShadow: '0 25px 50px rgba(0,0,0,0.4)' }}
          />
        </div>
      )}
    </div>
  );
}
