import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Shield, ShieldAlert, Crosshair } from 'lucide-react';
import { GameArenaLayout } from './GameArenaLayout';
import { getGameDifficultyConfig, selectAdaptiveWords } from '../../utils/games/gameAdaptive';
import { calculateTypingMetrics, formatDuration } from '../../utils/typingMetrics';
import { soundManager } from '../../utils/soundManager';

/**
 * Orbital Dome Falling-Word Defense:
 * Words weighted toward weak keys & slow bigrams descend across lanes toward a 3-shield dome.
 * Typing any word's opening letter locks onto that word until completed or cancelled via Backspace.
 */
export function FallingWordDefenseGame({
  game,
  difficultyId = 'standard',
  seed,
  playerProfile,
  soundSettings,
  onComplete,
  onExit,
}) {
  const cfg = useMemo(
    () => getGameDifficultyConfig('falling-word-defense', difficultyId, playerProfile),
    [difficultyId, playerProfile]
  );

  const buildQueue = useCallback(
    (runSeed) =>
      selectAdaptiveWords({
        count: cfg.wordsPerWave * cfg.maxWaves,
        playerProfile,
        difficultyId,
        seed: runSeed,
      }),
    [cfg.wordsPerWave, cfg.maxWaves, playerProfile, difficultyId]
  );

  const [runSeed, setRunSeed] = useState(seed || `def_${Date.now()}`);
  const wordQueueRef = useRef(buildQueue(runSeed));
  const queueIndexRef = useRef(0);
  const nextWordIdRef = useRef(1);

  const seedInitialTargets = useCallback(() => {
    const first = wordQueueRef.current[0]
      ? { id: `fw_${nextWordIdRef.current++}`, text: wordQueueRef.current[0], lane: 18, yPct: 8 }
      : null;
    const second = wordQueueRef.current[1]
      ? { id: `fw_${nextWordIdRef.current++}`, text: wordQueueRef.current[1], lane: 58, yPct: 16 }
      : null;
    const seeded = [first, second].filter(Boolean);
    queueIndexRef.current = seeded.length;
    return seeded;
  }, []);

  const [status, setStatus] = useState('idle');
  const [activeWords, setActiveWords] = useState(() => seedInitialTargets());
  const [lockedId, setLockedId] = useState(null);
  const [typedPrefix, setTypedPrefix] = useState('');
  const [shields, setShields] = useState(cfg.maxShields);
  const [clearedCount, setClearedCount] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const statusRef = useRef(status);
  statusRef.current = status;
  const shieldsRef = useRef(shields);
  shieldsRef.current = shields;
  const clearedRef = useRef(clearedCount);
  clearedRef.current = clearedCount;
  const scoreRef = useRef(score);
  scoreRef.current = score;
  const lockedIdRef = useRef(lockedId);
  lockedIdRef.current = lockedId;

  const correctKeysRef = useRef(0);
  const incorrectKeysRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const mistakesRef = useRef([]);
  const accumulatedMsRef = useRef(0);
  const spawnAccumMsRef = useRef(cfg.spawnIntervalMs);
  const completedRef = useRef(false);

  const totalGoal = cfg.wordsPerWave * cfg.maxWaves;
  const currentWave = Math.min(cfg.maxWaves, 1 + Math.floor(clearedCount / cfg.wordsPerWave));

  const spawnNextWord = useCallback((existingWords) => {
    if (queueIndexRef.current >= wordQueueRef.current.length) return null;
    const text = wordQueueRef.current[queueIndexRef.current];
    queueIndexRef.current += 1;

    // Pick a distinct lane from the most recent word so badges don't overlap
    const usedLanes = new Set(existingWords.slice(-2).map((w) => w.lane));
    const laneOptions = [12, 34, 56, 76].filter((l) => !usedLanes.has(l));
    const lane = laneOptions[nextWordIdRef.current % laneOptions.length] ?? 20;

    return {
      id: `fw_${nextWordIdRef.current++}`,
      text,
      lane,
      yPct: 4,
    };
  }, []);

  const finishDefense = useCallback(
    (won) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setStatus('completed');

      const finalElapsed = Math.max(1, accumulatedMsRef.current / 1000);
      const metrics = calculateTypingMetrics({
        correctChars: correctKeysRef.current,
        correctKeystrokes: correctKeysRef.current,
        incorrectKeystrokes: incorrectKeysRef.current,
        elapsedSeconds: finalElapsed,
      });

      const shieldBonus = won ? shieldsRef.current * 140 : 0;
      const finalScore = Math.round((scoreRef.current + shieldBonus) * cfg.multiplier);
      const waveReached = Math.min(cfg.maxWaves, 1 + Math.floor(clearedRef.current / cfg.wordsPerWave));

      onComplete?.({
        metrics,
        score: finalScore,
        passed: won,
        waveReached,
        maxCombo: maxComboRef.current,
        mistakes: mistakesRef.current,
        extraStats: {
          label: `Wave ${waveReached}/${cfg.maxWaves} • Cleared ${clearedRef.current}/${totalGoal} words`,
        },
      });
    },
    [cfg, totalGoal, onComplete]
  );

  // Smooth rAF descent & spawning loop paused cleanly when not running
  useEffect(() => {
    if (status !== 'running') return undefined;
    let frameId = null;
    let lastTime = performance.now();

    const tick = (now) => {
      if (statusRef.current !== 'running' || completedRef.current) return;
      const dtMs = Math.min(80, Math.max(0, now - lastTime));
      lastTime = now;

      accumulatedMsRef.current += dtMs;
      spawnAccumMsRef.current += dtMs;
      setElapsedSeconds(Math.floor(accumulatedMsRef.current / 100) / 10);

      const wave = Math.min(cfg.maxWaves, 1 + Math.floor(clearedRef.current / cfg.wordsPerWave));
      const fallStep = cfg.baseFallPctPerSec * (1 + (wave - 1) * 0.14) * (dtMs / 1000);

      let breachedCount = 0;
      let clearLock = false;

      setActiveWords((prev) => {
        const moved = [];
        for (const w of prev) {
          const nextY = w.yPct + fallStep;
          if (nextY >= 88) {
            breachedCount += 1;
            if (w.id === lockedIdRef.current) clearLock = true;
          } else {
            moved.push({ ...w, yPct: nextY });
          }
        }

        const effectiveInterval = Math.max(1150, cfg.spawnIntervalMs - (wave - 1) * 180);
        if (
          moved.length < 4 &&
          (moved.length === 0 || spawnAccumMsRef.current >= effectiveInterval) &&
          queueIndexRef.current < wordQueueRef.current.length
        ) {
          const nextWord = spawnNextWord(moved);
          if (nextWord) {
            moved.push(nextWord);
            spawnAccumMsRef.current = 0;
          }
        }
        return moved;
      });

      if (clearLock) {
        setLockedId(null);
        setTypedPrefix('');
      }

      if (breachedCount > 0) {
        comboRef.current = 0;
        const nextShields = Math.max(0, shieldsRef.current - breachedCount);
        shieldsRef.current = nextShields;
        setShields(nextShields);
        if (nextShields <= 0) {
          finishDefense(false);
          return;
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
    };
  }, [status, cfg, spawnNextWord, finishDefense]);

  const handleRestart = useCallback(() => {
    const nextSeed = `def_${Date.now()}`;
    setRunSeed(nextSeed);
    wordQueueRef.current = buildQueue(nextSeed);
    queueIndexRef.current = 0;
    setStatus('idle');
    setActiveWords(seedInitialTargets());
    setLockedId(null);
    setTypedPrefix('');
    setShields(cfg.maxShields);
    shieldsRef.current = cfg.maxShields;
    setClearedCount(0);
    clearedRef.current = 0;
    setScore(0);
    scoreRef.current = 0;
    setElapsedSeconds(0);
    correctKeysRef.current = 0;
    incorrectKeysRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    mistakesRef.current = [];
    accumulatedMsRef.current = 0;
    spawnAccumMsRef.current = cfg.spawnIntervalMs;
    completedRef.current = false;
  }, [buildQueue, cfg]);

  const handleCharacter = useCallback(
    (ch) => {
      if (completedRef.current) return;
      if (status === 'idle') {
        setStatus('running');
      }

      // If no word locked yet, lock onto the lowest matching word starting with ch
      const currentTargets = activeWords;
      let target = lockedId ? currentTargets.find((w) => w.id === lockedId) : null;

      if (!target) {
        const matches = currentTargets
          .filter((w) => w.text[0]?.toLowerCase() === ch.toLowerCase())
          .sort((a, b) => b.yPct - a.yPct);
        target = matches[0] || null;
        if (!target) {
          soundManager.playKey(false, soundSettings);
          incorrectKeysRef.current += 1;
          comboRef.current = 0;
          return;
        }
        soundManager.playKey(true, soundSettings);
        correctKeysRef.current += 1;
        comboRef.current += 1;
        maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);

        if (target.text.length === 1) {
          setActiveWords((prev) => prev.filter((w) => w.id !== target.id));
          setLockedId(null);
          setTypedPrefix('');
          const nextCleared = clearedRef.current + 1;
          clearedRef.current = nextCleared;
          setClearedCount(nextCleared);
          scoreRef.current += 50;
          setScore(scoreRef.current);
          if (nextCleared >= totalGoal) finishDefense(true);
        } else {
          setLockedId(target.id);
          setTypedPrefix(target.text[0]);
        }
        return;
      }

      const expectedChar = target.text[typedPrefix.length];
      const isCorrect = ch === expectedChar;
      soundManager.playKey(isCorrect, soundSettings);

      if (isCorrect) {
        correctKeysRef.current += 1;
        comboRef.current += 1;
        maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
        const nextPrefix = typedPrefix + ch;

        if (nextPrefix.length >= target.text.length) {
          setActiveWords((prev) => prev.filter((w) => w.id !== target.id));
          setLockedId(null);
          setTypedPrefix('');
          const nextCleared = clearedRef.current + 1;
          clearedRef.current = nextCleared;
          setClearedCount(nextCleared);
          const waveBonus = 60 + currentWave * 20 + Math.min(40, comboRef.current * 2);
          scoreRef.current += waveBonus;
          setScore(scoreRef.current);

          if (nextCleared >= totalGoal) {
            finishDefense(true);
          }
        } else {
          setTypedPrefix(nextPrefix);
        }
      } else {
        incorrectKeysRef.current += 1;
        comboRef.current = 0;
        if (mistakesRef.current.length < 30) {
          mistakesRef.current.push({
            expected: expectedChar,
            typed: ch,
            position: correctKeysRef.current,
            word: target.text,
            sourceId: game.id,
            timestamp: new Date().toISOString(),
          });
        }
      }
    },
    [status, activeWords, lockedId, typedPrefix, soundSettings, currentWave, totalGoal, finishDefense, game.id]
  );

  const handleBackspace = useCallback(() => {
    if (!lockedId) return;
    if (typedPrefix.length <= 1) {
      setLockedId(null);
      setTypedPrefix('');
    } else {
      setTypedPrefix((p) => p.slice(0, -1));
    }
  }, [lockedId, typedPrefix]);

  const lockedTarget = activeWords.find((w) => w.id === lockedId) || null;
  const nextExpectedChar = lockedTarget
    ? lockedTarget.text[typedPrefix.length] || null
    : activeWords[0]?.text?.[0] || null;

  const progressPct = Math.min(100, Math.round((clearedCount / Math.max(1, totalGoal)) * 100));
  const liveMetrics = calculateTypingMetrics({
    correctChars: correctKeysRef.current,
    correctKeystrokes: correctKeysRef.current,
    incorrectKeystrokes: incorrectKeysRef.current,
    elapsedSeconds: Math.max(0.5, elapsedSeconds),
  });

  return (
    <GameArenaLayout
      title={game.title}
      badgeLabel={`${cfg.label} • Wave ${currentWave}/${cfg.maxWaves}`}
      timerText={formatDuration(Math.floor(elapsedSeconds))}
      progressPct={progressPct}
      status={status}
      onExit={onExit}
      onPause={() => setStatus((s) => (s === 'running' ? 'paused' : s))}
      onResume={() => setStatus((s) => (s === 'paused' ? 'running' : s))}
      onRestart={handleRestart}
      onCharacter={handleCharacter}
      onBackspace={handleBackspace}
      nextChar={nextExpectedChar}
      companionExpression={shields <= 1 ? 'worried' : 'focused'}
      companionMessage={
        shields <= 1
          ? 'Dome shields critical! Lock onto the lowest word first!'
          : `Wave ${currentWave} active — type the opening letter of any falling target to lock on.`
      }
      arenaHint="Type the first letter of any incoming word to deploy orbital shields!"
      stats={[
        { label: 'Wave', value: `${currentWave}/${cfg.maxWaves}`, accent: true },
        { label: 'Cleared', value: `${clearedCount}/${totalGoal}` },
        { label: 'Shields', value: `${shields}/${cfg.maxShields}` },
        { label: 'Score', value: `${score}` },
      ]}
    >
      <div className="space-y-2.5 flex-1 flex flex-col">
        {/* Dome Shield Status Strip */}
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--kp-text-muted)' }}>
            {shields > 1 ? (
              <Shield className="w-4 h-4" style={{ color: 'var(--kp-success)' }} aria-hidden="true" />
            ) : (
              <ShieldAlert className="w-4 h-4" style={{ color: 'var(--kp-danger)' }} aria-hidden="true" />
            )}
            Dome Integrity: {shields} / {cfg.maxShields} • {liveMetrics.wpm} WPM ({liveMetrics.accuracy}%)
          </span>
          {lockedTarget && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border" style={{ borderColor: 'var(--kp-accent)', color: 'var(--kp-accent)' }}>
              <Crosshair className="w-3 h-3" aria-hidden="true" />
              Locked: {lockedTarget.text}
            </span>
          )}
        </div>

        {/* Falling Word Playfield */}
        <div
          className="relative flex-1 min-h-[180px] sm:min-h-[210px] rounded-2xl border overflow-hidden"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        >
          {activeWords.map((word) => {
            const isLocked = word.id === lockedId;
            return (
              <div
                key={word.id}
                className="absolute px-2.5 py-1 rounded-xl border font-mono-typing text-sm sm:text-base font-extrabold shadow-sm"
                style={{
                  left: `${word.lane}%`,
                  top: `${word.yPct}%`,
                  backgroundColor: isLocked ? 'var(--kp-bg-elevated)' : 'var(--kp-glass-bg-strong)',
                  borderColor: isLocked ? 'var(--kp-accent)' : 'var(--kp-border)',
                  boxShadow: isLocked ? 'var(--kp-shadow-accent)' : undefined,
                }}
              >
                {word.text.split('').map((ch, idx) => (
                  <span
                    key={`${word.id}-${idx}`}
                    style={{
                      color:
                        isLocked && idx < typedPrefix.length
                          ? 'var(--kp-success)'
                          : isLocked && idx === typedPrefix.length
                          ? 'var(--kp-accent)'
                          : 'var(--kp-text)',
                    }}
                  >
                    {ch}
                  </span>
                ))}
              </div>
            );
          })}

          {activeWords.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold px-4 text-center" style={{ color: 'var(--kp-text-muted)' }}>
              {status === 'idle'
                ? 'Press any key or tap Focus Input to engage Falling-Word Defense.'
                : 'Scanning next orbital word wave...'}
            </div>
          )}

          {/* Orbital Dome Line */}
          <div
            className="absolute inset-x-0 bottom-0 h-3 border-t flex items-center justify-center text-[10px] font-bold uppercase tracking-widest"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: shields <= 1 ? 'var(--kp-danger)' : 'var(--kp-accent)',
              color: shields <= 1 ? 'var(--kp-danger)' : 'var(--kp-accent)',
            }}
          >
            Academy Shield Line
          </div>
        </div>
      </div>
    </GameArenaLayout>
  );
}
