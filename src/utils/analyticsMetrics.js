import { getLocalDateKey } from '../data/missions/dailyMissions.js';

export const ANALYTICS_RANGES = [
  { id: '7d', label: '7 Days', days: 7 },
  { id: '30d', label: '30 Days', days: 30 },
  { id: '90d', label: '90 Days', days: 90 },
  { id: 'all', label: 'All Time', days: null },
];

export function filterSessionsByRange(sessions = [], rangeId = '30d') {
  const cfg = ANALYTICS_RANGES.find((r) => r.id === rangeId);
  if (!cfg || !cfg.days) return sessions;

  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - (cfg.days - 1));

  return sessions.filter((s) => {
    if (!s?.timestamp) return false;
    const d = new Date(s.timestamp);
    return !Number.isNaN(d.getTime()) && d >= cutoff;
  });
}

export function computeAnalyticsSummary({
  sessions = [],
  lessonsProgress = {},
  stageProgress = {},
}) {
  const validSessions = sessions.filter((s) => {
    if (!s?.timestamp) return false;
    return !Number.isNaN(new Date(s.timestamp).getTime());
  });

  const totalSessions = validSessions.length;
  const avgWpm = totalSessions
    ? Math.round(validSessions.reduce((sum, s) => sum + (s.wpm || 0), 0) / totalSessions)
    : 0;
  const bestWpm = totalSessions ? Math.max(...validSessions.map((s) => s.wpm || 0)) : 0;
  const avgAccuracy = totalSessions
    ? Math.round((validSessions.reduce((sum, s) => sum + (s.accuracy || 0), 0) / totalSessions) * 10) / 10
    : 0;
  const bestAccuracy = totalSessions ? Math.max(...validSessions.map((s) => s.accuracy || 0)) : 0;
  const avgCpm = totalSessions
    ? Math.round(validSessions.reduce((sum, s) => sum + (s.cpm || 0), 0) / totalSessions)
    : 0;

  const totalPracticeSeconds = validSessions.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
  const totalPracticeMinutes = Math.round((totalPracticeSeconds / 60) * 10) / 10;
  const totalCorrectChars = validSessions.reduce((sum, s) => sum + (s.correctChars || 0), 0);
  const totalIncorrectAttempts = validSessions.reduce((sum, s) => sum + (s.incorrectKeystrokes || 0), 0);

  const completedLessons = Object.values(lessonsProgress).filter((l) => l?.completed).length;
  const completedStages = Object.values(stageProgress).filter((s) => s?.completed).length;

  return {
    totalSessions,
    avgWpm,
    bestWpm,
    avgAccuracy,
    bestAccuracy,
    avgCpm,
    totalPracticeMinutes,
    totalCorrectChars,
    totalIncorrectAttempts,
    completedLessons,
    completedStages,
  };
}

export function computeCodeMetricsSummary(sessions = []) {
  const codeSessions = sessions.filter((s) => s?.isCode || s?.codeMetrics || s?.type === 'programmer');
  const withSym = codeSessions.filter(
    (s) => s.codeMetrics && typeof s.codeMetrics.symbolAccuracy === 'number'
  );
  const withBrackets = codeSessions.filter(
    (s) => s.codeMetrics && typeof s.codeMetrics.bracketPairAccuracy === 'number'
  );

  const avgSymbolAccuracy = withSym.length
    ? Math.round(
        (withSym.reduce((sum, s) => sum + s.codeMetrics.symbolAccuracy, 0) / withSym.length) * 10
      ) / 10
    : null;

  const avgBracketPairAccuracy = withBrackets.length
    ? Math.round(
        (withBrackets.reduce((sum, s) => sum + s.codeMetrics.bracketPairAccuracy, 0) /
          withBrackets.length) *
          10
      ) / 10
    : null;

  const totalIndentErrors = codeSessions.reduce(
    (sum, s) => sum + (s.codeMetrics?.indentErrors || 0),
    0
  );

  return {
    codeSessionsCount: codeSessions.length,
    avgSymbolAccuracy,
    avgBracketPairAccuracy,
    totalIndentErrors,
  };
}

export function buildTrendSeries(sessions = []) {
  const ordered = [...sessions]
    .filter((s) => s?.timestamp && !Number.isNaN(new Date(s.timestamp).getTime()))
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  return ordered.map((s, idx) => {
    const d = new Date(s.timestamp);
    return {
      index: idx + 1,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      wpm: s.wpm || 0,
      accuracy: s.accuracy || 0,
      cpm: s.cpm || 0,
    };
  });
}

export function buildDailyDurationSeries(sessions = []) {
  const byDay = {};
  for (const s of sessions) {
    if (!s?.timestamp) continue;
    const d = new Date(s.timestamp);
    if (Number.isNaN(d.getTime())) continue;
    const key = getLocalDateKey(d);
    if (!byDay[key]) {
      byDay[key] = { dateKey: key, label: key.slice(5), minutes: 0, sessions: 0 };
    }
    byDay[key].minutes += (s.durationSeconds || 0) / 60;
    byDay[key].sessions += 1;
  }

  return Object.values(byDay)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .map((d) => ({
      ...d,
      minutes: Math.round(d.minutes * 10) / 10,
    }));
}
