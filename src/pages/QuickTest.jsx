import { useState, useCallback, useRef, useEffect, startTransition } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Play, Shuffle, Timer, Sparkles } from 'lucide-react';
import { PASSAGES, getRandomPassage } from '../data/passages';
import { useTypingEngine, DURATION_OPTIONS } from '../hooks/useTypingEngine';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { buildResultPayload, predictNewBadgesInMemory } from '../utils/resultBuilder';
import { computeModePersonalBest } from '../utils/features6E4';
import { saveLastResult } from '../utils/storage';
import {
  scheduleDeferredTask,
  flushAllDeferredPersistenceSync,
} from '../utils/deferredPersistence';
import { soundManager } from '../utils/soundManager';
import { formatDuration } from '../utils/typingMetrics';
import { getLocalDateKey } from '../data/missions/dailyMissions';
import { buildDailyWarmupPassage, getDailyWarmupStatus } from '../utils/dailyWarmup';
import { PracticeLayout } from '../components/layout/PracticeLayout';
import { TypingArea } from '../components/typing/TypingArea';
import { VirtualKeyboard } from '../components/keyboard/VirtualKeyboard';
import { HanaPanelCompact } from '../components/companion/HanaPanel';
import { PipCompanion } from '../components/companion/PipCompanion';
import { pickMangaBubble } from '../data/companion/dialogue';
import { PageHeader, Card, Badge } from '../components/ui';

export function QuickTest() {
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
    recordSession,
    recordKeyAttempt,
  } = useApp();
  const {
    soundSettings,
    profile,
    streaks,
    achievementsState,
    recordMistake,
    recordActivityOutcome,
  } = useGamificationContext();

  const [selectedMode, setSelectedMode] = useState(30);
  const [passage, setPassage] = useState(() => PASSAGES[0]);
  const [isWarmupMode, setIsWarmupMode] = useState(false);
  const [inFocus, setInFocus] = useState(false);

  const todayKey = getLocalDateKey();
  const warmupStatus = getDailyWarmupStatus(sessions, todayKey);

  const submittedRunRef = useRef(false);
  const navigatingToResultRef = useRef(false);
  const sessionMistakesRef = useRef([]);

  // Sync focus mode to AppContext shell
  useEffect(() => {
    setIsFocusMode(inFocus);
    return () => setIsFocusMode(false);
  }, [inFocus, setIsFocusMode]);

  // Flush pending writes when leaving setup or aborted session (not when transitioning to /result)
  useEffect(() => {
    return () => {
      if (!navigatingToResultRef.current) {
        flushAllDeferredPersistenceSync();
      }
    };
  }, []);

  const launchDailyWarmup = useCallback(() => {
    const warmupText = buildDailyWarmupPassage({
      dateKey: todayKey,
      stageProgress,
      keyboardStats,
    });
    setSelectedMode(120);
    setIsWarmupMode(true);
    setPassage({
      id: `daily-warmup-${todayKey}`,
      category: 'Daily Warm-Up',
      title: 'Optional 2-Minute Warm-Up',
      text: warmupText,
    });
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionMistakesRef.current = [];
    setInFocus(true);
  }, [todayKey, stageProgress, keyboardStats]);

  // Support deep links / autoStart from ResultPage or Dashboard ("2-Min Daily Warm-Up")
  useEffect(() => {
    const st = location.state;
    if (!st || typeof st !== 'object') return;
    if (st.warmup) {
      launchDailyWarmup();
      return;
    }
    setIsWarmupMode(false);
    if (st.selectedMode !== undefined) {
      setSelectedMode(st.selectedMode);
    }
    if (st.newPassage) {
      setPassage((prev) => getRandomPassage(prev.id));
    } else if (st.passageId) {
      const found = PASSAGES.find((p) => p.id === st.passageId);
      if (found) setPassage(found);
    }
    if (st.autoStart) {
      submittedRunRef.current = false;
      navigatingToResultRef.current = false;
      sessionMistakesRef.current = [];
      setInFocus(true);
    }
  }, [location.state, launchDailyWarmup]);

  const modeConfig = DURATION_OPTIONS.find((d) => d.id === selectedMode) || DURATION_OPTIONS[1];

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

      const sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const modeBest = computeModePersonalBest({
        sessions,
        context: 'quick-test',
        subType: 'quick-test',
      });
      const prevBestWpm = modeBest.bestWpm;
      const isPersonalBest = prevBestWpm > 0 && result.wpm > prevBestWpm;
      const noBackspace = result.completedPassage && !result.usedBackspace;
      const typedSecret = result.typedSecretCallsign;

      const sessionObj = {
        id: sessionId,
        type: isWarmupMode ? 'daily-warmup' : 'quick-test',
        timestamp: new Date().toISOString(),
        passageId: passage.id,
        passageTitle: passage.title,
        mode: isWarmupMode ? 'Daily Warm-Up' : result.mode,
        wpm: result.wpm,
        cpm: result.cpm,
        accuracy: result.accuracy,
        errorPercentage: result.errorPercentage,
        correctChars: result.correctChars,
        correctKeystrokes: result.correctKeystrokes,
        incorrectKeystrokes: result.incorrectKeystrokes,
        totalKeystrokes: result.totalKeystrokes,
        durationSeconds: Math.round(result.elapsedSeconds),
      };

      const nextFlags = { ...(profile.flags || {}) };
      if (isPersonalBest) nextFlags.beatPersonalBestCount = (nextFlags.beatPersonalBestCount || 0) + 1;
      if (noBackspace) nextFlags.hasNoBackspaceSession = true;
      if (typedSecret) nextFlags.typedSecretCallsign = true;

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
              flags: nextFlags,
              unlockedAchievements: achievementsState?.unlocked || {},
            })
          : [];

      const payload = buildResultPayload({
        context: 'quick-test',
        sessionId,
        sourceId: passage.id,
        badgeLabel: `Quick Test • ${modeConfig.label}`,
        title: passage.title,
        subtitle: passage.category,
        metrics: result,
        explicitPassed: true,
        previousWpm: prevBestWpm || null,
        previousAccuracy: modeBest.bestAccuracy || null,
        deltaLabel: prevBestWpm ? `vs ${modeBest.modeLabel} ${prevBestWpm}` : '',
        isPersonalBest,
        xpType: result.totalKeystrokes > 0 ? 'quick-test' : null,
        xpId: sessionId,
        xpProfile: profile,
        newBadges,
        timingSummary: result.timingSummary,
        sessionMistakes: sessionMistakesRef.current,
        primaryAction: {
          label: 'New Passage',
          to: '/quick-test',
          state: { autoStart: true, newPassage: true, selectedMode },
          disabled: false,
        },
        retryAction: {
          label: 'Try Again',
          to: '/quick-test',
          state: { autoStart: true, passageId: passage.id, selectedMode },
          replace: true,
        },
        backAction: {
          label: 'Back to Setup',
          to: '/quick-test',
        },
      });

      saveLastResult(payload);

      if (result.totalKeystrokes > 0) {
        scheduleDeferredTask(sessionId, (isSyncFlush) => {
          const persistWork = () => {
            recordSession(sessionObj);
            recordActivityOutcome({
              type: 'quick-test',
              id: sessionId,
              sessionId,
              passed: true,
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
      }

      navigatingToResultRef.current = true;
      setInFocus(false);
      setIsFocusMode(false);
      navigate('/quick-test/result', { state: payload });
    },
    [
      passage,
      modeConfig.label,
      selectedMode,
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
      recordActivityOutcome,
      setIsFocusMode,
      navigate,
    ]
  );

  const engine = useTypingEngine({
    passageText: inFocus ? passage.text : '',
    modeSeconds: modeConfig.seconds,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
    stopOnError: Boolean(settings.stopOnError),
  });

  const startFocusSession = () => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionMistakesRef.current = [];
    engine.reset();
    setInFocus(true);
  };

  const handleRestart = () => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    sessionMistakesRef.current = [];
    engine.reset();
  };

  const handleExitFocus = () => {
    engine.reset();
    setInFocus(false);
    setIsFocusMode(false);
  };

  if (inFocus) {
    const displayTime =
      engine.remainingSeconds !== null
        ? formatDuration(engine.remainingSeconds)
        : formatDuration(engine.elapsedSeconds);
    const progressPct = passage.text.length
      ? Math.round((engine.typedText.length / passage.text.length) * 100)
      : 0;
    const nextChar = passage.text[engine.typedText.length] || null;

    const pickerItems = DURATION_OPTIONS.map((opt) => ({
      id: String(opt.id),
      label: opt.label,
      sublabel: opt.seconds > 0 ? `${opt.seconds}s timed sprint` : 'Finish entire passage',
      unlocked: true,
      completed: false,
      active: selectedMode === opt.id,
      onSelect: () => {
        submittedRunRef.current = false;
        sessionMistakesRef.current = [];
        setSelectedMode(opt.id);
      },
    }));

    const statsRow = (
      <div className="space-y-1.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Live WPM', value: engine.liveMetrics.wpm },
            { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
            { label: 'CPM', value: engine.liveMetrics.cpm },
            { label: 'Errors', value: engine.liveMetrics.incorrectKeystrokes },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border px-3 py-1.5 flex items-center justify-between"
              style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
            >
              <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
                {metric.label}
              </span>
              <span className="text-base sm:text-lg font-extrabold font-mono-typing">{metric.value}</span>
            </div>
          ))}
        </div>
        <progress
          className="kp-progress"
          value={progressPct}
          max={100}
          aria-valuenow={progressPct}
          aria-label="Quick test passage progress"
        />
      </div>
    );

    const bottomDock = (
      <div className="space-y-1.5">
        <VirtualKeyboard
          nextChar={nextChar}
          upcomingChar={passage.text[engine.typedText.length + 1] || null}
          showFingerColors={settings.showFingerHints}
          respectDisplaySetting
          compact
          showMergedFingerGuide
        />
        <div className="hidden lg:block">
          <HanaPanelCompact
            expression={
              engine.status === 'running'
                ? 'focused'
                : engine.status === 'paused'
                ? 'sleepy'
                : 'idle'
            }
            message={
              engine.status === 'running'
                ? 'Eyes on the line—steady rhythm builds effortless WPM!'
                : 'Type the first character when you are ready.'
            }
          />
        </div>
      </div>
    );

    return (
      <PracticeLayout
        title={`Quick Test • ${passage.title}`}
        badgeLabel={modeConfig.label}
        timerText={displayTime}
        progressPct={progressPct}
        accuracyPct={engine.liveMetrics.accuracy}
        status={engine.status}
        onExit={handleExitFocus}
        onPause={engine.pause}
        onResume={engine.resume}
        onRestart={handleRestart}
        pickerLabel="Timer Mode"
        pickerItems={pickerItems}
        statsRow={statsRow}
        bottomDock={bottomDock}
      >
        <TypingArea
          compact
          passage={passage}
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
    <div className="space-y-5 max-w-4xl mx-auto">
      <PageHeader
        title="Quick Test"
        subtitle="Pick a timer duration and passage below, then launch full-screen focus mode."
      />

      <Card className="p-5 sm:p-6 space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--kp-text-soft)' }}>
            <Timer className="w-3.5 h-3.5" aria-hidden="true" />
            Test Duration
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Test duration mode">
            {DURATION_OPTIONS.map((opt) => {
              const active = !isWarmupMode && selectedMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setIsWarmupMode(false);
                    setSelectedMode(opt.id);
                  }}
                  aria-pressed={active}
                  className="min-h-11 px-4 py-2 rounded-xl border text-xs sm:text-sm font-extrabold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-subtle)',
                    borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                    color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
            <button
              type="button"
              data-testid="daily-warmup-btn"
              onClick={launchDailyWarmup}
              className="min-h-11 px-4 py-2 rounded-xl border text-xs sm:text-sm font-extrabold cursor-pointer inline-flex items-center gap-1.5"
              style={{
                backgroundColor: isWarmupMode ? 'var(--kp-accent)' : 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-accent)',
                color: isWarmupMode ? 'var(--kp-accent-contrast)' : 'var(--kp-accent)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>2-Min Warm-Up{warmupStatus.completedToday ? ' ✓' : ''}</span>
            </button>
          </div>
        </div>

        <div
          className="rounded-2xl border p-4 space-y-2"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge>{passage.category}</Badge>
              <span className="text-sm font-extrabold">{passage.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setPassage((prev) => getRandomPassage(prev.id))}
              className="min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              Shuffle Passage
            </button>
          </div>
          <p className="text-xs sm:text-sm font-mono-typing line-clamp-3 leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
            {passage.text}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
            <Sparkles className="w-4 h-4 text-pink-500" aria-hidden="true" />
            <span>
              Your avg: <strong>{summary.avgWpm} WPM</strong> • Best: <strong>{summary.bestWpm} WPM</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={startFocusSession}
            className="min-h-11 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer shadow-sm"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            Start Practice
          </button>
        </div>
      </Card>

      <PipCompanion
        expression="idle"
        bubbleVariant="motivation"
        size={88}
        variant="main"
        title="Pip • Quick Test Coach"
        badgeText="Ready"
        message={pickMangaBubble({ situation: 'focus', context: { seed: passage.id } })}
      />
    </div>
  );
}
