export const DAILY_MISSION_POOL = [
  {
    id: 'mission-tests-3',
    title: 'Quick Flight Trio',
    description: 'Complete 3 typing sessions today.',
    metric: 'todaySessions',
    target: 3,
    xpReward: 50,
  },
  {
    id: 'mission-minutes-10',
    title: 'Ten-Minute Orbit',
    description: 'Practice typing for at least 10 minutes today.',
    metric: 'todayMinutes',
    target: 10,
    xpReward: 55,
  },
  {
    id: 'mission-stages-2',
    title: 'Academy Climber',
    description: 'Pass 2 Academy stages today.',
    metric: 'todayStagesPassed',
    target: 2,
    xpReward: 60,
  },
  {
    id: 'mission-accuracy-95',
    title: 'Precision Pilot',
    description: 'Reach 95%+ accuracy in any session today.',
    metric: 'todayBestAccuracy',
    target: 95,
    xpReward: 50,
  },
  {
    id: 'mission-weak-keys',
    title: 'Weak-Key Tune-Up',
    description: 'Complete 1 Adaptive Weak-Key drill today.',
    metric: 'todayAdaptiveDrills',
    target: 1,
    xpReward: 50,
  },
  {
    id: 'mission-lessons-2',
    title: 'Classic Scholar',
    description: 'Complete 2 Classic Lessons or Stages today.',
    metric: 'todayLearningRuns',
    target: 2,
    xpReward: 50,
  },
  {
    id: 'mission-sessions-5',
    title: 'Endurance Flyer',
    description: 'Complete 5 typing sessions today.',
    metric: 'todaySessions',
    target: 5,
    xpReward: 75,
  },
];

function hashDateString(dateKey) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Deterministically picks 3 unique daily missions for a given YYYY-MM-DD dateKey.
 */
export function selectMissionsForDate(dateKey) {
  const pool = [...DAILY_MISSION_POOL];
  let seed = hashDateString(dateKey);
  const chosen = [];

  while (chosen.length < 3 && pool.length > 0) {
    const idx = seed % pool.length;
    chosen.push(pool.splice(idx, 1)[0]);
    seed = (seed * 1103515245 + 12345) >>> 0;
  }

  return chosen.map((m) => ({
    ...m,
    claimed: false,
  }));
}
