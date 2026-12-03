import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  ChevronDown,
  HelpCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import ComplaintStepper from '../components/ComplaintStepper';
import './FileComplaintStep4.css';

const NAGA_BARANGAYS = [
  'Abella',
  'Bagumbayan Norte',
  'Bagumbayan Sur',
  'Balatas',
  'Calauag',
  'Cararayan',
  'Carolina',
  'Concepcion Grande',
  'Concepcion Pequeña',
  'Dayangdang',
  'Del Rosario',
  'Dinaga',
  'Igualdad Interior',
  'Lerma',
  'Liboton',
  'Mabolo',
  'Pacol',
  'Panicuason',
  'Peñafrancia',
  'Sabang',
  'San Felipe',
  'San Francisco',
  'San Isidro',
  'Santa Cruz',
  'Tabuco',
  'Tinago',
  'Triangulo',
];

const PUROK_ZONES = [
  'Zone 1',
  'Zone 2',
  'Zone 3',
  'Zone 4',
  'Zone 5',
  'Zone 6',
  'Zone 7',
];

function isValidPhMobile(rawValue) {
  const compact = rawValue.replace(/[\s\-()]/g, '');
  return /^(09\d{9}|\+639\d{9})$/.test(compact);
}

function createPersonEntry(initial = {}) {
  return {
    id: initial.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: initial.name || '',
    mobileNumber: initial.mobileNumber || '',
    barangay: NAGA_BARANGAYS.includes(initial.barangay)
      ? initial.barangay
      : 'Abella',
    purokZone: PUROK_ZONES.includes(initial.purokZone)
      ? initial.purokZone
      : 'Zone 1',
  };
}

function FileComplaintStep4({ language = 'bikol' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    reportType = 'kp',
    complainantInfo = {},
    incidentData = {},
    respondentData: savedRespondent,
    respondents: savedRespondents,
  } = location.state || {};

  const [respondents, setRespondents] = useState(() => {
    if (Array.isArray(savedRespondents) && savedRespondents.length > 0) {
      return savedRespondents.map((person) => createPersonEntry(person));
    }
    if (
      Array.isArray(savedRespondent?.additionalPeople) &&
      savedRespondent.additionalPeople.length > 0
    ) {
      return [
        createPersonEntry(savedRespondent),
        ...savedRespondent.additionalPeople.map((person) =>
          createPersonEntry(person)
        ),
      ];
    }
    return [createPersonEntry(savedRespondent || {})];
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const content = {
    bikol: {
      back: 'Magbalik',
      pageTitle: 'Mag-file nin Reklamo / Magpa-Blotter',
      privacyText: 'Kompidensyal asin protektado an saimong impormasyon.',
      stepHeading: 'Sisay an involved sa insidente?',
      stepSubheading: 'Istorya an aram mo. Pwedeng i-blanko kun dae aram.',
      personLabel: (idx) => `Tao #${idx + 1}`,
      removePersonLabel: 'Haleon',
      nameLabel: 'Pangaran',
      namePlaceholder: 'Pwedeng detalye kun dae bisto',
      mobileLabel: 'Mobile number',
      mobilePlaceholder: 'Kun aram',
      barangayLabel: 'Barangay',
      purokLabel: 'Purok / Zone',
      addAnotherLabel: 'Magdagdag nin ibang tao',
      continueBtn: 'I-save asin magpadagos',
      nameMin: 'Dai mababa sa 2 karakter an pangaran o deskripsyon.',
      nameMax: 'Dai malampas sa 120 karakter an pangaran o deskripsyon.',
      nameSameAsComplainant:
        'An respondent dai pwedeng kapareho kan pangaran kan nagreklamo.',
      mobileInvalid:
        'Maglagay nin tamang PH mobile number (e.g. 0917 123 4567 o +639171234567), o i-blanko kun dai aram.',
      barangayInvalid: 'Pumili nin tamang Barangay sa lista.',
      purokInvalid: 'Pumili nin tamang Purok / Zone sa lista.',
    },
    en: {
      back: 'Back',
      pageTitle: 'File a Complaint / Blotter',
      privacyText: 'Your information is confidential and protected.',
      stepHeading: 'Who is involved in the incident?',
      stepSubheading: 'Share what you know. You may leave fields blank if unknown.',
      personLabel: (idx) => `Person #${idx + 1}`,
      removePersonLabel: 'Remove',
      nameLabel: 'Name',
      namePlaceholder: 'Description if unknown',
      mobileLabel: 'Mobile number',
      mobilePlaceholder: 'If known',
      barangayLabel: 'Barangay',
      purokLabel: 'Purok / Zone',
      addAnotherLabel: 'Add another person',
      continueBtn: 'Save and continue',
      nameMin: 'Name or description must be at least 2 characters.',
      nameMax: 'Name or description must not exceed 120 characters.',
      nameSameAsComplainant:
        'Respondent name cannot be the same as the complainant.',
      mobileInvalid:
        'Enter a valid Philippine mobile number (e.g. 0917 123 4567 or +639171234567), or leave blank if unknown.',
      barangayInvalid: 'Please select a valid Barangay from the list.',
      purokInvalid: 'Please select a valid Purok / Zone from the list.',
    },
  };

  const t = content[language === 'en' ? 'en' : 'bikol'];

  const handlePersonChange = (index, field, value) => {
    setRespondents((prev) =>
      prev.map((person, idx) =>
        idx === index ? { ...person, [field]: value } : person
      )
    );

    if (errors[index]?.[field]) {
      setErrors((prev) => ({
        ...prev,
        [index]: {
          ...prev[index],
          [field]: undefined,
        },
      }));
    }
  };

  const handleAddPerson = () => {
    setRespondents((prev) => [...prev, createPersonEntry()]);
  };

  const handleRemovePerson = (index) => {
    if (respondents.length <= 1) return;
    setRespondents((prev) => prev.filter((_, idx) => idx !== index));
    setErrors((prev) => {
      const next = {};
      Object.keys(prev).forEach((key) => {
        const numKey = Number(key);
        if (numKey < index) next[numKey] = prev[numKey];
        if (numKey > index) next[numKey - 1] = prev[numKey];
      });
      return next;
    });
  };

  const validateForm = () => {
    const nextErrors = {};
    const complainantName = (complainantInfo.fullName || '').trim().toLowerCase();

    respondents.forEach((person, idx) => {
      const personErrors = {};
      const trimmedName = person.name.trim();

      if (trimmedName) {
        if (trimmedName.length < 2) {
          personErrors.name = t.nameMin;
        } else if (trimmedName.length > 120) {
          personErrors.name = t.nameMax;
        } else if (
          complainantName &&
          trimmedName.toLowerCase() === complainantName
        ) {
          personErrors.name = t.nameSameAsComplainant;
        }
      }

      const trimmedMobile = person.mobileNumber.trim();
      if (trimmedMobile && !isValidPhMobile(trimmedMobile)) {
        personErrors.mobileNumber = t.mobileInvalid;
      }

      if (!NAGA_BARANGAYS.includes(person.barangay)) {
        personErrors.barangay = t.barangayInvalid;
      }

      if (!PUROK_ZONES.includes(person.purokZone)) {
        personErrors.purokZone = t.purokInvalid;
      }

      if (Object.keys(personErrors).length > 0) {
        nextErrors[idx] = personErrors;
      }
    });

    return nextErrors;
  };

  const buildNavigationPayload = () => {
    const sanitizedRespondents = respondents.map((person) => ({
      ...person,
      name: person.name.trim(),
      mobileNumber: person.mobileNumber.trim(),
    }));

    const primary = sanitizedRespondents[0] || createPersonEntry();
    const additionalPeople = sanitizedRespondents.slice(1);

    return {
      ...(location.state || {}),
      reportType,
      complainantInfo,
      incidentData,
      respondents: sanitizedRespondents,
      respondentData: {
        ...primary,
        addAnotherPerson: additionalPeople.length > 0,
        additionalPeople,
      },
    };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    navigate('/file-complaint/step-5', {
      state: buildNavigationPayload(),
    });
  };

  const backState = buildNavigationPayload();

  return (
    <main className="complaint-page">
      <div className="complaint-container">
        {/* Top Back Link */}
        <div className="complaint-back-row">
          <Link
            to="/file-complaint/step-3"
            state={backState}
            className="complaint-back-link"
          >
            <ArrowLeft size={15} strokeWidth={2.2} />
            <span>{t.back}</span>
          </Link>
        </div>

        {/* Title & Privacy Assurance */}
        <header className="complaint-header">
          <h1 className="complaint-title">{t.pageTitle}</h1>
          <div className="complaint-privacy">
            <ShieldCheck size={15} strokeWidth={2} />
            <span>{t.privacyText}</span>
          </div>
        </header>

        {/* 6-Step Progress Bar */}
        <ComplaintStepper currentStep={4} language={language} />

        {/* Main White Form Card */}
        <form className="complaint-card" onSubmit={handleSubmit} noValidate>
          {/* Card Header */}
          <div className="complaint-card-header">
            <div className="step-number-badge">4</div>
            <div>
              <h2 className="step-heading">{t.stepHeading}</h2>
              <p className="step-subheading">{t.stepSubheading}</p>
            </div>
          </div>

          <hr className="complaint-divider" />

          {/* Repeatable 2x2 Person Blocks */}
          <div className="step4-people-stack">
            {respondents.map((person, index) => {
              const personErrors = errors[index] || {};
              return (
                <div key={person.id} className="step4-person-block">
                  {respondents.length > 1 && (
                    <div className="step4-person-header">
                      <span className="step4-person-badge">
                        {t.personLabel(index)}
                      </span>
                      {index > 0 && (
                        <button
                          type="button"
                          className="step4-remove-person-btn"
                          onClick={() => handleRemovePerson(index)}
                        >
                          <Trash2 size={14} strokeWidth={2} />
                          <span>{t.removePersonLabel}</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="step2-form-grid">
                    {/* Pangaran */}
                    <div className="form-field">
                      <label
                        htmlFor={`respondentName-${index}`}
                        className="form-label"
                      >
                        {t.nameLabel}
                      </label>
                      <input
                        id={`respondentName-${index}`}
                        type="text"
                        maxLength={120}
                        className={`form-input ${
                          personErrors.name ? 'is-invalid' : ''
                        }`}
                        placeholder={t.namePlaceholder}
                        aria-invalid={Boolean(personErrors.name)}
                        aria-describedby={
                          personErrors.name
                            ? `step4NameError-${index}`
                            : undefined
                        }
                        value={person.name}
                        onChange={(e) =>
                          handlePersonChange(index, 'name', e.target.value)
                        }
                      />
                      {personErrors.name && (
                        <p
                          id={`step4NameError-${index}`}
                          className="step4-error-text"
                          role="alert"
                        >
                          {personErrors.name}
                        </p>
                      )}
                    </div>

                    {/* Mobile number */}
                    <div className="form-field">
                      <label
                        htmlFor={`respondentMobile-${index}`}
                        className="form-label"
                      >
                        {t.mobileLabel}
                      </label>
                      <input
                        id={`respondentMobile-${index}`}
                        type="tel"
                        maxLength={20}
                        className={`form-input ${
                          personErrors.mobileNumber ? 'is-invalid' : ''
                        }`}
                        placeholder={t.mobilePlaceholder}
                        aria-invalid={Boolean(personErrors.mobileNumber)}
                        aria-describedby={
                          personErrors.mobileNumber
                            ? `step4MobileError-${index}`
                            : undefined
                        }
                        value={person.mobileNumber}
                        onChange={(e) =>
                          handlePersonChange(
                            index,
                            'mobileNumber',
                            e.target.value
                          )
                        }
                      />
                      {personErrors.mobileNumber && (
                        <p
                          id={`step4MobileError-${index}`}
                          className="step4-error-text"
                          role="alert"
                        >
                          {personErrors.mobileNumber}
                        </p>
                      )}
                    </div>

                    {/* Barangay */}
                    <div className="form-field">
                      <label
                        htmlFor={`respondentBarangay-${index}`}
                        className="form-label form-label--with-icon"
                      >
                        <span>{t.barangayLabel}</span>
                        <HelpCircle
                          size={14}
                          strokeWidth={2}
                          className="label-help-icon"
                          aria-hidden="true"
                        />
                      </label>
                      <div className="select-wrapper">
                        <select
                          id={`respondentBarangay-${index}`}
                          className={`form-select ${
                            personErrors.barangay ? 'is-invalid' : ''
                          }`}
                          aria-invalid={Boolean(personErrors.barangay)}
                          aria-describedby={
                            personErrors.barangay
                              ? `step4BarangayError-${index}`
                              : undefined
                          }
                          value={person.barangay}
                          onChange={(e) =>
                            handlePersonChange(
                              index,
                              'barangay',
                              e.target.value
                            )
                          }
                        >
                          {NAGA_BARANGAYS.map((brgy) => (
                            <option key={brgy} value={brgy}>
                              {brgy}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={16}
                          strokeWidth={2}
                          className="select-chevron"
                          aria-hidden="true"
                        />
                      </div>
                      {personErrors.barangay && (
                        <p
                          id={`step4BarangayError-${index}`}
                          className="step4-error-text"
                          role="alert"
                        >
                          {personErrors.barangay}
                        </p>
                      )}
                    </div>

                    {/* Purok / Zone */}
                    <div className="form-field">
                      <label
                        htmlFor={`respondentPurok-${index}`}
                        className="form-label form-label--with-icon"
                      >
                        <span>{t.purokLabel}</span>
                        <HelpCircle
                          size={14}
                          strokeWidth={2}
                          className="label-help-icon"
                          aria-hidden="true"
                        />
                      </label>
                      <div className="select-wrapper">
                        <select
                          id={`respondentPurok-${index}`}
                          className={`form-select ${
                            personErrors.purokZone ? 'is-invalid' : ''
                          }`}
                          aria-invalid={Boolean(personErrors.purokZone)}
                          aria-describedby={
                            personErrors.purokZone
                              ? `step4PurokError-${index}`
                              : undefined
                          }
                          value={person.purokZone}
                          onChange={(e) =>
                            handlePersonChange(
                              index,
                              'purokZone',
                              e.target.value
                            )
                          }
                        >
                          {PUROK_ZONES.map((zone) => (
                            <option key={zone} value={zone}>
                              {zone}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={16}
                          strokeWidth={2}
                          className="select-chevron"
                          aria-hidden="true"
                        />
                      </div>
                      {personErrors.purokZone && (
                        <p
                          id={`step4PurokError-${index}`}
                          className="step4-error-text"
                          role="alert"
                        >
                          {personErrors.purokZone}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Another Person Button */}
          <button
            type="button"
            className="step4-add-person-btn"
            onClick={handleAddPerson}
          >
            <Plus size={15} strokeWidth={2.2} />
            <span>{t.addAnotherLabel}</span>
          </button>

          <hr className="complaint-divider step4-divider--bottom" />

          {/* Card Footer Action Buttons */}
          <div className="complaint-card-actions">
            <Link
              to="/file-complaint/step-3"
              state={backState}
              className="btn-cancel"
            >
              {t.back}
            </Link>

            <button
              type="submit"
              className="btn-continue"
              disabled={isSubmitting}
            >
              <span>{t.continueBtn}</span>
              <ArrowRight size={16} strokeWidth={2.2} />
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default FileComplaintStep4;