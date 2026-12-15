import { getRankForLevel } from '../../data/achievements/ranks.js';

/**
 * Progressive XP curve:
 * Level 1 starts at 0 XP.
 * Each level requires 100 + (level - 1) * 40 XP.
 */
export function xpRequiredForLevel(level) {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 1; l < level; l++) {
    total += 100 + (l - 1) * 40;
  }
  return total;
}

export function calculateLevelInfo(totalXp = 0) {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (safeXp >= xpRequiredForLevel(level + 1)) {
    level += 1;
  }

  const currentLevelMinXp = xpRequiredForLevel(level);
  const nextLevelMinXp = xpRequiredForLevel(level + 1);
  const xpIntoLevel = safeXp - currentLevelMinXp;
  const xpNeededForNext = Math.max(1, nextLevelMinXp - currentLevelMinXp);
  const progressPct = Math.min(100, Math.round((xpIntoLevel / xpNeededForNext) * 100));
  const rank = getRankForLevel(level);

  return {
    totalXp: safeXp,
    level,
    rank,
    currentLevelMinXp,
    nextLevelMinXp,
    xpIntoLevel,
    xpNeededForNext,
    progressPct,
  };
}
