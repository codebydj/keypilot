import { useGamificationContext } from '../context/GamificationContext';

export function useDailyMissions() {
  const { dailyMissions, missionHistory, dailyDateKey, claimMission } = useGamificationContext();
  const completedCount = dailyMissions.filter((m) => m.completed).length;

  return {
    missions: dailyMissions,
    completedCount,
    totalCount: dailyMissions.length,
    missionHistory,
    dateKey: dailyDateKey,
    claimMission,
  };
}
