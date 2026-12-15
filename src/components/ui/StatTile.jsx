import { useEffect, useState } from 'react';
import { Card } from './Card';
import { useMotion } from '../../hooks/useMotion';

function ProgressRing({ pct = 0, label }) {
  const safe = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 11;
  const c = 2 * Math.PI * r;
  const dashOffset = c - (safe / 100) * c;
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      className="shrink-0 -rotate-90"
      role="img"
      aria-label={label ? `${label}: ${safe}%` : `${safe}% of target`}
    >
      <circle
        cx="14"
        cy="14"
        r={r}
        fill="none"
        stroke="var(--kp-border-strong)"
        strokeWidth="3"
      />
      <circle
        cx="14"
        cy="14"
        r={r}
        fill="none"
        stroke="var(--kp-accent)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={dashOffset}
      />
    </svg>
  );
}

export function StatTile({
  label,
  value,
  sub,
  icon: Icon,
  accent = 'text-purple-500',
  interactive = false,
  className = '',
  ringPct = null,
  ringLabel = null,
}) {
  const { effectiveLevel } = useMotion();
  const isNumeric = typeof value === 'number' && Number.isFinite(value);
  const [displayNum, setDisplayNum] = useState(isNumeric ? value : 0);

  useEffect(() => {
    if (!isNumeric) return undefined;
    if (effectiveLevel !== 'full' || value === 0) {
      setDisplayNum(value);
      return undefined;
    }
    const target = value;
    const start = performance.now();
    const duration = 380;
    let rafId = null;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayNum(Math.round(target * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isNumeric, value, effectiveLevel]);

  return (
    <Card interactive={interactive} className={`kp-density-stat ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-extrabold uppercase tracking-wider truncate"
          style={{ color: 'var(--kp-text-soft)' }}
        >
          {label}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {typeof ringPct === 'number' && <ProgressRing pct={ringPct} label={ringLabel || label} />}
          {Icon && (
            <span
              className="p-1.5 rounded-xl border shrink-0"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
              }}
            >
              <Icon className={`w-3.5 h-3.5 ${accent}`} aria-hidden="true" />
            </span>
          )}
        </div>
      </div>
      <div className="text-lg sm:text-xl font-extrabold mt-1 tracking-tight leading-tight">
        {isNumeric ? displayNum : value}
      </div>
      {sub && (
        <div className="text-[11px] mt-0.5 leading-snug font-semibold truncate" style={{ color: 'var(--kp-text-muted)' }}>
          {sub}
        </div>
      )}
    </Card>
  );
}
