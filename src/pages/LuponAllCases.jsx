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

const CIVIL_INCIDENT_TYPES = new Set([
  'collection sum of money',
  'property boundary dispute',
  'breach of contract',
  'utang',
  'hangganan nin daga',
]);

const CRIMINAL_INCIDENT_TYPES = new Set([
  'unjust vexation',
  'noise / nuisance',
  'slight physical injuries',
  'malicious mischief',
  'away-kapitbahay',
  'paninirang-puri',
  'nawawarang gamit',
  'shoplifting',
  'aksidente o pagkaraot nin property',
]);

function resolveNatureCategory(caseRecord) {
  if (
    caseRecord?.caseNatureCategory === 'Civil' ||
    caseRecord?.caseNatureCategory === 'Criminal'
  ) {
    return caseRecord.caseNatureCategory;
  }

  const incident = (caseRecord?.incidentType || '').trim().toLowerCase();
  if (CIVIL_INCIDENT_TYPES.has(incident)) return 'Civil';
  if (CRIMINAL_INCIDENT_TYPES.has(incident)) return 'Criminal';

  const narrative = (caseRecord?.incidentNarrative || '').trim().toLowerCase();
  if (narrative.startsWith('civil')) return 'Civil';
  if (narrative.startsWith('criminal')) return 'Criminal';

  return 'Civil';
}

function resolveActionTakenKey(caseRecord) {
  if (caseRecord?.caseStatus === 'Conciliation') return 'conciliation';
  if (caseRecord?.caseStatus === 'Active_Mediation') return 'mediation';
  if (
    caseRecord?.validationStatus === 'Pending' ||
    caseRecord?.caseStatus === 'Pending'
  ) {
    return 'pending';
  }
  return 'pending';
}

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
  const [actionFilter, setActionFilter] = useState('all');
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
        const natureCategory = resolveNatureCategory(c);
        const actionTakenKey = resolveActionTakenKey(c);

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
          natureCategory,
          actionTakenKey,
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

  // Base cases matching the current search query (used to compute live filter counts)
  const searchMatchedCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return brgyCases;

    return brgyCases.filter((item) => {
      const matchesId = item.id.toLowerCase().includes(q);
      const matchesParties = item.parties.toLowerCase().includes(q);
      const matchesNature = item.nature.toLowerCase().includes(q);
      const matchesNatureCategory = item.natureCategory
        .toLowerCase()
        .includes(q);
      const matchesAction = item.actionTakenKey.toLowerCase().includes(q);
      return (
        matchesId ||
        matchesParties ||
        matchesNature ||
        matchesNatureCategory ||
        matchesAction
      );
    });
  }, [brgyCases, searchQuery]);

  // Cases matching search + Nature + Action Taken (used for Tab counts)
  const attributeFilteredCases = useMemo(() => {
    return searchMatchedCases.filter((item) => {
      if (natureFilter !== 'all' && item.natureCategory !== natureFilter) {
        return false;
      }
      if (actionFilter !== 'all' && item.actionTakenKey !== actionFilter) {
        return false;
      }
      return true;
    });
  }, [searchMatchedCases, natureFilter, actionFilter]);

  // Live counts for Tabs (Lahat, Blotter, KP Cases, Priority)
  const tabCounts = useMemo(() => {
    return {
      all: attributeFilteredCases.length,
      blotter: attributeFilteredCases.filter((c) => c.typeKey === 'blotter')
        .length,
      kp: attributeFilteredCases.filter((c) => c.typeKey === 'kp').length,
      priority: attributeFilteredCases.filter((c) => c.isPriority).length,
    };
  }, [attributeFilteredCases]);

  // Live counts for Nature dropdown (Civil, Criminal) respecting active tab, search & action filter
  const natureCounts = useMemo(() => {
    const scope = searchMatchedCases.filter((item) => {
      if (activeTab === 'blotter' && item.typeKey !== 'blotter') return false;
      if (activeTab === 'kp' && item.typeKey !== 'kp') return false;
      if (activeTab === 'priority' && !item.isPriority) return false;
      if (actionFilter !== 'all' && item.actionTakenKey !== actionFilter) {
        return false;
      }
      return true;
    });

    return {
      Civil: scope.filter((c) => c.natureCategory === 'Civil').length,
      Criminal: scope.filter((c) => c.natureCategory === 'Criminal').length,
    };
  }, [searchMatchedCases, activeTab, actionFilter]);

  // Live counts for Action Taken dropdown (Conciliation, Mediation, Pending)
  const actionCounts = useMemo(() => {
    const scope = searchMatchedCases.filter((item) => {
      if (activeTab === 'blotter' && item.typeKey !== 'blotter') return false;
      if (activeTab === 'kp' && item.typeKey !== 'kp') return false;
      if (activeTab === 'priority' && !item.isPriority) return false;
      if (natureFilter !== 'all' && item.natureCategory !== natureFilter) {
        return false;
      }
      return true;
    });

    return {
      conciliation: scope.filter((c) => c.actionTakenKey === 'conciliation')
        .length,
      mediation: scope.filter((c) => c.actionTakenKey === 'mediation').length,
      pending: scope.filter((c) => c.actionTakenKey === 'pending').length,
    };
  }, [searchMatchedCases, activeTab, natureFilter]);

  const tabs = [
    { key: 'all', label: 'Lahat', count: tabCounts.all },
    { key: 'blotter', label: 'Blotter', count: tabCounts.blotter },
    { key: 'kp', label: 'KP Cases', count: tabCounts.kp },
    { key: 'priority', label: 'Priority', count: tabCounts.priority },
  ];

  const filteredCases = useMemo(() => {
    return attributeFilteredCases.filter((item) => {
      if (activeTab === 'blotter' && item.typeKey !== 'blotter') return false;
      if (activeTab === 'kp' && item.typeKey !== 'kp') return false;
      if (activeTab === 'priority' && !item.isPriority) return false;
      return true;
    });
  }, [attributeFilteredCases, activeTab]);

  const nextPreviewCaseNumber = `2026-011-${String(cases.length + 1).padStart(
    3,
    '0'
  )}`;

  const handleCreateCase = (newRecord) => {
    const parts = (newRecord.parties || '').split(/\s+vs\.?\s+/i);
    const complainantName = parts[0]?.trim() || 'Walk-In Complainant';
    const respondentName = parts[1]?.trim() || 'Walk-In Respondent';
    const isBlotter = newRecord.recordType === 'Blotter';

    submitComplaint({
      barangayName: barangay,
      filingSource: 'Walk_In',
      reportType: isBlotter ? 'blotter' : 'kp',
      validationStatus: 'Validated',
      caseStatus: isBlotter ? 'Blotter_Recorded' : 'Active_Mediation',
      attentionBadge: isBlotter ? 'For certification' : 'In Mediation',
      incidentType: newRecord.nature,
      caseNatureCategory: newRecord.caseNatureCategory,
      purokZone: 'Zone 1',
      incidentNarrative: `${newRecord.caseNatureCategory} complaint (${newRecord.nature}) encoded at Barangay ${barangay} Lupon Office.`,
      reliefSought: isBlotter
        ? 'Recorded for barangay blotter documentation.'
        : 'Amicable settlement before the Lupon.',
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

  const trimmedSearch = searchQuery.trim();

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
          {/* Tabs + Search / Nature / Action Taken Filter Bar */}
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
                {trimmedSearch && (
                  <span
                    className="cases-search-count-pill"
                    aria-live="polite"
                  >
                    {filteredCases.length}{' '}
                    {filteredCases.length === 1 ? 'case' : 'cases'}
                  </span>
                )}
              </div>

              {/* Nature Sort / Filter (Civil / Criminal with live counts) */}
              <div className="cases-nature-wrapper">
                <select
                  aria-label="Filter by nature"
                  className="cases-nature-select"
                  value={natureFilter}
                  onChange={(e) => setNatureFilter(e.target.value)}
                >
                  <option value="all">
                    Nature ({natureCounts.Civil + natureCounts.Criminal})
                  </option>
                  <option value="Civil">Civil ({natureCounts.Civil})</option>
                  <option value="Criminal">
                    Criminal ({natureCounts.Criminal})
                  </option>
                </select>
                <ChevronDown
                  size={14}
                  strokeWidth={2}
                  className="cases-nature-chevron"
                  aria-hidden="true"
                />
              </div>

              {/* Action Taken Sort / Filter (Conciliation / Mediation / Pending with live counts) */}
              <div className="cases-nature-wrapper">
                <select
                  aria-label="Filter by action taken"
                  className="cases-nature-select"
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                >
                  <option value="all">
                    Action Taken (
                    {actionCounts.conciliation +
                      actionCounts.mediation +
                      actionCounts.pending}
                    )
                  </option>
                  <option value="conciliation">
                    Conciliation ({actionCounts.conciliation})
                  </option>
                  <option value="mediation">
                    Mediation ({actionCounts.mediation})
                  </option>
                  <option value="pending">
                    Pending ({actionCounts.pending})
                  </option>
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
            <span>CASE & PARTIES</span>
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
              {trimmedSearch
                ? `Found ${filteredCases.length} ${
                    filteredCases.length === 1 ? 'case' : 'cases'
                  } matching "${trimmedSearch}" (of ${brgyCases.length} total)`
                : `Showing ${filteredCases.length === 0 ? 0 : 1}–${
                    filteredCases.length
                  } of ${attributeFilteredCases.length} filtered cases (${
                    brgyCases.length
                  } total)`}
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