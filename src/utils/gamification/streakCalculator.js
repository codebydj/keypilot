import { getLocalDateKey } from '../../data/missions/dailyMissions.js';

export function buildActivityDayMap(sessions = [], xpTransactions = []) {
  const dayMap = {};
  for (const s of sessions) {
    if (!s?.timestamp) continue;
    const d = new Date(s.timestamp);
    if (Number.isNaN(d.getTime())) continue;
    const key = getLocalDateKey(d);
    if (!dayMap[key]) {
      dayMap[key] = { dateKey: key, sessions: 0, seconds: 0, xp: 0 };
    }
    dayMap[key].sessions += 1;
    dayMap[key].seconds += Math.max(0, s.durationSeconds || 0);
  }

  for (const tx of xpTransactions) {
    if (!tx?.timestamp || !tx.amount) continue;
    const d = new Date(tx.timestamp);
    if (Number.isNaN(d.getTime())) continue;
    const key = getLocalDateKey(d);
    if (dayMap[key]) {
      dayMap[key].xp += Math.max(0, tx.amount || 0);
    }
  }

  return dayMap;
}

export function calculateStreaksFromSessions(sessions = [], xpTransactions = []) {
  const dayMap = buildActivityDayMap(sessions, xpTransactions);
  const keys = Object.keys(dayMap).sort();
  if (keys.length === 0) {
    return { currentStreak: 0, longestStreak: 0, totalActiveDays: 0, dayMap };
  }

  // Longest streak across all recorded dates
  let longest = 1;
  let run = 1;
  for (let i = 1; i < keys.length; i++) {
    const prev = new Date(`${keys[i - 1]}T00:00:00`);
    const curr = new Date(`${keys[i]}T00:00:00`);
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  // Current streak ending today or yesterday
  let current = 0;
  const cursor = new Date();
  if (!dayMap[getLocalDateKey(cursor)]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dayMap[getLocalDateKey(cursor)]) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    currentStreak: current,
    longestStreak: Math.max(longest, current),
    totalActiveDays: keys.length,
    dayMap,
  };
}
