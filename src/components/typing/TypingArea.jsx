import { useRef, useState, useEffect } from 'react';
import { Play, Keyboard } from 'lucide-react';
import { effectsBus } from '../effects/effectsBus';
import { useMotion } from '../../hooks/useMotion';
import { useApp } from '../../context/AppContext';

const COMBO_SFX_MAP = {
  10: { jp: 'パチッ!', en: 'NICE!' },
  25: { jp: 'ズバッ!', en: 'SHARP!' },
  50: { jp: 'キラッ!', en: 'SPARK!' },
  100: { jp: 'ゴゴゴ!', en: 'OVERDRIVE!' },
};

export function TypingArea({
  passage,
  typedText,
  status,
  onKeyDown,
  onCharacterInput,
  onBackspaceInput,
  onResume,
  preserveWhitespace = false,
  showWhitespace = false,
  compact = false,
}) {
  const inputRef = useRef(null);
  const cardRef = useRef(null);
  const currentCharRef = useRef(null);
  const blindErrRef = useRef(null);
  const blindErrTimerRef = useRef(null);
  const errorCrossRef = useRef(null);
  const errorCrossTimerRef = useRef(null);
  const wordPopRef = useRef(null);
  const wordPopTimerRef = useRef(null);
  const sfxPopRef = useRef(null);
  const sfxPopTimerRef = useRef(null);
  const [isFocused, setIsFocused] = useState(true);
  const motion = useMotion();
  const { settings } = useApp();

  const caretStyle = settings?.caretStyle || 'underline';
  const smoothCaret = settings?.smoothCaret !== false;
  const blindMode = Boolean(settings?.blindMode);
  const showSfxCaptions = settings?.sfxCaptions !== false;
  const textSizePx = Math.max(18, Math.min(36, Number(settings?.typingTextSize) || 26));

  // Focus-mode DOM-ref effects (zero React re-renders per keystroke)
  useEffect(() => {
    return effectsBus.subscribe((event) => {
      if (event.type === 'error') {
        if (blindErrRef.current) {
          blindErrRef.current.dataset.active = 'true';
          blindErrRef.current.style.opacity = '1';
          clearTimeout(blindErrTimerRef.current);
          blindErrTimerRef.current = setTimeout(() => {
            if (blindErrRef.current) {
              blindErrRef.current.dataset.active = 'false';
              blindErrRef.current.style.opacity = '0';
            }
          }, 550);
        }
        if (motion.isFocusEffectAllowed('error-cross') && errorCrossRef.current) {
          errorCrossRef.current.style.opacity = '1';
          errorCrossRef.current.style.transform = 'scale(1.08)';
          clearTimeout(errorCrossTimerRef.current);
          errorCrossTimerRef.current = setTimeout(() => {
            if (errorCrossRef.current) {
              errorCrossRef.current.style.opacity = '0';
              errorCrossRef.current.style.transform = 'scale(0.85)';
            }
          }, 360);
        }
        if (motion.effectiveLevel === 'full' && cardRef.current) {
          cardRef.current.animate(
            [
              { transform: 'translateX(0)' },
              { transform: 'translateX(-2px)' },
              { transform: 'translateX(2px)' },
              { transform: 'translateX(0)' },
            ],
            { duration: 140, easing: 'ease-out' }
          );
        }
      } else if (event.type === 'word-complete') {
        if (motion.isFocusEffectAllowed('word-pop') && wordPopRef.current) {
          const el = wordPopRef.current;
          el.classList.remove('kp-word-pop-active');
          void el.offsetWidth;
          el.classList.add('kp-word-pop-active');
          clearTimeout(wordPopTimerRef.current);
          wordPopTimerRef.current = setTimeout(() => {
            el.classList.remove('kp-word-pop-active');
          }, 260);
        }
      } else if (event.type === 'combo') {
        if (motion.isFocusEffectAllowed('combo-sfx') && sfxPopRef.current) {
          const sfx = COMBO_SFX_MAP[event.combo] || { jp: 'シュッ!', en: `${event.combo}x!` };
          const el = sfxPopRef.current;
          el.textContent = showSfxCaptions ? `${sfx.jp} ${sfx.en}` : sfx.jp;
          el.style.opacity = '1';
          el.style.transform = 'translateY(0) scale(1)';
          clearTimeout(sfxPopTimerRef.current);
          sfxPopTimerRef.current = setTimeout(() => {
            if (sfxPopRef.current) {
              sfxPopRef.current.style.opacity = '0';
              sfxPopRef.current.style.transform = 'translateY(-4px) scale(0.92)';
            }
          }, 950);
        }
      }
    });
  }, [motion, showSfxCaptions]);

  const focusTypingInput = () => {
    inputRef.current?.focus({ preventScroll: true });
  };

  // Keep active character centered in the 3-line typing window during runs
  useEffect(() => {
    if (status === 'running' && currentCharRef.current) {
      currentCharRef.current.scrollIntoView({
        block: compact ? 'center' : 'nearest',
        behavior: smoothCaret ? 'smooth' : 'auto',
      });
    }
  }, [typedText.length, status, compact, smoothCaret]);

  // Fallback for mobile virtual keyboards that emit onChange without printable e.key
  const handleMobileInputChange = (e) => {
    const val = e.target.value;
    if (!val) return;
    const lastChar = val.slice(-1);
    onCharacterInput(lastChar);
    e.target.value = '';
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'Unidentified') return;
    onKeyDown(e);
    if (e.key === 'Backspace' && e.currentTarget.value) {
      e.currentTarget.value = '';
    }
  };

  return (
    <div
      ref={cardRef}
      onClick={focusTypingInput}
      className={`relative rounded-2xl border select-none cursor-text transition-all scroll-mt-24 scroll-mb-48 ${
        compact
          ? 'p-3.5 sm:p-4 flex-1 min-h-[120px] flex flex-col overflow-hidden'
          : 'p-4 sm:p-6'
      }`}
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: isFocused ? 'var(--kp-accent)' : 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      {/* Hidden input for focus management & mobile virtual keyboard support */}
      <input
        ref={inputRef}
        type="text"
        value=""
        onChange={handleMobileInputChange}
        onKeyDown={handleInputKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Typing practice input"
        className="sr-only"
      />

      {/* Passage Header */}
      <div className={`flex items-center justify-between gap-2 pb-2 border-b shrink-0 ${compact ? 'mb-2' : 'mb-3'}`} style={{ borderColor: 'var(--kp-border)' }}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider shrink-0" style={{ color: 'var(--kp-accent)' }}>
            {passage.category}
          </span>
          <span className="text-xs" style={{ color: 'var(--kp-text-soft)' }}>•</span>
          <span className="text-xs font-semibold truncate" style={{ color: 'var(--kp-text-muted)' }}>
            {passage.title}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            ref={sfxPopRef}
            aria-hidden="true"
            style={{
              opacity: 0,
              transform: 'translateY(-4px) scale(0.92)',
              color: 'var(--kp-accent)',
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-accent)',
            }}
            className="text-[11px] font-black px-2 py-0.5 rounded-full border transition-all duration-150 pointer-events-none"
          />
          <span
            ref={wordPopRef}
            aria-hidden="true"
            style={{ opacity: 0, color: 'var(--kp-success)' }}
            className="text-[11px] font-black pointer-events-none"
          >
            ✦
          </span>
          <span
            ref={errorCrossRef}
            aria-hidden="true"
            style={{
              opacity: 0,
              transform: 'scale(0.85)',
              color: 'var(--kp-danger)',
              backgroundColor: 'var(--kp-typing-incorrect-bg)',
            }}
            className="text-[11px] font-black px-1.5 py-0.5 rounded-md transition-all duration-100 pointer-events-none"
          >
            ✕
          </span>
          {blindMode && (
            <span
              ref={blindErrRef}
              data-active="false"
              style={{ opacity: 0, color: 'var(--kp-danger)', backgroundColor: 'var(--kp-typing-incorrect-bg)' }}
              className="text-[11px] font-extrabold px-2 py-0.5 rounded-md transition-opacity duration-150"
            >
              Mismatch
            </span>
          )}
          <span className="text-xs font-mono-typing" style={{ color: 'var(--kp-text-soft)' }}>
            {typedText.length} / {passage.text.length}
          </span>
        </div>
      </div>

      {/* Character-by-character passage display */}
      <div
        className={`font-mono-typing kp-scroll-thin break-words ${
          compact ? 'overflow-y-auto pr-1.5 my-auto' : ''
        } ${preserveWhitespace ? 'whitespace-pre-wrap' : ''}`}
        style={{
          fontSize: `clamp(18px, 4.3vw, ${preserveWhitespace ? Math.max(16, textSizePx - 4) : textSizePx}px)`,
          lineHeight: 1.65,
          letterSpacing: '0.03em',
          wordSpacing: '0.06em',
          maxHeight: compact ? 'calc(1.65em * 3 + 0.75rem)' : undefined,
        }}
        data-typing-layout={compact ? 'three-line' : 'standard'}
        aria-label="Typing passage"
      >
        {passage.text.split('').map((char, index) => {
          const isTyped = index < typedText.length;
          const isCurrent = index === typedText.length;
          const typedChar = typedText[index];
          const isCorrect = isTyped && typedChar === char;
          const isIncorrect = isTyped && typedChar !== char;

          const caretClass =
            caretStyle === 'block'
              ? 'kp-caret-block'
              : caretStyle === 'line'
              ? 'kp-caret-line'
              : 'kp-caret';

          let className = smoothCaret ? 'transition-colors duration-75 ' : '';
          let charStyle;
          if (isTyped && blindMode) {
            className += 'opacity-45';
            charStyle = { color: 'var(--kp-text-soft)' };
          } else if (isCorrect) {
            className += 'font-medium';
            charStyle = { color: 'var(--kp-typing-correct)' };
          } else if (isIncorrect) {
            className += 'rounded-xs underline decoration-wavy decoration-2 font-semibold';
            charStyle = {
              color: 'var(--kp-typing-incorrect)',
              backgroundColor: 'var(--kp-typing-incorrect-bg)',
            };
          } else if (isCurrent) {
            className += `${caretClass}${smoothCaret ? ' kp-caret-smooth' : ''} font-bold px-[1px] rounded-xs`;
            charStyle = caretStyle === 'block' ? undefined : { color: 'var(--kp-text)' };
          } else {
            charStyle = { color: 'color-mix(in srgb, var(--kp-text) 78%, transparent)' };
          }

          let displayChar = char;
          if (char === '\n') {
            displayChar = preserveWhitespace || showWhitespace ? '↵\n' : '\n';
          } else if (char === ' ' && ((!blindMode && isIncorrect) || showWhitespace)) {
            displayChar = '·';
          }

          return (
            <span
              key={index}
              ref={isCurrent ? currentCharRef : undefined}
              style={charStyle}
              className={`${className} ${isCurrent ? 'scroll-mt-24 scroll-mb-48' : ''}`}
            >
              {displayChar}
            </span>
          );
        })}
      </div>

      {/* Focus / Start prompt */}
      {!isFocused && status !== 'paused' && status !== 'completed' && (
        <div
          className="mt-4 inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)' }}
        >
          <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
          Tap here to focus keyboard
        </div>
      )}

      {status === 'idle' && isFocused && (
        <p className="mt-3 text-xs font-medium" style={{ color: 'var(--kp-text-soft)' }}>
          Start typing the highlighted character above — the timer begins on your first keystroke.
        </p>
      )}

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {status === 'paused'
          ? 'Typing session paused. Press Escape or Resume to continue.'
          : status === 'completed'
            ? 'Typing session completed.'
            : !isFocused
              ? 'Typing input unfocused. Activate to type.'
              : ''}
      </div>

      {/* Paused Overlay */}
      {status === 'paused' && (
        <div
          className="absolute inset-0 rounded-2xl backdrop-blur-xs flex flex-col items-center justify-center gap-3 z-10"
          style={{ backgroundColor: 'rgba(15, 12, 26, 0.55)' }}
        >
          <p className="text-white text-lg font-extrabold">Test Paused</p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onResume();
              focusTypingInput();
            }}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer shadow-md"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            Resume Typing
          </button>
        </div>
      )}
    </div>
  );
}
