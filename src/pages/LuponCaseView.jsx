import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  FileText,
  Check,
  X,
  Users,
  Plus,
  Pencil,
  Save,
  Lock,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import LuponLayout from '../components/LuponLayout';
import ConfirmModal from '../components/ConfirmModal';
import {
  useBlotTrack,
  computeStatutoryKpStatus,
} from '../context/BlotTrackContext';
import './LuponCaseView.css';

const CIVIL_INCIDENT_TYPES = new Set([
  'collection sum of money',
  'property boundary dispute',
  'breach of contract',
  'utang',
  'hangganan nin daga',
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
  const narrative = (caseRecord?.incidentNarrative || '').trim().toLowerCase();
  if (narrative.startsWith('criminal')) return 'Criminal';
  return 'Civil';
}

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
    Blotter_Recorded: isBikol ? 'NAKA-BLOTTER' : 'BLOTTER RECORDED',
    Active_Mediation: isBikol ? 'NASA MEDIATION' : 'IN MEDIATION',
    Conciliation: isBikol ? 'NASA CONCILIATION' : 'IN CONCILIATION',
    Arbitration: isBikol ? 'NASA ARBITRATION' : 'IN ARBITRATION',
    Settled: isBikol ? 'ARIGLADO / SETTLED' : 'SETTLED',
    CFA_Issued: isBikol ? 'MAY CFA NA' : 'CFA ISSUED',
    Rejected: isBikol ? 'DAI INAKO / REJECTED' : 'REJECTED',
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
    removePangkatMember,
    addConciliationNote,
    showToast,
  } = useBlotTrack();

  const [previewFileName, setPreviewFileName] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedPanelRole] = useState('Member');
  const [pangkatError, setPangkatError] = useState('');
  const [noteText, setNoteText] = useState('');

  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: '',
    variant: 'primary',
    onConfirm: () => {},
  });

  // Editable states for Complainant, Respondent, and Incident Information
  const [isEditingComplainant, setIsEditingComplainant] = useState(false);
  const [complainantForm, setComplainantForm] = useState({
    fullName: '',
    address: '',
    mobileNumber: '',
  });

  const [isEditingRespondent, setIsEditingRespondent] = useState(false);
  const [respondentForm, setRespondentForm] = useState({
    fullName: '',
    address: '',
    mobileNumber: '',
  });

  const [isEditingIncident, setIsEditingIncident] = useState(false);
  const [incidentForm, setIncidentForm] = useState({
    incidentType: '',
    caseNatureCategory: 'Civil',
    dateFiled: '',
    incidentDatetime: '',
    barangayName: '',
    purokZone: '',
  });

  const matchedCase =
    cases.find(
      (c) =>
        c.caseNumber.toLowerCase() === String(caseId || '').toLowerCase() ||
        String(c.caseId) === String(caseId || '')
    ) || cases[0];

  const role = currentUser?.role || 'Secretary';
  const canManageCase = role === 'Secretary' || role === 'Chairman';
  const canAssignPangkat = role === 'Chairman' || role === 'Secretary';

  const isOnlineFiling = matchedCase?.filingSource !== 'Walk_In';
  const isPendingOnline =
    isOnlineFiling && matchedCase?.validationStatus === 'Pending';

  // System-assigned stage based on RA 7160 Katarungang Pambarangay statutory timeline
  const statutoryStatus = computeStatutoryKpStatus(matchedCase);

  // Unlock Pangkat & Conciliation Remarks only when statutory stage is Conciliation or Arbitration
  const isConciliationOrArbitration =
    statutoryStatus === 'Conciliation' ||
    statutoryStatus === 'Arbitration';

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

  useEffect(() => {
    if (!matchedCase) return;
    setComplainantForm({
      fullName: complainant.fullName || '',
      address: complainant.address || '',
      mobileNumber: complainant.mobileNumber || '',
    });
    setRespondentForm({
      fullName: respondent.fullName || '',
      address: respondent.address || '',
      mobileNumber: respondent.mobileNumber || '',
    });
    setIncidentForm({
      incidentType: matchedCase.incidentType || 'General Complaint',
      caseNatureCategory: resolveNatureCategory(matchedCase),
      dateFiled: (matchedCase.dateFiled || '').slice(0, 10),
      incidentDatetime: matchedCase.incidentDatetime || '',
      barangayName: matchedCase.barangayName || 'Abella',
      purokZone: matchedCase.purokZone || 'Zone 1',
    });
    setIsEditingComplainant(false);
    setIsEditingRespondent(false);
    setIsEditingIncident(false);
  }, [matchedCase?.caseId]);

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

  const isPangkatIncomplete = assignedPanel.length < 3;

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

  // Validate Online Filing (statutory timeline starts upon validation)
  const handleValidateCase = () => {
    if (!matchedCase) return;
    const prevSnapshot = {
      validationStatus: matchedCase.validationStatus,
      caseStatus: matchedCase.caseStatus,
      validatedAt: matchedCase.validatedAt,
      attentionBadge: matchedCase.attentionBadge,
      attentionLabel: matchedCase.attentionLabel,
    };

    updateCaseRecord(
      matchedCase.caseId,
      { validationStatus: 'Validated' },
      `Validated online complaint ${matchedCase.caseNumber}.`
    );

    showToast({
      variant: 'success',
      title: isBikol ? 'Kumpirmado na an Reklamo' : 'Complaint Validated',
      message: isBikol
        ? `Na-validate na an kaso ${matchedCase.caseNumber} asin nagpoon na an statutory timeline.`
        : `Case ${matchedCase.caseNumber} validated and statutory timeline started.`,
      onUndo: () => {
        updateCaseRecord(
          matchedCase.caseId,
          prevSnapshot,
          `Reverted validation for Case ${matchedCase.caseNumber}.`
        );
      },
    });
  };

  // Reject Online Filing
  const handleRejectCase = () => {
    if (!matchedCase) return;
    const prevSnapshot = {
      validationStatus: matchedCase.validationStatus,
      caseStatus: matchedCase.caseStatus,
      attentionBadge: matchedCase.attentionBadge,
      isArchived: matchedCase.isArchived,
      archivedAt: matchedCase.archivedAt,
    };

    updateCaseRecord(
      matchedCase.caseId,
      {
        validationStatus: 'Rejected',
        caseStatus: 'Rejected',
        attentionBadge: 'Rejected',
        isArchived: true,
      },
      `Rejected online complaint ${matchedCase.caseNumber}.`
    );

    showToast({
      variant: 'error',
      title: isBikol ? 'Dai Inako an Reklamo' : 'Complaint Rejected',
      message: isBikol
        ? `Na-reject asin na-archive na an kaso ${matchedCase.caseNumber}.`
        : `Online complaint ${matchedCase.caseNumber} has been rejected.`,
      onUndo: () => {
        updateCaseRecord(
          matchedCase.caseId,
          prevSnapshot,
          `Restored rejected Case ${matchedCase.caseNumber}.`
        );
      },
    });
  };

  const openValidateConfirm = () => {
    setConfirmDialog({
      isOpen: true,
      title: isBikol ? 'I-validate an Reklamo?' : 'Validate Online Complaint?',
      message: isBikol
        ? `Kumpirmaron an kaso ${matchedCase.caseNumber} asin poonan an Katarungang Pambarangay timeline?`
        : `Confirm case ${matchedCase.caseNumber} and start the Katarungang Pambarangay statutory timeline?`,
      confirmLabel: isBikol ? 'I-validate' : 'Validate Case',
      variant: 'primary',
      onConfirm: handleValidateCase,
    });
  };

  const openRejectConfirm = () => {
    setConfirmDialog({
      isOpen: true,
      title: isBikol ? 'I-reject an Reklamo?' : 'Reject Online Complaint?',
      message: isBikol
        ? `Sigurado ka na dai aakuon an kaso ${matchedCase.caseNumber}? I-aarchive ini pagkatapos.`
        : `Are you sure you want to reject case ${matchedCase.caseNumber}? It will be archived immediately.`,
      confirmLabel: isBikol ? 'I-reject' : 'Reject Case',
      variant: 'danger',
      onConfirm: handleRejectCase,
    });
  };

  const handleSaveComplainant = (e) => {
    e.preventDefault();
    if (!matchedCase || !complainantForm.fullName.trim()) {
      showToast({
        variant: 'caution',
        title: isBikol ? 'Kulang na Impormasyon' : 'Missing Name',
        message: isBikol
          ? 'Kinakaipuhan an pangaran kan Complainant.'
          : 'Complainant full name is required.',
      });
      return;
    }

    const prevComplainants = matchedCase.complainants;
    const updatedComplainants = [
      {
        ...complainant,
        fullName: complainantForm.fullName.trim(),
        address: complainantForm.address.trim(),
        mobileNumber: complainantForm.mobileNumber.trim(),
      },
      ...(matchedCase.complainants?.slice(1) || []),
    ];

    updateCaseRecord(
      matchedCase.caseId,
      { complainants: updatedComplainants },
      `Updated complainant details for Case ${matchedCase.caseNumber}.`
    );
    setIsEditingComplainant(false);
    showToast({
      variant: 'success',
      title: isBikol ? 'Na-update na an Complainant' : 'Complainant Updated',
      message: isBikol
        ? 'Naitagama na an bagong impormasyon kan Complainant.'
        : 'Complainant details updated.',
      onUndo: () => {
        updateCaseRecord(
          matchedCase.caseId,
          { complainants: prevComplainants },
          `Reverted complainant details for Case ${matchedCase.caseNumber}.`
        );
      },
    });
  };

  // Save Edited Respondent
  const handleSaveRespondent = (e) => {
    e.preventDefault();
    if (!matchedCase || !respondentForm.fullName.trim()) {
      showToast({
        variant: 'caution',
        title: isBikol ? 'Kulang na Impormasyon' : 'Missing Name',
        message: isBikol
          ? 'Kinakaipuhan an pangaran kan Respondent.'
          : 'Respondent full name is required.',
      });
      return;
    }

    const prevRespondents = matchedCase.respondents;
    const updatedRespondents = [
      {
        ...respondent,
        fullName: respondentForm.fullName.trim(),
        address: respondentForm.address.trim(),
        mobileNumber: respondentForm.mobileNumber.trim(),
      },
      ...(matchedCase.respondents?.slice(1) || []),
    ];

    updateCaseRecord(
      matchedCase.caseId,
      { respondents: updatedRespondents },
      `Updated respondent details for Case ${matchedCase.caseNumber}.`
    );
    setIsEditingRespondent(false);
    showToast({
      variant: 'success',
      title: isBikol ? 'Na-update na an Respondent' : 'Respondent Updated',
      message: isBikol
        ? 'Naitagama na an bagong impormasyon kan Respondent.'
        : 'Respondent details updated.',
      onUndo: () => {
        updateCaseRecord(
          matchedCase.caseId,
          { respondents: prevRespondents },
          `Reverted respondent details for Case ${matchedCase.caseNumber}.`
        );
      },
    });
  };

  // Save Edited Incident Information Table
  const handleSaveIncident = (e) => {
    e.preventDefault();
    if (!matchedCase || !incidentForm.incidentType.trim()) {
      showToast({
        variant: 'caution',
        title: isBikol ? 'Kulang na Impormasyon' : 'Missing Title',
        message: isBikol
          ? 'Kinakaipuhan an Complaint title.'
          : 'Complaint title is required.',
      });
      return;
    }

    const prevIncidentSnapshot = {
      incidentType: matchedCase.incidentType,
      caseNatureCategory: matchedCase.caseNatureCategory,
      dateFiled: matchedCase.dateFiled,
      incidentDatetime: matchedCase.incidentDatetime,
      barangayName: matchedCase.barangayName,
      purokZone: matchedCase.purokZone,
    };

    updateCaseRecord(
      matchedCase.caseId,
      {
        incidentType: incidentForm.incidentType.trim(),
        caseNatureCategory: incidentForm.caseNatureCategory,
        dateFiled: incidentForm.dateFiled || matchedCase.dateFiled,
        incidentDatetime: incidentForm.incidentDatetime.trim(),
        barangayName: incidentForm.barangayName.trim() || matchedCase.barangayName,
        purokZone: incidentForm.purokZone.trim() || matchedCase.purokZone,
      },
      `Updated incident information for Case ${matchedCase.caseNumber}.`
    );
    setIsEditingIncident(false);
    showToast({
      variant: 'success',
      title: isBikol ? 'Na-update na an Insidente' : 'Incident Info Updated',
      message: isBikol
        ? 'Naitagama na an Impormasyon kan Insidente.'
        : 'Incident information updated.',
      onUndo: () => {
        updateCaseRecord(
          matchedCase.caseId,
          prevIncidentSnapshot,
          `Reverted incident info for Case ${matchedCase.caseNumber}.`
        );
      },
    });
  };

  const handleAssignPangkat = (e) => {
    e.preventDefault();
    if (!matchedCase || !isConciliationOrArbitration) return;
    if (!selectedMemberId) {
      const msgText = isBikol
        ? 'Pumili muna nin miyembro kan Lupon.'
        : 'Please select an active Lupon member.';
      setPangkatError(msgText);
      showToast({
        variant: 'caution',
        title: isBikol ? 'Pumili nin Miyembro' : 'Select Member',
        message: msgText,
      });
      return;
    }

    const assignedUserId = Number(selectedMemberId);
    const res = assignPangkatMember(
      matchedCase.caseId,
      assignedUserId,
      selectedPanelRole
    );

    if (!res.ok) {
      setPangkatError(res.error);
      showToast({
        variant: 'error',
        title: isBikol ? 'Dai Naidagdag' : 'Assignment Failed',
        message: res.error,
      });
      return;
    }

    setPangkatError('');
    setSelectedMemberId('');
    const nextCount = assignedPanel.length + 1;

    if (nextCount < 3) {
      showToast({
        variant: 'caution',
        title: isBikol
          ? `Pangkat (${nextCount}/3 Miyembro)`
          : `Pangkat (${nextCount}/3 Members)`,
        message: isBikol
          ? `Naidagdag na (${nextCount}/3). Kaipuhan nin dai mababa sa 3 miyembro an Pangkat.`
          : `Member assigned (${nextCount}/3). Pangkat requires at least 3 members.`,
        onUndo: () => removePangkatMember(matchedCase.caseId, assignedUserId),
      });
    } else {
      showToast({
        variant: 'success',
        title: isBikol ? 'Kumpleto na an Pangkat' : 'Pangkat Complete',
        message: isBikol
          ? 'Kumpleto na an 3 miyembro kan Pangkat ng Tagapagkasundo.'
          : 'All 3 Pangkat ng Tagapagkasundo members assigned.',
        onUndo: () => removePangkatMember(matchedCase.caseId, assignedUserId),
      });
    }
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!matchedCase || !isConciliationOrArbitration || !noteText.trim()) return;
    if (isPangkatIncomplete) {
      const msgText = isBikol
        ? 'Dai pwedeng magdagdag nin remarks kun kulang sa 3 an miyembro kan Pangkat.'
        : 'Assign at least 3 Pangkat members before logging conciliation remarks.';
      setPangkatError(msgText);
      showToast({
        variant: 'caution',
        title: isBikol ? 'Kulang an Pangkat' : 'Incomplete Pangkat',
        message: msgText,
      });
      return;
    }
    const latestHearingId = caseHearings[0]?.hearingId || null;
    addConciliationNote(matchedCase.caseId, latestHearingId, noteText);
    setNoteText('');
    showToast({
      variant: 'success',
      title: isBikol ? 'Naitagama na an Remarks' : 'Remarks Saved',
      message: isBikol
        ? 'Naitagama na an conciliation remarks sa kaso.'
        : 'Conciliation note saved to case record.',
    });
  };

  const content = {
    bikol: {
      back: 'Magbalik',
      statusBadge: formatStatusLabel(statutoryStatus, true),
      validateLabel: 'I-validate',
      rejectLabel: 'I-reject',
      hearingsLabel: 'Hearings',
      narrativeHeading: 'Naratibo',
      complainantBadge: 'COMPLAINANT',
      respondentBadge: 'RESPONDENT',
      addressLabel: 'Address',
      mobileLabel: 'Mobile',
      editLabel: 'Edit',
      saveLabel: 'I-save',
      cancelLabel: 'Ikansela',
      reliefHeading: 'Requested Relief / Hinihinging Ayos',
      incidentInfoHeading: 'Impormasyon kan Insidente',
      titleField: 'Complaint title',
      natureCategoryField: 'Nature (Civil / Criminal)',
      filingSourceField: 'Filing source',
      dateFiledField: 'Date filed',
      locationField: 'Incident details',
      filedThroughField: 'Barangay & Zone',
      stageLockedNotice:
        'Naka-disable muna ini. Buksan sana kun nasa Conciliation o Arbitration na an kaso base sa KP statutory timeline.',
      minMembersWarning:
        'An Pangkat Panel dai dapat mababa sa 3 miyembro. Mag-assign pa nin miyembro.',
      evidenceHeading: 'Evidence Attached',
      filesBadge: (count) => `${count} ${count === 1 ? 'FILE' : 'FILES'}`,
      previewNotice: (file) => `Binubuksan an preview kan dokumento: ${file}`,
      closePreviewLabel: 'Isara an preview',
    },
    en: {
      back: 'Back',
      statusBadge: formatStatusLabel(statutoryStatus, false),
      validateLabel: 'Validate',
      rejectLabel: 'Reject',
      hearingsLabel: 'Hearings',
      narrativeHeading: 'Narrative',
      complainantBadge: 'COMPLAINANT',
      respondentBadge: 'RESPONDENT',
      addressLabel: 'Address',
      mobileLabel: 'Mobile',
      editLabel: 'Edit',
      saveLabel: 'Save',
      cancelLabel: 'Cancel',
      reliefHeading: 'Requested Relief',
      incidentInfoHeading: 'Incident Information',
      titleField: 'Complaint title',
      natureCategoryField: 'Nature (Civil / Criminal)',
      filingSourceField: 'Filing source',
      dateFiledField: 'Date filed',
      locationField: 'Incident details',
      filedThroughField: 'Barangay & Zone',
      stageLockedNotice:
        'Disabled until the system transitions this case to Conciliation or Arbitration under the KP statutory timeline.',
      minMembersWarning:
        'Pangkat Panel cannot have fewer than 3 members. Please complete all 3 slots.',
      evidenceHeading: 'Evidence Attached',
      filesBadge: (count) => `${count} ${count === 1 ? 'FILE' : 'FILES'}`,
      previewNotice: (file) => `Opening document preview: ${file}`,
      closePreviewLabel: 'Close preview',
    },
  };

  const t = content[language === 'en' ? 'en' : 'bikol'];

  const resolvedNature = resolveNatureCategory(matchedCase);
  const displayCaseCode = `Case ${matchedCase?.caseNumber || caseId} • ${
    matchedCase?.incidentType || 'Barangay Case'
  } (${resolvedNature}) • ${matchedCase?.purokZone || 'Zone 1'}`;

  const incidentDetails = [
    {
      label: t.titleField,
      value: matchedCase?.incidentType || 'General Complaint',
    },
    {
      label: t.natureCategoryField,
      value: resolvedNature,
    },
    {
      label: t.filingSourceField,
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

  const smallInputStyle = {
    width: '100%',
    padding: '7px 10px',
    borderRadius: '7px',
    border: '1px solid #cbd5e1',
    fontSize: '0.84rem',
    fontFamily: 'inherit',
  };

  const inlineEditBtnStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    background: '#f1f5f9',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '4px 9px',
    fontSize: '0.76rem',
    fontWeight: 600,
    color: '#1e293b',
    cursor: 'pointer',
  };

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

        {/* Online Filing Validation Banner */}
        {isPendingOnline && (
          <div
            role="region"
            aria-label="Online filing validation required"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              backgroundColor: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: '10px',
              padding: '12px 16px',
              marginBottom: '16px',
            }}
          >
            <div>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  color: '#92400e',
                }}
              >
                {isBikol
                  ? 'Online na Reklamo — Kaipuhan nin Validation'
                  : 'Online Resident Submission — Validation Required'}
              </p>
              <p
                style={{
                  margin: '2px 0 0',
                  fontSize: '0.8rem',
                  color: '#b45309',
                }}
              >
                {isBikol
                  ? 'Repasuhon an detalye kan nagreklamo asin i-validate bago magpadagos sa mediation o hearing.'
                  : 'Verify the complainant details and narrative before starting the Katarungang Pambarangay timeline or scheduling hearings.'}
              </p>
            </div>

            {canManageCase && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="case-view-hearings-btn"
                  style={{
                    backgroundColor: '#15803d',
                    borderColor: '#15803d',
                    color: '#ffffff',
                  }}
                  onClick={openValidateConfirm}
                >
                  <Check size={15} strokeWidth={2.2} />
                  <span>{t.validateLabel}</span>
                </button>

                <button
                  type="button"
                  className="case-view-sms-btn"
                  style={{
                    backgroundColor: '#fef2f2',
                    borderColor: '#fecaca',
                    color: '#dc2626',
                  }}
                  onClick={openRejectConfirm}
                >
                  <X size={15} strokeWidth={2.2} />
                  <span>{t.rejectLabel}</span>
                </button>
              </div>
            )}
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

          <div
            className="case-view-actions"
            style={{ flexWrap: 'wrap', gap: '8px' }}
          >
            {isPendingOnline ? (
              <span
                className="case-view-hearings-btn"
                aria-disabled="true"
                title={
                  isBikol
                    ? 'I-validate muna an online na kaso bago mag-schedule nin hearing.'
                    : 'Validate this online case before scheduling hearings.'
                }
                style={{
                  opacity: 0.55,
                  cursor: 'not-allowed',
                  pointerEvents: 'none',
                }}
              >
                <Lock size={15} strokeWidth={2} />
                <span>{t.hearingsLabel}</span>
              </span>
            ) : (
              <Link to="/lupon-hearings" className="case-view-hearings-btn">
                <Calendar size={15} strokeWidth={2} />
                <span>{t.hearingsLabel}</span>
              </Link>
            )}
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

            {/* Editable Complainant & Respondent Cards */}
            <div className="case-view-parties-grid">
              {/* Complainant */}
              <section
                className="party-detail-card"
                aria-label={t.complainantBadge}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                  }}
                >
                  <span className="party-role-pill is-complainant">
                    {t.complainantBadge}
                  </span>
                  {canManageCase && !isEditingComplainant && (
                    <button
                      type="button"
                      style={inlineEditBtnStyle}
                      onClick={() => setIsEditingComplainant(true)}
                    >
                      <Pencil size={12} />
                      <span>{t.editLabel}</span>
                    </button>
                  )}
                </div>

                {isEditingComplainant ? (
                  <form
                    onSubmit={handleSaveComplainant}
                    style={{ display: 'grid', gap: '8px' }}
                  >
                    <div>
                      <label className="party-info-label">Full Name</label>
                      <input
                        type="text"
                        required
                        style={smallInputStyle}
                        value={complainantForm.fullName}
                        onChange={(e) =>
                          setComplainantForm((prev) => ({
                            ...prev,
                            fullName: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="party-info-label">{t.addressLabel}</label>
                      <input
                        type="text"
                        style={smallInputStyle}
                        value={complainantForm.address}
                        onChange={(e) =>
                          setComplainantForm((prev) => ({
                            ...prev,
                            address: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="party-info-label">{t.mobileLabel}</label>
                      <input
                        type="text"
                        style={smallInputStyle}
                        value={complainantForm.mobileNumber}
                        onChange={(e) =>
                          setComplainantForm((prev) => ({
                            ...prev,
                            mobileNumber: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                      <button
                        type="submit"
                        className="case-view-hearings-btn"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                      >
                        <Save size={13} />
                        <span>{t.saveLabel}</span>
                      </button>
                      <button
                        type="button"
                        style={inlineEditBtnStyle}
                        onClick={() => {
                          setIsEditingComplainant(false);
                          setComplainantForm({
                            fullName: complainant.fullName || '',
                            address: complainant.address || '',
                            mobileNumber: complainant.mobileNumber || '',
                          });
                        }}
                      >
                        {t.cancelLabel}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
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
                  </>
                )}
              </section>

              {/* Respondent */}
              <section
                className="party-detail-card"
                aria-label={t.respondentBadge}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                  }}
                >
                  <span className="party-role-pill is-respondent">
                    {t.respondentBadge}
                  </span>
                  {canManageCase && !isEditingRespondent && (
                    <button
                      type="button"
                      style={inlineEditBtnStyle}
                      onClick={() => setIsEditingRespondent(true)}
                    >
                      <Pencil size={12} />
                      <span>{t.editLabel}</span>
                    </button>
                  )}
                </div>

                {isEditingRespondent ? (
                  <form
                    onSubmit={handleSaveRespondent}
                    style={{ display: 'grid', gap: '8px' }}
                  >
                    <div>
                      <label className="party-info-label">Full Name</label>
                      <input
                        type="text"
                        required
                        style={smallInputStyle}
                        value={respondentForm.fullName}
                        onChange={(e) =>
                          setRespondentForm((prev) => ({
                            ...prev,
                            fullName: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="party-info-label">{t.addressLabel}</label>
                      <input
                        type="text"
                        style={smallInputStyle}
                        value={respondentForm.address}
                        onChange={(e) =>
                          setRespondentForm((prev) => ({
                            ...prev,
                            address: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="party-info-label">{t.mobileLabel}</label>
                      <input
                        type="text"
                        style={smallInputStyle}
                        value={respondentForm.mobileNumber}
                        onChange={(e) =>
                          setRespondentForm((prev) => ({
                            ...prev,
                            mobileNumber: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                      <button
                        type="submit"
                        className="case-view-hearings-btn"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                      >
                        <Save size={13} />
                        <span>{t.saveLabel}</span>
                      </button>
                      <button
                        type="button"
                        style={inlineEditBtnStyle}
                        onClick={() => {
                          setIsEditingRespondent(false);
                          setRespondentForm({
                            fullName: respondent.fullName || '',
                            address: respondent.address || '',
                            mobileNumber: respondent.mobileNumber || '',
                          });
                        }}
                      >
                        {t.cancelLabel}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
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
                  </>
                )}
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

            {/* Conciliation & Mediation Remarks Log (Disabled unless Conciliation / Arbitration) */}
            <section
              className="case-view-section"
              aria-labelledby="conciliationNotesHeading"
              style={{
                opacity: isConciliationOrArbitration ? 1 : 0.65,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '6px',
                }}
              >
                <h2
                  id="conciliationNotesHeading"
                  className="case-view-section-label"
                  style={{ margin: 0 }}
                >
                  Conciliation & Mediation Minutes
                </h2>
                {!isConciliationOrArbitration && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: '#64748b',
                    }}
                  >
                    <Lock size={12} />
                    <span>Conciliation / Arbitration Only</span>
                  </span>
                )}
              </div>

              {!isConciliationOrArbitration && (
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: '#64748b',
                    marginBottom: '8px',
                  }}
                >
                  {t.stageLockedNotice}
                </p>
              )}

              <form
                onSubmit={handleAddNote}
                className="case-view-text-box"
                style={{ marginBottom: '12px' }}
              >
                <textarea
                  rows={2}
                  disabled={!isConciliationOrArbitration}
                  style={{
                    width: '100%',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    padding: '10px',
                    fontSize: '0.88rem',
                    fontFamily: 'inherit',
                    marginBottom: '8px',
                    backgroundColor: isConciliationOrArbitration
                      ? '#ffffff'
                      : '#f8fafc',
                    cursor: isConciliationOrArbitration ? 'text' : 'not-allowed',
                  }}
                  placeholder={
                    isBikol
                      ? 'Magdagdag nin minutes o remarks kan pag-oolay...'
                      : 'Add conciliation or mediation session remarks...'
                  }
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <button
                  type="submit"
                  className="case-view-hearings-btn"
                  disabled={!isConciliationOrArbitration}
                  style={{
                    opacity: isConciliationOrArbitration ? 1 : 0.6,
                    cursor: isConciliationOrArbitration
                      ? 'pointer'
                      : 'not-allowed',
                  }}
                >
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
            {/* Pangkat ng Tagapagkasundo Panel (Disabled unless Conciliation/Arbitration; Minimum 3 Members) */}
            <section
              className="case-side-card"
              style={{
                opacity: isConciliationOrArbitration ? 1 : 0.65,
              }}
            >
              <div className="evidence-card-header">
                <h2 className="case-side-card-title">
                  <Users
                    size={15}
                    style={{ verticalAlign: 'text-bottom', marginRight: '6px' }}
                  />
                  Pangkat Panel
                </h2>
                <span
                  className="evidence-count-pill"
                  style={
                    isConciliationOrArbitration && isPangkatIncomplete
                      ? { backgroundColor: '#fef2f2', color: '#dc2626' }
                      : undefined
                  }
                >
                  {assignedPanel.length} / 3 (Min 3)
                </span>
              </div>

              {!isConciliationOrArbitration && (
                <p
                  style={{
                    fontSize: '0.79rem',
                    color: '#64748b',
                    marginBottom: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <Lock size={13} />
                  <span>{t.stageLockedNotice}</span>
                </p>
              )}

              {isConciliationOrArbitration && isPangkatIncomplete && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '6px',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    fontSize: '0.78rem',
                    marginBottom: '10px',
                  }}
                >
                  <AlertCircle
                    size={14}
                    style={{ flexShrink: 0, marginTop: '2px' }}
                  />
                  <span>{t.minMembersWarning}</span>
                </div>
              )}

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
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <span>
                        <strong>{p.member?.fullName || 'Lupon Member'}</strong>{' '}
                        <span style={{ color: '#475569' }}>({p.panelRole})</span>
                      </span>
                      {isConciliationOrArbitration &&
                        canAssignPangkat &&
                        removePangkatMember && (
                          <button
                            type="button"
                            aria-label="Remove member"
                            onClick={() => {
                              removePangkatMember(matchedCase.caseId, p.userId);
                              showToast({
                                variant: 'caution',
                                title: isBikol
                                  ? 'Hinale an Miyembro'
                                  : 'Member Removed',
                                message: isBikol
                                  ? `Hinale si ${p.member?.fullName || 'Lupon Member'} sa Pangkat.`
                                  : `Removed ${p.member?.fullName || 'Lupon Member'} from Pangkat.`,
                              });
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#dc2626',
                              cursor: 'pointer',
                              padding: '2px',
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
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
                    disabled={!isConciliationOrArbitration}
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
                      backgroundColor: isConciliationOrArbitration
                        ? '#ffffff'
                        : '#f8fafc',
                      cursor: isConciliationOrArbitration
                        ? 'pointer'
                        : 'not-allowed',
                    }}
                  >
                    <option value="">
                      {isBikol
                        ? '-- Pumili nin Miyembro --'
                        : '-- Select Member --'}
                    </option>
                    {eligibleLuponMembers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.fullName} ({m.role.replace('_', ' ')})
                      </option>
                    ))}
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

                  <button
                    type="submit"
                    className="case-view-hearings-btn"
                    disabled={!isConciliationOrArbitration}
                    style={{
                      opacity: isConciliationOrArbitration ? 1 : 0.6,
                      cursor: isConciliationOrArbitration
                        ? 'pointer'
                        : 'not-allowed',
                    }}
                  >
                    <Plus size={14} strokeWidth={2.2} />
                    <span>
                      {isBikol ? 'I-assign sa Pangkat' : 'Assign to Pangkat'}
                    </span>
                  </button>
                </form>
              )}
            </section>

            {/* Editable Impormasyon kan Insidente (For Both Online & Walk-In) */}
            <section
              className="case-side-card"
              aria-labelledby="incidentInfoHeading"
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px',
                }}
              >
                <h2
                  id="incidentInfoHeading"
                  className="case-side-card-title"
                  style={{ margin: 0 }}
                >
                  {t.incidentInfoHeading}
                </h2>
                {canManageCase && !isEditingIncident && (
                  <button
                    type="button"
                    style={inlineEditBtnStyle}
                    onClick={() => setIsEditingIncident(true)}
                  >
                    <Pencil size={12} />
                    <span>{t.editLabel}</span>
                  </button>
                )}
              </div>

              {isEditingIncident ? (
                <form
                  onSubmit={handleSaveIncident}
                  style={{ display: 'grid', gap: '9px' }}
                >
                  <div>
                    <label className="incident-dt">{t.titleField}</label>
                    <input
                      type="text"
                      required
                      style={smallInputStyle}
                      value={incidentForm.incidentType}
                      onChange={(e) =>
                        setIncidentForm((prev) => ({
                          ...prev,
                          incidentType: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label className="incident-dt">
                      {t.natureCategoryField}
                    </label>
                    <select
                      style={smallInputStyle}
                      value={incidentForm.caseNatureCategory}
                      onChange={(e) =>
                        setIncidentForm((prev) => ({
                          ...prev,
                          caseNatureCategory: e.target.value,
                        }))
                      }
                    >
                      <option value="Civil">Civil</option>
                      <option value="Criminal">Criminal</option>
                    </select>
                  </div>

                  <div>
                    <label className="incident-dt">{t.dateFiledField}</label>
                    <input
                      type="date"
                      style={smallInputStyle}
                      value={incidentForm.dateFiled}
                      onChange={(e) =>
                        setIncidentForm((prev) => ({
                          ...prev,
                          dateFiled: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label className="incident-dt">{t.locationField}</label>
                    <input
                      type="text"
                      style={smallInputStyle}
                      value={incidentForm.incidentDatetime}
                      onChange={(e) =>
                        setIncidentForm((prev) => ({
                          ...prev,
                          incidentDatetime: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '6px',
                    }}
                  >
                    <div>
                      <label className="incident-dt">Barangay</label>
                      <input
                        type="text"
                        style={smallInputStyle}
                        value={incidentForm.barangayName}
                        onChange={(e) =>
                          setIncidentForm((prev) => ({
                            ...prev,
                            barangayName: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className="incident-dt">Zone</label>
                      <input
                        type="text"
                        style={smallInputStyle}
                        value={incidentForm.purokZone}
                        onChange={(e) =>
                          setIncidentForm((prev) => ({
                            ...prev,
                            purokZone: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                    <button
                      type="submit"
                      className="case-view-hearings-btn"
                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    >
                      <Save size={13} />
                      <span>{t.saveLabel}</span>
                    </button>
                    <button
                      type="button"
                      style={inlineEditBtnStyle}
                      onClick={() => setIsEditingIncident(false)}
                    >
                      {t.cancelLabel}
                    </button>
                  </div>
                </form>
              ) : (
                <dl className="incident-dl">
                  {incidentDetails.map((row) => (
                    <div key={row.label} className="incident-dl-row">
                      <dt className="incident-dt">{row.label}</dt>
                      <dd className="incident-dd">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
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

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmDialog.isOpen}
        onClose={() =>
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }))
        }
        onConfirm={confirmDialog.onConfirm}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        cancelLabel={isBikol ? 'Ikansela' : 'Cancel'}
        variant={confirmDialog.variant}
      />
    </LuponLayout>
  );
}

export default LuponCaseView;