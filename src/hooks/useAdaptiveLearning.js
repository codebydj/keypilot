import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { analyzeKeyboardStats } from '../utils/adaptiveEngine';
import { MIN_KEY_SAMPLE_SIZE } from '../data/adaptive/difficultyRules';

export function useAdaptiveLearning(minSample = MIN_KEY_SAMPLE_SIZE) {
  const { keyboardStats, adaptiveProgress, recordAdaptiveDrill, recordKeyAttempt } = useApp();

  const analysis = useMemo(
    () => analyzeKeyboardStats(keyboardStats, adaptiveProgress, minSample),
    [keyboardStats, adaptiveProgress, minSample]
  );

  return {
    ...analysis,
    adaptiveProgress,
    recordAdaptiveDrill,
    recordKeyAttempt,
  };
}
