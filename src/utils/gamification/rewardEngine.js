import { TITLES, COMPANION_ITEMS } from '../../data/achievements/rewards.js';

export function evaluateUnlockedRewards(ctx) {
  const unlockedTitles = TITLES.filter((t) => t.isUnlocked(ctx)).map((t) => t.id);
  const unlockedItems = COMPANION_ITEMS.filter((i) => i.isUnlocked(ctx)).map((i) => i.id);

  return {
    unlockedTitles,
    unlockedItems,
  };
}
