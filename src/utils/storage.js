import { normalizeKeyForStats } from './keyboardMetrics.js';
import { computePassageDifficulty } from './passageUtils.js';
import { idbStore, IDB_COLLECTIONS } from './idbStore.js';
import {
  aggregateTimingIntoStore,
  createEmptyTimingStats,
  normalizeTimingStatsShape,
} from './timingMetrics.js';
import { DEFAULT_ANIMAL_RANK_STATE } from './animalRank.js';
import { DEFAULT_MONTHLY_BADGES_STATE } from './gamification/monthlyBadgeEngine.js';
import { DEFAULT_GAME_PROGRESS, normalizeGameProgress } from './games/gameProgress.js';
import {
  DEFAULT_CURRICULUM_META,
  normalizeCurriculumMeta,
  migrateLegacyCurriculumState,
} from './curriculumMigration.js';
import {
  DEFAULT_REVISION_SCHEDULE,
  normalizeRevisionSchedule,
  recordRevisionOutcome,
} from './revisionScheduler.js';
import { TOTAL_CURRICULUM_STAGES } from '../data/curriculum/sections.js';
import { isReducedDataPreferred } from './artworkPolicy.js';

export const SESSION_IDB_THRESHOLD = 500;
export const PASSAGE_IDB_COUNT_THRESHOLD = 15;
export const PASSAGE_IDB_BYTES_THRESHOLD = 48 * 1024;

const idbMemoryCache = {
  sessions: null,
  passages: null,
  sessionsInIdb: false,
  passagesInIdb: false,
};

export function _resetStorageMemoryCacheForTests() {
  idbMemoryCache.sessions = null;
  idbMemoryCache.passages = null;
  idbMemoryCache.sessionsInIdb = false;
  idbMemoryCache.passagesInIdb = false;
}

const KEYS = {
  THEME: 'keypilot_theme',
  SESSIONS: 'keypilot_sessions',
  KEY_STATS: 'keypilot_key_stats',
  KEYBOARD_STATS: 'keypilot_keyboard_stats',
  TIMING_STATS: 'keypilot_timing_stats',
  SETTINGS: 'keypilot_settings',
  CUSTOM_PASSAGES: 'keypilot_custom_passages',
  LESSONS_PROGRESS: 'keypilot_lessons_progress',
  GAMIFICATION: 'keypilot_gamification',
  ADAPTIVE_PROGRESS: 'keypilot_adaptive_progress',
  STAGE_PROGRESS: 'keypilot_stage_progress',
  STAGE_ATTEMPTS: 'keypilot_stage_attempts',
  STAGE_UNLOCKS: 'keypilot_stage_unlocks',
  CURRICULUM_META: 'keypilot_curriculum_meta',
  GAMIFICATION_PROFILE: 'keypilot_gamification_profile',
  XP_TRANSACTIONS: 'keypilot_xp_transactions',
  ACHIEVEMENTS: 'keypilot_achievements',
  DAILY_MISSIONS: 'keypilot_daily_missions',
  INVENTORY: 'keypilot_inventory',
  SOUND_SETTINGS: 'keypilot_sound_settings',
  MISTAKE_HISTORY: 'keypilot_mistake_history',
  GAME_HISTORY: 'keypilot_game_history',
  GAME_PROGRESS: 'keypilot_game_progress',
  LAST_RESULT: 'keypilot_last_result',
  QUICK_TEST_INTRO_SEEN: 'keypilot_quick_test_intro_seen',
  ANIMAL_RANK: 'keypilot_animal_rank',
  MONTHLY_BADGES: 'keypilot_monthly_badges',
  REVISION_SCHEDULE: 'keypilot_revision_schedule',
};

export const DEFAULT_SETTINGS = {
  dailyGoalMinutes: 15,
  dailyGoalSessions: 3,
  targetWpm: 45,
  targetAccuracy: 95,
  soundEnabled: false,
  showFingerHints: true,
  showOnScreenKeyboard: 'auto', // 'auto' | 'on' | 'off'
  visualEffects: 'full', // 'full' | 'reduced' | 'off'
  artworkLevel: 'full', // 'full' | 'minimal' | 'off'
  density: 'auto', // 'auto' | 'compact' | 'comfortable'
  stopOnError: false,
  caretStyle: 'underline', // 'underline' | 'block' | 'line'
  smoothCaret: true,
  typingSize: 'M', // 'S' | 'M' | 'L'
  typingTextSize: 26, // px (18..36) legacy sync
  blindMode: false,
  breakReminderEnabled: false,
  breakReminderMinutes: 20,
  lastBreakDismissedAt: 0,
  themeScheduleEnabled: false,
  themeScheduleDay: 'shonen-sunrise',
  themeScheduleNight: 'moonlit-shrine',
  themeScheduleDayStart: '06:00',
  themeScheduleNightStart: '19:00',
  sfxCaptions: true,
  storyMode: false,
  showCompanionBubbles: true,
  companionMotion: true,
  celebrationEffects: true,
  sidebarCollapsed: false,
  animalRankAnimations: true,
  animalRankSound: true,
  animalRankDisplay: 'detailed', // 'detailed' | 'compact'
  layout: 'QWERTY',
  lastBackupAt: null,
  backupReminderDismissedAt: null,
  backupReminderEnabled: true,
};

export const DEFAULT_GAMIFICATION = {
  xp: 0,
  level: 1,
  unlockedAchievements: [],
};

export function safeReadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function safeWriteJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function hasLocalStorageKey(key) {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

export function safeRemoveKey(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function estimateSerializedBytes(value) {
  try {
    return JSON.stringify(value).length * 2;
  } catch {
    return 0;
  }
}

function dedupeSessions(list) {
  const seen = new Set();
  const out = [];
  for (const s of list) {
    if (!s || typeof s !== 'object') continue;
    const key = s.id || `${s.timestamp || ''}_${s.passageTitle || ''}_${s.wpm || 0}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
}

function verifyIdbSessionsCopy(expected, actual) {
  if (!Array.isArray(actual) || actual.length !== expected.length) return false;
  if (expected.length === 0) return true;
  return (
    actual[0]?.id === expected[0]?.id &&
    actual[expected.length - 1]?.id === expected[expected.length - 1]?.id
  );
}

function readLocalSessions() {
  const list = safeReadJSON(KEYS.SESSIONS, []);
  return Array.isArray(list) ? list : [];
}

async function persistSessionsSmartAsync(sessionsList) {
  const normalized = Array.isArray(sessionsList) ? sessionsList : [];
  idbMemoryCache.sessions = normalized;

  const needsIdb = normalized.length > SESSION_IDB_THRESHOLD || idbMemoryCache.sessionsInIdb;
  if (!needsIdb) {
    safeWriteJSON(KEYS.SESSIONS, normalized);
    return { source: 'localStorage', migrated: false, sessions: normalized };
  }

  const idbAvailable = await idbStore.isAvailable();
  if (idbAvailable) {
    const wrote = await idbStore.set(IDB_COLLECTIONS.SESSIONS, normalized);
    const verified = wrote ? await idbStore.get(IDB_COLLECTIONS.SESSIONS) : null;
    if (verifyIdbSessionsCopy(normalized, verified)) {
      const hadLocal = hasLocalStorageKey(KEYS.SESSIONS);
      idbMemoryCache.sessionsInIdb = true;
      safeRemoveKey(KEYS.SESSIONS);
      return { source: 'idb', migrated: hadLocal, sessions: normalized };
    }
  }

  // Fallback to localStorage (capped at SESSION_IDB_THRESHOLD to avoid quota overflow)
  const fallback = normalized.slice(0, SESSION_IDB_THRESHOLD);
  idbMemoryCache.sessions = fallback;
  idbMemoryCache.sessionsInIdb = false;
  safeWriteJSON(KEYS.SESSIONS, fallback);
  return { source: 'localStorage', migrated: false, sessions: fallback };
}

export function getSessions() {
  if (Array.isArray(idbMemoryCache.sessions)) {
    return idbMemoryCache.sessions;
  }
  return readLocalSessions();
}

export function saveSession(session) {
  const sessions = getSessions();
  if (session?.id && sessions.some((s) => s?.id === session.id)) {
    return sessions;
  }
  const updated = [session, ...sessions];

  if (updated.length <= SESSION_IDB_THRESHOLD && !idbMemoryCache.sessionsInIdb) {
    idbMemoryCache.sessions = updated;
    safeWriteJSON(KEYS.SESSIONS, updated);
    return updated;
  }

  idbMemoryCache.sessions = updated;
  if (!idbMemoryCache.sessionsInIdb) {
    safeWriteJSON(KEYS.SESSIONS, updated.slice(0, SESSION_IDB_THRESHOLD));
  }
  void persistSessionsSmartAsync(updated);
  return updated;
}

export async function saveSessionAsync(session) {
  const updated = [session, ...(await getSessionsAsync())];
  const res = await persistSessionsSmartAsync(updated);
  return res.sessions;
}

export async function hydrateSessionsFromIdb() {
  const localSessions = readLocalSessions();
  const idbAvailable = await idbStore.isAvailable();

  if (!idbAvailable) {
    idbMemoryCache.sessions = localSessions;
    idbMemoryCache.sessionsInIdb = false;
    return { sessions: localSessions, migrated: false, source: 'localStorage' };
  }

  const idbSessions = await idbStore.get(IDB_COLLECTIONS.SESSIONS);
  const hasIdb = Array.isArray(idbSessions);
  const combined = hasIdb ? dedupeSessions([...localSessions, ...idbSessions]) : localSessions;

  if (hasIdb || combined.length > SESSION_IDB_THRESHOLD) {
    return persistSessionsSmartAsync(combined);
  }

  idbMemoryCache.sessions = combined;
  idbMemoryCache.sessionsInIdb = false;
  return { sessions: combined, migrated: false, source: 'localStorage' };
}

export async function getSessionsAsync() {
  const res = await hydrateSessionsFromIdb();
  return res.sessions;
}

export function getSettings() {
  const saved = safeReadJSON(KEYS.SETTINGS, {});
  const merged = { ...DEFAULT_SETTINGS, ...(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) };
  if (!['auto', 'on', 'off'].includes(merged.showOnScreenKeyboard)) {
    merged.showOnScreenKeyboard = 'auto';
  }
  if (!['full', 'reduced', 'off'].includes(merged.visualEffects)) {
    merged.visualEffects = 'full';
  }
  const hasExplicitArtwork =
    saved &&
    typeof saved === 'object' &&
    !Array.isArray(saved) &&
    Object.prototype.hasOwnProperty.call(saved, 'artworkLevel');
  if (!hasExplicitArtwork && isReducedDataPreferred()) {
    merged.artworkLevel = 'minimal';
  } else if (!['full', 'minimal', 'off'].includes(merged.artworkLevel)) {
    merged.artworkLevel = 'full';
  }
  if (typeof merged.backupReminderEnabled !== 'boolean') {
    merged.backupReminderEnabled = true;
  }
  if (typeof merged.storyMode !== 'boolean') {
    merged.storyMode = false;
  }
  if (!['auto', 'compact', 'comfortable'].includes(merged.density)) {
    merged.density = 'auto';
  }
  if (!['underline', 'block', 'line'].includes(merged.caretStyle)) {
    merged.caretStyle = 'underline';
  }
  merged.stopOnError = Boolean(merged.stopOnError);
  merged.smoothCaret = merged.smoothCaret !== false;
  merged.blindMode = Boolean(merged.blindMode);
  merged.breakReminderEnabled = Boolean(merged.breakReminderEnabled);
  merged.targetWpm = Math.max(10, Math.min(200, Number(merged.targetWpm) || 45));
  merged.targetAccuracy = Math.max(50, Math.min(100, Number(merged.targetAccuracy) || 95));
  merged.typingTextSize = Math.max(18, Math.min(36, Number(merged.typingTextSize) || 26));
  const hasExplicitTypingSize =
    saved &&
    typeof saved === 'object' &&
    !Array.isArray(saved) &&
    ['S', 'M', 'L'].includes(saved.typingSize);
  merged.typingSize = hasExplicitTypingSize
    ? saved.typingSize
    : merged.typingTextSize <= 22
      ? 'S'
      : merged.typingTextSize >= 30
        ? 'L'
        : 'M';
  merged.breakReminderMinutes = Math.max(5, Math.min(120, Number(merged.breakReminderMinutes) || 20));
  merged.lastBreakDismissedAt = Number(merged.lastBreakDismissedAt) || 0;
  merged.themeScheduleEnabled = Boolean(merged.themeScheduleEnabled);
  merged.themeScheduleDay = typeof merged.themeScheduleDay === 'string' && merged.themeScheduleDay ? merged.themeScheduleDay : 'shonen-sunrise';
  merged.themeScheduleNight = typeof merged.themeScheduleNight === 'string' && merged.themeScheduleNight ? merged.themeScheduleNight : 'moonlit-shrine';
  merged.themeScheduleDayStart = typeof merged.themeScheduleDayStart === 'string' ? merged.themeScheduleDayStart : '06:00';
  merged.themeScheduleNightStart = typeof merged.themeScheduleNightStart === 'string' ? merged.themeScheduleNightStart : '19:00';
  merged.sfxCaptions = merged.sfxCaptions !== false;
  merged.sidebarCollapsed = Boolean(merged.sidebarCollapsed);
  merged.animalRankAnimations = merged.animalRankAnimations !== false;
  merged.animalRankSound = merged.animalRankSound !== false;
  merged.animalRankDisplay = merged.animalRankDisplay === 'compact' ? 'compact' : 'detailed';
  return merged;
}

export function saveSettings(partial) {
  const next = { ...getSettings(), ...partial };
  safeWriteJSON(KEYS.SETTINGS, next);
  return next;
}

export function getKeyStats() {
  return safeReadJSON(KEYS.KEY_STATS, {});
}

export function getKeyboardStats() {
  const data = safeReadJSON(KEYS.KEYBOARD_STATS, {});
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export function recordKeyboardAttempt(expectedChar, isCorrect) {
  const normalized = normalizeKeyForStats(expectedChar);
  if (!normalized) return getKeyboardStats();

  const all = getKeyboardStats();
  const prev = all[normalized] || {
    total: 0,
    correct: 0,
    incorrect: 0,
    accuracy: 100,
    lastPracticedAt: null,
  };

  const total = prev.total + 1;
  const correct = prev.correct + (isCorrect ? 1 : 0);
  const incorrect = prev.incorrect + (isCorrect ? 0 : 1);
  const accuracy = Math.round((correct / total) * 1000) / 10;

  const nextAll = {
    ...all,
    [normalized]: {
      total,
      correct,
      incorrect,
      accuracy,
      lastPracticedAt: new Date().toISOString(),
    },
  };

  safeWriteJSON(KEYS.KEYBOARD_STATS, nextAll);
  return nextAll;
}

export function recordKeyboardAttemptsBatch(batchMap) {
  if (!batchMap || typeof batchMap !== 'object') return getKeyboardStats();
  const entries = Object.entries(batchMap);
  if (entries.length === 0) return getKeyboardStats();

  const all = getKeyboardStats();
  const nextAll = { ...all };
  for (const [key, delta] of entries) {
    if (!delta || !delta.total) continue;
    const prev = nextAll[key] || {
      total: 0,
      correct: 0,
      incorrect: 0,
      accuracy: 100,
      lastPracticedAt: null,
    };
    const total = prev.total + delta.total;
    const correct = prev.correct + delta.correct;
    const incorrect = prev.incorrect + delta.incorrect;
    const accuracy = total > 0 ? Math.round((correct / total) * 1000) / 10 : 100;
    nextAll[key] = {
      total,
      correct,
      incorrect,
      accuracy,
      lastPracticedAt: delta.lastPracticedAt || new Date().toISOString(),
    };
  }
  safeWriteJSON(KEYS.KEYBOARD_STATS, nextAll);
  return nextAll;
}

export function clearKeyboardStats() {
  try {
    localStorage.removeItem(KEYS.KEYBOARD_STATS);
  } catch {
    // Ignore storage errors
  }
  return {};
}

export function getGamification() {
  return { ...DEFAULT_GAMIFICATION, ...safeReadJSON(KEYS.GAMIFICATION, {}) };
}

export function getLessonsProgress() {
  const data = safeReadJSON(KEYS.LESSONS_PROGRESS, {});
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export function saveLessonProgress(lessonId, result) {
  const all = getLessonsProgress();
  const prev = all[lessonId] || {};
  const timestamp = new Date().toISOString();

  const updatedEntry = {
    lessonId,
    completed: true,
    attempts: (prev.attempts || 0) + 1,
    bestWpm: Math.max(prev.bestWpm || 0, result.wpm || 0),
    bestAccuracy: Math.max(prev.bestAccuracy || 0, result.accuracy || 0),
    latestResult: {
      wpm: result.wpm,
      accuracy: result.accuracy,
      correctKeystrokes: result.correctKeystrokes,
      incorrectKeystrokes: result.incorrectKeystrokes,
      elapsedSeconds: result.elapsedSeconds,
      completedAt: timestamp,
    },
    completedAt: timestamp,
  };

  const nextAll = { ...all, [lessonId]: updatedEntry };
  safeWriteJSON(KEYS.LESSONS_PROGRESS, nextAll);
  return nextAll;
}

function normalizeCustomPassageEntry(raw, idx = 0) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const now = new Date().toISOString();
    return {
      id: `custom_${Date.now()}_${idx}`,
      title: `Custom Passage ${idx + 1}`,
      text: raw,
      type: 'prose',
      tags: [],
      difficulty: computePassageDifficulty(raw, 'prose'),
      createdAt: now,
      updatedAt: now,
      timesTyped: 0,
      bestWpm: 0,
      bestAccuracy: 0,
      favorite: false,
    };
  }
  if (typeof raw !== 'object' || typeof raw.text !== 'string') return null;
  const now = new Date().toISOString();
  const type = ['prose', 'code', 'notes', 'quotes'].includes(raw.type) ? raw.type : 'prose';
  return {
    id: raw.id || `custom_${Date.now()}_${idx}`,
    title: raw.title || 'Untitled Passage',
    text: raw.text,
    type,
    language: type === 'code' ? raw.language || 'js' : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t) => typeof t === 'string') : [],
    difficulty: raw.difficulty || computePassageDifficulty(raw.text, type),
    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
    timesTyped: Number(raw.timesTyped) || 0,
    bestWpm: Number(raw.bestWpm) || 0,
    bestAccuracy: Number(raw.bestAccuracy) || 0,
    favorite: Boolean(raw.favorite),
  };
}

export function getCustomPassagesData() {
  const raw = safeReadJSON(KEYS.CUSTOM_PASSAGES, null);
  if (!raw) {
    return { schemaVersion: 2, passages: [] };
  }
  if (Array.isArray(raw)) {
    const migrated = {
      schemaVersion: 2,
      passages: raw.map((item, idx) => normalizeCustomPassageEntry(item, idx)).filter(Boolean),
    };
    safeWriteJSON(KEYS.CUSTOM_PASSAGES, migrated);
    return migrated;
  }
  if (typeof raw === 'object' && Array.isArray(raw.passages)) {
    const normalized = raw.passages
      .map((item, idx) => normalizeCustomPassageEntry(item, idx))
      .filter(Boolean);
    if (raw.schemaVersion !== 2) {
      const migrated = { schemaVersion: 2, passages: normalized };
      safeWriteJSON(KEYS.CUSTOM_PASSAGES, migrated);
      return migrated;
    }
    return { schemaVersion: 2, passages: normalized };
  }
  return { schemaVersion: 2, passages: [] };
}

function shouldUseIdbForPassages(passages) {
  if (!Array.isArray(passages)) return false;
  if (idbMemoryCache.passagesInIdb) return true;
  if (passages.length > PASSAGE_IDB_COUNT_THRESHOLD) return true;
  return estimateSerializedBytes({ schemaVersion: 2, passages }) > PASSAGE_IDB_BYTES_THRESHOLD;
}

function verifyIdbPassagesCopy(expected, actual) {
  if (!actual || typeof actual !== 'object') return false;
  if (actual.schemaVersion !== 2 || !Array.isArray(actual.passages)) return false;
  if (actual.passages.length !== expected.length) return false;
  if (expected.length === 0) return true;
  return (
    actual.passages[0]?.id === expected[0]?.id &&
    actual.passages[0]?.text === expected[0]?.text &&
    actual.passages[expected.length - 1]?.id === expected[expected.length - 1]?.id
  );
}

function dedupeCustomPassages(list) {
  const byId = new Map();
  for (const item of list) {
    const normalized = normalizeCustomPassageEntry(item);
    if (!normalized) continue;
    const prev = byId.get(normalized.id);
    if (!prev) {
      byId.set(normalized.id, normalized);
      continue;
    }
    const useIncoming = new Date(normalized.updatedAt || 0) >= new Date(prev.updatedAt || 0);
    const base = useIncoming ? normalized : prev;
    byId.set(normalized.id, {
      ...base,
      timesTyped: Math.max(prev.timesTyped || 0, normalized.timesTyped || 0),
      bestWpm: Math.max(prev.bestWpm || 0, normalized.bestWpm || 0),
      bestAccuracy: Math.max(prev.bestAccuracy || 0, normalized.bestAccuracy || 0),
      favorite: Boolean(prev.favorite || normalized.favorite),
    });
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
  );
}

async function persistPassagesSmartAsync(passagesList) {
  const normalized = dedupeCustomPassages(Array.isArray(passagesList) ? passagesList : []);
  idbMemoryCache.passages = normalized;

  if (!shouldUseIdbForPassages(normalized)) {
    safeWriteJSON(KEYS.CUSTOM_PASSAGES, { schemaVersion: 2, passages: normalized });
    return { source: 'localStorage', migrated: false, passages: normalized };
  }

  const idbAvailable = await idbStore.isAvailable();
  if (idbAvailable) {
    const payload = { schemaVersion: 2, passages: normalized };
    const wrote = await idbStore.set(IDB_COLLECTIONS.CUSTOM_PASSAGES, payload);
    const verified = wrote ? await idbStore.get(IDB_COLLECTIONS.CUSTOM_PASSAGES) : null;
    if (verifyIdbPassagesCopy(normalized, verified)) {
      const hadLocal = hasLocalStorageKey(KEYS.CUSTOM_PASSAGES);
      idbMemoryCache.passagesInIdb = true;
      safeRemoveKey(KEYS.CUSTOM_PASSAGES);
      return { source: 'idb', migrated: hadLocal, passages: normalized };
    }
  }

  // Fallback to localStorage if IndexedDB is unavailable or verification failed
  idbMemoryCache.passagesInIdb = false;
  safeWriteJSON(KEYS.CUSTOM_PASSAGES, { schemaVersion: 2, passages: normalized });
  return { source: 'localStorage', migrated: false, passages: normalized };
}

export function getCustomPassages() {
  if (Array.isArray(idbMemoryCache.passages)) {
    return idbMemoryCache.passages;
  }
  return getCustomPassagesData().passages;
}

export function saveCustomPassagesList(passages) {
  const normalized = Array.isArray(passages) ? passages : [];
  idbMemoryCache.passages = normalized;
  if (!shouldUseIdbForPassages(normalized)) {
    safeWriteJSON(KEYS.CUSTOM_PASSAGES, { schemaVersion: 2, passages: normalized });
    return normalized;
  }
  if (!idbMemoryCache.passagesInIdb) {
    safeWriteJSON(KEYS.CUSTOM_PASSAGES, { schemaVersion: 2, passages: normalized });
  }
  void persistPassagesSmartAsync(normalized);
  return normalized;
}

export async function hydrateCustomPassagesFromIdb() {
  const localList = getCustomPassagesData().passages;
  const idbAvailable = await idbStore.isAvailable();

  if (!idbAvailable) {
    idbMemoryCache.passages = localList;
    idbMemoryCache.passagesInIdb = false;
    return { passages: localList, migrated: false, source: 'localStorage' };
  }

  const idbRaw = await idbStore.get(IDB_COLLECTIONS.CUSTOM_PASSAGES);
  const idbList = Array.isArray(idbRaw?.passages)
    ? idbRaw.passages.map((item, idx) => normalizeCustomPassageEntry(item, idx)).filter(Boolean)
    : Array.isArray(idbRaw)
      ? idbRaw.map((item, idx) => normalizeCustomPassageEntry(item, idx)).filter(Boolean)
      : null;

  const hasIdb = Array.isArray(idbList);
  const combined = hasIdb ? dedupeCustomPassages([...localList, ...idbList]) : localList;

  if (hasIdb) {
    idbMemoryCache.passagesInIdb = true;
  }

  if (hasIdb || shouldUseIdbForPassages(combined)) {
    return persistPassagesSmartAsync(combined);
  }

  idbMemoryCache.passages = combined;
  idbMemoryCache.passagesInIdb = false;
  return { passages: combined, migrated: false, source: 'localStorage' };
}

export async function getCustomPassagesAsync() {
  const res = await hydrateCustomPassagesFromIdb();
  return res.passages;
}

export async function saveCustomPassagesListAsync(passages) {
  const res = await persistPassagesSmartAsync(passages);
  return res.passages;
}

export function upsertCustomPassage(passage) {
  const list = getCustomPassages();
  const normalized = normalizeCustomPassageEntry(passage);
  if (!normalized) return list;
  const existsIdx = list.findIndex((p) => p.id === normalized.id);
  const next =
    existsIdx >= 0
      ? list.map((p, idx) => (idx === existsIdx ? { ...p, ...normalized, updatedAt: new Date().toISOString() } : p))
      : [normalized, ...list];
  return saveCustomPassagesList(next);
}

export async function upsertCustomPassageAsync(passage) {
  const list = await getCustomPassagesAsync();
  const normalized = normalizeCustomPassageEntry(passage);
  if (!normalized) return list;
  const existsIdx = list.findIndex((p) => p.id === normalized.id);
  const next =
    existsIdx >= 0
      ? list.map((p, idx) => (idx === existsIdx ? { ...p, ...normalized, updatedAt: new Date().toISOString() } : p))
      : [normalized, ...list];
  return saveCustomPassagesListAsync(next);
}

export function deleteCustomPassage(id) {
  const list = getCustomPassages();
  return saveCustomPassagesList(list.filter((p) => p.id !== id));
}

export async function deleteCustomPassageAsync(id) {
  const list = await getCustomPassagesAsync();
  return saveCustomPassagesListAsync(list.filter((p) => p.id !== id));
}

export function recordCustomPassageRun(id, { wpm = 0, accuracy = 0 }) {
  const list = getCustomPassages();
  const next = list.map((p) =>
    p.id === id
      ? {
          ...p,
          timesTyped: (p.timesTyped || 0) + 1,
          bestWpm: Math.max(p.bestWpm || 0, wpm),
          bestAccuracy: Math.max(p.bestAccuracy || 0, accuracy),
          updatedAt: new Date().toISOString(),
        }
      : p
  );
  return saveCustomPassagesList(next);
}

export async function recordCustomPassageRunAsync(id, { wpm = 0, accuracy = 0 }) {
  const list = await getCustomPassagesAsync();
  const next = list.map((p) =>
    p.id === id
      ? {
          ...p,
          timesTyped: (p.timesTyped || 0) + 1,
          bestWpm: Math.max(p.bestWpm || 0, wpm),
          bestAccuracy: Math.max(p.bestAccuracy || 0, accuracy),
          updatedAt: new Date().toISOString(),
        }
      : p
  );
  return saveCustomPassagesListAsync(next);
}

export async function hydrateStorageFromIdb() {
  const [sessionsRes, passagesRes] = await Promise.all([
    hydrateSessionsFromIdb(),
    hydrateCustomPassagesFromIdb(),
  ]);
  return {
    sessions: sessionsRes.sessions,
    sessionsSource: sessionsRes.source,
    sessionsMigrated: sessionsRes.migrated,
    passages: passagesRes.passages,
    passagesSource: passagesRes.source,
    passagesMigrated: passagesRes.migrated,
  };
}

export function estimateLocalStorageBytes() {
  try {
    let totalChars = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const v = localStorage.getItem(k) || '';
      totalChars += k.length + v.length;
    }
    // UTF-16 chars take ~2 bytes in browser localStorage quota calculations
    return totalChars * 2;
  } catch {
    return 0;
  }
}

export async function getStorageSummaryAsync() {
  const localStorageBytes = estimateLocalStorageBytes();
  const idbAvailable = await idbStore.isAvailable();
  const idbAll = idbAvailable ? await idbStore.getAll() : {};
  const idbBytes = idbAvailable ? await idbStore.estimateBytes() : 0;
  return {
    localStorageBytes,
    idbBytes,
    totalBytes: localStorageBytes + idbBytes,
    idbAvailable,
    sessionsInIdb: Array.isArray(idbAll[IDB_COLLECTIONS.SESSIONS]),
    passagesInIdb: Boolean(
      idbAll[IDB_COLLECTIONS.CUSTOM_PASSAGES] &&
        Array.isArray(idbAll[IDB_COLLECTIONS.CUSTOM_PASSAGES].passages)
    ),
  };
}

export function listAllKeyPilotLocalStorageKeys() {
  const keys = new Set(Object.values(KEYS));
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('keypilot_')) {
        keys.add(k);
      }
    }
  } catch {
    // Ignore storage iteration errors
  }
  return Array.from(keys);
}

export async function clearAllKeyPilotData({ preserveTheme = true } = {}) {
  const keys = listAllKeyPilotLocalStorageKeys();
  for (const key of keys) {
    if (preserveTheme && key === KEYS.THEME) continue;
    safeRemoveKey(key);
  }
  await idbStore.clear();
  _resetStorageMemoryCacheForTests();
}

export function getAdaptiveProgress() {
  const data = safeReadJSON(KEYS.ADAPTIVE_PROGRESS, {});
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export function saveAdaptiveDrillResult({ targetKeys = [], sessionKeyAttempts = {}, wpm, accuracy }) {
  const prev = getAdaptiveProgress();
  const timestamp = new Date().toISOString();
  const next = { ...prev };

  for (const key of targetKeys) {
    const attempt = sessionKeyAttempts[key];
    const keyAcc = attempt && attempt.total > 0
      ? Math.round((attempt.correct / attempt.total) * 1000) / 10
      : accuracy;
    const prevEntry = prev[key] || { drillsCompleted: 0, lastAccuracy: null, mastered: false };
    next[key] = {
      drillsCompleted: prevEntry.drillsCompleted + 1,
      lastAccuracy: keyAcc,
      bestAccuracy: Math.max(prevEntry.bestAccuracy || 0, keyAcc),
      lastWpm: wpm,
      mastered: prevEntry.mastered || keyAcc >= 95,
      updatedAt: timestamp,
    };
  }

  const history = Array.isArray(prev._history) ? prev._history : [];
  next._history = [
    { targetKeys, wpm, accuracy, timestamp },
    ...history,
  ].slice(0, 50);

  safeWriteJSON(KEYS.ADAPTIVE_PROGRESS, next);
  return next;
}

const LESSON_TO_STAGE_MAP = {
  'home-row-1': 'stage-002',
  'home-row-2': 'stage-005',
  'home-row-3': 'stage-009',
  'home-row-4': 'stage-014',
  'home-row-5': 'stage-019',
  'home-row-6': 'stage-023',
  'top-row-1': 'stage-024',
  'top-row-2': 'stage-027',
  'top-row-3': 'stage-034',
  'top-row-4': 'stage-037',
  'top-row-5': 'stage-040',
  'top-row-6': 'stage-046',
  'bottom-row-1': 'stage-047',
  'bottom-row-2': 'stage-050',
  'bottom-row-3': 'stage-053',
  'bottom-row-4': 'stage-059',
  'bottom-row-5': 'stage-064',
  'bottom-row-6': 'stage-067',
  'number-row-1': 'stage-251',
  'number-row-2': 'stage-254',
  'number-row-3': 'stage-257',
  'number-row-4': 'stage-260',
  'number-row-5': 'stage-263',
  'number-row-6': 'stage-290',
  'symbols-1': 'stage-291',
  'symbols-2': 'stage-294',
  'symbols-3': 'stage-297',
  'symbols-4': 'stage-315',
  'symbols-5': 'stage-330',
  'symbols-6': 'stage-340',
};

export function getStageProgress() {
  const existing = safeReadJSON(KEYS.STAGE_PROGRESS, {});
  const progress = existing && typeof existing === 'object' && !Array.isArray(existing) ? { ...existing } : {};
  const lessons = getLessonsProgress();
  let migrated = false;

  for (const [lessonId, stageId] of Object.entries(LESSON_TO_STAGE_MAP)) {
    const lProg = lessons[lessonId];
    if (lProg?.completed && !progress[stageId]) {
      progress[stageId] = {
        stageId,
        completed: true,
        bestWpm: lProg.bestWpm || 0,
        bestAccuracy: lProg.bestAccuracy || 0,
        bestScore: 1500,
        stars: 3,
        migratedFromLesson: lessonId,
        completedAt: lProg.completedAt || new Date().toISOString(),
      };
      migrated = true;
    }
  }

  if (migrated) {
    safeWriteJSON(KEYS.STAGE_PROGRESS, progress);
  }
  return progress;
}

export function getStageAttempts() {
  const data = safeReadJSON(KEYS.STAGE_ATTEMPTS, {});
  return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
}

export function getStageUnlocks() {
  const data = safeReadJSON(KEYS.STAGE_UNLOCKS, {});
  return data && typeof data === 'object' && !Array.isArray(data) ? data : { 'stage-001': true };
}

export function getCurriculumMeta() {
  const raw = safeReadJSON(KEYS.CURRICULUM_META, null);
  return raw ? normalizeCurriculumMeta(raw) : { ...DEFAULT_CURRICULUM_META, curriculumVersion: 1, legacyStagesPreserved: [] };
}

export function saveCurriculumMeta(meta) {
  const safe = normalizeCurriculumMeta(meta);
  safeWriteJSON(KEYS.CURRICULUM_META, safe);
  return safe;
}

export function ensureCurriculumMigrated() {
  const rawMeta = safeReadJSON(KEYS.CURRICULUM_META, null);
  const stageProgress = getStageProgress();
  const stageUnlocks = getStageUnlocks();
  const res = migrateLegacyCurriculumState({
    stageProgress,
    stageUnlocks,
    curriculumMeta: rawMeta,
  });

  if (res.migrated) {
    safeWriteJSON(KEYS.STAGE_PROGRESS, res.stageProgress);
    safeWriteJSON(KEYS.STAGE_UNLOCKS, res.stageUnlocks);
    safeWriteJSON(KEYS.CURRICULUM_META, res.curriculumMeta);
  } else if (!rawMeta) {
    safeWriteJSON(KEYS.CURRICULUM_META, res.curriculumMeta);
  }

  return res;
}

export function saveStageAttemptAndProgress(stage, evaluation, metrics, attemptId = null, extra = {}) {
  const attemptsAll = getStageAttempts();
  const prevAttempts = attemptsAll[stage.id] || [];
  if (attemptId && prevAttempts.some((a) => a?.attemptId === attemptId)) {
    return {
      stageProgress: getStageProgress(),
      stageAttempts: attemptsAll,
      stageUnlocks: getStageUnlocks(),
    };
  }
  const timestamp = new Date().toISOString();

  const attemptEntry = {
    ...(attemptId ? { attemptId } : {}),
    wpm: metrics.wpm,
    accuracy: metrics.accuracy,
    score: evaluation.score,
    stars: evaluation.stars,
    passed: evaluation.passed,
    elapsedSeconds: metrics.elapsedSeconds,
    ...(Array.isArray(extra?.exerciseResults) ? { exerciseResults: extra.exerciseResults } : {}),
    timestamp,
  };

  const nextAttempts = {
    ...attemptsAll,
    [stage.id]: [attemptEntry, ...prevAttempts].slice(0, 20),
  };
  safeWriteJSON(KEYS.STAGE_ATTEMPTS, nextAttempts);

  let nextProgress = getStageProgress();
  let nextUnlocks = getStageUnlocks();

  if (evaluation.passed) {
    const prevProg = nextProgress[stage.id] || {};
    nextProgress = {
      ...nextProgress,
      [stage.id]: {
        stageId: stage.id,
        completed: true,
        bestWpm: Math.max(prevProg.bestWpm || 0, metrics.wpm),
        bestAccuracy: Math.max(prevProg.bestAccuracy || 0, metrics.accuracy),
        bestScore: Math.max(prevProg.bestScore || 0, evaluation.score),
        stars: Math.max(prevProg.stars || 0, evaluation.stars),
        masteredInV2: true,
        ...(prevProg.legacyCompleted ? { legacyCompleted: true } : {}),
        completedAt: timestamp,
      },
    };
    safeWriteJSON(KEYS.STAGE_PROGRESS, nextProgress);

    const nextStageNum = stage.stageNumber + 1;
    if (nextStageNum <= TOTAL_CURRICULUM_STAGES) {
      const nextStageId = `stage-${String(nextStageNum).padStart(3, '0')}`;
      nextUnlocks = { ...nextUnlocks, [nextStageId]: true };
      safeWriteJSON(KEYS.STAGE_UNLOCKS, nextUnlocks);
    }
  }

  return {
    stageProgress: nextProgress,
    stageAttempts: nextAttempts,
    stageUnlocks: nextUnlocks,
  };
}

export function computeTodayStats(sessions) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaySessions = sessions.filter(
    (s) => typeof s.timestamp === 'string' && s.timestamp.slice(0, 10) === todayStr
  );
  const totalSeconds = todaySessions.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
  return {
    sessionsCount: todaySessions.length,
    minutesPracticed: Math.round((totalSeconds / 60) * 10) / 10,
  };
}

export function computeTotalPracticeMinutes(sessions) {
  const totalSeconds = sessions.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
  return Math.round((totalSeconds / 60) * 10) / 10;
}

export function computeStreakDays(sessions) {
  if (!sessions.length) return 0;
  const daySet = new Set(
    sessions
      .map((s) => (typeof s.timestamp === 'string' ? s.timestamp.slice(0, 10) : null))
      .filter(Boolean)
  );
  let streak = 0;
  const cursor = new Date();
  const todayKey = cursor.toISOString().slice(0, 10);
  if (!daySet.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (daySet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export const DEFAULT_SOUND_SETTINGS = {
  schemaVersion: 1,
  enabled: true,
  muted: false,
  focusSoundEnabled: true,
  ambientSoundEnabled: false,
  ambientSoundVolume: 0.25,
  masterVolume: 0.7,
  keyboardVolume: 0.5,
  uiVolume: 0.6,
  rewardVolume: 0.8,
  style: 'soft',
};

export function getGamificationProfile() {
  const data = safeReadJSON(KEYS.GAMIFICATION_PROFILE, null);
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return {
      schemaVersion: 1,
      xp: typeof data.xp === 'number' ? data.xp : 0,
      awardedSources: data.awardedSources && typeof data.awardedSources === 'object' ? data.awardedSources : {},
      flags: data.flags && typeof data.flags === 'object' ? data.flags : {},
    };
  }
  return { schemaVersion: 1, xp: 0, awardedSources: {}, flags: {} };
}

export function saveGamificationProfile(profile) {
  safeWriteJSON(KEYS.GAMIFICATION_PROFILE, { ...profile, schemaVersion: 1 });
  return profile;
}

export function getXpTransactions() {
  const list = safeReadJSON(KEYS.XP_TRANSACTIONS, []);
  return Array.isArray(list) ? list : [];
}

export function appendXpTransaction(tx) {
  const list = getXpTransactions();
  const next = [tx, ...list].slice(0, 200);
  safeWriteJSON(KEYS.XP_TRANSACTIONS, next);
  return next;
}

export function getAchievementsState() {
  const data = safeReadJSON(KEYS.ACHIEVEMENTS, null);
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return {
      schemaVersion: 1,
      unlocked: data.unlocked && typeof data.unlocked === 'object' ? data.unlocked : {},
    };
  }
  return { schemaVersion: 1, unlocked: {} };
}

export function saveAchievementsState(state) {
  safeWriteJSON(KEYS.ACHIEVEMENTS, { ...state, schemaVersion: 1 });
  return state;
}

export function getDailyMissionsState() {
  const data = safeReadJSON(KEYS.DAILY_MISSIONS, null);
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return {
      schemaVersion: 1,
      dateKey: data.dateKey || null,
      missions: Array.isArray(data.missions) ? data.missions : [],
      history: Array.isArray(data.history) ? data.history : [],
    };
  }
  return { schemaVersion: 1, dateKey: null, missions: [], history: [] };
}

export function saveDailyMissionsState(state) {
  safeWriteJSON(KEYS.DAILY_MISSIONS, { ...state, schemaVersion: 1 });
  return state;
}

export function getInventoryState() {
  const data = safeReadJSON(KEYS.INVENTORY, null);
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return {
      schemaVersion: 1,
      equippedTitleId: data.equippedTitleId || 'title-cadet',
      equippedItemId: data.equippedItemId || 'item-wing-badge',
    };
  }
  return { schemaVersion: 1, equippedTitleId: 'title-cadet', equippedItemId: 'item-wing-badge' };
}

export function saveInventoryState(state) {
  safeWriteJSON(KEYS.INVENTORY, { ...state, schemaVersion: 1 });
  return state;
}

export function getSoundSettings() {
  const data = safeReadJSON(KEYS.SOUND_SETTINGS, {});
  return { ...DEFAULT_SOUND_SETTINGS, ...(data && typeof data === 'object' ? data : {}) };
}

export function saveSoundSettings(partial) {
  const next = { ...getSoundSettings(), ...partial };
  safeWriteJSON(KEYS.SOUND_SETTINGS, next);
  return next;
}

export function getMistakeHistory() {
  const list = safeReadJSON(KEYS.MISTAKE_HISTORY, []);
  return Array.isArray(list) ? list : [];
}

export function appendMistakeRecord(mistake) {
  const list = getMistakeHistory();
  const next = [mistake, ...list].slice(0, 300);
  safeWriteJSON(KEYS.MISTAKE_HISTORY, next);
  return next;
}

export function appendMistakeRecordsBatch(mistakes) {
  if (!Array.isArray(mistakes) || mistakes.length === 0) return getMistakeHistory();
  const list = getMistakeHistory();
  const reversed = [...mistakes].reverse();
  const next = [...reversed, ...list].slice(0, 300);
  safeWriteJSON(KEYS.MISTAKE_HISTORY, next);
  return next;
}

export function clearMistakeHistory() {
  safeWriteJSON(KEYS.MISTAKE_HISTORY, []);
  return [];
}

export function getGameHistory() {
  const list = safeReadJSON(KEYS.GAME_HISTORY, []);
  return Array.isArray(list) ? list : [];
}

export function saveGameRun(run) {
  const list = getGameHistory();
  if (run?.id && list.some((r) => r?.id === run.id)) {
    return list;
  }
  const next = [run, ...list].slice(0, 200);
  safeWriteJSON(KEYS.GAME_HISTORY, next);
  return next;
}

export function getGameProgress() {
  const raw = safeReadJSON(KEYS.GAME_PROGRESS, null);
  return raw ? normalizeGameProgress(raw) : { ...DEFAULT_GAME_PROGRESS, unlockedChallenges: {}, weeklyGoals: {}, dailyCompletedDates: {} };
}

export function saveGameProgress(nextState) {
  const safe = normalizeGameProgress(nextState);
  safeWriteJSON(KEYS.GAME_PROGRESS, safe);
  return safe;
}

export function getTimingStats() {
  const raw = safeReadJSON(KEYS.TIMING_STATS, null);
  if (!raw) return createEmptyTimingStats();
  return normalizeTimingStatsShape(raw);
}

export function recordTimingSessionStats(sessionSummary) {
  const current = getTimingStats();
  const next = aggregateTimingIntoStore(current, sessionSummary);
  safeWriteJSON(KEYS.TIMING_STATS, next);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('kp-timing-updated'));
  }
  return next;
}

export function clearTimingStats() {
  const empty = createEmptyTimingStats();
  safeRemoveKey(KEYS.TIMING_STATS);
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('kp-timing-updated'));
  }
  return empty;
}

export function getLastResult() {
  const raw = safeReadJSON(KEYS.LAST_RESULT, null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.payload && typeof raw.payload === 'object' && raw.payload.context) {
    return raw.payload;
  }
  return raw.context ? raw : null;
}

export function saveLastResult(payload) {
  if (!payload || typeof payload !== 'object') return null;
  const wrapped = {
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    payload,
  };
  safeWriteJSON(KEYS.LAST_RESULT, wrapped);
  return payload;
}

export function clearLastResult() {
  safeRemoveKey(KEYS.LAST_RESULT);
  return null;
}

export function hasSeenQuickTestIntro(sessions = []) {
  try {
    if (localStorage.getItem(KEYS.QUICK_TEST_INTRO_SEEN) === '1') return true;
  } catch {
    // Ignore storage errors
  }
  if (Array.isArray(sessions) && sessions.some((s) => s?.type === 'quick-test' || !s?.type)) {
    return true;
  }
  return false;
}

export function markQuickTestIntroSeen() {
  try {
    localStorage.setItem(KEYS.QUICK_TEST_INTRO_SEEN, '1');
  } catch {
    // Ignore storage errors
  }
  return true;
}

export function getAnimalRankState() {
  const raw = safeReadJSON(KEYS.ANIMAL_RANK, null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_ANIMAL_RANK_STATE };
  }
  return {
    ...DEFAULT_ANIMAL_RANK_STATE,
    ...raw,
    history: Array.isArray(raw.history) ? raw.history : [],
  };
}

export function saveAnimalRankState(nextState) {
  const safe = {
    ...DEFAULT_ANIMAL_RANK_STATE,
    ...(nextState && typeof nextState === 'object' ? nextState : {}),
  };
  safeWriteJSON(KEYS.ANIMAL_RANK, safe);
  return safe;
}

export function getMonthlyBadgesState() {
  const raw = safeReadJSON(KEYS.MONTHLY_BADGES, null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_MONTHLY_BADGES_STATE, earnedByMonth: {} };
  }
  return {
    ...DEFAULT_MONTHLY_BADGES_STATE,
    ...raw,
    earnedByMonth:
      raw.earnedByMonth && typeof raw.earnedByMonth === 'object' && !Array.isArray(raw.earnedByMonth)
        ? raw.earnedByMonth
        : {},
  };
}

export function saveMonthlyBadgesState(nextState) {
  const safe = {
    ...DEFAULT_MONTHLY_BADGES_STATE,
    ...(nextState && typeof nextState === 'object' ? nextState : {}),
  };
  safeWriteJSON(KEYS.MONTHLY_BADGES, safe);
  return safe;
}

export function getRevisionSchedule() {
  const raw = safeReadJSON(KEYS.REVISION_SCHEDULE, null);
  if (!raw) return { ...DEFAULT_REVISION_SCHEDULE, items: {} };
  return normalizeRevisionSchedule(raw);
}

export function saveRevisionSchedule(nextSchedule) {
  const normalized = normalizeRevisionSchedule(nextSchedule);
  safeWriteJSON(KEYS.REVISION_SCHEDULE, normalized);
  return normalized;
}

export function recordRevisionDrillOutcome({ targets = [], accuracy = 90, passed = true, nowMs = Date.now() } = {}) {
  const cur = getRevisionSchedule();
  const next = recordRevisionOutcome(cur, { targets, accuracy, passed, nowMs });
  return saveRevisionSchedule(next);
}

export { KEYS };
