import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageSquareText,
  Calendar,
  FileText,
  Check,
  X,
  Users,
  ShieldCheck,
  Plus,
} from 'lucide-react';
import LuponLayout from '../components/LuponLayout';
import { useBlotTrack } from '../context/BlotTrackContext';
import './LuponCaseView.css';

function formatDisplayDate(isoString) {
  if (!isoString) return 'November 3, 2026';
  const datePart = isoString.slice(0, 10);
  const [y, m, d] = datePart.split('-').map(Number);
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

function formatStatusLabel(status, isBikol) {
  const map = {
    Pending: isBikol ? 'PARA SA VERIFICATION' : 'PENDING REVIEW',
    Active_Mediation: isBikol ? 'NASA MEDIATION' : 'IN MEDIATION',
    Conciliation: isBikol ? 'NASA CONCILIATION' : 'IN CONCILIATION',
    Settled: isBikol ? 'ARIGLADO / SETTLED' : 'SETTLED',
    CFA_Issued: isBikol ? 'MAY CFA NA' : 'CFA ISSUED',
    Dismissed: 'DISMISSED',
  };
  return map[status] || status?.toUpperCase() || 'IN MEDIATION';
}

function LuponCaseView({ language = 'bikol', onLanguageChange }) {
  const { caseId } = useParams();
  const isBikol = language !== 'en';

  const {
    currentUser,
    cases,
    users,
    hearings,
    pangkatAssignments,
    conciliationNotes,
    updateCaseRecord,
    assignPangkatMember,
    addConciliationNote,
  } = useBlotTrack();

  const [smsSent, setSmsSent] = useState(false);
  const [previewFileName, setPreviewFileName] = useState('');
  const [actionFeedback, setActionFeedback] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedPanelRole, setSelectedPanelRole] = useState('Member');
  const [pangkatError, setPangkatError] = useState('');
  const [noteText, setNoteText] = useState('');

  const matchedCase =
    cases.find(
      (c) =>
        c.caseNumber.toLowerCase() === String(caseId || '').toLowerCase() ||
        String(c.caseId) === String(caseId || '')
    ) || cases[0];

  const role = currentUser?.role || 'Secretary';
  const canManageCase = role === 'Secretary' || role === 'Chairman';
  const canAssignPangkat = role === 'Chairman' || role === 'Secretary';

  const complainant = matchedCase?.complainants?.[0] || {
    fullName: 'Juan Dela Cruz',
    address: 'Purok 4, Brgy. Abella, Naga City',
    mobileNumber: '09170000000',
  };

  const respondent = matchedCase?.respondents?.[0] || {
    fullName: 'Pedro Santos',
    address: 'Purok 4, Brgy. Abella, Naga City',
    mobileNumber: '09180000000',
  };

  const caseHearings = hearings.filter(
    (h) =>
      h.caseId === matchedCase?.caseId ||
      h.caseNumber === matchedCase?.caseNumber
  );

  const assignedPanel = pangkatAssignments
    .filter((p) => p.caseId === matchedCase?.caseId)
    .map((p) => ({
      ...p,
      member: users.find((u) => u.userId === p.userId),
    }));

  const eligibleLuponMembers = users.filter(
    (u) =>
      u.barangayName.toLowerCase() ===
        (matchedCase?.barangayName || 'Abella').toLowerCase() &&
      u.accountStatus === 'Active' &&
      !assignedPanel.some((ap) => ap.userId === u.userId)
  );

  const caseNotes = conciliationNotes
    .filter((n) => n.caseId === matchedCase?.caseId)
    .map((n) => ({
      ...n,
      author: users.find((u) => u.userId === n.authorUserId),
    }));

  const showToast = (msg) => {
    setActionFeedback(msg);
    setTimeout(() => {
      setActionFeedback((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  const handleValidateCase = () => {
    if (!matchedCase) return;
    updateCaseRecord(
      matchedCase.caseId,
      {
        validationStatus: 'Validated',
        caseStatus: 'Active_Mediation',
        attentionBadge: 'In Mediation',
      },
      `Validated complaint ${matchedCase.caseNumber} and moved to Active Mediation.`
    );
    showToast(
      isBikol
        ? 'Kumpirmado na an reklamo asin nasa Active Mediation na.'
        : 'Complaint validated and moved to Active Mediation.'
    );
  };

  const handleStatusChange = (nextStatus) => {
    if (!matchedCase) return;
    updateCaseRecord(
      matchedCase.caseId,
      {
        validationStatus: 'Validated',
        caseStatus: nextStatus,
      },
      `Updated Case ${matchedCase.caseNumber} status to ${nextStatus}.`
    );
    showToast(
      isBikol
        ? `Nabago na an status kan kaso sa ${formatStatusLabel(nextStatus, true)}.`
        : `Case status updated to ${formatStatusLabel(nextStatus, false)}.`
    );
  };

  const handleAssignPangkat = (e) => {
    e.preventDefault();
    if (!matchedCase) return;
    if (!selectedMemberId) {
      setPangkatError(
        isBikol
          ? 'Pumili muna nin miyembro kan Lupon.'
          : 'Please select an active Lupon member.'
      );
      return;
    }

    const res = assignPangkatMember(
      matchedCase.caseId,
      Number(selectedMemberId),
      selectedPanelRole
    );

    if (!res.ok) {
      setPangkatError(res.error);
      return;
    }

    setPangkatError('');
    setSelectedMemberId('');
    showToast(
      isBikol
        ? 'Naidagdag na an miyembro sa Pangkat ng Tagapagkasundo.'
        : 'Member assigned to the Pangkat ng Tagapagkasundo.'
    );
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!matchedCase || !noteText.trim()) return;
    const latestHearingId = caseHearings[0]?.hearingId || null;
    addConciliationNote(matchedCase.caseId, latestHearingId, noteText);
    setNoteText('');
    showToast(
      isBikol
        ? 'Naitagama na an conciliation remarks.'
        : 'Conciliation note saved to case record.'
    );
  };

  const handleSendSms = () => {
    if (smsSent) return;
    setSmsSent(true);
    setTimeout(() => setSmsSent(false), 3000);
  };

  const content = {
    bikol: {
      back: 'Magbalik',
      statusBadge: formatStatusLabel(matchedCase?.caseStatus, true),
      smsSentLabel: 'Naipadara na an SMS',
      sendSmsLabel: 'Magpadara nin SMS Reminder',
      hearingsLabel: 'Hearings',
      narrativeHeading: 'Naratibo',
      complainantBadge: 'COMPLAINANT',
      respondentBadge: 'RESPONDENT',
      addressLabel: 'Address',
      mobileLabel: 'Mobile',
      reliefHeading: 'Requested Relief / Hinihinging Ayos',
      incidentInfoHeading: 'Impormasyon kan Insidente',
      titleField: 'Complaint title',
      natureField: 'Filing source',
      dateFiledField: 'Date filed',
      locationField: 'Incident details',
      filedThroughField: 'Barangay & Zone',
      evidenceHeading: 'Evidence Attached',
      filesBadge: (count) => `${count} ${count === 1 ? 'FILE' : 'FILES'}`,
      previewNotice: (file) => `Binubuksan an preview kan dokumento: ${file}`,
      closePreviewLabel: 'Isara an preview',
    },
    en: {
      back: 'Back',
      statusBadge: formatStatusLabel(matchedCase?.caseStatus, false),
      smsSentLabel: 'SMS Reminder Sent',
      sendSmsLabel: 'Send SMS Reminder',
      hearingsLabel: 'Hearings',
      narrativeHeading: 'Narrative',
      complainantBadge: 'COMPLAINANT',
      respondentBadge: 'RESPONDENT',
      addressLabel: 'Address',
      mobileLabel: 'Mobile',
      reliefHeading: 'Requested Relief',
      incidentInfoHeading: 'Incident Information',
      titleField: 'Complaint title',
      natureField: 'Filing source',
      dateFiledField: 'Date filed',
      locationField: 'Incident details',
      filedThroughField: 'Barangay & Zone',
      evidenceHeading: 'Evidence Attached',
      filesBadge: (count) => `${count} ${count === 1 ? 'FILE' : 'FILES'}`,
      previewNotice: (file) => `Opening document preview: ${file}`,
      closePreviewLabel: 'Close preview',
    },
  };

  const t = content[language === 'en' ? 'en' : 'bikol'];

  const displayCaseCode = `Case ${matchedCase?.caseNumber || caseId} • ${
    matchedCase?.incidentType || 'Barangay Case'
  } • ${matchedCase?.purokZone || 'Zone 1'}`;

  const incidentDetails = [
    {
      label: t.titleField,
      value: matchedCase?.incidentType || 'General Complaint',
    },
    {
      label: t.natureField,
      value:
        matchedCase?.filingSource === 'Walk_In'
          ? 'Walk-In Encoding'
          : 'Online Resident Portal',
    },
    {
      label: t.dateFiledField,
      value: formatDisplayDate(matchedCase?.dateFiled),
    },
    {
      label: t.locationField,
      value: matchedCase?.incidentDatetime || 'Brgy. Hall Record',
    },
    {
      label: t.filedThroughField,
      value: `Brgy. ${matchedCase?.barangayName || 'Abella'} • ${
        matchedCase?.purokZone || 'Zone 1'
      }`,
    },
  ];

  const evidenceFiles = matchedCase?.evidence || [];

  return (
    <LuponLayout language={language} onLanguageChange={onLanguageChange}>
      <div className="case-view-container">
        {/* Top Back Link */}
        <div className="case-view-back-row">
          <Link to="/lupon-cases" className="case-view-back-link">
            <ArrowLeft size={15} strokeWidth={2.2} />
            <span>{t.back}</span>
          </Link>
        </div>

        {/* Action Feedback Banner */}
        {actionFeedback && (
          <div
            className="evidence-preview-notice"
            style={{ marginBottom: '14px' }}
            role="status"
            aria-live="polite"
          >
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Case Header & Action Buttons */}
        <div className="case-view-header-row">
          <div className="case-view-title-block">
            <span className="case-view-status-pill">{t.statusBadge}</span>
            <h1 className="case-view-parties-title">
              <span>{complainant.fullName}</span>{' '}
              <span className="case-view-vs">vs.</span>{' '}
              <span>{respondent.fullName}</span>
            </h1>
            <p className="case-view-meta-line">{displayCaseCode}</p>
          </div>

          <div className="case-view-actions">
            {canManageCase && matchedCase?.validationStatus === 'Pending' && (
              <button
                type="button"
                className="case-view-hearings-btn"
                onClick={handleValidateCase}
              >
                <ShieldCheck size={15} strokeWidth={2.1} />
                <span>
                  {isBikol ? 'I-validate an Reklamo' : 'Validate Complaint'}
                </span>
              </button>
            )}

            <button
              type="button"
              className="case-view-sms-btn"
              disabled={smsSent}
              aria-live="polite"
              onClick={handleSendSms}
            >
              {smsSent ? (
                <>
                  <Check size={15} strokeWidth={2.2} />
                  <span>{t.smsSentLabel}</span>
                </>
              ) : (
                <>
                  <MessageSquareText size={15} strokeWidth={2} />
                  <span>{t.sendSmsLabel}</span>
                </>
              )}
            </button>

            <Link to="/lupon-hearings" className="case-view-hearings-btn">
              <Calendar size={15} strokeWidth={2} />
              <span>{t.hearingsLabel}</span>
            </Link>
          </div>
        </div>

        {/* Main Two-Column Body */}
        <div className="case-view-grid">
          {/* Left Column */}
          <div className="case-view-left">
            {/* Naratibo */}
            <section
              className="case-view-section"
              aria-labelledby="naratiboHeading"
            >
              <h2 id="naratiboHeading" className="case-view-section-label">
                {t.narrativeHeading}
              </h2>
              <div className="case-view-text-box">
                <p>{matchedCase?.incidentNarrative}</p>
              </div>
            </section>

            {/* Complainant & Respondent Cards */}
            <div className="case-view-parties-grid">
              {/* Complainant */}
              <section
                className="party-detail-card"
                aria-label={t.complainantBadge}
              >
                <span className="party-role-pill is-complainant">
                  {t.complainantBadge}
                </span>
                <h3 className="party-full-name">{complainant.fullName}</h3>

                <div className="party-info-rows">
                  <div className="party-info-row">
                    <span className="party-info-label">{t.addressLabel}</span>
                    <span className="party-info-value">
                      {complainant.address}
                    </span>
                  </div>
                  <div className="party-info-row">
                    <span className="party-info-label">{t.mobileLabel}</span>
                    <span className="party-info-value">
                      {complainant.mobileNumber}
                    </span>
                  </div>
                </div>
              </section>

              {/* Respondent */}
              <section
                className="party-detail-card"
                aria-label={t.respondentBadge}
              >
                <span className="party-role-pill is-respondent">
                  {t.respondentBadge}
                </span>
                <h3 className="party-full-name">{respondent.fullName}</h3>

                <div className="party-info-rows">
                  <div className="party-info-row">
                    <span className="party-info-label">{t.addressLabel}</span>
                    <span className="party-info-value">
                      {respondent.address}
                    </span>
                  </div>
                  <div className="party-info-row">
                    <span className="party-info-label">{t.mobileLabel}</span>
                    <span className="party-info-value">
                      {respondent.mobileNumber}
                    </span>
                  </div>
                </div>
              </section>
            </div>

            {/* Requested Relief / Hinihinging Ayos */}
            <section
              className="case-view-section"
              aria-labelledby="reliefHeading"
            >
              <h2 id="reliefHeading" className="case-view-section-label">
                {t.reliefHeading}
              </h2>
              <div className="case-view-text-box">
                <p>{matchedCase?.reliefSought}</p>
              </div>
            </section>

            {/* Conciliation & Mediation Remarks Log */}
            <section
              className="case-view-section"
              aria-labelledby="conciliationNotesHeading"
            >
              <h2
                id="conciliationNotesHeading"
                className="case-view-section-label"
              >
                {isBikol
                  ? 'Conciliation & Mediation Minutes'
                  : 'Conciliation & Mediation Minutes'}
              </h2>

              <form
                onSubmit={handleAddNote}
                className="case-view-text-box"
                style={{ marginBottom: '12px' }}
              >
                <textarea
                  rows={2}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px',
                    fontSize: '0.88rem',
                    fontFamily: 'inherit',
                    marginBottom: '8px',
                  }}
                  placeholder={
                    isBikol
                      ? 'Magdagdag nin minutes o remarks kan pag-oolay...'
                      : 'Add conciliation or mediation session remarks...'
                  }
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <button type="submit" className="case-view-hearings-btn">
                  <Plus size={14} strokeWidth={2.2} />
                  <span>
                    {isBikol ? 'I-save an Remarks' : 'Save Conciliation Note'}
                  </span>
                </button>
              </form>

              {caseNotes.length > 0 && (
                <div className="case-view-text-box">
                  {caseNotes.map((note) => (
                    <div
                      key={note.noteId}
                      style={{
                        paddingBottom: '10px',
                        marginBottom: '10px',
                        borderBottom: '1px solid #e5e7eb',
                      }}
                    >
                      <p
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: '#374151',
                          marginBottom: '4px',
                        }}
                      >
                        {note.author?.fullName || 'Lupon Officer'} •{' '}
                        {formatDisplayDate(note.createdAt)}
                      </p>
                      <p style={{ margin: 0 }}>{note.remarks}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column */}
          <aside className="case-view-right">
            {/* Case Status & Disposition Controls (Secretary / Chairman) */}
            {canManageCase && (
              <section className="case-side-card">
                <h2 className="case-side-card-title">
                  {isBikol ? 'Estado kan Kaso' : 'Case Disposition'}
                </h2>
                <select
                  aria-label="Update case status"
                  value={matchedCase?.caseStatus || 'Pending'}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    backgroundColor: '#fff',
                  }}
                >
                  <option value="Pending">Pending Review</option>
                  <option value="Active_Mediation">Active Mediation</option>
                  <option value="Conciliation">Pangkat Conciliation</option>
                  <option value="Settled">Settled (Archive)</option>
                  <option value="CFA_Issued">CFA Issued (Archive)</option>
                  <option value="Dismissed">Dismissed (Archive)</option>
                </select>
              </section>
            )}

            {/* Pangkat ng Tagapagkasundo Panel (Max 3 Members) */}
            <section className="case-side-card">
              <div className="evidence-card-header">
                <h2 className="case-side-card-title">
                  <Users
                    size={15}
                    style={{ verticalAlign: 'text-bottom', marginRight: '6px' }}
                  />
                  Pangkat Panel
                </h2>
                <span className="evidence-count-pill">
                  {assignedPanel.length} / 3
                </span>
              </div>

              {assignedPanel.length === 0 ? (
                <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {isBikol
                    ? 'Mayo pang naka-assign na Pangkat member.'
                    : 'No Pangkat members assigned yet.'}
                </p>
              ) : (
                <ul className="attached-files-list">
                  {assignedPanel.map((p) => (
                    <li
                      key={p.assignmentId}
                      style={{
                        fontSize: '0.84rem',
                        padding: '6px 0',
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <strong>{p.member?.fullName || 'Lupon Member'}</strong>
                      <span style={{ color: '#475569' }}>{p.panelRole}</span>
                    </li>
                  ))}
                </ul>
              )}

              {canAssignPangkat && assignedPanel.length < 3 && (
                <form
                  onSubmit={handleAssignPangkat}
                  style={{ marginTop: '10px', display: 'grid', gap: '8px' }}
                >
                  <select
                    aria-label="Select Lupon member"
                    value={selectedMemberId}
                    onChange={(e) => {
                      setSelectedMemberId(e.target.value);
                      setPangkatError('');
                    }}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.83rem',
                    }}
                  >
                    <option value="">
                      {isBikol ? '-- Pumili nin Miyembro --' : '-- Select Member --'}
                    </option>
                    {eligibleLuponMembers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.fullName} ({m.role.replace('_', ' ')})
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Select panel role"
                    value={selectedPanelRole}
                    onChange={(e) => setSelectedPanelRole(e.target.value)}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.83rem',
                    }}
                  >
                    <option value="Chairman">Pangkat Chairman</option>
                    <option value="Secretary">Pangkat Secretary</option>
                    <option value="Member">Pangkat Member</option>
                  </select>

                  {pangkatError && (
                    <p
                      style={{
                        color: '#dc2626',
                        fontSize: '0.78rem',
                        margin: 0,
                      }}
                    >
                      {pangkatError}
                    </p>
                  )}

                  <button type="submit" className="case-view-hearings-btn">
                    <Plus size={14} strokeWidth={2.2} />
                    <span>
                      {isBikol ? 'I-assign sa Pangkat' : 'Assign to Pangkat'}
                    </span>
                  </button>
                </form>
              )}
            </section>

            {/* Impormasyon ng Insidente */}
            <section
              className="case-side-card"
              aria-labelledby="incidentInfoHeading"
            >
              <h2 id="incidentInfoHeading" className="case-side-card-title">
                {t.incidentInfoHeading}
              </h2>

              <dl className="incident-dl">
                {incidentDetails.map((row) => (
                  <div key={row.label} className="incident-dl-row">
                    <dt className="incident-dt">{row.label}</dt>
                    <dd className="incident-dd">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Evidence Attached */}
            <section
              className="case-side-card"
              aria-labelledby="evidenceAttachedHeading"
            >
              <div className="evidence-card-header">
                <h2
                  id="evidenceAttachedHeading"
                  className="case-side-card-title"
                >
                  {t.evidenceHeading}
                </h2>
                <span className="evidence-count-pill">
                  {t.filesBadge(evidenceFiles.length)}
                </span>
              </div>

              {evidenceFiles.length === 0 ? (
                <p style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {isBikol
                    ? 'Mayo nin naka-attach na dokumento.'
                    : 'No evidence files attached.'}
                </p>
              ) : (
                <ul className="attached-files-list">
                  {evidenceFiles.map((fileObj) => (
                    <li key={fileObj.evidenceId || fileObj.fileName}>
                      <button
                        type="button"
                        className={`attached-file-link ${
                          previewFileName === fileObj.fileName
                            ? 'is-selected'
                            : ''
                        }`}
                        onClick={() => setPreviewFileName(fileObj.fileName)}
                      >
                        <FileText size={14} strokeWidth={2} />
                        <span>{fileObj.fileName}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {previewFileName && (
                <div
                  className="evidence-preview-notice"
                  role="status"
                  aria-live="polite"
                >
                  <span>{t.previewNotice(previewFileName)}</span>
                  <button
                    type="button"
                    className="evidence-preview-close"
                    aria-label={t.closePreviewLabel}
                    onClick={() => setPreviewFileName('')}
                  >
                    <X size={13} strokeWidth={2.2} />
                  </button>
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </LuponLayout>
  );
}

export default LuponCaseView;