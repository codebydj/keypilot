import { useRef, useState, useEffect, useLayoutEffect, useMemo } from 'react';
import { Play, Keyboard } from 'lucide-react';
import { effectsBus } from '../effects/effectsBus';
import { useMotion } from '../../hooks/useMotion';
import { useApp } from '../../context/AppContext';
import {
  resolveTypingSizePreset,
  resolveTypingClampFontSize,
  tokenizeTypingPassage,
  computeTopVisibleLine,
} from '../../utils/typingLayout';
import {
  INPUT_SENTINEL,
  isUnreliableKeyDown,
  resolveMobileInputEvent,
  resetInputWithSentinel,
  focusMobileInputElement,
} from '../../utils/mobileInput';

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
  onSequenceInput = null,
  onBackspaceInput = null,
  onEnterInput = null,
  onTabInput = null,
  showTabButton = false,
  onResume,
  preserveWhitespace = false,
  showWhitespace = false,
  compact = false,
}) {
  const inputRef = useRef(null);
  const cardRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const composingTextRef = useRef('');
  const suppressDupInputRef = useRef(null);
  const blindErrRef = useRef(null);
  const blindErrTimerRef = useRef(null);
  const errorCrossRef = useRef(null);
  const errorCrossTimerRef = useRef(null);
  const wordPopRef = useRef(null);
  const wordPopTimerRef = useRef(null);
  const sfxPopRef = useRef(null);
  const sfxPopTimerRef = useRef(null);
  const [isFocused, setIsFocused] = useState(true);
  const [measureNonce, setMeasureNonce] = useState(0);
  const lastSizeSigRef = useRef('');
  const [layoutMetrics, setLayoutMetrics] = useState({
    charToLine: [],
    lineTops: [0],
    totalLines: 1,
    viewportHeightPx: null,
  });

  const motion = useMotion();
  const { settings } = useApp();

  const caretStyle = settings?.caretStyle || 'underline';
  const smoothCaret = settings?.smoothCaret !== false;
  const blindMode = Boolean(settings?.blindMode);
  const showSfxCaptions = settings?.sfxCaptions !== false;
  const sizePreset = resolveTypingSizePreset(settings);
  const fontSizeCss = resolveTypingClampFontSize(sizePreset, preserveWhitespace);
  const smoothMove = smoothCaret && motion.effectiveLevel !== 'off';

  const { hasNoSpaces, tokens } = useMemo(
    () => tokenizeTypingPassage(passage.text, preserveWhitespace),
    [passage.text, preserveWhitespace]
  );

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
        if (
          motion.effectiveLevel === 'full' &&
          cardRef.current &&
          !(typeof window !== 'undefined' && window.innerWidth <= 767)
        ) {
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

  // Recalculate wrapping lines on resize, orientation change, webfont load, and track size changes
  useEffect(() => {
    const vp = viewportRef.current;
    const tr = trackRef.current;
    if (!vp || typeof ResizeObserver === 'undefined') return undefined;
    const bumpIfChanged = () => {
      const w = Math.round(vp.getBoundingClientRect().width);
      const h = tr ? Math.round(tr.scrollHeight) : 0;
      const sig = `${w}x${h}`;
      if (sig !== lastSizeSigRef.current) {
        lastSizeSigRef.current = sig;
        setMeasureNonce((n) => n + 1);
      }
    };
    bumpIfChanged();
    const ro = new ResizeObserver(bumpIfChanged);
    ro.observe(vp);
    if (tr) ro.observe(tr);
    window.addEventListener('orientationchange', bumpIfChanged);
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) setMeasureNonce((n) => n + 1);
      });
    }
    return () => {
      cancelled = true;
      ro.disconnect();
      window.removeEventListener('orientationchange', bumpIfChanged);
    };
  }, []);

  // Measure line breaks once per passage / font / width change (never per keystroke)
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const spans = track.querySelectorAll('[data-ci]');
    if (!spans.length) {
      setLayoutMetrics({
        charToLine: [],
        lineTops: [0],
        totalLines: 1,
        viewportHeightPx: null,
      });
      return;
    }

    const cs = getComputedStyle(track);
    const fontPx = parseFloat(cs.fontSize) || 26;
    const lineHeightPx = parseFloat(cs.lineHeight) || fontPx * 1.65;
    const tolerance = Math.max(6, lineHeightPx * 0.4);

    const lineTops = [];
    const charToLine = new Array(passage.text.length).fill(0);
    for (let i = 0; i < spans.length; i += 1) {
      const sp = spans[i];
      const ci = Number(sp.dataset.ci);
      const top = sp.offsetTop;
      if (
        lineTops.length === 0 ||
        Math.abs(top - lineTops[lineTops.length - 1]) > tolerance
      ) {
        lineTops.push(top);
      }
      if (!Number.isNaN(ci)) {
        charToLine[ci] = lineTops.length - 1;
      }
    }

    const totalLines = Math.max(1, lineTops.length);
    let viewportHeightPx = null;
    if (compact) {
      if (totalLines <= 3) {
        viewportHeightPx = Math.ceil(track.scrollHeight + 4);
      } else {
        viewportHeightPx = Math.ceil(lineTops[3] - lineTops[0]);
      }
    }

    setLayoutMetrics({
      charToLine,
      lineTops,
      totalLines,
      viewportHeightPx,
    });
  }, [passage.id, passage.text, sizePreset, preserveWhitespace, compact, measureNonce]);

  const activeCharIdx =
    passage.text.length > 0 ? Math.min(typedText.length, passage.text.length - 1) : 0;
  const currentLine = layoutMetrics.charToLine[activeCharIdx] ?? 0;
  const topVisibleLine = compact
    ? computeTopVisibleLine(currentLine, layoutMetrics.totalLines, 3)
    : 0;
  const translateYPx = compact
    ? Math.max(0, (layoutMetrics.lineTops[topVisibleLine] ?? 0) - (layoutMetrics.lineTops[0] ?? 0))
    : 0;

  useEffect(() => {
    composingTextRef.current = '';
    resetInputWithSentinel(inputRef.current);
  }, [passage.id, status]);

  const focusTypingInput = () => {
    if (status === 'paused' || status === 'completed') return;
    const isPhone = typeof window !== 'undefined' && window.innerWidth <= 767;
    focusMobileInputElement(inputRef.current, { forceReopen: isPhone });
  };

  const emitInsertedText = (text) => {
    if (!text) return;
    if (onSequenceInput) {
      onSequenceInput(text);
    } else if (onCharacterInput) {
      for (let i = 0; i < text.length; i += 1) {
        onCharacterInput(text[i]);
      }
    }
  };

  // Catch line-breaks or sentinel-less deletions before browser mutates DOM
  const handleBeforeInput = (e) => {
    if (status === 'paused' || status === 'completed') {
      e.preventDefault();
      return;
    }
    const native = e.nativeEvent;
    const inputType = native?.inputType || '';
    const isComposing = Boolean(native?.isComposing);

    if (!isComposing && (inputType === 'insertLineBreak' || inputType === 'insertParagraph')) {
      e.preventDefault();
      if (onEnterInput) onEnterInput();
      else emitInsertedText('\n');
      resetInputWithSentinel(e.currentTarget);
      return;
    }

    if (
      !isComposing &&
      (inputType === 'deleteContentBackward' || inputType === 'deleteWordBackward') &&
      e.currentTarget.value === ''
    ) {
      e.preventDefault();
      onBackspaceInput?.();
      resetInputWithSentinel(e.currentTarget);
    }
  };

  // Primary text-ingestion path for Android/iOS soft keyboards and IME input events
  const handleNativeInput = (e) => {
    const el = e.currentTarget;
    if (status === 'paused' || status === 'completed') {
      composingTextRef.current = '';
      resetInputWithSentinel(el);
      return;
    }

    const native = e.nativeEvent;
    const res = resolveMobileInputEvent({
      rawValue: el.value,
      prevComposingText: composingTextRef.current,
      isComposing: Boolean(native?.isComposing),
      inputType: native?.inputType || '',
    });

    composingTextRef.current = res.nextComposingText;

    const dup = suppressDupInputRef.current;
    if (dup && performance.now() - dup.ts < 30) {
      if (
        (dup.kind === 'Backspace' && res.backspaces > 0 && !res.inserted) ||
        (dup.char && res.inserted === dup.char && res.backspaces === 0)
      ) {
        suppressDupInputRef.current = null;
        if (res.shouldResetSentinel) resetInputWithSentinel(el);
        return;
      }
    }

    for (let i = 0; i < res.backspaces; i += 1) {
      onBackspaceInput?.();
    }
    if (res.inserted) {
      emitInsertedText(res.inserted);
    }

    if (res.shouldResetSentinel) {
      resetInputWithSentinel(el);
    }
  };

  const handleCompositionEnd = (e) => {
    const el = e.currentTarget;
    if (composingTextRef.current.length > 0 || el.value !== INPUT_SENTINEL) {
      handleNativeInput({
        currentTarget: el,
        nativeEvent: {
          isComposing: false,
          inputType: 'insertFromComposition',
        },
      });
    }
  };

  const handleInputKeyDown = (e) => {
    if (isUnreliableKeyDown(e)) return;
    if (!e.ctrlKey && !e.metaKey && !e.altKey && status !== 'paused' && status !== 'completed') {
      if (e.key === 'Backspace') {
        suppressDupInputRef.current = { ts: performance.now(), kind: 'Backspace', char: null };
      } else if (e.key.length === 1) {
        suppressDupInputRef.current = { ts: performance.now(), kind: 'char', char: e.key };
      }
      queueMicrotask(() => {
        suppressDupInputRef.current = null;
      });
    }
    onKeyDown(e);
    if (e.key === 'Backspace') {
      resetInputWithSentinel(e.currentTarget);
    }
  };

  const caretClass =
    caretStyle === 'block'
      ? 'kp-caret-block'
      : caretStyle === 'line'
      ? 'kp-caret-line'
      : 'kp-caret';

  const renderCharSpan = (char, index) => {
    const isTyped = index < typedText.length;
    const isCurrent = index === typedText.length;
    const typedChar = typedText[index];
    const isCorrect = isTyped && typedChar === char;
    const isIncorrect = isTyped && typedChar !== char;

    let className = smoothCaret ? 'transition-colors duration-75 ' : '';
    let charStyle;
    if (isTyped && blindMode) {
      className += 'opacity-45';
      charStyle = { color: 'var(--kp-text-soft)' };
    } else if (isCorrect) {
      className += 'font-medium';
      charStyle = { color: 'var(--kp-typing-correct)', opacity: 0.72 };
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
      charStyle = { color: 'color-mix(in srgb, var(--kp-text) 82%, transparent)' };
    }

    let displayChar = char;
    let extraCharStyle = null;
    if (char === '\n') {
      displayChar = preserveWhitespace || showWhitespace ? '↵\n' : '\n';
    } else if (char === '\t') {
      displayChar = preserveWhitespace || showWhitespace ? '⇥' : '\t';
      extraCharStyle = { paddingInline: '0.14em', marginRight: '0.18em' };
    } else if (char === ' ' && ((!blindMode && isIncorrect) || showWhitespace)) {
      displayChar = '·';
    }

    return (
      <span
        key={index}
        data-ci={index}
        style={extraCharStyle ? { ...charStyle, ...extraCharStyle } : charStyle}
        className={className}
      >
        {displayChar}
      </span>
    );
  };

  const isSingleLineCentered = compact && layoutMetrics.totalLines <= 1 && !preserveWhitespace;

  return (
    <div
      ref={cardRef}
      onClick={focusTypingInput}
      className={`relative rounded-2xl border select-none cursor-text transition-colors ${
        compact ? 'p-3.5 md:p-5 flex flex-col overflow-hidden' : 'p-4 sm:p-6'
      }`}
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: isFocused ? 'var(--kp-accent)' : 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      {/* Hidden 16px+ input for reliable Android/iOS soft-keyboard & desktop typing */}
      <input
        ref={inputRef}
        type="text"
        inputMode="text"
        enterKeyHint={preserveWhitespace ? 'enter' : 'next'}
        onBeforeInput={handleBeforeInput}
        onInput={handleNativeInput}
        onCompositionEnd={handleCompositionEnd}
        onKeyDown={handleInputKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        readOnly={status === 'paused' || status === 'completed'}
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label="Typing practice input"
        style={{
          position: 'absolute',
          top: '50%',
          left: 0,
          width: '1px',
          height: '16px',
          fontSize: '16px',
          lineHeight: '16px',
          opacity: 0,
          padding: 0,
          margin: 0,
          border: 0,
          background: 'transparent',
          color: 'transparent',
          caretColor: 'transparent',
          pointerEvents: 'none',
        }}
      />

      {/* Passage Header (hidden on mobile during typing so only text is emphasized) */}
      <div
        className={`${compact ? 'hidden md:flex' : 'flex'} items-center justify-between gap-2 pb-2 border-b shrink-0 ${
          compact ? 'mb-2.5' : 'mb-3'
        }`}
        style={{ borderColor: 'var(--kp-border)' }}
      >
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

      {/* 3-line clipped viewport (no scrollbar, smooth upward shift on line 2+) */}
      <div
        ref={viewportRef}
        className={compact ? 'overflow-hidden relative w-full' : 'w-full'}
        style={
          compact && layoutMetrics.viewportHeightPx
            ? { height: `${layoutMetrics.viewportHeightPx}px` }
            : undefined
        }
      >
        <div
          ref={trackRef}
          className={`font-mono-typing ${
            isSingleLineCentered ? 'text-center' : 'text-left'
          } ${preserveWhitespace ? 'whitespace-pre-wrap' : ''}`}
          style={{
            fontSize: fontSizeCss,
            lineHeight: 1.65,
            letterSpacing: '0.03em',
            wordSpacing: '0.04em',
            transform: compact ? `translateY(-${translateYPx}px)` : undefined,
            transition: compact && smoothMove ? 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
            willChange: compact ? 'transform' : undefined,
          }}
          data-typing-layout={compact ? 'three-line' : 'standard'}
          data-typing-size={sizePreset}
          data-nospace-grouped={hasNoSpaces ? 'true' : 'false'}
          data-top-line={topVisibleLine}
          data-total-lines={layoutMetrics.totalLines}
          aria-label="Typing passage"
        >
          {tokens.map((tok) => {
            if (tok.kind === 'nospace-group') {
              return (
                <span
                  key={tok.start}
                  data-nospace-gap={tok.gapAfter ? 'true' : undefined}
                  style={{
                    display: 'inline-block',
                    whiteSpace: 'nowrap',
                    marginRight: tok.gapAfter ? '0.48em' : 0,
                  }}
                >
                  {tok.text.split('').map((ch, offset) => renderCharSpan(ch, tok.start + offset))}
                </span>
              );
            }
            if (tok.kind === 'word') {
              return (
                <span
                  key={tok.start}
                  style={
                    tok.allowEmergencyBreak
                      ? { display: 'inline', overflowWrap: 'anywhere' }
                      : { display: 'inline-block', whiteSpace: preserveWhitespace ? 'nowrap' : 'pre' }
                  }
                >
                  {tok.text.split('').map((ch, offset) => renderCharSpan(ch, tok.start + offset))}
                </span>
              );
            }
            if (tok.kind === 'space' || tok.kind === 'char') {
              return renderCharSpan(tok.text, tok.start);
            }
            return null;
          })}
        </div>
      </div>

      {/* On-screen Tab key for phones on Tab/code stages */}
      {compact && showTabButton && onTabInput && status !== 'paused' && status !== 'completed' && (
        <div className="md:hidden mt-2.5 pt-2 border-t flex items-center justify-between gap-2 shrink-0" style={{ borderColor: 'var(--kp-border)' }}>
          <span className="text-[11px] font-medium" style={{ color: 'var(--kp-text-soft)' }}>
            Phone keyboard has no Tab key
          </span>
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              onTabInput();
              focusTypingInput();
            }}
            data-testid="mobile-tab-btn"
            className="min-h-11 px-4 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-accent)',
              color: 'var(--kp-accent)',
            }}
          >
            <span className="font-mono-typing">Tab ⇥</span>
          </button>
        </div>
      )}

      {/* Focus / Start prompt */}
      {!isFocused && status !== 'paused' && status !== 'completed' && (
        <div
          className={`${compact ? 'hidden md:inline-flex' : 'inline-flex'} mt-2.5 items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg self-center`}
          style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)' }}
        >
          <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
          Tap here to focus keyboard
        </div>
      )}

      {!isFocused && compact && status !== 'paused' && status !== 'completed' && (
        <div
          className="md:hidden absolute bottom-1.5 right-2.5 pointer-events-none inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md border"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-accent)',
          }}
        >
          <Keyboard className="w-3 h-3" aria-hidden="true" />
          Tap text to open keyboard
        </div>
      )}

      {status === 'idle' && isFocused && (
        <p
          className={`${compact ? 'hidden md:block' : ''} mt-2.5 text-xs font-medium ${isSingleLineCentered ? 'text-center' : ''}`}
          style={{ color: 'var(--kp-text-soft)' }}
        >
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
            Resume
          </button>
        </div>
      )}
    </div>
  );
}
