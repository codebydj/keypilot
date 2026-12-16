import { Sparkles } from 'lucide-react';
import { Art } from '../art/Art';
import { AnimeMascot } from '../common/AnimeMascot';
import { useApp } from '../../context/AppContext';
import { useMotion } from '../../hooks/useMotion';
import {
  resolveCharacterArt,
  buildCharacterAltText,
} from '../../data/companion/companionAssets';

const SIZE_TO_PX = {
  xs: 64,
  sm: 88,
  md: 120,
  lg: 156,
  xl: 196,
};

export function resolveCharacterHeightPx(size) {
  if (typeof size === 'number' && Number.isFinite(size) && size > 0) {
    return size;
  }
  return SIZE_TO_PX[size] || SIZE_TO_PX.md;
}

const ANIMATION_CLASS_MAP = {
  breathe: 'kp-char-breathe kp-char-hover',
  float: 'kp-char-float kp-char-hover',
  think: 'kp-char-think kp-char-hover',
  celebrate: 'kp-char-celebrate',
  hover: 'kp-char-hover',
  enter: 'kp-char-enter',
  none: '',
};

export function resolveCharacterAnimationClass(animate, expression, { isFocusMode = false, effectiveLevel = 'full' } = {}) {
  if (!animate || animate === 'none' || isFocusMode) return '';
  if (effectiveLevel === 'off') return '';
  if (effectiveLevel === 'reduced') {
    return animate === 'celebrate' || animate === 'enter' ? 'kp-char-enter' : '';
  }
  if (animate === 'auto') {
    if (expression === 'celebrate' || expression === 'surprised') return ANIMATION_CLASS_MAP.celebrate;
    if (expression === 'thinking' || expression === 'focused' || expression === 'alert') return ANIMATION_CLASS_MAP.think;
    if (expression === 'cheer' || expression === 'happy') return ANIMATION_CLASS_MAP.float;
    return ANIMATION_CLASS_MAP.breathe;
  }
  return ANIMATION_CLASS_MAP[animate] || '';
}

export function CharacterDisplay({
  character = 'hana',
  expression = 'idle',
  artId = null,
  size = 'md',
  variant = 'auto',
  animate = 'none', // 'none' | 'auto' | 'breathe' | 'float' | 'think' | 'celebrate' | 'hover' | 'enter'
  priority = false,
  decorative = false,
  alt,
  fallback = null,
  framed = false,
  className = '',
  imgClassName = '',
}) {
  const { isFocusMode } = useApp();
  const motion = useMotion();
  const heightPx = resolveCharacterHeightPx(size);
  const resolved = resolveCharacterArt({ character, expression, artId });
  const motionClass = resolveCharacterAnimationClass(animate, expression, {
    isFocusMode,
    effectiveLevel:
      motion?.allowCompanionMotion === false ? 'off' : motion?.effectiveLevel || 'full',
  });

  if (!resolved.available || !resolved.entry) {
    if (fallback !== null) return fallback;
    if (character === 'hana') {
      return (
        <AnimeMascot
          size={Math.min(heightPx, 104)}
          expression={resolved.fallbackSvgExpression}
          className={className}
        />
      );
    }
    if (decorative) return null;
    return (
      <div
        role="img"
        aria-label={alt || buildCharacterAltText({ character, expression })}
        className={`inline-flex items-center justify-center rounded-2xl border shrink-0 ${className}`}
        style={{
          width: heightPx,
          height: heightPx,
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
          color: 'var(--kp-accent)',
        }}
      >
        <Sparkles className="w-5 h-5" aria-hidden="true" />
      </div>
    );
  }

  const chosenVariant =
    variant === 'auto'
      ? heightPx <= 96 && resolved.entry.thumbSrc
        ? 'thumb'
        : 'main'
      : variant;

  const resolvedAlt = decorative
    ? ''
    : alt ?? buildCharacterAltText({ character, expression, entry: resolved.entry });

  const artEl = (
    <Art
      id={resolved.id}
      variant={chosenVariant}
      alt={resolvedAlt}
      decorative={decorative}
      priority={priority}
      fallbackSize={Math.min(heightPx, 96)}
      fallbackPlaceholder={fallback}
      style={{ height: heightPx, width: 'auto', maxWidth: '100%' }}
      className={`object-contain select-none shrink-0 ${motionClass} ${imgClassName}`}
    />
  );

  const displayClass = /\bhidden\b/.test(className) ? '' : 'inline-flex';

  if (!framed) {
    return (
      <div
        className={`${displayClass} items-end justify-center shrink-0 overflow-hidden ${className}`}
        style={{ height: heightPx }}
      >
        {artEl}
      </div>
    );
  }

  return (
    <div
      className={`${displayClass} items-end justify-center rounded-2xl border px-1.5 pt-1 shrink-0 overflow-hidden ${className}`}
      style={{
        height: heightPx,
        backgroundColor: 'var(--kp-bg-subtle)',
        borderColor: 'var(--kp-border)',
      }}
    >
      {artEl}
    </div>
  );
}

export default CharacterDisplay;
