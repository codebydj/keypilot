import { useState, useCallback, useRef, useEffect, startTransition } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  generateAdaptiveDrill,
  generateBigramDrill,
  generateTrigramDrill,
  computeAdaptiveOptionalDifficulty,
  formatBigramDisplay,
  formatTrigramDisplay,
} from '../../utils/adaptiveEngine';
import { getAdaptiveDifficultyLevel } from '../../data/adaptive/difficultyRules';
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
import { VirtualKeyboard } from '../keyboard/VirtualKeyboard';
import { HanaPanelCompact } from '../companion/HanaPanel';

export function AdaptivePractice({
  targetKeys = [],
  targetBigrams = null,
  targetTrigrams = null,
  revisionTargets = null,
  drillTitle,
  initialAccuracy = 75,
  difficultyLevelOverride = null,
  onBack,
}) {
  const navigate = useNavigate();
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
    recordAdaptiveDrill,
    recordSession,
  } = useApp();
  const {
    soundSettings,
    profile,
    streaks,
    achievementsState,
    recordMistake,
    recordActivityOutcome,
  } = useGamificationContext();

  const initialDiff =
    difficultyLevelOverride ||
    computeAdaptiveOptionalDifficulty({
      accuracy: initialAccuracy,
      recentWpm: summary?.avgWpm || 0,
      recentAccuracy: summary?.avgAccuracy || initialAccuracy,
    }).level;
  const [difficultyLevel] = useState(initialDiff);
  const [drill] = useState(() =>
    targetTrigrams && targetTrigrams.length > 0
      ? generateTrigramDrill({ targetTrigrams, difficultyLevel: initialDiff, drillTitle })
      : targetBigrams && targetBigrams.length > 0
        ? generateBigramDrill({ targetBigrams, difficultyLevel: initialDiff, drillTitle })
        : generateAdaptiveDrill({ targetKeys, difficultyLevel: initialDiff, drillTitle })
  );

  const sessionKeyAttemptsRef = useRef({});
  const sessionMistakesRef = useRef([]);
  const submittedRunRef = useRef(false);
  const navigatingToResultRef = useRef(false);

  useEffect(() => {
    setIsFocusMode(true);
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionMistakesRef.current = [];
    sessionKeyAttemptsRef.current = {};
    return () => {
      setIsFocusMode(false);
      if (!navigatingToResultRef.current) {
        flushAllDeferredPersistenceSync();
      }
    };
  }, [drill.text, setIsFocusMode]);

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
          sourceId: 'adaptive_drill',
          timestamp: new Date().toISOString(),
        };
        if (sessionMistakesRef.current.length < 30) {
          sessionMistakesRef.current.push(mistake);
        }
        recordMistake(mistake);
      }
    },
    [recordKeyAttempt, soundSettings, recordMistake]
  );

  const handleComplete = useCallback(
    (metrics) => {
      if (submittedRunRef.current) return;
      submittedRunRef.current = true;

      const attemptsSnapshot = { ...sessionKeyAttemptsRef.current };
      const sessionId = `adapt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const nextDiffInfo = getAdaptiveDifficultyLevel(metrics.accuracy);

      const sessionObj = {
        id: sessionId,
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
        consistencyPct: metrics.consistencyPct ?? null,
        durationSeconds: Math.max(1, Math.round(metrics.elapsedSeconds)),
      };

      const modeBest = computeModePersonalBest({
        sessions,
        context: 'play',
        subType: 'adaptive',
      });
      const isPersonalBest = modeBest.bestWpm > 0 && metrics.wpm > modeBest.bestWpm;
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

      const nextButtonLabel =
        nextDiffInfo.level > difficultyLevel
          ? `Level Up: ${nextDiffInfo.label}`
          : nextDiffInfo.level < difficultyLevel
          ? `Step Back: ${nextDiffInfo.label}`
          : 'Next Adaptive Drill';

      const payload = buildResultPayload({
        context: 'play',
        subType: 'adaptive',
        sessionId,
        sourceId: targetKeys.join('_') || 'adaptive',
        badgeLabel: `Level ${difficultyLevel}: ${drill.difficultyInfo.label}`,
        title: drill.title,
        subtitle:
          targetTrigrams && targetTrigrams.length
            ? `Trigrams: ${targetTrigrams.map(formatTrigramDisplay).join('  ')}`
            : targetBigrams && targetBigrams.length
              ? `Bigrams: ${targetBigrams.map(formatBigramDisplay).join('  ')}`
              : `Target keys: ${targetKeys.map((k) => k.toUpperCase()).join(' ')}`,
        metrics,
        explicitPassed: true,
        previousWpm: modeBest.bestWpm || null,
        previousAccuracy: modeBest.bestAccuracy || null,
        deltaLabel: modeBest.bestWpm ? `vs ${modeBest.modeLabel} ${modeBest.bestWpm}` : '',
        isPersonalBest,
        xpType: metrics.totalKeystrokes > 0 ? 'adaptive' : null,
        xpId: sessionId,
        xpProfile: profile,
        newBadges,
        timingSummary: metrics.timingSummary,
        sessionKeyAttempts: attemptsSnapshot,
        sessionMistakes: sessionMistakesRef.current,
        primaryAction: {
          label: nextButtonLabel,
          to: '/weak-keys',
          state: {
            autoDrill: {
              targetKeys,
              targetBigrams,
              targetTrigrams,
              revisionTargets,
              title: drill.title,
              initialAccuracy: metrics.accuracy,
              difficultyLevel: nextDiffInfo.level,
              nonce: Date.now(),
            },
          },
          disabled: false,
        },
        retryAction: {
          label: 'Retry Drill',
          to: '/weak-keys',
          state: {
            autoDrill: {
              targetKeys,
              targetBigrams,
              title: drill.title,
              initialAccuracy,
              difficultyLevel,
              nonce: Date.now(),
            },
          },
          replace: true,
        },
        backAction: {
          label: 'Back to Weak Keys',
          to: '/weak-keys',
        },
      });

      saveLastResult(payload);

      scheduleDeferredTask(sessionId, (isSyncFlush) => {
        const persistWork = () => {
          recordAdaptiveDrill({
            targetKeys,
            targetBigrams,
            targetTrigrams,
            revisionTargets,
            sessionKeyAttempts: attemptsSnapshot,
            wpm: metrics.wpm,
            accuracy: metrics.accuracy,
          });
          if (metrics.totalKeystrokes > 0) {
            recordSession(sessionObj);
            recordActivityOutcome({
              type: 'adaptive',
              id: sessionId,
              sessionId,
              passed: metrics.accuracy >= 60,
              totalKeystrokes: metrics.totalKeystrokes,
              durationSeconds: Math.max(1, Math.round(metrics.elapsedSeconds)),
            });
          }
        };
        if (isSyncFlush) {
          persistWork();
        } else {
          startTransition(persistWork);
        }
      });

      navigatingToResultRef.current = true;
      setIsFocusMode(false);
      navigate('/play/result', { state: payload });
    },
    [
      targetKeys,
      targetBigrams,
      drill.title,
      drill.difficultyInfo.label,
      difficultyLevel,
      initialAccuracy,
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
      recordAdaptiveDrill,
      recordSession,
      recordActivityOutcome,
      setIsFocusMode,
      navigate,
    ]
  );

  const engine = useTypingEngine({
    passageText: drill.text,
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
    stopOnError: Boolean(settings.stopOnError),
  });

  const handleRestart = () => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    sessionKeyAttemptsRef.current = {};
    sessionMistakesRef.current = [];
    engine.reset();
  };

  const progressPct = drill.text.length
    ? Math.round((engine.typedText.length / drill.text.length) * 100)
    : 0;
  const nextChar =
    engine.status !== 'completed' ? drill.text[engine.typedText.length] || null : null;

  const statsRow = (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          {
            label: targetBigrams?.length ? 'Bigrams' : 'Targets',
            value: targetBigrams?.length
              ? targetBigrams.slice(0, 3).map(formatBigramDisplay).join(' ')
              : targetKeys.map((k) => k.toUpperCase()).join(' '),
          },
          { label: 'Live WPM', value: engine.liveMetrics.wpm },
          { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
          { label: 'Remaining', value: Math.max(0, drill.text.length - engine.typedText.length) },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-xl border px-3 py-1.5 flex items-center justify-between gap-2"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <span className="text-[11px] font-bold uppercase shrink-0" style={{ color: 'var(--kp-text-soft)' }}>
              {m.label}
            </span>
            <span className="text-sm sm:text-base font-extrabold font-mono-typing truncate">
              {m.value}
            </span>
          </div>
        ))}
      </div>
      <progress
        className="kp-progress"
        value={progressPct}
        max={100}
        aria-valuenow={progressPct}
        aria-label="Adaptive drill progress"
      />
    </div>
  );

  const bottomDock = (
    <div className="space-y-1.5">
      <VirtualKeyboard
        nextChar={nextChar}
        showFingerColors={settings.showFingerHints}
        respectDisplaySetting
        compact
        showMergedFingerGuide
      />
      <div className="hidden lg:block">
        <HanaPanelCompact
          expression={engine.status === 'running' ? 'focused' : 'idle'}
          message="Smooth deliberate strokes train weak transitions faster than rushing."
        />
      </div>
    </div>
  );

  return (
    <PracticeLayout
      title={drill.title}
      badgeLabel={`Level ${difficultyLevel}: ${drill.difficultyInfo.label}`}
      timerText={formatDuration(engine.elapsedSeconds)}
      progressPct={progressPct}
      accuracyPct={engine.liveMetrics.accuracy}
      status={engine.status}
      onExit={() => {
        engine.reset();
        onBack?.();
      }}
      onPause={engine.pause}
      onResume={engine.resume}
      onRestart={handleRestart}
      statsRow={statsRow}
      bottomDock={bottomDock}
    >
      <TypingArea
        compact
        passage={{
          id: 'adaptive-drill',
          category: 'Adaptive Weak-Key Drill',
          title: drill.title,
          text: drill.text,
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
