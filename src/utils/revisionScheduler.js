export const REVISION_INTERVAL_HOURS = [4, 12, 24, 72, 168, 336];
const MS_PER_HOUR = 60 * 60 * 1000;

export const DEFAULT_REVISION_SCHEDULE = {
  schemaVersion: 1,
  items: {},
  completedRevisionsCount: 0,
  updatedAt: null,
};

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function normalizeRevisionSchedule(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_REVISION_SCHEDULE, items: {} };
  }
  const safeItems = {};
  if (raw.items && typeof raw.items === 'object' && !Array.isArray(raw.items)) {
    for (const [id, item] of Object.entries(raw.items)) {
      if (UNSAFE_KEYS.has(id) || !item || typeof item !== 'object') continue;
      const step = Math.max(0, Math.min(REVISION_INTERVAL_HOURS.length - 1, Number(item.intervalStep) || 0));
      safeItems[id] = {
        id,
        kind: item.kind === 'bigram' || item.kind === 'trigram' ? item.kind : 'key',
        target: String(item.target || id.split(':').slice(1).join(':')),
        intervalStep: step,
        intervalHours: Number(item.intervalHours) || REVISION_INTERVAL_HOURS[step],
        dueAt: typeof item.dueAt === 'string' ? item.dueAt : new Date(0).toISOString(),
        lastReviewedAt: typeof item.lastReviewedAt === 'string' ? item.lastReviewedAt : null,
        lastAccuracy: typeof item.lastAccuracy === 'number' ? item.lastAccuracy : null,
        errorCount: Math.max(0, Number(item.errorCount) || 0),
        successStreak: Math.max(0, Number(item.successStreak) || 0),
        mastered: Boolean(item.mastered),
      };
    }
  }
  return {
    schemaVersion: 1,
    items: safeItems,
    completedRevisionsCount: Math.max(0, Number(raw.completedRevisionsCount) || 0),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
  };
}

/**
 * Synchronizes detected weak keys, slow bigrams, and difficult trigrams
 * into the deterministic spaced-repetition queue without clobbering existing intervals.
 */
export function syncRevisionQueueFromAnalysis(
  rawSchedule,
  analysis,
  nowMs = Date.now()
) {
  const schedule = normalizeRevisionSchedule(rawSchedule);
  const nextItems = { ...schedule.items };
  let changed = false;
  const nowIso = new Date(nowMs).toISOString();

  // Reconcile existing items against latest mastery stats
  const entryByKey = new Map((analysis?.entries || []).map((e) => [e.key, e]));
  for (const [id, item] of Object.entries(nextItems)) {
    if (item.kind === 'key') {
      const stat = entryByKey.get(item.target);
      if (stat && stat.isMastered && !item.mastered) {
        nextItems[id] = {
          ...item,
          mastered: true,
          lastAccuracy: stat.accuracy,
        };
        changed = true;
      } else if (stat && stat.accuracy < 85 && item.mastered) {
        nextItems[id] = {
          ...item,
          mastered: false,
          intervalStep: 0,
          intervalHours: REVISION_INTERVAL_HOURS[0],
          dueAt: nowIso,
          lastAccuracy: stat.accuracy,
          errorCount: stat.incorrect,
        };
        changed = true;
      }
    }
  }

  const upsertCandidate = (id, kind, target, errorCount, lastAccuracy) => {
    if (!target || UNSAFE_KEYS.has(id)) return;
    const existing = nextItems[id];
    if (!existing) {
      nextItems[id] = {
        id,
        kind,
        target,
        intervalStep: 0,
        intervalHours: REVISION_INTERVAL_HOURS[0],
        dueAt: nowIso,
        lastReviewedAt: null,
        lastAccuracy: lastAccuracy ?? null,
        errorCount: Math.max(0, Number(errorCount) || 0),
        successStreak: 0,
        mastered: false,
      };
      changed = true;
    } else if (
      errorCount > existing.errorCount + 2 &&
      lastAccuracy !== null &&
      lastAccuracy < 82 &&
      existing.intervalStep > 0
    ) {
      // Recently relapsed: pull back into early review
      nextItems[id] = {
        ...existing,
        mastered: false,
        intervalStep: Math.max(0, existing.intervalStep - 1),
        intervalHours: REVISION_INTERVAL_HOURS[Math.max(0, existing.intervalStep - 1)],
        dueAt: nowIso,
        errorCount,
        lastAccuracy,
      };
      changed = true;
    }
  };

  for (const wk of (analysis?.weakKeys || []).slice(0, 12)) {
    upsertCandidate(`key:${wk.key}`, 'key', wk.key, wk.incorrect, wk.accuracy);
  }
  for (const bg of (analysis?.slowBigrams || []).slice(0, 8)) {
    upsertCandidate(`bigram:${bg.bigram}`, 'bigram', bg.bigram, bg.errors || 0, null);
  }
  for (const tg of (analysis?.difficultTrigrams || []).slice(0, 6)) {
    upsertCandidate(
      `trigram:${tg.trigram}`,
      'trigram',
      tg.trigram,
      tg.errors || 0,
      Math.max(0, Math.round(100 - (tg.errorRate || 0)))
    );
  }

  if (!changed) return rawSchedule;
  return {
    ...schedule,
    items: nextItems,
    updatedAt: nowIso,
  };
}

/**
 * Updates spaced-repetition intervals after a completed drill or targeted review.
 */
export function recordRevisionOutcome(
  rawSchedule,
  { targets = [], accuracy = 90, passed = true, nowMs = Date.now() } = {}
) {
  const schedule = normalizeRevisionSchedule(rawSchedule);
  const nextItems = { ...schedule.items };
  const nowIso = new Date(nowMs).toISOString();
  const safeTargets = Array.isArray(targets) ? targets.filter(Boolean) : [];
  let reviewedAny = false;

  for (const rawTarget of safeTargets) {
    const tStr = String(rawTarget);
    const id = tStr.includes(':')
      ? tStr
      : tStr.length === 3
        ? `trigram:${tStr}`
        : tStr.length === 2
          ? `bigram:${tStr}`
          : `key:${tStr}`;
    if (UNSAFE_KEYS.has(id)) continue;
    const prev = nextItems[id] || {
      id,
      kind: id.startsWith('trigram:') ? 'trigram' : id.startsWith('bigram:') ? 'bigram' : 'key',
      target: id.split(':').slice(1).join(':'),
      intervalStep: 0,
      intervalHours: REVISION_INTERVAL_HOURS[0],
      dueAt: nowIso,
      lastReviewedAt: null,
      lastAccuracy: null,
      errorCount: 0,
      successStreak: 0,
      mastered: false,
    };

    const strongSuccess = passed && Number(accuracy) >= 92;
    const failed = !passed || Number(accuracy) < 85;
    const nextStep = failed
      ? 0
      : strongSuccess
        ? Math.min(REVISION_INTERVAL_HOURS.length - 1, prev.intervalStep + 1)
        : prev.intervalStep;
    const nextHours = REVISION_INTERVAL_HOURS[nextStep];
    const nextStreak = failed ? 0 : strongSuccess ? prev.successStreak + 1 : prev.successStreak;
    const mastered = nextStep >= 4 && nextStreak >= 4 && Number(accuracy) >= 95;

    nextItems[id] = {
      ...prev,
      intervalStep: nextStep,
      intervalHours: nextHours,
      dueAt: new Date(nowMs + nextHours * MS_PER_HOUR).toISOString(),
      lastReviewedAt: nowIso,
      lastAccuracy: Math.round(Number(accuracy) * 10) / 10,
      successStreak: nextStreak,
      mastered,
    };
    reviewedAny = true;
  }

  return {
    schemaVersion: 1,
    items: nextItems,
    completedRevisionsCount: schedule.completedRevisionsCount + (reviewedAny ? 1 : 0),
    updatedAt: nowIso,
  };
}

/**
 * Computes deterministically ordered revision items due now (avoiding excessive repetition).
 */
export function getDueRevisionItems(rawSchedule, nowMs = Date.now(), limit = 6) {
  const schedule = normalizeRevisionSchedule(rawSchedule);
  const due = [];
  const upcoming = [];
  let masteredCount = 0;

  for (const item of Object.values(schedule.items)) {
    if (item.mastered) {
      masteredCount += 1;
      continue;
    }
    const dueMs = new Date(item.dueAt || 0).getTime();
    // Cooldown guard: avoid surfacing an item reviewed under 30 minutes ago unless accuracy < 75%
    const lastMs = item.lastReviewedAt ? new Date(item.lastReviewedAt).getTime() : 0;
    const recentlyReviewed = lastMs > 0 && nowMs - lastMs < 30 * 60 * 1000 && (item.lastAccuracy ?? 90) >= 75;
    if (dueMs <= nowMs && !recentlyReviewed) {
      const overdueHours = Math.max(0, (nowMs - dueMs) / MS_PER_HOUR);
      const priority =
        Math.round((overdueHours * 1.5 + item.errorCount * 4 + (95 - (item.lastAccuracy ?? 80))) * 10) /
        10;
      due.push({ ...item, priority });
    } else {
      upcoming.push({ ...item, dueMs });
    }
  }

  due.sort((a, b) => b.priority - a.priority || a.target.localeCompare(b.target));
  upcoming.sort((a, b) => a.dueMs - b.dueMs);

  return {
    dueItems: due.slice(0, limit),
    totalDueCount: due.length,
    upcomingItems: upcoming.slice(0, limit),
    masteredRevisionCount: masteredCount,
    completedRevisionsCount: schedule.completedRevisionsCount,
  };
}

export function mergeRevisionScheduleObjects(rawA, rawB) {
  const a = normalizeRevisionSchedule(rawA);
  const b = normalizeRevisionSchedule(rawB);
  const merged = {};
  const allIds = new Set([...Object.keys(a.items), ...Object.keys(b.items)]);

  for (const id of allIds) {
    if (UNSAFE_KEYS.has(id)) continue;
    const ia = a.items[id];
    const ib = b.items[id];
    if (ia && !ib) merged[id] = { ...ia };
    else if (!ia && ib) merged[id] = { ...ib };
    else if (ia && ib) {
      const useB = new Date(ib.lastReviewedAt || 0) > new Date(ia.lastReviewedAt || 0);
      const base = useB ? ib : ia;
      merged[id] = {
        ...base,
        errorCount: Math.max(ia.errorCount, ib.errorCount),
        successStreak: Math.max(ia.successStreak, ib.successStreak),
        mastered: Boolean(ia.mastered || ib.mastered),
      };
    }
  }

  return {
    schemaVersion: 1,
    items: merged,
    completedRevisionsCount: Math.max(a.completedRevisionsCount, b.completedRevisionsCount),
    updatedAt:
      new Date(b.updatedAt || 0) > new Date(a.updatedAt || 0) ? b.updatedAt : a.updatedAt,
  };
}
