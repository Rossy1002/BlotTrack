import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  FileText,
  Calendar,
  Users,
  Settings,
  LogOut,
  Eye,
  ChevronUp,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import blotTrackLogoImg from '../assets/BlotTrack 1.png';
import { useBlotTrack } from '../context/BlotTrackContext';
import './LuponLayout.css';

function getInitials(fullName) {
  if (!fullName) return 'BT';
  const cleaned = fullName.replace(/^(Hon\.|Atty\.|Dra\.|Kagawad)\s+/i, '');
  const parts = cleaned.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatStaffRole(role) {
  const map = {
    Secretary: 'Barangay Secretary',
    Chairman: 'Barangay Chairman',
    Pangkat_Member: 'Pangkat Member',
  };
  return map[role] || role || 'Lupon Staff';
}

function LuponLayout({
  children,
  language = 'bikol',
  onLanguageChange,
  barangay = 'Abella',
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, cases, hearings, users, logoutStaff } = useBlotTrack();

  const activeBarangay = currentUser?.barangayName || barangay || 'Abella';
  const displayName = currentUser?.fullName || 'Maria Reyes';
  const displayRole = formatStaffRole(currentUser?.role || 'Secretary');
  const displayInitials = getInitials(displayName);

  const brgyCases = cases.filter(
    (c) => c.barangayName.toLowerCase() === activeBarangay.toLowerCase()
  );
  const brgyCaseIds = new Set(brgyCases.map((c) => c.caseId));
  const brgyCaseNumbers = new Set(brgyCases.map((c) => c.caseNumber));

  const activeCaseCount = brgyCases.filter((c) => !c.isArchived).length;
  const scheduledHearingCount = hearings.filter(
    (h) =>
      h.hearingStatus === 'Scheduled' &&
      (brgyCaseIds.has(h.caseId) || brgyCaseNumbers.has(h.caseNumber))
  ).length;
  const pendingMemberCount = users.filter(
    (u) =>
      u.barangayName.toLowerCase() === activeBarangay.toLowerCase() &&
      u.accountStatus === 'Pending'
  ).length;

  const isSettingsRoute = location.pathname.startsWith('/lupon-settings');
  const [settingsExpanded, setSettingsExpanded] = useState(isSettingsRoute);
  const [largeText, setLargeText] = useState(
    () => localStorage.getItem('blottrack_large_text') === 'true'
  );
  const [highContrast, setHighContrast] = useState(
    () => localStorage.getItem('blottrack_high_contrast') === 'true'
  );

  useEffect(() => {
    setSettingsExpanded(isSettingsRoute);
  }, [isSettingsRoute]);

  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.style.fontSize = '118.75%'; // Scales 16px base -> 19px across all rem units
      root.classList.add('is-large-text');
    } else {
      root.style.fontSize = '';
      root.classList.remove('is-large-text');
    }
    localStorage.setItem('blottrack_large_text', String(largeText));
  }, [largeText]);

  useEffect(() => {
    document.documentElement.classList.toggle('is-high-contrast', highContrast);
    localStorage.setItem('blottrack_high_contrast', String(highContrast));
  }, [highContrast]);

  const navItems = [
    {
      path: '/lupon-dashboard',
      label: 'Dashboard',
      icon: Home,
    },
    {
      path: '/lupon-cases',
      label: 'All Cases',
      icon: FileText,
      badge: activeCaseCount,
    },
    {
      path: '/lupon-hearings',
      label: 'Hearings',
      icon: Calendar,
      badge: scheduledHearingCount,
    },
    {
      path: '/lupon-members',
      label: 'Lupon Members',
      icon: Users,
      badge: pendingMemberCount > 0 ? pendingMemberCount : undefined,
    },
  ];

  const settingsSubItems = [
    {
      path: '/lupon-settings/profile',
      label: 'Profile',
      icon: Users,
    },
    {
      path: '/lupon-settings/archive',
      label: 'Archive',
      icon: FileText,
    },
    {
      path: '/lupon-settings/about',
      label: 'About',
      icon: ShieldCheck,
    },
  ];

  const handleSignOut = () => {
    logoutStaff();
    navigate('/lupon-login', { replace: true });
  };

  const handleSettingsClick = () => {
    if (!isSettingsRoute && !settingsExpanded) {
      setSettingsExpanded(true);
      navigate('/lupon-settings/profile');
    } else {
      setSettingsExpanded((prev) => !prev);
    }
  };

  return (
    <div
      className={`lupon-workspace ${largeText ? 'is-large-text' : ''} ${
        highContrast ? 'is-high-contrast' : ''
      }`}
    >
      {/* Top Workspace Header */}
      <header className="lupon-topbar">
        <div className="lupon-topbar-left">
          <Link to="/lupon-dashboard" className="lupon-brand">
            <img
              src={blotTrackLogoImg}
              alt="BlotTrack Seal"
              className="lupon-brand-seal"
            />
            <div className="lupon-brand-text">
              <span className="lupon-brand-name">BlotTrack</span>
              <span className="lupon-brand-sub">
                BRGY. {activeBarangay.toUpperCase()}, NAGA CITY
              </span>
            </div>
          </Link>
        </div>

        <div className="lupon-topbar-right">
          {/* English / Tagalog-Bikol Segmented Toggle */}
          <div
            className="lupon-lang-toggle"
            role="group"
            aria-label="Language selector"
          >
            <button
              type="button"
              className={`lupon-lang-btn ${
                language === 'en' ? 'is-active' : ''
              }`}
              onClick={() => onLanguageChange && onLanguageChange('en')}
            >
              English
            </button>
            <button
              type="button"
              className={`lupon-lang-btn ${
                language === 'bikol' ? 'is-active' : ''
              }`}
              onClick={() => onLanguageChange && onLanguageChange('bikol')}
            >
              Tagalog-Bikol
            </button>
          </div>

          {/* Aa Malaking Letra */}
          <button
            type="button"
            className={`lupon-a11y-btn ${largeText ? 'is-active' : ''}`}
            onClick={() => setLargeText((prev) => !prev)}
            aria-pressed={largeText}
          >
            <span className="lupon-a11y-aa">Aa</span>
            <span>Malaking Letra</span>
          </button>

          {/* High Contrast */}
          <button
            type="button"
            className={`lupon-a11y-btn ${highContrast ? 'is-active' : ''}`}
            onClick={() => setHighContrast((prev) => !prev)}
            aria-pressed={highContrast}
          >
            <Eye size={14} strokeWidth={2} />
            <span>High Contrast</span>
          </button>

          <div className="lupon-topbar-divider" aria-hidden="true" />

          {/* User Profile Pill */}
          <div className="lupon-user-chip">
            {!isSettingsRoute && (
              <div className="lupon-user-avatar" aria-hidden="true">
                {displayInitials}
              </div>
            )}
            <div className="lupon-user-meta">
              <span className="lupon-user-name">{displayName}</span>
              <span className="lupon-user-role">{displayRole}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Body Wrapper: Left Navy Sidebar + Main Canvas */}
      <div className="lupon-body">
        <aside className="lupon-sidebar" aria-label="Workspace navigation">
          <nav className="lupon-sidebar-nav">
            {navItems.map((item) => {
              const IconComponent = item.icon;
              const isActive =
                location.pathname === item.path ||
                (item.path === '/lupon-cases' &&
                  location.pathname.startsWith('/lupon-cases'));

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`lupon-nav-item ${isActive ? 'is-active' : ''}`}
                >
                  <span className="lupon-nav-item-left">
                    <IconComponent size={17} strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="lupon-nav-badge">{item.badge}</span>
                  )}
                </Link>
              );
            })}

            {/* Expandable Settings Item + Sub-navigation */}
            <div className="lupon-nav-group">
              <button
                type="button"
                className={`lupon-nav-item lupon-nav-item--parent ${
                  isSettingsRoute ? 'is-active' : ''
                }`}
                onClick={handleSettingsClick}
                aria-expanded={settingsExpanded}
              >
                <span className="lupon-nav-item-left">
                  <Settings size={17} strokeWidth={1.9} />
                  <span>Settings</span>
                </span>
                {settingsExpanded ? (
                  <ChevronUp size={15} strokeWidth={2} />
                ) : (
                  <ChevronDown size={15} strokeWidth={2} />
                )}
              </button>

              {settingsExpanded && (
                <div className="lupon-subnav">
                  {settingsSubItems.map((sub) => {
                    const SubIcon = sub.icon;
                    const isSubActive =
                      location.pathname === sub.path ||
                      (sub.path === '/lupon-settings/profile' &&
                        location.pathname === '/lupon-settings');

                    return (
                      <Link
                        key={sub.path}
                        to={sub.path}
                        className={`lupon-subnav-item ${
                          isSubActive ? 'is-active' : ''
                        }`}
                      >
                        <SubIcon size={15} strokeWidth={1.9} />
                        <span>{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <div className="lupon-sidebar-footer">
            <button
              type="button"
              className="lupon-signout-btn"
              onClick={handleSignOut}
            >
              <LogOut size={17} strokeWidth={1.9} />
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        <main className="lupon-workspace-main">{children}</main>
      </div>
    </div>
  );
}

export default LuponLayout;