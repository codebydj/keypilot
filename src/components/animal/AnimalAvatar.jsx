import { useId } from 'react';

export function AnimalAvatar({ animalId = null, size = 56, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `kpAnimal_${uid}`;

  const renderCreature = () => {
    switch (animalId) {
      case 'turtle':
        return (
          <>
            <ellipse cx="32" cy="36" rx="16" ry="12" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="2" />
            <path d="M22 35L27 28H37L42 35L37 42H27Z" fill="var(--kp-bg-elevated)" opacity="0.5" />
            <circle cx="49" cy="33" r="6" fill="var(--kp-success)" stroke="var(--kp-border-strong)" strokeWidth="1.8" />
            <circle cx="51" cy="31.5" r="1.4" fill="var(--kp-bg-elevated)" />
            <path d="M47 36Q50 38 52 36" stroke="var(--kp-bg-elevated)" strokeWidth="1.4" strokeLinecap="round" />
            <ellipse cx="22" cy="47" rx="4" ry="2.5" fill="var(--kp-success)" />
            <ellipse cx="40" cy="47" rx="4" ry="2.5" fill="var(--kp-success)" />
          </>
        );
      case 'rabbit':
        return (
          <>
            <ellipse cx="26" cy="18" rx="4.2" ry="12" transform="rotate(-8 26 18)" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="1.8" />
            <ellipse cx="38" cy="18" rx="4.2" ry="12" transform="rotate(8 38 18)" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="1.8" />
            <ellipse cx="26" cy="19" rx="2" ry="7" transform="rotate(-8 26 19)" fill="var(--kp-accent-pink)" opacity="0.55" />
            <ellipse cx="38" cy="19" rx="2" ry="7" transform="rotate(8 38 19)" fill="var(--kp-accent-pink)" opacity="0.55" />
            <circle cx="32" cy="37" r="14" fill="var(--kp-bg-elevated)" stroke="var(--kp-border-strong)" strokeWidth="2" />
            <circle cx="27" cy="35" r="2.2" fill="var(--kp-text)" />
            <circle cx="37" cy="35" r="2.2" fill="var(--kp-text)" />
            <ellipse cx="24" cy="39" rx="2.5" ry="1.3" fill="var(--kp-accent-pink)" opacity="0.5" />
            <ellipse cx="40" cy="39" rx="2.5" ry="1.3" fill="var(--kp-accent-pink)" opacity="0.5" />
            <path d="M30 40Q32 42 34 40" stroke="var(--kp-accent)" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'deer':
        return (
          <>
            <path d="M23 23L17 12M19 16L14 17M20 19L23 14" stroke="var(--kp-accent)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M41 23L47 12M45 16L50 17M44 19L41 14" stroke="var(--kp-accent)" strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="32" cy="37" rx="13" ry="14" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="2" />
            <ellipse cx="32" cy="43" rx="7" ry="6" fill="var(--kp-bg-elevated)" opacity="0.85" />
            <circle cx="27" cy="34" r="2.2" fill="var(--kp-text)" />
            <circle cx="37" cy="34" r="2.2" fill="var(--kp-text)" />
            <ellipse cx="32" cy="41" rx="2.5" ry="1.8" fill="var(--kp-text)" />
          </>
        );
      case 'cheetah':
        return (
          <>
            <circle cx="20" cy="24" r="5" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="1.8" />
            <circle cx="44" cy="24" r="5" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="1.8" />
            <circle cx="32" cy="37" r="14.5" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="2" />
            <path d="M26 37L24 44M38 37L40 44" stroke="var(--kp-text)" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            <circle cx="26.5" cy="34" r="2.3" fill="var(--kp-text)" />
            <circle cx="37.5" cy="34" r="2.3" fill="var(--kp-text)" />
            <circle cx="24" cy="29" r="1.4" fill="var(--kp-text)" opacity="0.5" />
            <circle cx="40" cy="29" r="1.4" fill="var(--kp-text)" opacity="0.5" />
            <path d="M29 41L32 43L35 41" stroke="var(--kp-text)" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'falcon':
        return (
          <>
            <path d="M12 29L24 23L22 36Z" fill="var(--kp-accent-blue)" opacity="0.8" />
            <path d="M52 29L40 23L42 36Z" fill="var(--kp-accent-blue)" opacity="0.8" />
            <circle cx="32" cy="35" r="14" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="2" />
            <path d="M23 30L29 33M41 30L35 33" stroke="var(--kp-bg-elevated)" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="27" cy="34" r="2" fill="var(--kp-bg-elevated)" />
            <circle cx="37" cy="34" r="2" fill="var(--kp-bg-elevated)" />
            <path d="M29 38L32 45L35 38Z" fill="var(--kp-warn)" stroke="var(--kp-border-strong)" strokeWidth="1.3" />
          </>
        );
      case 'dragon':
        return (
          <>
            <path d="M21 25L15 11L27 20Z" fill="var(--kp-warn)" stroke="var(--kp-border-strong)" strokeWidth="1.6" />
            <path d="M43 25L49 11L37 20Z" fill="var(--kp-warn)" stroke="var(--kp-border-strong)" strokeWidth="1.6" />
            <path d="M12 36L20 29L20 42Z" fill="var(--kp-accent-pink)" opacity="0.85" />
            <path d="M52 36L44 29L44 42Z" fill="var(--kp-accent-pink)" opacity="0.85" />
            <circle cx="32" cy="36" r="14" fill={`url(#${gradId})`} stroke="var(--kp-border-strong)" strokeWidth="2" />
            <circle cx="27" cy="34" r="2.3" fill="var(--kp-warn)" />
            <circle cx="37" cy="34" r="2.3" fill="var(--kp-warn)" />
            <path d="M27 42L32 40L37 42" stroke="var(--kp-bg-elevated)" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      default:
        return (
          <>
            <circle cx="32" cy="34" r="16" fill="var(--kp-bg-subtle)" stroke="var(--kp-border-strong)" strokeWidth="2" strokeDasharray="4 3" />
            <text x="32" y="39" textAnchor="middle" fill="var(--kp-accent)" fontSize="16" fontWeight="900">
              ?
            </text>
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label={animalId ? `${animalId} speed emblem` : 'Unranked animal emblem'}
    >
      <defs>
        <linearGradient id={gradId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--kp-accent)" stopOpacity="0.85" />
          <stop offset="100%" stopColor="var(--kp-accent-pink)" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="var(--kp-bg-subtle)" stroke="var(--kp-border)" strokeWidth="1.5" />
      {renderCreature()}
    </svg>
  );
}
