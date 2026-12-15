import { Sprout, Sparkles, Compass, Flame, Zap, Crown } from 'lucide-react';

const TIER_CONFIG = {
  Beginner: {
    icon: Sprout,
    color: 'var(--kp-success)',
    borderColor: 'var(--kp-border)',
    bg: 'var(--kp-bg-subtle)',
    prefix: 'Lv 1',
  },
  Easy: {
    icon: Sparkles,
    color: 'var(--kp-accent-blue)',
    borderColor: 'var(--kp-border)',
    bg: 'var(--kp-bg-subtle)',
    prefix: 'Lv 2',
  },
  Intermediate: {
    icon: Compass,
    color: 'var(--kp-accent)',
    borderColor: 'var(--kp-border-strong)',
    bg: 'var(--kp-bg-subtle)',
    prefix: 'Lv 3',
  },
  Advanced: {
    icon: Flame,
    color: 'var(--kp-accent-pink)',
    borderColor: 'var(--kp-accent-pink)',
    bg: 'var(--kp-bg-subtle)',
    prefix: 'Lv 4',
  },
  Expert: {
    icon: Zap,
    color: 'var(--kp-warn)',
    borderColor: 'var(--kp-border-strong)',
    bg: 'var(--kp-bg-elevated)',
    prefix: 'Lv 5',
  },
  Master: {
    icon: Crown,
    color: 'var(--kp-accent-contrast)',
    borderColor: 'var(--kp-accent)',
    bg: 'var(--kp-accent)',
    prefix: '★',
  },
};

export function DifficultyBadge({ tier = 'Beginner', showPrefix = false }) {
  const cfg = TIER_CONFIG[tier] || TIER_CONFIG.Beginner;
  const Icon = cfg.icon;

  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full border shrink-0"
      style={{
        backgroundColor: cfg.bg,
        borderColor: cfg.borderColor,
        color: cfg.color,
      }}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      {showPrefix && <span className="opacity-80">{cfg.prefix}</span>}
      <span>{tier}</span>
    </span>
  );
}
