import { useGamificationContext } from '../context/GamificationContext';

export function useGamification() {
  const {
    profile,
    levelInfo,
    xpTransactions,
    streaks,
    equippedTitle,
    companionMood,
    setCompanionMood,
    recordActivityOutcome,
  } = useGamificationContext();

  return {
    profile,
    levelInfo,
    xpTransactions,
    streaks,
    equippedTitle,
    companionMood,
    setCompanionMood,
    recordActivityOutcome,
  };
}
