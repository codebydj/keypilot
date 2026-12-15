import { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import {
  getSessions,
  saveSession,
  hydrateStorageFromIdb,
  getSettings,
  saveSettings,
  getKeyStats,
  getKeyboardStats,
  recordKeyboardAttempt,
  clearKeyboardStats,
  getGamification,
  getLessonsProgress,
  saveLessonProgress,
  getAdaptiveProgress,
  saveAdaptiveDrillResult,
  getStageProgress,
  getStageAttempts,
  getStageUnlocks,
  saveStageAttemptAndProgress,
  computeTodayStats,
  computeTotalPracticeMinutes,
  computeStreakDays,
} from '../utils/storage';

const AppContext = createContext(null);

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', path: '/' },
  { id: 'quick-test', label: 'Quick Test', path: '/quick-test' },
  { id: 'lessons', label: 'Lessons', path: '/lessons' },
  { id: 'passages', label: 'Passages', path: '/passages' },
  { id: 'keyboard', label: 'Keyboard', path: '/keyboard' },
  { id: 'weak-keys', label: 'Weak Keys', path: '/weak-keys' },
  { id: 'analytics', label: 'Analytics', path: '/analytics' },
  { id: 'achievements', label: 'Achievements', path: '/achievements' },
  { id: 'daily-missions', label: 'Missions', path: '/daily-missions' },
  { id: 'inventory', label: 'Inventory', path: '/inventory' },
  { id: 'games', label: 'Games', path: '/games' },
  { id: 'settings', label: 'Settings', path: '/settings' },
];

export function AppProvider({ children }) {
  const [sessions, setSessions] = useState(() => getSessions());
  const [settings, setSettings] = useState(() => getSettings());
  const [keyStats, setKeyStats] = useState(() => getKeyStats());
  const [keyboardStats, setKeyboardStats] = useState(() => getKeyboardStats());
  const [gamification, setGamification] = useState(() => getGamification());
  const [lessonsProgress, setLessonsProgress] = useState(() => getLessonsProgress());
  const [adaptiveProgress, setAdaptiveProgress] = useState(() => getAdaptiveProgress());
  const [stageProgress, setStageProgress] = useState(() => getStageProgress());
  const [stageAttempts, setStageAttempts] = useState(() => getStageAttempts());
  const [stageUnlocks, setStageUnlocks] = useState(() => getStageUnlocks());
  const [lastRecordedSession, setLastRecordedSession] = useState(null);

  useEffect(() => {
    let active = true;
    hydrateStorageFromIdb().then((res) => {
      if (active && Array.isArray(res?.sessions)) {
        setSessions(res.sessions);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const recordSession = useCallback((session) => {
    const updated = saveSession(session);
    setSessions(updated);
    setLastRecordedSession(session);
    return updated;
  }, []);

  const recordLessonCompletion = useCallback((lesson, result) => {
    const updatedProgress = saveLessonProgress(lesson.id, result);
    setLessonsProgress(updatedProgress);

    const updatedSessions = saveSession({
      id: `lesson_${Date.now()}`,
      type: 'lesson',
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
  }, []);

  const updateSettings = useCallback((partial) => {
    const next = saveSettings(partial);
    setSettings(next);
    return next;
  }, []);

  const recordKeyAttempt = useCallback((expectedChar, isCorrect) => {
    const updated = recordKeyboardAttempt(expectedChar, isCorrect);
    setKeyboardStats(updated);
    return updated;
  }, []);

  const resetKeyboardStats = useCallback(() => {
    const cleared = clearKeyboardStats();
    setKeyboardStats(cleared);
    return cleared;
  }, []);

  const recordAdaptiveDrill = useCallback((payload) => {
    const nextAdaptive = saveAdaptiveDrillResult(payload);
    setAdaptiveProgress(nextAdaptive);
    return nextAdaptive;
  }, []);

  const recordStageResult = useCallback((stage, evaluation, metrics) => {
    const res = saveStageAttemptAndProgress(stage, evaluation, metrics);
    setStageProgress(res.stageProgress);
    setStageAttempts(res.stageAttempts);
    setStageUnlocks(res.stageUnlocks);

    const updatedSessions = saveSession({
      id: `stage_${Date.now()}`,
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
  }, []);

  const refreshFromStorage = useCallback(() => {
    setSessions(getSessions());
    setSettings(getSettings());
    setKeyStats(getKeyStats());
    setKeyboardStats(getKeyboardStats());
    setGamification(getGamification());
    setLessonsProgress(getLessonsProgress());
    setAdaptiveProgress(getAdaptiveProgress());
    setStageProgress(getStageProgress());
    setStageAttempts(getStageAttempts());
    setStageUnlocks(getStageUnlocks());
  }, []);

  const refreshFromStorageAsync = useCallback(async () => {
    const hydrated = await hydrateStorageFromIdb();
    setSessions(hydrated.sessions);
    setSettings(getSettings());
    setKeyStats(getKeyStats());
    setKeyboardStats(getKeyboardStats());
    setGamification(getGamification());
    setLessonsProgress(getLessonsProgress());
    setAdaptiveProgress(getAdaptiveProgress());
    setStageProgress(getStageProgress());
    setStageAttempts(getStageAttempts());
    setStageUnlocks(getStageUnlocks());
    return hydrated;
  }, []);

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

    return {
      totalSessions,
      latestWpm,
      avgWpm,
      bestWpm,
      avgAccuracy,
      todaySessions: today.sessionsCount,
      todayMinutes: today.minutesPracticed,
      totalPracticeMinutes,
      streakDays,
    };
  }, [sessions]);

  return (
    <AppContext.Provider
      value={{
        sessions,
        settings,
        keyStats,
        keyboardStats,
        gamification,
        lessonsProgress,
        adaptiveProgress,
        stageProgress,
        stageAttempts,
        stageUnlocks,
        summary,
        lastRecordedSession,
        recordSession,
        recordLessonCompletion,
        recordAdaptiveDrill,
        recordStageResult,
        recordKeyAttempt,
        resetKeyboardStats,
        updateSettings,
        refreshFromStorage,
        refreshFromStorageAsync,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
