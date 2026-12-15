import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ALL_STAGES, isStageUnlocked } from '../data/curriculum';
import { computeCurriculumStats } from '../utils/curriculumMetrics';

export function useCurriculumProgress() {
  const { stageProgress, stageAttempts, stageUnlocks, recordStageResult } = useApp();

  const stats = useMemo(
    () => computeCurriculumStats(ALL_STAGES, stageProgress),
    [stageProgress]
  );

  const currentStage = useMemo(() => {
    return (
      ALL_STAGES.find(
        (s) => !stageProgress[s.id]?.completed && isStageUnlocked(s, stageProgress, stageUnlocks)
      ) || ALL_STAGES[0]
    );
  }, [stageProgress, stageUnlocks]);

  return {
    stages: ALL_STAGES,
    stageProgress,
    stageAttempts,
    stageUnlocks,
    stats,
    currentStage,
    recordStageResult,
  };
}
