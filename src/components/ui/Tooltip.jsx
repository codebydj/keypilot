import { useState, useId, useEffect } from 'react';

export function Tooltip({ content, children, className = '', triggerClassName = 'inline-flex w-full h-full items-center justify-center' }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!content) return children;

  return (
    <span
      className={`relative inline-flex ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span className={triggerClassName} aria-describedby={open ? tooltipId : undefined}>
        {children}
      </span>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-40 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap shadow-lg"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border-strong)',
            color: 'var(--kp-text)',
          }}
        >
          {content}
        </span>
      )}
    </span>
  );
}
