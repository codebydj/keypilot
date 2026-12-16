import { useState, useCallback, useRef, useEffect, useMemo, startTransition } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Lock, CheckCircle2, AlertCircle, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import {
  ALL_STAGES,
  getStageById,
  getStagesBySection,
  getNextStage,
  isStageUnlocked,
} from '../data/curriculum';
import { evaluateStageResult } from '../utils/scoreCalculator';
import { buildResultPayload, predictNewBadgesInMemory } from '../utils/resultBuilder';
import { buildAdaptiveStageContext } from '../utils/adaptiveStageHelper';
import { calculateTypingMetrics, formatDuration } from '../utils/typingMetrics';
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

function aggregateExerciseMetrics(resultsList) {
  const valid = resultsList.filter(Boolean);
  const correctChars = valid.reduce((s, r) => s + (Number(r.correctChars) || 0), 0);
  const correctKeystrokes = valid.reduce((s, r) => s + (Number(r.correctKeystrokes) || 0), 0);
  const incorrectKeystrokes = valid.reduce((s, r) => s + (Number(r.incorrectKeystrokes) || 0), 0);
  const elapsedSeconds = Math.max(
    1,
    valid.reduce((s, r) => s + (Number(r.elapsedSeconds) || 0), 0)
  );
  const combined = calculateTypingMetrics({
    correctChars,
    correctKeystrokes,
    incorrectKeystrokes,
    elapsedSeconds,
  });
  return {
    ...combined,
    usedBackspace: valid.some((r) => Boolean(r.usedBackspace)),
    typedSecretCallsign: valid.some((r) => Boolean(r.typedSecretCallsign)),
  };
}

export function StageDetailPage() {
  const { stageId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    settings,
    sessions,
    lessonsProgress,
    stageProgress,
    stageAttempts,
    stageUnlocks,
    keyboardStats,
    timingStats,
    adaptiveProgress,
    recordStageResult,
    completeGuideStage,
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

  const adaptiveContext = useMemo(
    () =>
      buildAdaptiveStageContext({
        stage,
        keyboardStats,
        adaptiveProgress,
        timingStats,
        sessions,
      }),
    [stage, keyboardStats, adaptiveProgress, timingStats, sessions]
  );

  const [includeAdaptiveDrill, setIncludeAdaptiveDrill] = useState(false);
  const [showLearnedKeys, setShowLearnedKeys] = useState(false);

  const exercisesList = useMemo(() => {
    if (!stage || stage.isInfoStage) return [];
    const base = Array.isArray(stage.exercises) && stage.exercises.length > 0
      ? stage.exercises
      : [{ id: 'ex-1', type: 'practice', label: 'Main Exercise', instructions: stage.objective, text: stage.exerciseText, targetAccuracy: stage.requiredAccuracy, targetWpm: stage.recommendedWpm }];

    if (includeAdaptiveDrill && adaptiveContext.reinforcementWords) {
      return [
        {
          id: 'ex-adaptive',
          type: 'adaptive',
          label: 'Adaptive Review',
          instructions: `Strengthen your weaker keys (${adaptiveContext.weakStageKeys.map((k) => k.key.toUpperCase()).join(', ')}) within learned keys.`,
          text: adaptiveContext.reinforcementWords,
          targetAccuracy: stage.requiredAccuracy,
          targetWpm: adaptiveContext.adjustedTargetWpm,
        },
        ...base,
      ];
    }
    return base;
  }, [stage, includeAdaptiveDrill, adaptiveContext]);

  const initialExerciseIdx =
    typeof location.state?.retryExerciseIdx === 'number' &&
    location.state.retryExerciseIdx >= 0 &&
    location.state.retryExerciseIdx < Math.max(1, exercisesList.length)
      ? location.state.retryExerciseIdx
      : 0;

  const [exerciseIdx, setExerciseIdx] = useState(initialExerciseIdx);
  const [exerciseResults, setExerciseResults] = useState(() =>
    Array.isArray(location.state?.prevExerciseResults) ? location.state.prevExerciseResults : []
  );
  const [transitionNote, setTransitionNote] = useState('');

  const exerciseResultsRef = useRef(exerciseResults);
  exerciseResultsRef.current = exerciseResults;
  const submittedRunRef = useRef(false);
  const navigatingToResultRef = useRef(false);
  const sessionMistakesRef = useRef([]);

  useEffect(() => {
    const startIdx =
      typeof location.state?.retryExerciseIdx === 'number' &&
      location.state.retryExerciseIdx >= 0
        ? location.state.retryExerciseIdx
        : 0;
    const prevRes = Array.isArray(location.state?.prevExerciseResults)
      ? location.state.prevExerciseResults
      : [];
    setIncludeAdaptiveDrill(false);
    setExerciseIdx(startIdx);
    setExerciseResults(prevRes);
    exerciseResultsRef.current = prevRes;
    setTransitionNote('');
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionMistakesRef.current = [];
    return () => {
      if (!navigatingToResultRef.current) {
        flushAllDeferredPersistenceSync();
      }
    };
  }, [stageId, location.state?.retryExerciseIdx]);

  const activeExercise = exercisesList[exerciseIdx] || exercisesList[0] || null;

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

  const finalizeStageCompletion = useCallback(
    (finalResultsList, lastTimingSummary = null) => {
      if (!stage || submittedRunRef.current) return;
      submittedRunRef.current = true;

      const combinedMetrics = aggregateExerciseMetrics(finalResultsList);
      const prevRecord = stageProgress[stage.id] || {};
      const prevBestScore = prevRecord.bestScore || 0;
      const targetWpmForEval = adaptiveContext.adjustedTargetWpm || stage.recommendedWpm;

      const evaluation = evaluateStageResult({
        wpm: combinedMetrics.wpm,
        accuracy: combinedMetrics.accuracy,
        errorPercentage: combinedMetrics.errorPercentage,
        requiredAccuracy: stage.requiredAccuracy,
        recommendedWpm: targetWpmForEval,
        accuracyPriority: stage.accuracyPriority,
      });

      const isPersonalBest = prevBestScore > 0 && evaluation.score > prevBestScore;
      const sessionId = `stage_${stage.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      const predictedStageProgress = {
        ...stageProgress,
        [stage.id]: {
          ...prevRecord,
          completed: Boolean(prevRecord.completed || evaluation.passed),
          masteredInV2: Boolean(prevRecord.masteredInV2 || evaluation.passed),
          bestWpm: Math.max(prevRecord.bestWpm || 0, combinedMetrics.wpm || 0),
          bestAccuracy: Math.max(prevRecord.bestAccuracy || 0, combinedMetrics.accuracy || 0),
          bestScore: Math.max(prevBestScore, evaluation.score || 0),
        },
      };

      const nextFlags = { ...(profile.flags || {}) };
      if (isPersonalBest) nextFlags.beatPersonalBestCount = (nextFlags.beatPersonalBestCount || 0) + 1;
      if (!combinedMetrics.usedBackspace) nextFlags.hasNoBackspaceSession = true;
      if (combinedMetrics.typedSecretCallsign) nextFlags.typedSecretCallsign = true;

      const newBadges = predictNewBadgesInMemory({
        sessions,
        newSession: {
          id: sessionId,
          type: 'stage',
          stageId: stage.id,
          timestamp: new Date().toISOString(),
          wpm: combinedMetrics.wpm,
          accuracy: combinedMetrics.accuracy,
          totalKeystrokes: combinedMetrics.totalKeystrokes,
          incorrectKeystrokes: combinedMetrics.incorrectKeystrokes,
          durationSeconds: Math.round(combinedMetrics.elapsedSeconds),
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
              !stage.accuracyPriority ? ` and ${Math.max(5, Math.floor(targetWpmForEval * 0.7))}+ WPM` : ''
            } to unlock Stage ${nextStage.stageNumber}`
          : null;

      const recommendationText =
        adaptiveContext.recommendedReviewMessage ||
        (evaluation.passed && nextStage
          ? `Unlocked Stage ${nextStage.stageNumber}: ${nextStage.title}`
          : 'Retry any lower-accuracy exercise step below before advancing.');

      const payload = buildResultPayload({
        context: 'stage',
        sessionId,
        sourceId: stage.id,
        badgeLabel: `Stage ${stage.stageNumber} • ${stage.difficulty}`,
        title: stage.title,
        subtitle: stage.sectionTitle,
        metrics: combinedMetrics,
        evaluation,
        previousWpm: prevRecord.bestWpm || null,
        previousAccuracy: prevRecord.bestAccuracy || null,
        deltaLabel: prevRecord.bestWpm ? `vs best ${prevRecord.bestWpm}` : '',
        isPersonalBest,
        requirements: {
          requiredAccuracy: stage.requiredAccuracy,
          recommendedWpm: targetWpmForEval,
          metAccuracy: evaluation.metAccuracy,
          metSpeed: evaluation.metSpeed,
          evaluationMessage: evaluation.message,
        },
        xpType: 'stage',
        xpId: stage.id,
        xpProfile: profile,
        newBadges,
        timingSummary: lastTimingSummary,
        sessionMistakes: sessionMistakesRef.current,
        exerciseResults: finalResultsList,
        recommendationText,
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
          recordStageResult(stage, evaluation, combinedMetrics, sessionId, {
            exerciseResults: finalResultsList,
          });
          recordActivityOutcome({
            type: 'stage',
            id: stage.id,
            sessionId,
            passed: evaluation.passed,
            stars: evaluation.stars,
            improved: isPersonalBest,
            noBackspace: !combinedMetrics.usedBackspace,
            typedSecret: combinedMetrics.typedSecretCallsign,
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
      adaptiveContext,
      profile,
      sessions,
      lessonsProgress,
      stageAttempts,
      getKeyboardStatsSnapshot,
      streaks.longestStreak,
      achievementsState,
      nextStage,
      recordStageResult,
      recordActivityOutcome,
      navigate,
    ]
  );

  const engineResetRef = useRef(null);

  const handleExerciseComplete = useCallback(
    (metrics) => {
      if (!stage || !activeExercise || submittedRunRef.current) return;

      const exPassed = metrics.accuracy >= Math.max(70, (activeExercise.targetAccuracy || stage.requiredAccuracy) - 4);
      const stepRecord = {
        id: activeExercise.id,
        label: activeExercise.label,
        type: activeExercise.type,
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        correctChars: metrics.correctChars,
        correctKeystrokes: metrics.correctKeystrokes,
        incorrectKeystrokes: metrics.incorrectKeystrokes,
        totalKeystrokes: metrics.totalKeystrokes,
        elapsedSeconds: metrics.elapsedSeconds,
        usedBackspace: metrics.usedBackspace,
        typedSecretCallsign: metrics.typedSecretCallsign,
        passed: exPassed,
      };

      const nextResults = [...exerciseResultsRef.current];
      nextResults[exerciseIdx] = stepRecord;
      exerciseResultsRef.current = nextResults;
      setExerciseResults(nextResults);

      // Find next incomplete exercise (supports linear advance or finishing after retrying 1 failed step)
      const nextIncompleteIdx = exercisesList.findIndex((_, idx) => idx > exerciseIdx && !nextResults[idx]);
      const anyMissingEarlierIdx = exercisesList.findIndex((_, idx) => !nextResults[idx]);
      const nextTargetIdx = nextIncompleteIdx !== -1 ? nextIncompleteIdx : anyMissingEarlierIdx;

      if (nextTargetIdx !== -1) {
        setTransitionNote(
          `${activeExercise.label} completed at ${metrics.wpm} WPM (${metrics.accuracy}% acc). Continuing to ${exercisesList[nextTargetIdx].label}!`
        );
        setExerciseIdx(nextTargetIdx);
        engineResetRef.current?.();
      } else {
        finalizeStageCompletion(nextResults, metrics.timingSummary);
      }
    },
    [stage, activeExercise, exerciseIdx, exercisesList, finalizeStageCompletion]
  );

  const engine = useTypingEngine({
    passageText: stage && unlocked && !stage.isInfoStage && activeExercise ? activeExercise.text : '',
    modeSeconds: 0,
    codeMode: Boolean(stage?.usesTab),
    onComplete: handleExerciseComplete,
    onKeyAttempt: handleKeyAttempt,
    stopOnError: Boolean(settings.stopOnError),
  });
  engineResetRef.current = engine.reset;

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
            size={128}
            variant="main"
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

  if (stage.isInfoStage) {
    const handleCompleteGuide = () => {
      completeGuideStage(stage);
      if (nextStage) {
        navigate(`/academy/${nextStage.id}`);
      } else {
        navigate('/lessons');
      }
    };

    const guideHighlightChar =
      Array.isArray(stage.newKeys) && stage.newKeys.length > 0 ? stage.newKeys[0] : 'f';

    return (
      <PracticeLayout
        title={`Stage ${stage.stageNumber}: ${stage.title}`}
        badgeLabel={`${stage.unitTitle || stage.sectionTitle} • Guide`}
        status="idle"
        isInProgress={false}
        onExit={() => navigate('/lessons')}
        disableTabRestart
        pickerLabel={stage.sectionTitle}
        pickerItems={pickerItems}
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
                reason: `Complete Stage ${stage.stageNumber} to unlock`,
                onSelect: () => navigate(`/academy/${nextStage.id}`),
              }
            : null
        }
        bottomDock={
          <VirtualKeyboard
            nextChar={guideHighlightChar}
            showFingerColors={settings.showFingerHints}
            respectDisplaySetting
            compact
            showMergedFingerGuide
          />
        }
      >
        <div
          className="rounded-2xl border p-6 sm:p-8 max-w-2xl mx-auto w-full space-y-4 text-center"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full" style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)' }}>
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Guided Posture &amp; Finger Setup</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold">{stage.title}</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
            {stage.objective}
          </p>
          {stage.keyGuidance && (
            <p className="text-xs sm:text-sm rounded-xl border p-3.5" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)', color: 'var(--kp-text)' }}>
              {stage.keyGuidance}
            </p>
          )}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleCompleteGuide}
              className="min-h-11 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
              style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{nextStage ? `Complete & Continue to Stage ${nextStage.stageNumber}` : 'Mark Complete'}</span>
            </button>
          </div>
        </div>
      </PracticeLayout>
    );
  }

  const currentExText = activeExercise?.text || '';
  const remainingChars = Math.max(0, currentExText.length - engine.typedText.length);
  const completedCount = exercisesList.filter((_, idx) => Boolean(exerciseResults[idx])).length;
  const currentFrac = currentExText.length ? engine.typedText.length / currentExText.length : 0;
  const stageProgressPct = Math.min(
    100,
    Math.round(((completedCount + (exerciseResults[exerciseIdx] ? 0 : currentFrac)) / Math.max(1, exercisesList.length)) * 100)
  );
  const nextChar = currentExText[engine.typedText.length] || null;
  const upcomingChar = currentExText[engine.typedText.length + 1] || null;

  const handleRestartStage = () => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    sessionMistakesRef.current = [];
    setExerciseIdx(0);
    setExerciseResults([]);
    exerciseResultsRef.current = [];
    setTransitionNote('');
    engine.reset();
  };

  const handleSelectExercise = (idx) => {
    if (idx < 0 || idx >= exercisesList.length) return;
    setExerciseIdx(idx);
    setTransitionNote('');
    engine.reset();
  };

  const statsRow = (
    <div className="space-y-1.5">
      {/* Compact Stage Course Context + Exercise Stepper */}
      <div
        className="rounded-xl border px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
      >
        <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {stageProgress?.[stage.id]?.completed &&
            stageProgress?.[stage.id]?.legacyCompleted &&
            !stageProgress?.[stage.id]?.masteredInV2 && (
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text-muted)',
                }}
              >
                Updated, replay optional
              </span>
            )}
          <span className="font-bold truncate" style={{ color: 'var(--kp-text)' }}>
            {stage.objective}
          </span>
          {Array.isArray(stage.newKeys) && stage.newKeys.length > 0 && (
            <span className="inline-flex items-center gap-1 shrink-0" style={{ color: 'var(--kp-text-muted)' }}>
              <span className="text-[10px] font-bold uppercase">Focus:</span>
              {stage.newKeys.slice(0, 6).map((k) => (
                <kbd
                  key={k}
                  className="px-1.5 py-0.5 rounded border text-[10px] font-mono-typing font-extrabold"
                  style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)', color: 'var(--kp-accent)' }}
                >
                  {k === ' ' ? '␣' : k.toUpperCase()}
                </kbd>
              ))}
            </span>
          )}
          {Array.isArray(stage.previousKeys) && stage.previousKeys.length > 0 && (
            <button
              type="button"
              onClick={() => setShowLearnedKeys((v) => !v)}
              className="text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer shrink-0"
              style={{ color: 'var(--kp-text-soft)' }}
            >
              <span>Learned: {stage.previousKeys.length}</span>
              {showLearnedKeys ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>

        {/* Multi-Exercise Stepper */}
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Stage exercises">
          {exercisesList.map((ex, idx) => {
            const done = exerciseResults[idx];
            const isActive = idx === exerciseIdx;
            return (
              <button
                key={ex.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectExercise(idx)}
                className="px-2 py-0.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                style={{
                  backgroundColor: isActive ? 'var(--kp-accent)' : 'var(--kp-bg-subtle)',
                  borderColor: isActive
                    ? 'var(--kp-accent)'
                    : done
                    ? done.passed
                      ? 'var(--kp-success)'
                      : 'var(--kp-danger)'
                    : 'var(--kp-border)',
                  color: isActive ? 'var(--kp-accent-contrast)' : 'var(--kp-text)',
                }}
              >
                {done && (done.passed ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />)}
                <span>{idx + 1}. {ex.label}</span>
              </button>
            );
          })}
          {adaptiveContext.reinforcementWords && !includeAdaptiveDrill && (
            <button
              type="button"
              onClick={() => {
                setIncludeAdaptiveDrill(true);
                setExerciseIdx(0);
                setExerciseResults([]);
                exerciseResultsRef.current = [];
                engine.reset();
              }}
              className="px-2 py-0.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              style={{ borderColor: 'var(--kp-accent-pink)', color: 'var(--kp-accent-pink)' }}
              title={adaptiveContext.recommendedReviewMessage || 'Add adaptive weak-key warm-up'}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>+Weak-Key Review</span>
            </button>
          )}
        </div>
      </div>

      {showLearnedKeys && (
        <div
          className="rounded-xl border px-3 py-1.5 text-[11px] flex flex-wrap items-center gap-1.5"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
        >
          <span className="font-bold">Cumulative Learned Keys:</span>
          {stage.learnedKeys.slice(0, 36).map((k) => (
            <span key={k} className="px-1.5 py-0.5 rounded border font-mono-typing" style={{ borderColor: 'var(--kp-border)' }}>
              {k.toUpperCase()}
            </span>
          ))}
        </div>
      )}

      {/* Compact Live KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: 'Live WPM', value: engine.liveMetrics.wpm },
          { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
          { label: 'Errors / Left', value: `${engine.liveMetrics.incorrectKeystrokes} / ${remainingChars}` },
          { label: `Step ${exerciseIdx + 1}/${exercisesList.length}`, value: `${stageProgressPct}%` },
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
        value={stageProgressPct}
        max={100}
        aria-valuenow={stageProgressPct}
        aria-label="Overall stage completion progress"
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
      <div className="hidden [@media(min-height:820px)]:block">
        <HanaPanelCompact
          expression={engine.status === 'running' ? 'focused' : 'idle'}
          message={
            transitionNote ||
            (engine.status === 'running'
              ? `${activeExercise?.label}: ${activeExercise?.instructions}`
              : stage.keyGuidance || stage.objective)
          }
        />
      </div>
    </div>
  );

  return (
    <PracticeLayout
      title={`Stage ${stage.stageNumber}: ${stage.title}`}
      badgeLabel={`${stage.unitTitle || stage.sectionTitle} • ${stage.difficulty}`}
      timerText={formatDuration(engine.elapsedSeconds)}
      progressPct={stageProgressPct}
      accuracyPct={engine.liveMetrics.accuracy}
      status={engine.status}
      onExit={() => navigate('/lessons')}
      onPause={engine.pause}
      onResume={engine.resume}
      onRestart={handleRestartStage}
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
      disableTabRestart={Boolean(stage?.usesTab)}
      statsRow={statsRow}
      bottomDock={bottomDock}
    >
      <TypingArea
        compact
        preserveWhitespace={Boolean(stage?.usesTab)}
        showWhitespace={Boolean(stage?.usesTab)}
        showTabButton={Boolean(stage?.usesTab)}
        passage={{
          id: `${stage.id}-${activeExercise?.id || 'ex'}`,
          category: `${activeExercise?.label || 'Exercise'} (${exerciseIdx + 1}/${exercisesList.length})`,
          title: transitionNote || activeExercise?.instructions || stage.objective,
          text: currentExText,
        }}
        typedText={engine.typedText}
        status={engine.status}
        onKeyDown={engine.handleKeyDown}
        onCharacterInput={engine.processCharacter}
        onSequenceInput={engine.processSequence}
        onBackspaceInput={engine.processBackspace}
        onEnterInput={engine.processEnter}
        onTabInput={stage?.usesTab ? engine.processTab : undefined}
        onResume={engine.resume}
      />
    </PracticeLayout>
  );
}
