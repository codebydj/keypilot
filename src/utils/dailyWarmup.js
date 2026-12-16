import { getLocalDateKey } from '../data/missions/dailyMissions.js';
import { ALL_STAGES } from '../data/curriculum/index.js';
import { getLearnedKeysSet } from './masteryRecommendations.js';

const WARMUP_PROSE_BANK = [
  'Gentle morning warmups build finger rhythm without tension. Keep both wrists neutral above the home keys and aim for quiet, accurate keystrokes across every word.',
  'Steady control comes before raw velocity. Focus on returning each finger cleanly to its anchor key so muscle memory settles naturally throughout today’s session.',
  'Consistent daily practice turns deliberate movement into effortless flow. Relax your shoulders, breathe evenly, and let accuracy guide your speed uphill.',
  'Every clean transition strengthens long-term typing fluency. When a tricky combination appears, slow slightly for precision and glide back into a comfortable pace.',
];

const SAFE_LEARNED_WORDS = [
  'sad', 'lad', 'fad', 'dad', 'ask', 'all', 'fall', 'flask', 'salad', 'glad',
  'read', 'dear', 'red', 'jar', 'far', 'ear', 'are', 'era', 'user', 'sure',
  'fire', 'ride', 'side', 'wide', 'word', 'work', 'fork', 'play', 'stay',
  'type', 'fast', 'calm', 'hand', 'mind', 'land', 'sand', 'band', 'make',
  'take', 'lake', 'wake', 'care', 'share', 'star', 'park', 'mark', 'dark',
];

function hashDate(dateKey) {
  let h = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    h = (h * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Generates an optional deterministic 2-minute (120s) daily warm-up passage
 * restricted to the learner's currently unlocked/learned keys.
 */
export function buildDailyWarmupPassage({
  dateKey = getLocalDateKey(),
  stageProgress = {},
  stageUnlocks = {},
  keyboardStats = {},
} = {}) {
  const learnedSetRaw = getLearnedKeysSet({
    stages: ALL_STAGES,
    stageProgress,
    stageUnlocks,
  });
  const fullAlphabetLearned =
    learnedSetRaw === null ||
    'abcdefghijklmnopqrstuvwxyz'
      .split('')
      .every((ch) => learnedSetRaw.has(ch));
  const learnedKeys = learnedSetRaw ? Array.from(learnedSetRaw) : [];
  const learnedSet = learnedSetRaw || new Set('abcdefghijklmnopqrstuvwxyz '.split(''));

  const seed = hashDate(dateKey);
  if (fullAlphabetLearned) {
    const first = WARMUP_PROSE_BANK[seed % WARMUP_PROSE_BANK.length];
    const second = WARMUP_PROSE_BANK[(seed + 1) % WARMUP_PROSE_BANK.length];
    return `${first} ${second}`;
  }

  const weakLearned = Object.entries(keyboardStats || {})
    .filter(([k, v]) => learnedSet.has(k.toLowerCase()) && k !== ' ' && (v?.total || 0) >= 5 && (v?.accuracy || 100) < 90)
    .map(([k]) => k.toLowerCase());

  const validWords = SAFE_LEARNED_WORDS.filter((w) =>
    w.split('').every((ch) => learnedSet.has(ch))
  );

  const tokens = [];
  if (validWords.length >= 3) {
    for (let i = 0; i < 36; i += 1) {
      tokens.push(validWords[(seed + i) % validWords.length]);
    }
  } else {
    const anchors = learnedKeys.filter((k) => k !== ' ' && k !== '\t' && k.length === 1);
    const pool = weakLearned.length > 0 ? [...weakLearned, ...anchors] : anchors;
    const safePool = pool.length ? pool : ['f', 'j'];
    for (let i = 0; i < 30; i += 1) {
      const a = safePool[(seed + i) % safePool.length];
      const b = safePool[(seed + i + 1) % safePool.length];
      tokens.push(`${a}${b}${a}`, `${a}${a}${b}`);
    }
  }

  return tokens.join(learnedSet.has(' ') ? ' ' : '');
}

export function getDailyWarmupStatus(sessions = [], dateKey = getLocalDateKey()) {
  const todayRuns = (sessions || []).filter((s) => {
    if (!s || s.type !== 'daily-warmup') return false;
    const runDate = s.timestamp ? getLocalDateKey(new Date(s.timestamp)) : '';
    return runDate === dateKey;
  });

  if (todayRuns.length === 0) {
    return {
      completedToday: false,
      runsToday: 0,
      bestWpmToday: 0,
      bestAccuracyToday: 0,
    };
  }

  return {
    completedToday: true,
    runsToday: todayRuns.length,
    bestWpmToday: Math.max(...todayRuns.map((r) => Number(r.wpm) || 0)),
    bestAccuracyToday: Math.max(...todayRuns.map((r) => Number(r.accuracy) || 0)),
  };
}
