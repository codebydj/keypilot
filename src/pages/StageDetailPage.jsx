import { useState, useCallback, useRef, useEffect, useMemo, startTransition } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import {
  ALL_STAGES,
  getStageById,
  getStagesBySection,
  getNextStage,
  isStageUnlocked,
} from '../data/curriculum';
import { evaluateStageResult } from '../utils/scoreCalculator';
import { buildResultPayload, predictNewBadgesInMemory } from '../utils/resultBuilder';
import { saveLastResult } from '../utils/storage';
import {
  scheduleDeferredTask,
  flushAllDeferredPersistenceSync,
} from '../utils/deferredPersistence';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { soundManager } from '../utils/soundManager';
import { PracticeLayout } from '../components/layout/PracticeLayout';
import { TypingArea } from '../components/typing/TypingArea';
import { VirtualKeyboard } from '../components/keyboard/VirtualKeyboard';
import { HanaPanelCompact } from '../components/companion/HanaPanel';
import { CharacterDisplay } from '../components/companion/CharacterDisplay';
import { pickContextualDialogue } from '../data/companion/dialogue';
import { formatDuration } from '../utils/typingMetrics';

export function StageDetailPage() {
  const { stageId } = useParams();
  const navigate = useNavigate();
  const {
    settings,
    sessions,
    lessonsProgress,
    stageProgress,
    stageAttempts,
    stageUnlocks,
    keyboardStats,
    recordStageResult,
    recordKeyAttempt,
    getKeyboardStatsSnapshot,
  } = useApp();
  const {
    soundSettings,
    profile,
    streaks,
    achievementsState,
    recordMistake,
    recordActivityOutcome,
  } = useGamificationContext();

  const stage = getStageById(stageId);
  const nextStage = stage ? getNextStage(stage.id) : null;
  const stageIdx = stage ? ALL_STAGES.findIndex((s) => s.id === stage.id) : -1;
  const prevStage = stageIdx > 0 ? ALL_STAGES[stageIdx - 1] : null;
  const unlocked = stage ? isStageUnlocked(stage, stageProgress, stageUnlocks) : false;

  const submittedRunRef = useRef(false);
  const navigatingToResultRef = useRef(false);
  const sessionMistakesRef = useRef([]);

  useEffect(() => {
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionMistakesRef.current = [];
    return () => {
      if (!navigatingToResultRef.current) {
        flushAllDeferredPersistenceSync();
      }
    };
  }, [stageId]);

  const handleKeyAttempt = useCallback(
    ({ expectedChar, typedChar, isCorrect, position, word }) => {
      recordKeyAttempt(expectedChar, isCorrect);
      soundManager.playKey(isCorrect, soundSettings);
      if (!isCorrect && stage) {
        const mistake = {
          expected: expectedChar,
          typed: typedChar,
          position,
          word,
          sourceId: stage.id,
          timestamp: new Date().toISOString(),
        };
        if (sessionMistakesRef.current.length < 30) {
          sessionMistakesRef.current.push(mistake);
        }
        recordMistake(mistake);
      }
    },
    [recordKeyAttempt, soundSettings, recordMistake, stage]
  );

  const handleComplete = useCallback(
    (metrics) => {
      if (!stage || submittedRunRef.current) return;
      submittedRunRef.current = true;

      const prevRecord = stageProgress[stage.id] || {};
      const prevBestScore = prevRecord.bestScore || 0;
      const evaluation = evaluateStageResult({
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        errorPercentage: metrics.errorPercentage,
        requiredAccuracy: stage.requiredAccuracy,
        recommendedWpm: stage.recommendedWpm,
        accuracyPriority: stage.accuracyPriority,
      });

      const isPersonalBest = prevBestScore > 0 && evaluation.score > prevBestScore;
      const sessionId = `stage_${stage.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const noBackspace = !metrics.usedBackspace;
      const typedSecret = metrics.typedSecretCallsign;

      const predictedStageProgress = {
        ...stageProgress,
        [stage.id]: {
          ...prevRecord,
          completed: Boolean(prevRecord.completed || evaluation.passed),
          bestWpm: Math.max(prevRecord.bestWpm || 0, metrics.wpm || 0),
          bestAccuracy: Math.max(prevRecord.bestAccuracy || 0, metrics.accuracy || 0),
          bestScore: Math.max(prevBestScore, evaluation.score || 0),
        },
      };

      const nextFlags = { ...(profile.flags || {}) };
      if (isPersonalBest) nextFlags.beatPersonalBestCount = (nextFlags.beatPersonalBestCount || 0) + 1;
      if (noBackspace) nextFlags.hasNoBackspaceSession = true;
      if (typedSecret) nextFlags.typedSecretCallsign = true;

      const newBadges = predictNewBadgesInMemory({
        sessions,
        newSession: {
          id: sessionId,
          type: 'stage',
          stageId: stage.id,
          timestamp: new Date().toISOString(),
          wpm: metrics.wpm,
          accuracy: metrics.accuracy,
          totalKeystrokes: metrics.totalKeystrokes,
          incorrectKeystrokes: metrics.incorrectKeystrokes,
          durationSeconds: Math.round(metrics.elapsedSeconds),
        },
        lessonsProgress,
        stageProgress: predictedStageProgress,
        stageAttempts,
        keyboardStats: getKeyboardStatsSnapshot(),
        longestStreak: streaks.longestStreak,
        flags: nextFlags,
        unlockedAchievements: achievementsState?.unlocked || {},
      });

      const nextLockedReason =
        nextStage && !evaluation.passed
          ? `Reach ${stage.requiredAccuracy}% accuracy${
              !stage.accuracyPriority ? ` and ${Math.max(5, Math.floor(stage.recommendedWpm * 0.7))}+ WPM` : ''
            } to unlock Stage ${nextStage.stageNumber}`
          : null;

      const payload = buildResultPayload({
        context: 'stage',
        sessionId,
        sourceId: stage.id,
        badgeLabel: `Stage ${stage.stageNumber} • ${stage.difficulty}`,
        title: stage.title,
        subtitle: stage.sectionTitle,
        metrics,
        evaluation,
        previousWpm: prevRecord.bestWpm || null,
        previousAccuracy: prevRecord.bestAccuracy || null,
        deltaLabel: prevRecord.bestWpm ? `vs best ${prevRecord.bestWpm}` : '',
        isPersonalBest,
        requirements: {
          requiredAccuracy: stage.requiredAccuracy,
          recommendedWpm: stage.recommendedWpm,
          metAccuracy: evaluation.metAccuracy,
          metSpeed: evaluation.metSpeed,
          evaluationMessage: evaluation.message,
        },
        xpType: 'stage',
        xpId: stage.id,
        xpProfile: profile,
        newBadges,
        timingSummary: metrics.timingSummary,
        sessionMistakes: sessionMistakesRef.current,
        primaryAction: nextStage
          ? {
              label: `Next Stage (${nextStage.stageNumber})`,
              to: `/academy/${nextStage.id}`,
              disabled: !evaluation.passed,
              disabledReason: nextLockedReason,
            }
          : null,
        retryAction: {
          label: 'Retry Stage',
          to: `/academy/${stage.id}`,
          replace: true,
        },
        backAction: {
          label: 'Back to Curriculum',
          to: '/lessons',
        },
      });

      saveLastResult(payload);

      scheduleDeferredTask(sessionId, (isSyncFlush) => {
        const persistWork = () => {
          recordStageResult(stage, evaluation, metrics, sessionId);
          recordActivityOutcome({
            type: 'stage',
            id: stage.id,
            sessionId,
            passed: evaluation.passed,
            stars: evaluation.stars,
            improved: isPersonalBest,
            noBackspace,
            typedSecret,
          });
        };

        if (isSyncFlush) {
          persistWork();
        } else {
          startTransition(persistWork);
        }
      });

      navigatingToResultRef.current = true;
      navigate(`/academy/${stage.id}/result`, { state: payload, replace: true });
    },
    [
      stage,
      stageProgress,
      sessions,
      lessonsProgress,
      stageAttempts,
      keyboardStats,
      streaks.longestStreak,
      profile,
      achievementsState,
      nextStage,
      recordStageResult,
      recordActivityOutcome,
      navigate,
    ]
  );

  const engine = useTypingEngine({
    passageText: stage && unlocked ? stage.exerciseText : '',
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
    stopOnError: Boolean(settings.stopOnError),
  });

  const sectionStages = useMemo(
    () => (stage ? getStagesBySection(stage.sectionId) : []),
    [stage]
  );

  const pickerItems = useMemo(
    () =>
      sectionStages.map((s) => ({
        id: s.id,
        label: `Stage ${s.stageNumber}`,
        sublabel: s.title,
        unlocked: isStageUnlocked(s, stageProgress, stageUnlocks),
        completed: Boolean(stageProgress[s.id]?.completed),
        active: s.id === stage?.id,
        onSelect: () => navigate(`/academy/${s.id}`),
      })),
    [sectionStages, stageProgress, stageUnlocks, stage?.id, navigate]
  );

  if (!stage) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4" style={{ backgroundColor: 'var(--kp-bg-base)' }}>
        <div
          className="rounded-2xl border p-8 text-center max-w-lg w-full space-y-4"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <h1 className="text-xl font-extrabold">Stage Not Found</h1>
          <button
            type="button"
            onClick={() => navigate('/lessons')}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Curriculum
          </button>
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4" style={{ backgroundColor: 'var(--kp-bg-base)' }}>
        <div
          className="rounded-2xl border p-8 text-center max-w-lg w-full space-y-4"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <CharacterDisplay
            character="hana"
            expression="worried"
            size={84}
            variant="thumb"
            priority
            framed={false}
            className="mx-auto"
          />
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent-pink)' }}>
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Locked Stage</span>
          </div>
          <h1 className="text-xl font-extrabold">Stage {stage.stageNumber} is Locked</h1>
          <p className="text-sm" style={{ color: 'var(--kp-text-muted)' }}>
            Pass Stage {stage.stageNumber - 1} to unlock “{stage.title}”.{' '}
            {pickContextualDialogue('locked_stage', { stageNumber: stage.stageNumber })}
          </p>
          <button
            type="button"
            onClick={() => navigate('/lessons')}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Curriculum
          </button>
        </div>
      </div>
    );
  }

  const remainingChars = Math.max(0, stage.exerciseText.length - engine.typedText.length);
  const progressPct = stage.exerciseText.length
    ? Math.round((engine.typedText.length / stage.exerciseText.length) * 100)
    : 0;
  const nextChar = stage.exerciseText[engine.typedText.length] || null;

  const handleRestart = () => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    sessionMistakesRef.current = [];
    engine.reset();
  };

  const statsRow = (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: 'Live WPM', value: engine.liveMetrics.wpm },
          { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
          { label: 'Remaining', value: remainingChars },
          { label: 'Goal', value: `${stage.requiredAccuracy}%` },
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
        aria-label="Stage exercise progress"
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
          message={
            engine.status === 'running'
              ? `Target ${stage.requiredAccuracy}% accuracy — keep a calm rhythm!`
              : `${stage.objective}`
          }
        />
      </div>
    </div>
  );

  return (
    <PracticeLayout
      title={`Stage ${stage.stageNumber}: ${stage.title}`}
      badgeLabel={stage.difficulty}
      timerText={formatDuration(engine.elapsedSeconds)}
      progressPct={progressPct}
      status={engine.status}
      onExit={() => navigate('/lessons')}
      onPause={engine.pause}
      onResume={engine.resume}
      onRestart={handleRestart}
      prevTarget={
        prevStage
          ? {
              label: `Stage ${prevStage.stageNumber}`,
              unlocked: isStageUnlocked(prevStage, stageProgress, stageUnlocks),
              onSelect: () => navigate(`/academy/${prevStage.id}`),
            }
          : null
      }
      nextTarget={
        nextStage
          ? {
              label: `Stage ${nextStage.stageNumber}`,
              unlocked: isStageUnlocked(nextStage, stageProgress, stageUnlocks),
              reason: `Pass Stage ${stage.stageNumber} to unlock`,
              onSelect: () => navigate(`/academy/${nextStage.id}`),
            }
          : null
      }
      pickerLabel={stage.sectionTitle}
      pickerItems={pickerItems}
      statsRow={statsRow}
      bottomDock={bottomDock}
    >
      <TypingArea
        compact
        passage={{
          id: stage.id,
          category: stage.sectionTitle,
          title: `Stage ${stage.stageNumber}: ${stage.title}`,
          text: stage.exerciseText,
        }}
        typedText={engine.typedText}
        status={engine.status}
        onKeyDown={engine.handleKeyDown}
        onCharacterInput={engine.processCharacter}
        onBackspaceInput={engine.processBackspace}
        onResume={engine.resume}
      />
    </PracticeLayout>
  );
}
