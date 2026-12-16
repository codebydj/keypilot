export const CURRICULUM_VERSION = 3;

export const DEFAULT_CURRICULUM_META = {
  schemaVersion: 1,
  curriculumVersion: CURRICULUM_VERSION,
  migratedAt: null,
  legacyCompletedCount: 0,
  legacyStagesPreserved: [],
};

export function normalizeCurriculumMeta(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_CURRICULUM_META, legacyStagesPreserved: [] };
  }
  return {
    schemaVersion: 1,
    curriculumVersion: Number(raw.curriculumVersion) || 1,
    migratedAt: raw.migratedAt || null,
    legacyCompletedCount: Math.max(0, Number(raw.legacyCompletedCount) || 0),
    legacyStagesPreserved: Array.isArray(raw.legacyStagesPreserved) ? raw.legacyStagesPreserved : [],
  };
}

/**
 * Safely migrates legacy Phase 1-8 stage progress to the Phase 9 cumulative curriculum (v2)
 * WITHOUT deleting completed stages, stars, unlocks, XP, or attempt records.
 */
export function migrateLegacyCurriculumState({
  stageProgress = {},
  stageUnlocks = {},
  curriculumMeta = null,
} = {}) {
  const safeProgress = stageProgress && typeof stageProgress === 'object' && !Array.isArray(stageProgress)
    ? { ...stageProgress }
    : {};
  const safeUnlocks = stageUnlocks && typeof stageUnlocks === 'object' && !Array.isArray(stageUnlocks)
    ? { 'stage-001': true, ...stageUnlocks }
    : { 'stage-001': true };

  const currentMeta = normalizeCurriculumMeta(curriculumMeta);
  const hasAnyProgress = Object.keys(safeProgress).length > 0;

  // Already migrated cleanly to v2
  if (curriculumMeta && currentMeta.curriculumVersion >= CURRICULUM_VERSION) {
    return {
      migrated: false,
      stageProgress: safeProgress,
      stageUnlocks: safeUnlocks,
      curriculumMeta: currentMeta,
    };
  }

  const legacyIds = [];
  const nextProgress = {};

  for (const [stageId, entry] of Object.entries(safeProgress)) {
    if (!entry || typeof entry !== 'object') continue;
    const isCompleted = Boolean(entry.completed);
    const isLegacyUpdated =
      isCompleted &&
      (currentMeta.curriculumVersion < CURRICULUM_VERSION || !entry.masteredInV2);
    if (isLegacyUpdated) {
      legacyIds.push(stageId);
      nextProgress[stageId] = {
        ...entry,
        legacyCompleted: true,
        masteredInV2: false,
      };
    } else {
      nextProgress[stageId] = { ...entry };
    }

    // Ensure next sequential stage stays unlocked cleanly if legacy stage was passed
    if (isCompleted && /^stage-\d+$/.test(stageId)) {
      const num = Number(stageId.replace('stage-', ''));
      if (num >= 1 && num < 684) {
        const nextId = `stage-${String(num + 1).padStart(3, '0')}`;
        safeUnlocks[nextId] = true;
      }
    }
  }

  const nextMeta = {
    schemaVersion: 1,
    curriculumVersion: CURRICULUM_VERSION,
    migratedAt: hasAnyProgress ? new Date().toISOString() : null,
    legacyCompletedCount: legacyIds.length,
    legacyStagesPreserved: legacyIds,
  };

  return {
    migrated: hasAnyProgress,
    stageProgress: nextProgress,
    stageUnlocks: safeUnlocks,
    curriculumMeta: nextMeta,
  };
}
