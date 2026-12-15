export const MONTHLY_CATEGORIES = [
  'All',
  'Speed',
  'Accuracy',
  'Consistency',
  'Practice Hours',
  'Academy',
  'Games',
  'Special Challenges',
];

export const MONTHLY_THEMES = [
  { month: 1, name: 'January', themeTitle: 'Frost Crest', shape: 'hexagon', accentVar: 'var(--kp-accent-blue)' },
  { month: 2, name: 'February', themeTitle: 'Lantern Bloom', shape: 'diamond', accentVar: 'var(--kp-accent-pink)' },
  { month: 3, name: 'March', themeTitle: 'Sakura Gale', shape: 'crest', accentVar: 'var(--kp-accent-pink)' },
  { month: 4, name: 'April', themeTitle: 'Meadow Crown', shape: 'shield', accentVar: 'var(--kp-success)' },
  { month: 5, name: 'May', themeTitle: 'Solar Forge', shape: 'octagon', accentVar: 'var(--kp-warn)' },
  { month: 6, name: 'June', themeTitle: 'Starlight Zenith', shape: 'starburst', accentVar: 'var(--kp-accent)' },
  { month: 7, name: 'July', themeTitle: 'Azure Tide', shape: 'hexagon', accentVar: 'var(--kp-accent-blue)' },
  { month: 8, name: 'August', themeTitle: 'Ember Rush', shape: 'shield', accentVar: 'var(--kp-warn)' },
  { month: 9, name: 'September', themeTitle: 'Moonlit Shrine', shape: 'diamond', accentVar: 'var(--kp-accent)' },
  { month: 10, name: 'October', themeTitle: 'Twilight Rune', shape: 'octagon', accentVar: 'var(--kp-accent-pink)' },
  { month: 11, name: 'November', themeTitle: 'Amber Horizon', shape: 'crest', accentVar: 'var(--kp-warn)' },
  { month: 12, name: 'December', themeTitle: 'Winter Nova', shape: 'starburst', accentVar: 'var(--kp-accent-blue)' },
];

const MONTHLY_TEMPLATES = [
  {
    slug: 'active-5-days',
    titleSuffix: 'Warm-Up Cadence',
    description: 'Practice on 5 different days this month.',
    category: 'Consistency',
    rarity: 'Common',
    xp: 35,
    hidden: false,
    target: 5,
    metric: 'activeDays',
  },
  {
    slug: 'active-15-days',
    titleSuffix: 'Half-Month Horizon',
    description: 'Practice on 15 different days this month.',
    category: 'Consistency',
    rarity: 'Epic',
    xp: 90,
    hidden: false,
    target: 15,
    metric: 'activeDays',
  },
  {
    slug: 'active-20-days',
    titleSuffix: 'Iron Calendar',
    description: 'Practice on 20 different days this month.',
    category: 'Consistency',
    rarity: 'Legendary',
    xp: 140,
    hidden: false,
    target: 20,
    metric: 'activeDays',
  },
  {
    slug: 'sessions-15',
    titleSuffix: 'Monthly Squadron',
    description: 'Complete 15 typing sessions this month.',
    category: 'Academy',
    rarity: 'Common',
    xp: 40,
    hidden: false,
    target: 15,
    metric: 'sessionsCount',
  },
  {
    slug: 'sessions-50',
    titleSuffix: 'Fifty-Flight Surge',
    description: 'Complete 50 lessons, stages, or practice sessions this month.',
    category: 'Academy',
    rarity: 'Epic',
    xp: 110,
    hidden: false,
    target: 50,
    metric: 'sessionsCount',
  },
  {
    slug: 'hours-1',
    titleSuffix: 'Hourglass Pilot',
    description: 'Log 60 minutes of typing practice this month.',
    category: 'Practice Hours',
    rarity: 'Rare',
    xp: 60,
    hidden: false,
    target: 60,
    metric: 'minutesPracticed',
  },
  {
    slug: 'speed-60',
    titleSuffix: 'Velocity Crest',
    description: 'Reach 60+ WPM in a valid session this month.',
    category: 'Speed',
    rarity: 'Rare',
    xp: 65,
    hidden: false,
    target: 60,
    metric: 'bestWpm',
  },
  {
    slug: 'acc-96',
    titleSuffix: 'Clean Precision',
    description: 'Complete 5 sessions with 96%+ accuracy this month.',
    category: 'Accuracy',
    rarity: 'Rare',
    xp: 70,
    hidden: false,
    target: 5,
    metric: 'sessions96Plus',
  },
  {
    slug: 'games-5',
    titleSuffix: 'Arcade Spark',
    description: 'Complete 5 typing game runs this month.',
    category: 'Games',
    rarity: 'Rare',
    xp: 65,
    hidden: false,
    target: 5,
    metric: 'gameRuns',
  },
  {
    slug: 'special-flawless-2',
    titleSuffix: 'Mystery Zenith',
    description: 'Complete 2 flawless zero-error sessions this month.',
    clue: 'Two flights without a single scratch this month.',
    category: 'Special Challenges',
    rarity: 'Mythic',
    xp: 160,
    hidden: true,
    target: 2,
    metric: 'flawlessCount',
  },
];

// Full 120-badge annual catalogue (12 months × 10 badges per month)
export const MONTHLY_CATALOGUE = MONTHLY_THEMES.flatMap((theme) =>
  MONTHLY_TEMPLATES.map((tpl) => ({
    id: `m${String(theme.month).padStart(2, '0')}_${tpl.slug}`,
    month: theme.month,
    monthName: theme.name,
    themeTitle: theme.themeTitle,
    shape: theme.shape,
    accentVar: theme.accentVar,
    name: `${theme.themeTitle}: ${tpl.titleSuffix}`,
    description: tpl.description,
    clue: tpl.clue || null,
    category: tpl.category,
    rarity: tpl.rarity,
    xp: tpl.xp,
    hidden: tpl.hidden,
    target: tpl.target,
    metric: tpl.metric,
  }))
);

export function getMonthTheme(monthNumber) {
  return MONTHLY_THEMES.find((m) => m.month === Number(monthNumber)) || MONTHLY_THEMES[0];
}

export function getBadgesForMonth(monthNumber) {
  const m = Number(monthNumber);
  return MONTHLY_CATALOGUE.filter((b) => b.month === m);
}
