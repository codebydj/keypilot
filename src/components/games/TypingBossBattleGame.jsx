import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Swords, Shield, Flame } from 'lucide-react';
import { GameArenaLayout } from './GameArenaLayout';
import { buildBossEncounterPhrases, getGameDifficultyConfig } from '../../utils/games/gameAdaptive';
import { calculateTypingMetrics, formatDuration } from '../../utils/typingMetrics';
import { soundManager } from '../../utils/soundManager';

/**
 * Tiered Glitch Sentinel Raid:
 * Complete adaptive attack phrases cleanly before the Sentinel's charge bar reaches 100%.
 */
export function TypingBossBattleGame({
  game,
  difficultyId = 'standard',
  seed,
  playerProfile,
  soundSettings,
  onComplete,
  onExit,
}) {
  const cfg = useMemo(
    () => getGameDifficultyConfig('typing-boss-battle', difficultyId, playerProfile),
    [difficultyId, playerProfile]
  );

  const buildEncounter = useCallback(
    (runSeed) =>
      buildBossEncounterPhrases({
        playerProfile,
        difficultyId,
        seed: runSeed,
        waves: cfg.waves,
      }),
    [playerProfile, difficultyId, cfg.waves]
  );

  const [runSeed, setRunSeed] = useState(seed || `boss_${Date.now()}`);
  const [phrases, setPhrases] = useState(() => buildEncounter(runSeed));
  const [status, setStatus] = useState('idle');
  const [waveIdx, setWaveIdx] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [bossHp, setBossHp] = useState(cfg.bossMaxHp);
  const [playerHp, setPlayerHp] = useState(cfg.playerMaxHp);
  const [bossChargePct, setBossChargePct] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [combatLog, setCombatLog] = useState('Type the target phrase to break Sentinel armor!');

  const statusRef = useRef(status);
  statusRef.current = status;
  const playerHpRef = useRef(playerHp);
  playerHpRef.current = playerHp;
  const bossHpRef = useRef(bossHp);
  bossHpRef.current = bossHp;

  const correctKeysRef = useRef(0);
  const incorrectKeysRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const scoreRef = useRef(0);
  const mistakesRef = useRef([]);
  const accumulatedMsRef = useRef(0);
  const chargeMsRef = useRef(0);
  const completedRef = useRef(false);

  const currentPhrase = phrases[waveIdx]?.text || '';
  const currentFocusLabel = phrases[waveIdx]?.focusLabel || 'Sentinel Core';

  const finishBattle = useCallback(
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

      const hpBonus = won ? playerHpRef.current * 4 : 0;
      const finalScore = Math.round(
        (scoreRef.current + metrics.wpm * 8 * (metrics.accuracy / 100) + hpBonus) * cfg.multiplier
      );

      onComplete?.({
        metrics,
        score: finalScore,
        passed: won,
        maxCombo: maxComboRef.current,
        mistakes: mistakesRef.current,
        extraStats: {
          label: `${won ? 'Defeated' : 'Retreat'} ${cfg.bossName} • HP ${playerHpRef.current}%`,
        },
      });
    },
    [cfg, onComplete]
  );

  useEffect(() => {
    if (status !== 'running') return undefined;
    let lastTs = performance.now();
    const id = setInterval(() => {
      if (statusRef.current !== 'running' || completedRef.current) return;
      const now = performance.now();
      const dt = Math.min(200, Math.max(0, now - lastTs));
      lastTs = now;

      accumulatedMsRef.current += dt;
      chargeMsRef.current += dt;
      setElapsedSeconds(Math.floor(accumulatedMsRef.current / 100) / 10);

      const chargeTargetMs = cfg.attackIntervalSec * 1000;
      const nextCharge = Math.min(100, Math.round((chargeMsRef.current / chargeTargetMs) * 100));
      setBossChargePct(nextCharge);

      if (chargeMsRef.current >= chargeTargetMs) {
        chargeMsRef.current = 0;
        setBossChargePct(0);
        const dmg = 25;
        const nextHp = Math.max(0, playerHpRef.current - dmg);
        playerHpRef.current = nextHp;
        setPlayerHp(nextHp);
        comboRef.current = 0;
        setCombatLog(`Sentinel Surge! Shield took -${dmg} HP. Keep typing steadily!`);
        if (nextHp <= 0) {
          finishBattle(false);
        }
      }
    }, 100);
    return () => clearInterval(id);
  }, [status, cfg.attackIntervalSec, finishBattle]);

  const handleRestart = useCallback(() => {
    const nextSeed = `boss_${Date.now()}`;
    setRunSeed(nextSeed);
    setPhrases(buildEncounter(nextSeed));
    setStatus('idle');
    setWaveIdx(0);
    setTypedText('');
    setBossHp(cfg.bossMaxHp);
    bossHpRef.current = cfg.bossMaxHp;
    setPlayerHp(cfg.playerMaxHp);
    playerHpRef.current = cfg.playerMaxHp;
    setBossChargePct(0);
    setElapsedSeconds(0);
    setCombatLog('Type the target phrase to break Sentinel armor!');
    correctKeysRef.current = 0;
    incorrectKeysRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    scoreRef.current = 0;
    mistakesRef.current = [];
    accumulatedMsRef.current = 0;
    chargeMsRef.current = 0;
    completedRef.current = false;
  }, [buildEncounter, cfg]);

  const handleCharacter = useCallback(
    (ch) => {
      if (completedRef.current || !currentPhrase) return;
      if (status === 'idle') {
        setStatus('running');
      }

      const expected = currentPhrase[typedText.length];
      const isCorrect = ch === expected;
      soundManager.playKey(isCorrect, soundSettings);

      if (isCorrect) {
        correctKeysRef.current += 1;
        comboRef.current += 1;
        maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
        const nextTyped = typedText + ch;

        if (nextTyped.length >= currentPhrase.length) {
          // Critical hit per clean wave completion
          const critBonus = comboRef.current >= 20 ? 30 : 0;
          const dmg = 100;
          const nextBossHp = Math.max(0, bossHpRef.current - dmg);
          bossHpRef.current = nextBossHp;
          setBossHp(nextBossHp);
          scoreRef.current += 180 + critBonus + maxComboRef.current * 2;
          chargeMsRef.current = 0;
          setBossChargePct(0);
          setCombatLog(
            critBonus
              ? `CRITICAL STRIKE! Armor shattered (+${critBonus} combo bonus)!`
              : 'Armor segment broken! Sentinel charge reset!'
          );

          if (waveIdx + 1 >= phrases.length || nextBossHp <= 0) {
            setTypedText(nextTyped);
            finishBattle(true);
          } else {
            setWaveIdx((w) => w + 1);
            setTypedText('');
          }
        } else {
          setTypedText(nextTyped);
        }
      } else {
        incorrectKeysRef.current += 1;
        comboRef.current = 0;
        // Mistypes push boss attack charge slightly forward
        chargeMsRef.current = Math.min(
          cfg.attackIntervalSec * 980,
          chargeMsRef.current + 650
        );
        if (mistakesRef.current.length < 30) {
          mistakesRef.current.push({
            expected,
            typed: ch,
            position: correctKeysRef.current,
            word: currentPhrase,
            sourceId: game.id,
            timestamp: new Date().toISOString(),
          });
        }
      }
    },
    [currentPhrase, typedText, status, soundSettings, waveIdx, phrases.length, finishBattle, cfg.attackIntervalSec, game.id]
  );

  const handleBackspace = useCallback(() => {
    setTypedText((p) => p.slice(0, -1));
  }, []);

  const liveMetrics = calculateTypingMetrics({
    correctChars: correctKeysRef.current,
    correctKeystrokes: correctKeysRef.current,
    incorrectKeystrokes: incorrectKeysRef.current,
    elapsedSeconds: Math.max(0.5, elapsedSeconds),
  });

  const progressPct = Math.round(((cfg.bossMaxHp - bossHp) / Math.max(1, cfg.bossMaxHp)) * 100);

  return (
    <GameArenaLayout
      title={game.title}
      badgeLabel={`${cfg.bossName} • ${cfg.label}`}
      timerText={formatDuration(Math.floor(elapsedSeconds))}
      progressPct={progressPct}
      status={status}
      onExit={onExit}
      onPause={() => setStatus((s) => (s === 'running' ? 'paused' : s))}
      onResume={() => setStatus((s) => (s === 'paused' ? 'running' : s))}
      onRestart={handleRestart}
      onCharacter={handleCharacter}
      onBackspace={handleBackspace}
      nextChar={currentPhrase[typedText.length] || null}
      upcomingChar={currentPhrase[typedText.length + 1] || null}
      companionExpression={playerHp <= 25 ? 'worried' : comboRef.current >= 15 ? 'celebrate' : 'focused'}
      companionMessage={combatLog}
      stats={[
        { label: 'Boss HP', value: `${bossHp}/${cfg.bossMaxHp}`, accent: true },
        { label: 'Shield HP', value: `${playerHp}%` },
        { label: 'WPM', value: `${liveMetrics.wpm}` },
        { label: 'Accuracy', value: `${liveMetrics.accuracy}%` },
      ]}
    >
      <div className="space-y-4">
        {/* Boss & Player Health / Charge Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl border p-3 space-y-1.5" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--kp-danger)' }}>
                <Swords className="w-4 h-4" aria-hidden="true" />
                {cfg.bossName} (Wave {waveIdx + 1}/{phrases.length})
              </span>
              <span className="font-mono-typing">{Math.round((bossHp / cfg.bossMaxHp) * 100)}%</span>
            </div>
            <progress className="kp-progress" value={bossHp} max={cfg.bossMaxHp} aria-label="Boss health" />
            <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              <span>Attack Charge</span>
              <span>{bossChargePct}%</span>
            </div>
            <progress className="kp-progress" value={bossChargePct} max={100} aria-label="Boss attack charge" />
          </div>

          <div className="rounded-xl border p-3 space-y-1.5" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--kp-success)' }}>
                <Shield className="w-4 h-4" aria-hidden="true" />
                Academy Shield
              </span>
              <span className="font-mono-typing">{playerHp}%</span>
            </div>
            <progress className="kp-progress" value={playerHp} max={100} aria-label="Player shield health" />
            <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
                Best Combo: {maxComboRef.current}
              </span>
              <span>{currentFocusLabel}</span>
            </div>
          </div>
        </div>

        {/* Target Attack Phrase */}
        <div
          className="rounded-2xl border p-4 sm:p-5 space-y-2"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
            Incoming Sentinel Sequence • {currentFocusLabel}
          </div>
          <div className="font-mono-typing text-xl sm:text-2xl font-bold leading-relaxed break-words">
            {currentPhrase.split('').map((ch, idx) => {
              const typed = idx < typedText.length;
              const current = idx === typedText.length;
              return (
                <span
                  key={`${waveIdx}-${idx}`}
                  className={current ? 'underline decoration-2 underline-offset-4' : ''}
                  style={{
                    color: typed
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
          </div>
        </div>
      </div>
    </GameArenaLayout>
  );
}
