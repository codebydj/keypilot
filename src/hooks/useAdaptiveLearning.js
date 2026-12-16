import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ALL_STAGES } from '../data/curriculum';
import {
  analyzeKeyboardStats,
  computeSessionPerformanceSummary,
  isTargetAllowedByLearnedKeys,
} from '../utils/adaptiveEngine';
import { getLearnedKeysSet } from '../utils/masteryRecommendations';
import { getDueRevisionItems } from '../utils/revisionScheduler';
import { MIN_KEY_SAMPLE_SIZE } from '../data/adaptive/difficultyRules';

export function useAdaptiveLearning(minSample = MIN_KEY_SAMPLE_SIZE) {
  const {
    sessions,
    keyboardStats,
    adaptiveProgress,
    timingStats,
    revisionSchedule,
    stageProgress,
    stageUnlocks,
    recordAdaptiveDrill,
    recordRevisionReview,
    recordKeyAttempt,
  } = useApp();

  const learnedKeysSet = useMemo(
    () =>
      getLearnedKeysSet({
        stages: ALL_STAGES,
        stageProgress,
        stageUnlocks,
      }),
    [stageProgress, stageUnlocks]
  );

  const analysis = useMemo(
    () =>
      analyzeKeyboardStats(keyboardStats, adaptiveProgress, minSample, timingStats, {
        allowedKeys: learnedKeysSet,
      }),
    [keyboardStats, adaptiveProgress, minSample, timingStats, learnedKeysSet]
  );

  const dueRevisions = useMemo(() => {
    const raw = getDueRevisionItems(revisionSchedule, Date.now(), 6);
    if (!raw?.dueItems) return raw;
    const filtered = raw.dueItems.filter((item) =>
      isTargetAllowedByLearnedKeys(item.target, learnedKeysSet)
    );
    return {
      ...raw,
      dueItems: filtered,
      totalDueCount: filtered.length,
    };
  }, [revisionSchedule, learnedKeysSet]);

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
