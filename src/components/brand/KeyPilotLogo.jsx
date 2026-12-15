import { useId } from 'react';

/**
 * Original KeyPilot brand emblem combining a sculpted mechanical keycap,
 * flight-speed chevron / cursor wing, and a starlight spark.
 * Reactive across all 14 themes via CSS custom properties.
 */
export function KeyPilotLogo({
  variant = 'horizontal', // 'horizontal' | 'compact' | 'icon' | 'splash'
  size = null,
  subtitle = 'Typing Academy',
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const gradKeyId = `kpLogoKey_${uid}`;
  const gradWingId = `kpLogoWing_${uid}`;

  const iconSize =
    size ??
    (variant === 'splash'
      ? 56
      : variant === 'horizontal'
      ? 38
      : variant === 'compact'
      ? 32
      : 36);

  const emblem = (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 select-none"
      aria-hidden={variant !== 'icon'}
      role={variant === 'icon' ? 'img' : undefined}
      aria-label={variant === 'icon' ? 'KeyPilot emblem' : undefined}
    >
      <defs>
        <linearGradient id={gradKeyId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--kp-accent)" />
          <stop offset="55%" stopColor="var(--kp-accent-pink)" />
          <stop offset="100%" stopColor="var(--kp-accent-blue)" />
        </linearGradient>
        <linearGradient id={gradWingId} x1="16" y1="18" x2="50" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--kp-accent-contrast)" stopOpacity="0.98" />
          <stop offset="100%" stopColor="var(--kp-accent-contrast)" stopOpacity="0.78" />
        </linearGradient>
      </defs>

      {/* Outer sculpted keycap base */}
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="16"
        fill={`url(#${gradKeyId})`}
      />
      {/* Keycap beveled inner face */}
      <rect
        x="9"
        y="8"
        width="46"
        height="42"
        rx="11"
        fill="var(--kp-bg-elevated)"
        fillOpacity="0.16"
        stroke="var(--kp-accent-contrast)"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* Pilot speed-chevron / K cursor wing */}
      <path
        d="M20 18V40M20 29L33.5 18M24.5 28.5L36 40"
        stroke={`url(#${gradWingId})`}
        strokeWidth="4.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Typing caret bar */}
      <rect
        x="40.5"
        y="34"
        width="10"
        height="4"
        rx="2"
        fill="var(--kp-accent-contrast)"
        fillOpacity="0.95"
      />

      {/* Four-point anime starlight spark */}
      <path
        d="M47 13L48.7 17.3L53 19L48.7 20.7L47 25L45.3 20.7L41 19L45.3 17.3L47 13Z"
        fill="var(--kp-accent-contrast)"
      />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center justify-center ${className}`}>{emblem}</span>;
  }

  if (variant === 'splash') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 select-none ${className}`}>
        {emblem}
        <div className="text-center">
          <div className="text-lg font-extrabold tracking-tight">KeyPilot</div>
          {subtitle && (
            <div className="text-[11px] font-bold" style={{ color: 'var(--kp-text-soft)' }}>
              {subtitle}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`inline-flex items-center gap-2 min-w-0 select-none ${className}`}>
        {emblem}
        <span className="text-sm font-extrabold tracking-tight truncate">KeyPilot</span>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 select-none ${className}`}>
      {emblem}
      <div className="min-w-0">
        <div className="text-base font-extrabold tracking-tight leading-tight truncate">
          KeyPilot
        </div>
        {subtitle && (
          <div className="text-[11px] font-semibold truncate" style={{ color: 'var(--kp-text-soft)' }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}

export default KeyPilotLogo;
