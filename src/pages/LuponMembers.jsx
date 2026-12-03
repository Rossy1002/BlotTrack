import { useMemo, useState } from 'react';
import { Bell, Phone, Check, X, Search } from 'lucide-react';
import LuponLayout from '../components/LuponLayout';
import ConfirmModal from '../components/ConfirmModal';
import { useBlotTrack } from '../context/BlotTrackContext';
import './LuponMembers.css';

function formatDisplayDate(isoString) {
  if (!isoString) return 'November 3, 2026';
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

function LuponMembers({ language = 'bikol', onLanguageChange }) {
  const {
    currentUser,
    users,
    cases,
    pangkatAssignments,
    updateMemberStatus,
    showToast,
  } = useBlotTrack();
  const isBikol = language !== 'en';
  const activeBarangay = currentUser?.barangayName || 'Abella';
  const canManageMembers =
    !currentUser?.role ||
    currentUser.role === 'Secretary' ||
    currentUser.role === 'Chairman';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const activeCaseIds = useMemo(() => {
    return new Set(cases.filter((c) => !c.isArchived).map((c) => c.caseId));
  }, [cases]);

  const brgyUsers = useMemo(() => {
    return users.filter(
      (u) => u.barangayName.toLowerCase() === activeBarangay.toLowerCase()
    );
  }, [users, activeBarangay]);

  const pendingMembers = useMemo(() => {
    return brgyUsers
      .filter((u) => u.accountStatus === 'Pending')
      .map((u) => ({
        userId: u.userId,
        fullName: u.fullName,
        mobile: u.mobileNumber,
        zone: u.positionTitle || 'Zone 1',
        dateRegistered: formatDisplayDate(u.createdAt),
        role:
          u.role === 'Secretary'
            ? 'Barangay Secretary'
            : u.role === 'Chairman'
              ? 'Barangay Chairman'
              : 'Pangkat Tagapagkasundo',
      }));
  }, [brgyUsers]);

  const directoryMembers = useMemo(() => {
    return brgyUsers
      .filter((u) => u.accountStatus !== 'Pending')
      .map((u) => {
        const assignedCases = pangkatAssignments.filter(
          (p) => p.userId === u.userId && activeCaseIds.has(p.caseId)
        ).length;

        return {
          userId: u.userId,
          name: u.fullName,
          role:
            u.role === 'Secretary'
              ? 'Barangay Secretary'
              : u.role === 'Chairman'
                ? 'Barangay Chairman'
                : 'Pangkat Tagapagkasundo',
          address: u.positionTitle || `Brgy. ${activeBarangay}`,
          mobile: u.mobileNumber,
          assignedCases,
          isActive: u.accountStatus === 'Active',
        };
      });
  }, [brgyUsers, pangkatAssignments, activeCaseIds, activeBarangay]);

  const content = {
    bikol: {
      reportBtn: 'Mag-report nin Problema sa System',
      eyebrow: 'MARTES, NOBYEMBRE 3, 2026',
      pageTitle: 'Lupon Tagapamayapa',
      pageSubtitle:
        'I-manage an access, availability, asin mediation assignments kan mga miyembro.',
      pendingHeading: 'Mga Naghahalat nin Pag-apruba',
      pendingSub:
        'I-verify muna bago tawan nin access sa confidential KP cases.',
      colFullName: 'FULL NAME',
      colMobile: 'MOBILE NUMBER',
      colZone: 'ADDRESS',
      colDateReg: 'DATE REGISTERED',
      colRole: 'ASSIGNED ROLE',
      colActions: 'ACTIONS',
      approveBtn: 'Aprubahan',
      rejectBtn: 'Tanggihan',
      directoryHeading: 'Listahan kan mga Miyembro',
      registeredCount: (count) => `${count} nakarehistrong Lupon members`,
      searchPlaceholder: 'Hanapon an pangaran, purok, o mobile...',
      filterAll: 'Lahat / All',
      filterActive: 'Aktibo / Active',
      filterInactive: 'Naka-leave / Inactive',
      colMember: 'MEMBER',
      colAddress: 'POSITION / ZONE',
      colActiveCases: 'ACTIVE KP CASES',
      colStatus: 'STATUS',
      assignedCaseSingle: 'assigned case',
      assignedCasePlural: 'assigned cases',
      statusActive: 'Aktibo',
      statusInactive: 'Hindi Aktibo',
      emptySearch: 'Mayo nin nahanap na miyembro para sa piniling filter.',
      resetFilters: 'I-reset an filter',
      approvedTitle: 'Naaprubahan an Miyembro',
      approvedNotice: (name) =>
        `Naaprubahan na si ${name} asin naidagdag sa aktibong lista.`,
      rejectedTitle: 'Tinanggihan an Rehistro',
      rejectedNotice: (name) => `Tinanggihan an aplikasyon ni ${name}.`,
      activeCasesTitle: 'May Aktibong Kaso',
      activeCasesWarning: (name, count) =>
        `Dai pwedeng i-deactivate si ${name} mantang igwa pa nin ${count} aktibong KP kaso. I-reassign muna an kaso.`,
      statusUpdatedTitle: 'Na-update an Status',
      statusUpdatedNotice: (name, isNowActive) =>
        `Na-update an status ni ${name} sa ${isNowActive ? 'Aktibo' : 'Hindi Aktibo'}.`,
    },
    en: {
      reportBtn: 'Report a System Problem',
      eyebrow: 'TUESDAY, NOVEMBER 3, 2026',
      pageTitle: 'Lupon Tagapamayapa',
      pageSubtitle:
        'Manage member access, availability, and mediation assignments.',
      pendingHeading: 'Pending Approvals',
      pendingSub:
        'Verify identity before granting access to confidential KP cases.',
      colFullName: 'FULL NAME',
      colMobile: 'MOBILE NUMBER',
      colZone: 'POSITION / ZONE',
      colDateReg: 'DATE REGISTERED',
      colRole: 'ASSIGNED ROLE',
      colActions: 'ACTIONS',
      approveBtn: 'Approve',
      rejectBtn: 'Reject',
      directoryHeading: 'Members Directory',
      registeredCount: (count) => `${count} registered Lupon members`,
      searchPlaceholder: 'Search name, purok, or mobile...',
      filterAll: 'All',
      filterActive: 'Active',
      filterInactive: 'On Leave / Inactive',
      colMember: 'MEMBER',
      colAddress: 'POSITION / ZONE',
      colActiveCases: 'ACTIVE KP CASES',
      colStatus: 'STATUS',
      assignedCaseSingle: 'assigned case',
      assignedCasePlural: 'assigned cases',
      statusActive: 'Active',
      statusInactive: 'Inactive',
      emptySearch: 'No Lupon members match the current search or filter.',
      resetFilters: 'Reset filters',
      approvedTitle: 'Member Approved',
      approvedNotice: (name) =>
        `${name} has been approved and added to the active directory.`,
      rejectedTitle: 'Registration Declined',
      rejectedNotice: (name) =>
        `Registration request for ${name} has been declined.`,
      activeCasesTitle: 'Active Cases Assigned',
      activeCasesWarning: (name, count) =>
        `Cannot set ${name} to Inactive while assigned to ${count} active KP ${count === 1 ? 'case' : 'cases'}. Reassign cases first.`,
      statusUpdatedTitle: 'Status Updated',
      statusUpdatedNotice: (name, isNowActive) =>
        `Updated ${name}'s status to ${isNowActive ? 'Active' : 'Inactive'}.`,
    },
  };

  const t = content[language === 'en' ? 'en' : 'bikol'];

  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: '',
    variant: 'primary',
    onConfirm: () => {},
  });

  const openMemberConfirm = (member, nextStatus) => {
    const isApprove = nextStatus === 'Active';
    setConfirmDialog({
      isOpen: true,
      title: isBikol
        ? isApprove
          ? 'Aprubahan an Miyembro?'
          : 'Tanggihan an Rehistro?'
        : isApprove
          ? 'Approve Lupon Member?'
          : 'Reject Registration?',
      message: isBikol
        ? isApprove
          ? `Tawan nin access si ${member.fullName} bilang ${member.role}?`
          : `Tanggihan an aplikasyon ni ${member.fullName}?`
        : isApprove
          ? `Grant ${member.fullName} access as ${member.role}?`
          : `Decline ${member.fullName}'s registration request?`,
      confirmLabel: isApprove ? t.approveBtn : t.rejectBtn,
      variant: isApprove ? 'primary' : 'danger',
      onConfirm: () => {
        updateMemberStatus(member.userId, nextStatus);
        showToast({
          variant: isApprove ? 'success' : 'error',
          title: isApprove ? t.approvedTitle : t.rejectedTitle,
          message: isApprove
            ? t.approvedNotice(member.fullName)
            : t.rejectedNotice(member.fullName),
          onUndo: () => updateMemberStatus(member.userId, 'Pending'),
        });
      },
    });
  };

  const handleToggleStatus = (member) => {
    if (!canManageMembers) return;
    if (member.isActive && member.assignedCases > 0) {
      showToast({
        variant: 'caution',
        title: t.activeCasesTitle,
        message: t.activeCasesWarning(member.name, member.assignedCases),
      });
      return;
    }

    const previousStatus = member.isActive ? 'Active' : 'Inactive';
    const nextActive = !member.isActive;
    const nextStatus = nextActive ? 'Active' : 'Inactive';

    setConfirmDialog({
      isOpen: true,
      title: isBikol
        ? nextActive
          ? 'I-activate an Miyembro?'
          : 'I-deactivate an Miyembro?'
        : nextActive
          ? 'Activate Lupon Member?'
          : 'Deactivate Lupon Member?',
      message: isBikol
        ? `Baguhon an status ni ${member.name} sa ${nextActive ? 'Aktibo' : 'Hindi Aktibo'}?`
        : `Change ${member.name}'s status to ${nextActive ? 'Active' : 'Inactive'}?`,
      confirmLabel: nextActive ? t.statusActive : t.statusInactive,
      variant: nextActive ? 'primary' : 'danger',
      onConfirm: () => {
        updateMemberStatus(member.userId, nextStatus);
        showToast({
          variant: nextActive ? 'success' : 'caution',
          title: t.statusUpdatedTitle,
          message: t.statusUpdatedNotice(member.name, nextActive),
          onUndo: () => updateMemberStatus(member.userId, previousStatus),
        });
      },
    });
  };

  const filteredMembers = useMemo(() => {
    return directoryMembers.filter((member) => {
      if (statusFilter === 'active' && !member.isActive) return false;
      if (statusFilter === 'inactive' && member.isActive) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchName = member.name.toLowerCase().includes(q);
        const matchZone = member.address.toLowerCase().includes(q);
        const matchMobile = member.mobile.toLowerCase().includes(q);
        if (!matchName && !matchZone && !matchMobile) return false;
      }

      return true;
    });
  }, [directoryMembers, statusFilter, searchQuery]);

  return (
    <>
      <LuponLayout
        language={language}
        onLanguageChange={onLanguageChange}
        reportButtonLabel={t.reportBtn}
      >
        <div className="lupon-members-container">
          {/* Top Date & Page Heading */}
          <header className="lupon-members-header">
            <p className="lupon-members-eyebrow">{t.eyebrow}</p>
            <h1 className="lupon-members-title">{t.pageTitle}</h1>
            <p className="lupon-members-subtitle">{t.pageSubtitle}</p>
          </header>

          {/* Top Pending Approvals Card */}
          {canManageMembers && pendingMembers.length > 0 && (
            <section
              className="pending-approvals-card"
              aria-labelledby="pendingApprovalsHeading"
            >
              <div className="pending-approvals-banner">
                <div className="pending-banner-icon" aria-hidden="true">
                  <Bell size={18} strokeWidth={2} />
                </div>
                <div>
                  <div className="pending-banner-title-row">
                    <h2
                      id="pendingApprovalsHeading"
                      className="pending-banner-title"
                    >
                      {t.pendingHeading}
                    </h2>
                    <span className="pending-banner-count">
                      {pendingMembers.length}
                    </span>
                  </div>
                  <p className="pending-banner-sub">{t.pendingSub}</p>
                </div>
              </div>

              {/* Table Column Header */}
              <div className="pending-table-head">
                <span>{t.colFullName}</span>
                <span>{t.colMobile}</span>
                <span>{t.colZone}</span>
                <span>{t.colDateReg}</span>
                <span>{t.colRole}</span>
                <span>{t.colActions}</span>
              </div>

              {/* Pending Rows */}
              <div className="pending-table-body">
                {pendingMembers.map((item) => (
                  <div key={item.userId} className="pending-table-row">
                    <span className="pending-name-text">{item.fullName}</span>

                    <span className="member-mobile-cell">
                      <Phone size={13} strokeWidth={2} />
                      <span>{item.mobile}</span>
                    </span>

                    <span className="member-zone-text">{item.zone}</span>

                    <span className="pending-date-text">
                      {item.dateRegistered}
                    </span>

                    <div>
                      <span className="member-role-pill">{item.role}</span>
                    </div>

                    <div className="pending-actions-cell">
                      <button
                        type="button"
                        className="btn-approve-member"
                        onClick={() => openMemberConfirm(item, 'Active')}
                      >
                        <Check size={13} strokeWidth={2.5} />
                        <span>{t.approveBtn}</span>
                      </button>
                      <button
                        type="button"
                        className="btn-reject-member"
                        onClick={() => openMemberConfirm(item, 'Inactive')}
                      >
                        <X size={13} strokeWidth={2.3} />
                        <span>{t.rejectBtn}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Bottom Active Members Directory Card */}
          <section
            className="active-members-card"
            aria-labelledby="activeMembersHeading"
          >
            <div className="active-members-top">
              <h2 id="activeMembersHeading" className="active-members-title">
                {t.directoryHeading}
              </h2>
              <p className="active-members-sub">
                {t.registeredCount(directoryMembers.length)}
              </p>
            </div>

            {/* Search & Pill Filters */}
            <div className="active-members-toolbar">
              <div className="members-search-box">
                <Search
                  size={14}
                  strokeWidth={2}
                  className="members-search-icon"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  maxLength={80}
                  className="members-search-input"
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="members-filter-pills" role="group">
                <button
                  type="button"
                  className={`members-pill-btn ${
                    statusFilter === 'all' ? 'is-active' : ''
                  }`}
                  onClick={() => setStatusFilter('all')}
                >
                  {t.filterAll}
                </button>
                <button
                  type="button"
                  className={`members-pill-btn ${
                    statusFilter === 'active' ? 'is-active' : ''
                  }`}
                  onClick={() => setStatusFilter('active')}
                >
                  {t.filterActive}
                </button>
                <button
                  type="button"
                  className={`members-pill-btn ${
                    statusFilter === 'inactive' ? 'is-active' : ''
                  }`}
                  onClick={() => setStatusFilter('inactive')}
                >
                  {t.filterInactive}
                </button>
              </div>
            </div>

            {/* Members Table Header */}
            <div className="members-table-head">
              <span>{t.colMember}</span>
              <span>{t.colAddress}</span>
              <span>{t.colMobile}</span>
              <span>{t.colActiveCases}</span>
              <span>{t.colStatus}</span>
            </div>

            {/* Members Rows */}
            <div className="members-table-body">
              {filteredMembers.length === 0 ? (
                <div className="members-empty-state">
                  <p>{t.emptySearch}</p>
                  <button
                    type="button"
                    className="members-reset-btn"
                    onClick={() => {
                      setSearchQuery('');
                      setStatusFilter('all');
                    }}
                  >
                    {t.resetFilters}
                  </button>
                </div>
              ) : (
                filteredMembers.map((member) => (
                  <div key={member.userId} className="members-table-row">
                    <div>
                      <p className="member-name-text">{member.name}</p>
                      <p className="member-role-sub">{member.role}</p>
                    </div>

                    <span className="member-zone-text">{member.address}</span>

                    <span className="member-mobile-cell">
                      <Phone size={13} strokeWidth={2} />
                      <span>{member.mobile}</span>
                    </span>

                    <div className="member-cases-cell">
                      <span className="member-cases-badge">
                        {member.assignedCases}
                      </span>
                      <span className="member-cases-label">
                        {member.assignedCases === 1
                          ? t.assignedCaseSingle
                          : t.assignedCasePlural}
                      </span>
                    </div>

                    <div>
                      <button
                        type="button"
                        className={`member-status-pill ${
                          member.isActive ? 'is-active' : 'is-inactive'
                        }`}
                        onClick={() => handleToggleStatus(member)}
                      >
                        <span className="member-status-dot" aria-hidden="true" />
                        <span>
                          {member.isActive ? t.statusActive : t.statusInactive}
                        </span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </LuponLayout>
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
    </>
  );
}

export default LuponMembers;