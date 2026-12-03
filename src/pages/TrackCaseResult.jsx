import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Check,
  Clock,
  Home,
  AlertCircle,
} from 'lucide-react';
import { NAGA_BARANGAYS } from '../data/demoConfig';
import { useBlotTrack } from '../context/BlotTrackContext';
import './TrackCaseResult.css';

const CASE_NUMBER_PATTERN = /^\d{4}-\d{3}-\d{3}$/;

const MONTHS_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

function formatDisplayDate(isoString, isBikol) {
  if (!isoString) return isBikol ? 'Nobyembre 3, 2026' : 'November 3, 2026';
  const datePart = isoString.slice(0, 10);
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return datePart;
  const enMonths = [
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
  const bclMonths = [
    'Enero',
    'Pebrero',
    'Marso',
    'Abril',
    'Mayo',
    'Hunyo',
    'Hulyo',
    'Agosto',
    'Setyembre',
    'Oktubre',
    'Nobyembre',
    'Disyembre',
  ];
  const monthLabel = isBikol ? bclMonths[m - 1] : enMonths[m - 1];
  return `${monthLabel} ${d}, ${y}`;
}

function formatTime12Hour(time24) {
  if (!time24) return '9:00 AM';
  const [hStr, mStr] = time24.split(':');
  let h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${mStr || '00'} ${suffix}`;
}

function getStatusBadgeText(caseRecord, isBikol) {
  const status = caseRecord?.caseStatus || 'Pending';
  const map = {
    Pending: isBikol ? 'PARA SA VERIFICATION' : 'PENDING REVIEW',
    Active_Mediation: isBikol ? 'NASA MEDIATION' : 'IN MEDIATION',
    Conciliation: isBikol ? 'NASA CONCILIATION' : 'IN CONCILIATION',
    Settled: isBikol ? 'ARIGLADO / SETTLED' : 'SETTLED',
    CFA_Issued: isBikol ? 'MAY CFA NA' : 'CFA ISSUED',
    Dismissed: isBikol ? 'DISMISSED' : 'DISMISSED',
  };
  return map[status] || status.toUpperCase();
}

function TrackCaseResult({ language = 'bikol' }) {
  const location = useLocation();
  const { cases, hearings } = useBlotTrack();
  const isBikol = language !== 'en';

  const barangayNames = NAGA_BARANGAYS.map((b) => b.barangayName);
  const rawCaseNumber = location.state?.caseNumber;
  const rawBarangay = location.state?.barangay;

  const hasValidRouteCase =
    typeof rawCaseNumber === 'string' &&
    CASE_NUMBER_PATTERN.test(rawCaseNumber.trim());

  const lookupCaseNumber = hasValidRouteCase
    ? rawCaseNumber.trim()
    : '2026-011-001';

  const lookupBarangay = barangayNames.includes(rawBarangay)
    ? rawBarangay
    : 'Abella';

  const matchedCase =
    cases.find(
      (c) =>
        c.caseNumber.toLowerCase() === lookupCaseNumber.toLowerCase() &&
        c.barangayName.toLowerCase() === lookupBarangay.toLowerCase()
    ) ||
    cases.find((c) => c.caseNumber === '2026-011-001') ||
    cases[0];

  const caseNumber = matchedCase?.caseNumber || lookupCaseNumber;
  const barangay = matchedCase?.barangayName || lookupBarangay;

  const upcomingHearing = hearings
    .filter(
      (h) =>
        (h.caseId === matchedCase?.caseId || h.caseNumber === caseNumber) &&
        h.hearingStatus === 'Scheduled'
    )
    .sort((a, b) => a.hearingDatetime.localeCompare(b.hearingDatetime))[0];

  const [smsAlertsOn, setSmsAlertsOn] = useState(true);
  const [smsFeedback, setSmsFeedback] = useState('');

  const buildProgressSteps = () => {
    const status = matchedCase?.caseStatus || 'Pending';
    const isValidated =
      matchedCase?.validationStatus === 'Validated' || status !== 'Pending';
    const isResolved = ['Settled', 'CFA_Issued', 'Dismissed'].includes(status);
    const isInConference =
      status === 'Active_Mediation' || status === 'Conciliation';
    const filedDateText = formatDisplayDate(matchedCase?.dateFiled, isBikol);

    return [
      {
        title: isBikol ? 'Naresibe an reklamo' : 'Complaint received',
        subtitle: filedDateText,
        status: 'completed',
      },
      {
        title: isBikol ? 'Sinuri kan Secretary' : 'Reviewed by Secretary',
        subtitle: isValidated
          ? isBikol
            ? 'Kumpirmado na'
            : 'Verified'
          : isBikol
          ? 'Hinahalat an pag-verify'
          : 'Awaiting verification',
        status: isValidated ? 'completed' : 'active',
      },
      {
        title: isBikol ? 'Summon asin Iskedyul' : 'Summons & Schedule',
        subtitle: upcomingHearing
          ? formatDisplayDate(upcomingHearing.hearingDate, isBikol)
          : isValidated
          ? isBikol
            ? 'Naka-iskedyul'
            : 'Scheduled'
          : isBikol
          ? 'Pending'
          : 'Pending',
        status:
          isResolved || isInConference
            ? 'completed'
            : isValidated
            ? 'active'
            : 'pending',
      },
      {
        title:
          status === 'Conciliation'
            ? isBikol
              ? 'Pangkat Conciliation'
              : 'Pangkat Conciliation'
            : isBikol
            ? 'Pag-oolay nin Kasunduan'
            : 'Mediation Conference',
        subtitle: upcomingHearing
          ? `${formatDisplayDate(upcomingHearing.hearingDate, isBikol)} • ${formatTime12Hour(
              upcomingHearing.hearingTime
            )}`
          : isBikol
          ? 'Pending'
          : 'Pending',
        status: isResolved
          ? 'completed'
          : isInConference
          ? 'active'
          : 'pending',
      },
      {
        title: isBikol ? 'Resolusyon' : 'Resolution',
        subtitle: isResolved
          ? getStatusBadgeText(matchedCase, isBikol)
          : isBikol
          ? 'Pending'
          : 'Pending',
        status: isResolved ? 'completed' : 'pending',
      },
    ];
  };

  const hearingDateParts = (() => {
    if (!upcomingHearing?.hearingDate) {
      return {
        day: '--',
        month: 'TBD',
        year: '2026',
      };
    }
    const [y, m, d] = upcomingHearing.hearingDate.split('-');
    return {
      day: d || '03',
      month: MONTHS_SHORT[Number(m) - 1] || 'NOV',
      year: y || '2026',
    };
  })();

  const content = {
    bikol: {
      back: 'Magbalik',
      pageTitle: 'Mag-track nin Report o Kaso',
      pageSubtitle: 'Siguraduhon na an saimong kaso sana an i-track.',
      missingStateWarning:
        'Mayo nin nahanap na aktibong paghanap nin kaso. Nagpapahiling nin sample record — magbalik sa paghanap tanganing ilaag an saimong Case Number.',
      searchAgainLink: 'Maghanap nin kaso',
      statusBadge: getStatusBadgeText(matchedCase, true),
      caseCategory: matchedCase?.incidentType || 'Barangay Complaint',
      smsAlertsLabel: smsAlertsOn ? 'SMS alerts: On' : 'SMS alerts: Off',
      smsEnabledNote: 'Naka-on na an SMS notifications para sa kasong ini.',
      smsDisabledNote: 'Naka-off na an SMS notifications para sa kasong ini.',
      progressHeading: 'Progreso kan Kaso',
      steps: buildProgressSteps(),
      nextHearingLabel: 'SUNOD NA HEARING',
      hearingDay: hearingDateParts.day,
      hearingMonth: hearingDateParts.month,
      hearingYear: hearingDateParts.year,
      hearingTitle: upcomingHearing
        ? upcomingHearing.title
        : 'Mayo pang naka-iskedyul na hearing',
      hearingTime: upcomingHearing
        ? formatTime12Hour(upcomingHearing.hearingTime)
        : 'Iaanunsyo kan Barangay Secretary',
      hearingVenue: upcomingHearing
        ? `${barangay} - ${upcomingHearing.venue}`
        : `${barangay} - Barangay Hall, Lupon Office`,
      reminderText:
        'Mag-abot nin 15 minutos antes asin magdara nin sarong valid ID.',
    },
    en: {
      back: 'Back',
      pageTitle: 'Track a Report or Case',
      pageSubtitle: 'Make sure you only track your own case.',
      missingStateWarning:
        'No active case lookup was found. Showing a sample record — return to the lookup page to enter your Case Number.',
      searchAgainLink: 'Look up a case',
      statusBadge: getStatusBadgeText(matchedCase, false),
      caseCategory: matchedCase?.incidentType || 'Barangay Complaint',
      smsAlertsLabel: smsAlertsOn ? 'SMS alerts: On' : 'SMS alerts: Off',
      smsEnabledNote: 'SMS notifications are now enabled for this case.',
      smsDisabledNote: 'SMS notifications are now turned off for this case.',
      progressHeading: 'Case Progress',
      steps: buildProgressSteps(),
      nextHearingLabel: 'NEXT HEARING',
      hearingDay: hearingDateParts.day,
      hearingMonth: hearingDateParts.month,
      hearingYear: hearingDateParts.year,
      hearingTitle: upcomingHearing
        ? upcomingHearing.title
        : 'No hearing scheduled yet',
      hearingTime: upcomingHearing
        ? formatTime12Hour(upcomingHearing.hearingTime)
        : 'To be announced by Barangay Secretary',
      hearingVenue: upcomingHearing
        ? `${barangay} - ${upcomingHearing.venue}`
        : `${barangay} - Barangay Hall, Lupon Office`,
      reminderText:
        'Arrive 15 minutes early and bring one valid ID.',
    },
  };

  const t = content[language === 'en' ? 'en' : 'bikol'];

  const handleToggleSms = () => {
    setSmsAlertsOn((prev) => {
      const next = !prev;
      setSmsFeedback(next ? t.smsEnabledNote : t.smsDisabledNote);
      return next;
    });
  };

  return (
    <main className="track-result-page">
      <div className="track-result-container">
        {/* Top Back Link */}
        <div className="track-result-back-row">
          <Link to="/track-case" className="track-result-back-link">
            <ArrowLeft size={15} strokeWidth={2.2} />
            <span>{t.back}</span>
          </Link>
        </div>

        {/* Centered Page Header */}
        <header className="track-result-header">
          <h1 className="track-result-title">{t.pageTitle}</h1>
          <p className="track-result-subtitle">{t.pageSubtitle}</p>
        </header>

        {/* Direct-Navigation Fallback Notice */}
        {!hasValidRouteCase && (
          <div className="track-result-warning-banner" role="status">
            <div className="track-result-warning-left">
              <AlertCircle size={16} strokeWidth={2.1} aria-hidden="true" />
              <span>{t.missingStateWarning}</span>
            </div>
            <Link to="/track-case" className="track-result-warning-link">
              {t.searchAgainLink}
            </Link>
          </div>
        )}

        {/* Top Case Summary Banner Card */}
        <section className="case-summary-card" aria-label="Case Summary">
          <div className="case-summary-left">
            <span className="case-status-pill">{t.statusBadge}</span>
            <h2 className="case-number-heading">{caseNumber}</h2>
            <p className="case-category-text">{t.caseCategory}</p>
          </div>

          <div className="case-summary-right">
            <button
              type="button"
              className={`sms-alerts-btn ${smsAlertsOn ? 'is-on' : 'is-off'}`}
              aria-pressed={smsAlertsOn}
              onClick={handleToggleSms}
            >
              <Bell size={15} strokeWidth={2} />
              <span>{t.smsAlertsLabel}</span>
            </button>
            {smsFeedback && (
              <p className="sms-alerts-feedback" aria-live="polite">
                {smsFeedback}
              </p>
            )}
          </div>
        </section>

        {/* Bottom Two-Column Cards */}
        <div className="track-result-grid">
          {/* Left Card: Case Progress Timeline */}
          <section className="progress-card" aria-label={t.progressHeading}>
            <h3 className="progress-card-heading">{t.progressHeading}</h3>

            <ol className="case-timeline">
              {t.steps.map((step, idx) => {
                const isLast = idx === t.steps.length - 1;

                return (
                  <li
                    key={step.title}
                    className={`timeline-item is-${step.status}`}
                  >
                    <div className="timeline-marker-col">
                      <div className="timeline-dot">
                        {step.status === 'completed' && (
                          <Check size={12} strokeWidth={2.8} />
                        )}
                        {step.status === 'active' && (
                          <span className="timeline-dot-inner" />
                        )}
                      </div>
                      {!isLast && <div className="timeline-connector" />}
                    </div>

                    <div className="timeline-content">
                      <p className="timeline-title">{step.title}</p>
                      <p className="timeline-subtitle">{step.subtitle}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Right Card: Next Hearing */}
          <aside className="hearing-card" aria-label={t.nextHearingLabel}>
            <p className="hearing-eyebrow">{t.nextHearingLabel}</p>

            <div className="hearing-date-row">
              <span className="hearing-day">{t.hearingDay}</span>
              <div className="hearing-month-year">
                <span>{t.hearingMonth}</span>
                <span>{t.hearingYear}</span>
              </div>
            </div>

            <h3 className="hearing-session-title">{t.hearingTitle}</h3>

            <ul className="hearing-meta-list">
              <li className="hearing-meta-item">
                <Clock size={14} strokeWidth={2} />
                <span>{t.hearingTime}</span>
              </li>
              <li className="hearing-meta-item">
                <Home size={14} strokeWidth={2} />
                <span>{t.hearingVenue}</span>
              </li>
            </ul>

            <div className="hearing-reminder-box">
              <p>{t.reminderText}</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default TrackCaseResult;