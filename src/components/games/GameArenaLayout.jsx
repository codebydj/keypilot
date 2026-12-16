import { useRef, useState, useEffect, useCallback } from 'react';
import { Keyboard, Play } from 'lucide-react';
import { PracticeLayout } from '../layout/PracticeLayout';
import { HanaPanelCompact } from '../companion/HanaPanel';
import { VirtualKeyboard } from '../keyboard/VirtualKeyboard';
import { useApp } from '../../context/AppContext';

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
  const [isFocused, setIsFocused] = useState(true);

  const focusInput = useCallback(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (status === 'running' || status === 'idle') {
      focusInput();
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
    if (e.key === 'Escape' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Unidentified') return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      if (e.currentTarget.value) e.currentTarget.value = '';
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
      if (status === 'paused') return;
      onCharacter?.(e.key);
    }
  };

  const handleMobileInputChange = (e) => {
    const val = e.target.value;
    if (!val) return;
    const ch = val.slice(-1);
    e.target.value = '';
    if (status === 'paused') return;
    onCharacter?.(ch);
  };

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
        onClick={focusInput}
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
          value=""
          onChange={handleMobileInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label={`${title} typing input`}
          className="sr-only"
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
