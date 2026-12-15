import { Lock, HelpCircle, Check } from 'lucide-react';

const SHAPE_PATHS = {
  hexagon: 'M24 3L42 13.5V34.5L24 45L6 34.5V13.5Z',
  diamond: 'M24 3L44 24L24 45L4 24Z',
  shield: 'M24 3L41 10V24C41 34.5 33.8 42.3 24 45C14.2 42.3 7 34.5 7 24V10Z',
  octagon: 'M15 4H33L44 15V33L33 44H15L4 33V15Z',
  crest: 'M24 3L39 9L43 24L35 41L24 45L13 41L5 24L9 9Z',
  starburst: 'M24 2L30 11L41 9L38 20L46 27L36 33L37 44L26 40L18 46L15 35L5 33L11 23L7 12L18 13Z',
};

export function MonthlyBadgeEmblem({
  shape = 'hexagon',
  accentVar = 'var(--kp-accent)',
  unlocked = false,
  hidden = false,
  size = 46,
}) {
  const path = SHAPE_PATHS[shape] || SHAPE_PATHS.hexagon;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${
        unlocked ? '' : 'opacity-60'
      }`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <path
          d={path}
          fill={unlocked ? accentVar : 'var(--kp-bg-subtle)'}
          fillOpacity={unlocked ? 0.22 : 1}
          stroke={unlocked ? accentVar : 'var(--kp-border-strong)'}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        {unlocked ? (
          <Check className="w-4 h-4" style={{ color: accentVar }} />
        ) : hidden ? (
          <HelpCircle className="w-4 h-4" style={{ color: 'var(--kp-text-soft)' }} />
        ) : (
          <Lock className="w-3.5 h-3.5" style={{ color: 'var(--kp-text-soft)' }} />
        )}
      </span>
    </div>
  );
}
