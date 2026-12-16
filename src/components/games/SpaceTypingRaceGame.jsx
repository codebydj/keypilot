import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Rocket, Trophy, Zap } from 'lucide-react';
import { GameArenaLayout } from './GameArenaLayout';
import { getGameDifficultyConfig, selectAdaptiveWords } from '../../utils/games/gameAdaptive';
import { calculateTypingMetrics, formatDuration } from '../../utils/typingMetrics';
import { soundManager } from '../../utils/soundManager';

/**
 * Real-time orbital multi-lane typing race against 3 calibrated AI rivals.
 */
export function SpaceTypingRaceGame({
  game,
  difficultyId = 'standard',
  seed,
  playerProfile,
  soundSettings,
  onComplete,
  onExit,
}) {
  const cfg = useMemo(
    () => getGameDifficultyConfig('space-typing-race', difficultyId, playerProfile),
    [difficultyId, playerProfile]
  );

  const buildRaceWords = useCallback(
    (runSeed) =>
      selectAdaptiveWords({
        count: cfg.wordCount,
        playerProfile,
        difficultyId,
        seed: runSeed,
      }),
    [cfg.wordCount, playerProfile, difficultyId]
  );

  const [runSeed, setRunSeed] = useState(seed || `race_${Date.now()}`);
  const [words, setWords] = useState(() => buildRaceWords(seed || 'race_init'));
  const [status, setStatus] = useState('idle');
  const [wordIdx, setWordIdx] = useState(0);
  const [typedWord, setTypedWord] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [shieldFlicker, setShieldFlicker] = useState(false);

  const correctKeysRef = useRef(0);
  const incorrectKeysRef = useRef(0);
  const correctCharsRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const mistakesRef = useRef([]);
  const accumulatedMsRef = useRef(0);
  const lastTickRef = useRef(null);
  const completedRef = useRef(false);

  const totalCharsTarget = useMemo(
    () => Math.max(1, words.join(' ').length),
    [words]
  );

  useEffect(() => {
    setWords(buildRaceWords(runSeed));
  }, [buildRaceWords, runSeed]);

  useEffect(() => {
    if (status !== 'running') return undefined;
    lastTickRef.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - (lastTickRef.current || now);
      lastTickRef.current = now;
      accumulatedMsRef.current += dt;
      setElapsedSeconds(Math.floor(accumulatedMsRef.current / 100) / 10);
    }, 100);
    return () => clearInterval(id);
  }, [status]);

  const finishRace = useCallback(
    (finalCompletedChars) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setStatus('completed');

      const finalElapsed = Math.max(1, accumulatedMsRef.current / 1000);
      const metrics = calculateTypingMetrics({
        correctChars: finalCompletedChars,
        correctKeystrokes: correctKeysRef.current,
        incorrectKeystrokes: incorrectKeysRef.current,
        elapsedSeconds: finalElapsed,
      });

      const estimatedRivalProgress = cfg.rivals.map((r) => {
        const charsTyped = (r.targetWpm * 5 * finalElapsed) / 60;
        return charsTyped / totalCharsTarget;
      });
      const aheadCount = estimatedRivalProgress.filter((pct) => pct >= 1).length;
      const placement = Math.min(4, aheadCount + 1);
      const placementBonus = placement === 1 ? 350 : placement === 2 ? 200 : placement === 3 ? 100 : 40;
      const score = Math.round(
        (metrics.wpm * 10 * (metrics.accuracy / 100) + placementBonus + maxComboRef.current * 4) *
          cfg.multiplier
      );

      onComplete?.({
        metrics,
        score,
        passed: placement <= 3 || metrics.accuracy >= 85,
        placement,
        maxCombo: maxComboRef.current,
        mistakes: mistakesRef.current,
        extraStats: {
          label: `Finish: #${placement} of 4 • Max Combo ${maxComboRef.current}`,
        },
      });
    },
    [cfg, totalCharsTarget, onComplete]
  );

  const handleRestart = useCallback(() => {
    const nextSeed = `race_${Date.now()}`;
    setRunSeed(nextSeed);
    setWords(buildRaceWords(nextSeed));
    setStatus('idle');
    setWordIdx(0);
    setTypedWord('');
    setElapsedSeconds(0);
    setShieldFlicker(false);
    correctKeysRef.current = 0;
    incorrectKeysRef.current = 0;
    correctCharsRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    mistakesRef.current = [];
    accumulatedMsRef.current = 0;
    lastTickRef.current = null;
    completedRef.current = false;
  }, [buildRaceWords]);

  const handlePause = useCallback(() => {
    setStatus((s) => (s === 'running' ? 'paused' : s));
  }, []);

  const handleResume = useCallback(() => {
    lastTickRef.current = performance.now();
    setStatus((s) => (s === 'paused' ? 'running' : s));
  }, []);

  const activeWord = words[wordIdx] || '';

  const handleCharacter = useCallback(
    (ch) => {
      if (completedRef.current || !activeWord) return;
      if (status === 'idle') {
        lastTickRef.current = performance.now();
        setStatus('running');
      }

      const expectsSpace = typedWord.length >= activeWord.length;
      if (expectsSpace) {
        if (ch === ' ') {
          soundManager.playKey(true, soundSettings);
          correctKeysRef.current += 1;
          correctCharsRef.current += 1;
          const nextIdx = wordIdx + 1;
          if (nextIdx >= words.length) {
            finishRace(correctCharsRef.current);
          } else {
            setWordIdx(nextIdx);
            setTypedWord('');
          }
        } else {
          soundManager.playKey(false, soundSettings);
          incorrectKeysRef.current += 1;
          comboRef.current = 0;
          setShieldFlicker(true);
          setTimeout(() => setShieldFlicker(false), 260);
        }
        return;
      }

      const expectedChar = activeWord[typedWord.length];
      const isCorrect = ch === expectedChar;
      soundManager.playKey(isCorrect, soundSettings);

      if (isCorrect) {
        correctKeysRef.current += 1;
        correctCharsRef.current += 1;
        comboRef.current += 1;
        maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
        const nextTyped = typedWord + ch;

        // Auto-advance cleanly on the final word once complete
        if (wordIdx === words.length - 1 && nextTyped === activeWord) {
          setTypedWord(nextTyped);
          finishRace(correctCharsRef.current);
        } else {
          setTypedWord(nextTyped);
        }
      } else {
        incorrectKeysRef.current += 1;
        comboRef.current = 0;
        setShieldFlicker(true);
        setTimeout(() => setShieldFlicker(false), 260);
        if (mistakesRef.current.length < 30) {
          mistakesRef.current.push({
            expected: expectedChar,
            typed: ch,
            position: correctCharsRef.current,
            word: activeWord,
            sourceId: game.id,
            timestamp: new Date().toISOString(),
          });
        }
      }
    },
    [activeWord, typedWord, status, wordIdx, words.length, soundSettings, finishRace, game.id]
  );

  const handleBackspace = useCallback(() => {
    setTypedWord((prev) => prev.slice(0, -1));
  }, []);

  const playerPct = Math.min(
    100,
    Math.round(((wordIdx + typedWord.length / Math.max(1, activeWord.length)) / Math.max(1, words.length)) * 100)
  );

  const liveMetrics = calculateTypingMetrics({
    correctChars: correctCharsRef.current,
    correctKeystrokes: correctKeysRef.current,
    incorrectKeystrokes: incorrectKeysRef.current,
    elapsedSeconds: Math.max(0.5, elapsedSeconds),
  });

  const lanes = useMemo(() => {
    const aiLanes = cfg.rivals.map((r) => {
      const pct = Math.min(100, Math.round((((r.targetWpm * 5 * elapsedSeconds) / 60) / totalCharsTarget) * 100));
      return { id: r.id, name: `${r.name} (${r.targetWpm} WPM)`, pct, isPlayer: false };
    });
    const combined = [
      { id: 'player', name: `You (${liveMetrics.wpm} WPM)`, pct: playerPct, isPlayer: true },
      ...aiLanes,
    ];
    return combined;
  }, [cfg.rivals, elapsedSeconds, totalCharsTarget, liveMetrics.wpm, playerPct]);

  const currentRank =
    1 + lanes.filter((l) => !l.isPlayer && l.pct > playerPct).length;

  const expectedNextChar =
    typedWord.length >= activeWord.length ? ' ' : activeWord[typedWord.length] || null;

  return (
    <GameArenaLayout
      title={game.title}
      badgeLabel={`${cfg.label} • Race`}
      timerText={formatDuration(Math.floor(elapsedSeconds))}
      progressPct={playerPct}
      status={status}
      onExit={onExit}
      onPause={handlePause}
      onResume={handleResume}
      onRestart={handleRestart}
      onCharacter={handleCharacter}
      onBackspace={handleBackspace}
      nextChar={expectedNextChar}
      upcomingChar={words[wordIdx + 1]?.[0] || null}
      companionExpression={currentRank === 1 ? 'celebrate' : 'cheer'}
      companionMessage={
        currentRank === 1
          ? `Leading the fleet at ${liveMetrics.wpm} WPM! Hold steady cleanly to lock 1st place!`
          : `Holding #${currentRank} — clean bursts without errors trigger full thruster speed!`
      }
      stats={[
        { label: 'Speed', value: `${liveMetrics.wpm} WPM`, accent: true },
        { label: 'Accuracy', value: `${liveMetrics.accuracy}%` },
        { label: 'Place', value: `#${currentRank} / 4` },
        { label: 'Words', value: `${wordIdx}/${words.length}` },
      ]}
    >
      <div className="space-y-2.5">
        {/* Active Target Word Deck */}
        <div
          className="rounded-xl border p-2.5 sm:p-3 flex flex-col items-center justify-center gap-1 text-center"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1" style={{ color: 'var(--kp-text-soft)' }}>
            <Trophy className="w-3 h-3" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
            {typedWord.length >= activeWord.length ? 'Press Space for next word!' : 'Active Word'}
          </div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono-typing tracking-wide leading-tight">
            {activeWord.split('').map((ch, idx) => {
              const done = idx < typedWord.length;
              const current = idx === typedWord.length;
              return (
                <span
                  key={`${idx}-${ch}`}
                  className={current ? 'underline decoration-2 underline-offset-4' : ''}
                  style={{
                    color: done
                      ? 'var(--kp-success)'
                      : current
                      ? 'var(--kp-accent)'
                      : 'var(--kp-text)',
                  }}
                >
                  {ch}
                </span>
              );
            })}
            {wordIdx < words.length - 1 && (
              <span
                className="ml-2 text-xs px-1.5 py-0.5 rounded border align-middle"
                style={{
                  borderColor: typedWord.length >= activeWord.length ? 'var(--kp-accent)' : 'var(--kp-border)',
                  color: typedWord.length >= activeWord.length ? 'var(--kp-accent)' : 'var(--kp-text-soft)',
                }}
              >
                ␣
              </span>
            )}
          </div>
          {words[wordIdx + 1] && (
            <div className="text-[11px] font-mono-typing" style={{ color: 'var(--kp-text-muted)' }}>
              Up next: <span className="font-bold">{words.slice(wordIdx + 1, wordIdx + 4).join(' • ')}</span>
            </div>
          )}
        </div>

        {/* Multi-lane Orbital Track */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
          {lanes.map((lane) => (
            <div key={lane.id} className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="truncate" style={{ color: lane.isPlayer ? 'var(--kp-accent)' : 'var(--kp-text-muted)' }}>
                  {lane.name}
                </span>
                <span className="font-mono-typing shrink-0 ml-2">{lane.pct}%</span>
              </div>
              <div
                className="relative h-3.5 rounded-full border overflow-hidden"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: lane.isPlayer && shieldFlicker ? 'var(--kp-danger)' : 'var(--kp-border)',
                }}
              >
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${Math.max(4, lane.pct)}%`,
                    backgroundColor: lane.isPlayer ? 'var(--kp-accent)' : 'var(--kp-border-strong)',
                    opacity: lane.isPlayer ? 1 : 0.65,
                  }}
                />
                <span
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 inline-flex items-center justify-center transition-all duration-150"
                  style={{ left: `${Math.min(96, Math.max(5, lane.pct))}%` }}
                >
                  {lane.isPlayer ? (
                    <Rocket className="w-3 h-3" style={{ color: 'var(--kp-accent-contrast)' }} aria-hidden="true" />
                  ) : (
                    <Zap className="w-2.5 h-2.5" style={{ color: 'var(--kp-text)' }} aria-hidden="true" />
                  )}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </GameArenaLayout>
  );
}
