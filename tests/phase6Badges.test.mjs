import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { ALL_ACHIEVEMENTS } = await import('../src/utils/gamification/achievementEngine.js');
const bp = await import('../src/utils/gamification/badgePresentation.js');

test('Phase 6 maps all categories to distinct shapes/symbols and computes live progress', () => {
  assert.equal(bp.resolveBadgeFamily({ category: 'Speed', unlocked: true }), 'speed');
  assert.equal(bp.resolveBadgeFamily({ category: 'Accuracy Mastery', unlocked: true }), 'accuracy');
  assert.equal(bp.resolveBadgeFamily({ category: 'Consistency', unlocked: true }), 'streak');
  assert.equal(bp.resolveBadgeFamily({ category: 'Lessons', unlocked: true }), 'lessons');
  assert.equal(bp.resolveBadgeFamily({ category: 'Practice Time', unlocked: true }), 'time');
  assert.equal(bp.resolveBadgeFamily({ category: 'Games', unlocked: true }), 'games');
  assert.equal(bp.resolveBadgeFamily({ category: 'Programmer Mode', unlocked: true }), 'code');
  assert.equal(bp.resolveBadgeFamily({ category: 'Secret', hidden: true, unlocked: false }), 'secret');

  assert.equal(bp.EIGHT_SAMPLE_BADGES.length, 8);

  const p = bp.computeBadgeProgress(
    { id: 'speed-40', unlocked: false },
    { bestWpm: 30 }
  );
  assert.equal(p.current, 30);
  assert.equal(p.target, 40);
  assert.equal(p.pct, 75);
});

test('Phase 6 groups progression series (e.g. 20/40/60 WPM) into level cards while preserving every achievement ID', () => {
  const items = ALL_ACHIEVEMENTS.map((b) => ({
    ...b,
    unlocked: b.id === 'speed-20' || b.id === 'speed-40',
    unlockedAt: null,
  }));
  const ctx = { bestWpm: 45, bestAccuracy: 88, longestStreak: 2, completedStages: 4 };
  const entries = bp.buildBadgeCatalogEntries(items, ctx);

  // Every original achievement ID exists inside entries (either directly or inside series.levels)
  const seenIds = new Set();
  for (const entry of entries) {
    if (entry.isSeries) {
      for (const lvl of entry.levels) seenIds.add(lvl.id);
    } else {
      seenIds.add(entry.id);
    }
  }
  assert.equal(seenIds.size, ALL_ACHIEVEMENTS.length);

  const speedSeries = entries.find((e) => e.id === 'series-speed');
  assert.ok(speedSeries);
  assert.equal(speedSeries.unlockedLevels, 2);
  assert.equal(speedSeries.activeBadge.id, 'adv-speed-50');
  assert.equal(speedSeries.progress.current, 45);

  const almost = bp.getAlmostThereBadges(entries, 3);
  assert.equal(almost.length, 3);
  assert.ok(almost.every((a) => !a.hidden));
});

test('Phase 6 AchievementsPage follows Recently earned -> Almost there (3) -> Category tabs + Monthly badges with zero hardcoded hex', () => {
  const pageSrc = fs.readFileSync(new URL('../src/pages/AchievementsPage.jsx', import.meta.url), 'utf8');
  const cardSrc = fs.readFileSync(new URL('../src/components/gamification/AchievementCard.jsx', import.meta.url), 'utf8');
  const svgSrc = fs.readFileSync(new URL('../src/components/gamification/BadgeEmblemSvg.jsx', import.meta.url), 'utf8');

  const idxRecent = pageSrc.indexOf('data-badge-section="recent"');
  const idxAlmost = pageSrc.indexOf('data-badge-section="almost-there"');
  const idxCats = pageSrc.indexOf('data-badge-section="categories"');
  assert.ok(idxRecent > 0 && idxAlmost > idxRecent && idxCats > idxAlmost);
  assert.ok(pageSrc.includes('MonthlyBadgesSection'));
  assert.ok(pageSrc.includes('EIGHT_SAMPLE_BADGES'));

  for (const src of [pageSrc, cardSrc, svgSrc]) {
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false);
  }
});
