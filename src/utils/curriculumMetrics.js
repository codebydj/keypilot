export function computeCurriculumStats(stages = [], stageProgress = {}) {
  const totalStages = stages.length;
  let completedStages = 0;
  let totalStars = 0;
  let bestWpm = 0;
  let accSum = 0;

  for (const stage of stages) {
    const prog = stageProgress[stage.id];
    if (prog?.completed) {
      completedStages += 1;
      totalStars += prog.stars || 0;
      bestWpm = Math.max(bestWpm, prog.bestWpm || 0);
      accSum += prog.bestAccuracy || 0;
    }
  }

  const avgBestAccuracy =
    completedStages > 0 ? Math.round((accSum / completedStages) * 10) / 10 : 0;
  const completionPct =
    totalStages > 0 ? Math.round((completedStages / totalStages) * 1000) / 10 : 0;

  return {
    totalStages,
    completedStages,
    totalStars,
    maxStars: totalStages * 5,
    bestWpm,
    avgBestAccuracy,
    completionPct,
  };
}

export function computeSectionProgress(sectionStages = [], stageProgress = {}) {
  const total = sectionStages.length;
  const completed = sectionStages.filter((s) => stageProgress[s.id]?.completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, pct };
}
