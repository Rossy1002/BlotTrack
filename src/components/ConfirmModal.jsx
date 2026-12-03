import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import './ConfirmModal.css';

function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary', // 'primary' | 'danger'
  isLoading = false,
}) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isLoading) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';

  return (
    <div
      className="confirm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmModalTitle"
      aria-describedby="confirmModalDesc"
      onClick={() => {
        if (!isLoading) onClose();
      }}
    >
      <div
        className="confirm-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-modal-header">
          <div
            className={`confirm-modal-icon-box ${
              isDanger ? 'is-danger' : 'is-primary'
            }`}
          >
            {isDanger ? (
              <AlertTriangle size={20} strokeWidth={2.2} />
            ) : (
              <CheckCircle2 size={20} strokeWidth={2.2} />
            )}
          </div>

          <button
            type="button"
            className="confirm-modal-close"
            aria-label="Close modal"
            disabled={isLoading}
            onClick={onClose}
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <h2 id="confirmModalTitle" className="confirm-modal-title">
          {title}
        </h2>
        <p id="confirmModalDesc" className="confirm-modal-message">
          {message}
        </p>

        <div className="confirm-modal-actions">
          <button
            type="button"
            className="confirm-modal-btn-cancel"
            disabled={isLoading}
            onClick={onClose}
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            className={`confirm-modal-btn-confirm ${
              isDanger ? 'is-danger' : 'is-primary'
            }`}
            disabled={isLoading}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;