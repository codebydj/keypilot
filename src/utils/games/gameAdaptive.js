import { analyzeKeyboardStats } from '../adaptiveEngine.js';
import { KEY_WORDS_BANK } from '../../data/adaptive/exerciseTemplates.js';

export const GAME_DIFFICULTY_LEVELS = [
  { id: 'beginner', label: 'Beginner', multiplier: 1.0, speedFactor: 0.78, rivalOffsetPct: -12 },
  { id: 'standard', label: 'Standard', multiplier: 1.2, speedFactor: 1.0, rivalOffsetPct: 0 },
  { id: 'ace', label: 'Ace', multiplier: 1.45, speedFactor: 1.18, rivalOffsetPct: 12 },
  { id: 'master', label: 'Master', multiplier: 1.75, speedFactor: 1.35, rivalOffsetPct: 24, unlockable: true },
];

export const CORE_WORD_POOL = [
  'orbit', 'pulse', 'spark', 'craft', 'glide', 'focus', 'pilot', 'star', 'neon', 'fleet',
  'lunar', 'comet', 'cloud', 'prism', 'shift', 'tempo', 'swift', 'crest', 'beacon', 'valor',
  'bloom', 'laser', 'quest', 'chord', 'haven', 'flora', 'ember', 'ridge', 'creek', 'ivory',
  'vapor', 'delta', 'theta', 'gamma', 'alpha', 'zenith', 'matrix', 'cipher', 'portal', 'beacon',
  'bridge', 'knight', 'shield', 'scroll', 'lantern', 'sakura', 'academy', 'galaxy', 'horizon', 'flight',
];

export const BOSS_PHRASE_TEMPLATES = {
  beginner: [
    'align home keys and hold steady cadence',
    'clean keystrokes break outer armor shields',
    'stay calm through every quiet burst',
    'focus beats frantic rushing on every pass',
  ],
  standard: [
    'shift gears cleanly as telemetry locks target',
    'trace crisp bigrams to fracture sentinel plating',
    'accurate bursts shatter heavy orbital barriers',
    'guard your shield with balanced two-hand flow',
  ],
  ace: [
    'Keep steady Rhythm; break Sentinel-Core[02] cleanly!',
    'Parse vector(x, y) => boost * 1.25; hold accuracy!',
    'Unlock {shield: 95%, speed: 70+} through clean strikes.',
    'Zero hesitation across Shift, digits 48, and commas!',
  ],
  master: [
    'if (shield > 0 && combo >= 12) { strike(target); }',
    'sentinel::core->breach([alpha, beta], 99.5%) === true;',
    'const pace = (wpm, acc) => Math.round(wpm * (acc / 100));',
    'for (let i = 0; i < 6; i++) { burst += combo[i]; }',
  ],
};

/**
 * Deterministic 32-bit LCG PRNG for reproducible Daily Challenges and Replays.
 */
export function createSeededRng(seedInput) {
  let seed = typeof seedInput === 'number' ? Math.floor(seedInput) : hashSeed(String(seedInput || 'keypilot'));
  if (!Number.isFinite(seed) || seed === 0) seed = 133742;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Builds a unified adaptive player profile from existing KeyPilot telemetry.
 */
export function buildAdaptiveGameProfile({
  sessions = [],
  keyboardStats = {},
  adaptiveProgress = {},
  timingStats = null,
  gameHistory = [],
  mistakeHistory = [],
} = {}) {
  const analysis = analyzeKeyboardStats(keyboardStats, adaptiveProgress, 10, timingStats);

  const recentSessions = Array.isArray(sessions) ? sessions.slice(0, 12) : [];
  const validRecent = recentSessions.filter((s) => (s?.durationSeconds || 0) > 0);
  const avgWpm = validRecent.length
    ? Math.round(validRecent.reduce((sum, s) => sum + (Number(s.wpm) || 0), 0) / validRecent.length)
    : 32;
  const avgAccuracy = validRecent.length
    ? Math.round(
        (validRecent.reduce((sum, s) => sum + (Number(s.accuracy) || 0), 0) / validRecent.length) * 10
      ) / 10
    : 92;

  const recentGameWpmList = (Array.isArray(gameHistory) ? gameHistory : [])
    .slice(0, 8)
    .map((g) => Number(g?.wpm) || 0)
    .filter((w) => w > 0);
  const recentGameWpm = recentGameWpmList.length
    ? Math.round(recentGameWpmList.reduce((a, b) => a + b, 0) / recentGameWpmList.length)
    : avgWpm;

  const baselineWpm = Math.max(18, Math.min(130, Math.round((avgWpm + recentGameWpm) / 2)));

  // Include recent mistake expected characters in focus queue gently
  const mistakeCounts = {};
  for (const m of Array.isArray(mistakeHistory) ? mistakeHistory.slice(0, 80) : []) {
    const ch = String(m?.expected || '').toLowerCase();
    if (ch && ch !== ' ' && /[a-z0-9;,./]/.test(ch)) {
      mistakeCounts[ch] = (mistakeCounts[ch] || 0) + 1;
    }
  }
  const recentErrorKeys = Object.entries(mistakeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([ch]) => ch);

  const weakKeys = (analysis.weakKeys || []).slice(0, 6).map((w) => w.key);
  const slowBigrams = (analysis.slowBigrams || []).slice(0, 6).map((b) => b.bigram);

  let recommendedDifficulty = 'standard';
  if (baselineWpm < 25 || avgAccuracy < 88) recommendedDifficulty = 'beginner';
  else if (baselineWpm >= 62 && avgAccuracy >= 94) recommendedDifficulty = 'ace';

  const difficultyScale = Math.max(
    0.75,
    Math.min(1.45, Number((0.75 + (baselineWpm / 100) * 0.55 + (avgAccuracy >= 95 ? 0.08 : 0)).toFixed(2)))
  );

  return {
    baselineWpm,
    avgWpm,
    avgAccuracy,
    recentGameWpm,
    weakKeys,
    slowBigrams,
    recentErrorKeys,
    recommendedDifficulty,
    difficultyScale,
  };
}

/**
 * Generates adaptive real-word sequences weighting weak keys, recent mistakes, and slow bigrams
 * while blending common words so rounds feel natural and fair.
 */
export function selectAdaptiveWords({
  count = 16,
  playerProfile = {},
  difficultyId = 'standard',
  seed = Date.now(),
  includeSymbols = false,
} = {}) {
  const rng = createSeededRng(seed);
  const weakSet = Array.from(
    new Set([...(playerProfile.weakKeys || []), ...(playerProfile.recentErrorKeys || [])])
  );
  const slowBigrams = playerProfile.slowBigrams || [];

  const targetedPool = [];
  for (const key of weakSet) {
    const bank = KEY_WORDS_BANK[key.toLowerCase()];
    if (Array.isArray(bank)) {
      targetedPool.push(...bank);
    }
  }

  // Pull real words from KEY_WORDS_BANK & CORE_WORD_POOL matching slow bigrams
  const allBankWords = Array.from(
    new Set([...CORE_WORD_POOL, ...Object.values(KEY_WORDS_BANK).flat().filter((w) => /^[a-z]+$/i.test(w))])
  );

  for (const bg of slowBigrams) {
    const lowerBg = String(bg || '').toLowerCase();
    if (lowerBg.length !== 2) continue;
    for (const word of allBankWords) {
      if (word.toLowerCase().includes(lowerBg)) {
        targetedPool.push(word);
      }
    }
  }

  const maxLen = difficultyId === 'beginner' ? 5 : difficultyId === 'standard' ? 7 : 10;
  const cleanTargeted = Array.from(new Set(targetedPool)).filter(
    (w) => (includeSymbols || /^[a-z]+$/i.test(w)) && w.length <= maxLen
  );
  const cleanCore = allBankWords.filter((w) => w.length <= maxLen);

  const result = [];
  let prev = '';
  for (let i = 0; i < count; i++) {
    const useTargeted = cleanTargeted.length > 0 && rng() < 0.55;
    const pool = useTargeted ? cleanTargeted : cleanCore;
    let pick = pool[Math.floor(rng() * pool.length)] || 'pilot';
    if (pick === prev && pool.length > 1) {
      pick = pool[(pool.indexOf(pick) + 1) % pool.length];
    }
    prev = pick;
    result.push(pick);
  }
  return result;
}

/**
 * Generates adaptive tactical phrases for Typing Boss Battle combining weak keys/bigrams with boss tiers.
 */
export function buildBossEncounterPhrases({
  playerProfile = {},
  difficultyId = 'standard',
  seed = Date.now(),
  waves = 5,
} = {}) {
  const rng = createSeededRng(seed);
  const templates = BOSS_PHRASE_TEMPLATES[difficultyId] || BOSS_PHRASE_TEMPLATES.standard;
  const weakKeys = playerProfile.weakKeys || [];
  const slowBigrams = playerProfile.slowBigrams || [];
  const adaptiveWords = selectAdaptiveWords({
    count: waves * 5,
    playerProfile,
    difficultyId,
    seed: `${seed}_boss`,
    includeSymbols: difficultyId === 'ace' || difficultyId === 'master',
  });

  const phrases = [];
  for (let i = 0; i < waves; i++) {
    // Alternate between adaptive weak-key phrases and tier syntax phrases on Ace/Master
    if ((weakKeys.length > 0 || slowBigrams.length > 0) && i % 2 === 0) {
      const slice = adaptiveWords.slice(i * 4, i * 4 + 4);
      const joiner = difficultyId === 'master' ? '; ' : ' ';
      phrases.push({
        id: `boss_wave_${i + 1}`,
        text: slice.join(joiner),
        focusLabel: weakKeys.length
          ? `Weak keys: ${weakKeys.slice(0, 3).map((k) => k.toUpperCase()).join(', ')}`
          : `Rhythm bigrams: ${slowBigrams.slice(0, 2).join(', ')}`,
      });
    } else {
      const tpl = templates[(i + Math.floor(rng() * templates.length)) % templates.length];
      phrases.push({
        id: `boss_wave_${i + 1}`,
        text: tpl,
        focusLabel: difficultyId === 'master' ? 'Syntax Shield' : 'Armor Core',
      });
    }
  }
  return phrases;
}

/**
 * Returns calibrated tuning configuration for Space Typing Race, Falling Word Defense,
 * Typing Boss Battle, and Keyboard Dungeon based on player skill and difficulty tier.
 */
export function getGameDifficultyConfig(gameId, difficultyId = 'standard', playerProfile = {}) {
  const diffMeta = GAME_DIFFICULTY_LEVELS.find((d) => d.id === difficultyId) || GAME_DIFFICULTY_LEVELS[1];
  const baseWpm = Math.max(18, playerProfile.baselineWpm || 32);

  if (gameId === 'space-typing-race') {
    const rivalBase = Math.max(18, Math.round(baseWpm * diffMeta.speedFactor));
    return {
      difficultyId: diffMeta.id,
      label: diffMeta.label,
      multiplier: diffMeta.multiplier,
      wordCount: diffMeta.id === 'beginner' ? 14 : diffMeta.id === 'master' ? 24 : 18,
      rivals: [
        { id: 'rival-wing', name: 'Cadet Echo', targetWpm: Math.max(14, Math.round(rivalBase * 0.85)) },
        { id: 'rival-nova', name: 'Comet Wing', targetWpm: Math.max(18, Math.round(rivalBase * 1.02)) },
        { id: 'rival-ace', name: 'Solaris Ace', targetWpm: Math.max(22, Math.round(rivalBase * 1.18)) },
      ],
    };
  }

  if (gameId === 'falling-word-defense') {
    // Fair base fall speed (percentage of lane height per second) scaled by difficulty & WPM
    const baseFallPctPerSec = Math.max(
      4.5,
      Math.min(11.5, (5.2 + (baseWpm - 25) * 0.045) * diffMeta.speedFactor)
    );
    const maxWaves = diffMeta.id === 'beginner' ? 3 : diffMeta.id === 'master' ? 5 : 4;
    return {
      difficultyId: diffMeta.id,
      label: diffMeta.label,
      multiplier: diffMeta.multiplier,
      baseFallPctPerSec: Number(baseFallPctPerSec.toFixed(2)),
      spawnIntervalMs: Math.round(2300 / diffMeta.speedFactor),
      maxShields: 3,
      wordsPerWave: diffMeta.id === 'beginner' ? 6 : 8,
      maxWaves,
    };
  }

  if (gameId === 'typing-boss-battle') {
    const waves = diffMeta.id === 'beginner' ? 4 : diffMeta.id === 'master' ? 6 : 5;
    const attackIntervalSec = Number((Math.max(10, Math.round((19 / diffMeta.speedFactor) * 10) / 10)).toFixed(1));
    return {
      difficultyId: diffMeta.id,
      label: diffMeta.label,
      multiplier: diffMeta.multiplier,
      bossName:
        diffMeta.id === 'beginner'
          ? 'Glitch Sentinel Mk-I'
          : diffMeta.id === 'ace'
          ? 'Shift Core Mk-II'
          : diffMeta.id === 'master'
          ? 'Syntax Warden Mk-III'
          : 'Orbital Sentinel',
      bossMaxHp: waves * 100,
      playerMaxHp: 100,
      waves,
      attackIntervalSec,
    };
  }

  if (gameId === 'keyboard-dungeon') {
    return {
      difficultyId: diffMeta.id,
      label: diffMeta.label,
      multiplier: diffMeta.multiplier,
      totalRooms: 5,
      playerMaxShield: diffMeta.id === 'master' ? 3 : 4,
      trapMaxErrors: diffMeta.id === 'beginner' ? 2 : 1,
    };
  }

  return {
    difficultyId: diffMeta.id,
    label: diffMeta.label,
    multiplier: diffMeta.multiplier,
    speedFactor: diffMeta.speedFactor,
  };
}
