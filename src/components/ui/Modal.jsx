import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Modal({ isOpen, onClose, title, badge, children, maxWidth = 'max-w-md' }) {
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      className={`kp-modal w-full ${maxWidth}`}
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
          className="kp-glass-raised rounded-2xl border p-6 w-full space-y-4 shadow-xl"
          style={{
            backgroundColor: 'var(--kp-glass-bg-strong)',
            borderColor: 'var(--kp-glass-border)',
            color: 'var(--kp-text)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              {badge}
              {title && (
                <h2 id="kp-modal-title" className="text-xl font-extrabold mt-1">
                  {title}
                </h2>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border cursor-pointer"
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
