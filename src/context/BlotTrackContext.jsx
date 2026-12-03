import { createContext, useContext, useEffect, useState } from 'react';
import { DEMO_NOW_ISO, STORAGE_KEY } from '../data/demoConfig';
import { createInitialSeedState } from '../data/seedData';
import ToastNotification from '../components/ToastNotification';

const BlotTrackContext = createContext(null);
const KP_MEDIATION_DAYS = 15;


export function computeStatutoryKpStatus(caseRecord, referenceIso = DEMO_NOW_ISO) {
  if (!caseRecord) return 'Pending';

  // 1. Terminal or pre-validation states take precedence
  if (
    caseRecord.validationStatus === 'Rejected' ||
    caseRecord.caseStatus === 'Rejected'
  ) {
    return 'Rejected';
  }
  if (['Settled', 'CFA_Issued', 'Dismissed'].includes(caseRecord.caseStatus)) {
    return caseRecord.caseStatus;
  }
  if (caseRecord.validationStatus === 'Pending') {
    return 'Pending';
  }
  if (caseRecord.reportType === 'blotter') {
    return 'Blotter_Recorded';
  }

  // 2. Explicit Arbitration Agreement by both parties
  if (caseRecord.isArbitrationAgreed || caseRecord.caseStatus === 'Arbitration') {
    return 'Arbitration';
  }

  // 3. Calculate elapsed calendar days under RA 7160 statutory timeline
  const startIso = (
    caseRecord.validatedAt ||
    caseRecord.dateFiled ||
    referenceIso
  ).slice(0, 10);
  const nowIso = referenceIso.slice(0, 10);
  const startMs = Date.parse(`${startIso}T00:00:00Z`);
  const nowMs = Date.parse(`${nowIso}T00:00:00Z`);
  const elapsedDays = Math.max(
    0,
    Math.floor((nowMs - startMs) / (1000 * 60 * 60 * 24))
  );

  // Days 0–15: Punong Barangay Mediation; Day 16+: Auto-escalates to Pangkat Conciliation
  if (elapsedDays > KP_MEDIATION_DAYS) {
    return 'Conciliation';
  }

  return 'Active_Mediation';
}

function normalizeCasesWithStatutoryTimeline(casesList = []) {
  return casesList.map((c) => ({
    ...c,
    caseStatus: computeStatutoryKpStatus(c),
  }));
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSeedState();
      return {
        ...seed,
        cases: normalizeCasesWithStatutoryTimeline(seed.cases),
      };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.cases) || !Array.isArray(parsed.users)) {
      const seed = createInitialSeedState();
      return {
        ...seed,
        cases: normalizeCasesWithStatutoryTimeline(seed.cases),
      };
    }
    return {
      ...parsed,
      cases: normalizeCasesWithStatutoryTimeline(parsed.cases),
    };
  } catch {
    const seed = createInitialSeedState();
    return {
      ...seed,
      cases: normalizeCasesWithStatutoryTimeline(seed.cases),
    };
  }
}

export function BlotTrackProvider({ children }) {
  const [state, setState] = useState(loadPersistedState);
  const [toast, setToast] = useState(null);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save BlotTrack demo state:', err);
    }
  }, [state]);

  const appendAudit = (
    prev,
    { userId, actorName, targetTable, targetRecordId, actionType, actionDetails }
  ) => [
    {
      auditId: Date.now() + Math.floor(Math.random() * 1000),
      userId: userId || prev.currentUser?.userId || 0,
      actorName: actorName || prev.currentUser?.fullName || 'Resident (Online)',
      targetTable,
      targetRecordId,
      actionType,
      actionDetails,
      loggedAt: DEMO_NOW_ISO,
    },
    ...prev.auditLogs,
  ];
const showToast = (options) => {
    setToast(
      typeof options === 'string'
        ? { variant: 'success', message: options }
        : options
    );
  };

  const dismissToast = () => {
    setToast(null);
  };
  
  // 1. Simulated Staff Authentication
  const loginStaff = ({ barangayName, mobileNumber, pin }) => {
    const cleanSubscriber = mobileNumber.replace(/\D/g, '').slice(-10);
    const matched = state.users.find((u) => {
      const userSubscriber = u.mobileNumber.replace(/\D/g, '').slice(-10);
      return (
        u.barangayName.toLowerCase() === barangayName.trim().toLowerCase() &&
        userSubscriber === cleanSubscriber
      );
    });

    if (!matched || matched.pin !== pin) {
      return {
        ok: false,
        error:
          'Invalid barangay, mobile number, or security PIN. Please check your credentials.',
      };
    }
    if (matched.accountStatus === 'Pending') {
      return {
        ok: false,
        error:
          'Your account registration is still pending Barangay Secretary approval.',
      };
    }
    if (matched.accountStatus === 'Inactive') {
      return {
        ok: false,
        error:
          'This account has been deactivated. Please contact your Barangay Secretary.',
      };
    }

    setState((prev) => ({
      ...prev,
      currentUser: matched,
      auditLogs: appendAudit(prev, {
        userId: matched.userId,
        actorName: matched.fullName,
        targetTable: 'USER',
        targetRecordId: matched.userId,
        actionType: 'STAFF_LOGIN',
        actionDetails: `${matched.fullName} (${matched.role}) signed in to Brgy. ${matched.barangayName}.`,
      }),
    }));

    return { ok: true, user: matched };
  };

  const logoutStaff = () => {
    setState((prev) => ({
      ...prev,
      currentUser: null,
    }));
  };

  // 2. Lupon Staff Self-Registration
  const registerLuponStaff = (payload) => {
    const duplicate = state.users.some(
      (u) =>
        u.email.toLowerCase() === payload.email.trim().toLowerCase() ||
        u.mobileNumber === payload.mobileNumber.trim()
    );
    if (duplicate) {
      return {
        ok: false,
        error: 'An account with this email or mobile number already exists.',
      };
    }

    const brgy =
      state.barangays.find((b) => b.barangayName === payload.barangayName) ||
      state.barangays[0];

    const newUser = {
      userId: Date.now(),
      barangayId: brgy.barangayId,
      barangayName: brgy.barangayName,
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      mobileNumber: payload.mobileNumber.trim(),
      password: payload.password,
      role: payload.role || 'Pangkat_Member',
      accountStatus: 'Pending',
      positionTitle: payload.positionTitle || 'Lupon Applicant',
      turnoverDeactivationAt: null,
      createdAt: DEMO_NOW_ISO,
    };

    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      auditLogs: appendAudit(prev, {
        userId: newUser.userId,
        actorName: newUser.fullName,
        targetTable: 'USER',
        targetRecordId: newUser.userId,
        actionType: 'REGISTRATION_SUBMITTED',
        actionDetails: `New ${newUser.role} registration submitted by ${newUser.fullName}.`,
      }),
    }));

    return { ok: true, user: newUser };
  };

  // 3. Submit Complaint (Resident Online or Secretary Walk-In — Defaults to Pending)
  const submitComplaint = (complaintData) => {
    const brgy =
      state.barangays.find((b) => b.barangayName === complaintData.barangayName) ||
      state.barangays[0];

    const seq = String(state.cases.length + 1).padStart(3, '0');
    const caseNumber = `2026-011-${seq}`;
    const isWalkIn = complaintData.filingSource === 'Walk_In';
    const reportType =
      complaintData.reportType === 'blotter' ? 'blotter' : 'kp';
    const isBlotter = reportType === 'blotter';

    const draftCase = {
      caseId: Date.now(),
      caseNumber,
      barangayId: brgy.barangayId,
      barangayName: brgy.barangayName,
      handledByUserId: isWalkIn ? state.currentUser?.userId || 1 : null,
      filingSource: isWalkIn ? 'Walk_In' : 'Online',
      reportType,
      incidentType: complaintData.incidentType,
      caseNatureCategory: complaintData.caseNatureCategory || null,
      purokZone: complaintData.purokZone || 'Zone 1',
      incidentDatetime: complaintData.incidentDatetime || DEMO_NOW_ISO,
      incidentNarrative: complaintData.incidentNarrative,
      reliefSought:
        complaintData.reliefSought ||
        (isBlotter
          ? 'Recorded for barangay blotter documentation.'
          : 'Amicable settlement before the Lupon.'),
      validationStatus:
        complaintData.validationStatus || (isWalkIn ? 'Validated' : 'Pending'),
      caseStatus: isWalkIn ? 'Active_Mediation' : 'Pending',
      validatedAt: isWalkIn ? DEMO_NOW_ISO : null,
      isArbitrationAgreed: false,
      attentionLabel: isWalkIn ? null : 'Review new online submission',
      attentionBadge:
        complaintData.attentionBadge ||
        (isWalkIn
          ? isBlotter
            ? 'For certification'
            : 'In Mediation'
          : isBlotter
            ? 'For certification'
            : 'Pending validation'),
      archivedAt: null,
      dateFiled: DEMO_NOW_ISO,
      complainants: complaintData.complainants,
      respondents: complaintData.respondents,
      evidence: complaintData.evidence || [],
    };

    const newCase = {
      ...draftCase,
      caseStatus: computeStatutoryKpStatus(draftCase),
    };

    const primaryMobile = newCase.complainants?.[0]?.mobileNumber;
    const simulatedSms = primaryMobile
      ? [
          {
            smsId: Date.now() + 1,
            caseId: newCase.caseId,
            hearingId: null,
            recipientMobile: primaryMobile,
            alertType: 'Case_Filed',
            messagePayload: `BlotTrack Brgy. ${brgy.barangayName}: Complaint ${caseNumber} received. Track status anytime using your Case Number.`,
            dispatchStatus: 'Sent',
            sentAt: DEMO_NOW_ISO,
          },
        ]
      : [];

    setState((prev) => ({
      ...prev,
      cases: [newCase, ...prev.cases],
      smsLogs: [...simulatedSms, ...prev.smsLogs],
      auditLogs: appendAudit(prev, {
        targetTable: 'BLOTTER_CASE',
        targetRecordId: newCase.caseId,
        actionType: isWalkIn ? 'WALKIN_CASE_ENCODED' : 'ONLINE_COMPLAINT_FILED',
        actionDetails: `Case ${caseNumber} (${newCase.incidentType}) filed in Brgy. ${brgy.barangayName}.`,
      }),
    }));

    return newCase;
  };

  // 4. Update Case Validation / Disposition / Archive (Stage Auto-Assigned by Statutory Timeline)
  const updateCaseRecord = (caseId, updates, auditNote) => {
    setState((prev) => {
      const updatedCases = prev.cases.map((c) => {
        if (c.caseId !== caseId) return c;

        const isJustValidated =
          updates.validationStatus === 'Validated' &&
          c.validationStatus !== 'Validated';

        const merged = {
          ...c,
          ...updates,
          validatedAt: isJustValidated
            ? updates.validatedAt || DEMO_NOW_ISO
            : updates.validatedAt ?? c.validatedAt,
        };

        const statutoryStatus = computeStatutoryKpStatus(merged);
        const autoArchive =
          updates.isArchived !== undefined
            ? updates.isArchived
            : ['Settled', 'Dismissed', 'CFA_Issued', 'Rejected'].includes(
                  statutoryStatus
                )
              ? true
              : c.isArchived;

        const statutoryBadgeMap = {
          Pending: 'Pending review',
          Blotter_Recorded: 'For certification',
          Active_Mediation: 'In Mediation',
          Conciliation: 'Conciliation',
          Arbitration: 'Arbitration',
          Settled: 'Settled',
          CFA_Issued: 'CFA Issued',
          Rejected: 'Rejected',
          Dismissed: 'Dismissed',
        };

        return {
          ...merged,
          caseStatus: statutoryStatus,
          attentionBadge:
            updates.attentionBadge !== undefined
              ? updates.attentionBadge
              : statutoryBadgeMap[statutoryStatus] || c.attentionBadge,
          handledByUserId: prev.currentUser?.userId || c.handledByUserId,
          isArchived: autoArchive,
          archivedAt: autoArchive && !c.archivedAt ? DEMO_NOW_ISO : c.archivedAt,
          attentionLabel:
            updates.validationStatus === 'Validated' ||
            updates.validationStatus === 'Rejected'
              ? null
              : updates.attentionLabel !== undefined
                ? updates.attentionLabel
                : c.attentionLabel,
        };
      });

      const target = updatedCases.find((c) => c.caseId === caseId);
      return {
        ...prev,
        cases: updatedCases,
        auditLogs: appendAudit(prev, {
          targetTable: 'BLOTTER_CASE',
          targetRecordId: caseId,
          actionType: 'CASE_UPDATED',
          actionDetails:
            auditNote ||
            `Updated Case ${target?.caseNumber || caseId} (${target?.caseStatus}).`,
        }),
      };
    });
  };

  // 5. Schedule or Reschedule Hearing
  const saveHearing = (hearingPayload) => {
    setState((prev) => {
      const linkedCase = prev.cases.find(
        (c) =>
          c.caseId === Number(hearingPayload.caseId) ||
          c.caseNumber === hearingPayload.caseNumber
      );
      const isEdit = Boolean(hearingPayload.hearingId);
      let savedHearingId = hearingPayload.hearingId;

      const updatedHearings = isEdit
        ? prev.hearings.map((h) =>
            h.hearingId === hearingPayload.hearingId
              ? {
                  ...h,
                  ...hearingPayload,
                  hearingDatetime: `${hearingPayload.hearingDate}T${hearingPayload.hearingTime}:00`,
                }
              : h
          )
        : [
            {
              hearingId: (savedHearingId = Date.now()),
              caseId: linkedCase?.caseId || Number(hearingPayload.caseId),
              caseNumber: linkedCase?.caseNumber || hearingPayload.caseNumber,
              hearingStage: hearingPayload.hearingStage || 'Mediation',
              title: hearingPayload.title || 'Mediation Hearing',
              hearingDate: hearingPayload.hearingDate,
              hearingTime: hearingPayload.hearingTime,
              hearingDatetime: `${hearingPayload.hearingDate}T${hearingPayload.hearingTime}:00`,
              venue: hearingPayload.venue || 'Lupon Office',
              hearingStatus: 'Scheduled',
              rescheduleReason: null,
              sessionOutcome: null,
              scheduledByUserId: prev.currentUser?.userId || 1,
            },
            ...prev.hearings,
          ];

      const recipient = linkedCase?.complainants?.[0]?.mobileNumber;
      const smsEntry = recipient
        ? [
            {
              smsId: Date.now() + 2,
              caseId: linkedCase.caseId,
              hearingId: savedHearingId,
              recipientMobile: recipient,
              alertType: 'Hearing_Reminder',
              messagePayload: `BlotTrack: Hearing for Case ${linkedCase.caseNumber} ${
                isEdit ? 'rescheduled' : 'scheduled'
              } on ${hearingPayload.hearingDate} at ${hearingPayload.hearingTime}.`,
              dispatchStatus: 'Sent',
              sentAt: DEMO_NOW_ISO,
            },
          ]
        : [];

      return {
        ...prev,
        hearings: updatedHearings,
        smsLogs: [...smsEntry, ...prev.smsLogs],
        auditLogs: appendAudit(prev, {
          targetTable: 'HEARING',
          targetRecordId: savedHearingId,
          actionType: isEdit ? 'HEARING_RESCHEDULED' : 'HEARING_SCHEDULED',
          actionDetails: `${isEdit ? 'Rescheduled' : 'Scheduled'} hearing for Case ${
            linkedCase?.caseNumber || hearingPayload.caseNumber
          } on ${hearingPayload.hearingDate} ${hearingPayload.hearingTime}.`,
        }),
      };
    });
  };

  // 6. Assign Pangkat Member (Enforces Max 3 & No Duplicates)
  const assignPangkatMember = (caseId, userId, panelRole = 'Member') => {
    const existing = state.pangkatAssignments.filter((p) => p.caseId === caseId);
    if (existing.some((p) => p.userId === userId)) {
      return {
        ok: false,
        error: 'This Lupon member is already assigned to this case.',
      };
    }
    if (existing.length >= 3) {
      return {
        ok: false,
        error: 'Maximum of 3 Pangkat ng Tagapagkasundo members allowed per case.',
      };
    }

    const member = state.users.find((u) => u.userId === userId);
    const newAssignment = {
      assignmentId: Date.now(),
      caseId,
      userId,
      panelRole,
      assignedByChairmanId: state.currentUser?.userId || 2,
      assignedAt: DEMO_NOW_ISO,
    };

    setState((prev) => ({
      ...prev,
      pangkatAssignments: [...prev.pangkatAssignments, newAssignment],
      auditLogs: appendAudit(prev, {
        targetTable: 'PANGKAT_ASSIGNMENT',
        targetRecordId: caseId,
        actionType: 'PANGKAT_MEMBER_ASSIGNED',
        actionDetails: `Assigned ${member?.fullName || 'Lupon Member'} (${panelRole}) to Case #${caseId}.`,
      }),
    }));

    return { ok: true };
  };

  const removePangkatMember = (caseId, userId) => {
    setState((prev) => ({
      ...prev,
      pangkatAssignments: prev.pangkatAssignments.filter(
        (p) => !(p.caseId === caseId && p.userId === userId)
      ),
    }));
  };

  // 7. Add Conciliation Note
  const addConciliationNote = (caseId, hearingId, remarks) => {
    const note = {
      noteId: Date.now(),
      hearingId,
      caseId,
      authorUserId: state.currentUser?.userId || 3,
      remarks: remarks.trim(),
      createdAt: DEMO_NOW_ISO,
    };
    setState((prev) => ({
      ...prev,
      conciliationNotes: [note, ...prev.conciliationNotes],
      auditLogs: appendAudit(prev, {
        targetTable: 'CONCILIATION_NOTE',
        targetRecordId: note.noteId,
        actionType: 'CONCILIATION_NOTE_ADDED',
        actionDetails: `Added conciliation remarks to Case #${caseId}.`,
      }),
    }));
  };

  // 8. Approve / Reject / Update Lupon Member Status (Includes 30-day Turnover Rule)
  const updateMemberStatus = (userId, nextStatus) => {
    setState((prev) => {
      const targetUser = prev.users.find((u) => u.userId === userId);
      const isNewSecretaryApproval =
        targetUser?.role === 'Secretary' && nextStatus === 'Active';

      const updatedUsers = prev.users.map((u) => {
        if (u.userId === userId) {
          return { ...u, accountStatus: nextStatus };
        }
        // FR-13: 30-day automatic deactivation schedule for incumbent Secretary
        if (
          isNewSecretaryApproval &&
          u.role === 'Secretary' &&
          u.accountStatus === 'Active' &&
          u.barangayId === targetUser.barangayId
        ) {
          return { ...u, turnoverDeactivationAt: '2026-12-03T08:30:00' };
        }
        return u;
      });

      return {
        ...prev,
        users: updatedUsers,
        auditLogs: appendAudit(prev, {
          targetTable: 'USER',
          targetRecordId: userId,
          actionType: `MEMBER_${nextStatus.toUpperCase()}`,
          actionDetails: `Set ${targetUser?.fullName || 'Member'} status to ${nextStatus}.`,
        }),
      };
    });
  };

  // 9. Update Current Staff Profile / Password
  const updateCurrentProfile = (profileUpdates) => {
    if (!state.currentUser) return;
    setState((prev) => {
      const updatedUser = { ...prev.currentUser, ...profileUpdates };
      return {
        ...prev,
        currentUser: updatedUser,
        users: prev.users.map((u) =>
          u.userId === updatedUser.userId ? updatedUser : u
        ),
        auditLogs: appendAudit(prev, {
          targetTable: 'USER',
          targetRecordId: updatedUser.userId,
          actionType: 'PROFILE_UPDATED',
          actionDetails: `Updated profile settings for ${updatedUser.fullName}.`,
        }),
      };
    });
  };

  // 10. Reset Demo Data to Original Seed State
  const resetDemoData = () => {
    const seed = createInitialSeedState();
    const fresh = {
      ...seed,
      cases: normalizeCasesWithStatutoryTimeline(seed.cases),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setState(fresh);
  };

  return (
    <BlotTrackContext.Provider
      value={{
        ...state,
        loginStaff,
        logoutStaff,
        registerLuponStaff,
        submitComplaint,
        updateCaseRecord,
        saveHearing,
        assignPangkatMember,
        removePangkatMember,
        addConciliationNote,
        updateMemberStatus,
        updateCurrentProfile,
        resetDemoData,
        showToast,
        dismissToast,
      }}
    >
      {children}
      <ToastNotification toast={toast} onClose={dismissToast} />
    </BlotTrackContext.Provider>
  );
}

export function useBlotTrack() {
  const ctx = useContext(BlotTrackContext);
  if (!ctx) {
    throw new Error('useBlotTrack must be used inside BlotTrackProvider');
  }
  return ctx;
}