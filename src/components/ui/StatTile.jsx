import { Card } from './Card';

export function StatTile({
  label,
  value,
  sub,
  icon: Icon,
  accent = 'text-purple-500',
  interactive = false,
  className = '',
}) {
  return (
    <Card interactive={interactive} className={`p-4 sm:p-5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider truncate"
          style={{ color: 'var(--kp-text-soft)' }}
        >
          {label}
        </span>
        {Icon && (
          <span
            className="p-1.5 rounded-xl border shrink-0"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
            }}
          >
            <Icon className={`w-4 h-4 ${accent}`} aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="text-xl sm:text-2xl font-extrabold mt-2 tracking-tight">{value}</div>
      {sub && (
        <div className="text-xs mt-1 leading-snug font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
          {sub}
        </div>
      )}
    </Card>
  );
}
