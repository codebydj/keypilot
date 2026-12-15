export function Section({ title, subtitle, action, children, className = '', ariaLabel }) {
  return (
    <section aria-label={ariaLabel || title} className={`space-y-3 ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            {title && <h2 className="text-base sm:text-lg font-bold">{title}</h2>}
            {subtitle && (
              <p className="text-xs mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
