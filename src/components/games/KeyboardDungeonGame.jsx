import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Compass, Lock, Shield, Sparkles, Skull } from 'lucide-react';
import { GameArenaLayout } from './GameArenaLayout';
import { getGameDifficultyConfig, selectAdaptiveWords } from '../../utils/games/gameAdaptive';
import { calculateTypingMetrics, formatDuration } from '../../utils/typingMetrics';
import { soundManager } from '../../utils/soundManager';

/**
 * 5-Room Tactical Keyboard Dungeon Crawl:
 * Room 1: Entry Gate (warm-up cadence)
 * Room 2: Trap Bridge (strict error cap)
 * Room 3: Cipher Vault (digits & symbols scaled by difficulty)
 * Room 4: Calm Shrine (92%+ precision restores +1 shield)
 * Room 5: Crypt Guardian (final endurance sequence)
 */
export function KeyboardDungeonGame({
  game,
  difficultyId = 'standard',
  seed,
  playerProfile,
  soundSettings,
  onComplete,
  onExit,
}) {
  const cfg = useMemo(
    () => getGameDifficultyConfig('keyboard-dungeon', difficultyId, playerProfile),
    [difficultyId, playerProfile]
  );

  const buildFloorRooms = useCallback(
    (runSeed) => {
      const words = selectAdaptiveWords({
        count: 26,
        playerProfile,
        difficultyId,
        seed: runSeed,
      });
      const vaultPrompt =
        difficultyId === 'beginner'
          ? 'key 104 lock 28 open 50'
          : difficultyId === 'master'
          ? 'vault[42] => { code: #90, pass: true };'
          : 'lock-24 [alpha:95] #gate-03';

      return [
        {
          id: 'room-1',
          name: 'Entry Gate',
          rule: 'Clear the gate words steadily to enter.',
          icon: 'gate',
          text: words.slice(0, 5).join(' '),
          maxRoomErrors: null,
        },
        {
          id: 'room-2',
          name: 'Trap Bridge',
          rule: `Strict Crossing: max ${cfg.trapMaxErrors} error${cfg.trapMaxErrors > 1 ? 's' : ''} without losing a shield!`,
          icon: 'trap',
          text: words.slice(5, 10).join(' '),
          maxRoomErrors: cfg.trapMaxErrors,
        },
        {
          id: 'room-3',
          name: 'Cipher Vault',
          rule: 'Unlock number & symbol seals cleanly.',
          icon: 'vault',
          text: vaultPrompt,
          maxRoomErrors: null,
        },
        {
          id: 'room-4',
          name: 'Calm Shrine',
          rule: 'Clear with <= 1 error to restore +1 Shield.',
          icon: 'shrine',
          text: words.slice(10, 15).join(' '),
          healOnClean: true,
          maxRoomErrors: null,
        },
        {
          id: 'room-5',
          name: 'Crypt Guardian',
          rule: 'Defeat the floor guardian with steady accuracy!',
          icon: 'boss',
          text: words.slice(15, 22).join(' '),
          maxRoomErrors: null,
        },
      ];
    },
    [playerProfile, difficultyId, cfg.trapMaxErrors]
  );

  const [runSeed, setRunSeed] = useState(seed || `dun_${Date.now()}`);
  const [rooms, setRooms] = useState(() => buildFloorRooms(runSeed));
  const [status, setStatus] = useState('idle');
  const [roomIdx, setRoomIdx] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [roomErrors, setRoomErrors] = useState(0);
  const [shield, setShield] = useState(cfg.playerMaxShield);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [logLine, setLogLine] = useState('Cross all 5 rooms without losing your last shield.');

  const shieldRef = useRef(shield);
  shieldRef.current = shield;
  const roomErrorsRef = useRef(roomErrors);
  roomErrorsRef.current = roomErrors;
  const correctKeysRef = useRef(0);
  const incorrectKeysRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const scoreRef = useRef(0);
  const mistakesRef = useRef([]);
  const accumulatedMsRef = useRef(0);
  const lastTickRef = useRef(null);
  const completedRef = useRef(false);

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

  const finishDungeon = useCallback(
    (cleared) => {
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

      const relicBonus = cleared ? 260 + shieldRef.current * 70 : 0;
      const finalScore = Math.round(
        (scoreRef.current + metrics.wpm * 8 * (metrics.accuracy / 100) + relicBonus) * cfg.multiplier
      );

      onComplete?.({
        metrics,
        score: finalScore,
        passed: cleared,
        maxCombo: maxComboRef.current,
        mistakes: mistakesRef.current,
        extraStats: {
          label: `${cleared ? '5/5 Rooms Cleared' : `Fell in Room ${roomIdx + 1}`} • Shields ${shieldRef.current}`,
        },
      });
    },
    [cfg.multiplier, roomIdx, onComplete]
  );

  const handleRestart = useCallback(() => {
    const nextSeed = `dun_${Date.now()}`;
    setRunSeed(nextSeed);
    setRooms(buildFloorRooms(nextSeed));
    setStatus('idle');
    setRoomIdx(0);
    setTypedText('');
    setRoomErrors(0);
    roomErrorsRef.current = 0;
    setShield(cfg.playerMaxShield);
    shieldRef.current = cfg.playerMaxShield;
    setElapsedSeconds(0);
    setLogLine('Cross all 5 rooms without losing your last shield.');
    correctKeysRef.current = 0;
    incorrectKeysRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    scoreRef.current = 0;
    mistakesRef.current = [];
    accumulatedMsRef.current = 0;
    lastTickRef.current = null;
    completedRef.current = false;
  }, [buildFloorRooms, cfg.playerMaxShield]);

  const currentRoom = rooms[roomIdx] || rooms[0];

  const handleCharacter = useCallback(
    (ch) => {
      if (completedRef.current || !currentRoom) return;
      if (status === 'idle') {
        lastTickRef.current = performance.now();
        setStatus('running');
      }

      const expected = currentRoom.text[typedText.length];
      const isCorrect = ch === expected;
      soundManager.playKey(isCorrect, soundSettings);

      if (isCorrect) {
        correctKeysRef.current += 1;
        comboRef.current += 1;
        maxComboRef.current = Math.max(maxComboRef.current, comboRef.current);
        const nextTyped = typedText + ch;

        if (nextTyped.length >= currentRoom.text.length) {
          scoreRef.current += 140 + (roomErrorsRef.current === 0 ? 60 : 0);
          if (currentRoom.healOnClean && roomErrorsRef.current <= 1 && shieldRef.current < cfg.playerMaxShield) {
            const healed = shieldRef.current + 1;
            shieldRef.current = healed;
            setShield(healed);
            setLogLine('Shrine blessing! +1 Shield restored before the Crypt Guardian.');
          } else {
            setLogLine(`${currentRoom.name} cleared!`);
          }

          if (roomIdx + 1 >= rooms.length) {
            setTypedText(nextTyped);
            finishDungeon(true);
          } else {
            setRoomIdx((r) => r + 1);
            setTypedText('');
            setRoomErrors(0);
            roomErrorsRef.current = 0;
          }
        } else {
          setTypedText(nextTyped);
        }
      } else {
        incorrectKeysRef.current += 1;
        comboRef.current = 0;
        const nextErrs = roomErrorsRef.current + 1;
        roomErrorsRef.current = nextErrs;
        setRoomErrors(nextErrs);

        if (mistakesRef.current.length < 30) {
          mistakesRef.current.push({
            expected,
            typed: ch,
            position: correctKeysRef.current,
            word: currentRoom.text,
            sourceId: game.id,
            timestamp: new Date().toISOString(),
          });
        }

        if (currentRoom.maxRoomErrors !== null && nextErrs > currentRoom.maxRoomErrors) {
          const nextShield = Math.max(0, shieldRef.current - 1);
          shieldRef.current = nextShield;
          setShield(nextShield);
          setLogLine('Trap triggered on the bridge! -1 Shield.');
          if (nextShield <= 0) {
            finishDungeon(false);
          }
        }
      }
    },
    [currentRoom, typedText, status, soundSettings, cfg.playerMaxShield, roomIdx, rooms.length, finishDungeon, game.id]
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

  const progressPct = Math.round(((roomIdx + typedText.length / Math.max(1, currentRoom.text.length)) / rooms.length) * 100);

  return (
    <GameArenaLayout
      title={game.title}
      badgeLabel={`Room ${roomIdx + 1}/${rooms.length} • ${cfg.label}`}
      timerText={formatDuration(Math.floor(elapsedSeconds))}
      progressPct={progressPct}
      status={status}
      onExit={onExit}
      onPause={() => setStatus((s) => (s === 'running' ? 'paused' : s))}
      onResume={() => {
        lastTickRef.current = performance.now();
        setStatus((s) => (s === 'paused' ? 'running' : s));
      }}
      onRestart={handleRestart}
      onCharacter={handleCharacter}
      onBackspace={handleBackspace}
      nextChar={currentRoom.text[typedText.length] || null}
      upcomingChar={currentRoom.text[typedText.length + 1] || null}
      companionExpression={shield <= 1 ? 'worried' : 'focused'}
      companionMessage={logLine}
      stats={[
        { label: 'Room', value: `${roomIdx + 1} / ${rooms.length}`, accent: true },
        { label: 'Shields', value: `${shield}/${cfg.playerMaxShield}` },
        { label: 'WPM', value: `${liveMetrics.wpm}` },
        { label: 'Accuracy', value: `${liveMetrics.accuracy}%` },
      ]}
    >
      <div className="space-y-4">
        {/* 5-Room Dungeon Trail */}
        <div className="grid grid-cols-5 gap-2">
          {rooms.map((room, idx) => {
            const done = idx < roomIdx;
            const active = idx === roomIdx;
            const RoomIcon =
              room.icon === 'vault'
                ? Lock
                : room.icon === 'shrine'
                ? Sparkles
                : room.icon === 'trap'
                ? Shield
                : room.icon === 'boss'
                ? Skull
                : Compass;
            return (
              <div
                key={room.id}
                className="rounded-xl border p-2 text-center space-y-1 transition-colors"
                style={{
                  backgroundColor: active ? 'var(--kp-bg-subtle)' : 'var(--kp-bg-elevated)',
                  borderColor: active ? 'var(--kp-accent)' : done ? 'var(--kp-success)' : 'var(--kp-border)',
                  opacity: !done && !active ? 0.65 : 1,
                }}
              >
                <RoomIcon
                  className="w-4 h-4 mx-auto"
                  style={{ color: active ? 'var(--kp-accent)' : done ? 'var(--kp-success)' : 'var(--kp-text-soft)' }}
                  aria-hidden="true"
                />
                <div className="text-[11px] font-extrabold truncate">{room.name}</div>
              </div>
            );
          })}
        </div>

        {/* Active Chamber Prompt */}
        <div
          className="rounded-2xl border p-4 sm:p-5 space-y-2.5"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span style={{ color: 'var(--kp-accent)' }}>{currentRoom.name}</span>
            <span style={{ color: 'var(--kp-text-muted)' }}>
              {currentRoom.rule} (Errors in room: {roomErrors})
            </span>
          </div>
          <div className="font-mono-typing text-xl sm:text-2xl font-bold leading-relaxed break-words">
            {currentRoom.text.split('').map((ch, idx) => {
              const typed = idx < typedText.length;
              const current = idx === typedText.length;
              return (
                <span
                  key={`${currentRoom.id}-${idx}`}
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
