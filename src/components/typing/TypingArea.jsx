import { useRef, useState, useEffect } from 'react';
import { Play, Keyboard } from 'lucide-react';
import { effectsBus } from '../effects/effectsBus';
import { useVisualEffects } from '../../hooks/useVisualEffects';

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
}) {
  const inputRef = useRef(null);
  const cardRef = useRef(null);
  const currentCharRef = useRef(null);
  const [isFocused, setIsFocused] = useState(true);
  const { effectiveLevel } = useVisualEffects();

  // Subtle non-blocking error pulse via WAAPI (zero React re-renders per keystroke)
  useEffect(() => {
    if (effectiveLevel !== 'full') return undefined;
    return effectsBus.subscribe((event) => {
      if (event.type !== 'error' || !cardRef.current) return;
      cardRef.current.animate(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-2px)' },
          { transform: 'translateX(2px)' },
          { transform: 'translateX(0)' },
        ],
        { duration: 140, easing: 'ease-out' }
      );
    });
  }, [effectiveLevel]);

  const focusTypingInput = () => {
    inputRef.current?.focus({ preventScroll: true });
  };

  // Keep active character scrolled clear of mobile virtual keyboards
  useEffect(() => {
    if (status === 'running' && currentCharRef.current) {
      currentCharRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [typedText.length, status]);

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
      className="relative rounded-2xl border p-4 sm:p-6 select-none cursor-text transition-all scroll-mt-24 scroll-mb-48"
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
      <div className="flex items-center justify-between gap-2 mb-3 pb-2.5 border-b" style={{ borderColor: 'var(--kp-border)' }}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider shrink-0" style={{ color: 'var(--kp-accent)' }}>
            {passage.category}
          </span>
          <span className="text-xs" style={{ color: 'var(--kp-text-soft)' }}>•</span>
          <span className="text-xs font-semibold truncate" style={{ color: 'var(--kp-text-muted)' }}>
            {passage.title}
          </span>
        </div>
        <span className="text-xs font-mono-typing shrink-0" style={{ color: 'var(--kp-text-soft)' }}>
          {typedText.length} / {passage.text.length}
        </span>
      </div>

      {/* Character-by-character passage display */}
      <div
        className={`font-mono-typing leading-relaxed tracking-wide break-words ${
          preserveWhitespace
            ? 'whitespace-pre-wrap text-lg sm:text-xl md:text-2xl'
            : 'text-2xl md:text-3xl'
        }`}
        aria-label="Typing passage"
      >
        {passage.text.split('').map((char, index) => {
          const isTyped = index < typedText.length;
          const isCurrent = index === typedText.length;
          const typedChar = typedText[index];
          const isCorrect = isTyped && typedChar === char;
          const isIncorrect = isTyped && typedChar !== char;

          let className = 'transition-colors duration-75 ';
          let charStyle;
          if (isCorrect) {
            charStyle = { color: 'var(--kp-typing-correct)' };
          } else if (isIncorrect) {
            className += 'rounded-xs underline decoration-wavy decoration-2';
            charStyle = {
              color: 'var(--kp-typing-incorrect)',
              backgroundColor: 'var(--kp-typing-incorrect-bg)',
            };
          } else if (isCurrent) {
            className += 'kp-caret font-semibold';
          } else {
            className += 'opacity-65';
          }

          let displayChar = char;
          if (char === '\n') {
            displayChar = preserveWhitespace || showWhitespace ? '↵\n' : '\n';
          } else if (char === ' ' && (isIncorrect || showWhitespace)) {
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
