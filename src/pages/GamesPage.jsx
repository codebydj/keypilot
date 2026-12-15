import { useState, useCallback, useRef, useEffect, startTransition } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Gamepad2, Play, Flame } from 'lucide-react';
import { GAME_DEFINITIONS, getPassageForGame } from '../data/games/gameDefinitions';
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
import { BannerStrip } from '../components/art/BannerStrip';
import { Art } from '../components/art/Art';
import { canShowSticker, GAME_STICKER_IDS } from '../utils/artworkPolicy';
import { formatDuration } from '../utils/typingMetrics';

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
    summary,
    setIsFocusMode,
  } = useApp();
  const {
    gameHistory,
    profile,
    streaks,
    achievementsState,
    soundSettings,
    recordGameResult,
  } = useGamificationContext();

  const [activeGame, setActiveGame] = useState(null);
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

  const startGame = useCallback((game) => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionMistakesRef.current = [];
    comboRef.current = 0;
    maxComboRef.current = 0;
    comboScoreRef.current = 0;
    setActiveGame(game);
    setPassage(getPassageForGame(game.id));
    setCombo(0);
    setMaxCombo(0);
    setComboScore(0);
    setErrorsInRun(0);
  }, []);

  useEffect(() => {
    const autoId = location.state?.autoGameId;
    if (!autoId) return;
    const found = GAME_DEFINITIONS.find((g) => g.id === autoId);
    if (found) startGame(found);
  }, [location.state, startGame]);

  const handleComplete = useCallback(
    (metrics, failedSurvival = false) => {
      if (!activeGame || submittedRunRef.current) return;
      submittedRunRef.current = true;

      const finalScore =
        activeGame.id === 'combo-mode'
          ? comboScoreRef.current
          : Math.round(metrics.wpm * (metrics.accuracy / 100) * 10);

      const sessionId = `game_${activeGame.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const run = {
        id: sessionId,
        gameId: activeGame.id,
        title: activeGame.title,
        score: finalScore,
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        maxCombo: maxComboRef.current,
        errors: metrics.incorrectKeystrokes,
        failedSurvival,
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

      const modeBest = computeModePersonalBest({
        sessions,
        context: 'play',
        subType: 'game',
      });
      const isPersonalBest = modeBest.bestWpm > 0 && metrics.wpm > modeBest.bestWpm;

      const payload = buildResultPayload({
        context: 'play',
        subType: 'game',
        sessionId,
        sourceId: activeGame.id,
        badgeLabel: `${activeGame.subtitle} • Game`,
        title: activeGame.title,
        subtitle: failedSurvival ? 'Out of Lives' : 'Challenge Complete',
        metrics,
        explicitScore: finalScore,
        explicitPassed: !failedSurvival,
        previousWpm: modeBest.bestWpm || null,
        previousAccuracy: modeBest.bestAccuracy || null,
        deltaLabel: modeBest.bestWpm ? `vs ${modeBest.modeLabel} ${modeBest.bestWpm}` : '',
        isPersonalBest,
        xpType: metrics.totalKeystrokes > 0 ? 'game' : null,
        xpId: sessionId,
        xpProfile: profile,
        newBadges,
        timingSummary: metrics.timingSummary,
        sessionMistakes: sessionMistakesRef.current,
        extraStats: { label: `Max Combo: ${maxComboRef.current}` },
        primaryAction: {
          label: 'New Run',
          to: '/games',
          state: { autoGameId: activeGame.id, nonce: Date.now() },
          disabled: false,
        },
        retryAction: {
          label: 'Play Again',
          to: '/games',
          state: { autoGameId: activeGame.id, nonce: Date.now() },
          replace: true,
        },
        backAction: {
          label: 'All Games',
          to: '/games',
        },
      });

      saveLastResult(payload);

      if (metrics.totalKeystrokes > 0) {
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
      sessions,
      lessonsProgress,
      stageProgress,
      stageAttempts,
      keyboardStats,
      streaks.longestStreak,
      profile,
      achievementsState,
      summary.avgWpm,
      summary.avgAccuracy,
      recordGameResult,
      setIsFocusMode,
      navigate,
    ]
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

  const engine = useTypingEngine({
    passageText: passage,
    modeSeconds: activeGame?.durationSeconds || 0,
    onComplete: (m) => handleComplete(m, false),
    onKeyAttempt: handleKeyAttempt,
    stopOnError: Boolean(settings.stopOnError),
  });

  // Trigger survival failure cleanly inside an effect instead of render
  useEffect(() => {
    if (
      activeGame?.maxErrors &&
      errorsInRun >= activeGame.maxErrors &&
      engine.status === 'running' &&
      !submittedRunRef.current
    ) {
      handleComplete(engine.liveMetrics, true);
    }
  }, [activeGame, errorsInRun, engine.status, engine.liveMetrics, handleComplete]);

  const retryGame = () => {
    if (!activeGame) return;
    startGame(activeGame);
    engine.reset();
  };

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
                  <Flame className="w-4 h-4 text-pink-500" aria-hidden="true" />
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
        badgeLabel={activeGame.subtitle}
        timerText={displayTime}
        progressPct={progressPct}
        status={engine.status}
        onExit={() => {
          engine.reset();
          setActiveGame(null);
          setIsFocusMode(false);
        }}
        onPause={engine.pause}
        onResume={engine.resume}
        onRestart={retryGame}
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
          onBackspaceInput={engine.processBackspace}
          onResume={engine.resume}
        />
      </PracticeLayout>
    );
  }

  const showStickers = canShowSticker(settings?.artworkLevel || 'full');

  return (
    <div className="space-y-6">
      <BannerStrip bannerId="banner.stars" heightClass="min-h-28 sm:min-h-32 py-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <Gamepad2 className="w-7 h-7 text-pink-500" aria-hidden="true" />
            Typing Games &amp; Challenges
          </h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            Build speed, combo streaks, and precision without affecting your Academy stage records.
          </p>
        </div>
      </BannerStrip>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GAME_DEFINITIONS.map((game) => {
          const stickerId = GAME_STICKER_IDS[game.id];
          return (
            <div
              key={game.id}
              className={`kp-glass-panel rounded-2xl border p-5 flex flex-col justify-between gap-4 bg-gradient-to-br ${game.accent}`}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
                    {game.subtitle}
                  </span>
                  <h2 className="text-lg font-extrabold">{game.title}</h2>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                    {game.description}
                  </p>
                </div>
                {showStickers && stickerId && (
                  <Art
                    id={stickerId}
                    decorative
                    style={{ height: 68, width: 68 }}
                    className="object-contain shrink-0 select-none"
                  />
                )}
              </div>
              <button
                type="button"
                onClick={() => startGame(game)}
                className="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer w-fit"
                style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Play {game.title}
              </button>
            </div>
          );
        })}
      </div>

      {/* Isolated Game History */}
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
            {gameHistory.slice(0, 8).map((run) => (
              <li key={run.id} className="py-2.5 flex items-center justify-between text-xs" style={{ borderColor: 'var(--kp-border)' }}>
                <div>
                  <span className="font-bold">{run.title}</span>
                  <span className="ml-2" style={{ color: 'var(--kp-text-soft)' }}>
                    {run.wpm} WPM • {run.accuracy}% acc • Max combo {run.maxCombo}
                  </span>
                </div>
                <span className="font-extrabold" style={{ color: 'var(--kp-accent)' }}>
                  {run.score} pts
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
