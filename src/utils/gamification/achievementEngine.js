import { BADGES } from '../../data/achievements/badges.js';
import { SECRET_CHALLENGES } from '../../data/achievements/secretChallenges.js';
import { ADVANCED_BADGES } from '../../data/achievements/advancedBadges.js';
import { getAnimalRankById, getCurrentAnimalRank } from '../animalRank.js';

export const ALL_ACHIEVEMENTS = [...BADGES, ...SECRET_CHALLENGES, ...ADVANCED_BADGES];

export function buildAchievementContext({
  sessions = [],
  lessonsProgress = {},
  stageProgress = {},
  stageAttempts = {},
  keyboardStats = {},
  longestStreak = 0,
  flags = {},
  gameHistory = [],
  adaptiveProgress = {},
  animalRankState = null,
  revisionSchedule = null,
  monthlyBadgesState = null,
}) {
  const quickTestCount = sessions.filter((s) => !s.type || s.type === 'quick-test').length;
  const lessonValues = Object.values(lessonsProgress || {});
  const completedLessons = lessonValues.filter((l) => l?.completed).length;
  const cleanLessonsCount = lessonValues.filter(
    (l) => l?.completed && (Number(l?.bestAccuracy) || 0) >= 95
  ).length;

  const stageValues = Object.values(stageProgress || {});
  const completedStages = stageValues.filter((s) => s?.completed).length;
  const totalStars = stageValues.reduce((sum, s) => sum + (Number(s?.stars) || 0), 0);

  const bestWpm = sessions.length ? Math.max(...sessions.map((s) => s.wpm || 0)) : 0;
  const bestAccuracy = sessions.length ? Math.max(...sessions.map((s) => s.accuracy || 0)) : 0;

  let totalSeconds = 0;
  let sessions80Plus = 0;
  let sessions100Plus = 0;
  let sessions97Plus = 0;
  let sessions98Plus = 0;
  let sessions99Plus = 0;
  let flawlessCount = 0;
  let has100Wpm99AccSession = false;
  let programmerCount = 0;
  let programmerBestWpm = 0;
  let programmerBestAcc = 0;
  let bestConsistencyPct = 0;
  const dailyKeystrokes = {};
  const distinctMonths = new Set();

  for (const s of sessions) {
    if (!s || typeof s !== 'object') continue;
    const wpm = Number(s.wpm) || 0;
    const acc = Number(s.accuracy) || 0;
    const dur = Math.max(0, Number(s.durationSeconds) || 0);
    const keys = Number(s.totalKeystrokes) || 0;
    const errs = Number(s.incorrectKeystrokes) || 0;
    const cons = Number(s.consistencyPct) || 0;

    totalSeconds += dur;
    if (cons > bestConsistencyPct && dur > 0) bestConsistencyPct = cons;
    if (wpm >= 80 && dur > 0) sessions80Plus += 1;
    if (wpm >= 100 && dur > 0) sessions100Plus += 1;
    if (acc >= 97 && dur > 0) sessions97Plus += 1;
    if (acc >= 98 && dur > 0) sessions98Plus += 1;
    if (acc >= 99 && dur > 0) sessions99Plus += 1;
    if (keys >= 10 && errs === 0) flawlessCount += 1;
    if (wpm >= 100 && acc >= 99 && dur > 0) has100Wpm99AccSession = true;

    if (s.type === 'programmer' || s.mode === 'Programmer') {
      programmerCount += 1;
      programmerBestWpm = Math.max(programmerBestWpm, wpm);
      programmerBestAcc = Math.max(programmerBestAcc, acc);
    }

    if (s.timestamp) {
      const d = new Date(s.timestamp);
      if (!Number.isNaN(d.getTime())) {
        const dayKey = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
        const monthKey = `${d.getFullYear()}-${d.getMonth() + 1}`;
        dailyKeystrokes[dayKey] = (dailyKeystrokes[dayKey] || 0) + keys;
        distinctMonths.add(monthKey);
      }
    }
  }

  const maxDailyKeystrokes = Object.values(dailyKeystrokes).reduce(
    (m, v) => Math.max(m, v),
    0
  );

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

  const hasFlawlessSession = flawlessCount > 0;

  const adaptiveDrillsCount = Object.entries(adaptiveProgress || {}).reduce(
    (sum, [key, item]) =>
      key === '_history' ? sum : sum + (Number(item?.drillsCompleted) || (item ? 1 : 0)),
    0
  );

  const recoveredWeakKeysCount = Object.entries(adaptiveProgress || {}).filter(
    ([key, item]) => key !== '_history' && (item?.bestAccuracy || 0) >= 90 && (item?.drillsCompleted || 0) >= 1
  ).length;

  const revisionsCompleted = Number(revisionSchedule?.completedRevisionsCount) || 0;

  const liveAnimal = getCurrentAnimalRank(sessions);
  const storedRank = getAnimalRankById(animalRankState?.highestRankId);
  const animalRankTier = Math.max(liveAnimal.rank?.tier || 0, storedRank?.tier || 0);

  const monthlyBadgesTotal = Object.values(monthlyBadgesState?.earnedByMonth || {}).reduce(
    (sum, monthMap) => sum + (monthMap && typeof monthMap === 'object' ? Object.keys(monthMap).length : 0),
    0
  );

  const safeGames = Array.isArray(gameHistory) ? gameHistory : [];
  const bestGameScore = safeGames.reduce((m, g) => Math.max(m, Number(g?.score) || 0), 0);
  const distinctGamesPlayed = new Set(safeGames.map((g) => g?.gameId).filter(Boolean)).size;
  const gameWinsCount = safeGames.filter((g) => g?.passed !== false && !g?.failedSurvival).length;
  const bossDefeats = safeGames.filter(
    (g) => g?.gameId === 'typing-boss-battle' && g?.passed !== false && !g?.failedSurvival
  ).length;
  const dungeonClears = safeGames.filter(
    (g) => g?.gameId === 'keyboard-dungeon' && g?.passed !== false && !g?.failedSurvival
  ).length;
  const defenseBestWave = safeGames
    .filter((g) => g?.gameId === 'falling-word-defense')
    .reduce((m, g) => Math.max(m, Number(g?.waveReached) || (g?.passed ? 3 : 0)), 0);
  const raceFirstPlaceWins = safeGames.filter(
    (g) => g?.gameId === 'space-typing-race' && g?.placement === 1
  ).length;

  return {
    totalSessions: sessions.length,
    quickTestCount,
    completedLessons,
    cleanLessonsCount,
    completedStages,
    totalStars,
    bestWpm,
    bestAccuracy,
    totalPracticeMinutes: Math.round(totalSeconds / 60),
    sessions80Plus,
    sessions100Plus,
    sessions97Plus,
    sessions98Plus,
    sessions99Plus,
    flawlessCount,
    has100Wpm99AccSession,
    programmerCount,
    programmerBestWpm,
    programmerBestAcc,
    maxDailyKeystrokes,
    distinctMonthsCount: distinctMonths.size,
    longestStreak,
    masteredKeysCount,
    practicedRows,
    recoveredStageCount,
    maxFailuresBeforePass,
    hasNightOwlSession,
    hasFlawlessSession,
    adaptiveDrillsCount,
    recoveredWeakKeysCount,
    revisionsCompleted,
    animalRankTier,
    bestConsistencyPct,
    monthlyBadgesTotal,
    gameRunsCount: safeGames.length,
    bestGameScore,
    distinctGamesPlayed,
    gameWinsCount,
    bossDefeats,
    dungeonClears,
    defenseBestWave,
    raceFirstPlaceWins,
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
