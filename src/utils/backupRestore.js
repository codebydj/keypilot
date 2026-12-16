import {
  KEYS,
  SESSION_IDB_THRESHOLD,
  safeWriteJSON,
  safeRemoveKey,
  listAllKeyPilotLocalStorageKeys,
  getSessionsAsync,
  getCustomPassagesAsync,
  saveCustomPassagesListAsync,
  hydrateStorageFromIdb,
  clearAllKeyPilotData,
  _resetStorageMemoryCacheForTests,
} from './storage.js';
import { idbStore, IDB_COLLECTIONS } from './idbStore.js';
import { mergeTimingStatsObjects } from './timingMetrics.js';
import { mergeRevisionScheduleObjects } from './revisionScheduler.js';
import { calculateLevelInfo } from './gamification/levelCalculator.js';
import { getLocalDateKey } from '../data/missions/dailyMissions.js';

export const BACKUP_APP_NAME = 'KeyPilot';
export const SUPPORTED_EXPORT_VERSION = 1;
export const BACKUP_REMINDER_INTERVAL_DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

let lastSafetySnapshot = null;

function safeClone(val) {
  try {
    return typeof structuredClone === 'function'
      ? structuredClone(val)
      : JSON.parse(JSON.stringify(val));
  } catch {
    return val;
  }
}

function readLocalKeyValue(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return undefined;
    if (key === KEYS.THEME) return raw;
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  } catch {
    return undefined;
  }
}

function writeLocalKeyValue(key, value) {
  if (value === undefined || value === null) return;
  try {
    if (key === KEYS.THEME && typeof value === 'string') {
      localStorage.setItem(key, value);
    } else if (typeof value === 'string') {
      // Preserve JSON stringified primitives safely
      localStorage.setItem(key, JSON.stringify(value));
    } else {
      safeWriteJSON(key, value);
    }
  } catch {
    // Ignore storage write failure
  }
}

function extractPassagesList(rawPassagesData) {
  if (!rawPassagesData) return [];
  if (Array.isArray(rawPassagesData)) return rawPassagesData;
  if (typeof rawPassagesData === 'object' && Array.isArray(rawPassagesData.passages)) {
    return rawPassagesData.passages;
  }
  return [];
}

function dedupeByKey(items, getKey, sortByDateField = 'timestamp') {
  const map = new Map();
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const key = getKey(item);
    if (!key) continue;
    if (!map.has(key)) {
      map.set(key, item);
    }
  }
  const result = Array.from(map.values());
  if (sortByDateField) {
    result.sort((a, b) => new Date(b[sortByDateField] || 0) - new Date(a[sortByDateField] || 0));
  }
  return result;
}

function mergePassageArrays(currentList, incomingList) {
  const byId = new Map();
  for (const item of [...currentList, ...incomingList]) {
    if (!item || typeof item !== 'object' || typeof item.text !== 'string') continue;
    const id = item.id;
    if (!id) continue;
    const prev = byId.get(id);
    if (!prev) {
      byId.set(id, { ...item });
      continue;
    }
    const useIncoming = new Date(item.updatedAt || 0) >= new Date(prev.updatedAt || 0);
    const base = useIncoming ? item : prev;
    byId.set(id, {
      ...base,
      timesTyped: Math.max(prev.timesTyped || 0, item.timesTyped || 0),
      bestWpm: Math.max(prev.bestWpm || 0, item.bestWpm || 0),
      bestAccuracy: Math.max(prev.bestAccuracy || 0, item.bestAccuracy || 0),
      favorite: Boolean(prev.favorite || item.favorite),
    });
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
  );
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isSafePropKey(key) {
  return typeof key === 'string' && !UNSAFE_KEYS.has(key);
}

function mergeFlags(curFlags = {}, incFlags = {}) {
  const out = {};
  for (const [k, v] of Object.entries(curFlags || {})) {
    if (isSafePropKey(k)) out[k] = v;
  }
  for (const [k, v] of Object.entries(incFlags || {})) {
    if (!isSafePropKey(k)) continue;
    if (typeof v === 'boolean') {
      out[k] = Boolean(out[k] || v);
    } else if (typeof v === 'number') {
      out[k] = Math.max(Number(out[k]) || 0, v);
    } else if (out[k] === undefined) {
      out[k] = v;
    }
  }
  return out;
}

function asObj(val) {
  return val && typeof val === 'object' && !Array.isArray(val) ? val : {};
}

function mergeProgressDict(cur = {}, inc = {}, entryMerger) {
  const safeCur = asObj(cur);
  const safeInc = asObj(inc);
  const out = {};
  const allKeys = new Set([...Object.keys(safeCur), ...Object.keys(safeInc)]);
  for (const key of allKeys) {
    if (!isSafePropKey(key)) continue;
    const a = safeCur[key];
    const b = safeInc[key];
    if (a && typeof a === 'object' && (!b || typeof b !== 'object')) out[key] = safeClone(a);
    else if (b && typeof b === 'object' && (!a || typeof a !== 'object')) out[key] = safeClone(b);
    else if (a && b && typeof a === 'object' && typeof b === 'object') out[key] = entryMerger(a, b);
  }
  return out;
}

/**
 * Exports all keypilot_* localStorage keys and IndexedDB collections into one backup payload.
 */
export async function buildBackupPayloadAsync() {
  const data = {};
  const schemaVersions = {};

  for (const key of listAllKeyPilotLocalStorageKeys()) {
    const val = readLocalKeyValue(key);
    if (val === undefined) continue;
    data[key] = val;
    schemaVersions[key] =
      val && typeof val === 'object' && !Array.isArray(val) && typeof val.schemaVersion === 'number'
        ? val.schemaVersion
        : key === KEYS.CUSTOM_PASSAGES
          ? 2
          : 1;
  }

  const idbAll = (await idbStore.isAvailable()) ? await idbStore.getAll() : {};
  if (Array.isArray(idbAll[IDB_COLLECTIONS.SESSIONS])) {
    schemaVersions[KEYS.SESSIONS] = 1;
  }
  if (idbAll[IDB_COLLECTIONS.CUSTOM_PASSAGES]) {
    schemaVersions[KEYS.CUSTOM_PASSAGES] =
      idbAll[IDB_COLLECTIONS.CUSTOM_PASSAGES]?.schemaVersion || 2;
  }

  const payload = {
    app: BACKUP_APP_NAME,
    exportVersion: SUPPORTED_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    schemaVersions,
    data,
    idb: idbAll,
  };

  return {
    payload,
    filename: `keypilot-backup-${getLocalDateKey()}.json`,
  };
}

/**
 * Validates raw JSON text or object before previewing or importing.
 */
export function validateBackupPayload(input) {
  let parsed = input;
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return { valid: false, error: 'Backup file is empty.' };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { valid: false, error: 'Invalid JSON file: could not parse backup data.' };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: 'Invalid backup file: expected a JSON object.' };
  }

  if (parsed.app !== BACKUP_APP_NAME) {
    return {
      valid: false,
      error: `Wrong application: expected "${BACKUP_APP_NAME}" backup, found "${String(
        parsed.app || 'unknown'
      )}".`,
    };
  }

  if (
    typeof parsed.exportVersion !== 'number' ||
    !Number.isFinite(parsed.exportVersion) ||
    parsed.exportVersion < 1
  ) {
    return {
      valid: false,
      error: 'Invalid backup version: exportVersion must be a positive number.',
    };
  }

  if (parsed.exportVersion > SUPPORTED_EXPORT_VERSION) {
    return {
      valid: false,
      error: `Unsupported backup version (v${parsed.exportVersion}): this version of KeyPilot supports up to v${SUPPORTED_EXPORT_VERSION}. Please update KeyPilot before importing.`,
    };
  }

  const hasValidData = parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data);
  const hasValidIdb = parsed.idb && typeof parsed.idb === 'object' && !Array.isArray(parsed.idb);
  if (!hasValidData && !hasValidIdb) {
    return { valid: false, error: 'Invalid backup structure: missing data and idb collections.' };
  }

  return {
    valid: true,
    backup: {
      ...parsed,
      data: hasValidData ? parsed.data : {},
      idb: hasValidIdb ? parsed.idb : {},
    },
  };
}

/**
 * Produces counts for sessions, passages, XP, level, stages, lessons, achievements.
 */
export function summarizeBackupSnapshot(snapshot = {}) {
  const data = snapshot.data && typeof snapshot.data === 'object' ? snapshot.data : {};
  const idb = snapshot.idb && typeof snapshot.idb === 'object' ? snapshot.idb : {};

  const localSessions = Array.isArray(data[KEYS.SESSIONS]) ? data[KEYS.SESSIONS] : [];
  const idbSessions = Array.isArray(idb[IDB_COLLECTIONS.SESSIONS])
    ? idb[IDB_COLLECTIONS.SESSIONS]
    : [];
  const sessions = dedupeByKey(
    [...localSessions, ...idbSessions],
    (s) => s.id || `${s.timestamp || ''}_${s.passageTitle || ''}_${s.wpm || 0}`
  );

  const localPassages = extractPassagesList(data[KEYS.CUSTOM_PASSAGES]);
  const idbPassages = extractPassagesList(idb[IDB_COLLECTIONS.CUSTOM_PASSAGES]);
  const passages = mergePassageArrays(localPassages, idbPassages);

  const profileXp = Number(data[KEYS.GAMIFICATION_PROFILE]?.xp) || 0;
  const legacyXp = Number(data[KEYS.GAMIFICATION]?.xp) || 0;
  const xp = Math.max(profileXp, legacyXp);
  const level = calculateLevelInfo(xp).level;

  const stageProgress =
    data[KEYS.STAGE_PROGRESS] && typeof data[KEYS.STAGE_PROGRESS] === 'object'
      ? data[KEYS.STAGE_PROGRESS]
      : {};
  const completedStages = Object.values(stageProgress).filter((s) => s?.completed).length;

  const lessonsProgress =
    data[KEYS.LESSONS_PROGRESS] && typeof data[KEYS.LESSONS_PROGRESS] === 'object'
      ? data[KEYS.LESSONS_PROGRESS]
      : {};
  const completedLessons = Object.values(lessonsProgress).filter((l) => l?.completed).length;

  const unlockedMap =
    data[KEYS.ACHIEVEMENTS]?.unlocked && typeof data[KEYS.ACHIEVEMENTS].unlocked === 'object'
      ? data[KEYS.ACHIEVEMENTS].unlocked
      : {};
  const unlockedAchievements = Object.keys(unlockedMap).length;

  const keyNames = new Set([...Object.keys(data), ...Object.keys(idb)]);

  return {
    sessions: sessions.length,
    passages: passages.length,
    xp,
    level,
    completedStages,
    completedLessons,
    unlockedAchievements,
    totalKeys: keyNames.size,
    hasIdbData: Object.keys(idb).length > 0,
    exportedAt: snapshot.exportedAt || null,
    exportVersion: snapshot.exportVersion || SUPPORTED_EXPORT_VERSION,
  };
}

/**
 * Pure deterministic merge between current snapshot and incoming backup.
 * Keeps higher XP/level/progress and unions history arrays by ID with no duplicates.
 */
export function mergeBackupSnapshots(currentSnapshot = {}, incomingSnapshot = {}) {
  const curData = currentSnapshot.data && typeof currentSnapshot.data === 'object' ? currentSnapshot.data : {};
  const incData = incomingSnapshot.data && typeof incomingSnapshot.data === 'object' ? incomingSnapshot.data : {};
  const curIdb = currentSnapshot.idb && typeof currentSnapshot.idb === 'object' ? currentSnapshot.idb : {};
  const incIdb = incomingSnapshot.idb && typeof incomingSnapshot.idb === 'object' ? incomingSnapshot.idb : {};

  // 1. Merge Sessions across localStorage + IDB
  const curSessions = [
    ...(Array.isArray(curData[KEYS.SESSIONS]) ? curData[KEYS.SESSIONS] : []),
    ...(Array.isArray(curIdb[IDB_COLLECTIONS.SESSIONS]) ? curIdb[IDB_COLLECTIONS.SESSIONS] : []),
  ];
  const incSessions = [
    ...(Array.isArray(incData[KEYS.SESSIONS]) ? incData[KEYS.SESSIONS] : []),
    ...(Array.isArray(incIdb[IDB_COLLECTIONS.SESSIONS]) ? incIdb[IDB_COLLECTIONS.SESSIONS] : []),
  ];
  const mergedSessions = dedupeByKey(
    [...curSessions, ...incSessions],
    (s) => s.id || `${s.timestamp || ''}_${s.passageTitle || ''}_${s.wpm || 0}`
  );

  // 2. Merge Custom Passages across localStorage + IDB
  const curPassages = [
    ...extractPassagesList(curData[KEYS.CUSTOM_PASSAGES]),
    ...extractPassagesList(curIdb[IDB_COLLECTIONS.CUSTOM_PASSAGES]),
  ];
  const incPassages = [
    ...extractPassagesList(incData[KEYS.CUSTOM_PASSAGES]),
    ...extractPassagesList(incIdb[IDB_COLLECTIONS.CUSTOM_PASSAGES]),
  ];
  const mergedPassages = mergePassageArrays(curPassages, incPassages);

  const mergedData = {};
  const allKeys = new Set([...Object.keys(curData), ...Object.keys(incData)]);

  for (const key of allKeys) {
    if (!key.startsWith('keypilot_')) continue;
    if (key === KEYS.SESSIONS || key === KEYS.CUSTOM_PASSAGES) continue;

    const a = curData[key];
    const b = incData[key];

    switch (key) {
      case KEYS.GAMIFICATION_PROFILE: {
        const oa = asObj(a);
        const ob = asObj(b);
        const xp = Math.max(Number(oa.xp) || 0, Number(ob.xp) || 0);
        mergedData[key] = {
          schemaVersion: 1,
          xp,
          awardedSources: {
            ...asObj(oa.awardedSources),
            ...asObj(ob.awardedSources),
          },
          flags: mergeFlags(asObj(oa.flags), asObj(ob.flags)),
        };
        break;
      }

      case KEYS.GAMIFICATION: {
        const oa = asObj(a);
        const ob = asObj(b);
        const xp = Math.max(Number(oa.xp) || 0, Number(ob.xp) || 0);
        mergedData[key] = {
          xp,
          level: Math.max(calculateLevelInfo(xp).level, Number(oa.level) || 1, Number(ob.level) || 1),
          unlockedAchievements: Array.from(
            new Set([
              ...(Array.isArray(oa.unlockedAchievements) ? oa.unlockedAchievements : []),
              ...(Array.isArray(ob.unlockedAchievements) ? ob.unlockedAchievements : []),
            ])
          ),
        };
        break;
      }

      case KEYS.XP_TRANSACTIONS: {
        mergedData[key] = dedupeByKey(
          [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])],
          (tx) => tx.id || `${tx.timestamp || ''}_${tx.sourceKey || ''}_${tx.amount || 0}`
        ).slice(0, 500);
        break;
      }

      case KEYS.ACHIEVEMENTS: {
        const oa = asObj(a);
        const ob = asObj(b);
        const unlocked = mergeProgressDict(oa.unlocked, ob.unlocked, (ua, ub) => {
          const tsA = ua?.unlockedAt ? new Date(ua.unlockedAt).getTime() : Infinity;
          const tsB = ub?.unlockedAt ? new Date(ub.unlockedAt).getTime() : Infinity;
          return {
            unlockedAt: tsA <= tsB ? ua.unlockedAt : ub.unlockedAt,
            claimed: Boolean(ua?.claimed || ub?.claimed),
          };
        });
        mergedData[key] = { schemaVersion: 1, unlocked };
        break;
      }

      case KEYS.DAILY_MISSIONS: {
        const dateA = a?.dateKey || '';
        const dateB = b?.dateKey || '';
        const pickA = dateA >= dateB;
        const primary = pickA ? a : b;
        let missions = Array.isArray(primary?.missions) ? safeClone(primary.missions) : [];
        if (dateA && dateA === dateB) {
          const otherMissions = pickA ? b?.missions : a?.missions;
          const byId = new Map((otherMissions || []).map((m) => [m.id, m]));
          missions = missions.map((m) => ({
            ...m,
            claimed: Boolean(m.claimed || byId.get(m.id)?.claimed),
          }));
        }
        const history = dedupeByKey(
          [
            ...(Array.isArray(a?.history) ? a.history : []),
            ...(Array.isArray(b?.history) ? b.history : []),
          ],
          (h) => h.dateKey,
          'dateKey'
        ).slice(0, 30);
        mergedData[key] = {
          schemaVersion: 1,
          dateKey: primary?.dateKey || null,
          missions,
          history,
        };
        break;
      }

      case KEYS.LESSONS_PROGRESS: {
        mergedData[key] = mergeProgressDict(a, b, (la, lb) => {
          const newerA = new Date(la.completedAt || 0) >= new Date(lb.completedAt || 0);
          return {
            lessonId: la.lessonId || lb.lessonId,
            completed: Boolean(la.completed || lb.completed),
            attempts: Math.max(la.attempts || 0, lb.attempts || 0),
            bestWpm: Math.max(la.bestWpm || 0, lb.bestWpm || 0),
            bestAccuracy: Math.max(la.bestAccuracy || 0, lb.bestAccuracy || 0),
            latestResult: newerA ? la.latestResult : lb.latestResult,
            completedAt: newerA ? la.completedAt : lb.completedAt,
          };
        });
        break;
      }

      case KEYS.STAGE_PROGRESS: {
        mergedData[key] = mergeProgressDict(a, b, (sa, sb) => {
          const newerA = new Date(sa.completedAt || 0) >= new Date(sb.completedAt || 0);
          return {
            stageId: sa.stageId || sb.stageId,
            completed: Boolean(sa.completed || sb.completed),
            bestWpm: Math.max(sa.bestWpm || 0, sb.bestWpm || 0),
            bestAccuracy: Math.max(sa.bestAccuracy || 0, sb.bestAccuracy || 0),
            bestScore: Math.max(sa.bestScore || 0, sb.bestScore || 0),
            stars: Math.max(sa.stars || 0, sb.stars || 0),
            ...(sa.masteredInV2 || sb.masteredInV2 ? { masteredInV2: true } : {}),
            ...(sa.legacyCompleted || sb.legacyCompleted ? { legacyCompleted: true } : {}),
            completedAt: newerA ? sa.completedAt : sb.completedAt,
            ...(sa.migratedFromLesson || sb.migratedFromLesson
              ? { migratedFromLesson: sa.migratedFromLesson || sb.migratedFromLesson }
              : {}),
          };
        });
        break;
      }

      case KEYS.CURRICULUM_META: {
        const ma = asObj(a);
        const mb = asObj(b);
        const preserved = Array.from(
          new Set([
            ...(Array.isArray(ma.legacyStagesPreserved) ? ma.legacyStagesPreserved : []),
            ...(Array.isArray(mb.legacyStagesPreserved) ? mb.legacyStagesPreserved : []),
          ])
        );
        mergedData[key] = {
          schemaVersion: 1,
          curriculumVersion: Math.max(Number(ma.curriculumVersion) || 1, Number(mb.curriculumVersion) || 1),
          migratedAt: ma.migratedAt || mb.migratedAt || null,
          legacyCompletedCount: Math.max(Number(ma.legacyCompletedCount) || 0, Number(mb.legacyCompletedCount) || 0, preserved.length),
          legacyStagesPreserved: preserved,
        };
        break;
      }

      case KEYS.STAGE_UNLOCKS: {
        const oa = asObj(a);
        const ob = asObj(b);
        const unlocks = {};
        const unlockKeys = new Set([...Object.keys(oa), ...Object.keys(ob)]);
        for (const k of unlockKeys) {
          if (isSafePropKey(k)) unlocks[k] = Boolean(oa[k] || ob[k]);
        }
        mergedData[key] = unlocks;
        break;
      }

      case KEYS.STAGE_ATTEMPTS: {
        mergedData[key] = mergeProgressDict(a, b, (listA, listB) =>
          dedupeByKey(
            [...(Array.isArray(listA) ? listA : []), ...(Array.isArray(listB) ? listB : [])],
            (att) => `${att.timestamp || ''}_${att.wpm || 0}_${att.score || 0}`
          ).slice(0, 20)
        );
        break;
      }

      case KEYS.ADAPTIVE_PROGRESS: {
        const oa = asObj(a);
        const ob = asObj(b);
        const out = {};
        const keySet = new Set([...Object.keys(oa), ...Object.keys(ob)]);
        for (const k of keySet) {
          if (!isSafePropKey(k)) continue;
          if (k === '_history') {
            out._history = dedupeByKey(
              [...(Array.isArray(oa._history) ? oa._history : []), ...(Array.isArray(ob._history) ? ob._history : [])],
              (h) => `${h.timestamp || ''}_${(h.targetKeys || []).join(',')}`
            ).slice(0, 50);
          } else {
            const ka = oa[k];
            const kb = ob[k];
            if (ka && !kb) out[k] = safeClone(ka);
            else if (!ka && kb) out[k] = safeClone(kb);
            else if (ka && kb) {
              const newerA = new Date(ka.updatedAt || 0) >= new Date(kb.updatedAt || 0);
              out[k] = {
                drillsCompleted: Math.max(ka.drillsCompleted || 0, kb.drillsCompleted || 0),
                lastAccuracy: newerA ? ka.lastAccuracy : kb.lastAccuracy,
                bestAccuracy: Math.max(ka.bestAccuracy || 0, kb.bestAccuracy || 0),
                lastWpm: Math.max(ka.lastWpm || 0, kb.lastWpm || 0),
                mastered: Boolean(ka.mastered || kb.mastered),
                updatedAt: newerA ? ka.updatedAt : kb.updatedAt,
              };
            }
          }
        }
        mergedData[key] = out;
        break;
      }

      case KEYS.KEYBOARD_STATS: {
        mergedData[key] = mergeProgressDict(a, b, (ka, kb) => {
          if ((kb.total || 0) > (ka.total || 0)) return safeClone(kb);
          if ((ka.total || 0) > (kb.total || 0)) return safeClone(ka);
          return (kb.correct || 0) > (ka.correct || 0) ? safeClone(kb) : safeClone(ka);
        });
        break;
      }

      case KEYS.TIMING_STATS: {
        mergedData[key] = mergeTimingStatsObjects(a, b);
        break;
      }

      case KEYS.REVISION_SCHEDULE: {
        mergedData[key] = mergeRevisionScheduleObjects(a, b);
        break;
      }

      case KEYS.MISTAKE_HISTORY: {
        mergedData[key] = dedupeByKey(
          [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])],
          (m) => m.id || `${m.timestamp || ''}_${m.position ?? ''}_${m.expected || ''}_${m.typed || ''}`
        ).slice(0, 500);
        break;
      }

      case KEYS.GAME_HISTORY: {
        mergedData[key] = dedupeByKey(
          [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])],
          (g) => g.id || `${g.timestamp || ''}_${g.gameId || g.mode || ''}`
        ).slice(0, 200);
        break;
      }

      case KEYS.GAME_PROGRESS: {
        const ga = asObj(a);
        const gb = asObj(b);
        const unlockedChallenges = mergeProgressDict(ga.unlockedChallenges, gb.unlockedChallenges, (ua, ub) => ({
          winsCount: Math.max(Number(ua?.winsCount) || 0, Number(ub?.winsCount) || 0),
          masterUnlocked: Boolean(ua?.masterUnlocked || ub?.masterUnlocked),
        }));
        const weeklyGoals = mergeProgressDict(ga.weeklyGoals, gb.weeklyGoals, (wa, wb) => ({
          claimed: Boolean(wa?.claimed || wb?.claimed),
          claimedAt: wa?.claimedAt || wb?.claimedAt || null,
        }));
        const dailyCompletedDates = mergeProgressDict(ga.dailyCompletedDates, gb.dailyCompletedDates, (da, db) =>
          (Number(db?.score) || 0) > (Number(da?.score) || 0) ? safeClone(db) : safeClone(da)
        );
        mergedData[key] = {
          schemaVersion: 1,
          consecutiveWins: Math.max(Number(ga.consecutiveWins) || 0, Number(gb.consecutiveWins) || 0),
          bestConsecutiveWins: Math.max(Number(ga.bestConsecutiveWins) || 0, Number(gb.bestConsecutiveWins) || 0),
          unlockedChallenges,
          weeklyGoals,
          dailyCompletedDates,
        };
        break;
      }

      case KEYS.LAST_RESULT: {
        const ta = a?.savedAt ? Date.parse(a.savedAt) : 0;
        const tb = b?.savedAt ? Date.parse(b.savedAt) : 0;
        mergedData[key] = safeClone(tb > ta ? b : a || b);
        break;
      }

      case KEYS.INVENTORY: {
        const curEquipped = a?.equippedTitleId;
        const incEquipped = b?.equippedTitleId;
        const curItem = a?.equippedItemId;
        const incItem = b?.equippedItemId;
        mergedData[key] = {
          schemaVersion: 1,
          equippedTitleId:
            curEquipped && curEquipped !== 'title-cadet'
              ? curEquipped
              : incEquipped || curEquipped || 'title-cadet',
          equippedItemId:
            curItem && curItem !== 'item-wing-badge'
              ? curItem
              : incItem || curItem || 'item-wing-badge',
        };
        break;
      }

      case KEYS.SETTINGS: {
        const oa = asObj(a);
        const ob = asObj(b);
        const mergedSettings = { ...ob, ...oa };
        const pickLatestIso = (isoA, isoB) => {
          const ta = isoA ? Date.parse(isoA) : NaN;
          const tb = isoB ? Date.parse(isoB) : NaN;
          if (Number.isFinite(ta) && Number.isFinite(tb)) return ta >= tb ? isoA : isoB;
          return Number.isFinite(ta) ? isoA : Number.isFinite(tb) ? isoB : null;
        };
        mergedSettings.lastBackupAt = pickLatestIso(oa.lastBackupAt, ob.lastBackupAt);
        mergedSettings.backupReminderDismissedAt = pickLatestIso(
          oa.backupReminderDismissedAt,
          ob.backupReminderDismissedAt
        );
        mergedData[key] = mergedSettings;
        break;
      }

      default: {
        // Sound settings, theme, and unknown keys keep current local values while filling missing fields
        if (a === undefined) {
          mergedData[key] = safeClone(b);
        } else if (b === undefined) {
          mergedData[key] = safeClone(a);
        } else if (
          a &&
          b &&
          typeof a === 'object' &&
          typeof b === 'object' &&
          !Array.isArray(a) &&
          !Array.isArray(b)
        ) {
          mergedData[key] = { ...b, ...a };
        } else {
          mergedData[key] = safeClone(a);
        }
        break;
      }
    }
  }

  return {
    mergedData,
    mergedSessions,
    mergedPassages,
    extraIdb: {
      ...(incIdb && typeof incIdb === 'object' ? incIdb : {}),
      ...(curIdb && typeof curIdb === 'object' ? curIdb : {}),
    },
  };
}

/**
 * Computes comparison metrics for Import Preview UI before confirming.
 */
export async function computeBackupPreviewAsync(validatedBackup) {
  const { payload: currentPayload } = await buildBackupPayloadAsync();
  const currentSummary = summarizeBackupSnapshot(currentPayload);
  const incomingSummary = summarizeBackupSnapshot(validatedBackup);
  const merged = mergeBackupSnapshots(currentPayload, validatedBackup);
  const mergedSummary = summarizeBackupSnapshot({
    data: {
      ...merged.mergedData,
      [KEYS.SESSIONS]: merged.mergedSessions,
      [KEYS.CUSTOM_PASSAGES]: { schemaVersion: 2, passages: merged.mergedPassages },
    },
    idb: {},
    exportedAt: validatedBackup.exportedAt,
    exportVersion: validatedBackup.exportVersion,
  });

  return {
    current: currentSummary,
    incoming: incomingSummary,
    merged: mergedSummary,
  };
}

export function hasUndoSnapshot() {
  return Boolean(lastSafetySnapshot);
}

export function _clearUndoSnapshotForTests() {
  lastSafetySnapshot = null;
}

async function captureSafetySnapshotAsync() {
  const localStorageEntries = {};
  for (const key of listAllKeyPilotLocalStorageKeys()) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) localStorageEntries[key] = raw;
    } catch {
      // Ignore read errors
    }
  }
  const idbEntries = (await idbStore.isAvailable()) ? safeClone(await idbStore.getAll()) : {};
  return {
    capturedAt: new Date().toISOString(),
    localStorageEntries,
    idbEntries,
  };
}

async function persistSessionsCollectionOnImport(sessionsList, preferIdb = false) {
  const normalized = Array.isArray(sessionsList) ? sessionsList : [];
  if (normalized.length === 0) {
    safeRemoveKey(KEYS.SESSIONS);
    await idbStore.delete(IDB_COLLECTIONS.SESSIONS);
    return;
  }
  const idbOk = await idbStore.isAvailable();
  if ((normalized.length > SESSION_IDB_THRESHOLD || preferIdb) && idbOk) {
    const wrote = await idbStore.set(IDB_COLLECTIONS.SESSIONS, normalized);
    const verified = wrote ? await idbStore.get(IDB_COLLECTIONS.SESSIONS) : null;
    if (Array.isArray(verified) && verified.length === normalized.length) {
      safeRemoveKey(KEYS.SESSIONS);
      return;
    }
  }
  safeWriteJSON(KEYS.SESSIONS, normalized.slice(0, SESSION_IDB_THRESHOLD));
}

/**
 * Applies a validated backup payload in either 'merge' or 'replace' mode.
 * Always saves an automatic in-memory safety snapshot first for one-tap Undo.
 */
export async function importBackupAsync(input, mode = 'merge') {
  const validation = validateBackupPayload(input);
  if (!validation.valid) {
    return { ok: false, error: validation.error };
  }

  const incoming = validation.backup;
  const safety = await captureSafetySnapshotAsync();

  try {
    if (mode === 'replace') {
      await clearAllKeyPilotData({ preserveTheme: false });

      for (const [key, val] of Object.entries(incoming.data || {})) {
        if (!key.startsWith('keypilot_')) continue;
        if (key === KEYS.SESSIONS || key === KEYS.CUSTOM_PASSAGES) continue;
        writeLocalKeyValue(key, val);
      }

      const incomingSessions = dedupeByKey(
        [
          ...(Array.isArray(incoming.data?.[KEYS.SESSIONS]) ? incoming.data[KEYS.SESSIONS] : []),
          ...(Array.isArray(incoming.idb?.[IDB_COLLECTIONS.SESSIONS])
            ? incoming.idb[IDB_COLLECTIONS.SESSIONS]
            : []),
        ],
        (s) => s.id || `${s.timestamp || ''}_${s.passageTitle || ''}_${s.wpm || 0}`
      );
      await persistSessionsCollectionOnImport(
        incomingSessions,
        Boolean(incoming.idb?.[IDB_COLLECTIONS.SESSIONS])
      );

      const incomingPassages = mergePassageArrays(
        extractPassagesList(incoming.data?.[KEYS.CUSTOM_PASSAGES]),
        extractPassagesList(incoming.idb?.[IDB_COLLECTIONS.CUSTOM_PASSAGES])
      );
      await saveCustomPassagesListAsync(incomingPassages);

      if (await idbStore.isAvailable()) {
        for (const [idbKey, idbVal] of Object.entries(incoming.idb || {})) {
          if (
            isSafePropKey(idbKey) &&
            idbKey !== IDB_COLLECTIONS.SESSIONS &&
            idbKey !== IDB_COLLECTIONS.CUSTOM_PASSAGES
          ) {
            await idbStore.set(idbKey, idbVal);
          }
        }
      }
    } else {
      const { payload: currentPayload } = await buildBackupPayloadAsync();
      const merged = mergeBackupSnapshots(currentPayload, incoming);

      for (const [key, val] of Object.entries(merged.mergedData)) {
        writeLocalKeyValue(key, val);
      }

      await persistSessionsCollectionOnImport(
        merged.mergedSessions,
        Boolean(
          currentPayload.idb?.[IDB_COLLECTIONS.SESSIONS] ||
            incoming.idb?.[IDB_COLLECTIONS.SESSIONS]
        )
      );
      await saveCustomPassagesListAsync(merged.mergedPassages);

      if (await idbStore.isAvailable()) {
        for (const [idbKey, idbVal] of Object.entries(merged.extraIdb || {})) {
          if (
            idbKey !== IDB_COLLECTIONS.SESSIONS &&
            idbKey !== IDB_COLLECTIONS.CUSTOM_PASSAGES
          ) {
            await idbStore.set(idbKey, idbVal);
          }
        }
      }
    }

    lastSafetySnapshot = safety;
    _resetStorageMemoryCacheForTests();
    await hydrateStorageFromIdb();

    const finalSessions = await getSessionsAsync();
    const finalPassages = await getCustomPassagesAsync();

    return {
      ok: true,
      mode,
      canUndo: true,
      sessionsCount: finalSessions.length,
      passagesCount: finalPassages.length,
    };
  } catch (err) {
    // Roll back to safety snapshot on unexpected error
    await restoreRawSnapshotAsync(safety);
    return {
      ok: false,
      error: err?.message || 'Failed to apply backup safely. Original data has been preserved.',
    };
  }
}

async function restoreRawSnapshotAsync(snapshot) {
  await clearAllKeyPilotData({ preserveTheme: false });
  for (const [key, rawValue] of Object.entries(snapshot.localStorageEntries || {})) {
    try {
      localStorage.setItem(key, rawValue);
    } catch {
      // Ignore storage error
    }
  }
  if (await idbStore.isAvailable()) {
    for (const [idbKey, idbVal] of Object.entries(snapshot.idbEntries || {})) {
      await idbStore.set(idbKey, idbVal);
    }
  }
  _resetStorageMemoryCacheForTests();
  await hydrateStorageFromIdb();
}

/**
 * Restores the automatic pre-import safety backup captured before the last import.
 */
export async function undoLastImportAsync() {
  if (!lastSafetySnapshot) {
    return { ok: false, error: 'No recent import snapshot available to undo.' };
  }
  const snapshotToRestore = lastSafetySnapshot;
  await restoreRawSnapshotAsync(snapshotToRestore);
  lastSafetySnapshot = null;
  return { ok: true };
}

/**
 * Evaluates whether the 14-day backup reminder banner should be shown.
 */
export function shouldShowBackupReminder(
  settings = {},
  sessions = [],
  passages = [],
  nowMs = Date.now()
) {
  if (settings?.backupReminderEnabled === false) return false;
  const hasData = (Array.isArray(sessions) && sessions.length > 0) || (Array.isArray(passages) && passages.length > 0);
  if (!hasData) return false;

  const lastBackupMs = settings?.lastBackupAt ? Date.parse(settings.lastBackupAt) : NaN;
  const dismissedMs = settings?.backupReminderDismissedAt
    ? Date.parse(settings.backupReminderDismissedAt)
    : NaN;

  const validAckTimes = [lastBackupMs, dismissedMs].filter((t) => Number.isFinite(t));
  let anchorMs;

  if (validAckTimes.length > 0) {
    anchorMs = Math.max(...validAckTimes);
  } else {
    const timestamps = [
      ...(Array.isArray(sessions) ? sessions.map((s) => Date.parse(s?.timestamp || '')) : []),
      ...(Array.isArray(passages) ? passages.map((p) => Date.parse(p?.createdAt || '')) : []),
    ].filter((t) => Number.isFinite(t));
    if (timestamps.length === 0) return false;
    anchorMs = Math.min(...timestamps);
  }

  return nowMs - anchorMs >= BACKUP_REMINDER_INTERVAL_DAYS * MS_PER_DAY;
}
