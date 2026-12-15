import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { analyzeKeyboardStats } from '../utils/adaptiveEngine';
import { MIN_KEY_SAMPLE_SIZE } from '../data/adaptive/difficultyRules';

export function useAdaptiveLearning(minSample = MIN_KEY_SAMPLE_SIZE) {
  const { keyboardStats, adaptiveProgress, timingStats, recordAdaptiveDrill, recordKeyAttempt } = useApp();

  const analysis = useMemo(
    () => analyzeKeyboardStats(keyboardStats, adaptiveProgress, minSample, timingStats),
    [keyboardStats, adaptiveProgress, minSample, timingStats]
  );

  return {
    ...analysis,
    adaptiveProgress,
    timingStats,
    recordAdaptiveDrill,
    recordKeyAttempt,
  };
}
