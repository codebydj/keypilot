import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function AnimeMascot({ size = 84, expression = 'idle', className = '' }) {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();

  const wingGradId = `kpWing_${uid}`;
  const hairGradId = `kpHair_${uid}`;
  const keyGradId = `kpKey_${uid}`;

  const renderEyes = () => {
    if (expression === 'sleepy') {
      return (
        <>
          <path d="M46 55Q50 58 54 55" stroke="var(--kp-text)" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M66 55Q70 58 74 55" stroke="var(--kp-text)" strokeWidth="2.2" strokeLinecap="round" />
          <text x="86" y="34" fill="var(--kp-accent)" fontSize="9" fontWeight="800">
            z
          </text>
          <text x="92" y="26" fill="var(--kp-accent-pink)" fontSize="7" fontWeight="800">
            z
          </text>
        </>
      );
    }

    if (expression === 'cheer' || expression === 'celebrate') {
      return (
        <>
          <path d="M46 56C48 51.5 52 51.5 54 56" stroke="var(--kp-text)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M66 56C68 51.5 72 51.5 74 56" stroke="var(--kp-text)" strokeWidth="2.4" strokeLinecap="round" />
          {expression === 'celebrate' && (
            <>
              <circle cx="30" cy="30" r="2.2" fill="var(--kp-warn)" />
              <circle cx="90" cy="28" r="2.5" fill="var(--kp-accent-pink)" />
            </>
          )}
        </>
      );
    }

    if (expression === 'surprised') {
      return (
        <>
          <circle cx="50" cy="54.5" r="4.2" fill="var(--kp-text)" />
          <circle cx="51.2" cy="53" r="1.5" fill="var(--kp-bg-elevated)" />
          <circle cx="70" cy="54.5" r="4.2" fill="var(--kp-text)" />
          <circle cx="71.2" cy="53" r="1.5" fill="var(--kp-bg-elevated)" />
        </>
      );
    }

    const blinkClass =
      expression === 'idle' && !prefersReducedMotion ? 'kp-hana-eye-blink' : '';

    return (
      <g className={blinkClass}>
        <ellipse cx="50" cy="55" rx="3.4" ry="4.4" fill="var(--kp-text)" />
        <circle cx="51" cy="53.5" r="1.3" fill="var(--kp-bg-elevated)" />
        <ellipse cx="70" cy="55" rx="3.4" ry="4.4" fill="var(--kp-text)" />
        <circle cx="71" cy="53.5" r="1.3" fill="var(--kp-bg-elevated)" />
        {expression === 'focused' && (
          <>
            <path d="M45.5 48.5L54 50.5" stroke="var(--kp-accent)" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M74.5 48.5L66 50.5" stroke="var(--kp-accent)" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        {expression === 'worried' && (
          <>
            <path d="M46 50L53.5 48" stroke="var(--kp-accent)" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M74 50L66.5 48" stroke="var(--kp-accent)" strokeWidth="1.8" strokeLinecap="round" />
            <path
              d="M82 44C84 47 84 50 82 51C80 50 80 47 82 44Z"
              fill="var(--kp-accent-blue)"
              opacity="0.85"
            />
          </>
        )}
      </g>
    );
  };

  const renderMouth = () => {
    if (expression === 'celebrate' || expression === 'cheer') {
      return (
        <path
          d="M54 62C56.5 67 63.5 67 66 62Z"
          fill="var(--kp-accent-pink)"
          stroke="var(--kp-accent)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      );
    }
    if (expression === 'surprised') {
      return <circle cx="60" cy="64" r="2.6" fill="var(--kp-accent-pink)" />;
    }
    if (expression === 'worried') {
      return (
        <path
          d="M56 64.5C58 62.5 62 62.5 64 64.5"
          stroke="var(--kp-accent)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      );
    }
    if (expression === 'focused') {
      return (
        <path
          d="M56.5 63.5H63.5"
          stroke="var(--kp-accent)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      );
    }
    return (
      <path
        d="M56 63C58 65.5 62 65.5 64 63"
        stroke="var(--kp-accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    );
  };

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
      className={`inline-flex items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={wingGradId} x1="10" y1="20" x2="110" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--kp-accent-pink)" />
            <stop offset="50%" stopColor="var(--kp-accent)" />
            <stop offset="100%" stopColor="var(--kp-accent-blue)" />
          </linearGradient>
          <linearGradient id={hairGradId} x1="30" y1="18" x2="90" y2="95" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--kp-accent)" />
            <stop offset="100%" stopColor="var(--kp-accent-blue)" />
          </linearGradient>
          <linearGradient id={keyGradId} x1="28" y1="74" x2="92" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--kp-bg-elevated)" />
            <stop offset="100%" stopColor="var(--kp-bg-subtle)" />
          </linearGradient>
        </defs>

        <circle cx="60" cy="58" r="50" fill={`url(#${wingGradId})`} opacity="0.18" />

        <path d="M22 52C12 44 10 32 18 26C25 32 28 40 28 50Z" fill={`url(#${wingGradId})`} opacity="0.92" />
        <path d="M98 52C108 44 110 32 102 26C95 32 92 40 92 50Z" fill={`url(#${wingGradId})`} opacity="0.92" />

        <path
          d="M32 52C32 30 45 20 60 20C75 20 88 30 88 52V68C88 72 84 74 80 72L76 62H44L40 72C36 74 32 72 32 68V52Z"
          fill={`url(#${hairGradId})`}
        />

        <rect
          x="38"
          y="36"
          width="44"
          height="40"
          rx="20"
          fill="var(--kp-bg-elevated)"
          stroke="var(--kp-border-strong)"
          strokeWidth="1.5"
        />

        <path
          d="M36 46C40 34 50 29 60 29C70 29 80 34 84 46C77 41 71 40 65 44C62 39 58 39 55 44C49 40 43 41 36 46Z"
          fill={`url(#${hairGradId})`}
        />

        {renderEyes()}

        <ellipse cx="43.5" cy="61" rx="3.5" ry="1.8" fill="var(--kp-accent-pink)" opacity="0.45" />
        <ellipse cx="76.5" cy="61" rx="3.5" ry="1.8" fill="var(--kp-accent-pink)" opacity="0.45" />

        {renderMouth()}

        <rect
          x="32"
          y="78"
          width="56"
          height="26"
          rx="8"
          fill={`url(#${keyGradId})`}
          stroke={`url(#${wingGradId})`}
          strokeWidth="2"
        />
        <text
          x="60"
          y="95"
          textAnchor="middle"
          fill="var(--kp-accent)"
          fontSize="11"
          fontWeight="800"
          fontFamily="JetBrains Mono, monospace"
        >
          KP
        </text>
      </svg>
    </motion.div>
  );
}
