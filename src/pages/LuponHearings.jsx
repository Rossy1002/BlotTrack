import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Clock,
  Calendar,
  FileText,
  ChevronLeft,
  ChevronRight,
  Users,
  Home,
  Check,
  MessageSquareText,
} from 'lucide-react';
import LuponLayout from '../components/LuponLayout';
import ScheduleHearingModal from '../components/ScheduleHearingModal';
import { useBlotTrack } from '../context/BlotTrackContext';
import './LuponHearings.css';

const WEEK_PRESETS = [
  {
    rangeLabel: 'November 1–7, 2026',
    days: [
      { weekday: 'Mon', dayNum: '01', iso: '2026-11-01' },
      { weekday: 'Tue', dayNum: '02', iso: '2026-11-02' },
      { weekday: 'Wed', dayNum: '03', iso: '2026-11-03' },
      { weekday: 'Thu', dayNum: '04', iso: '2026-11-04' },
      { weekday: 'Fri', dayNum: '05', iso: '2026-11-05' },
      { weekday: 'Sat', dayNum: '06', iso: '2026-11-06' },
      { weekday: 'Sun', dayNum: '07', iso: '2026-11-07' },
    ],
  },
  {
    rangeLabel: 'November 8–14, 2026',
    days: [
      { weekday: 'Mon', dayNum: '08', iso: '2026-11-08' },
      { weekday: 'Tue', dayNum: '09', iso: '2026-11-09' },
      { weekday: 'Wed', dayNum: '10', iso: '2026-11-10' },
      { weekday: 'Thu', dayNum: '11', iso: '2026-11-11' },
      { weekday: 'Fri', dayNum: '12', iso: '2026-11-12' },
      { weekday: 'Sat', dayNum: '13', iso: '2026-11-13' },
      { weekday: 'Sun', dayNum: '14', iso: '2026-11-14' },
    ],
  },
  {
    rangeLabel: 'November 15–21, 2026',
    days: [
      { weekday: 'Mon', dayNum: '15', iso: '2026-11-15' },
      { weekday: 'Tue', dayNum: '16', iso: '2026-11-16' },
      { weekday: 'Wed', dayNum: '17', iso: '2026-11-17' },
      { weekday: 'Thu', dayNum: '18', iso: '2026-11-18' },
      { weekday: 'Fri', dayNum: '19', iso: '2026-11-19' },
      { weekday: 'Sat', dayNum: '20', iso: '2026-11-20' },
      { weekday: 'Sun', dayNum: '21', iso: '2026-11-21' },
    ],
  },
  {
    rangeLabel: 'November 22–28, 2026',
    days: [
      { weekday: 'Mon', dayNum: '22', iso: '2026-11-22' },
      { weekday: 'Tue', dayNum: '23', iso: '2026-11-23' },
      { weekday: 'Wed', dayNum: '24', iso: '2026-11-24' },
      { weekday: 'Thu', dayNum: '25', iso: '2026-11-25' },
      { weekday: 'Fri', dayNum: '26', iso: '2026-11-26' },
      { weekday: 'Sat', dayNum: '27', iso: '2026-11-27' },
      { weekday: 'Sun', dayNum: '28', iso: '2026-11-28' },
    ],
  },
];

function formatTime12Hour(time24) {
  if (!time24) return '9:00 AM';
  const [hStr, mStr] = time24.split(':');
  let h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  if (h === 0) h = 12;
  else if (h > 12) h -= 12;
  return `${h}:${mStr || '00'} ${suffix}`;
}

function getPartiesLabel(caseRecord) {
  if (!caseRecord) return 'Complainant vs. Respondent';
  const cName = caseRecord.complainants?.[0]?.fullName || 'Complainant';
  const rName = caseRecord.respondents?.[0]?.fullName || 'Respondent';
  return `${cName} vs. ${rName}`;
}

function LuponHearings({ language = 'bikol', onLanguageChange }) {
  const { currentUser, cases, hearings, saveHearing } = useBlotTrack();
  const activeBarangay = currentUser?.barangayName || 'Abella';

  const [deliveredIds, setDeliveredIds] = useState({});
  const [viewMode, setViewMode] = useState('calendar');
  const [weekIndex, setWeekIndex] = useState(0);
  const [showUrgentOnly, setShowUrgentOnly] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [actionNotice, setActionNotice] = useState('');

  const brgyCaseMap = useMemo(() => {
    const map = new Map();
    cases
      .filter((c) => c.barangayName.toLowerCase() === activeBarangay.toLowerCase())
      .forEach((c) => {
        map.set(c.caseId, c);
        map.set(c.caseNumber, c);
      });
    return map;
  }, [cases, activeBarangay]);

  const formattedHearings = useMemo(() => {
    return hearings
      .filter(
        (h) =>
          h.hearingStatus === 'Scheduled' &&
          (brgyCaseMap.has(h.caseId) || brgyCaseMap.has(h.caseNumber))
      )
      .sort((a, b) => a.hearingDatetime.localeCompare(b.hearingDatetime))
      .map((h) => {
        const linkedCase =
          brgyCaseMap.get(h.caseId) || brgyCaseMap.get(h.caseNumber);
        const isConciliation = h.hearingStage === 'Conciliation';
        return {
          hearingId: h.hearingId,
          caseId: h.caseId,
          id: h.caseNumber,
          hearingDate: h.hearingDate,
          time: formatTime12Hour(h.hearingTime),
          duration: '60 MIN',
          stage: h.hearingStage || 'Mediation',
          stageTone: isConciliation ? 'peach' : 'blue',
          dueBadge: isConciliation ? '2 days left' : null,
          isUrgent: isConciliation || h.hearingDate === '2026-11-03',
          parties: getPartiesLabel(linkedCase),
          nature: linkedCase?.incidentType || 'KP Case',
          mediators: h.title || 'Lupon Tagapamayapa',
          room: h.venue || 'Lupon Office',
          noticeDelivered: Boolean(deliveredIds[h.hearingId]),
        };
      });
  }, [hearings, brgyCaseMap, deliveredIds]);

  const content = {
    bikol: {
      reportBtn: 'Mag-report nin Problema sa System',
      eyebrowCalendar: 'MARTES, NOBYEMBRE 3, 2026',
      eyebrowList: 'KATARUNGANG PAMBARANGAY',
      pageTitle: 'Skedyul nin Pag-oolay',
      pageSubtitle: 'Ayuson an hearings, notices, asin deadlines kan kaso.',
      scheduleBtn: 'Mag-iskedyul nin Bagong Hearing',
      urgentBannerTitle: (count) =>
        `${count} ${count === 1 ? 'kaso' : 'kaso'} harani na sa 15-aldaw na limit`,
      urgentBannerSub: 'Repasuhon an mga nakaiskedyul na hearing ngunyan na semana',
      showAll: 'Ipakita gabos',
      showUrgent: 'Show urgent →',
      calendarView: 'Kalendaryo',
      listView: 'Listahan',
      prevWeekLabel: 'Nakaaging semana',
      nextWeekLabel: 'Sunod na semana',
      urgentLegend: 'Urgent',
      dayName: 'MARTES',
      dayMonth: 'NOBYEMBRE 2026',
      scheduledCount: (count) => `${count} naka-iskedyul na hearing`,
      deliveredLabel: 'Naipadara • Delivered',
      sendReminderLabel: 'Magpadara ng SMS Reminder',
      printSummonsLabel: 'I-print / I-download ang Patawag',
      caseDetailsLabel: 'Detalye ng kaso',
      rescheduleLabel: 'Reschedule',
      emptyState: 'Mayo nin nakatalaan na hearing para sa piniling filter.',
      smsSentNotice: (id) => `Naipadara na an SMS reminder para sa kaso ${id}.`,
      summonsNotice: (id) =>
        `Andam na an printable Patawag (Summons) para sa kaso ${id}.`,
      scheduledSuccessNotice: (id) =>
        `Matrayumpong nai-iskedyul an hearing para sa kaso ${id}.`,
      rescheduledSuccessNotice: (id) =>
        `Na-update na an skedyul kan hearing para sa kaso ${id}.`,
    },
    en: {
      reportBtn: 'Report a System Problem',
      eyebrowCalendar: 'TUESDAY, NOVEMBER 3, 2026',
      eyebrowList: 'KATARUNGANG PAMBARANGAY',
      pageTitle: 'Mediation Schedule',
      pageSubtitle: 'Manage hearings, notices, and case deadlines.',
      scheduleBtn: 'Schedule New Hearing',
      urgentBannerTitle: (count) =>
        `${count} ${count === 1 ? 'case is' : 'cases are'} nearing the 15-day limit`,
      urgentBannerSub: 'Review hearings scheduled for this week',
      showAll: 'Show all',
      showUrgent: 'Show urgent →',
      calendarView: 'Calendar',
      listView: 'List',
      prevWeekLabel: 'Previous week',
      nextWeekLabel: 'Next week',
      urgentLegend: 'Urgent',
      dayName: 'TUESDAY',
      dayMonth: 'NOVEMBER 2026',
      scheduledCount: (count) => `${count} scheduled hearings`,
      deliveredLabel: 'Sent • Delivered',
      sendReminderLabel: 'Send SMS Reminder',
      printSummonsLabel: 'Print / Download Summons',
      caseDetailsLabel: 'Case details',
      rescheduleLabel: 'Reschedule',
      emptyState: 'No hearings scheduled for the selected filter.',
      smsSentNotice: (id) => `SMS reminder sent for case ${id}.`,
      summonsNotice: (id) => `Printable Summons prepared for case ${id}.`,
      scheduledSuccessNotice: (id) =>
        `Successfully scheduled hearing for case ${id}.`,
      rescheduledSuccessNotice: (id) =>
        `Hearing schedule updated for case ${id}.`,
    },
  };

  const t = content[language === 'en' ? 'en' : 'bikol'];
  const activeWeek = WEEK_PRESETS[weekIndex] || WEEK_PRESETS[0];

  const urgentCount = formattedHearings.filter((h) => h.isUrgent).length;

  const displayedHearings = showUrgentOnly
    ? formattedHearings.filter((h) => h.isUrgent)
    : formattedHearings;

  const triggerNotice = (message) => {
    setActionNotice(message);
    setTimeout(() => {
      setActionNotice((current) => (current === message ? '' : current));
    }, 3000);
  };

  const handleSendReminder = (hearingItem) => {
    setDeliveredIds((prev) => ({ ...prev, [hearingItem.hearingId]: true }));
    triggerNotice(t.smsSentNotice(hearingItem.id));
  };

  const handlePrintSummons = (id) => {
    triggerNotice(t.summonsNotice(id));
  };

  const handleOpenNewSchedule = () => {
    setRescheduleTarget(null);
    setIsScheduleOpen(true);
  };

  const handleOpenReschedule = (hearingItem) => {
    setRescheduleTarget(hearingItem);
    setIsScheduleOpen(true);
  };

  const handleConfirmSchedule = (updatedHearing, isReschedule) => {
    saveHearing({
      hearingId: isReschedule ? updatedHearing.hearingId : undefined,
      caseId: updatedHearing.caseId,
      caseNumber: updatedHearing.id,
      hearingStage: updatedHearing.stage,
      title: updatedHearing.title,
      hearingDate: updatedHearing.hearingDate,
      hearingTime: updatedHearing.hearingTime,
      venue: updatedHearing.room,
    });

    if (isReschedule) {
      triggerNotice(t.rescheduledSuccessNotice(updatedHearing.id));
    } else {
      triggerNotice(t.scheduledSuccessNotice(updatedHearing.id));
    }
  };

  return (
    <LuponLayout
      language={language}
      onLanguageChange={onLanguageChange}
      reportButtonLabel={t.reportBtn}
    >
      <div className="hearings-container">
        {/* Top Eyebrow, Heading & Primary CTA */}
        <div className="hearings-header-row">
          <div>
            <p className="hearings-eyebrow">
              {viewMode === 'calendar' ? t.eyebrowCalendar : t.eyebrowList}
            </p>
            <h1 className="hearings-title">{t.pageTitle}</h1>
            <p className="hearings-subtitle">{t.pageSubtitle}</p>
          </div>

          <button
            type="button"
            className="hearings-schedule-btn"
            onClick={handleOpenNewSchedule}
          >
            <Plus size={16} strokeWidth={2.4} />
            <span>{t.scheduleBtn}</span>
          </button>
        </div>

        {/* Action Feedback Toast */}
        {actionNotice && (
          <div className="hearings-feedback-banner" role="status" aria-live="polite">
            <Check size={15} strokeWidth={2.4} aria-hidden="true" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* Urgent 15-Day Limit Banner */}
        <div className="hearings-urgent-banner" role="status">
          <div className="hearings-urgent-left">
            <Clock
              size={18}
              strokeWidth={2}
              className="hearings-urgent-icon"
              aria-hidden="true"
            />
            <div>
              <p className="hearings-urgent-title">
                {t.urgentBannerTitle(urgentCount)}
              </p>
              <p className="hearings-urgent-sub">{t.urgentBannerSub}</p>
            </div>
          </div>

          <button
            type="button"
            className="hearings-urgent-link"
            onClick={() => setShowUrgentOnly((prev) => !prev)}
          >
            {showUrgentOnly ? t.showAll : t.showUrgent}
          </button>
        </div>

        {/* Main Schedule Card */}
        <section className="hearings-card" aria-label={t.pageTitle}>
          {/* View Toggle & Date Range Toolbar */}
          <div className="hearings-toolbar">
            <div
              className="hearings-view-toggle"
              role="group"
              aria-label="Schedule view"
            >
              <button
                type="button"
                className={`hearings-view-btn ${
                  viewMode === 'calendar' ? 'is-active' : ''
                }`}
                onClick={() => setViewMode('calendar')}
              >
                <Calendar size={14} strokeWidth={2} />
                <span>{t.calendarView}</span>
              </button>
              <button
                type="button"
                className={`hearings-view-btn ${
                  viewMode === 'list' ? 'is-active' : ''
                }`}
                onClick={() => setViewMode('list')}
              >
                <FileText size={14} strokeWidth={2} />
                <span>{t.listView}</span>
              </button>
            </div>

            <div className="hearings-date-nav">
              <button
                type="button"
                className="hearings-nav-arrow"
                aria-label={t.prevWeekLabel}
                disabled={weekIndex === 0}
                onClick={() => setWeekIndex((prev) => Math.max(0, prev - 1))}
              >
                <ChevronLeft size={14} strokeWidth={2.2} />
              </button>
              <span className="hearings-date-range">
                {activeWeek.rangeLabel}
              </span>
              <button
                type="button"
                className="hearings-nav-arrow"
                aria-label={t.nextWeekLabel}
                disabled={weekIndex === WEEK_PRESETS.length - 1}
                onClick={() =>
                  setWeekIndex((prev) =>
                    Math.min(WEEK_PRESETS.length - 1, prev + 1)
                  )
                }
              >
                <ChevronRight size={14} strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {viewMode === 'calendar' ? (
            <>
              {/* 7-Day Weekly Calendar Grid */}
              <div className="week-calendar-grid" role="grid">
                {activeWeek.days.map((day) => {
                  const dayEvents = displayedHearings.filter(
                    (ev) => ev.hearingDate === day.iso
                  );

                  return (
                    <div key={day.dayNum} className="week-day-col">
                      <div className="week-day-head">
                        <span className="week-day-name">{day.weekday}</span>
                        <span className="week-day-num">{day.dayNum}</span>
                      </div>

                      <div className="week-day-body">
                        {dayEvents.map((ev) => (
                          <Link
                            key={ev.hearingId}
                            to={`/lupon-cases/${ev.id}`}
                            className={`cal-event-card ${
                              ev.isUrgent ? 'is-urgent' : 'is-standard'
                            }`}
                          >
                            <span className="cal-event-time">{ev.time}</span>
                            <span className="cal-event-id">{ev.id}</span>
                            <span className="cal-event-line1">
                              {ev.parties}
                            </span>
                            <span className="cal-event-line2">{ev.nature}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Calendar Bottom Legend */}
              <div className="week-calendar-legend">
                <span className="week-legend-swatch" aria-hidden="true" />
                <span className="week-legend-label">{t.urgentLegend}</span>
              </div>
            </>
          ) : (
            <>
              {/* Date Group Header */}
              <div className="hearings-day-header">
                <div className="hearings-day-left">
                  <span className="hearings-day-num">03</span>
                  <div className="hearings-day-meta">
                    <span className="hearings-day-name">{t.dayName}</span>
                    <span className="hearings-day-month">{t.dayMonth}</span>
                  </div>
                </div>
                <span className="hearings-day-count">
                  {t.scheduledCount(displayedHearings.length)}
                </span>
              </div>

              {/* Hearing Rows */}
              {displayedHearings.length === 0 ? (
                <p className="hearings-empty-text">{t.emptyState}</p>
              ) : (
                <div className="hearings-list">
                  {displayedHearings.map((item) => (
                    <div
                      key={item.hearingId}
                      className={`hearing-session-row ${
                        item.isUrgent ? 'is-urgent' : ''
                      }`}
                    >
                      {item.isUrgent && (
                        <span
                          className="hearing-urgent-bar"
                          aria-hidden="true"
                        />
                      )}

                      {/* Time Column */}
                      <div className="hearing-time-col">
                        <p className="hearing-time-text">{item.time}</p>
                        <p className="hearing-duration-text">{item.duration}</p>
                      </div>

                      {/* Vertical Track Divider + Case Details */}
                      <div className="hearing-details-col">
                        <span
                          className="hearing-track-line"
                          aria-hidden="true"
                        />
                        <span
                          className="hearing-track-dot"
                          aria-hidden="true"
                        />

                        <div className="hearing-badges-row">
                          <span className="hearing-case-pill">{item.id}</span>
                          <span
                            className={`hearing-stage-pill is-${item.stageTone}`}
                          >
                            {item.stage}
                          </span>
                          {item.dueBadge && (
                            <span className="hearing-due-tag">
                              <Clock size={12} strokeWidth={2.2} />
                              <span>{item.dueBadge}</span>
                            </span>
                          )}
                        </div>

                        <h2 className="hearing-parties-heading">
                          {item.parties}
                        </h2>

                        <div className="hearing-meta-row">
                          <span className="hearing-meta-chip">
                            <FileText size={12} strokeWidth={2} />
                            <span>{item.nature}</span>
                          </span>
                          <span className="hearing-meta-chip">
                            <Users size={12} strokeWidth={2} />
                            <span>{item.mediators}</span>
                          </span>
                          <span className="hearing-meta-chip">
                            <Home size={12} strokeWidth={2} />
                            <span>{item.room}</span>
                          </span>
                        </div>
                      </div>

                      {/* Right 2x2 Action Grid */}
                      <div className="hearing-actions-grid">
                        {item.noticeDelivered ? (
                          <button
                            type="button"
                            className="hearing-btn-delivered"
                            disabled
                          >
                            <Check size={13} strokeWidth={2.4} />
                            <span>{t.deliveredLabel}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="hearing-btn-outline-blue"
                            onClick={() => handleSendReminder(item)}
                          >
                            <MessageSquareText size={13} strokeWidth={2} />
                            <span>{t.sendReminderLabel}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="hearing-btn-outline-blue"
                          onClick={() => handlePrintSummons(item.id)}
                        >
                          <span>{t.printSummonsLabel}</span>
                        </button>

                        <Link
                          to={`/lupon-cases/${item.id}`}
                          className="hearing-btn-primary"
                        >
                          {t.caseDetailsLabel}
                        </Link>

                        <button
                          type="button"
                          className="hearing-btn-outline-neutral"
                          onClick={() => handleOpenReschedule(item)}
                        >
                          {t.rescheduleLabel}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Schedule / Reschedule Hearing Modal */}
      <ScheduleHearingModal
        isOpen={isScheduleOpen}
        onClose={() => setIsScheduleOpen(false)}
        onConfirmSchedule={handleConfirmSchedule}
        initialHearing={rescheduleTarget}
        language={language}
      />
    </LuponLayout>
  );
}

export default LuponHearings;