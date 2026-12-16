import { getLocalDateKey } from '../../data/missions/dailyMissions.js';

export const DEFAULT_GAME_PROGRESS = {
  schemaVersion: 1,
  consecutiveWins: 0,
  bestConsecutiveWins: 0,
  unlockedChallenges: {}, // { [gameId]: { masterUnlocked: true, aceCleared: true } }
  weeklyGoals: {}, // { [weekKey]: { claimed: true, claimedAt } }
  dailyCompletedDates: {}, // { [dateKey]: { gameId, score, timestamp } }
};

export function normalizeGameProgress(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_GAME_PROGRESS, unlockedChallenges: {}, weeklyGoals: {}, dailyCompletedDates: {} };
  }
  return {
    schemaVersion: 1,
    consecutiveWins: Math.max(0, Number(raw.consecutiveWins) || 0),
    bestConsecutiveWins: Math.max(0, Number(raw.bestConsecutiveWins) || 0),
    unlockedChallenges:
      raw.unlockedChallenges && typeof raw.unlockedChallenges === 'object' && !Array.isArray(raw.unlockedChallenges)
        ? { ...raw.unlockedChallenges }
        : {},
    weeklyGoals:
      raw.weeklyGoals && typeof raw.weeklyGoals === 'object' && !Array.isArray(raw.weeklyGoals)
        ? { ...raw.weeklyGoals }
        : {},
    dailyCompletedDates:
      raw.dailyCompletedDates && typeof raw.dailyCompletedDates === 'object' && !Array.isArray(raw.dailyCompletedDates)
        ? { ...raw.dailyCompletedDates }
        : {},
  };
}

/**
 * Returns local ISO-like Monday-anchored YYYY-Www key for Weekly Game Goals.
 */
export function getLocalWeekKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? new Date(dateInput.getTime()) : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return getLocalDateKey();
  d.setHours(0, 0, 0, 0);
  // Shift to Thursday of current week for ISO week numbering
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day + 3);
  const firstThursday = new Date(d.getFullYear(), 0, 4);
  const firstDay = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDay + 3);
  const weekNo = 1 + Math.round((d - firstThursday) / (7 * 24 * 60 * 60 * 1000));
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Computes per-game stats and challenge unlock status from real gameHistory + stored progression.
 */
export function computePerGameRecords(gameHistory = [], gameProgress = DEFAULT_GAME_PROGRESS) {
  const records = {};
  const list = Array.isArray(gameHistory) ? gameHistory : [];

  for (const run of list) {
    if (!run?.gameId) continue;
    if (!records[run.gameId]) {
      records[run.gameId] = {
        gameId: run.gameId,
        runsCount: 0,
        winsCount: 0,
        bestScore: 0,
        bestWpm: 0,
        bestAccuracy: 0,
        totalSeconds: 0,
        lastScore: 0,
        lastTimestamp: null,
        masterUnlocked: false,
      };
    }
    const rec = records[run.gameId];
    const score = Number(run.score) || 0;
    const wpm = Number(run.wpm) || 0;
    const acc = Number(run.accuracy) || 0;
    const passed = run.passed !== false && !run.failedSurvival;

    rec.runsCount += 1;
    if (passed) rec.winsCount += 1;
    rec.bestScore = Math.max(rec.bestScore, score);
    rec.bestWpm = Math.max(rec.bestWpm, wpm);
    rec.bestAccuracy = Math.max(rec.bestAccuracy, acc);
    rec.totalSeconds += Math.max(0, Number(run.durationSeconds) || 0);
    if (!rec.lastTimestamp) {
      rec.lastScore = score;
      rec.lastTimestamp = run.timestamp || null;
    }

    // Unlock Master challenge for this mode once player wins on Standard/Ace with >=88% accuracy
    if (passed && acc >= 88 && (run.difficulty === 'ace' || run.difficulty === 'master' || rec.winsCount >= 2)) {
      rec.masterUnlocked = true;
    }
  }

  // Also merge persisted unlock flags so upgrades keep past unlocks cleanly
  const storedUnlocks = normalizeGameProgress(gameProgress).unlockedChallenges;
  for (const [gameId, info] of Object.entries(storedUnlocks)) {
    if (!records[gameId]) {
      records[gameId] = {
        gameId,
        runsCount: 0,
        winsCount: 0,
        bestScore: 0,
        bestWpm: 0,
        bestAccuracy: 0,
        totalSeconds: 0,
        lastScore: 0,
        lastTimestamp: null,
        masterUnlocked: Boolean(info?.masterUnlocked),
      };
    } else if (info?.masterUnlocked) {
      records[gameId].masterUnlocked = true;
    }
  }

  return records;
}

/**
 * Checks if a given game difficulty is currently unlocked for a mode.
 */
export function isDifficultyUnlocked(gameId, difficultyId, perGameRecords = {}) {
  if (difficultyId !== 'master') return true;
  return Boolean(perGameRecords?.[gameId]?.masterUnlocked);
}

/**
 * Selects today's Featured Daily Game Challenge deterministically from the expanded arcade pool.
 */
export function getDailyFeaturedGame(dateKey = getLocalDateKey(), definitions = []) {
  if (!Array.isArray(definitions) || definitions.length === 0) return null;
  let sum = 0;
  for (let i = 0; i < dateKey.length; i++) sum = (sum * 31 + dateKey.charCodeAt(i)) >>> 0;
  return {
    dateKey,
    seed: `daily_${dateKey}`,
    game: definitions[sum % definitions.length],
    targetAccuracy: 90,
    bonusXp: 35,
  };
}

/**
 * Computes Weekly Game Goal progress from gameHistory for the active calendar week.
 */
export function computeWeeklyGameGoal({
  gameHistory = [],
  gameProgress = DEFAULT_GAME_PROGRESS,
  now = new Date(),
} = {}) {
  const weekKey = getLocalWeekKey(now);
  const list = Array.isArray(gameHistory) ? gameHistory : [];
  const weekRuns = list.filter((run) => {
    if (!run?.timestamp) return false;
    return getLocalWeekKey(run.timestamp) === weekKey;
  });

  const validWins = weekRuns.filter(
    (r) => r.passed !== false && !r.failedSurvival && (Number(r.durationSeconds) || 0) >= 1 && (Number(r.totalKeystrokes ?? 10) >= 5)
  );
  const distinctModes = new Set(weekRuns.map((r) => r.gameId).filter(Boolean)).size;
  const targetRuns = 5;
  const currentRuns = validWins.length;
  const completed = currentRuns >= targetRuns;
  const normalized = normalizeGameProgress(gameProgress);
  const claimed = Boolean(normalized.weeklyGoals?.[weekKey]?.claimed);

  return {
    weekKey,
    title: 'Weekly Arcade Pilot',
    description: 'Win 5 valid typing game rounds this week.',
    currentRuns,
    targetRuns,
    distinctModes,
    pct: Math.min(100, Math.round((currentRuns / targetRuns) * 100)),
    completed,
    claimed,
    xpReward: 90,
  };
}

/**
 * Updates persistent game progression state cleanly after a completed run.
 */
export function applyRunToGameProgress(prevProgress, run, dateKey = getLocalDateKey()) {
  const next = normalizeGameProgress(prevProgress);
  if (!run || (Number(run.durationSeconds) || 0) < 1) return next;

  const passed = run.passed !== false && !run.failedSurvival;
  const acc = Number(run.accuracy) || 0;

  if (passed) {
    next.consecutiveWins += 1;
    next.bestConsecutiveWins = Math.max(next.bestConsecutiveWins, next.consecutiveWins);
  } else {
    next.consecutiveWins = 0;
  }

  if (run.gameId && passed && acc >= 88) {
    const prevEntry = next.unlockedChallenges[run.gameId] || {};
    const prevWins = Number(prevEntry.winsCount || 0) + 1;
    const unlockMaster = Boolean(
      prevEntry.masterUnlocked || run.difficulty === 'ace' || run.difficulty === 'master' || prevWins >= 2
    );
    next.unlockedChallenges[run.gameId] = {
      ...prevEntry,
      winsCount: prevWins,
      masterUnlocked: unlockMaster,
    };
  }

  if (run.isDailyFeatured && passed && !next.dailyCompletedDates[dateKey]) {
    next.dailyCompletedDates[dateKey] = {
      gameId: run.gameId,
      score: Number(run.score) || 0,
      timestamp: run.timestamp || new Date().toISOString(),
    };
  }

  return next;
}
