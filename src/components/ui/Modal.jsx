import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const MODAL_MAX_WIDTH_MAP = {
  'max-w-xs': '22rem',
  'max-w-sm': '25rem',
  'max-w-md': '30rem',
  'max-w-lg': '36rem',
  'max-w-xl': '42rem',
  'max-w-2xl': '46rem',
};

export function Modal({ isOpen, onClose, title, badge, children, maxWidth = 'max-w-md' }) {
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const resolvedMaxWidth = MODAL_MAX_WIDTH_MAP[maxWidth] || '30rem';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
      if (previousFocusRef.current && document.contains(previousFocusRef.current)) {
        previousFocusRef.current.focus({ preventScroll: true });
      }
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      className={`kp-modal ${maxWidth}`}
      style={{ '--kp-modal-max': resolvedMaxWidth }}
      aria-labelledby={title ? 'kp-modal-title' : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        if (dialog) pressedOutsideRef.current = isOutside(e, dialog);
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (dialog && pressedOutsideRef.current && isOutside(e, dialog)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
    >
      {isOpen ? (
        <div
          className="kp-glass-raised rounded-2xl border p-4 sm:p-6 w-full max-h-[calc(100dvh-2rem)] overflow-y-auto space-y-4 shadow-xl"
          style={{
            backgroundColor: 'var(--kp-glass-bg-strong)',
            borderColor: 'var(--kp-glass-border)',
            color: 'var(--kp-text)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {badge}
              {title && (
                <h2 id="kp-modal-title" className="text-lg sm:text-xl font-extrabold mt-1 break-words">
                  {title}
                </h2>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-xl border cursor-pointer"
              style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {children}
        </div>
      ) : null}
    </dialog>
  );
}
