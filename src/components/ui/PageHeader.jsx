export function PageHeader({ title, subtitle, icon: Icon, iconClassName = 'text-purple-500', actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="kp-page-title text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5 text-balance">
          {Icon && <Icon className={`w-6 h-6 sm:w-7 sm:h-7 shrink-0 ${iconClassName}`} aria-hidden="true" />}
          <span>{title}</span>
        </h1>
        {subtitle && (
          <p className="text-sm mt-0.5 text-pretty" style={{ color: 'var(--kp-text-muted)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
