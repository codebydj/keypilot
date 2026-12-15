import { useId } from 'react';

export function RankEmblem({ rank, size = 44, locked = false, celFlash = false, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const tier = rank?.tier || 1;
  const color = rank?.badgeColor || 'var(--kp-accent)';
  const gradId = `kpRank_${uid}`;

  const renderInsignia = () => {
    switch (tier) {
      case 1:
        // Beginner Typist: Single chevron
        return (
          <path
            d="M16 26L24 19L32 26"
            stroke="var(--kp-bg-elevated)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 2:
        // Key Explorer: Double chevron
        return (
          <>
            <path d="M16 22L24 16L32 22" stroke="var(--kp-bg-elevated)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M16 29L24 23L32 29" stroke="var(--kp-bg-elevated)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 3:
        // Fast Learner: Swift wings + bar
        return (
          <>
            <path d="M13 21L24 15L35 21L24 25Z" fill="var(--kp-bg-elevated)" />
            <path d="M17 30H31" stroke="var(--kp-bg-elevated)" strokeWidth="2.6" strokeLinecap="round" />
          </>
        );
      case 4:
        // Keyboard Warrior: Crossed keyblade diamond
        return (
          <>
            <path d="M24 13L33 24L24 35L15 24Z" fill="none" stroke="var(--kp-bg-elevated)" strokeWidth="2.6" />
            <circle cx="24" cy="24" r="3.5" fill="var(--kp-bg-elevated)" />
          </>
        );
      case 5:
        // Typing Expert: 4-point star + halo
        return (
          <path
            d="M24 12L27 21L36 24L27 27L24 36L21 27L12 24L21 21Z"
            fill="var(--kp-bg-elevated)"
          />
        );
      case 6:
        // Star Commander: 5-point command star + twin chevrons
        return (
          <>
            <path
              d="M24 12L27.2 19.2L35 20L29.2 25.2L30.8 33L24 29L17.2 33L18.8 25.2L13 20L20.8 19.2Z"
              fill="var(--kp-bg-elevated)"
            />
          </>
        );
      case 7:
        // Galaxy Master: Orbital ring + star core
        return (
          <>
            <ellipse cx="24" cy="24" rx="13" ry="5.5" transform="rotate(-24 24 24)" stroke="var(--kp-bg-elevated)" strokeWidth="2.4" fill="none" />
            <circle cx="24" cy="24" r="4.5" fill="var(--kp-bg-elevated)" />
          </>
        );
      case 8:
      default:
        // Cosmic Legend: Crown + supernova star
        return (
          <>
            <path
              d="M14 29L16 18L21 23L24 15L27 23L32 18L34 29Z"
              fill="var(--kp-bg-elevated)"
              stroke="var(--kp-bg-elevated)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="33" r="2" fill="var(--kp-bg-elevated)" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${locked ? 'opacity-45 grayscale' : ''} ${celFlash ? 'kp-cel-flash' : ''} ${className}`}
      aria-label={rank?.title ? `${rank.title} emblem` : 'Rank emblem'}
      role="img"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={color} />
          <stop offset="60%" stopColor="var(--kp-rank-tint)" />
          <stop offset="100%" stopColor="var(--kp-accent)" />
        </linearGradient>
      </defs>
      {/* Sticker outer ring */}
      <path
        d="M24 3L41 11V24C41 34.5 33.8 42.3 24 45C14.2 42.3 7 34.5 7 24V11L24 3Z"
        fill={`url(#${gradId})`}
        stroke="var(--kp-border-strong)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {renderInsignia()}
    </svg>
  );
}
