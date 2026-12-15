import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Lock, Target } from 'lucide-react';
import { getStageById, getNextStage, isStageUnlocked } from '../data/curriculum';
import { evaluateStageResult } from '../utils/scoreCalculator';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { soundManager } from '../utils/soundManager';
import { effectsBus } from '../components/effects/effectsBus';
import { TypingArea } from '../components/typing/TypingArea';
import { FingerGuide } from '../components/keyboard/FingerGuide';
import { VirtualKeyboard } from '../components/keyboard/VirtualKeyboard';
import { StageCompletionReport } from '../components/curriculum/StageCompletionReport';
import { HanaPanelCompact } from '../components/companion/HanaPanel';
import { formatDuration } from '../utils/typingMetrics';

export function StageDetailPage() {
  const { stageId } = useParams();
  const navigate = useNavigate();
  const {
    settings,
    stageProgress,
    stageUnlocks,
    recordStageResult,
    recordKeyAttempt,
  } = useApp();
  const { soundSettings, recordMistake, recordActivityOutcome } = useGamificationContext();

  const stage = getStageById(stageId);
  const nextStage = stage ? getNextStage(stage.id) : null;
  const unlocked = stage ? isStageUnlocked(stage, stageProgress, stageUnlocks) : false;

  const [completionData, setCompletionData] = useState(null);
  const [lastAttempt, setLastAttempt] = useState(null);

  const handleKeyAttempt = useCallback(
    ({ expectedChar, typedChar, isCorrect, position, word }) => {
      recordKeyAttempt(expectedChar, isCorrect);
      setLastAttempt({ expectedChar, isCorrect, ts: Date.now() });
      soundManager.playKey(isCorrect, soundSettings);
      if (!isCorrect && stage) {
        recordMistake({
          expected: expectedChar,
          typed: typedChar,
          position,
          word,
          sourceId: stage.id,
          timestamp: new Date().toISOString(),
        });
      }
    },
    [recordKeyAttempt, soundSettings, recordMistake, stage]
  );

  const handleComplete = useCallback(
    (metrics) => {
      if (!stage) return;
      const prevBestScore = stageProgress[stage.id]?.bestScore || 0;
      const evaluation = evaluateStageResult({
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        errorPercentage: metrics.errorPercentage,
        requiredAccuracy: stage.requiredAccuracy,
        recommendedWpm: stage.recommendedWpm,
        accuracyPriority: stage.accuracyPriority,
      });

      recordStageResult(stage, evaluation, metrics);
      if (evaluation.passed) {
        effectsBus.emit({ type: 'stage-complete', stageNumber: stage.stageNumber });
      }
      recordActivityOutcome({
        type: 'stage',
        id: stage.id,
        passed: evaluation.passed,
        stars: evaluation.stars,
        improved: prevBestScore > 0 && evaluation.score > prevBestScore,
        noBackspace: !metrics.usedBackspace,
        typedSecret: metrics.typedSecretCallsign,
      });
      setCompletionData({ metrics, evaluation });
    },
    [stage, stageProgress, recordStageResult, recordActivityOutcome]
  );

  const engine = useTypingEngine({
    passageText: stage && unlocked ? stage.exerciseText : '',
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
  });

  if (!stage) {
    return (
      <div
        className="rounded-2xl border p-8 text-center max-w-lg mx-auto mt-8 space-y-4"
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
    );
  }

  if (!unlocked) {
    return (
      <div
        className="rounded-2xl border p-8 text-center max-w-lg mx-auto mt-8 space-y-4"
        style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
      >
        <Lock className="w-8 h-8 mx-auto text-pink-500" aria-hidden="true" />
        <h1 className="text-xl font-extrabold">Stage {stage.stageNumber} is Locked</h1>
        <p className="text-sm" style={{ color: 'var(--kp-text-muted)' }}>
          Pass Stage {stage.stageNumber - 1} to unlock "{stage.title}".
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
    );
  }

  const remainingChars = Math.max(0, stage.exerciseText.length - engine.typedText.length);
  const progressPct = stage.exerciseText.length
    ? Math.round((engine.typedText.length / stage.exerciseText.length) * 100)
    : 0;
  const nextChar = stage.exerciseText[engine.typedText.length] || null;

  const handleRetry = () => {
    setCompletionData(null);
    setLastAttempt(null);
    engine.reset();
  };

  const handleNextStage = () => {
    if (!nextStage) return;
    setCompletionData(null);
    setLastAttempt(null);
    navigate(`/academy/${nextStage.id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('/lessons')}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Curriculum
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
            Stage {stage.stageNumber} • {stage.difficulty}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-pointer"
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

      {/* Compact Stage Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{stage.title}</h1>
          <p className="text-xs flex items-center gap-1.5 mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            <Target className="w-3.5 h-3.5 text-pink-500 shrink-0" aria-hidden="true" />
            <span>{stage.objective}</span>
          </p>
        </div>
        <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
          Pass: {stage.requiredAccuracy}% acc
          {!stage.accuracyPriority ? ` • ${Math.max(5, Math.floor(stage.recommendedWpm * 0.7))}+ WPM` : ''}
        </span>
      </div>

      {/* Stats Row + Labeled Progress Bar */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Live WPM', value: engine.liveMetrics.wpm },
            { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
            { label: 'Remaining', value: remainingChars },
            { label: 'Elapsed', value: formatDuration(engine.elapsedSeconds) },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-xl border px-3.5 py-2.5"
              style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
            >
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
                {m.label}
              </div>
              <div className="text-lg sm:text-xl font-extrabold font-mono-typing">{m.value}</div>
            </div>
          ))}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
            <span>Exercise Progress</span>
            <span>{progressPct}%</span>
          </div>
          <progress
            className="kp-progress"
            value={progressPct}
            max={100}
            aria-valuenow={progressPct}
            aria-label="Stage exercise progress"
          />
        </div>
      </div>

      {/* Typing Area -> Virtual Keyboard -> Finger Guidance */}
      {engine.status === 'completed' && completionData ? (
        <StageCompletionReport
          stageTitle={stage.title}
          stageNumber={stage.stageNumber}
          metrics={completionData.metrics}
          evaluation={completionData.evaluation}
          requiredAccuracy={stage.requiredAccuracy}
          recommendedWpm={stage.recommendedWpm}
          hasNextStage={Boolean(nextStage)}
          onNextStage={handleNextStage}
          onRetry={handleRetry}
          onBackToCurriculum={() => navigate('/lessons')}
          onPracticeWeakKeys={() => navigate('/weak-keys')}
        />
      ) : (
        <div className="space-y-3">
          <TypingArea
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
          <VirtualKeyboard
            nextChar={nextChar}
            lastAttempt={lastAttempt}
            showFingerColors={settings.showFingerHints}
            respectDisplaySetting
          />
          <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} />
          <HanaPanelCompact
            expression={engine.status === 'running' ? 'focused' : 'idle'}
            message={
              engine.status === 'running'
                ? `Target ${stage.requiredAccuracy}% accuracy—stay calm and steady!`
                : `Stage ${stage.stageNumber}: ${stage.title}`
            }
          />
        </div>
      )}
    </div>
  );
}
