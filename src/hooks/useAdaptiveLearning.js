import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { analyzeKeyboardStats, computeSessionPerformanceSummary } from '../utils/adaptiveEngine';
import { getDueRevisionItems } from '../utils/revisionScheduler';
import { MIN_KEY_SAMPLE_SIZE } from '../data/adaptive/difficultyRules';

export function useAdaptiveLearning(minSample = MIN_KEY_SAMPLE_SIZE) {
  const {
    sessions,
    keyboardStats,
    adaptiveProgress,
    timingStats,
    revisionSchedule,
    recordAdaptiveDrill,
    recordRevisionReview,
    recordKeyAttempt,
  } = useApp();

  const analysis = useMemo(
    () => analyzeKeyboardStats(keyboardStats, adaptiveProgress, minSample, timingStats),
    [keyboardStats, adaptiveProgress, minSample, timingStats]
  );

  const dueRevisions = useMemo(
    () => getDueRevisionItems(revisionSchedule, Date.now(), 6),
    [revisionSchedule]
  );

  const sessionPerformance = useMemo(
    () => computeSessionPerformanceSummary(sessions),
    [sessions]
  );

  return {
    ...analysis,
    adaptiveProgress,
    timingStats,
    revisionSchedule,
    dueRevisions,
    sessionPerformance,
    recordAdaptiveDrill,
    recordRevisionReview,
    recordKeyAttempt,
  };
}
