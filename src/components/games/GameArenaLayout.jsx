import { useRef, useState, useEffect, useCallback } from 'react';
import { Keyboard, Play } from 'lucide-react';
import { PracticeLayout } from '../layout/PracticeLayout';
import { HanaPanelCompact } from '../companion/HanaPanel';
import { VirtualKeyboard } from '../keyboard/VirtualKeyboard';
import { useApp } from '../../context/AppContext';
import {
  INPUT_SENTINEL,
  isUnreliableKeyDown,
  resolveMobileInputEvent,
  resetInputWithSentinel,
  focusMobileInputElement,
} from '../../utils/mobileInput';

/**
 * Shared accessible Focus-Mode container for KeyPilot interactive arcade games.
 * Handles desktop keydown + mobile hidden input without duplicate keystrokes,
 * auto-pauses when the browser tab loses visibility, and honors PracticeLayout rules.
 */
export function GameArenaLayout({
  title,
  badgeLabel,
  timerText,
  progressPct,
  status, // 'idle' | 'running' | 'paused' | 'completed'
  onExit,
  onPause,
  onResume,
  onRestart,
  onCharacter,
  onBackspace,
  accuracyPct = null,
  stats = [],
  nextChar = null,
  upcomingChar = null,
  companionExpression = 'focused',
  companionMessage = '',
  arenaHint = 'Click or tap anywhere here and start typing to launch!',
  children,
}) {
  const { settings } = useApp();
  const inputRef = useRef(null);
  const composingTextRef = useRef('');
  const suppressDupInputRef = useRef(null);
  const [isFocused, setIsFocused] = useState(true);

  const focusInput = useCallback((forceReopen = false) => {
    if (status === 'paused' || status === 'completed') return;
    focusMobileInputElement(inputRef.current, { forceReopen });
  }, [status]);

  useEffect(() => {
    composingTextRef.current = '';
    resetInputWithSentinel(inputRef.current);
    if (status === 'running' || status === 'idle') {
      focusInput(false);
    }
  }, [status, focusInput]);

  // Pause safely when switching tabs or minimizing window while running
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && status === 'running') {
        onPause?.();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [status, onPause]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' || e.ctrlKey || eventHasModifiers(e)) return;
    if (isUnreliableKeyDown(e)) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      suppressDupInputRef.current = { ts: performance.now(), kind: 'Backspace', char: null };
      queueMicrotask(() => { suppressDupInputRef.current = null; });
      resetInputWithSentinel(e.currentTarget);
      if (status === 'paused') return;
      onBackspace?.();
      return;
    }

    if (e.key.length === 1) {
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      suppressDupInputRef.current = { ts: performance.now(), kind: 'char', char: e.key };
      queueMicrotask(() => { suppressDupInputRef.current = null; });
      if (status === 'paused') return;
      onCharacter?.(e.key);
    }
  };

  function eventHasModifiers(e) {
    return Boolean(e.ctrlKey || e.metaKey || e.altKey);
  }

  const handleBeforeInput = (e) => {
    if (status === 'paused' || status === 'completed') {
      e.preventDefault();
      return;
    }
    const native = e.nativeEvent;
    if (
      !native?.isComposing &&
      (native?.inputType === 'deleteContentBackward' || native?.inputType === 'deleteWordBackward') &&
      e.currentTarget.value === ''
    ) {
      e.preventDefault();
      onBackspace?.();
      resetInputWithSentinel(e.currentTarget);
    }
  };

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
      onBackspace?.();
    }
    if (res.inserted) {
      for (let i = 0; i < res.inserted.length; i += 1) {
        onCharacter?.(res.inserted[i]);
      }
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
        nativeEvent: { isComposing: false, inputType: 'insertFromComposition' },
      });
    }
  };

  const derivedAccuracyPct = (() => {
    if (typeof accuracyPct === 'number') return accuracyPct;
    const accStat = stats.find((s) => /acc/i.test(String(s.label || '')));
    if (!accStat) return null;
    const parsed = Number.parseInt(String(accStat.value).replace(/[^0-9]/g, ''), 10);
    return Number.isFinite(parsed) ? parsed : null;
  })();

  const statsRow = (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border px-3 py-1.5 flex items-center justify-between"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              {item.label}
            </span>
            <span
              className="text-sm sm:text-base font-extrabold font-mono-typing truncate"
              style={{ color: item.accent ? 'var(--kp-accent)' : undefined }}
            >
              {item.value}
            </span>
          </div>
        ))}
      </div>
      <progress
        className="kp-progress"
        value={progressPct ?? 0}
        max={100}
        aria-valuenow={progressPct ?? 0}
        aria-label="Game progress"
      />
    </div>
  );

  const bottomDock = (
    <div className="space-y-1.5">
      <VirtualKeyboard
        nextChar={nextChar}
        upcomingChar={upcomingChar}
        showFingerColors={settings.showFingerHints}
        respectDisplaySetting
        compact
        showMergedFingerGuide
      />
      {companionMessage && (
        <div className="hidden [@media(min-height:820px)]:block">
          <HanaPanelCompact expression={companionExpression} message={companionMessage} />
        </div>
      )}
    </div>
  );

  return (
    <PracticeLayout
      title={title}
      badgeLabel={badgeLabel}
      timerText={timerText}
      progressPct={progressPct}
      accuracyPct={derivedAccuracyPct}
      status={status}
      isInProgress={status === 'running' || status === 'paused'}
      onExit={onExit}
      onPause={onPause}
      onResume={() => {
        onResume?.();
        setTimeout(focusInput, 30);
      }}
      onRestart={() => {
        onRestart?.();
        setTimeout(focusInput, 30);
      }}
      statsRow={statsRow}
      bottomDock={bottomDock}
    >
      <div
        onClick={() => focusInput(typeof window !== 'undefined' && window.innerWidth <= 767)}
        className="relative rounded-2xl border p-3 sm:p-4 flex-1 min-h-0 flex flex-col justify-between gap-2.5 select-none cursor-text overflow-y-auto"
        style={{
          backgroundColor: 'var(--kp-bg-elevated)',
          borderColor: isFocused ? 'var(--kp-accent)' : 'var(--kp-border)',
          boxShadow: 'var(--kp-shadow)',
        }}
      >
        <input
          ref={inputRef}
          type="text"
          inputMode="text"
          onBeforeInput={handleBeforeInput}
          onInput={handleNativeInput}
          onCompositionEnd={handleCompositionEnd}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          readOnly={status === 'paused' || status === 'completed'}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label={`${title} typing input`}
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

        {children}

        {status === 'idle' && (
          <div
            className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
              <Keyboard className="w-3.5 h-3.5" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              {arenaHint}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                focusInput();
              }}
              className="px-2.5 py-1 rounded-lg font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
              style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
            >
              <Play className="w-3 h-3" aria-hidden="true" />
              Focus Input
            </button>
          </div>
        )}

        {!isFocused && status === 'running' && (
          <div
            className="absolute inset-x-4 bottom-3 rounded-xl border px-3 py-1.5 text-center text-xs font-bold shadow-sm"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-accent)',
              color: 'var(--kp-accent)',
            }}
          >
            Click or tap arena to resume typing
          </div>
        )}
      </div>
    </PracticeLayout>
  );
}
