export const MIN_QUALIFYING_SESSIONS = 3;
export const MIN_QUALIFYING_ACCURACY = 90;

export const ANIMAL_RANKS = [
  {
    id: 'turtle',
    tier: 1,
    name: 'Turtle',
    title: 'Beginner',
    minWpm: 0,
    maxWpm: 19,
    tagline: 'Calm, steady, and building strong finger habits.',
    accentVar: 'var(--kp-success)',
  },
  {
    id: 'rabbit',
    tier: 2,
    name: 'Rabbit',
    title: 'Developing',
    minWpm: 20,
    maxWpm: 39,
    tagline: 'Energetic, quickening rhythm across every row.',
    accentVar: 'var(--kp-accent-blue)',
  },
  {
    id: 'deer',
    tier: 3,
    name: 'Deer',
    title: 'Intermediate',
    minWpm: 40,
    maxWpm: 59,
    tagline: 'Graceful, confident, and smooth keystroke flow.',
    accentVar: 'var(--kp-accent)',
  },
  {
    id: 'cheetah',
    tier: 4,
    name: 'Cheetah',
    title: 'Advanced',
    minWpm: 60,
    maxWpm: 89,
    tagline: 'Fast, agile bursts with sharp precision.',
    accentVar: 'var(--kp-accent-pink)',
  },
  {
    id: 'falcon',
    tier: 5,
    name: 'Falcon',
    title: 'Expert',
    minWpm: 90,
    maxWpm: 119,
    tagline: 'Laser-focused velocity across complex text.',
    accentVar: 'var(--kp-warn)',
  },
  {
    id: 'dragon',
    tier: 6,
    name: 'Dragon',
    title: 'Master',
    minWpm: 120,
    maxWpm: Infinity,
    tagline: 'Legendary typing speed and effortless command.',
    accentVar: 'var(--kp-accent)',
  },
];

export function getAnimalRankById(id) {
  return ANIMAL_RANKS.find((r) => r.id === id) || null;
}

export function getAnimalRank(wpm) {
  const safeWpm = Math.max(0, Math.round(Number(wpm) || 0));
  for (let i = ANIMAL_RANKS.length - 1; i >= 0; i -= 1) {
    if (safeWpm >= ANIMAL_RANKS[i].minWpm) {
      return ANIMAL_RANKS[i];
    }
  }
  return ANIMAL_RANKS[0];
}

export function getNextAnimalRank(rank) {
  if (!rank) return ANIMAL_RANKS[0];
  const idx = ANIMAL_RANKS.findIndex((r) => r.id === rank.id);
  if (idx === -1 || idx >= ANIMAL_RANKS.length - 1) return null;
  return ANIMAL_RANKS[idx + 1];
}

export function isQualifyingSession(session) {
  if (!session || typeof session !== 'object') return false;
  const wpm = Number(session.wpm);
  const accuracy = Number(session.accuracy);
  const duration = Number(session.durationSeconds);
  if (!Number.isFinite(wpm) || wpm < 0) return false;
  if (!Number.isFinite(accuracy) || accuracy < MIN_QUALIFYING_ACCURACY) return false;
  if (!Number.isFinite(duration) || duration <= 0) return false;
  return true;
}

export function getQualifiedTypingSessions(sessions = []) {
  if (!Array.isArray(sessions)) return [];
  return sessions.filter(isQualifyingSession);
}

export function getAnimalRankProgress(wpm, nextRank) {
  const currentWpm = Math.max(0, Math.round(Number(wpm) || 0));
  if (!nextRank) {
    return {
      currentWpm,
      targetWpm: currentWpm,
      remainingWpm: 0,
      progressPct: 100,
      isMaxRank: true,
    };
  }
  const currentTier = getAnimalRank(currentWpm);
  const span = Math.max(1, nextRank.minWpm - currentTier.minWpm);
  const progressInTier = Math.max(0, currentWpm - currentTier.minWpm);
  const progressPct = Math.max(0, Math.min(100, Math.round((progressInTier / span) * 100)));
  return {
    currentWpm,
    targetWpm: nextRank.minWpm,
    remainingWpm: Math.max(0, nextRank.minWpm - currentWpm),
    progressPct,
    isMaxRank: false,
  };
}

export function getCurrentAnimalRank(sessions = []) {
  const qualifiedSessions = getQualifiedTypingSessions(sessions);
  const qualifiedCount = qualifiedSessions.length;

  if (qualifiedCount < MIN_QUALIFYING_SESSIONS) {
    return {
      qualified: false,
      qualifiedCount,
      neededCount: MIN_QUALIFYING_SESSIONS - qualifiedCount,
      qualifyingWpm: 0,
      rank: null,
      nextRank: ANIMAL_RANKS[0],
      progress: null,
      message: 'Complete 3 valid typing sessions to discover your animal rank.',
    };
  }

  const qualifyingWpm = Math.max(...qualifiedSessions.map((s) => Math.round(Number(s.wpm) || 0)));
  const rank = getAnimalRank(qualifyingWpm);
  const nextRank = getNextAnimalRank(rank);
  const progress = getAnimalRankProgress(qualifyingWpm, nextRank);

  return {
    qualified: true,
    qualifiedCount,
    neededCount: 0,
    qualifyingWpm,
    rank,
    nextRank,
    progress,
    message: nextRank
      ? `${progress.remainingWpm} WPM needed to reach ${nextRank.name}.`
      : 'Maximum animal speed rank achieved!',
  };
}

export const DEFAULT_ANIMAL_RANK_STATE = {
  schemaVersion: 1,
  highestRankId: null,
  highestWpm: 0,
  highestAchievedAt: null,
  lastNotifiedRankId: null,
  history: [],
};

/**
 * Reconciles current qualifying sessions against stored historical highest rank
 * without ever downgrading the highest rank or duplicating notifications.
 */
export function reconcileAnimalRankState(sessions = [], prevState = DEFAULT_ANIMAL_RANK_STATE, nowIso = new Date().toISOString()) {
  const safePrev = {
    ...DEFAULT_ANIMAL_RANK_STATE,
    ...(prevState && typeof prevState === 'object' && !Array.isArray(prevState) ? prevState : {}),
    history: Array.isArray(prevState?.history) ? prevState.history : [],
  };

  const current = getCurrentAnimalRank(sessions);
  if (!current.qualified || !current.rank) {
    return {
      current,
      state: safePrev,
      upgraded: false,
      previousRank: getAnimalRankById(safePrev.highestRankId),
    };
  }

  const prevHighest = getAnimalRankById(safePrev.highestRankId);
  const prevNotified = getAnimalRankById(safePrev.lastNotifiedRankId);
  const curTier = current.rank.tier;
  const prevHighestTier = prevHighest?.tier || 0;
  const prevNotifiedTier = prevNotified?.tier || 0;

  let nextHighestId = safePrev.highestRankId;
  let nextHighestWpm = Math.max(Number(safePrev.highestWpm) || 0, current.qualifyingWpm);
  let nextHighestAt = safePrev.highestAchievedAt;
  let nextHistory = safePrev.history;

  if (curTier > prevHighestTier) {
    nextHighestId = current.rank.id;
    nextHighestAt = nowIso;
    nextHistory = [
      ...safePrev.history.filter((h) => h?.rankId !== current.rank.id),
      { rankId: current.rank.id, wpm: current.qualifyingWpm, achievedAt: nowIso },
    ];
  }

  const upgraded = curTier > prevNotifiedTier;
  const nextState = {
    schemaVersion: 1,
    highestRankId: nextHighestId,
    highestWpm: nextHighestWpm,
    highestAchievedAt: nextHighestAt,
    lastNotifiedRankId: safePrev.lastNotifiedRankId,
    history: nextHistory,
  };

  return {
    current,
    state: nextState,
    upgraded,
    previousRank: prevNotified || prevHighest || null,
  };
}
