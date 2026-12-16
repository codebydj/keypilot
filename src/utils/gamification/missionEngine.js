import { getLocalDateKey } from '../../data/missions/dailyMissions.js';

export function computeTodayMissionMetrics(sessions = [], stageAttempts = {}, gameHistory = []) {
  const todayKey = getLocalDateKey();
  const isToday = (ts) => {
    if (!ts) return false;
    const d = new Date(ts);
    return !Number.isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
  };

  const todaySessions = sessions.filter((s) => isToday(s?.timestamp));
  const todayGames = (Array.isArray(gameHistory) ? gameHistory : []).filter(
    (g) => isToday(g?.timestamp) && (Number(g?.durationSeconds) || 0) >= 1
  );

  const combinedRuns = [...todaySessions, ...todayGames];
  const totalSeconds = combinedRuns.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
  const todayMinutes = Math.round((totalSeconds / 60) * 10) / 10;
  const todayBestAccuracy = combinedRuns.length
    ? Math.max(...combinedRuns.map((s) => s.accuracy || 0))
    : 0;
  const todayAdaptiveDrills = todaySessions.filter((s) => s.type === 'adaptive').length;
  const todayLearningRuns = todaySessions.filter(
    (s) => s.type === 'lesson' || s.type === 'stage'
  ).length;

  let todayStagesPassed = 0;
  for (const attempts of Object.values(stageAttempts)) {
    if (!Array.isArray(attempts)) continue;
    for (const a of attempts) {
      if (!a.passed || !a.timestamp) continue;
      if (isToday(a.timestamp)) {
        todayStagesPassed += 1;
      }
    }
  }

  return {
    todaySessions: combinedRuns.length,
    todayGamesCount: todayGames.length,
    todayMinutes,
    todayBestAccuracy,
    todayAdaptiveDrills,
    todayLearningRuns,
    todayStagesPassed,
  };
}

export function evaluateMissions(missions = [], metrics = {}) {
  return missions.map((m) => {
    const current = metrics[m.metric] ?? 0;
    const completed = current >= m.target;
    const pct = Math.min(100, Math.round((current / Math.max(1, m.target)) * 100));
    return {
      ...m,
      current,
      completed,
      pct,
    };
  });
}
