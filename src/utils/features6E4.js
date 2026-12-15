import { calculateTypingMetrics } from './typingMetrics.js';

/**
 * Computes progress percentages for daily minutes, WPM goal, and Accuracy goal.
 */
export function computeGoalProgress({
  todayMinutes = 0,
  dailyGoalMinutes = 15,
  avgWpm = 0,
  targetWpm = 45,
  avgAccuracy = 0,
  targetAccuracy = 95,
} = {}) {
  const safeDailyGoal = Math.max(1, Number(dailyGoalMinutes) || 15);
  const safeWpmGoal = Math.max(10, Number(targetWpm) || 45);
  const safeAccGoal = Math.max(50, Math.min(100, Number(targetAccuracy) || 95));

  const dailyPct = Math.min(100, Math.round((Math.max(0, Number(todayMinutes) || 0) / safeDailyGoal) * 100));
  const wpmPct = avgWpm > 0 ? Math.min(100, Math.round((avgWpm / safeWpmGoal) * 100)) : 0;
  const accuracyPct = avgAccuracy > 0 ? Math.min(100, Math.round((avgAccuracy / safeAccGoal) * 100)) : 0;

  return {
    dailyPct,
    wpmPct,
    accuracyPct,
    targetWpm: safeWpmGoal,
    targetAccuracy: safeAccGoal,
  };
}

/**
 * Computes per-mode prior personal best from sessions / stageProgress / lessonsProgress.
 */
export function computeModePersonalBest({
  sessions = [],
  stageProgress = {},
  lessonsProgress = {},
  context,
  subType = null,
  sourceId = null,
}) {
  if (context === 'stage' && sourceId) {
    const rec = stageProgress[sourceId];
    return {
      bestWpm: Number(rec?.bestWpm) || 0,
      bestAccuracy: Number(rec?.bestAccuracy) || 0,
      modeLabel: 'stage best',
    };
  }
  if (context === 'lesson' && sourceId) {
    const rec = lessonsProgress[sourceId];
    return {
      bestWpm: Number(rec?.bestWpm) || 0,
      bestAccuracy: Number(rec?.bestAccuracy) || 0,
      modeLabel: 'lesson best',
    };
  }

  const targetType =
    context === 'quick-test' ? 'quick-test' : subType || context;
  const matching = (Array.isArray(sessions) ? sessions : []).filter((s) => {
    if (!s || typeof s !== 'object') return false;
    if (targetType === 'quick-test') return !s.type || s.type === 'quick-test';
    return s.type === targetType;
  });

  if (matching.length === 0) {
    return { bestWpm: 0, bestAccuracy: 0, modeLabel: '' };
  }

  const bestWpm = matching.reduce((m, s) => Math.max(m, Number(s.wpm) || 0), 0);
  const bestAccuracy = matching.reduce((m, s) => Math.max(m, Number(s.accuracy) || 0), 0);
  const labelMap = {
    'quick-test': 'Quick Test best',
    keyboard: 'Keyboard best',
    programmer: 'Coder best',
    custom: 'Passages best',
    adaptive: 'Drill best',
    game: 'Game best',
  };
  return {
    bestWpm,
    bestAccuracy,
    modeLabel: labelMap[targetType] || 'mode best',
  };
}

/**
 * Computes 7-day rolling Weekly Review stats compared to the prior 7-day window.
 * No extra storage required — uses existing persisted sessions & keyboardStats.
 */
export function computeWeeklyReview({
  sessions = [],
  keyboardStats = {},
  adaptiveProgress = {},
  now = new Date(),
} = {}) {
  const nowMs = now instanceof Date ? now.getTime() : Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;
  const weekStartMs = nowMs - 7 * DAY_MS;
  const prevWeekStartMs = nowMs - 14 * DAY_MS;

  const thisWeek = [];
  const lastWeek = [];

  for (const s of Array.isArray(sessions) ? sessions : []) {
    if (!s?.timestamp) continue;
    const t = Date.parse(s.timestamp);
    if (!Number.isFinite(t) || t > nowMs) continue;
    if (t >= weekStartMs) thisWeek.push(s);
    else if (t >= prevWeekStartMs) lastWeek.push(s);
  }

  const summarize = (list) => {
    const count = list.length;
    const totalSeconds = list.reduce((sum, s) => sum + (Number(s.durationSeconds) || 0), 0);
    const totalMinutes = Math.round(totalSeconds / 60);
    const bestWpm = count ? Math.max(...list.map((s) => Number(s.wpm) || 0)) : 0;
    const avgWpm = count
      ? Math.round(list.reduce((sum, s) => sum + (Number(s.wpm) || 0), 0) / count)
      : 0;
    const avgAccuracy = count
      ? Math.round((list.reduce((sum, s) => sum + (Number(s.accuracy) || 0), 0) / count) * 10) / 10
      : 0;
    return { count, totalMinutes, bestWpm, avgWpm, avgAccuracy };
  };

  const cur = summarize(thisWeek);
  const prev = summarize(lastWeek);

  // Identify most improved key (positive delta from adaptive history, or highest qualified accuracy in recent stats)
  let mostImprovedKey = null;
  let bestImprovementDelta = -Infinity;

  for (const [key, stat] of Object.entries(keyboardStats || {})) {
    if (!stat || (stat.total || 0) < 10) continue;
    const prevAcc = adaptiveProgress?.[key]?.lastAccuracy;
    const delta =
      typeof prevAcc === 'number'
        ? Math.round(((stat.accuracy || 0) - prevAcc) * 10) / 10
        : 0;
    if (delta > 0 && delta > bestImprovementDelta) {
      bestImprovementDelta = delta;
      mostImprovedKey = {
        key,
        accuracy: stat.accuracy,
        delta,
      };
    }
  }

  if (!mostImprovedKey) {
    const practicedThisWeek = Object.entries(keyboardStats || {})
      .filter(([, s]) => s && (s.total || 0) >= 10 && Date.parse(s.lastPracticedAt || 0) >= weekStartMs)
      .sort((a, b) => (b[1].accuracy || 0) - (a[1].accuracy || 0));
    if (practicedThisWeek.length > 0) {
      const [k, s] = practicedThisWeek[0];
      mostImprovedKey = { key: k, accuracy: s.accuracy, delta: null };
    }
  }

  return {
    isSunday: (now instanceof Date ? now : new Date(nowMs)).getDay() === 0,
    sessionsCount: cur.count,
    totalMinutes: cur.totalMinutes,
    bestWpm: cur.bestWpm,
    avgWpm: cur.avgWpm,
    avgAccuracy: cur.avgAccuracy,
    mostImprovedKey,
    deltas: {
      sessionsDelta: cur.count - prev.count,
      minutesDelta: cur.totalMinutes - prev.totalMinutes,
      bestWpmDelta: prev.count > 0 ? cur.bestWpm - prev.bestWpm : null,
      avgWpmDelta: prev.count > 0 ? cur.avgWpm - prev.avgWpm : null,
    },
    hasLastWeekData: prev.count > 0,
  };
}

/**
 * Evaluates Smart Practice Launcher items with 10-attempt analytics gating.
 */
export function buildSmartLauncherItems({ analysis = {}, keyboardStats = {} } = {}) {
  const qualifiedKeys = Object.values(keyboardStats || {}).filter((s) => (s?.total || 0) >= 10).length;
  const weakKeys = analysis.weakKeys || [];
  const slowBigrams = analysis.slowBigrams || [];
  const weakSymbols = weakKeys.filter((k) => /[^a-zA-Z0-9\s]/.test(k.key));

  const weakKeyTargets = weakKeys.slice(0, 4).map((k) => k.key);
  const slowBigramTargets = slowBigrams.slice(0, 5).map((b) => b.bigram);

  return [
    {
      id: 'weak-keys',
      label: 'Practice Weak Keys',
      disabled: weakKeys.length === 0,
      hint:
        weakKeys.length > 0
          ? `Targets ${weakKeyTargets.map((k) => k.toUpperCase()).join(' ')} (<85% acc)`
          : qualifiedKeys === 0
          ? 'Type ≥10 attempts per key to unlock weak-key detection'
          : 'All keys with ≥10 attempts are ≥85% accuracy!',
      to: '/weak-keys',
      state: weakKeys.length > 0
        ? {
            autoDrill: {
              targetKeys: weakKeyTargets,
              title: `Weak-Key Focus: ${weakKeyTargets.map((k) => k.toUpperCase()).join(' ')}`,
              initialAccuracy: weakKeys[0].accuracy,
              nonce: `smart_wk_${Date.now()}`,
            },
          }
        : null,
    },
    {
      id: 'slow-bigrams',
      label: 'Drill Slow Bigrams',
      disabled: slowBigrams.length === 0,
      hint:
        slowBigrams.length > 0
          ? `Targets ${slowBigramTargets.slice(0, 3).map((b) => `${b[0]}→${b[1]}`).join(', ')}`
          : 'Complete ≥10 attempts on letter pairs to detect slow transitions',
      to: '/weak-keys',
      state: slowBigrams.length > 0
        ? {
            autoDrill: {
              targetKeys: Array.from(new Set(slowBigramTargets.flatMap((b) => b.split('')))),
              targetBigrams: slowBigramTargets,
              title: 'Slow Bigram Transition Drill',
              initialAccuracy: 78,
              nonce: `smart_bg_${Date.now()}`,
            },
          }
        : null,
    },
    {
      id: 'symbols',
      label: 'Symbols',
      disabled: false,
      hint:
        weakSymbols.length > 0
          ? `Weak symbols detected (${weakSymbols.slice(0, 3).map((s) => s.key).join(' ')}) — open drill`
          : 'Practice { } [ ] ( ) => and Shift combos',
      to: weakSymbols.length > 0 ? '/weak-keys' : '/programmer',
      state: weakSymbols.length > 0
        ? {
            autoDrill: {
              targetKeys: weakSymbols.slice(0, 4).map((s) => s.key),
              title: 'Weak Symbols Drill',
              initialAccuracy: weakSymbols[0].accuracy,
              nonce: `smart_sym_${Date.now()}`,
            },
          }
        : null,
    },
  ];
}

/**
 * Checks whether break & posture reminder should be shown outside active typing.
 */
export function shouldShowBreakReminder({
  enabled = false,
  intervalMinutes = 20,
  sessions = [],
  lastDismissedAt = 0,
  nowMs = Date.now(),
} = {}) {
  if (!enabled) return false;
  const safeInterval = Math.max(5, Number(intervalMinutes) || 20);
  const cutoff = Math.max(Number(lastDismissedAt) || 0, nowMs - safeInterval * 60 * 1000 * 1.5);
  let secondsSinceDismiss = 0;
  for (const s of Array.isArray(sessions) ? sessions : []) {
    const t = Date.parse(s?.timestamp || 0);
    if (!Number.isFinite(t) || t <= cutoff) continue;
    secondsSinceDismiss += Number(s?.durationSeconds) || 0;
  }
  return secondsSinceDismiss >= safeInterval * 60;
}

/**
 * Deterministic verification that typing options (caret/blind) do not alter metrics.
 */
export function computeMetricsPureCheck({ correctChars, correctKeystrokes, incorrectKeystrokes, elapsedSeconds }) {
  return calculateTypingMetrics({
    correctChars,
    correctKeystrokes,
    incorrectKeystrokes,
    elapsedSeconds,
  });
}

/**
 * Simple case-insensitive fuzzy substring matcher for Command Palette.
 */
export function fuzzyMatchScore(query = '', text = '') {
  const q = query.trim().toLowerCase();
  const hay = text.toLowerCase();
  if (!q) return 1;
  if (hay === q) return 100;
  const idx = hay.indexOf(q);
  if (idx === 0) return 85;
  if (idx > 0) return 65 - Math.min(20, idx);

  let qi = 0;
  for (let i = 0; i < hay.length && qi < q.length; i++) {
    if (hay[i] === q[qi]) qi += 1;
  }
  return qi === q.length ? 30 : 0;
}
