export const RANKS = [
  { tier: 1, level: 1, title: 'Beginner Typist', minXp: 0, badgeColor: 'var(--kp-text-muted)' },
  { tier: 2, level: 3, title: 'Key Explorer', minXp: 150, badgeColor: 'var(--kp-accent-blue)' },
  { tier: 3, level: 6, title: 'Fast Learner', minXp: 500, badgeColor: 'var(--kp-success)' },
  { tier: 4, level: 10, title: 'Keyboard Warrior', minXp: 1200, badgeColor: 'var(--kp-accent)' },
  { tier: 5, level: 15, title: 'Typing Expert', minXp: 2500, badgeColor: 'var(--kp-accent-pink)' },
  { tier: 6, level: 22, title: 'Star Commander', minXp: 5000, badgeColor: 'var(--kp-warn)' },
  { tier: 7, level: 30, title: 'Galaxy Master', minXp: 9000, badgeColor: 'var(--kp-accent-blue)' },
  { tier: 8, level: 40, title: 'Cosmic Legend', minXp: 15000, badgeColor: 'var(--kp-accent-pink)' },
];

export function getRankForLevel(level) {
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (level >= rank.level) current = rank;
  }
  return current;
}
