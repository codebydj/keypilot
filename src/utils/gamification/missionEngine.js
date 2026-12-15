import { getLocalDateKey } from '../../data/missions/dailyMissions.js';

export function computeTodayMissionMetrics(sessions = [], stageAttempts = {}) {
  const todayKey = getLocalDateKey();
  const todaySessions = sessions.filter((s) => {
    if (!s?.timestamp) return false;
    const d = new Date(s.timestamp);
    return !Number.isNaN(d.getTime()) && getLocalDateKey(d) === todayKey;
  });

  const totalSeconds = todaySessions.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
  const todayMinutes = Math.round((totalSeconds / 60) * 10) / 10;
  const todayBestAccuracy = todaySessions.length
    ? Math.max(...todaySessions.map((s) => s.accuracy || 0))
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
      const d = new Date(a.timestamp);
      if (!Number.isNaN(d.getTime()) && getLocalDateKey(d) === todayKey) {
        todayStagesPassed += 1;
      }
    }
  }

  return {
    todaySessions: todaySessions.length,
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
