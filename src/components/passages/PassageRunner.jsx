import { useState, useCallback, useRef, useEffect, startTransition } from 'react';
import { useNavigate } from 'react-router-dom';
import { Code2 } from 'lucide-react';
import { useTypingEngine } from '../../hooks/useTypingEngine';
import { useApp } from '../../context/AppContext';
import { useGamificationContext } from '../../context/GamificationContext';
import { buildResultPayload, predictNewBadgesInMemory } from '../../utils/resultBuilder';
import { computeModePersonalBest } from '../../utils/features6E4';
import { saveLastResult } from '../../utils/storage';
import {
  scheduleDeferredTask,
  flushAllDeferredPersistenceSync,
} from '../../utils/deferredPersistence';
import { soundManager } from '../../utils/soundManager';
import { formatDuration } from '../../utils/typingMetrics';
import { getSymbolComboGuide } from '../../data/keyboard/fingerMapping';
import { PracticeLayout } from '../layout/PracticeLayout';
import { TypingArea } from '../typing/TypingArea';
import { VirtualKeyboard } from '../keyboard/VirtualKeyboard';
import { HanaPanelCompact } from '../companion/HanaPanel';
import { Badge } from '../ui';

export function PassageRunner({
  passage,
  isLibraryPassage,
  onRecordRun,
  onBack,
  backLabel = 'Back to Passages',
  backTo = null,
  sessionType = 'custom',
  sessionMode = 'custom',
  symbolHintsBanner = false,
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
    recordSession,
    recordKeyAttempt,
  } = useApp();
  const {
    soundSettings,
    profile,
    streaks,
    achievementsState,
    recordMistake,
  } = useGamificationContext();

  const isCode = passage.type === 'code';
  const [tabSize, setTabSize] = useState(2);
  const [autoIndent, setAutoIndent] = useState(true);
  const [showWhitespace, setShowWhitespace] = useState(isCode);

  const submittedRunRef = useRef(false);
  const navigatingToResultRef = useRef(false);
  const sessionMistakesRef = useRef([]);

  const resolvedBackTo =
    backTo || (sessionType === 'programmer' ? '/programmer' : '/passages');

  useEffect(() => {
    setIsFocusMode(true);
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionMistakesRef.current = [];
    return () => {
      setIsFocusMode(false);
      if (!navigatingToResultRef.current) {
        flushAllDeferredPersistenceSync();
      }
    };
  }, [passage.id, setIsFocusMode]);

  const handleKeyAttempt = useCallback(
    ({ expectedChar, typedChar, isCorrect, position, word }) => {
      recordKeyAttempt(expectedChar, isCorrect);
      soundManager.playKey(isCorrect, soundSettings);
      if (!isCorrect) {
        const mistake = {
          expected: expectedChar,
          typed: typedChar,
          position,
          word,
          sourceId: passage.id,
          timestamp: new Date().toISOString(),
        };
        if (sessionMistakesRef.current.length < 30) {
          sessionMistakesRef.current.push(mistake);
        }
        recordMistake(mistake);
      }
    },
    [recordKeyAttempt, soundSettings, recordMistake, passage.id]
  );

  const handleComplete = useCallback(
    (result) => {
      if (submittedRunRef.current) return;
      submittedRunRef.current = true;

      const sessionId = `${sessionType}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const modeBest = computeModePersonalBest({
        sessions,
        context: 'play',
        subType: sessionType,
      });
      const isPersonalBest = modeBest.bestWpm > 0 && result.wpm > modeBest.bestWpm;

      const sessionObj = {
        id: sessionId,
        type: sessionType,
        passageId: passage.id,
        passageTitle: passage.title,
        mode: sessionMode,
        isCode,
        language: passage.language || undefined,
        timestamp: new Date().toISOString(),
        wpm: result.wpm,
        cpm: result.cpm,
        accuracy: result.accuracy,
        errorPercentage: result.errorPercentage,
        correctChars: result.correctChars,
        correctKeystrokes: result.correctKeystrokes,
        incorrectKeystrokes: result.incorrectKeystrokes,
        totalKeystrokes: result.totalKeystrokes,
        durationSeconds: Math.max(1, Math.round(result.elapsedSeconds)),
        ...(isCode && result.codeMetrics ? { codeMetrics: result.codeMetrics } : {}),
      };

      const newBadges =
        result.totalKeystrokes > 0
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

      const extraLabel =
        isCode && result.codeMetrics
          ? `Symbol acc: ${
              result.codeMetrics.symbolAccuracy !== null
                ? `${result.codeMetrics.symbolAccuracy}%`
                : '—'
            } • Bracket acc: ${
              result.codeMetrics.bracketPairAccuracy !== null
                ? `${result.codeMetrics.bracketPairAccuracy}%`
                : '—'
            }`
          : null;

      const payload = buildResultPayload({
        context: 'play',
        subType: sessionType,
        sessionId,
        sourceId: passage.id,
        badgeLabel: `${sessionMode}${passage.language ? ` • ${passage.language.toUpperCase()}` : ''}`,
        title: passage.title,
        subtitle: passage.type.toUpperCase(),
        metrics: result,
        explicitPassed: true,
        previousWpm: modeBest.bestWpm || null,
        previousAccuracy: modeBest.bestAccuracy || null,
        deltaLabel: modeBest.bestWpm ? `vs ${modeBest.modeLabel} ${modeBest.bestWpm}` : '',
        isPersonalBest,
        xpProfile: profile,
        newBadges,
        timingSummary: result.timingSummary,
        sessionMistakes: sessionMistakesRef.current,
        extraStats: extraLabel ? { label: extraLabel } : null,
        primaryAction: {
          label: 'Practice Another',
          to: resolvedBackTo,
          state: { autoRandomFromId: passage.id, nonce: Date.now() },
          disabled: false,
        },
        retryAction: {
          label: 'Retry Passage',
          to: resolvedBackTo,
          state: { autoPassageId: passage.id, nonce: Date.now() },
          replace: true,
        },
        backAction: {
          label: backLabel,
          to: resolvedBackTo,
        },
      });

      saveLastResult(payload);

      if (result.totalKeystrokes > 0) {
        scheduleDeferredTask(sessionId, (isSyncFlush) => {
          const persistWork = () => {
            recordSession(sessionObj);
            if (isLibraryPassage && onRecordRun) {
              onRecordRun(passage.id, { wpm: result.wpm, accuracy: result.accuracy });
            }
          };
          if (isSyncFlush) {
            persistWork();
          } else {
            startTransition(persistWork);
          }
        });
      }

      navigatingToResultRef.current = true;
      setIsFocusMode(false);
      navigate('/play/result', { state: payload });
    },
    [
      passage.id,
      passage.title,
      passage.type,
      passage.language,
      isCode,
      sessionType,
      sessionMode,
      isLibraryPassage,
      onRecordRun,
      resolvedBackTo,
      backLabel,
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
    passageText: passage.text,
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
    codeMode: isCode,
    tabSize,
    autoIndent,
    stopOnError: Boolean(settings.stopOnError),
  });

  const handleRestart = () => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    sessionMistakesRef.current = [];
    engine.reset();
  };

  const progressPct = passage.text.length
    ? Math.round((engine.typedText.length / passage.text.length) * 100)
    : 0;
  const nextChar =
    engine.status !== 'completed' ? passage.text[engine.typedText.length] || null : null;
  const nextComboGuide =
    symbolHintsBanner && nextChar ? getSymbolComboGuide(nextChar) : null;

  const extraToolbar = isCode ? (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1 font-bold" style={{ color: 'var(--kp-accent)' }}>
          <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
          Code Mode:
        </span>
        <label className="inline-flex items-center gap-1.5 font-semibold">
          <span>Tab</span>
          <select
            value={tabSize}
            onChange={(e) => setTabSize(Number(e.target.value))}
            className="rounded-lg border px-2 py-0.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <option value={2}>2 spaces</option>
            <option value={4}>4 spaces</option>
          </select>
        </label>
        <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={autoIndent}
            onChange={(e) => setAutoIndent(e.target.checked)}
            className="w-3.5 h-3.5"
          />
          <span>Auto-indent</span>
        </label>
        <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={showWhitespace}
            onChange={(e) => setShowWhitespace(e.target.checked)}
            className="w-3.5 h-3.5"
          />
          <span>Whitespace</span>
        </label>
      </div>
      {nextComboGuide && (
        <Badge color="var(--kp-accent)">
          Next “{nextChar}”: {nextComboGuide.instruction}
        </Badge>
      )}
    </div>
  ) : null;

  const statsRow = (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: 'Live WPM', value: engine.liveMetrics.wpm },
          { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
          { label: 'CPM', value: engine.liveMetrics.cpm },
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
        aria-label="Passage progress"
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
            isCode
              ? 'Code mode: Tab aligns spaces and Enter auto-indents the next line.'
              : 'Stay relaxed and keep an even tempo across punctuation.'
          }
        />
      </div>
    </div>
  );

  return (
    <PracticeLayout
      title={passage.title}
      badgeLabel={`${passage.type.toUpperCase()}${passage.language ? ` • ${passage.language.toUpperCase()}` : ''}`}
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
      disableTabRestart={isCode}
      extraToolbar={extraToolbar}
      statsRow={statsRow}
      bottomDock={bottomDock}
    >
      <TypingArea
        compact
        passage={{
          id: passage.id,
          category: passage.type.toUpperCase(),
          title: passage.title,
          text: passage.text,
        }}
        typedText={engine.typedText}
        status={engine.status}
        onKeyDown={engine.handleKeyDown}
        onCharacterInput={engine.processCharacter}
        onSequenceInput={engine.processSequence}
        onBackspaceInput={engine.processBackspace}
        onEnterInput={engine.processEnter}
        onTabInput={isCode ? engine.processTab : undefined}
        showTabButton={isCode}
        onResume={engine.resume}
        preserveWhitespace={isCode}
        showWhitespace={showWhitespace}
      />
    </PracticeLayout>
  );
}
