import { useMemo } from 'react';
import { useGamificationContext } from '../context/GamificationContext';

export function useAchievements() {
  const { achievements, achievementsState, achievementContext } = useGamificationContext();

  const items = useMemo(() => {
    return achievements.map((badge) => {
      const unlockedRecord = achievementsState.unlocked[badge.id] || null;
      return {
        ...badge,
        unlocked: Boolean(unlockedRecord),
        unlockedAt: unlockedRecord?.unlockedAt || null,
      };
    });
  }, [achievements, achievementsState.unlocked]);

  const unlockedCount = useMemo(() => items.filter((i) => i.unlocked).length, [items]);

  return {
    achievements: items,
    unlockedCount,
    totalCount: items.length,
    achievementContext,
  };
}
