import { useId } from 'react';
import { RARITY_CONFIG } from '../../data/achievements/badges';
import { resolveBadgeFamily } from '../../utils/gamification/badgePresentation';

/**
 * Custom SVG badge renderer driven by category (shape + symbol), rarity (frame & color),
 * locked state (greyed frame), and secret state (hidden ? emblem).
 * Zero hard-coded hex literals inside JSX — reads palette tokens / RARITY_CONFIG cleanly.
 */
export function BadgeEmblemSvg({
  badge,
  size = 52,
  unlockAnimate = false,
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const isSecretLocked = Boolean(badge?.hidden && !badge?.unlocked);
  const isUnlocked = Boolean(badge?.unlocked);
  const family = isSecretLocked ? 'secret' : resolveBadgeFamily(badge);
  const rarity = RARITY_CONFIG[badge?.rarity] || RARITY_CONFIG.Common;
  const isHighTier = badge?.rarity === 'Epic' || badge?.rarity === 'Legendary' || badge?.rarity === 'Mythic';

  const frameStroke = isSecretLocked
    ? 'var(--kp-border-strong)'
    : isUnlocked
    ? rarity.color
    : 'var(--kp-text-soft)';
  const frameFill = isSecretLocked
    ? 'var(--kp-bg-subtle)'
    : isUnlocked
    ? rarity.bg
    : 'var(--kp-bg-subtle)';
  const symbolColor = isSecretLocked
    ? 'var(--kp-text-soft)'
    : isUnlocked
    ? rarity.color
    : 'var(--kp-text-soft)';

  // Distinct outer frame polygon / shape path per category family
  const renderFrameShape = () => {
    switch (family) {
      case 'speed':
        // Winged diamond shield
        return (
          <path
            d="M32 4 L56 18 L50 48 L32 60 L14 48 L8 18 Z"
            fill={frameFill}
            stroke={frameStroke}
            strokeWidth={isHighTier && isUnlocked ? 3.2 : 2.4}
            strokeLinejoin="round"
          />
        );
      case 'accuracy':
        // Precision octagon
        return (
          <polygon
            points="21,6 43,6 58,21 58,43 43,58 21,58 6,43 6,21"
            fill={frameFill}
            stroke={frameStroke}
            strokeWidth={isHighTier && isUnlocked ? 3.2 : 2.4}
            strokeLinejoin="round"
          />
        );
      case 'streak':
        // Royal shield crest
        return (
          <path
            d="M12 10 Q32 4 52 10 L52 34 Q52 50 32 59 Q12 50 12 34 Z"
            fill={frameFill}
            stroke={frameStroke}
            strokeWidth={isHighTier && isUnlocked ? 3.2 : 2.4}
            strokeLinejoin="round"
          />
        );
      case 'lessons':
        // Ribbon / circular medallion
        return (
          <>
            <circle
              cx="32"
              cy="32"
              r="25"
              fill={frameFill}
              stroke={frameStroke}
              strokeWidth={isHighTier && isUnlocked ? 3.2 : 2.4}
            />
            <circle
              cx="32"
              cy="32"
              r="20"
              fill="none"
              stroke={frameStroke}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity={isUnlocked ? 0.6 : 0.3}
            />
          </>
        );
      case 'time':
        // Flat-top hexagon seal
        return (
          <polygon
            points="18,8 46,8 58,32 46,56 18,56 6,32"
            fill={frameFill}
            stroke={frameStroke}
            strokeWidth={isHighTier && isUnlocked ? 3.2 : 2.4}
            strokeLinejoin="round"
          />
        );
      case 'games':
        // Rounded arcade badge
        return (
          <rect
            x="7"
            y="10"
            width="50"
            height="44"
            rx="15"
            fill={frameFill}
            stroke={frameStroke}
            strokeWidth={isHighTier && isUnlocked ? 3.2 : 2.4}
          />
        );
      case 'code':
        // Chamfered terminal plate
        return (
          <polygon
            points="12,8 52,8 58,14 58,50 52,56 12,56 6,50 6,14"
            fill={frameFill}
            stroke={frameStroke}
            strokeWidth={isHighTier && isUnlocked ? 3.2 : 2.4}
            strokeLinejoin="round"
          />
        );
      case 'secret':
        // Masked diamond seal
        return (
          <polygon
            points="32,5 59,32 32,59 5,32"
            fill={frameFill}
            stroke={frameStroke}
            strokeWidth="2.4"
            strokeDasharray="4 2"
            strokeLinejoin="round"
          />
        );
      default:
        // Star-crested medallion
        return (
          <circle
            cx="32"
            cy="32"
            r="25"
            fill={frameFill}
            stroke={frameStroke}
            strokeWidth={isHighTier && isUnlocked ? 3.2 : 2.4}
          />
        );
    }
  };

  // Distinct interior symbol per category
  const renderSymbol = () => {
    switch (family) {
      case 'speed':
        // Bolt
        return (
          <path
            d="M35 15 L21 34 H31 L29 49 L43 30 H33 Z"
            fill={symbolColor}
            stroke={symbolColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        );
      case 'accuracy':
        // Target
        return (
          <g fill="none" stroke={symbolColor} strokeWidth="2.5">
            <circle cx="32" cy="32" r="13" />
            <circle cx="32" cy="32" r="7.5" />
            <circle cx="32" cy="32" r="2.8" fill={symbolColor} />
          </g>
        );
      case 'streak':
        // Flame
        return (
          <path
            d="M33 14 C38 22 44 26 44 35 A12 12 0 1 1 20 35 C20 29 24 24 27 21 C27 25 29 27 31 27 C30 22 31 18 33 14 Z"
            fill={symbolColor}
          />
        );
      case 'lessons':
        // Open Book
        return (
          <g fill="none" stroke={symbolColor} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M32 23 C28 19 21 19 17 21 V43 C21 41 28 41 32 45 C36 41 43 41 47 43 V21 C43 19 36 19 32 23 Z" />
            <line x1="32" y1="23" x2="32" y2="45" />
          </g>
        );
      case 'time':
        // Clock
        return (
          <g fill="none" stroke={symbolColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="32" cy="32" r="13" />
            <polyline points="32,23 32,32 38,36" />
          </g>
        );
      case 'games':
        // Gamepad
        return (
          <g fill="none" stroke={symbolColor} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="16" y="24" width="32" height="16" rx="7" />
            <line x1="23" y1="29" x2="23" y2="35" />
            <line x1="20" y1="32" x2="26" y2="32" />
            <circle cx="39" cy="30" r="1.4" fill={symbolColor} />
            <circle cx="42" cy="34" r="1.4" fill={symbolColor} />
          </g>
        );
      case 'code':
        // Angle / curly brackets { }
        return (
          <g fill="none" stroke={symbolColor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M25 21 C21 21 21 25 21 28 C21 30 18 32 18 32 C18 32 21 34 21 36 C21 39 21 43 25 43" />
            <path d="M39 21 C43 21 43 25 43 28 C43 30 46 32 46 32 C46 32 43 34 43 36 C43 39 43 43 39 43" />
            <line x1="34" y1="24" x2="30" y2="40" />
          </g>
        );
      case 'secret':
        // Hidden mystery question mark inside keyhole outline
        return (
          <g fill="none" stroke={symbolColor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M26.5 26 C26.5 22 29 20 32.5 20 C36 20 38 22.3 38 25.2 C38 28.5 32.5 29.5 32.5 34" />
            <circle cx="32.5" cy="41.5" r="1.6" fill={symbolColor} />
          </g>
        );
      default:
        // Five-point star for special/ranks
        return (
          <polygon
            points="32,16 36.5,25.5 47,27 39.5,34 41.3,44.5 32,39.5 22.7,44.5 24.5,34 17,27 27.5,25.5"
            fill={symbolColor}
            stroke={symbolColor}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 select-none ${
        unlockAnimate ? 'kp-badge-unlock-anim' : ''
      } ${!isUnlocked ? 'grayscale opacity-75' : ''} ${className}`}
      data-badge-family={family}
      data-badge-unlocked={isUnlocked ? 'true' : 'false'}
    >
      {isHighTier && isUnlocked && (
        <defs>
          <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={rarity.color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={rarity.color} stopOpacity="0" />
          </radialGradient>
        </defs>
      )}
      {isHighTier && isUnlocked && <circle cx="32" cy="32" r="31" fill={`url(#glow-${uid})`} />}
      {renderFrameShape()}
      {isHighTier && isUnlocked && (
        <circle cx="32" cy="7" r="2" fill={rarity.color} />
      )}
      {renderSymbol()}
    </svg>
  );
}
