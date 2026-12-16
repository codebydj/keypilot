import { createContext, useContext, useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  getSessions,
  saveSession,
  hydrateStorageFromIdb,
  getSettings,
  saveSettings,
  getKeyStats,
  getKeyboardStats,
  getTimingStats,
  recordKeyboardAttemptsBatch,
  clearKeyboardStats,
  clearTimingStats,
  getGamification,
  getLessonsProgress,
  saveLessonProgress,
  getAdaptiveProgress,
  saveAdaptiveDrillResult,
  getStageProgress,
  getStageAttempts,
  getStageUnlocks,
  ensureCurriculumMigrated,
  saveStageAttemptAndProgress,
  computeTodayStats,
  computeTotalPracticeMinutes,
  computeStreakDays,
  getAnimalRankState,
  saveAnimalRankState,
  getRevisionSchedule,
  saveRevisionSchedule,
  recordRevisionDrillOutcome,
} from '../utils/storage';
import { analyzeKeyboardStats } from '../utils/adaptiveEngine';
import { syncRevisionQueueFromAnalysis } from '../utils/revisionScheduler';
import { reconcileAnimalRankState } from '../utils/animalRank';
import { normalizeKeyForStats } from '../utils/keyboardMetrics';
import { registerPreFlushHook } from '../utils/deferredPersistence';
import { resolveDensityMode } from '../utils/uiDensity';
import { computeDeviceBestSpeeds, detectDevicePlatform } from '../utils/typingMetrics';

import { ALL_ROUTE_META } from '../data/navigation';

const AppContext = createContext(null);

export const NAV_ITEMS = ALL_ROUTE_META;

export function AppProvider({ children }) {
  const [sessions, setSessions] = useState(() => getSessions());
  const [settings, setSettings] = useState(() => getSettings());
  const [keyStats, setKeyStats] = useState(() => getKeyStats());
  const [keyboardStats, setKeyboardStats] = useState(() => getKeyboardStats());
  const [gamification, setGamification] = useState(() => getGamification());
  const [lessonsProgress, setLessonsProgress] = useState(() => getLessonsProgress());
  const [adaptiveProgress, setAdaptiveProgress] = useState(() => getAdaptiveProgress());
  const [stageProgress, setStageProgress] = useState(() => ensureCurriculumMigrated().stageProgress);
  const [stageAttempts, setStageAttempts] = useState(() => getStageAttempts());
  const [stageUnlocks, setStageUnlocks] = useState(() => getStageUnlocks());
  const [timingStats, setTimingStats] = useState(() => getTimingStats());
  const [animalRankState, setAnimalRankState] = useState(() => getAnimalRankState());
  const [revisionSchedule, setRevisionSchedule] = useState(() => getRevisionSchedule());
  const [lastRecordedSession, setLastRecordedSession] = useState(null);
  const [isFocusMode, setIsFocusMode] = useState(false);

  const pendingKeyStatsRef = useRef({});
  const keyboardStatsRef = useRef(keyboardStats);
  keyboardStatsRef.current = keyboardStats;

  const flushPendingKeyStatsSync = useCallback(() => {
    const batch = pendingKeyStatsRef.current;
    const keys = Object.keys(batch);
    if (keys.length === 0) return keyboardStatsRef.current;
    pendingKeyStatsRef.current = {};
    const updated = recordKeyboardAttemptsBatch(batch);
    keyboardStatsRef.current = updated;
    setKeyboardStats(updated);
    return updated;
  }, []);

  const getKeyboardStatsSnapshot = useCallback(() => {
    const batch = pendingKeyStatsRef.current;
    const keys = Object.keys(batch);
    if (keys.length === 0) return keyboardStatsRef.current;
    const snapshot = { ...keyboardStatsRef.current };
    for (const key of keys) {
      const delta = batch[key];
      const prev = snapshot[key] || { total: 0, correct: 0, incorrect: 0, accuracy: 100, lastPracticedAt: null };
      const total = prev.total + delta.total;
      const correct = prev.correct + delta.correct;
      const incorrect = prev.incorrect + delta.incorrect;
      snapshot[key] = {
        total,
        correct,
        incorrect,
        accuracy: total > 0 ? Math.round((correct / total) * 1000) / 10 : 100,
        lastPracticedAt: delta.lastPracticedAt,
      };
    }
    return snapshot;
  }, []);

  useEffect(() => {
    const unregister = registerPreFlushHook(flushPendingKeyStatsSync);
    return unregister;
  }, [flushPendingKeyStatsSync]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.focusMode = isFocusMode ? 'true' : 'false';
    }
    if (!isFocusMode) {
      flushPendingKeyStatsSync();
    }
  }, [isFocusMode, flushPendingKeyStatsSync]);

  useEffect(() => {
    let active = true;
    hydrateStorageFromIdb().then((res) => {
      if (active && Array.isArray(res?.sessions)) {
        setSessions(res.sessions);
      }
    });
    const onTimingUpdated = () => {
      if (active) setTimingStats(getTimingStats());
    };
    window.addEventListener('kp-timing-updated', onTimingUpdated);
    return () => {
      active = false;
      window.removeEventListener('kp-timing-updated', onTimingUpdated);
    };
  }, []);

  // Apply UI density token attribute cleanly based on settings.density and viewport height
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return undefined;
    const apply = () => {
      const resolved = resolveDensityMode(settings.density, window.innerHeight);
      document.documentElement.dataset.density = resolved;
    };
    apply();
    window.addEventListener('resize', apply, { passive: true });
    return () => window.removeEventListener('resize', apply);
  }, [settings.density]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.artwork = settings.artworkLevel || 'full';
  }, [settings.artworkLevel]);

  const recordSession = useCallback((session) => {
    flushPendingKeyStatsSync();
    const enriched = {
      deviceType: session?.deviceType || detectDevicePlatform(),
      ...session,
    };
    const updated = saveSession(enriched);
    setSessions(updated);
    setLastRecordedSession(enriched);
    return updated;
  }, [flushPendingKeyStatsSync]);

  const recordLessonCompletion = useCallback((lesson, result) => {
    flushPendingKeyStatsSync();
    const updatedProgress = saveLessonProgress(lesson.id, result);
    setLessonsProgress(updatedProgress);

    const updatedSessions = saveSession({
      id: `lesson_${Date.now()}`,
      type: 'lesson',
      deviceType: detectDevicePlatform(),
      lessonId: lesson.id,
      timestamp: new Date().toISOString(),
      passageId: lesson.id,
      passageTitle: lesson.title,
      mode: 'Lesson',
      wpm: result.wpm,
      cpm: result.cpm,
      accuracy: result.accuracy,
      errorPercentage: result.errorPercentage,
      correctChars: result.correctChars,
      correctKeystrokes: result.correctKeystrokes,
      incorrectKeystrokes: result.incorrectKeystrokes,
      totalKeystrokes: result.totalKeystrokes,
      durationSeconds: Math.max(1, Math.round(result.elapsedSeconds)),
    });
    setSessions(updatedSessions);
    return updatedProgress;
  }, [flushPendingKeyStatsSync]);

  const updateSettings = useCallback((partial) => {
    const next = saveSettings(partial);
    setSettings(next);
    return next;
  }, []);

  const recordKeyAttempt = useCallback((expectedChar, isCorrect) => {
    const normalized = normalizeKeyForStats(expectedChar);
    if (!normalized) return;
    const prev = pendingKeyStatsRef.current[normalized] || { total: 0, correct: 0, incorrect: 0, lastPracticedAt: null };
    pendingKeyStatsRef.current[normalized] = {
      total: prev.total + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      incorrect: prev.incorrect + (isCorrect ? 0 : 1),
      lastPracticedAt: new Date().toISOString(),
    };
  }, []);

  const resetKeyboardStats = useCallback(() => {
    pendingKeyStatsRef.current = {};
    const cleared = clearKeyboardStats();
    keyboardStatsRef.current = cleared;
    setKeyboardStats(cleared);
    return cleared;
  }, []);

  const resetTimingStats = useCallback(() => {
    const cleared = clearTimingStats();
    setTimingStats(cleared);
    return cleared;
  }, []);

  const recordAdaptiveDrill = useCallback((payload) => {
    flushPendingKeyStatsSync();
    const nextAdaptive = saveAdaptiveDrillResult(payload);
    setAdaptiveProgress(nextAdaptive);
    const revTargets = [
      ...(Array.isArray(payload?.revisionTargets) ? payload.revisionTargets : []),
      ...(Array.isArray(payload?.targetKeys) ? payload.targetKeys : []),
      ...(Array.isArray(payload?.targetBigrams) ? payload.targetBigrams : []),
      ...(Array.isArray(payload?.targetTrigrams) ? payload.targetTrigrams : []),
    ];
    if (revTargets.length > 0) {
      const nextRev = recordRevisionDrillOutcome({
        targets: Array.from(new Set(revTargets)),
        accuracy: Number(payload?.accuracy) || 85,
        passed: Number(payload?.accuracy || 0) >= 85,
      });
      setRevisionSchedule(nextRev);
    }
    return nextAdaptive;
  }, [flushPendingKeyStatsSync]);

  const recordRevisionReview = useCallback((payload) => {
    const nextRev = recordRevisionDrillOutcome(payload);
    setRevisionSchedule(nextRev);
    return nextRev;
  }, []);

  const completeGuideStage = useCallback((stage) => {
    if (!stage) return null;
    const stableId = `guide_${stage.id}_${Date.now()}`;
    const res = saveStageAttemptAndProgress(
      stage,
      { passed: true, stars: 5, score: 100, metAccuracy: true, metSpeed: true, message: 'Guide completed!' },
      { wpm: 0, cpm: 0, accuracy: 100, errorPercentage: 0, correctChars: 0, correctKeystrokes: 0, incorrectKeystrokes: 0, totalKeystrokes: 0, elapsedSeconds: 0 },
      stableId
    );
    setStageProgress(res.stageProgress);
    setStageAttempts(res.stageAttempts);
    setStageUnlocks(res.stageUnlocks);
    return res;
  }, []);

  const recordStageResult = useCallback((stage, evaluation, metrics, sessionId = null, extra = {}) => {
    flushPendingKeyStatsSync();
    const stableId = sessionId || `stage_${stage.id}_${Date.now()}`;
    const res = saveStageAttemptAndProgress(stage, evaluation, metrics, stableId, extra);
    setStageProgress(res.stageProgress);
    setStageAttempts(res.stageAttempts);
    setStageUnlocks(res.stageUnlocks);

    const updatedSessions = saveSession({
      id: stableId,
      type: 'stage',
      stageId: stage.id,
      timestamp: new Date().toISOString(),
      passageId: stage.id,
      passageTitle: `Stage ${stage.stageNumber}: ${stage.title}`,
      mode: 'Academy',
      wpm: metrics.wpm,
      cpm: metrics.cpm,
      accuracy: metrics.accuracy,
      errorPercentage: metrics.errorPercentage,
      correctChars: metrics.correctChars,
      correctKeystrokes: metrics.correctKeystrokes,
      incorrectKeystrokes: metrics.incorrectKeystrokes,
      totalKeystrokes: metrics.totalKeystrokes,
      durationSeconds: Math.max(1, Math.round(metrics.elapsedSeconds)),
    });
    setSessions(updatedSessions);
    return res;
  }, [flushPendingKeyStatsSync]);

  const refreshFromStorage = useCallback(() => {
    pendingKeyStatsRef.current = {};
    setSessions(getSessions());
    setSettings(getSettings());
    setKeyStats(getKeyStats());
    setKeyboardStats(getKeyboardStats());
    setTimingStats(getTimingStats());
    setGamification(getGamification());
    setLessonsProgress(getLessonsProgress());
    setAdaptiveProgress(getAdaptiveProgress());
    const migrated = ensureCurriculumMigrated();
    setStageProgress(migrated.stageProgress);
    setStageAttempts(getStageAttempts());
    setStageUnlocks(migrated.stageUnlocks);
    setAnimalRankState(getAnimalRankState());
    setRevisionSchedule(getRevisionSchedule());
  }, []);

  const refreshFromStorageAsync = useCallback(async () => {
    const hydrated = await hydrateStorageFromIdb();
    setSessions(hydrated.sessions);
    setSettings(getSettings());
    setKeyStats(getKeyStats());
    setKeyboardStats(getKeyboardStats());
    setTimingStats(getTimingStats());
    setGamification(getGamification());
    setLessonsProgress(getLessonsProgress());
    setAdaptiveProgress(getAdaptiveProgress());
    const migratedAsync = ensureCurriculumMigrated();
    setStageProgress(migratedAsync.stageProgress);
    setStageAttempts(getStageAttempts());
    setStageUnlocks(migratedAsync.stageUnlocks);
    setAnimalRankState(getAnimalRankState());
    setRevisionSchedule(getRevisionSchedule());
    return hydrated;
  }, []);

  const animalRankReconcile = useMemo(
    () => reconcileAnimalRankState(sessions, animalRankState),
    [sessions, animalRankState]
  );

  useEffect(() => {
    const next = animalRankReconcile.state;
    if (
      next.highestRankId !== animalRankState.highestRankId ||
      next.highestWpm !== animalRankState.highestWpm
    ) {
      saveAnimalRankState(next);
      setAnimalRankState(next);
    }
  }, [animalRankReconcile, animalRankState]);

  useEffect(() => {
    const analysis = analyzeKeyboardStats(keyboardStats, adaptiveProgress, undefined, timingStats);
    setRevisionSchedule((prev) => {
      const next = syncRevisionQueueFromAnalysis(prev, analysis);
      if (next !== prev) {
        saveRevisionSchedule(next);
        return next;
      }
      return prev;
    });
  }, [keyboardStats, timingStats, adaptiveProgress]);

  const acknowledgeAnimalRankUpgrade = useCallback(() => {
    const rankId = animalRankReconcile.current?.rank?.id;
    if (!rankId) return;
    const next = saveAnimalRankState({
      ...animalRankReconcile.state,
      lastNotifiedRankId: rankId,
    });
    setAnimalRankState(next);
  }, [animalRankReconcile]);

  const summary = useMemo(() => {
    const totalSessions = sessions.length;
    const latestWpm = totalSessions ? sessions[0].wpm || 0 : 0;
    const avgWpm = totalSessions
      ? Math.round(sessions.reduce((acc, s) => acc + (s.wpm || 0), 0) / totalSessions)
      : 0;
    const bestWpm = totalSessions
      ? Math.max(...sessions.map((s) => s.wpm || 0))
      : 0;
    const avgAccuracy = totalSessions
      ? Math.round(
          (sessions.reduce((acc, s) => acc + (s.accuracy || 0), 0) / totalSessions) * 10
        ) / 10
      : 0;
    const today = computeTodayStats(sessions);
    const totalPracticeMinutes = computeTotalPracticeMinutes(sessions);
    const streakDays = computeStreakDays(sessions);
    const deviceSpeeds = computeDeviceBestSpeeds(sessions);

    return {
      totalSessions,
      latestWpm,
      avgWpm,
      bestWpm,
      desktopBestWpm: deviceSpeeds.desktopBestWpm,
      mobileBestWpm: deviceSpeeds.mobileBestWpm,
      desktopSessionsCount: deviceSpeeds.desktopCount,
      mobileSessionsCount: deviceSpeeds.mobileCount,
      avgAccuracy,
      todaySessions: today.sessionsCount,
      todayMinutes: today.minutesPracticed,
      totalPracticeMinutes,
      streakDays,
    };
  }, [sessions]);

  const contextValue = useMemo(
    () => ({
      sessions,
      settings,
      keyStats,
      keyboardStats,
      timingStats,
      gamification,
      lessonsProgress,
      adaptiveProgress,
      stageProgress,
      stageAttempts,
      stageUnlocks,
      animalRankState,
      animalRankStatus: animalRankReconcile,
      revisionSchedule,
      acknowledgeAnimalRankUpgrade,
      summary,
      lastRecordedSession,
      isFocusMode,
      setIsFocusMode,
      recordSession,
      recordLessonCompletion,
      recordAdaptiveDrill,
      recordRevisionReview,
      recordStageResult,
      completeGuideStage,
      recordKeyAttempt,
      flushPendingKeyStatsSync,
      getKeyboardStatsSnapshot,
      resetKeyboardStats,
      resetTimingStats,
      updateSettings,
      refreshFromStorage,
      refreshFromStorageAsync,
    }),
    [
      sessions,
      settings,
      keyStats,
      keyboardStats,
      timingStats,
      gamification,
      lessonsProgress,
      adaptiveProgress,
      stageProgress,
      stageAttempts,
      stageUnlocks,
      animalRankState,
      animalRankReconcile,
      revisionSchedule,
      acknowledgeAnimalRankUpgrade,
      summary,
      lastRecordedSession,
      isFocusMode,
      recordSession,
      recordLessonCompletion,
      recordAdaptiveDrill,
      recordRevisionReview,
      recordStageResult,
      completeGuideStage,
      recordKeyAttempt,
      flushPendingKeyStatsSync,
      getKeyboardStatsSnapshot,
      resetKeyboardStats,
      resetTimingStats,
      updateSettings,
      refreshFromStorage,
      refreshFromStorageAsync,
    ]
  );

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
