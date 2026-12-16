import { useState, useCallback, useRef, useEffect, useMemo, startTransition } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Gamepad2,
  Play,
  Flame,
  Trophy,
  Calendar,
  Lock,
  Sparkles,
  RotateCcw,
  Gift,
  Target,
} from 'lucide-react';
import { GAME_DEFINITIONS, getPassageForGame } from '../data/games/gameDefinitions';
import {
  GAME_DIFFICULTY_LEVELS,
  buildAdaptiveGameProfile,
} from '../utils/games/gameAdaptive';
import {
  computePerGameRecords,
  isDifficultyUnlocked,
  getDailyFeaturedGame,
} from '../utils/games/gameProgress';
import { useTypingEngine } from '../hooks/useTypingEngine';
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
import { PracticeLayout } from '../components/layout/PracticeLayout';
import { TypingArea } from '../components/typing/TypingArea';
import { VirtualKeyboard } from '../components/keyboard/VirtualKeyboard';
import { HanaPanelCompact } from '../components/companion/HanaPanel';
import { HanaCompanion } from '../components/companion/HanaCompanion';
import { BannerStrip } from '../components/art/BannerStrip';
import { pickMangaBubble } from '../data/companion/dialogue';
import { Art } from '../components/art/Art';
import { Card, Badge } from '../components/ui';
import { getGameIconMeta } from '../components/games/gameIcons';
import {
  canShowSticker,
  GAME_STICKER_IDS,
  resolveAvailableArt,
  resolveAvailableBanner,
} from '../utils/artworkPolicy';
import { formatDuration } from '../utils/typingMetrics';
import { SpaceTypingRaceGame } from '../components/games/SpaceTypingRaceGame';
import { FallingWordDefenseGame } from '../components/games/FallingWordDefenseGame';
import { TypingBossBattleGame } from '../components/games/TypingBossBattleGame';
import { KeyboardDungeonGame } from '../components/games/KeyboardDungeonGame';

export function GamesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    settings,
    sessions,
    lessonsProgress,
    stageProgress,
    stageAttempts,
    keyboardStats,
    timingStats,
    adaptiveProgress,
    setIsFocusMode,
  } = useApp();
  const {
    gameHistory,
    gameProgress,
    weeklyGameGoal,
    claimWeeklyGameGoal,
    profile,
    streaks,
    achievementsState,
    mistakeHistory,
    soundSettings,
    recordGameResult,
  } = useGamificationContext();

  const playerProfile = useMemo(
    () =>
      buildAdaptiveGameProfile({
        sessions,
        keyboardStats,
        adaptiveProgress,
        timingStats,
        gameHistory,
        mistakeHistory,
      }),
    [sessions, keyboardStats, adaptiveProgress, timingStats, gameHistory, mistakeHistory]
  );

  const perGameRecords = useMemo(
    () => computePerGameRecords(gameHistory, gameProgress),
    [gameHistory, gameProgress]
  );

  const dailyFeatured = useMemo(
    () => getDailyFeaturedGame(undefined, GAME_DEFINITIONS),
    []
  );

  const [selectedDifficulty, setSelectedDifficulty] = useState(
    () => playerProfile.recommendedDifficulty || 'standard'
  );
  const [activeGame, setActiveGame] = useState(null);
  const [activeDifficulty, setActiveDifficulty] = useState('standard');
  const [activeSeed, setActiveSeed] = useState(null);
  const [activeIsDaily, setActiveIsDaily] = useState(false);

  const [passage, setPassage] = useState('');
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [comboScore, setComboScore] = useState(0);
  const [errorsInRun, setErrorsInRun] = useState(0);

  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const comboScoreRef = useRef(0);
  const submittedRunRef = useRef(false);
  const navigatingToResultRef = useRef(false);
  const sessionMistakesRef = useRef([]);

  useEffect(() => {
    setIsFocusMode(Boolean(activeGame));
    return () => setIsFocusMode(false);
  }, [activeGame, setIsFocusMode]);

  useEffect(() => {
    return () => {
      if (!navigatingToResultRef.current) {
        flushAllDeferredPersistenceSync();
      }
    };
  }, []);

  const startGame = useCallback(
    (game, { difficulty = selectedDifficulty, seed = null, isDailyFeatured = false } = {}) => {
      flushAllDeferredPersistenceSync();
      const safeDiff = isDifficultyUnlocked(game.id, difficulty, perGameRecords)
        ? difficulty
        : 'ace';
      const runSeed = seed || `${game.id}_${Date.now()}`;
      submittedRunRef.current = false;
      navigatingToResultRef.current = false;
      sessionMistakesRef.current = [];
      comboRef.current = 0;
      maxComboRef.current = 0;
      comboScoreRef.current = 0;

      setActiveGame(game);
      setActiveDifficulty(safeDiff);
      setActiveSeed(runSeed);
      setActiveIsDaily(Boolean(isDailyFeatured));

      if (game.engineType === 'classic') {
        setPassage(
          getPassageForGame(game.id, {
            seed: runSeed,
            playerProfile,
            difficultyId: safeDiff,
          })
        );
      }
      setCombo(0);
      setMaxCombo(0);
      setComboScore(0);
      setErrorsInRun(0);
    },
    [selectedDifficulty, perGameRecords, playerProfile]
  );

  useEffect(() => {
    const autoId = location.state?.autoGameId;
    if (!autoId) return;
    const found = GAME_DEFINITIONS.find((g) => g.id === autoId);
    if (found) {
      startGame(found, {
        difficulty: location.state?.difficulty || selectedDifficulty,
        seed: location.state?.seed || null,
      });
    }
  }, [location.state, startGame, selectedDifficulty]);

  const finishAndNavigateToResult = useCallback(
    ({
      metrics,
      score,
      passed,
      failedSurvival = false,
      mistakes = [],
      maxComboVal = 0,
      extraStats = null,
      placement = null,
      waveReached = null,
    }) => {
      if (!activeGame || submittedRunRef.current) return;
      submittedRunRef.current = true;

      const sessionId = `game_${activeGame.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const run = {
        id: sessionId,
        gameId: activeGame.id,
        title: activeGame.title,
        score,
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        maxCombo: maxComboVal,
        errors: metrics.incorrectKeystrokes,
        totalKeystrokes: metrics.totalKeystrokes,
        passed,
        failedSurvival,
        difficulty: activeDifficulty,
        seed: activeSeed,
        isDailyFeatured: activeIsDaily,
        ...(placement !== null ? { placement } : {}),
        ...(waveReached !== null ? { waveReached } : {}),
        durationSeconds: Math.round(metrics.elapsedSeconds),
        timestamp: new Date().toISOString(),
      };

      const newBadges = predictNewBadgesInMemory({
        sessions,
        lessonsProgress,
        stageProgress,
        stageAttempts,
        keyboardStats,
        longestStreak: streaks.longestStreak,
        flags: profile.flags || {},
        unlockedAchievements: achievementsState?.unlocked || {},
      });

      const prevGameBest = perGameRecords[activeGame.id]?.bestWpm || 0;
      const modeBest = computeModePersonalBest({
        sessions,
        context: 'play',
        subType: 'game',
      });
      const compareBest = prevGameBest || modeBest.bestWpm || 0;
      const isPersonalBest = compareBest > 0 && metrics.wpm > compareBest;

      const payload = buildResultPayload({
        context: 'play',
        subType: 'game',
        sessionId,
        sourceId: activeGame.id,
        badgeLabel: `${activeGame.subtitle} • ${activeDifficulty.toUpperCase()}`,
        title: activeGame.title,
        subtitle: failedSurvival
          ? 'Out of Lives'
          : passed
          ? 'Challenge Complete'
          : 'Try Again',
        metrics,
        explicitScore: score,
        explicitPassed: passed && !failedSurvival,
        previousWpm: compareBest || null,
        previousAccuracy: perGameRecords[activeGame.id]?.bestAccuracy || modeBest.bestAccuracy || null,
        deltaLabel: compareBest ? `vs best ${compareBest}` : '',
        isPersonalBest,
        xpType: metrics.totalKeystrokes >= 5 ? 'game' : null,
        xpId: sessionId,
        xpProfile: profile,
        newBadges,
        timingSummary: metrics.timingSummary,
        sessionMistakes: mistakes,
        extraStats: extraStats || { label: `Max Combo: ${maxComboVal}` },
        primaryAction: {
          label: 'New Run',
          to: '/games',
          state: { autoGameId: activeGame.id, difficulty: activeDifficulty, nonce: Date.now() },
          disabled: false,
        },
        retryAction: {
          label: 'Replay Seed',
          to: '/games',
          state: {
            autoGameId: activeGame.id,
            difficulty: activeDifficulty,
            seed: activeSeed,
            nonce: Date.now(),
          },
          replace: true,
        },
        backAction: {
          label: 'All Games',
          to: '/games',
        },
      });

      saveLastResult(payload);

      if (metrics.totalKeystrokes >= 5 && metrics.elapsedSeconds >= 1) {
        scheduleDeferredTask(sessionId, (isSyncFlush) => {
          const persistWork = () => recordGameResult(run);
          if (isSyncFlush) {
            persistWork();
          } else {
            startTransition(persistWork);
          }
        });
      }

      navigatingToResultRef.current = true;
      setActiveGame(null);
      setIsFocusMode(false);
      navigate('/play/result', { state: payload });
    },
    [
      activeGame,
      activeDifficulty,
      activeSeed,
      activeIsDaily,
      sessions,
      lessonsProgress,
      stageProgress,
      stageAttempts,
      keyboardStats,
      streaks.longestStreak,
      profile,
      achievementsState,
      perGameRecords,
      recordGameResult,
      setIsFocusMode,
      navigate,
    ]
  );

  // Classic engine callback (Speed Burst, Combo Multiplier, Daily Challenge, Survival Mode)
  const handleClassicComplete = useCallback(
    (metrics, failedSurvival = false) => {
      if (!activeGame) return;
      const diffMeta =
        GAME_DIFFICULTY_LEVELS.find((d) => d.id === activeDifficulty) || GAME_DIFFICULTY_LEVELS[1];
      const baseScore =
        activeGame.id === 'combo-mode'
          ? comboScoreRef.current
          : Math.round(metrics.wpm * (metrics.accuracy / 100) * 10);
      const finalScore = Math.round(baseScore * diffMeta.multiplier);
      finishAndNavigateToResult({
        metrics,
        score: finalScore,
        passed: !failedSurvival,
        failedSurvival,
        mistakes: sessionMistakesRef.current,
        maxComboVal: maxComboRef.current,
      });
    },
    [activeGame, activeDifficulty, finishAndNavigateToResult]
  );

  const handleKeyAttempt = useCallback(
    ({ expectedChar, typedChar, isCorrect, position, word }) => {
      soundManager.playKey(isCorrect, soundSettings);
      if (isCorrect) {
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        maxComboRef.current = Math.max(maxComboRef.current, nextCombo);
        const mult = Math.min(5, 1 + Math.floor(nextCombo / 10));
        comboScoreRef.current += 10 * mult;
        setCombo(nextCombo);
        setMaxCombo(maxComboRef.current);
        setComboScore(comboScoreRef.current);
      } else {
        comboRef.current = 0;
        setCombo(0);
        setErrorsInRun((prev) => prev + 1);
        if (sessionMistakesRef.current.length < 30) {
          sessionMistakesRef.current.push({
            expected: expectedChar,
            typed: typedChar,
            position,
            word,
            sourceId: activeGame?.id || 'game',
            timestamp: new Date().toISOString(),
          });
        }
      }
    },
    [soundSettings, activeGame]
  );

  const isClassicActive = Boolean(activeGame && activeGame.engineType === 'classic');
  const engine = useTypingEngine({
    passageText: isClassicActive ? passage : '',
    modeSeconds: isClassicActive ? activeGame?.durationSeconds || 0 : 0,
    onComplete: (m) => handleClassicComplete(m, false),
    onKeyAttempt: handleKeyAttempt,
    stopOnError: Boolean(settings.stopOnError),
  });

  useEffect(() => {
    if (
      isClassicActive &&
      activeGame?.maxErrors &&
      errorsInRun >= activeGame.maxErrors &&
      engine.status === 'running' &&
      !submittedRunRef.current
    ) {
      handleClassicComplete(engine.liveMetrics, true);
    }
  }, [isClassicActive, activeGame, errorsInRun, engine.status, engine.liveMetrics, handleClassicComplete]);

  const retryClassicGame = () => {
    if (!activeGame) return;
    startGame(activeGame, { difficulty: activeDifficulty, seed: activeSeed, isDailyFeatured: activeIsDaily });
    engine.reset();
  };

  // Route interactive Phase 8 engines cleanly inside Focus Mode
  if (activeGame && activeGame.engineType !== 'classic') {
    const exitInteractive = () => {
      setActiveGame(null);
      setIsFocusMode(false);
    };
    const commonProps = {
      game: activeGame,
      difficultyId: activeDifficulty,
      seed: activeSeed,
      playerProfile,
      soundSettings,
      onComplete: finishAndNavigateToResult,
      onExit: exitInteractive,
    };
    if (activeGame.engineType === 'race') return <SpaceTypingRaceGame {...commonProps} />;
    if (activeGame.engineType === 'defense') return <FallingWordDefenseGame {...commonProps} />;
    if (activeGame.engineType === 'boss') return <TypingBossBattleGame {...commonProps} />;
    if (activeGame.engineType === 'dungeon') return <KeyboardDungeonGame {...commonProps} />;
  }

  // Classic typing engine Focus Mode
  if (activeGame) {
    const multiplier = Math.min(5, 1 + Math.floor(combo / 10));
    const displayTime =
      engine.remainingSeconds !== null
        ? formatDuration(engine.remainingSeconds)
        : formatDuration(engine.elapsedSeconds);
    const progressPct = passage.length
      ? Math.round((engine.typedText.length / passage.length) * 100)
      : 0;
    const nextChar = passage[engine.typedText.length] || null;

    const statsRow = (
      <div className="space-y-1.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div
            className="rounded-xl border px-3 py-1.5 flex items-center justify-between"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>WPM</span>
            <span className="text-base sm:text-lg font-extrabold font-mono-typing">{engine.liveMetrics.wpm}</span>
          </div>
          <div
            className="rounded-xl border px-3 py-1.5 flex items-center justify-between"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              {activeGame.id === 'combo-mode' ? 'Combo' : 'Accuracy'}
            </span>
            <span className="text-base sm:text-lg font-extrabold font-mono-typing inline-flex items-center gap-1">
              {activeGame.id === 'combo-mode' ? (
                <>
                  <Flame className="w-4 h-4" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
                  {combo} ({multiplier}x)
                </>
              ) : (
                `${engine.liveMetrics.accuracy}%`
              )}
            </span>
          </div>
          <div
            className="rounded-xl border px-3 py-1.5 flex items-center justify-between"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              {activeGame.maxErrors ? 'Lives' : 'Best Combo'}
            </span>
            <span className="text-base sm:text-lg font-extrabold font-mono-typing">
              {activeGame.maxErrors ? Math.max(0, activeGame.maxErrors - errorsInRun) : maxCombo}
            </span>
          </div>
          <div
            className="rounded-xl border px-3 py-1.5 flex items-center justify-between"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              {activeGame.id === 'combo-mode' ? 'Score' : 'Errors'}
            </span>
            <span className="text-base sm:text-lg font-extrabold font-mono-typing">
              {activeGame.id === 'combo-mode' ? comboScore : errorsInRun}
            </span>
          </div>
        </div>
        <progress
          className="kp-progress"
          value={progressPct}
          max={100}
          aria-valuenow={progressPct}
          aria-label="Game passage progress"
        />
      </div>
    );

    const bottomDock = (
      <div className="space-y-1.5">
        <VirtualKeyboard
          nextChar={nextChar}
          upcomingChar={passage[engine.typedText.length + 1] || null}
          showFingerColors={settings.showFingerHints}
          respectDisplaySetting
          compact
          showMergedFingerGuide
        />
        <div className="hidden lg:block">
          <HanaPanelCompact
            expression={combo >= 20 ? 'celebrate' : engine.status === 'running' ? 'focused' : 'idle'}
            message={
              combo >= 20
                ? `Unstoppable ${combo}x combo! Keep that clean flow going!`
                : activeGame.description
            }
          />
        </div>
      </div>
    );

    return (
      <PracticeLayout
        title={activeGame.title}
        badgeLabel={`${activeGame.subtitle} • ${activeDifficulty}`}
        timerText={displayTime}
        progressPct={progressPct}
        accuracyPct={engine.liveMetrics.accuracy}
        status={engine.status}
        onExit={() => {
          engine.reset();
          setActiveGame(null);
          setIsFocusMode(false);
        }}
        onPause={engine.pause}
        onResume={engine.resume}
        onRestart={retryClassicGame}
        statsRow={statsRow}
        bottomDock={bottomDock}
      >
        <TypingArea
          compact
          passage={{ id: activeGame.id, category: activeGame.title, title: activeGame.subtitle, text: passage }}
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

  const showStickers = canShowSticker(settings?.artworkLevel || 'full');
  const arcadeGames = GAME_DEFINITIONS.filter((g) => g.engineType !== 'classic');
  const classicGames = GAME_DEFINITIONS.filter((g) => g.engineType === 'classic');

  const renderGameCard = (game) => {
    const cardArtId = resolveAvailableArt(`game.${game.id}`, GAME_STICKER_IDS[game.id]);
    const iconMeta = getGameIconMeta(game.id);
    const GameIcon = iconMeta.icon;
    const rec = perGameRecords[game.id];
    const diffLocked = selectedDifficulty === 'master' && !isDifficultyUnlocked(game.id, 'master', perGameRecords);

    return (
      <div
        key={game.id}
        className={`kp-glass-panel rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3.5 bg-gradient-to-br ${game.accent}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="w-6 h-6 rounded-lg border inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
              >
                <GameIcon className="w-3.5 h-3.5" style={{ color: iconMeta.color }} aria-hidden="true" />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
                {game.subtitle}
              </span>
              <Badge>{game.difficultyLabel}</Badge>
              {rec?.masterUnlocked && <Badge>Master Open</Badge>}
            </div>
            <h3 className="text-base sm:text-lg font-extrabold">{game.title}</h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
              {game.description}
            </p>
            <p className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              {game.adaptiveFocus}
            </p>
          </div>
          {showStickers && cardArtId && (
            <Art
              id={cardArtId}
              decorative
              style={{ height: 60, width: 60 }}
              className="object-contain shrink-0 select-none"
            />
          )}
        </div>

        {/* Personal Record Row */}
        <div
          className="rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        >
          <span style={{ color: 'var(--kp-text-muted)' }}>
            Best Score: <strong style={{ color: 'var(--kp-text)' }}>{rec?.bestScore ? rec.bestScore.toLocaleString() : '—'}</strong>
          </span>
          <span style={{ color: 'var(--kp-text-muted)' }}>
            Best WPM: <strong style={{ color: 'var(--kp-text)' }}>{rec?.bestWpm || '—'}</strong>
          </span>
          <span style={{ color: 'var(--kp-text-muted)' }}>
            Runs: <strong style={{ color: 'var(--kp-text)' }}>{rec?.runsCount || 0}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={diffLocked}
            onClick={() => startGame(game, { difficulty: selectedDifficulty })}
            className="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
          >
            {diffLocked ? (
              <>
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Win 2 Runs (88%+) for Master
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Play {game.title}
              </>
            )}
          </button>
          {diffLocked && (
            <button
              type="button"
              onClick={() => startGame(game, { difficulty: 'ace' })}
              className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
              style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-accent)' }}
            >
              Play Ace Instead
            </button>
          )}
        </div>
      </div>
    );
  };

  const dailyDone = Boolean(gameProgress?.dailyCompletedDates?.[dailyFeatured?.dateKey]);

  return (
    <div className="space-y-6">
      <BannerStrip bannerId={resolveAvailableBanner('banner.arcade', 'banner.stars')} heightClass="min-h-28 sm:min-h-32 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <Gamepad2 className="w-7 h-7" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
              Typing Games &amp; Challenges
            </h1>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
              Adaptive missions &amp; arcade sprints calibrated to your {playerProfile.baselineWpm} WPM profile.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <Badge>Win Streak: {gameProgress?.consecutiveWins || 0}</Badge>
            {playerProfile.weakKeys?.length > 0 && (
              <Badge>Adaptive Focus: {playerProfile.weakKeys.slice(0, 3).map((k) => k.toUpperCase()).join(', ')}</Badge>
            )}
          </div>
        </div>
      </BannerStrip>

      {/* Featured Daily Game + Weekly Game Goal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {dailyFeatured?.game && (
          <Card className="p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1" style={{ color: 'var(--kp-accent)' }}>
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  Daily Featured Game ({dailyFeatured.dateKey})
                </div>
                <h2 className="text-base font-extrabold">{dailyFeatured.game.title}</h2>
                <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                  Deterministic daily seed • Clear on Standard or higher with smooth accuracy!
                </p>
              </div>
              <Badge>{dailyDone ? 'Completed Today' : 'Open'}</Badge>
            </div>
            <button
              type="button"
              onClick={() =>
                startGame(dailyFeatured.game, {
                  difficulty: 'standard',
                  seed: dailyFeatured.seed,
                  isDailyFeatured: true,
                })
              }
              className="min-h-10 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer w-fit"
              style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              {dailyDone ? 'Replay Daily Game' : 'Start Daily Featured Game'}
            </button>
          </Card>
        )}

        <Card className="p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 flex-1 min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1" style={{ color: 'var(--kp-accent-pink)' }}>
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                Weekly Arcade Goal ({weeklyGameGoal.weekKey})
              </div>
              <h2 className="text-base font-extrabold">{weeklyGameGoal.title}</h2>
              <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                {weeklyGameGoal.description} ({weeklyGameGoal.currentRuns}/{weeklyGameGoal.targetRuns} wins • {weeklyGameGoal.distinctModes} modes played)
              </p>
            </div>
            <Badge>+{weeklyGameGoal.xpReward} XP</Badge>
          </div>
          <div className="space-y-2">
            <progress
              className="kp-progress"
              value={weeklyGameGoal.pct}
              max={100}
              aria-label="Weekly arcade goal progress"
            />
            {weeklyGameGoal.completed && !weeklyGameGoal.claimed ? (
              <button
                type="button"
                onClick={claimWeeklyGameGoal}
                className="min-h-10 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                style={{ backgroundColor: 'var(--kp-success)', color: 'var(--kp-accent-contrast)' }}
              >
                <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                Claim Weekly +{weeklyGameGoal.xpReward} XP
              </button>
            ) : (
              <div className="text-xs font-bold" style={{ color: weeklyGameGoal.claimed ? 'var(--kp-success)' : 'var(--kp-text-soft)' }}>
                {weeklyGameGoal.claimed
                  ? 'Weekly bonus claimed! Keep climbing personal records.'
                  : `${Math.max(0, weeklyGameGoal.targetRuns - weeklyGameGoal.currentRuns)} more valid game wins this week to claim +${weeklyGameGoal.xpReward} XP.`}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Difficulty Selector */}
      <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-bold flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
          <span>Challenge Difficulty</span>
          <span className="font-normal" style={{ color: 'var(--kp-text-muted)' }}>
            (Recommended for you: {playerProfile.recommendedDifficulty})
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Game difficulty selection">
          {GAME_DIFFICULTY_LEVELS.map((diff) => {
            const active = selectedDifficulty === diff.id;
            return (
              <button
                key={diff.id}
                type="button"
                onClick={() => setSelectedDifficulty(diff.id)}
                className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-subtle)',
                  borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                  color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text)',
                }}
              >
                {diff.label} ({diff.multiplier}x)
              </button>
            );
          })}
        </div>
      </Card>

      {/* Academy Arcade Modes (4 Interactive Engines) */}
      <section aria-label="Academy arcade games" className="space-y-3">
        <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
          <Trophy className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
          Academy Interactive Modes
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {arcadeGames.map(renderGameCard)}
        </div>
      </section>

      {/* Classic Sprint & Endurance Modes */}
      <section aria-label="Classic typing games" className="space-y-3">
        <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
          <Flame className="w-4 h-4" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
          Classic Speed &amp; Precision Modes
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {classicGames.map(renderGameCard)}
        </div>
      </section>

      <HanaCompanion
        expression="cheer"
        title="Hana • Arcade"
        badgeText="Combo Arena"
        size={88}
        variant="main"
        animate="float"
        message={pickMangaBubble({ situation: 'games', context: { totalSessions: gameHistory.length } })}
      />

      {/* Isolated Game History with Replay Support */}
      <section
        aria-label="Recent game runs"
        className="kp-glass-panel rounded-2xl border p-5 space-y-3"
      >
        <h2 className="text-base font-bold">Recent Game History</h2>
        {gameHistory.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            No game runs recorded yet. Pick a mode above to set your first high score!
          </p>
        ) : (
          <ul className="divide-y" style={{ borderColor: 'var(--kp-border)' }}>
            {gameHistory.slice(0, 10).map((run) => {
              const targetGame = GAME_DEFINITIONS.find((g) => g.id === run.gameId);
              const passed = run.passed !== false && !run.failedSurvival;
              return (
                <li
                  key={run.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  style={{ borderColor: 'var(--kp-border)' }}
                >
                  <div className="min-w-0">
                    <span className="font-bold">{run.title}</span>
                    {run.difficulty && (
                      <span className="ml-1.5 uppercase text-[10px] font-extrabold px-1.5 py-0.5 rounded border" style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}>
                        {run.difficulty}
                      </span>
                    )}
                    <span className="ml-2" style={{ color: 'var(--kp-text-soft)' }}>
                      {run.wpm} WPM • {run.accuracy}% acc • Max combo {run.maxCombo || 0} • {passed ? 'Cleared' : 'Missed'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold" style={{ color: 'var(--kp-accent)' }}>
                      {run.score} pts
                    </span>
                    {targetGame && (
                      <button
                        type="button"
                        onClick={() =>
                          startGame(targetGame, {
                            difficulty: run.difficulty || 'standard',
                            seed: run.seed || null,
                          })
                        }
                        className="min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer"
                        style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        Replay
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
