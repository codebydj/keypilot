import { HelpCircle, Sparkles, AlertTriangle, PartyPopper, BookOpen, Flame } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const MANGA_BUBBLE_VARIANTS = [
  'speech',
  'thought',
  'question',
  'motivation',
  'surprise',
  'warning',
  'celebration',
  'teaching',
];

const VARIANT_META = {
  speech: { isThought: false, borderColor: 'var(--kp-accent)', accent: 'var(--kp-accent)', Icon: null },
  thought: { isThought: true, borderColor: 'var(--kp-border-strong)', accent: 'var(--kp-text-muted)', Icon: null },
  question: { isThought: true, borderColor: 'var(--kp-accent-blue)', accent: 'var(--kp-accent-blue)', Icon: HelpCircle },
  motivation: { isThought: false, borderColor: 'var(--kp-accent)', accent: 'var(--kp-accent)', Icon: Flame },
  surprise: { isThought: false, borderColor: 'var(--kp-accent-pink)', accent: 'var(--kp-accent-pink)', Icon: Sparkles },
  warning: { isThought: false, borderColor: 'var(--kp-warn)', accent: 'var(--kp-warn)', Icon: AlertTriangle },
  celebration: { isThought: false, borderColor: 'var(--kp-success)', accent: 'var(--kp-success)', Icon: PartyPopper },
  teaching: { isThought: false, borderColor: 'var(--kp-accent-blue)', accent: 'var(--kp-accent-blue)', Icon: BookOpen },
};

/**
 * Manga / anime style contextual bubble positioned near a companion.
 * Supports: speech, thought, question, motivation, surprise, warning, celebration, teaching.
 * Suppressed automatically during Focus Mode typing or when showCompanionBubbles === false.
 */
export function MangaBubble({
  children,
  variant = 'speech',
  tailPosition = 'right', // 'left' | 'right' | 'top' | 'bottom'
  speaker = null,
  badge = null,
  compact = false,
  forceVisible = false,
  className = '',
}) {
  const { settings, isFocusMode } = useApp();
  if ((isFocusMode || settings?.showCompanionBubbles === false) && !forceVisible) {
    return null;
  }

  if (!children) return null;

  const meta = VARIANT_META[variant] || VARIANT_META.speech;
  const isThought = meta.isThought;
  const VariantIcon = meta.Icon;

  return (
    <div
      className={`relative min-w-0 max-w-full flex flex-col ${className}`}
      data-bubble-variant={variant}
      data-tail-position={tailPosition}
    >
      <div
        className={`relative border-2 ${
          isThought ? 'rounded-3xl border-dashed' : 'rounded-2xl'
        } ${compact ? 'px-3 py-2' : 'px-3.5 py-2.5'}`}
        style={{
          backgroundColor: 'var(--kp-glass-bg-strong)',
          borderColor: meta.borderColor,
          boxShadow: 'var(--kp-shadow)',
          color: 'var(--kp-text)',
        }}
      >
        {(speaker || badge || VariantIcon) && (
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            {VariantIcon && (
              <VariantIcon
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: meta.accent }}
                aria-hidden="true"
              />
            )}
            {speaker && (
              <span
                className="text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: meta.accent }}
              >
                {speaker}
              </span>
            )}
            {badge && (
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text-muted)',
                }}
              >
                {badge}
              </span>
            )}
          </div>
        )}

        <div
          className={`${compact ? 'text-xs' : 'text-xs sm:text-sm'} font-bold leading-snug break-words`}
          style={{ color: 'var(--kp-text)' }}
        >
          {children}
        </div>
      </div>

      {/* Speech-style Pointer Tail */}
      {!isThought && tailPosition === 'top' && (
        <svg
          aria-hidden="true"
          width="16"
          height="11"
          viewBox="0 0 16 11"
          className="mx-auto block order-first -mb-[2px] relative z-10 pointer-events-none"
        >
          <path
            d="M1 11 L8 1 L15 11 Z"
            fill="var(--kp-glass-bg-strong)"
            stroke={meta.borderColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="2" y="9" width="12" height="2" fill="var(--kp-glass-bg-strong)" />
        </svg>
      )}

      {!isThought && tailPosition === 'right' && (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 14 14"
          className="hidden sm:block absolute -right-3 top-1/2 -translate-y-1/2 pointer-events-none"
        >
          <path
            d="M0 1 L13 7 L0 13 Z"
            fill="var(--kp-glass-bg-strong)"
            stroke={meta.borderColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="0" y="2" width="2" height="10" fill="var(--kp-glass-bg-strong)" />
        </svg>
      )}

      {!isThought && tailPosition === 'left' && (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 14 14"
          className="hidden sm:block absolute -left-3 top-1/2 -translate-y-1/2 pointer-events-none"
        >
          <path
            d="M14 1 L1 7 L14 13 Z"
            fill="var(--kp-glass-bg-strong)"
            stroke={meta.borderColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="12" y="2" width="2" height="10" fill="var(--kp-glass-bg-strong)" />
        </svg>
      )}

      {!isThought && tailPosition === 'bottom' && (
        <svg
          aria-hidden="true"
          width="16"
          height="11"
          viewBox="0 0 16 11"
          className="mx-auto block -mt-[2px] pointer-events-none"
        >
          <path
            d="M1 0 L8 10 L15 0 Z"
            fill="var(--kp-glass-bg-strong)"
            stroke={meta.borderColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="2" y="0" width="12" height="2" fill="var(--kp-glass-bg-strong)" />
        </svg>
      )}

      {/* Thought / Question Dot Trail */}
      {isThought && (tailPosition === 'left' || tailPosition === 'right') && (
        <div
          aria-hidden="true"
          className={`hidden sm:flex items-center gap-1 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
            tailPosition === 'right' ? '-right-5 flex-row' : '-left-5 flex-row-reverse'
          }`}
        >
          <span
            className="w-2.5 h-2.5 rounded-full border-2"
            style={{
              backgroundColor: 'var(--kp-glass-bg-strong)',
              borderColor: meta.borderColor,
            }}
          />
          <span
            className="w-1.5 h-1.5 rounded-full border"
            style={{
              backgroundColor: 'var(--kp-glass-bg-strong)',
              borderColor: meta.borderColor,
            }}
          />
        </div>
      )}

      {isThought && tailPosition === 'top' && (
        <div
          aria-hidden="true"
          className="flex flex-col-reverse items-center gap-0.5 mb-1 order-first pointer-events-none"
        >
          <span
            className="w-2.5 h-2.5 rounded-full border-2"
            style={{
              backgroundColor: 'var(--kp-glass-bg-strong)',
              borderColor: meta.borderColor,
            }}
          />
          <span
            className="w-1.5 h-1.5 rounded-full border"
            style={{
              backgroundColor: 'var(--kp-glass-bg-strong)',
              borderColor: meta.borderColor,
            }}
          />
        </div>
      )}

      {isThought && tailPosition === 'bottom' && (
        <div
          aria-hidden="true"
          className="flex flex-col items-center gap-0.5 mt-1 pointer-events-none"
        >
          <span
            className="w-2.5 h-2.5 rounded-full border-2"
            style={{
              backgroundColor: 'var(--kp-glass-bg-strong)',
              borderColor: meta.borderColor,
            }}
          />
          <span
            className="w-1.5 h-1.5 rounded-full border"
            style={{
              backgroundColor: 'var(--kp-glass-bg-strong)',
              borderColor: meta.borderColor,
            }}
          />
        </div>
      )}
    </div>
  );
}

export default MangaBubble;
