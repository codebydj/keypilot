import { useState, useCallback, useRef } from 'react';
import { RotateCcw, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { generateAdaptiveDrill } from '../../utils/adaptiveEngine';
import { getAdaptiveDifficultyLevel } from '../../data/adaptive/difficultyRules';
import { normalizeKeyForStats } from '../../utils/keyboardMetrics';
import { formatDuration } from '../../utils/typingMetrics';
import { useTypingEngine } from '../../hooks/useTypingEngine';
import { useApp } from '../../context/AppContext';
import { TypingArea } from '../typing/TypingArea';
import { FingerGuide } from '../keyboard/FingerGuide';
import { VirtualKeyboard } from '../keyboard/VirtualKeyboard';

export function AdaptivePractice({
  targetKeys,
  drillTitle,
  initialAccuracy = 75,
  onBack,
  onPickAnotherKey,
}) {
  const { settings, recordKeyAttempt, recordAdaptiveDrill, recordSession } = useApp();

  const initialDiff = getAdaptiveDifficultyLevel(initialAccuracy).level;
  const [difficultyLevel, setDifficultyLevel] = useState(initialDiff);
  const [drill, setDrill] = useState(() =>
    generateAdaptiveDrill({ targetKeys, difficultyLevel: initialDiff, drillTitle })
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
        const prev = sessionKeyAttemptsRef.current[norm] || { total: 0, correct: 0, incorrect: 0 };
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
      const attemptsSnapshot = { ...sessionKeyAttemptsRef.current };
      recordAdaptiveDrill({
        targetKeys,
        sessionKeyAttempts: attemptsSnapshot,
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
      });

      const improvedKeys = [];
      const needsMoreKeys = [];

      for (const k of targetKeys) {
        const stat = attemptsSnapshot[k];
        if (!stat || stat.total === 0) continue;
        const acc = Math.round((stat.correct / stat.total) * 1000) / 10;
        if (acc >= 90) improvedKeys.push({ key: k, accuracy: acc });
        else needsMoreKeys.push({ key: k, accuracy: acc });
      }

      setResult({ ...metrics, improvedKeys, needsMoreKeys });

      if (metrics.totalKeystrokes > 0) {
        recordSession({
          id: `adapt_${Date.now()}`,
          type: 'adaptive',
          timestamp: new Date().toISOString(),
          passageTitle: drill.title,
          mode: 'Adaptive',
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
    [targetKeys, drill.title, recordAdaptiveDrill, recordSession]
  );

  const engine = useTypingEngine({
    passageText: drill.text,
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
  });

  const handleRetry = () => {
    sessionKeyAttemptsRef.current = {};
    setResult(null);
    setLastAttempt(null);
    engine.reset();
  };

  const handleNextDrill = () => {
    const nextAcc = result ? result.accuracy : initialAccuracy;
    const nextLevel = getAdaptiveDifficultyLevel(nextAcc).level;
    sessionKeyAttemptsRef.current = {};
    setResult(null);
    setLastAttempt(null);
    setDifficultyLevel(nextLevel);
    setDrill(generateAdaptiveDrill({ targetKeys, difficultyLevel: nextLevel, drillTitle }));
  };

  const nextChar =
    engine.status !== 'completed' ? drill.text[engine.typedText.length] || null : null;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to Weak Keys
        </button>

        <div className="flex items-center gap-2 text-xs font-bold">
          <span
            className="px-2.5 py-1 rounded-full border"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-accent)',
            }}
          >
            Level {difficultyLevel}: {drill.difficultyInfo.label}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restart
          </button>
        </div>
      </div>

      {/* Target Keys & Live Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          className="rounded-xl border px-4 py-3"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
            Target Keys
          </div>
          <div className="text-sm font-extrabold font-mono-typing mt-1 truncate" style={{ color: 'var(--kp-accent)' }}>
            {targetKeys.map((k) => k.toUpperCase()).join(' ')}
          </div>
        </div>
        <div
          className="rounded-xl border px-4 py-3"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
            Live WPM
          </div>
          <div className="text-xl font-extrabold font-mono-typing mt-0.5">{engine.liveMetrics.wpm}</div>
        </div>
        <div
          className="rounded-xl border px-4 py-3"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
            Accuracy
          </div>
          <div className="text-xl font-extrabold font-mono-typing mt-0.5">{engine.liveMetrics.accuracy}%</div>
        </div>
        <div
          className="rounded-xl border px-4 py-3"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
            Time
          </div>
          <div className="text-xl font-extrabold font-mono-typing mt-0.5">
            {formatDuration(engine.elapsedSeconds)}
          </div>
        </div>
      </div>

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
              Adaptive Drill Complete
            </span>
            <h2 className="text-2xl font-extrabold mt-0.5">{drill.title}</h2>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--kp-border)' }}>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-500">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                Keys Improved (90%+)
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {result.improvedKeys.length > 0 ? (
                  result.improvedKeys.map((k) => (
                    <span key={k.key} className="px-2 py-0.5 rounded-md bg-emerald-500/15 font-mono-typing font-bold">
                      {k.key.toUpperCase()} ({k.accuracy}%)
                    </span>
                  ))
                ) : (
                  <span style={{ color: 'var(--kp-text-muted)' }}>Keep practicing to hit 90%+</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--kp-border)' }}>
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-500">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                Still Requiring Practice
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {result.needsMoreKeys.length > 0 ? (
                  result.needsMoreKeys.map((k) => (
                    <span key={k.key} className="px-2 py-0.5 rounded-md bg-rose-500/15 font-mono-typing font-bold">
                      {k.key.toUpperCase()} ({k.accuracy}%)
                    </span>
                  ))
                ) : (
                  <span style={{ color: 'var(--kp-text-muted)' }}>None — great precision!</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border-strong)',
                color: 'var(--kp-text)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry
            </button>
            <button
              type="button"
              onClick={handleNextDrill}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
            >
              Next Adaptive Drill
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {onPickAnotherKey && (
              <button
                type="button"
                onClick={onPickAnotherKey}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
              >
                Practice Another Weak Key
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <TypingArea
            passage={{
              id: 'adaptive-drill',
              category: 'Adaptive Drill',
              title: drill.title,
              text: drill.text,
            }}
            typedText={engine.typedText}
            status={engine.status}
            onKeyDown={engine.handleKeyDown}
            onCharacterInput={engine.processCharacter}
            onBackspaceInput={engine.processBackspace}
            onResume={engine.resume}
          />
          <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} />
          <VirtualKeyboard
            nextChar={nextChar}
            lastAttempt={lastAttempt}
            showFingerColors={settings.showFingerHints}
          />
        </>
      )}
    </div>
  );
}
