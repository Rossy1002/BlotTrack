import { ShieldCheck } from 'lucide-react';
import './PageLoader.css';

function PageLoader({ language = 'bikol' }) {
  const isBikol = language !== 'en';

  return (
    <div
      className="page-loader-overlay"
      role="status"
      aria-live="polite"
      aria-label={isBikol ? 'Nagkakarga...' : 'Loading...'}
    >
      <div className="page-loader-card">
        <div className="page-loader-logo-ring">
          <div className="page-loader-spinner" aria-hidden="true" />
          <ShieldCheck
            size={28}
            strokeWidth={2.2}
            className="page-loader-icon"
            aria-hidden="true"
          />
        </div>

        <h1 className="page-loader-brand">BlotTrack</h1>
        <p className="page-loader-subtitle">
          {isBikol
            ? 'Katarungang Pambarangay Management System'
            : 'Barangay Dispute & Blotter Management System'}
        </p>

        <div className="page-loader-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}

export default PageLoader;