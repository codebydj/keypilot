import { useState, useCallback, useRef } from 'react';
import { Gamepad2, Play, RotateCcw, ArrowLeft, Flame } from 'lucide-react';
import { GAME_DEFINITIONS, getPassageForGame } from '../data/games/gameDefinitions';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { useGamificationContext } from '../context/GamificationContext';
import { TypingArea } from '../components/typing/TypingArea';
import { formatDuration } from '../utils/typingMetrics';

export function GamesPage() {
  const { gameHistory, recordGameResult } = useGamificationContext();
  const [activeGame, setActiveGame] = useState(null);
  const [passage, setPassage] = useState('');
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [comboScore, setComboScore] = useState(0);
  const [errorsInRun, setErrorsInRun] = useState(0);
  const [gameResult, setGameResult] = useState(null);

  const survivalEndedRef = useRef(false);

  const handleComplete = useCallback(
    (metrics, failedSurvival = false) => {
      if (!activeGame) return;
      const finalScore =
        activeGame.id === 'combo-mode'
          ? comboScore
          : Math.round(metrics.wpm * (metrics.accuracy / 100) * 10);

      const run = {
        id: `game_${Date.now()}`,
        gameId: activeGame.id,
        title: activeGame.title,
        score: finalScore,
        wpm: metrics.wpm,
        accuracy: metrics.accuracy,
        maxCombo,
        errors: metrics.incorrectKeystrokes,
        failedSurvival,
        durationSeconds: Math.round(metrics.elapsedSeconds),
        timestamp: new Date().toISOString(),
      };

      setGameResult(run);
      if (metrics.totalKeystrokes > 0) {
        recordGameResult(run);
      }
    },
    [activeGame, comboScore, maxCombo, recordGameResult]
  );

  const handleKeyAttempt = useCallback(
    ({ isCorrect }) => {
      if (isCorrect) {
        setCombo((prev) => {
          const next = prev + 1;
          setMaxCombo((m) => Math.max(m, next));
          const mult = Math.min(5, 1 + Math.floor(next / 10));
          setComboScore((s) => s + 10 * mult);
          return next;
        });
      } else {
        setCombo(0);
        setErrorsInRun((prev) => {
          const next = prev + 1;
          if (activeGame?.maxErrors && next >= activeGame.maxErrors && !survivalEndedRef.current) {
            survivalEndedRef.current = true;
          }
          return next;
        });
      }
    },
    [activeGame]
  );

  const engine = useTypingEngine({
    passageText: passage,
    modeSeconds: activeGame?.durationSeconds || 0,
    onComplete: (m) => handleComplete(m, false),
    onKeyAttempt: handleKeyAttempt,
  });

  // Trigger survival failure if error limit reached
  if (
    activeGame?.maxErrors &&
    errorsInRun >= activeGame.maxErrors &&
    engine.status === 'running' &&
    !gameResult
  ) {
    handleComplete(engine.liveMetrics, true);
  }

  const startGame = (game) => {
    survivalEndedRef.current = false;
    setActiveGame(game);
    setPassage(getPassageForGame(game.id));
    setCombo(0);
    setMaxCombo(0);
    setComboScore(0);
    setErrorsInRun(0);
    setGameResult(null);
  };

  const retryGame = () => {
    if (!activeGame) return;
    survivalEndedRef.current = false;
    setPassage(getPassageForGame(activeGame.id));
    setCombo(0);
    setMaxCombo(0);
    setComboScore(0);
    setErrorsInRun(0);
    setGameResult(null);
    engine.reset();
  };

  if (activeGame) {
    const multiplier = Math.min(5, 1 + Math.floor(combo / 10));
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveGame(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            All Games
          </button>

          <button
            type="button"
            onClick={retryGame}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restart
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border px-4 py-3" style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>WPM</div>
            <div className="text-xl font-extrabold font-mono-typing">{engine.liveMetrics.wpm}</div>
          </div>
          <div className="rounded-xl border px-4 py-3" style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              {activeGame.id === 'combo-mode' ? 'Combo' : 'Accuracy'}
            </div>
            <div className="text-xl font-extrabold font-mono-typing flex items-center gap-1">
              {activeGame.id === 'combo-mode' ? (
                <>
                  <Flame className="w-4 h-4 text-pink-500" aria-hidden="true" />
                  {combo} ({multiplier}x)
                </>
              ) : (
                `${engine.liveMetrics.accuracy}%`
              )}
            </div>
          </div>
          <div className="rounded-xl border px-4 py-3" style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              {activeGame.maxErrors ? 'Errors Left' : 'Timer'}
            </div>
            <div className="text-xl font-extrabold font-mono-typing">
              {activeGame.maxErrors
                ? Math.max(0, activeGame.maxErrors - errorsInRun)
                : engine.remainingSeconds !== null
                ? formatDuration(engine.remainingSeconds)
                : formatDuration(engine.elapsedSeconds)}
            </div>
          </div>
          <div className="rounded-xl border px-4 py-3" style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              {activeGame.id === 'combo-mode' ? 'Combo Score' : 'Mode'}
            </div>
            <div className="text-xl font-extrabold font-mono-typing">
              {activeGame.id === 'combo-mode' ? comboScore : activeGame.subtitle}
            </div>
          </div>
        </div>

        {gameResult ? (
          <div
            className="rounded-2xl border p-6 space-y-4"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)', boxShadow: 'var(--kp-shadow)' }}
          >
            <h2 className="text-2xl font-extrabold">
              {gameResult.failedSurvival ? 'Out of Lives!' : `${activeGame.title} Complete!`}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
                <div style={{ color: 'var(--kp-text-soft)' }}>Score</div>
                <div className="text-xl font-extrabold mt-0.5">{gameResult.score}</div>
              </div>
              <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
                <div style={{ color: 'var(--kp-text-soft)' }}>WPM</div>
                <div className="text-xl font-extrabold mt-0.5">{gameResult.wpm}</div>
              </div>
              <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
                <div style={{ color: 'var(--kp-text-soft)' }}>Accuracy</div>
                <div className="text-xl font-extrabold mt-0.5">{gameResult.accuracy}%</div>
              </div>
              <div className="p-3 rounded-xl border" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
                <div style={{ color: 'var(--kp-text-soft)' }}>Max Combo</div>
                <div className="text-xl font-extrabold mt-0.5">{gameResult.maxCombo}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={retryGame}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => setActiveGame(null)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
              >
                Back to Games
              </button>
            </div>
          </div>
        ) : (
          <TypingArea
            passage={{ id: activeGame.id, category: activeGame.title, title: activeGame.subtitle, text: passage }}
            typedText={engine.typedText}
            status={engine.status}
            onKeyDown={engine.handleKeyDown}
            onCharacterInput={engine.processCharacter}
            onBackspaceInput={engine.processBackspace}
            onResume={engine.resume}
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
          <Gamepad2 className="w-7 h-7 text-pink-500" aria-hidden="true" />
          Typing Games & Challenges
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
          Build speed, combo streaks, and precision without affecting your Academy stage records.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GAME_DEFINITIONS.map((game) => (
          <div
            key={game.id}
            className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 bg-gradient-to-br ${game.accent}`}
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)', boxShadow: 'var(--kp-shadow)' }}
          >
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
                {game.subtitle}
              </span>
              <h2 className="text-lg font-extrabold">{game.title}</h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                {game.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => startGame(game)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer w-fit"
              style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Play {game.title}
            </button>
          </div>
        ))}
      </div>

      {/* Isolated Game History */}
      <section
        aria-label="Recent game runs"
        className="rounded-2xl border p-5 space-y-3"
        style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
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
