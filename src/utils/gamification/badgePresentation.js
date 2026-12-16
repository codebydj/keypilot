/**
 * Phase 6 badge presentation, category emblem mapping, live progress calculation,
 * and multi-level series grouping (preserving all existing achievement IDs).
 */

export const BADGE_CATEGORY_TABS = [
  'All',
  'Speed',
  'Accuracy',
  'Streak',
  'Lessons',
  'Time',
  'Games',
  'Code',
  'Special',
  'Secret',
];

export const CATEGORY_TO_FAMILY = {
  Speed: 'speed',
  'Typing Speed': 'speed',
  Accuracy: 'accuracy',
  'Accuracy Mastery': 'accuracy',
  Consistency: 'streak',
  'First Steps': 'lessons',
  Curriculum: 'lessons',
  'Academy Progress': 'lessons',
  Lessons: 'lessons',
  'Keyboard Mastery': 'lessons',
  'Weak-Key Improvement': 'lessons',
  'Adaptive Learning': 'lessons',
  'Practice Time': 'time',
  Persistence: 'time',
  Games: 'games',
  'Programmer Mode': 'code',
  Special: 'special',
  'Animal Ranks': 'special',
  Secret: 'secret',
};

export const FAMILY_TAB_LABEL = {
  speed: 'Speed',
  accuracy: 'Accuracy',
  streak: 'Streak',
  lessons: 'Lessons',
  time: 'Time',
  games: 'Games',
  code: 'Code',
  special: 'Special',
  secret: 'Secret',
};

export const FAMILY_SYMBOL_LABEL = {
  speed: 'Bolt',
  accuracy: 'Target',
  streak: 'Flame',
  lessons: 'Book',
  time: 'Clock',
  games: 'Gamepad',
  code: 'Brackets',
  special: 'Star',
  secret: 'Hidden',
};

export function resolveBadgeFamily(badge) {
  if (!badge) return 'special';
  if (badge.hidden && !badge.unlocked) return 'secret';
  return CATEGORY_TO_FAMILY[badge.category] || 'special';
}

export function resolveBadgeCategoryTab(badge) {
  const family = badge?.hidden ? 'secret' : CATEGORY_TO_FAMILY[badge?.category] || 'special';
  return FAMILY_TAB_LABEL[family] || 'Special';
}

const PROGRESS_EXTRACTORS = {
  'first-test': (ctx) => [ctx.quickTestCount, 1, 'tests'],
  'first-lesson': (ctx) => [ctx.completedLessons, 1, 'lessons'],
  'first-stage': (ctx) => [ctx.completedStages, 1, 'stages'],
  'speed-20': (ctx) => [ctx.bestWpm, 20, 'WPM'],
  'speed-40': (ctx) => [ctx.bestWpm, 40, 'WPM'],
  'adv-speed-50': (ctx) => [ctx.bestWpm, 50, 'WPM'],
  'speed-60': (ctx) => [ctx.bestWpm, 60, 'WPM'],
  'adv-speed-75': (ctx) => [ctx.bestWpm, 75, 'WPM'],
  'speed-80': (ctx) => [ctx.bestWpm, 80, 'WPM'],
  'speed-100': (ctx) => [ctx.bestWpm, 100, 'WPM'],
  'adv-speed-100': (ctx) => [ctx.bestWpm, 100, 'WPM'],
  'adv-speed-120': (ctx) => [ctx.bestWpm, 120, 'WPM'],
  'adv-speed-150': (ctx) => [ctx.bestWpm, 150, 'WPM'],
  'adv-speed-consistent-80': (ctx) => [ctx.sessions80Plus, 5, 'runs'],
  'adv-speed-consistent-100': (ctx) => [ctx.sessions100Plus, 5, 'runs'],
  'acc-90': (ctx) => [ctx.bestAccuracy, 90, '%'],
  'acc-95': (ctx) => [ctx.bestAccuracy, 95, '%'],
  'acc-98': (ctx) => [ctx.bestAccuracy, 98, '%'],
  'acc-100': (ctx) => [ctx.bestAccuracy, 100, '%'],
  'adv-acc-98-5': (ctx) => [ctx.sessions98Plus, 5, 'runs'],
  'adv-acc-98-10': (ctx) => [ctx.sessions98Plus, 10, 'runs'],
  'adv-acc-99-10': (ctx) => [ctx.sessions99Plus, 10, 'runs'],
  'adv-acc-97-25': (ctx) => [ctx.sessions97Plus, 25, 'runs'],
  'adv-acc-flawless-5': (ctx) => [ctx.flawlessCount, 5, 'runs'],
  'adv-acc-flawless-15': (ctx) => [ctx.flawlessCount, 15, 'runs'],
  'streak-3': (ctx) => [ctx.longestStreak, 3, 'd'],
  'adv-streak-5': (ctx) => [ctx.longestStreak, 5, 'd'],
  'streak-7': (ctx) => [ctx.longestStreak, 7, 'd'],
  'adv-streak-10': (ctx) => [ctx.longestStreak, 10, 'd'],
  'streak-14': (ctx) => [ctx.longestStreak, 14, 'd'],
  'adv-streak-21': (ctx) => [ctx.longestStreak, 21, 'd'],
  'streak-30': (ctx) => [ctx.longestStreak, 30, 'd'],
  'adv-streak-45': (ctx) => [ctx.longestStreak, 45, 'd'],
  'special-10-sessions': (ctx) => [ctx.totalSessions, 10, 'runs'],
  'adv-sessions-50': (ctx) => [ctx.totalSessions, 50, 'runs'],
  'adv-sessions-100': (ctx) => [ctx.totalSessions, 100, 'runs'],
  'adv-special-sessions-250': (ctx) => [ctx.totalSessions, 250, 'runs'],
  'adv-time-30m': (ctx) => [ctx.totalPracticeMinutes, 30, 'min'],
  'adv-time-1h': (ctx) => [ctx.totalPracticeMinutes, 60, 'min'],
  'adv-time-3h': (ctx) => [ctx.totalPracticeMinutes, 180, 'min'],
  'adv-time-10h': (ctx) => [ctx.totalPracticeMinutes, 600, 'min'],
  'adv-time-20h': (ctx) => [ctx.totalPracticeMinutes, 1200, 'min'],
  'stages-10': (ctx) => [ctx.completedStages, 10, 'stages'],
  'adv-acad-25': (ctx) => [ctx.completedStages, 25, 'stages'],
  'stages-50': (ctx) => [ctx.completedStages, 50, 'stages'],
  'adv-acad-75': (ctx) => [ctx.completedStages, 75, 'stages'],
  'stages-100': (ctx) => [ctx.completedStages, 100, 'stages'],
  'adv-acad-150': (ctx) => [ctx.completedStages, 150, 'stages'],
  'stages-300': (ctx) => [ctx.completedStages, 300, 'stages'],
  'adv-acad-450': (ctx) => [ctx.completedStages, 450, 'stages'],
  'stages-600': (ctx) => [ctx.completedStages, 684, 'stages'],
  'adv-stages-684': (ctx) => [ctx.completedStages, 684, 'stages'],
  'adv-acad-stars-150': (ctx) => [ctx.totalStars, 150, 'stars'],
  'adv-acad-stars-1000': (ctx) => [ctx.totalStars, 1000, 'stars'],
  'adv-lesson-6': (ctx) => [ctx.completedLessons, 6, 'lessons'],
  'adv-lesson-12': (ctx) => [ctx.completedLessons, 12, 'lessons'],
  'adv-lesson-24': (ctx) => [ctx.completedLessons, 24, 'lessons'],
  'adv-lesson-36': (ctx) => [ctx.completedLessons, 36, 'lessons'],
  'adv-lesson-clean-10': (ctx) => [ctx.cleanLessonsCount, 10, 'clean'],
  'adv-weak-1': (ctx) => [ctx.adaptiveDrillsCount, 1, 'drills'],
  'adv-weak-5': (ctx) => [ctx.adaptiveDrillsCount, 5, 'drills'],
  'adv-weak-15': (ctx) => [ctx.adaptiveDrillsCount, 15, 'drills'],
  'adv-keys-15': (ctx) => [ctx.masteredKeysCount, 15, 'keys'],
  'kb-master-20': (ctx) => [ctx.masteredKeysCount, 20, 'keys'],
  'adv-keys-35': (ctx) => [ctx.masteredKeysCount, 35, 'keys'],
  'adv-game-1': (ctx) => [ctx.gameRunsCount, 1, 'games'],
  'adv-game-10': (ctx) => [ctx.gameWinsCount, 10, 'wins'],
  'adv-game-25': (ctx) => [ctx.gameWinsCount, 25, 'wins'],
  'adv-game-score-1500': (ctx) => [ctx.bestGameScore, 1500, 'pts'],
  'adv-game-all-4': (ctx) => [ctx.distinctGamesPlayed, 4, 'modes'],
  'adv-game-all-8': (ctx) => [ctx.distinctGamesPlayed, 8, 'modes'],
  'adv-prog-1': (ctx) => [ctx.programmerCount, 1, 'runs'],
  'adv-prog-5': (ctx) => [ctx.programmerCount, 5, 'runs'],
  'adv-prog-15': (ctx) => [ctx.programmerCount, 15, 'runs'],
  'adv-prog-acc-95': (ctx) => [ctx.programmerBestAcc, 95, '%'],
  'adv-prog-wpm-60': (ctx) => [ctx.programmerBestWpm, 60, 'WPM'],
  'adv-adapt-recovery-3': (ctx) => [ctx.recoveredWeakKeysCount, 3, 'keys'],
  'adv-revision-10': (ctx) => [ctx.revisionsCompleted, 10, 'reviews'],
  'adv-consistency-90': (ctx) => [ctx.bestConsistencyPct, 90, '%'],
  'adv-monthly-5': (ctx) => [ctx.monthlyBadgesTotal, 5, 'badges'],
  'persist-pb': (ctx) => [ctx.beatPersonalBestCount, 1, 'PB'],
  'persist-recover': (ctx) => [ctx.recoveredStageCount, 1, 'stage'],
};

export function computeBadgeProgress(badge, ctx = {}) {
  if (!badge) return { current: 0, target: 1, pct: 0, text: '0/1' };
  if (badge.unlocked) return { current: 1, target: 1, pct: 100, text: 'Complete' };

  const fn = PROGRESS_EXTRACTORS[badge.id];
  if (!fn) {
    return { current: 0, target: 1, pct: 0, text: 'Locked' };
  }
  const [rawCurr, target, unit] = fn(ctx || {});
  const safeTarget = Math.max(1, Number(target) || 1);
  const safeCurr = Math.max(0, Math.min(safeTarget, Math.round(Number(rawCurr) || 0)));
  const pct = Math.min(99, Math.round((safeCurr / safeTarget) * 100));
  return {
    current: safeCurr,
    target: safeTarget,
    pct,
    text: `${safeCurr}/${safeTarget} ${unit}`,
  };
}

export const BADGE_SERIES_DEFINITIONS = [
  {
    seriesId: 'series-speed',
    name: 'Speed Milestones',
    categoryTab: 'Speed',
    family: 'speed',
    ids: ['speed-20', 'speed-40', 'adv-speed-50', 'speed-60', 'adv-speed-75', 'speed-80', 'speed-100', 'adv-speed-120', 'adv-speed-150'],
    shortSteps: ['20', '40', '50', '60', '75', '80', '100', '120', '150'],
  },
  {
    seriesId: 'series-speed-consistency',
    name: 'Sustained High Speed',
    categoryTab: 'Speed',
    family: 'speed',
    ids: ['adv-speed-consistent-80', 'adv-speed-consistent-100'],
    shortSteps: ['80×5', '100×5'],
  },
  {
    seriesId: 'series-accuracy',
    name: 'Accuracy Tiers',
    categoryTab: 'Accuracy',
    family: 'accuracy',
    ids: ['acc-90', 'acc-95', 'acc-98', 'acc-100'],
    shortSteps: ['90%', '95%', '98%', '100%'],
  },
  {
    seriesId: 'series-precision-runs',
    name: 'Precision Run Streaks',
    categoryTab: 'Accuracy',
    family: 'accuracy',
    ids: ['adv-acc-98-5', 'adv-acc-98-10', 'adv-acc-99-10', 'adv-acc-97-25'],
    shortSteps: ['98×5', '98×10', '99×10', '97×25'],
  },
  {
    seriesId: 'series-flawless',
    name: 'Flawless Runs',
    categoryTab: 'Accuracy',
    family: 'accuracy',
    ids: ['adv-acc-flawless-5', 'adv-acc-flawless-15'],
    shortSteps: ['5', '15'],
  },
  {
    seriesId: 'series-streak',
    name: 'Daily Streak',
    categoryTab: 'Streak',
    family: 'streak',
    ids: ['streak-3', 'adv-streak-5', 'streak-7', 'adv-streak-10', 'streak-14', 'adv-streak-21', 'streak-30', 'adv-streak-45'],
    shortSteps: ['3d', '5d', '7d', '10d', '14d', '21d', '30d', '45d'],
  },
  {
    seriesId: 'series-sessions',
    name: 'Total Sessions',
    categoryTab: 'Streak',
    family: 'streak',
    ids: ['special-10-sessions', 'adv-sessions-50', 'adv-sessions-100', 'adv-special-sessions-250'],
    shortSteps: ['10', '50', '100', '250'],
  },
  {
    seriesId: 'series-time',
    name: 'Practice Time',
    categoryTab: 'Time',
    family: 'time',
    ids: ['adv-time-30m', 'adv-time-1h', 'adv-time-3h', 'adv-time-10h', 'adv-time-20h'],
    shortSteps: ['30m', '1h', '3h', '10h', '20h'],
  },
  {
    seriesId: 'series-academy',
    name: 'Academy Stages',
    categoryTab: 'Lessons',
    family: 'lessons',
    ids: ['first-stage', 'stages-10', 'adv-acad-25', 'stages-50', 'adv-acad-75', 'stages-100', 'adv-acad-150', 'stages-300', 'adv-acad-450', 'adv-stages-684'],
    shortSteps: ['1', '10', '25', '50', '75', '100', '150', '300', '450', '684'],
  },
  {
    seriesId: 'series-stars',
    name: 'Academy Stars',
    categoryTab: 'Lessons',
    family: 'lessons',
    ids: ['adv-acad-stars-150', 'adv-acad-stars-1000'],
    shortSteps: ['150★', '1000★'],
  },
  {
    seriesId: 'series-lessons',
    name: 'Classic Lessons',
    categoryTab: 'Lessons',
    family: 'lessons',
    ids: ['first-lesson', 'adv-lesson-6', 'adv-lesson-12', 'adv-lesson-24', 'adv-lesson-36'],
    shortSteps: ['1', '6', '12', '24', '36'],
  },
  {
    seriesId: 'series-weak-keys',
    name: 'Weak-Key Drills',
    categoryTab: 'Lessons',
    family: 'lessons',
    ids: ['adv-weak-1', 'adv-weak-5', 'adv-weak-15'],
    shortSteps: ['1', '5', '15'],
  },
  {
    seriesId: 'series-keys-mastered',
    name: 'Keys Mastered',
    categoryTab: 'Lessons',
    family: 'lessons',
    ids: ['adv-keys-15', 'kb-master-20', 'adv-keys-35'],
    shortSteps: ['15', '20', '35'],
  },
  {
    seriesId: 'series-games',
    name: 'Arcade Wins',
    categoryTab: 'Games',
    family: 'games',
    ids: ['adv-game-1', 'adv-game-10', 'adv-game-25'],
    shortSteps: ['1', '10', '25'],
  },
  {
    seriesId: 'series-programmer',
    name: 'Programmer Runs',
    categoryTab: 'Code',
    family: 'code',
    ids: ['adv-prog-1', 'adv-prog-5', 'adv-prog-15'],
    shortSteps: ['1', '5', '15'],
  },
  {
    seriesId: 'series-animal-ranks',
    name: 'Animal Speed Ranks',
    categoryTab: 'Special',
    family: 'special',
    ids: ['adv-rank-rabbit', 'adv-rank-cheetah', 'adv-rank-dragon'],
    shortSteps: ['Rabbit', 'Cheetah', 'Dragon'],
  },
];

/**
 * Groups multi-level badge series into a single card with levels while keeping
 * every standalone badge and all existing achievement IDs intact.
 */
export function buildBadgeCatalogEntries(items = [], ctx = {}) {
  const byId = new Map(items.map((b) => [b.id, b]));
  const consumedIds = new Set();
  const entries = [];

  for (const def of BADGE_SERIES_DEFINITIONS) {
    const levels = def.ids
      .map((id, idx) => {
        const b = byId.get(id);
        if (!b) return null;
        consumedIds.add(id);
        return {
          ...b,
          levelNumber: idx + 1,
          stepLabel: def.shortSteps?.[idx] || `Lv ${idx + 1}`,
          progress: computeBadgeProgress(b, ctx),
        };
      })
      .filter(Boolean);

    if (levels.length === 0) continue;

    const unlockedLevels = levels.filter((l) => l.unlocked).length;
    const nextLocked = levels.find((l) => !l.unlocked) || null;
    const activeBadge = nextLocked || levels[levels.length - 1];
    const allUnlocked = unlockedLevels >= levels.length;

    entries.push({
      id: def.seriesId,
      isSeries: true,
      name: def.name,
      categoryTab: def.categoryTab,
      family: def.family,
      levels,
      unlockedLevels,
      totalLevels: levels.length,
      allUnlocked,
      unlocked: allUnlocked || unlockedLevels > 0,
      activeBadge,
      rarity: activeBadge.rarity,
      hidden: false,
      xp: activeBadge.xp,
      description: activeBadge.description,
      progress: computeBadgeProgress(activeBadge, ctx),
    });
  }

  for (const badge of items) {
    if (consumedIds.has(badge.id)) continue;
    entries.push({
      ...badge,
      isSeries: false,
      categoryTab: resolveBadgeCategoryTab(badge),
      family: resolveBadgeFamily(badge),
      progress: computeBadgeProgress(badge, ctx),
    });
  }

  return entries;
}

export function getAlmostThereBadges(entries = [], limit = 3) {
  const candidates = [];
  for (const entry of entries) {
    if (entry.hidden) continue;
    const targetBadge = entry.isSeries ? entry.levels.find((l) => !l.unlocked) : !entry.unlocked ? entry : null;
    if (!targetBadge) continue;
    const prog = targetBadge.progress || { pct: 0, current: 0, target: 1 };
    candidates.push({
      entry,
      targetBadge,
      pct: prog.pct,
      hasProgress: prog.pct > 0,
    });
  }

  return candidates
    .sort((a, b) => {
      if (a.hasProgress !== b.hasProgress) return a.hasProgress ? -1 : 1;
      return b.pct - a.pct;
    })
    .slice(0, limit)
    .map((c) => ({
      ...c.entry,
      focusBadge: c.targetBadge,
      progress: c.targetBadge.progress,
    }));
}

export const EIGHT_SAMPLE_BADGES = [
  { id: 'sample-speed', name: 'Speed Bolt', category: 'Speed', rarity: 'Common', unlocked: true, description: 'Speed category: Shield + Bolt' },
  { id: 'sample-accuracy', name: 'Precision Target', category: 'Accuracy', rarity: 'Rare', unlocked: true, description: 'Accuracy category: Octagon + Target' },
  { id: 'sample-streak', name: 'Streak Flame', category: 'Consistency', rarity: 'Epic', unlocked: true, description: 'Streak category: Crest + Flame' },
  { id: 'sample-lessons', name: 'Scholar Book', category: 'Lessons', rarity: 'Legendary', unlocked: true, description: 'Lessons category: Medallion + Book' },
  { id: 'sample-time', name: 'Flight Clock', category: 'Practice Time', rarity: 'Mythic', unlocked: true, description: 'Time category: Hex Seal + Clock' },
  { id: 'sample-games', name: 'Arcade Gamepad', category: 'Games', rarity: 'Rare', unlocked: true, description: 'Games category: Emblem + Gamepad' },
  { id: 'sample-code', name: 'Code Brackets', category: 'Programmer Mode', rarity: 'Epic', unlocked: false, progress: { current: 3, target: 5, pct: 60, text: '3/5 runs' }, description: 'Code category (Locked): Grey Brackets + Progress' },
  { id: 'sample-secret', name: 'Secret Challenge', category: 'Secret', rarity: 'Legendary', unlocked: false, hidden: true, description: 'Secret (Locked): Hidden Question Emblem' },
];
