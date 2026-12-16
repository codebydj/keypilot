import { useState, useCallback, useRef, useEffect, useMemo, startTransition } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Play, Shuffle } from 'lucide-react';
import {
  PRACTICE_MODES,
  FINGER_PRACTICE_OPTIONS,
  generateKeyboardExercise,
} from '../../data/keyboard/keyboardExercises';
import { normalizeKeyForStats } from '../../utils/keyboardMetrics';
import { buildResultPayload, predictNewBadgesInMemory } from '../../utils/resultBuilder';
import { computeModePersonalBest } from '../../utils/features6E4';
import { saveLastResult } from '../../utils/storage';
import {
  scheduleDeferredTask,
  flushAllDeferredPersistenceSync,
} from '../../utils/deferredPersistence';
import { formatDuration } from '../../utils/typingMetrics';
import { useTypingEngine } from '../../hooks/useTypingEngine';
import { useApp } from '../../context/AppContext';
import { useGamificationContext } from '../../context/GamificationContext';
import { soundManager } from '../../utils/soundManager';
import { PracticeLayout } from '../layout/PracticeLayout';
import { TypingArea } from '../typing/TypingArea';
import { VirtualKeyboard } from './VirtualKeyboard';
import { KeyboardLegend } from './KeyboardLegend';
import { HanaPanelCompact } from '../companion/HanaPanel';
import { PipCompanion } from '../companion/PipCompanion';
import { pickPipDialogue } from '../../data/companion/dialogue';

export function KeyboardPracticePanel() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    settings,
    sessions,
    lessonsProgress,
    stageProgress,
    stageAttempts,
    keyboardStats,
    summary,
    setIsFocusMode,
    recordKeyAttempt,
    recordSession,
  } = useApp();
  const {
    soundSettings,
    profile,
    streaks,
    achievementsState,
    recordMistake,
  } = useGamificationContext();

  const [modeId, setModeId] = useState('home');
  const [fingerId, setFingerId] = useState(null);
  const [exercise, setExercise] = useState(() =>
    generateKeyboardExercise({ modeId: 'home' })
  );
  const [inFocus, setInFocus] = useState(false);
  const [pipTipIdx, setPipTipIdx] = useState(0);

  const sessionKeyAttemptsRef = useRef({});
  const sessionMistakesRef = useRef([]);
  const submittedRunRef = useRef(false);
  const navigatingToResultRef = useRef(false);

  useEffect(() => {
    setIsFocusMode(inFocus);
    return () => setIsFocusMode(false);
  }, [inFocus, setIsFocusMode]);

  useEffect(() => {
    return () => {
      if (!navigatingToResultRef.current) {
        flushAllDeferredPersistenceSync();
      }
    };
  }, []);

  useEffect(() => {
    const st = location.state?.autoKeyboard;
    if (!st) return;
    const nextMode = st.modeId || 'home';
    const nextFinger = st.fingerId || null;
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionKeyAttemptsRef.current = {};
    sessionMistakesRef.current = [];
    setModeId(nextMode);
    setFingerId(nextFinger);
    setExercise(generateKeyboardExercise({ modeId: nextMode, fingerId: nextFinger }));
    setInFocus(true);
  }, [location.state]);

  const handleKeyAttempt = useCallback(
    ({ expectedChar, typedChar, isCorrect, position, word }) => {
      recordKeyAttempt(expectedChar, isCorrect);
      soundManager.playKey(isCorrect, soundSettings);

      const norm = normalizeKeyForStats(expectedChar);
      if (norm) {
        const prev = sessionKeyAttemptsRef.current[norm] || {
          total: 0,
          correct: 0,
          incorrect: 0,
        };
        sessionKeyAttemptsRef.current[norm] = {
          total: prev.total + 1,
          correct: prev.correct + (isCorrect ? 1 : 0),
          incorrect: prev.incorrect + (isCorrect ? 0 : 1),
        };
      }

      if (!isCorrect) {
        const mistake = {
          expected: expectedChar,
          typed: typedChar,
          position,
          word,
          sourceId: `kbd_${modeId}`,
          timestamp: new Date().toISOString(),
        };
        if (sessionMistakesRef.current.length < 30) {
          sessionMistakesRef.current.push(mistake);
        }
        recordMistake(mistake);
      }
    },
    [recordKeyAttempt, soundSettings, modeId, recordMistake]
  );

  const handleComplete = useCallback(
    (metrics) => {
      if (submittedRunRef.current) return;
      submittedRunRef.current = true;

      const sessionId = `kbd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const modeBest = computeModePersonalBest({
        sessions,
        context: 'play',
        subType: 'keyboard',
      });
      const isPersonalBest = modeBest.bestWpm > 0 && metrics.wpm > modeBest.bestWpm;

      const sessionObj = {
        id: sessionId,
        type: 'keyboard',
        timestamp: new Date().toISOString(),
        passageTitle: exercise.title,
        mode: 'Keyboard',
        wpm: metrics.wpm,
        cpm: metrics.cpm,
        accuracy: metrics.accuracy,
        errorPercentage: metrics.errorPercentage,
        correctChars: metrics.correctChars,
        correctKeystrokes: metrics.correctKeystrokes,
        incorrectKeystrokes: metrics.incorrectKeystrokes,
        totalKeystrokes: metrics.totalKeystrokes,
        durationSeconds: Math.max(1, Math.round(metrics.elapsedSeconds)),
      };

      const newBadges =
        metrics.totalKeystrokes > 0
          ? predictNewBadgesInMemory({
              sessions,
              newSession: sessionObj,
              lessonsProgress,
              stageProgress,
              stageAttempts,
              keyboardStats,
              longestStreak: streaks.longestStreak,
              flags: profile.flags || {},
              unlockedAchievements: achievementsState?.unlocked || {},
            })
          : [];

      const payload = buildResultPayload({
        context: 'play',
        subType: 'keyboard',
        sessionId,
        sourceId: fingerId || modeId,
        badgeLabel: 'Interactive Keyboard Drill',
        title: exercise.title,
        subtitle: fingerId ? 'Finger Focus' : 'Row / Hand Focus',
        metrics,
        explicitPassed: true,
        previousWpm: modeBest.bestWpm || null,
        previousAccuracy: modeBest.bestAccuracy || null,
        deltaLabel: modeBest.bestWpm ? `vs ${modeBest.modeLabel} ${modeBest.bestWpm}` : '',
        isPersonalBest,
        xpProfile: profile,
        newBadges,
        timingSummary: metrics.timingSummary,
        sessionKeyAttempts: sessionKeyAttemptsRef.current,
        sessionMistakes: sessionMistakesRef.current,
        primaryAction: {
          label: 'New Exercise',
          to: '/keyboard',
          state: { autoKeyboard: { modeId, fingerId, nonce: Date.now() } },
          disabled: false,
        },
        retryAction: {
          label: 'Try Again',
          to: '/keyboard',
          state: { autoKeyboard: { modeId, fingerId, nonce: Date.now() } },
          replace: true,
        },
        backAction: {
          label: 'Back to Keyboard',
          to: '/keyboard',
        },
      });

      saveLastResult(payload);

      if (metrics.totalKeystrokes > 0) {
        scheduleDeferredTask(sessionId, (isSyncFlush) => {
          const persistWork = () => recordSession(sessionObj);
          if (isSyncFlush) {
            persistWork();
          } else {
            startTransition(persistWork);
          }
        });
      }

      navigatingToResultRef.current = true;
      setInFocus(false);
      setIsFocusMode(false);
      navigate('/play/result', { state: payload });
    },
    [
      exercise.title,
      modeId,
      fingerId,
      summary.avgWpm,
      summary.bestWpm,
      summary.avgAccuracy,
      sessions,
      lessonsProgress,
      stageProgress,
      stageAttempts,
      keyboardStats,
      streaks.longestStreak,
      profile,
      achievementsState,
      recordSession,
      setIsFocusMode,
      navigate,
    ]
  );

  const engine = useTypingEngine({
    passageText: inFocus ? exercise.text : '',
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
    stopOnError: Boolean(settings.stopOnError),
  });

  const selectAndPrepare = (nextModeId, nextFingerId) => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    sessionKeyAttemptsRef.current = {};
    sessionMistakesRef.current = [];
    setModeId(nextModeId);
    setFingerId(nextFingerId);
    setExercise(
      generateKeyboardExercise({
        modeId: nextModeId,
        fingerId: nextFingerId,
      })
    );
  };

  const launchFocusPractice = (nextModeId = modeId, nextFingerId = fingerId) => {
    selectAndPrepare(nextModeId, nextFingerId);
    navigatingToResultRef.current = false;
    setInFocus(true);
  };

  const handleRestart = () => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    sessionKeyAttemptsRef.current = {};
    sessionMistakesRef.current = [];
    engine.reset();
  };

  const pickerItems = useMemo(() => {
    const modeEntries = PRACTICE_MODES.map((m) => ({
      id: `mode_${m.id}`,
      label: m.label,
      sublabel: 'Mode drill',
      unlocked: true,
      completed: false,
      active: !fingerId && modeId === m.id,
      onSelect: () => selectAndPrepare(m.id, null),
    }));
    const fingerEntries = FINGER_PRACTICE_OPTIONS.map((f) => ({
      id: `finger_${f.id}`,
      label: f.label,
      sublabel: 'Finger drill',
      unlocked: true,
      completed: false,
      active: fingerId === f.id,
      onSelect: () => selectAndPrepare(modeId, f.id),
    }));
    return [...modeEntries, ...fingerEntries];
  }, [modeId, fingerId]);

  const nextChar =
    engine.status !== 'completed' ? exercise.text[engine.typedText.length] || null : null;

  if (inFocus) {
    const progressPct = exercise.text.length
      ? Math.round((engine.typedText.length / exercise.text.length) * 100)
      : 0;

    const statsRow = (
      <div className="space-y-1.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Live WPM', value: engine.liveMetrics.wpm },
            { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
            { label: 'Remaining', value: Math.max(0, exercise.text.length - engine.typedText.length) },
            { label: 'Errors', value: engine.liveMetrics.incorrectKeystrokes },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-xl border px-3 py-1.5 flex items-center justify-between"
              style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
            >
              <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
                {m.label}
              </span>
              <span className="text-base sm:text-lg font-extrabold font-mono-typing">{m.value}</span>
            </div>
          ))}
        </div>
        <progress
          className="kp-progress"
          value={progressPct}
          max={100}
          aria-valuenow={progressPct}
          aria-label="Keyboard drill progress"
        />
      </div>
    );

    const bottomDock = (
      <div className="space-y-1.5">
        <VirtualKeyboard
          nextChar={nextChar}
          upcomingChar={exercise.text[engine.typedText.length + 1] || null}
          showFingerColors={settings.showFingerHints}
          respectDisplaySetting
          compact
          showMergedFingerGuide
        />
        <div className="hidden lg:block">
          <HanaPanelCompact
            expression={engine.status === 'running' ? 'focused' : 'idle'}
            message="Match the highlighted finger color to its home anchor key."
          />
        </div>
      </div>
    );

    return (
      <PracticeLayout
        title={exercise.title}
        badgeLabel={fingerId ? 'Finger Drill' : 'Keyboard Drill'}
        timerText={formatDuration(engine.elapsedSeconds)}
        progressPct={progressPct}
        accuracyPct={engine.liveMetrics.accuracy}
        status={engine.status}
        onExit={() => {
          engine.reset();
          setInFocus(false);
          setIsFocusMode(false);
        }}
        onPause={engine.pause}
        onResume={engine.resume}
        onRestart={handleRestart}
        pickerLabel="Switch Keyboard Drill"
        pickerItems={pickerItems}
        statsRow={statsRow}
        bottomDock={bottomDock}
      >
        <TypingArea
          compact
          passage={{
            id: 'keyboard-drill',
            category: 'Keyboard Drill',
            title: exercise.title,
            text: exercise.text,
          }}
          typedText={engine.typedText}
          status={engine.status}
          onKeyDown={engine.handleKeyDown}
          onCharacterInput={engine.processCharacter}
          onSequenceInput={engine.processSequence}
          onBackspaceInput={engine.processBackspace}
          onEnterInput={engine.processEnter}
          onResume={engine.resume}
        />
      </PracticeLayout>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mode & Finger Selectors */}
      <div
        className="rounded-2xl border p-4 space-y-3"
        style={{
          backgroundColor: 'var(--kp-bg-elevated)',
          borderColor: 'var(--kp-border)',
        }}
      >
        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
            Practice Mode
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRACTICE_MODES.map((m) => {
              const active = !fingerId && modeId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectAndPrepare(m.id, null)}
                  aria-pressed={active}
                  className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-subtle)',
                    borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                    color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text-muted)',
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
            Or Practice by Finger
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FINGER_PRACTICE_OPTIONS.map((f) => {
              const active = fingerId === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => selectAndPrepare(modeId, f.id)}
                  aria-pressed={active}
                  className="min-h-10 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-subtle)',
                    borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                    color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text-muted)',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--kp-border)' }}>
          <div className="min-w-0">
            <div className="text-xs font-extrabold">{exercise.title}</div>
            <div className="text-xs font-mono-typing truncate max-w-md" style={{ color: 'var(--kp-text-muted)' }}>
              {exercise.text}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => selectAndPrepare(modeId, fingerId)}
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              New Text
            </button>
            <button
              type="button"
              onClick={() => launchFocusPractice(modeId, fingerId)}
              className="min-h-11 inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer shadow-sm"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              Start Practice
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Keyboard Preview */}
      <VirtualKeyboard
        nextChar={exercise.text[0] || 'f'}
        showFingerColors={settings.showFingerHints}
        compact
        showMergedFingerGuide
      />
      {settings.showFingerHints && <KeyboardLegend mode="fingers" />}

      <PipCompanion
        expression="alert"
        title="Pip • Typing Guidance"
        badgeText="Posture & Technique"
        message={pickPipDialogue('keyboard_guidance', { seed: modeId }, pipTipIdx)}
        size={104}
        variant="main"
        onNextTip={() => setPipTipIdx((prev) => prev + 1)}
      />
    </div>
  );
}
