import { useEffect } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RotateCcw,
  X,
} from 'lucide-react';
import './ToastNotification.css';

function ToastNotification({
  toast,
  onClose,
  duration = 5000,
  undoLabel = 'Undo',
}) {
  useEffect(() => {
    if (!toast?.message) return;

    const timer = setTimeout(() => {
      onClose();
    }, toast.duration || duration);

    return () => clearTimeout(timer);
  }, [toast, duration, onClose]);

  if (!toast?.message) return null;

  // 'success' | 'caution' | 'error'
  const variant = toast.variant || 'success';

  const IconComponent =
    variant === 'error'
      ? AlertCircle
      : variant === 'caution'
        ? AlertTriangle
        : CheckCircle2;

  return (
    <div
      className={`blot-toast-container is-${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live={variant === 'error' ? 'assertive' : 'polite'}
    >
      <div className="blot-toast-icon" aria-hidden="true">
        <IconComponent size={18} strokeWidth={2.2} />
      </div>

      <div className="blot-toast-content">
        {toast.title && <p className="blot-toast-title">{toast.title}</p>}
        <p className="blot-toast-message">{toast.message}</p>
      </div>

      <div className="blot-toast-actions">
        {typeof toast.onUndo === 'function' && (
          <button
            type="button"
            className="blot-toast-undo-btn"
            onClick={() => {
              toast.onUndo();
              onClose();
            }}
          >
            <RotateCcw size={13} strokeWidth={2.3} />
            <span>{toast.undoLabel || undoLabel}</span>
          </button>
        )}

        <button
          type="button"
          className="blot-toast-close-btn"
          aria-label="Close notification"
          onClick={onClose}
        >
          <X size={15} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}

export default ToastNotification;