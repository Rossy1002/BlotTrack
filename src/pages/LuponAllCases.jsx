import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Search,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  FileCheck2,
  Plus,
} from 'lucide-react';
import LuponLayout from '../components/LuponLayout';
import NewCaseModal from '../components/NewCaseModal';
import { useBlotTrack } from '../context/BlotTrackContext';
import './LuponAllCases.css';

function formatSubmittedLabel(isoString) {
  if (!isoString) return 'November 3, 2026';
  if (isoString.startsWith('2026-11-03')) {
    const timePart = isoString.slice(11, 16);
    if (!timePart) return 'Today';
    const [hStr, mStr] = timePart.split(':');
    let h = Number(hStr);
    const suffix = h >= 12 ? 'PM' : 'AM';
    if (h === 0) h = 12;
    else if (h > 12) h -= 12;
    return `Today, ${h}:${mStr} ${suffix}`;
  }
  const [y, m, d] = isoString.slice(0, 10).split('-').map(Number);
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  if (!y || !m || !d) return isoString;
  return `${months[m - 1]} ${d}, ${y}`;
}

function isWeekendDate(isoString) {
  if (!isoString) return false;
  const dt = new Date(isoString.slice(0, 10) + 'T12:00:00');
  const day = dt.getDay();
  return day === 0 || day === 6;
}

function getPartiesLabel(caseRecord) {
  const cName = caseRecord?.complainants?.[0]?.fullName || 'Complainant';
  const rName = caseRecord?.respondents?.[0]?.fullName;
  if (!rName || rName === 'N/A') return cName;
  return `${cName} vs. ${rName}`;
}

function LuponAllCases({ language = 'bikol', onLanguageChange }) {
  const navigate = useNavigate();
  const {
    currentUser,
    cases,
    submitComplaint,
    updateCaseRecord,
  } = useBlotTrack();

  const barangay = currentUser?.barangayName || 'Abella';
  const canEncodeCases =
    !currentUser?.role ||
    currentUser.role === 'Secretary' ||
    currentUser.role === 'Chairman';

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [natureFilter, setNatureFilter] = useState('all');
  const [isNewCaseOpen, setIsNewCaseOpen] = useState(false);

  const brgyCases = useMemo(() => {
    return cases
      .filter(
        (c) =>
          !c.isArchived &&
          c.barangayName.toLowerCase() === barangay.toLowerCase()
      )
      .map((c) => {
        const isBlotterOnly =
          c.reportType === 'blotter' ||
          c.attentionBadge === 'For certification';
        const isPriority =
          c.validationStatus === 'Pending' || Boolean(c.attentionLabel);

        let targetLabel = c.attentionBadge || 'In Mediation';
        let targetTone = 'green';
        let targetIcon = 'clock';

        if (c.validationStatus === 'Pending') {
          targetLabel = c.attentionBadge || 'Pending review';
          targetTone = 'peach';
          targetIcon = 'clock';
        } else if (isBlotterOnly) {
          targetLabel = c.attentionBadge || 'For certification';
          targetTone = 'peach';
          targetIcon = 'doc';
        } else if (c.caseStatus === 'Conciliation') {
          targetLabel = 'Conciliation';
          targetTone = 'green';
          targetIcon = 'docCheck';
        } else if (c.caseStatus === 'Active_Mediation') {
          targetLabel = c.attentionBadge || 'In Mediation';
          targetTone = 'green';
          targetIcon = 'docCheck';
        }

        return {
          raw: c,
          caseId: c.caseId,
          id: c.caseNumber,
          parties: getPartiesLabel(c),
          type: isBlotterOnly ? 'BLOTTER' : 'KP CASE',
          typeKey: isBlotterOnly ? 'blotter' : 'kp',
          nature: c.incidentType || 'General Complaint',
          isWeekend: isWeekendDate(c.dateFiled),
          isPriority,
          submitted: formatSubmittedLabel(c.dateFiled),
          targetLabel,
          targetTone,
          targetIcon,
          canConvertToKp: isBlotterOnly && canEncodeCases,
        };
      });
  }, [cases, barangay, canEncodeCases]);

  const priorityCount = brgyCases.filter((c) => c.isPriority).length;

  const availableNatures = useMemo(() => {
    return Array.from(new Set(brgyCases.map((c) => c.nature))).sort();
  }, [brgyCases]);

  const tabs = [
    { key: 'all', label: 'Lahat', count: brgyCases.length },
    { key: 'blotter', label: 'Blotter' },
    { key: 'kp', label: 'KP Cases' },
    { key: 'priority', label: 'Priority' },
  ];

  const filteredCases = useMemo(() => {
    return brgyCases.filter((item) => {
      if (activeTab === 'blotter' && item.typeKey !== 'blotter') return false;
      if (activeTab === 'kp' && item.typeKey !== 'kp') return false;
      if (activeTab === 'priority' && !item.isPriority) return false;

      if (natureFilter !== 'all' && item.nature !== natureFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = item.id.toLowerCase().includes(q);
        const matchesParties = item.parties.toLowerCase().includes(q);
        const matchesNature = item.nature.toLowerCase().includes(q);
        if (!matchesId && !matchesParties && !matchesNature) return false;
      }

      return true;
    });
  }, [brgyCases, activeTab, natureFilter, searchQuery]);

  const nextPreviewCaseNumber = `2026-011-${String(cases.length + 1).padStart(
    3,
    '0'
  )}`;

  const handleCreateCase = (newRecord) => {
    const parts = (newRecord.parties || '').split(/\s+vs\.?\s+/i);
    const complainantName = parts[0]?.trim() || 'Walk-In Complainant';
    const respondentName = parts[1]?.trim() || 'Walk-In Respondent';

    submitComplaint({
      barangayName: barangay,
      filingSource: 'Walk_In',
      reportType: 'kp',
      incidentType: newRecord.nature,
      purokZone: 'Zone 1',
      incidentNarrative: `${newRecord.caseNatureCategory} complaint (${newRecord.nature}) encoded at Barangay ${barangay} Lupon Office.`,
      reliefSought: 'Amicable settlement before the Lupon.',
      complainants: [
        {
          partyId: Date.now() + 1,
          fullName: complainantName,
          mobileNumber: '09170000000',
          address: `Brgy. ${barangay}, Naga City`,
        },
      ],
      respondents: [
        {
          partyId: Date.now() + 2,
          fullName: respondentName,
          mobileNumber: '09180000000',
          address: `Brgy. ${barangay}, Naga City`,
        },
      ],
      evidence: [],
    });
  };

  const handleConvertToKp = (e, caseRecord) => {
    e.stopPropagation();
    updateCaseRecord(
      caseRecord.caseId,
      {
        reportType: 'kp',
        validationStatus: 'Validated',
        caseStatus: 'Active_Mediation',
        attentionBadge: 'In Mediation',
      },
      `Converted blotter ${caseRecord.id} to Katarungang Pambarangay (KP) case.`
    );
  };

  const renderTargetIcon = (iconType) => {
    if (iconType === 'doc') return <FileText size={13} strokeWidth={2} />;
    if (iconType === 'docCheck')
      return <FileCheck2 size={13} strokeWidth={2} />;
    return <Clock size={13} strokeWidth={2} />;
  };

  return (
    <LuponLayout language={language} onLanguageChange={onLanguageChange}>
      <div className="all-cases-container">
        {/* Top Date, Page Heading & Encode New Case CTA */}
        <header className="all-cases-header all-cases-header-row">
          <div>
            <p className="all-cases-eyebrow">MARTES, NOBYEMBRE 3, 2026</p>
            <h1 className="all-cases-title">Gabos na kaso</h1>
            <p className="all-cases-subtitle">Lista kan blotter asin KP case.</p>
          </div>

          {canEncodeCases && (
            <button
              type="button"
              className="all-cases-encode-btn"
              onClick={() => setIsNewCaseOpen(true)}
            >
              <Plus size={16} strokeWidth={2.4} />
              <span>
                {language === 'en'
                  ? 'Encode New Case'
                  : 'Mag-encode nin bagong kaso'}
              </span>
            </button>
          )}
        </header>

        {/* Priority Alert Banner */}
        {priorityCount > 0 && (
          <div className="weekend-priority-banner" role="status">
            <div className="weekend-banner-left">
              <Bell
                size={18}
                strokeWidth={2}
                className="weekend-banner-icon"
                aria-hidden="true"
              />
              <div>
                <p className="weekend-banner-title">
                  {priorityCount}{' '}
                  {language === 'en'
                    ? 'filings require priority review'
                    : 'na kaso an kaipuhan nin priority review'}
                </p>
                <p className="weekend-banner-sub">
                  {language === 'en'
                    ? 'Pending verification or approaching Lupon deadline.'
                    : 'Bagong sumite o harani na an deadline. Repasuhon muna an mga ini.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="weekend-banner-link"
              onClick={() => setActiveTab('priority')}
            >
              View priority cases
            </button>
          </div>
        )}

        {/* Main Table Card */}
        <section className="cases-card" aria-label="Cases table">
          {/* Tabs + Search / Nature Filter Bar */}
          <div className="cases-toolbar">
            <div className="cases-tabs" role="tablist">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`cases-tab-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span className="cases-tab-count">{tab.count}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="cases-filters">
              <div className="cases-search-box">
                <Search
                  size={14}
                  strokeWidth={2}
                  className="cases-search-icon"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  className="cases-search-input"
                  placeholder="Pangalan o case number"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="cases-nature-wrapper">
                <select
                  aria-label="Filter by nature"
                  className="cases-nature-select"
                  value={natureFilter}
                  onChange={(e) => setNatureFilter(e.target.value)}
                >
                  <option value="all">Nature</option>
                  {availableNatures.map((nat) => (
                    <option key={nat} value={nat}>
                      {nat}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  strokeWidth={2}
                  className="cases-nature-chevron"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {/* Column Header Row */}
          <div className="cases-table-head">
            <span>CASE &amp; PARTIES</span>
            <span>TYPE</span>
            <span>SUBMITTED</span>
            <span>TARGET</span>
            <span aria-hidden="true" />
          </div>

          {/* Case Rows */}
          <div className="cases-table-body">
            {filteredCases.length === 0 ? (
              <div className="cases-table-row">
                <div className="case-col-main">
                  <p className="case-parties-text">
                    {language === 'en'
                      ? 'No matching cases found.'
                      : 'Mayo nin nahanap na kaso.'}
                  </p>
                </div>
              </div>
            ) : (
              filteredCases.map((item) => (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  className="cases-table-row"
                  onClick={() =>
                    navigate(`/lupon-cases/${item.id}`, {
                      state: { caseItem: item },
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/lupon-cases/${item.id}`, {
                        state: { caseItem: item },
                      });
                    }
                  }}
                >
                  {/* Col 1: Case & Parties */}
                  <div className="case-col-main">
                    <p className="case-id-text">{item.id}</p>
                    <p className="case-parties-text">{item.parties}</p>
                  </div>

                  {/* Col 2: Type Pill */}
                  <div className="case-col-type">
                    <span
                      className={`case-type-pill ${
                        item.typeKey === 'kp' ? 'is-kp' : 'is-blotter'
                      }`}
                    >
                      {item.type}
                    </span>
                  </div>

                  {/* Col 3: Submitted */}
                  <div className="case-col-submitted">
                    {item.isWeekend && (
                      <span className="case-weekend-tag">WEEKEND</span>
                    )}
                    <p className="case-submitted-time">{item.submitted}</p>
                  </div>

                  {/* Col 4: Target Status Pill + Optional Convert to KP Button */}
                  <div className="case-col-target">
                    <span
                      className={`case-target-pill is-${item.targetTone}`}
                    >
                      {renderTargetIcon(item.targetIcon)}
                      <span>{item.targetLabel}</span>
                    </span>

                    {item.canConvertToKp && (
                      <button
                        type="button"
                        className="convert-kp-btn"
                        onClick={(e) => handleConvertToKp(e, item)}
                      >
                        Convert to KP
                      </button>
                    )}
                  </div>

                  {/* Col 5: Chevron */}
                  <div className="case-col-arrow">
                    <ChevronRight size={15} strokeWidth={2} />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination Footer */}
          <div className="cases-pagination-bar">
            <span className="cases-showing-text">
              Showing 1–{filteredCases.length} of {brgyCases.length} cases
            </span>

            <div className="cases-page-controls">
              <button type="button" className="cases-page-btn" disabled>
                Previous
              </button>
              <button type="button" className="cases-page-btn" disabled>
                Next
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Add New Case Record Modal */}
      <NewCaseModal
        isOpen={isNewCaseOpen}
        onClose={() => setIsNewCaseOpen(false)}
        onSubmitCase={handleCreateCase}
        caseNumber={nextPreviewCaseNumber}
        dateFiled="November 3, 2026"
        language={language}
      />
    </LuponLayout>
  );
}

export default LuponAllCases;