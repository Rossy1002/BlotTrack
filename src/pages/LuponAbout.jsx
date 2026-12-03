import { useState } from 'react';
import { ShieldCheck, RotateCcw, Check } from 'lucide-react';
import LuponLayout from '../components/LuponLayout';
import { useBlotTrack } from '../context/BlotTrackContext';
import './LuponAbout.css';

function LuponAbout({ language = 'bikol', onLanguageChange }) {
  const { currentUser, cases, hearings, auditLogs, resetDemoData } =
    useBlotTrack();
  const [resetDone, setResetDone] = useState(false);

  const isBikol = language !== 'en';
  const activeBarangay = currentUser?.barangayName || 'Abella';

  const handleResetDemo = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 3000);
  };

  return (
    <LuponLayout
      language={language}
      onLanguageChange={onLanguageChange}
      reportButtonLabel={
        isBikol
          ? 'Mag-report nin Problema sa System'
          : 'Report a System Problem'
      }
    >
      <div className="about-page-container">
        <header className="about-page-header">
          <p className="about-eyebrow">MARTES, NOBYEMBRE 3, 2026</p>
          <h1 className="about-title">About</h1>
          <p className="about-subtitle">
            {isBikol
              ? 'Impormasyon tungkol sa BlotTrack Katarungang Pambarangay system.'
              : 'System information and demo state controls for BlotTrack.'}
          </p>
        </header>

        <section
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '24px',
            display: 'grid',
            gap: '18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: '#eff6ff',
                color: '#1d4ed8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={20} strokeWidth={2} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
                BlotTrack — Katarungang Pambarangay Portal (RA 7160)
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: 0 }}>
                Barangay {activeBarangay}, Naga City • Demo Clock: November 3,
                2026
              </p>
            </div>
          </div>

          <p style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.6 }}>
            {isBikol
              ? 'Ang BlotTrack sarong digital blotter asin Katarungang Pambarangay case management system para sa mas marikas na pag-file nin reklamo, pag-iskedyul nin mediation/conciliation hearings, asin transparent na case tracking kan mga residente.'
              : 'BlotTrack is a digital barangay blotter and Katarungang Pambarangay case management system designed for streamlined complaint filing, mediation/conciliation scheduling, and transparent public case tracking.'}
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '12px',
              background: '#f8fafc',
              padding: '14px',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
            }}
          >
            <div>
              <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>
                Total Cases in Storage
              </p>
              <p style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                {cases.length}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>
                Scheduled Hearings
              </p>
              <p style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                {hearings.length}
              </p>
            </div>
            <div>
              <p style={{ fontSize: '0.75rem', color: '#64748b', margin: 0 }}>
                Audit Log Entries
              </p>
              <p style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0 }}>
                {auditLogs.length}
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              paddingTop: '8px',
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <div>
              <p
                style={{
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: '#0f172a',
                  margin: 0,
                }}
              >
                {isBikol ? 'I-reset an Demo Data' : 'Reset Demo Data'}
              </p>
              <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>
                {isBikol
                  ? 'Ibalik an gabos na kaso, hearing, asin accounts sa original seed state.'
                  : 'Restore all cases, hearings, and staff accounts to their initial seed state.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 16px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: resetDone ? '#ecfdf5' : '#ffffff',
                color: resetDone ? '#047857' : '#0f172a',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              {resetDone ? (
                <>
                  <Check size={15} strokeWidth={2.4} />
                  <span>
                    {isBikol ? 'Na-reset na an Demo Data!' : 'Demo Data Reset!'}
                  </span>
                </>
              ) : (
                <>
                  <RotateCcw size={15} strokeWidth={2.1} />
                  <span>
                    {isBikol ? 'Reset Demo State' : 'Reset Demo State'}
                  </span>
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </LuponLayout>
  );
}

export default LuponAbout;