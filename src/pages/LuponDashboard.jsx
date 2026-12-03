import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Plus,
  FileText,
  Clock,
  Calendar,
  Shield,
  ArrowRight,
  ChevronRight,
  Home,
  Check,
} from 'lucide-react';
import LuponLayout from '../components/LuponLayout';
import NewCaseModal from '../components/NewCaseModal';
import { DEMO_TODAY_DATE } from '../data/demoConfig';
import { useBlotTrack } from '../context/BlotTrackContext';
import './LuponDashboard.css';

function formatTimeParts(time24) {
  if (!time24) return { time: '9:00', meridiem: 'AM' };
  const [hStr, mStr] = time24.split(':');
  let h = Number(hStr);
  const meridiem = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return { time: `${h}:${mStr || '00'}`, meridiem };
}

function getPartiesLabel(caseRecord) {
  const cName = caseRecord?.complainants?.[0]?.fullName || 'Complainant';
  const rName = caseRecord?.respondents?.[0]?.fullName || 'Respondent';
  return `${cName} vs. ${rName}`;
}

function LuponDashboard({ language = 'bikol', onLanguageChange }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, cases, hearings, submitComplaint } = useBlotTrack();

  const barangay =
    currentUser?.barangayName || location.state?.barangay || 'Abella';
  const canEncodeCases =
    !currentUser?.role ||
    currentUser.role === 'Secretary' ||
    currentUser.role === 'Chairman';

  const firstName =
    currentUser?.fullName
      ?.replace(/^(Hon\.|Atty\.|Dra\.|Kagawad)\s+/i, '')
      .split(' ')[0] || 'Maria';
  const rolePrefix =
    currentUser?.role === 'Chairman'
      ? 'Chairman'
      : currentUser?.role === 'Pangkat_Member'
      ? 'Member'
      : 'Secretary';

  const [isNewCaseOpen, setIsNewCaseOpen] = useState(false);
  const [reportBanner, setReportBanner] = useState('');

  // Scope cases & hearings to the active user's barangay
  const brgyCases = cases.filter(
    (c) => c.barangayName.toLowerCase() === barangay.toLowerCase()
  );
  const brgyCaseMap = new Map(brgyCases.map((c) => [c.caseId, c]));
  const brgyCaseByNum = new Map(brgyCases.map((c) => [c.caseNumber, c]));

  const onlinePendingCount = brgyCases.filter(
    (c) => !c.isArchived && c.filingSource === 'Online'
  ).length;
  const reviewQueueCount = brgyCases.filter(
    (c) =>
      !c.isArchived &&
      (c.validationStatus === 'Pending' || Boolean(c.attentionLabel))
  ).length;
  const todayHearings = hearings
    .filter(
      (h) =>
        h.hearingDate === DEMO_TODAY_DATE &&
        h.hearingStatus === 'Scheduled' &&
        (brgyCaseMap.has(h.caseId) || brgyCaseByNum.has(h.caseNumber))
    )
    .sort((a, b) => a.hearingTime.localeCompare(b.hearingTime));
  const activeCasesCount = brgyCases.filter((c) => !c.isArchived).length;

  const attentionRecords = brgyCases
    .filter(
      (c) =>
        !c.isArchived &&
        (Boolean(c.attentionLabel) || c.validationStatus === 'Pending')
    )
    .slice(0, 4);

  // Dynamic zone & complaint category breakdown
  const zoneCounts = {};
  const categoryCounts = {};
  brgyCases.forEach((c) => {
    const z = c.purokZone || 'Zone 1';
    zoneCounts[z] = (zoneCounts[z] || 0) + 1;
    const cat = c.incidentType || 'General Complaint';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  const sortedZones = Object.entries(zoneCounts).sort((a, b) => b[1] - a[1]);
  const topZoneName = sortedZones[0]?.[0] || 'Zone 4';
  const topZoneCount = sortedZones[0]?.[1] || 0;
  const topZonePct =
    brgyCases.length > 0
      ? Math.round((topZoneCount / brgyCases.length) * 100)
      : 0;

  const sortedCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  const maxCatCount = sortedCategories[0]?.[1] || 1;
  const complaintSummaryBars = sortedCategories.map(([label, count]) => ({
    label,
    count,
    percent: Math.max(25, Math.round((count / maxCatCount) * 85)),
  }));

  const nextPreviewCaseNumber = `2026-011-${String(cases.length + 1).padStart(
    3,
    '0'
  )}`;

  const content = {
    bikol: {
      eyebrow: 'MARTES, NOBYEMBRE 3, 2026',
      greeting: `Marhay na aga, ${rolePrefix} ${firstName}`,
      subtitle: 'Ini an kaipuhan nin atensyon mo ngunyan.',
      encodeBtn: 'Mag-encode nin bagong kaso',
      statsAria: 'Estadistika kan kaso',
      kpiCards: [
        {
          id: 'new',
          value: String(onlinePendingCount),
          title: 'Online na isinumite',
          subtitle: 'Gikan sa resident portal',
          icon: FileText,
          tone: 'blue',
        },
        {
          id: 'review',
          value: String(reviewQueueCount),
          title: 'Nakatakdang rebyuhon',
          subtitle: 'Kaipuhan gibuhon',
          icon: Clock,
          tone: 'amber',
        },
        {
          id: 'pending-hearing',
          value: String(todayHearings.length),
          title: 'Pagdangog Ngunyan',
          subtitle: todayHearings[0]
            ? `Sunod sa ${formatTimeParts(todayHearings[0].hearingTime).time} ${
                formatTimeParts(todayHearings[0].hearingTime).meridiem
              }`
            : 'Mayo pang naka-iskedyul',
          icon: Calendar,
          tone: 'blue',
        },
        {
          id: 'active',
          value: String(activeCasesCount),
          title: 'Aktibong Kaso',
          subtitle: `Brgy. ${barangay}`,
          icon: Shield,
          tone: 'blue',
        },
      ],
      attentionHeading: 'Kaipuhan nin atensyon',
      attentionSub: 'Naka-priority base sa deadline',
      allCasesLink: 'Lahat na kaso',
      noAttentionText: 'Gabos na kaso na-review na ngunyan.',
      scheduleHeading: 'Schedule ngunyan',
      scheduleSub: 'Martes, Nobyembre 3',
      calendarLink: 'Kalendaryo',
      noScheduleText: 'Mayo nin naka-iskedyul na pagdangog ngunyan.',
      actionsHeading: 'Mga aksyon',
      actionsSub: 'Mga parating gibuhon kan Lupon',
      actionNewTitle: 'Bagong Case Record',
      actionNewSub: 'I-encode an bagong detalye kan kaso',
      actionScheduleTitle: 'Mag-skedyul nin Hearing',
      actionScheduleSub: 'Magpili nin bakanteng oras',
      actionReportTitle: 'Mag-generate nin Report',
      actionReportSub: 'Monthly KP summary',
      summaryHeading: 'Buod nin mga Reklamo',
      summarySub: 'Mga kaso sa barangay',
      fullReportLink: 'Full report',
      topZoneEyebrow: 'PINAKAMATAAS NA ZONE',
      topZoneName,
      topZoneMeta: `${topZoneCount} cases • ${topZonePct}% of total`,
      complaintTitlesLabel: 'Complaint Titles',
      complaintTotalLabel: `${brgyCases.length} total`,
      casesSuffix: 'cases',
      reportGeneratedNotice: `Nai-generate na an Monthly KP Summary Report para sa Barangay ${barangay} (Nobyembre 2026) — ${brgyCases.length} total cases.`,
    },
    en: {
      eyebrow: 'TUESDAY, NOVEMBER 3, 2026',
      greeting: `Good morning, ${rolePrefix} ${firstName}`,
      subtitle: 'Here is what needs your attention today.',
      encodeBtn: 'Encode new case',
      statsAria: 'Case statistics',
      kpiCards: [
        {
          id: 'new',
          value: String(onlinePendingCount),
          title: 'Online submissions',
          subtitle: 'From resident portal',
          icon: FileText,
          tone: 'blue',
        },
        {
          id: 'review',
          value: String(reviewQueueCount),
          title: 'Scheduled for review',
          subtitle: 'Action needed',
          icon: Clock,
          tone: 'amber',
        },
        {
          id: 'pending-hearing',
          value: String(todayHearings.length),
          title: "Today's Hearings",
          subtitle: todayHearings[0]
            ? `Next at ${formatTimeParts(todayHearings[0].hearingTime).time} ${
                formatTimeParts(todayHearings[0].hearingTime).meridiem
              }`
            : 'None scheduled today',
          icon: Calendar,
          tone: 'blue',
        },
        {
          id: 'active',
          value: String(activeCasesCount),
          title: 'Active Cases',
          subtitle: `Brgy. ${barangay}`,
          icon: Shield,
          tone: 'blue',
        },
      ],
      attentionHeading: 'Needs attention',
      attentionSub: 'Prioritized by deadline',
      allCasesLink: 'All cases',
      noAttentionText: 'All active cases are currently up to date.',
      scheduleHeading: "Today's schedule",
      scheduleSub: 'Tuesday, November 3',
      calendarLink: 'Calendar',
      noScheduleText: 'No hearings scheduled for today.',
      actionsHeading: 'Quick actions',
      actionsSub: 'Frequent Lupon workspace tasks',
      actionNewTitle: 'New Case Record',
      actionNewSub: 'Encode new case details',
      actionScheduleTitle: 'Schedule a Hearing',
      actionScheduleSub: 'Pick an available slot',
      actionReportTitle: 'Generate Report',
      actionReportSub: 'Monthly KP summary',
      summaryHeading: 'Complaint Summary',
      summarySub: 'Cases in barangay',
      fullReportLink: 'Full report',
      topZoneEyebrow: 'HIGHEST INCIDENT ZONE',
      topZoneName,
      topZoneMeta: `${topZoneCount} cases • ${topZonePct}% of total`,
      complaintTitlesLabel: 'Complaint Titles',
      complaintTotalLabel: `${brgyCases.length} total`,
      casesSuffix: 'cases',
      reportGeneratedNotice: `Monthly KP Summary Report generated for Barangay ${barangay} (November 2026) — ${brgyCases.length} total cases.`,
    },
  };

  const t = content[language === 'en' ? 'en' : 'bikol'];

  const handleCreateCase = (newRecord) => {
    const parts = (newRecord.parties || '').split(/\s+vs\.?\s+/i);
    const complainantName = parts[0]?.trim() || 'Walk-In Complainant';
    const respondentName = parts[1]?.trim() || 'Walk-In Respondent';

    const created = submitComplaint({
      barangayName: barangay,
      filingSource: 'Walk_In',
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

    navigate('/lupon-cases', { state: { createdCase: created } });
  };

  const handleGenerateMonthlyReport = () => {
    setReportBanner(t.reportGeneratedNotice);
    setTimeout(() => {
      setReportBanner((prev) =>
        prev === t.reportGeneratedNotice ? '' : prev
      );
    }, 4000);
  };

  return (
    <LuponLayout
      language={language}
      onLanguageChange={onLanguageChange}
      barangay={barangay}
    >
      <div className="dashboard-container">
        {/* Greeting Header + Primary Action Button */}
        <div className="dashboard-header-row">
          <div>
            <p className="dashboard-date-eyebrow">{t.eyebrow}</p>
            <h1 className="dashboard-greeting">{t.greeting}</h1>
            <p className="dashboard-subtitle">{t.subtitle}</p>
          </div>

          {canEncodeCases && (
            <button
              type="button"
              className="dashboard-encode-btn"
              onClick={() => setIsNewCaseOpen(true)}
            >
              <Plus size={16} strokeWidth={2.4} />
              <span>{t.encodeBtn}</span>
            </button>
          )}
        </div>

        {/* Report Generation Feedback Toast */}
        {reportBanner && (
          <div
            className="dashboard-feedback-banner"
            role="status"
            aria-live="polite"
          >
            <Check size={15} strokeWidth={2.4} aria-hidden="true" />
            <span>{reportBanner}</span>
          </div>
        )}

        {/* 4-Column KPI Stat Cards */}
        <section className="dashboard-kpi-grid" aria-label={t.statsAria}>
          {t.kpiCards.map((card) => {
            const IconComponent = card.icon;
            return (
              <div key={card.id} className="kpi-card">
                <div className={`kpi-icon-box is-${card.tone}`}>
                  <IconComponent size={18} strokeWidth={2} />
                </div>
                <span className="kpi-value">{card.value}</span>
                <div className="kpi-labels">
                  <p className="kpi-title">{card.title}</p>
                  <p className="kpi-sub">{card.subtitle}</p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Middle Two-Column Section: Kaipuhan nin atensyon + Schedule ngunyan */}
        <div className="dashboard-two-col">
          {/* Left: Kaipuhan nin atensyon */}
          <section className="dash-panel" aria-labelledby="attentionHeading">
            <div className="dash-panel-header">
              <div>
                <h2 id="attentionHeading" className="dash-panel-title">
                  {t.attentionHeading}
                </h2>
                <p className="dash-panel-sub">{t.attentionSub}</p>
              </div>
              <Link to="/lupon-cases" className="dash-panel-link">
                <span>{t.allCasesLink}</span>
                <ArrowRight size={13} strokeWidth={2.3} />
              </Link>
            </div>

            <div className="attention-list">
              {attentionRecords.length === 0 ? (
                <p className="dash-panel-sub">{t.noAttentionText}</p>
              ) : (
                attentionRecords.map((item, index) => {
                  const parties = getPartiesLabel(item);
                  const isUrgent =
                    item.validationStatus === 'Pending' || index === 0;
                  return (
                    <Link
                      key={item.caseId}
                      to={`/lupon-cases/${item.caseNumber}`}
                      state={{
                        caseItem: {
                          id: item.caseNumber,
                          parties,
                          nature: item.incidentType,
                        },
                      }}
                      className="attention-row"
                    >
                      <div className="attention-row-left">
                        <div
                          className={`attention-icon is-${
                            isUrgent ? 'peach' : 'amber'
                          }`}
                        >
                          <Clock size={16} strokeWidth={2} />
                        </div>
                        <div>
                          <p className="attention-title">
                            {item.attentionLabel || 'Review new submission'}
                          </p>
                          <p className="attention-meta">
                            {item.caseNumber} • {parties}
                          </p>
                        </div>
                      </div>

                      <div className="attention-row-right">
                        <span className="attention-badge">
                          {item.attentionBadge || 'Pending'}
                        </span>
                        <ChevronRight
                          size={15}
                          strokeWidth={2}
                          className="attention-chevron"
                        />
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </section>

          {/* Right: Schedule ngunyan */}
          <section className="dash-panel" aria-labelledby="scheduleHeading">
            <div className="dash-panel-header">
              <div>
                <h2 id="scheduleHeading" className="dash-panel-title">
                  {t.scheduleHeading}
                </h2>
                <p className="dash-panel-sub">{t.scheduleSub}</p>
              </div>
              <Link to="/lupon-hearings" className="dash-panel-link">
                <span>{t.calendarLink}</span>
                <ArrowRight size={13} strokeWidth={2.3} />
              </Link>
            </div>

            <div className="schedule-list">
              {todayHearings.length === 0 ? (
                <p className="dash-panel-sub">{t.noScheduleText}</p>
              ) : (
                todayHearings.map((slot) => {
                  const { time, meridiem } = formatTimeParts(slot.hearingTime);
                  const linked =
                    brgyCaseMap.get(slot.caseId) ||
                    brgyCaseByNum.get(slot.caseNumber);
                  return (
                    <div key={slot.hearingId} className="schedule-row">
                      <div className="schedule-time-col">
                        <span className="schedule-time">{time}</span>
                        <span className="schedule-meridiem">{meridiem}</span>
                      </div>
                      <div className="schedule-info">
                        <p className="schedule-title">{slot.title}</p>
                        <p className="schedule-meta">
                          {slot.caseNumber} • {slot.venue}
                        </p>
                        <p className="schedule-meta">
                          {linked ? getPartiesLabel(linked) : slot.caseNumber}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Bottom Two-Column Section: Mga aksyon + Buod nin mga Reklamo */}
        <div className="dashboard-two-col dashboard-two-col--bottom">
          {/* Left: Mga aksyon */}
          <section className="dash-panel" aria-labelledby="actionsHeading">
            <div className="dash-panel-header">
              <div>
                <h2 id="actionsHeading" className="dash-panel-title">
                  {t.actionsHeading}
                </h2>
                <p className="dash-panel-sub">{t.actionsSub}</p>
              </div>
            </div>

            <div className="quick-actions-grid">
              {canEncodeCases && (
                <button
                  type="button"
                  className="quick-action-card"
                  onClick={() => setIsNewCaseOpen(true)}
                >
                  <div className="quick-action-icon">
                    <Plus size={16} strokeWidth={2.2} />
                  </div>
                  <p className="quick-action-title">{t.actionNewTitle}</p>
                  <p className="quick-action-sub">{t.actionNewSub}</p>
                </button>
              )}

              <Link to="/lupon-hearings" className="quick-action-card">
                <div className="quick-action-icon">
                  <Calendar size={16} strokeWidth={2} />
                </div>
                <p className="quick-action-title">{t.actionScheduleTitle}</p>
                <p className="quick-action-sub">{t.actionScheduleSub}</p>
              </Link>

              <button
                type="button"
                className="quick-action-card"
                onClick={handleGenerateMonthlyReport}
              >
                <div className="quick-action-icon">
                  <FileText size={16} strokeWidth={2} />
                </div>
                <p className="quick-action-title">{t.actionReportTitle}</p>
                <p className="quick-action-sub">{t.actionReportSub}</p>
              </button>
            </div>
          </section>

          {/* Right: Buod nin mga Reklamo */}
          <section className="dash-panel" aria-labelledby="summaryHeading">
            <div className="dash-panel-header">
              <div>
                <h2 id="summaryHeading" className="dash-panel-title">
                  {t.summaryHeading}
                </h2>
                <p className="dash-panel-sub">{t.summarySub}</p>
              </div>
              <Link to="/lupon-cases" className="dash-panel-link">
                <span>{t.fullReportLink}</span>
                <ArrowRight size={13} strokeWidth={2.3} />
              </Link>
            </div>

            {/* Highlighted Top Zone Box */}
            <div className="top-zone-card">
              <div className="top-zone-left">
                <div className="top-zone-icon" aria-hidden="true">
                  <Home size={18} strokeWidth={2} />
                </div>
                <div>
                  <p className="top-zone-eyebrow">{t.topZoneEyebrow}</p>
                  <p className="top-zone-name">{t.topZoneName}</p>
                  <p className="top-zone-meta">{t.topZoneMeta}</p>
                </div>
              </div>
              <span className="top-zone-pill">Top Zone</span>
            </div>

            {/* Complaint Titles Progress List */}
            <div className="complaint-bars-section">
              <div className="complaint-bars-header">
                <span className="complaint-bars-title">
                  {t.complaintTitlesLabel}
                </span>
                <span className="complaint-bars-total">
                  {t.complaintTotalLabel}
                </span>
              </div>

              <div className="complaint-bars-list">
                {complaintSummaryBars.map((bar) => (
                  <div key={bar.label} className="complaint-bar-row">
                    <span className="complaint-bar-label">{bar.label}</span>
                    <span className="complaint-bar-count">
                      {bar.count} {t.casesSuffix}
                    </span>
                    <div className="complaint-bar-track">
                      <div
                        className="complaint-bar-fill"
                        style={{ width: `${bar.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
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

export default LuponDashboard;