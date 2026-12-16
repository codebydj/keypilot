import { getBadgesForMonth, getMonthTheme } from '../../data/achievements/monthlyBadgeDefinitions.js';

export const DEFAULT_MONTHLY_BADGES_STATE = {
  schemaVersion: 1,
  activeMonthKey: null,
  earnedByMonth: {}, // { 'YYYY-MM': { [badgeId]: { unlockedAt, xpAwarded } } }
};

export function getLocalMonthKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getSeasonForMonth(monthNum) {
  const m = Number(monthNum) || 1;
  if (m === 12 || m <= 2) return 'Winter';
  if (m <= 5) return 'Spring';
  if (m <= 8) return 'Summer';
  return 'Autumn';
}

export function parseMonthKey(monthKey) {
  const m = String(monthKey || '').match(/^(\d{4})-(\d{2})$/);
  if (!m) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  }
  return { year: Number(m[1]), month: Math.max(1, Math.min(12, Number(m[2]))) };
}

export function computeMonthlyMetrics({ sessions = [], gameHistory = [], monthKey }) {
  const targetKey = monthKey || getLocalMonthKey();
  const monthSessions = (Array.isArray(sessions) ? sessions : []).filter((s) => {
    if (!s?.timestamp) return false;
    return getLocalMonthKey(s.timestamp) === targetKey;
  });

  const activeDaySet = new Set();
  let totalSeconds = 0;
  let bestWpm = 0;
  let sessions96Plus = 0;
  let flawlessCount = 0;

  for (const s of monthSessions) {
    const d = new Date(s.timestamp);
    if (!Number.isNaN(d.getTime())) {
      activeDaySet.add(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      );
    }
    totalSeconds += Math.max(0, Number(s.durationSeconds) || 0);
    if ((Number(s.accuracy) || 0) >= 90 && (Number(s.durationSeconds) || 0) > 0) {
      bestWpm = Math.max(bestWpm, Math.round(Number(s.wpm) || 0));
    }
    if ((Number(s.accuracy) || 0) >= 96 && (Number(s.durationSeconds) || 0) > 0) {
      sessions96Plus += 1;
    }
    if ((Number(s.totalKeystrokes) || 0) >= 10 && (Number(s.incorrectKeystrokes) || 0) === 0) {
      flawlessCount += 1;
    }
  }

  const monthGames = (Array.isArray(gameHistory) ? gameHistory : []).filter((g) => {
    if (!g?.timestamp) return false;
    return getLocalMonthKey(g.timestamp) === targetKey;
  });

  return {
    monthKey: targetKey,
    sessionsCount: monthSessions.length,
    activeDays: activeDaySet.size,
    minutesPracticed: Math.round(totalSeconds / 60),
    bestWpm,
    sessions96Plus,
    gameRuns: monthGames.length,
    flawlessCount,
  };
}

/**
 * Evaluates current calendar month's badges safely without ever deleting
 * previous months' earned badge records or awarding duplicates.
 */
export function reconcileMonthlyBadges({
  storedState = DEFAULT_MONTHLY_BADGES_STATE,
  sessions = [],
  gameHistory = [],
  now = new Date(),
} = {}) {
  const safeStored = {
    ...DEFAULT_MONTHLY_BADGES_STATE,
    ...(storedState && typeof storedState === 'object' && !Array.isArray(storedState)
      ? storedState
      : {}),
    earnedByMonth:
      storedState?.earnedByMonth && typeof storedState.earnedByMonth === 'object'
        ? { ...storedState.earnedByMonth }
        : {},
  };

  const monthKey = getLocalMonthKey(now);
  const { year, month } = parseMonthKey(monthKey);
  const monthTheme = getMonthTheme(month);
  const catalogue = getBadgesForMonth(month);
  const metrics = computeMonthlyMetrics({ sessions, gameHistory, monthKey });

  const prevMonthEarned =
    safeStored.earnedByMonth[monthKey] && typeof safeStored.earnedByMonth[monthKey] === 'object'
      ? { ...safeStored.earnedByMonth[monthKey] }
      : {};

  const newlyUnlocked = [];
  const nowIso = now instanceof Date ? now.toISOString() : new Date().toISOString();

  // Never award any badge simply for opening the site (must have >= 1 session or game in month)
  const hasActivityThisMonth = metrics.sessionsCount > 0 || metrics.gameRuns > 0;

  const evaluatedBadges = catalogue.map((badge) => {
    const currentValue = Number(metrics[badge.metric] || 0);
    const alreadyEarned = Boolean(prevMonthEarned[badge.id]);
    const meetsCriteria = hasActivityThisMonth && currentValue >= badge.target;

    if (meetsCriteria && !alreadyEarned) {
      prevMonthEarned[badge.id] = {
        unlockedAt: nowIso,
        xpAwarded: true,
      };
      newlyUnlocked.push(badge);
    }

    const unlocked = Boolean(prevMonthEarned[badge.id]);
    const progressPct = Math.max(0, Math.min(100, Math.round((currentValue / badge.target) * 100)));

    return {
      ...badge,
      unlocked,
      unlockedAt: prevMonthEarned[badge.id]?.unlockedAt || null,
      currentValue: Math.min(badge.target, currentValue),
      progressPct: unlocked ? 100 : progressPct,
    };
  });

  const nextEarnedByMonth = { ...safeStored.earnedByMonth };
  if (Object.keys(prevMonthEarned).length > 0) {
    nextEarnedByMonth[monthKey] = prevMonthEarned;
  }

  const nextState = {
    schemaVersion: 1,
    activeMonthKey: monthKey,
    earnedByMonth: nextEarnedByMonth,
  };

  const lifetimeEarnedCount = Object.values(nextEarnedByMonth).reduce(
    (sum, mMap) => sum + (mMap && typeof mMap === 'object' ? Object.keys(mMap).length : 0),
    0
  );

  return {
    monthKey,
    year,
    month,
    season: getSeasonForMonth(month),
    monthTheme,
    metrics,
    badges: evaluatedBadges,
    newlyUnlocked,
    earnedCount: evaluatedBadges.filter((b) => b.unlocked).length,
    totalCount: evaluatedBadges.length,
    lifetimeEarnedCount,
    nextState,
  };
}
