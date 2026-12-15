import { useState, useCallback, useRef } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import {
  PRACTICE_MODES,
  FINGER_PRACTICE_OPTIONS,
  generateKeyboardExercise,
} from '../../data/keyboard/keyboardExercises';
import { getMostDifficultKeys, normalizeKeyForStats } from '../../utils/keyboardMetrics';
import { formatDuration } from '../../utils/typingMetrics';
import { useTypingEngine } from '../../hooks/useTypingEngine';
import { useApp } from '../../context/AppContext';
import { TypingArea } from '../typing/TypingArea';
import { VirtualKeyboard } from './VirtualKeyboard';
import { FingerGuide } from './FingerGuide';
import { KeyboardLegend } from './KeyboardLegend';

export function KeyboardPracticePanel() {
  const { settings, recordKeyAttempt, recordSession } = useApp();

  const [modeId, setModeId] = useState('home');
  const [fingerId, setFingerId] = useState(null);
  const [exercise, setExercise] = useState(() =>
    generateKeyboardExercise({ modeId: 'home' })
  );
  const [lastAttempt, setLastAttempt] = useState(null);
  const [result, setResult] = useState(null);

  const sessionKeyAttemptsRef = useRef({});

  const handleKeyAttempt = useCallback(
    ({ expectedChar, isCorrect }) => {
      recordKeyAttempt(expectedChar, isCorrect);
      setLastAttempt({ expectedChar, isCorrect, ts: Date.now() });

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
    },
    [recordKeyAttempt]
  );

  const handleComplete = useCallback(
    (metrics) => {
      const difficultKeys = getMostDifficultKeys(sessionKeyAttemptsRef.current, 5);
      setResult({ ...metrics, difficultKeys });

      if (metrics.totalKeystrokes > 0) {
        recordSession({
          id: `kbd_${Date.now()}`,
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
        });
      }
    },
    [exercise.title, recordSession]
  );

  const engine = useTypingEngine({
    passageText: exercise.text,
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
  });

  const startExercise = (nextModeId, nextFingerId) => {
    sessionKeyAttemptsRef.current = {};
    setResult(null);
    setLastAttempt(null);
    setModeId(nextModeId);
    setFingerId(nextFingerId);
    setExercise(
      generateKeyboardExercise({
        modeId: nextModeId,
        fingerId: nextFingerId,
      })
    );
  };

  const handleRetry = () => {
    sessionKeyAttemptsRef.current = {};
    setResult(null);
    setLastAttempt(null);
    engine.reset();
  };

  const nextChar =
    engine.status !== 'completed' ? exercise.text[engine.typedText.length] || null : null;

  return (
    <div className="space-y-5">
      {/* Mode & Finger Selectors */}
      <div
        className="rounded-2xl border p-4 sm:p-5 space-y-4"
        style={{
          backgroundColor: 'var(--kp-bg-elevated)',
          borderColor: 'var(--kp-border)',
        }}
      >
        <div className="space-y-2">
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
                  onClick={() => startExercise(m.id, null)}
                  aria-pressed={active}
                  className="px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer"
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

        <div className="space-y-2">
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
                  onClick={() => startExercise(modeId, f.id)}
                  aria-pressed={active}
                  className="px-2.5 py-1 rounded-lg border text-xs font-semibold transition-all cursor-pointer"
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
      </div>

      {/* Live Metrics & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
          <span>
            WPM: <strong style={{ color: 'var(--kp-accent)' }}>{engine.liveMetrics.wpm}</strong>
          </span>
          <span>
            Accuracy: <strong>{engine.liveMetrics.accuracy}%</strong>
          </span>
          <span>
            Time: <strong>{formatDuration(engine.elapsedSeconds)}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Retry
          </button>
          <button
            type="button"
            onClick={() => startExercise(modeId, fingerId)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            New Exercise
          </button>
        </div>
      </div>

      {/* Typing Area or Completion Summary */}
      {engine.status === 'completed' && result ? (
        <div
          className="rounded-2xl border p-6 space-y-5"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            boxShadow: 'var(--kp-shadow)',
          }}
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
              Drill Complete
            </span>
            <h3 className="text-xl font-extrabold mt-0.5">{exercise.title}</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'WPM', value: result.wpm },
              { label: 'Accuracy', value: `${result.accuracy}%` },
              { label: 'Correct', value: result.correctKeystrokes },
              { label: 'Incorrect', value: result.incorrectKeystrokes },
              { label: 'Time', value: formatDuration(result.elapsedSeconds) },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border p-3"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
              >
                <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                  {s.label}
                </div>
                <div className="text-xl font-extrabold mt-0.5">{s.value}</div>
              </div>
            ))}
          </div>

          {result.difficultKeys?.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold" style={{ color: 'var(--kp-text-muted)' }}>
                Most Difficult Keys This Drill:
              </div>
              <div className="flex flex-wrap gap-2">
                {result.difficultKeys.map((dk) => (
                  <span
                    key={dk.key}
                    className="px-2.5 py-1 rounded-lg border text-xs font-mono-typing font-bold"
                    style={{
                      backgroundColor: 'rgba(244, 63, 94, 0.12)',
                      borderColor: 'rgba(244, 63, 94, 0.35)',
                    }}
                  >
                    {dk.key === ' ' ? 'Space' : dk.key}: {dk.incorrect} err ({dk.accuracy}%)
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry Drill
            </button>
            <button
              type="button"
              onClick={() => startExercise(modeId, fingerId)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border-strong)',
                color: 'var(--kp-text)',
              }}
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              New Exercise
            </button>
          </div>
        </div>
      ) : (
        <TypingArea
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
          onBackspaceInput={engine.processBackspace}
          onResume={engine.resume}
        />
      )}

      {/* Finger Guidance & Visual Keyboard */}
      <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} />
      <VirtualKeyboard
        nextChar={nextChar}
        lastAttempt={lastAttempt}
        showFingerColors={settings.showFingerHints}
      />
      {settings.showFingerHints && <KeyboardLegend mode="fingers" />}
    </div>
  );
}
