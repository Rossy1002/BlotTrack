import { useEffect, useState } from 'react';
import {
  FileText,
  X,
  ShieldCheck,
  Calendar,
  ChevronDown,
  Plus,
} from 'lucide-react';
import { useBlotTrack } from '../context/BlotTrackContext';
import './NewCaseModal.css';

const COMPLAINT_NATURE_MAP = {
  'Collection Sum of Money': 'Civil',
  'Property Boundary Dispute': 'Civil',
  'Breach of Contract': 'Civil',
  'Unjust Vexation': 'Criminal',
  'Noise / Nuisance': 'Criminal',
  'Slight Physical Injuries': 'Criminal',
  'Malicious Mischief': 'Criminal',
};

const COMPLAINT_TITLES = Object.keys(COMPLAINT_NATURE_MAP);
const CUSTOM_COMPLAINT_OPTION = '__CUSTOM__';
const ALLOWED_NATURES = ['Civil', 'Criminal'];
const RECORD_TYPES = ['Blotter', 'KP Case'];

const VALIDATION_TEXT = {
  bikol: {
    recordTypeLabel: 'Klase kan Rekord',
    caseTitleRequired:
      'Kinakaipuhan an Case Title (e.g. Juan Dela Cruz vs. Pedro Santos).',
    caseTitleMin: 'Dai mababa sa 5 karakter an Case Title.',
    caseTitleMax: 'Dai malampas sa 150 karakter an Case Title.',
    caseTitleFormat: 'Gamiton an format na "Complainant vs. Respondent".',
    complaintTitleInvalid: 'Pumili o maglagay nin tamang Complaint Title.',
    natureInvalid: 'Pumili kun Civil o Criminal an kaso.',
    customOption: '+ Bagong Complaint Title (I-type)...',
    customPlaceholder: 'Isurat an bagong reklamo...',
    backToList: 'Bumalik sa listahan',
    autoDetected: 'Auto-detected',
    submitting: 'Isinusumite...',
    submit: 'Isumite',
    cancel: 'Kanselahon',
    toastCautionTitle: 'Suri-on an Detalye',
    toastSuccessTitle: 'Naidagdag na an Rekord',
    toastSuccessMessage: (type, id, parties) =>
      `Naitala na an bagong ${type} (${id}: ${parties}).`,
  },
  en: {
    recordTypeLabel: 'Record Type',
    caseTitleRequired:
      'Case Title is required (e.g. Juan Dela Cruz vs. Pedro Santos).',
    caseTitleMin: 'Case Title must be at least 5 characters.',
    caseTitleMax: 'Case Title must not exceed 150 characters.',
    caseTitleFormat: 'Please use the format "Complainant vs. Respondent".',
    complaintTitleInvalid: 'Please select or enter a valid Complaint Title.',
    natureInvalid: 'Please select either Civil or Criminal.',
    customOption: '+ New Complaint Title (Type custom)...',
    customPlaceholder: 'Enter new complaint title...',
    backToList: 'Back to preset list',
    autoDetected: 'Auto-detected',
    submitting: 'Submitting...',
    submit: 'Submit',
    cancel: 'Cancel',
    toastCautionTitle: 'Check Case Details',
    toastSuccessTitle: 'Case Record Created',
    toastSuccessMessage: (type, id, parties) =>
      `New ${type} record (${id}: ${parties}) has been added.`,
  },
};

function NewCaseModal({
  isOpen,
  onClose,
  onSubmitCase,
  caseNumber = '2026-011-002',
  dateFiled = 'November 10, 2026',
  language = 'bikol',
}) {
  const { showToast } = useBlotTrack();
  const [recordType, setRecordType] = useState('Blotter');
  const [caseTitle, setCaseTitle] = useState('');
  const [complaintTitle, setComplaintTitle] = useState(
    'Collection Sum of Money'
  );
  const [isCustomComplaint, setIsCustomComplaint] = useState(false);
  const [customComplaintInput, setCustomComplaintInput] = useState('');
  const [nature, setNature] = useState('Civil');
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const msg = VALIDATION_TEXT[language === 'en' ? 'en' : 'bikol'];

  // Automatically classify if the complaint matches a known preset (case-insensitive)
  const matchedPresetKey = COMPLAINT_TITLES.find(
    (key) =>
      key.toLowerCase() ===
      (isCustomComplaint ? customComplaintInput.trim() : complaintTitle).toLowerCase()
  );
  const detectedNature = matchedPresetKey
    ? COMPLAINT_NATURE_MAP[matchedPresetKey]
    : null;
  const isNatureAutoDetected = Boolean(detectedNature);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setIsSubmitting(false);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, isSubmitting]);

  if (!isOpen) return null;

  const handleSelectComplaint = (value) => {
    if (value === CUSTOM_COMPLAINT_OPTION) {
      setIsCustomComplaint(true);
      setCustomComplaintInput('');
      setNature(''); // Force user to choose Civil or Criminal for a new complaint
    } else {
      setIsCustomComplaint(false);
      setComplaintTitle(value);
      setNature(COMPLAINT_NATURE_MAP[value] || '');
    }

    if (errors.complaintTitle || errors.nature) {
      setErrors((prev) => ({
        ...prev,
        complaintTitle: undefined,
        nature: undefined,
      }));
    }
  };

  const handleCustomComplaintChange = (value) => {
    setCustomComplaintInput(value);
    const matched = COMPLAINT_TITLES.find(
      (key) => key.toLowerCase() === value.trim().toLowerCase()
    );
    if (matched) {
      setNature(COMPLAINT_NATURE_MAP[matched]);
    }
    if (errors.complaintTitle || (matched && errors.nature)) {
      setErrors((prev) => ({
        ...prev,
        complaintTitle: undefined,
        nature: matched ? undefined : prev.nature,
      }));
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    const trimmedTitle = caseTitle.trim();

    if (!trimmedTitle) {
      nextErrors.caseTitle = msg.caseTitleRequired;
    } else if (trimmedTitle.length < 5) {
      nextErrors.caseTitle = msg.caseTitleMin;
    } else if (trimmedTitle.length > 150) {
      nextErrors.caseTitle = msg.caseTitleMax;
    } else if (!/^.+\s+vs\.?\s+.+$/i.test(trimmedTitle)) {
      nextErrors.caseTitle = msg.caseTitleFormat;
    }

    const finalComplaint = isCustomComplaint
      ? customComplaintInput.trim()
      : complaintTitle;

    if (!finalComplaint || finalComplaint.length < 2) {
      nextErrors.complaintTitle = msg.complaintTitleInvalid;
    }

    if (!ALLOWED_NATURES.includes(nature)) {
      nextErrors.nature = msg.natureInvalid;
    }

    return nextErrors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstError =
        validationErrors.caseTitle ||
        validationErrors.complaintTitle ||
        validationErrors.nature;
      showToast({
        variant: 'caution',
        title: msg.toastCautionTitle,
        message: firstError,
      });
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const finalComplaint = isCustomComplaint
      ? matchedPresetKey || customComplaintInput.trim()
      : complaintTitle;

    const newRecord = {
      id: caseNumber,
      recordType,
      parties: caseTitle.trim(),
      nature: finalComplaint,
      caseNatureCategory: nature,
      dateFiled,
    };

    if (onSubmitCase) {
      onSubmitCase(newRecord);
    }

    showToast({
      variant: 'success',
      title: msg.toastSuccessTitle,
      message: msg.toastSuccessMessage(recordType, caseNumber, caseTitle.trim()),
    });

    setRecordType('Blotter');
    setCaseTitle('');
    setIsCustomComplaint(false);
    setCustomComplaintInput('');
    setComplaintTitle('Collection Sum of Money');
    setNature('Civil');
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div
      className="new-case-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="newCaseModalTitle"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="new-case-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="new-case-header">
          <div className="new-case-header-left">
            <div className="new-case-icon-box" aria-hidden="true">
              <FileText size={19} strokeWidth={2} />
            </div>
            <div>
              <h2 id="newCaseModalTitle" className="new-case-title">
                Magdagdag nin Bagong Case Record
              </h2>
              <p className="new-case-subtitle">
                Ilagaag an initial case details para magibo an record.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="new-case-close-btn"
            aria-label="Close modal"
            disabled={isSubmitting}
            onClick={onClose}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="new-case-body">
            {/* Row 1: Blotter / KP Case Toggle (Top of First Column) + Case Number & Date Filed */}
            <div className="new-case-two-col">
              <div className="new-case-field">
                <div
                  className="new-case-record-toggle"
                  role="radiogroup"
                  aria-label={msg.recordTypeLabel}
                >
                  {RECORD_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      role="radio"
                      aria-checked={recordType === type}
                      className={`new-case-nature-btn new-case-record-btn ${
                        recordType === type ? 'is-selected' : ''
                      }`}
                      onClick={() => setRecordType(type)}
                    >
                      {type}
                    </button>
                  ))}
                </div>

                <label className="new-case-label">
                  {recordType === 'Blotter' ? 'Blotter Number' : 'Case Number'}
                </label>
                <div className="new-case-readonly-box">
                  <ShieldCheck
                    size={15}
                    strokeWidth={2}
                    className="new-case-readonly-icon"
                    aria-hidden="true"
                  />
                  <span>{caseNumber}</span>
                </div>
              </div>

              <div className="new-case-field new-case-date-col">
                <label className="new-case-label">Date Filed</label>
                <div className="new-case-readonly-box">
                  <Calendar
                    size={15}
                    strokeWidth={2}
                    className="new-case-readonly-icon"
                    aria-hidden="true"
                  />
                  <span>{dateFiled}</span>
                </div>
              </div>
            </div>

            {/* Row 2: Case Title * */}
            <div className="new-case-field">
              <label htmlFor="modalCaseTitle" className="new-case-label">
                Case Title <span className="new-case-required">*</span>
              </label>
              <input
                id="modalCaseTitle"
                type="text"
                maxLength={150}
                className={`new-case-input ${
                  errors.caseTitle ? 'is-invalid' : ''
                }`}
                placeholder="e.g. Juan Dela Cruz vs. Pedro Santos"
                aria-invalid={Boolean(errors.caseTitle)}
                aria-describedby={
                  errors.caseTitle ? 'modalCaseTitleError' : undefined
                }
                value={caseTitle}
                onChange={(e) => {
                  setCaseTitle(e.target.value);
                  if (errors.caseTitle) {
                    setErrors((prev) => ({ ...prev, caseTitle: undefined }));
                  }
                }}
              />
              {errors.caseTitle && (
                <p
                  id="modalCaseTitleError"
                  className="new-case-error-text"
                  role="alert"
                >
                  {errors.caseTitle}
                </p>
              )}
            </div>

            {/* Row 3: Complaint Title * & Nature * in One Row */}
            <div className="new-case-two-col">
              {/* Column 1: Complaint Title */}
              <div className="new-case-field">
                <div className="new-case-label-row">
                  <label htmlFor="modalComplaintTitle" className="new-case-label">
                    Complaint Title <span className="new-case-required">*</span>
                  </label>
                  {isCustomComplaint && (
                    <button
                      type="button"
                      className="new-case-link-btn"
                      onClick={() => handleSelectComplaint(COMPLAINT_TITLES[0])}
                    >
                      {msg.backToList}
                    </button>
                  )}
                </div>

                {isCustomComplaint ? (
                  <input
                    id="modalComplaintTitle"
                    type="text"
                    maxLength={100}
                    className={`new-case-input ${
                      errors.complaintTitle ? 'is-invalid' : ''
                    }`}
                    placeholder={msg.customPlaceholder}
                    aria-invalid={Boolean(errors.complaintTitle)}
                    value={customComplaintInput}
                    onChange={(e) =>
                      handleCustomComplaintChange(e.target.value)
                    }
                    autoFocus
                  />
                ) : (
                  <div className="new-case-select-wrapper">
                    <select
                      id="modalComplaintTitle"
                      className={`new-case-select ${
                        errors.complaintTitle ? 'is-invalid' : ''
                      }`}
                      aria-invalid={Boolean(errors.complaintTitle)}
                      value={complaintTitle}
                      onChange={(e) => handleSelectComplaint(e.target.value)}
                    >
                      {COMPLAINT_TITLES.map((title) => (
                        <option key={title} value={title}>
                          {title}
                        </option>
                      ))}
                      <option value={CUSTOM_COMPLAINT_OPTION}>
                        {msg.customOption}
                      </option>
                    </select>
                    <ChevronDown
                      size={16}
                      strokeWidth={2}
                      className="new-case-select-chevron"
                      aria-hidden="true"
                    />
                  </div>
                )}

                {errors.complaintTitle && (
                  <p className="new-case-error-text" role="alert">
                    {errors.complaintTitle}
                  </p>
                )}
              </div>

              {/* Column 2: Nature (Auto-detected for presets, selectable for new complaints) */}
              <div className="new-case-field">
                <div className="new-case-label-row">
                  <span className="new-case-label" id="modalNatureLabel">
                    Nature <span className="new-case-required">*</span>
                  </span>
                  {isNatureAutoDetected && (
                    <span className="new-case-auto-badge">
                      {msg.autoDetected}
                    </span>
                  )}
                </div>

                <div
                  className="new-case-nature-inline"
                  role="radiogroup"
                  aria-labelledby="modalNatureLabel"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={nature === 'Civil'}
                    disabled={isNatureAutoDetected}
                    className={`new-case-nature-btn ${
                      nature === 'Civil' ? 'is-selected' : ''
                    }`}
                    onClick={() => {
                      setNature('Civil');
                      if (errors.nature) {
                        setErrors((prev) => ({ ...prev, nature: undefined }));
                      }
                    }}
                  >
                    Civil
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={nature === 'Criminal'}
                    disabled={isNatureAutoDetected}
                    className={`new-case-nature-btn ${
                      nature === 'Criminal' ? 'is-selected' : ''
                    }`}
                    onClick={() => {
                      setNature('Criminal');
                      if (errors.nature) {
                        setErrors((prev) => ({ ...prev, nature: undefined }));
                      }
                    }}
                  >
                    Criminal
                  </button>
                </div>

                {errors.nature && (
                  <p className="new-case-error-text" role="alert">
                    {errors.nature}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Action Footer */}
          <div className="new-case-footer">
            <button
              type="button"
              className="new-case-cancel-btn"
              disabled={isSubmitting}
              onClick={onClose}
            >
              {msg.cancel}
            </button>

            <button
              type="submit"
              className="new-case-submit-btn"
              disabled={isSubmitting}
            >
              <Plus size={15} strokeWidth={2.4} />
              <span>{isSubmitting ? msg.submitting : msg.submit}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default NewCaseModal;