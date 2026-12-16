import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Lock,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Keyboard,
  Volume2,
  VolumeX,
  EyeOff,
  ShieldAlert,
  Search,
  Flame,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useGamificationContext } from '../../context/GamificationContext';
import { useMotion } from '../../hooks/useMotion';
import { effectsBus } from '../effects/effectsBus';
import { flushAllDeferredPersistenceSync } from '../../utils/deferredPersistence';
import { loadResultPage } from '../../utils/prefetchResult';
import { CharacterDisplay } from '../companion/CharacterDisplay';
import { MangaBubble } from '../companion/MangaBubble';
import { pickMangaBubble } from '../../data/companion/dialogue';
import { Modal } from '../ui/Modal';

export function PracticeLayout({
  title,
  badgeLabel = null,
  timerText = null,
  progressPct = null,
  status = 'idle',
  isInProgress = null,
  onExit,
  onPause,
  onResume,
  onRestart,
  prevTarget = null,
  nextTarget = null,
  pickerLabel = 'Select',
  pickerItems = null,
  disableTabRestart = false,
  extraToolbar = null,
  statsRow = null,
  bottomDock = null,
  children,
}) {
  const { settings, updateSettings } = useApp();
  const { soundSettings, updateSoundSettings } = useGamificationContext();

  const [pauseOpen, setPauseOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const pickerRef = useRef(null);
  const tabArmedUntilRef = useRef(0);
  const tabHintRef = useRef(null);
  const tabHintTimerRef = useRef(null);
  const comboFlameRef = useRef(null);
  const comboTextRef = useRef(null);
  const motion = useMotion();

  // DOM-ref Combo Flame meter (10/25/50/100) with zero per-keystroke React state
  useEffect(() => {
    return effectsBus.subscribe((ev) => {
      if (ev?.type !== 'combo-count' || !comboFlameRef.current || !comboTextRef.current) return;
      const el = comboFlameRef.current;
      const label = comboTextRef.current;
      const combo = Number(ev.combo || 0);
      if (!motion.isFocusEffectAllowed('combo-flame') || combo < 10) {
        el.style.opacity = '0';
        el.removeAttribute('data-tier');
        return;
      }
      const tier = combo >= 100 ? '4' : combo >= 50 ? '3' : combo >= 25 ? '2' : '1';
      el.setAttribute('data-tier', tier);
      el.style.opacity = '1';
      label.textContent = `${combo}x`;
    });
  }, [motion]);

  // Prefetch ResultPage lazy chunk & module promise during idle on entering focus mode
  useEffect(() => {
    const prefetch = () => {
      loadResultPage().catch(() => {});
    };
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetch, { timeout: 500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(prefetch, 150);
    return () => clearTimeout(timer);
  }, []);

  const sessionRunningOrPaused =
    typeof isInProgress === 'boolean'
      ? isInProgress
      : status === 'running' || status === 'paused';

  const requestExit = () => {
    if (sessionRunningOrPaused) {
      if (status === 'running') onPause?.();
      setConfirmExitOpen(true);
      return;
    }
    flushAllDeferredPersistenceSync();
    onExit?.();
  };

  const confirmExitNow = () => {
    setConfirmExitOpen(false);
    setPauseOpen(false);
    flushAllDeferredPersistenceSync();
    onExit?.();
  };

  const openPauseMenu = () => {
    if (status === 'running') onPause?.();
    setPickerOpen(false);
    setPauseOpen(true);
  };

  const closePauseMenuAndResume = () => {
    setPauseOpen(false);
    if (status === 'paused') onResume?.();
  };

  const handleRestartFromMenu = () => {
    setPauseOpen(false);
    flushAllDeferredPersistenceSync();
    onRestart?.();
  };

  const cycleKeyboardSetting = () => {
    const order = ['auto', 'on', 'off'];
    const idx = order.indexOf(settings.showOnScreenKeyboard || 'auto');
    const next = order[(idx + 1) % order.length];
    updateSettings({ showOnScreenKeyboard: next });
  };

  const toggleSoundSetting = () => {
    const nextEnabled = !soundSettings.enabled;
    updateSoundSettings({ enabled: nextEnabled });
    updateSettings({ soundEnabled: nextEnabled });
  };

  // Escape opens/closes pause menu; Tab then Enter restarts when not in Code Mode
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (confirmExitOpen) {
          e.preventDefault();
          setConfirmExitOpen(false);
          return;
        }
        if (pickerOpen) {
          e.preventDefault();
          setPickerOpen(false);
          return;
        }
        if (pauseOpen) {
          e.preventDefault();
          closePauseMenuAndResume();
          return;
        }
        e.preventDefault();
        openPauseMenu();
        return;
      }

      if (disableTabRestart || pauseOpen || confirmExitOpen || pickerOpen) return;

      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        tabArmedUntilRef.current = performance.now() + 1800;
        if (tabHintRef.current) {
          tabHintRef.current.style.opacity = '1';
          clearTimeout(tabHintTimerRef.current);
          tabHintTimerRef.current = setTimeout(() => {
            if (tabHintRef.current) tabHintRef.current.style.opacity = '0';
          }, 1800);
        }
        return;
      }

      if (e.key === 'Enter' && performance.now() <= tabArmedUntilRef.current) {
        e.preventDefault();
        tabArmedUntilRef.current = 0;
        if (tabHintRef.current) tabHintRef.current.style.opacity = '0';
        handleRestartFromMenu();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Close picker popover when clicking outside
  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onPointerDown = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [pickerOpen]);

  const kbdModeLabel =
    settings.showOnScreenKeyboard === 'on'
      ? 'Keyboard: Always On'
      : settings.showOnScreenKeyboard === 'off'
      ? 'Keyboard: Off'
      : 'Keyboard: Auto';

  return (
    <div
      className="min-h-dvh md:h-dvh md:overflow-hidden flex flex-col md:grid md:grid-rows-[48px_1fr]"
      style={{ backgroundColor: 'var(--kp-bg-base)' }}
    >
      {/* Slim ~48px Practice Top Strip */}
      <header
        className="h-12 shrink-0 border-b px-2.5 sm:px-4 flex items-center justify-between gap-2 z-30"
        style={{
          backgroundColor: 'var(--kp-bg-elevated)',
          borderColor: 'var(--kp-border)',
        }}
      >
        {/* Left: Exit + Badge */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={requestExit}
            aria-label="Exit practice"
            className="min-h-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-extrabold cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit</span>
          </button>

          {badgeLabel && (
            <span
              className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full border text-[11px] font-bold shrink-0"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-accent)',
              }}
            >
              {badgeLabel}
            </span>
          )}
        </div>

        {/* Center: Prev / Title + Section Picker / Next */}
        <div className="flex items-center gap-1.5 min-w-0 justify-center">
          {prevTarget && (
            <button
              type="button"
              disabled={!prevTarget.unlocked}
              onClick={() => {
                flushAllDeferredPersistenceSync();
                prevTarget.onSelect?.();
              }}
              aria-label={`Previous: ${prevTarget.label}`}
              title={prevTarget.label}
              className={`min-h-9 min-w-9 inline-flex items-center justify-center rounded-xl border text-xs font-bold ${
                prevTarget.unlocked ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
              }`}
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          {pickerItems && pickerItems.length > 0 ? (
            <div ref={pickerRef} className="relative min-w-0">
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                aria-expanded={pickerOpen}
                aria-haspopup="listbox"
                className="min-h-9 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs sm:text-sm font-extrabold truncate max-w-[180px] sm:max-w-xs cursor-pointer"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border-strong)',
                  color: 'var(--kp-text)',
                }}
              >
                <span className="truncate">{title}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>

              {pickerOpen && (
                <div
                  role="listbox"
                  aria-label={pickerLabel}
                  className="absolute left-1/2 -translate-x-1/2 mt-1.5 w-80 max-h-80 flex flex-col rounded-2xl border p-2 shadow-xl z-50 space-y-1.5"
                  style={{
                    backgroundColor: 'var(--kp-bg-elevated)',
                    borderColor: 'var(--kp-border-strong)',
                  }}
                >
                  <div
                    className="px-1.5 text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                    style={{ color: 'var(--kp-text-soft)' }}
                  >
                    {pickerLabel}
                  </div>
                  <div className="relative shrink-0">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-55" aria-hidden="true" />
                    <input
                      type="search"
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                      placeholder="Filter # or name..."
                      aria-label="Filter stage or lesson"
                      className="w-full min-h-9 rounded-lg border pl-8 pr-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--kp-bg-subtle)',
                        borderColor: 'var(--kp-border)',
                        color: 'var(--kp-text)',
                      }}
                    />
                  </div>
                  <div className="overflow-y-auto space-y-0.5 flex-1">
                    {pickerItems
                      .filter((item) => {
                        const q = pickerQuery.trim().toLowerCase();
                        if (!q) return true;
                        return `${item.label} ${item.sublabel || ''}`.toLowerCase().includes(q);
                      })
                      .map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          disabled={!item.unlocked}
                          onClick={() => {
                            setPickerOpen(false);
                            setPickerQuery('');
                            flushAllDeferredPersistenceSync();
                            item.onSelect?.();
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 ${
                            item.unlocked ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'
                          }`}
                          style={{
                            backgroundColor: item.active ? 'var(--kp-bg-subtle)' : 'transparent',
                            color: item.active ? 'var(--kp-accent)' : 'var(--kp-text)',
                          }}
                        >
                          <span className="truncate">
                            {item.label}
                            {item.sublabel ? ` — ${item.sublabel}` : ''}
                          </span>
                          {!item.unlocked ? (
                            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : item.completed ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5 shrink-0 text-emerald-500"
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <h1 className="text-xs sm:text-sm font-extrabold truncate max-w-[180px] sm:max-w-md">
              {title}
            </h1>
          )}

          {nextTarget && (
            <button
              type="button"
              disabled={!nextTarget.unlocked}
              onClick={() => {
                flushAllDeferredPersistenceSync();
                nextTarget.onSelect?.();
              }}
              aria-label={`Next: ${nextTarget.label}`}
              title={nextTarget.unlocked ? nextTarget.label : nextTarget.reason || 'Complete current item to unlock'}
              className={`min-h-9 min-w-9 inline-flex items-center justify-center rounded-xl border text-xs font-bold ${
                nextTarget.unlocked ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
              }`}
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Right: Combo Flame + Progress/Timer + Restart + Pause */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            ref={comboFlameRef}
            aria-hidden="true"
            style={{
              opacity: 0,
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-accent-amber)',
              color: 'var(--kp-accent-amber)',
            }}
            className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-extrabold transition-opacity duration-150"
          >
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            <span ref={comboTextRef}>0x</span>
          </span>
          {!disableTabRestart && (
            <span
              ref={tabHintRef}
              style={{ opacity: 0, backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)', borderColor: 'var(--kp-border)' }}
              className="hidden md:inline-flex px-2 py-0.5 rounded-lg border text-[11px] font-bold transition-opacity pointer-events-none"
            >
              Enter to restart
            </span>
          )}
          {timerText && (
            <span
              className="hidden sm:inline-flex px-2.5 py-1 rounded-xl border text-xs font-extrabold font-mono-typing"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-accent)',
              }}
            >
              {timerText}
            </span>
          )}

          {typeof progressPct === 'number' && (
            <span
              className="hidden md:inline-flex px-2 py-1 rounded-xl border text-[11px] font-bold font-mono-typing"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text-muted)',
              }}
            >
              {progressPct}%
            </span>
          )}

          {onRestart && (
            <button
              type="button"
              onClick={handleRestartFromMenu}
              aria-label="Restart practice"
              title="Restart"
              className="min-h-10 min-w-10 inline-flex items-center justify-center gap-1 px-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={openPauseMenu}
            aria-label="Pause menu (Esc)"
            className="min-h-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-extrabold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-accent)',
              borderColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </header>

      {/* Main Viewport Grid */}
      <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-3 sm:px-5 py-2 sm:py-2.5 flex flex-col gap-2 md:overflow-hidden">
        {extraToolbar && <div className="shrink-0">{extraToolbar}</div>}
        {statsRow && <div className="shrink-0">{statsRow}</div>}

        {/* Flexible Typing Area */}
        <div className="flex-1 min-h-0 flex flex-col">{children}</div>

        {/* Bottom Dock: Merged Keyboard + Compact Finger Bar */}
        {bottomDock && <div className="shrink-0">{bottomDock}</div>}
      </div>

      {/* Pause Menu Modal (Esc) */}
      <Modal
        isOpen={pauseOpen}
        onClose={closePauseMenuAndResume}
        title="Practice Paused"
        maxWidth="max-w-sm"
      >
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <CharacterDisplay
              character="hana"
              expression="idle"
              size={72}
              variant="thumb"
              decorative
              framed={false}
            />
            <div className="min-w-0 flex-1">
              <MangaBubble variant="thought" tailPosition="left" compact>
                {pickMangaBubble({ situation: 'focus', context: { seed: title } })}
              </MangaBubble>
            </div>
          </div>

          <button
            type="button"
            onClick={closePauseMenuAndResume}
            className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            Resume
          </button>

          {onRestart && (
            <button
              type="button"
              onClick={handleRestartFromMenu}
              className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Restart
            </button>
          )}

          <button
            type="button"
            onClick={cycleKeyboardSetting}
            className="w-full min-h-11 inline-flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <span className="inline-flex items-center gap-2">
              <Keyboard className="w-4 h-4" aria-hidden="true" />
              On-Screen Keyboard
            </span>
            <span style={{ color: 'var(--kp-accent)' }}>{kbdModeLabel.replace('Keyboard: ', '')}</span>
          </button>

          <button
            type="button"
            onClick={toggleSoundSetting}
            className="w-full min-h-11 inline-flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <span className="inline-flex items-center gap-2">
              {soundSettings.enabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
              Sound Effects
            </span>
            <span style={{ color: 'var(--kp-accent)' }}>
              {soundSettings.enabled ? 'On' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ stopOnError: !settings.stopOnError })}
            className="w-full min-h-11 inline-flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              Stop on Error
            </span>
            <span style={{ color: 'var(--kp-accent)' }}>
              {settings.stopOnError ? 'On' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ blindMode: !settings.blindMode })}
            className="w-full min-h-11 inline-flex items-center justify-between px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <span className="inline-flex items-center gap-2">
              <EyeOff className="w-4 h-4" aria-hidden="true" />
              Blind Mode
            </span>
            <span style={{ color: 'var(--kp-accent)' }}>
              {settings.blindMode ? 'On' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={confirmExitNow}
            className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer"
            style={{
              borderColor: 'var(--kp-danger)',
              color: 'var(--kp-danger)',
            }}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Exit Practice
          </button>
        </div>
      </Modal>

      {/* Mid-Session Exit Confirmation Modal */}
      <Modal
        isOpen={confirmExitOpen}
        onClose={() => setConfirmExitOpen(false)}
        title="Leave Current Session?"
        maxWidth="max-w-sm"
      >
        <p className="text-sm" style={{ color: 'var(--kp-text-muted)' }}>
          Your current attempt is still in progress. Exiting now will end this run without saving a score.
        </p>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setConfirmExitOpen(false)}
            className="min-h-11 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text)' }}
          >
            Keep Typing
          </button>
          <button
            type="button"
            onClick={confirmExitNow}
            className="min-h-11 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer text-white"
            style={{ backgroundColor: 'var(--kp-danger)' }}
          >
            Exit Practice
          </button>
        </div>
      </Modal>
    </div>
  );
}
