import { BADGES } from '../../data/achievements/badges.js';
import { SECRET_CHALLENGES } from '../../data/achievements/secretChallenges.js';

export const ALL_ACHIEVEMENTS = [...BADGES, ...SECRET_CHALLENGES];

export function buildAchievementContext({
  sessions = [],
  lessonsProgress = {},
  stageProgress = {},
  stageAttempts = {},
  keyboardStats = {},
  longestStreak = 0,
  flags = {},
}) {
  const quickTestCount = sessions.filter((s) => !s.type || s.type === 'quick-test').length;
  const completedLessons = Object.values(lessonsProgress).filter((l) => l?.completed).length;
  const completedStages = Object.values(stageProgress).filter((s) => s?.completed).length;

  const bestWpm = sessions.length ? Math.max(...sessions.map((s) => s.wpm || 0)) : 0;
  const bestAccuracy = sessions.length ? Math.max(...sessions.map((s) => s.accuracy || 0)) : 0;

  const masteredKeysCount = Object.values(keyboardStats).filter(
    (k) => (k.total || 0) >= 20 && (k.accuracy || 0) >= 95
  ).length;

  const practicedRows = new Set();
  for (const ch of Object.keys(keyboardStats)) {
    if ('asdfghjkl;'.includes(ch)) practicedRows.add('home');
    if ('qwertyuiop'.includes(ch)) practicedRows.add('top');
    if ('zxcvbnm'.includes(ch)) practicedRows.add('bottom');
    if ('1234567890'.includes(ch)) practicedRows.add('number');
  }

  let recoveredStageCount = 0;
  let maxFailuresBeforePass = 0;
  for (const [stageId, attempts] of Object.entries(stageAttempts)) {
    if (!Array.isArray(attempts)) continue;
    const passed = stageProgress[stageId]?.completed;
    const failCount = attempts.filter((a) => !a.passed).length;
    if (passed && failCount > 0) {
      recoveredStageCount += 1;
      maxFailuresBeforePass = Math.max(maxFailuresBeforePass, failCount);
    }
  }

  const hasNightOwlSession = sessions.some((s) => {
    const d = new Date(s.timestamp);
    if (Number.isNaN(d.getTime())) return false;
    const hr = d.getHours();
    return hr >= 0 && hr < 4;
  });

  const hasFlawlessSession = sessions.some(
    (s) => (s.totalKeystrokes || 0) >= 10 && (s.incorrectKeystrokes || 0) === 0
  );

  return {
    totalSessions: sessions.length,
    quickTestCount,
    completedLessons,
    completedStages,
    bestWpm,
    bestAccuracy,
    longestStreak,
    masteredKeysCount,
    practicedRows,
    recoveredStageCount,
    maxFailuresBeforePass,
    hasNightOwlSession,
    hasFlawlessSession,
    beatPersonalBestCount: flags.beatPersonalBestCount || 0,
    hasBigComeback: Boolean(flags.hasBigComeback),
    hasNoBackspaceSession: Boolean(flags.hasNoBackspaceSession),
    typedSecretCallsign: Boolean(flags.typedSecretCallsign),
  };
}

export function evaluateAchievements(ctx, unlockedMap = {}) {
  const newlyUnlocked = [];
  for (const badge of ALL_ACHIEVEMENTS) {
    if (unlockedMap[badge.id]) continue;
    try {
      if (badge.check(ctx)) {
        newlyUnlocked.push(badge);
      }
    } catch {
      // Ignore individual check errors
    }
  }
  return newlyUnlocked;
}
