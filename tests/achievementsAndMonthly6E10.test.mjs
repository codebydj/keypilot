import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ADVANCED_BADGES } from '../src/data/achievements/advancedBadges.js';
import { RARITY_CONFIG } from '../src/data/achievements/badges.js';
import {
  ALL_ACHIEVEMENTS,
  buildAchievementContext,
  evaluateAchievements,
} from '../src/utils/gamification/achievementEngine.js';
import {
  MONTHLY_CATALOGUE,
  MONTHLY_THEMES,
  getBadgesForMonth,
} from '../src/data/achievements/monthlyBadgeDefinitions.js';
import {
  DEFAULT_MONTHLY_BADGES_STATE,
  getLocalMonthKey,
  reconcileMonthlyBadges,
} from '../src/utils/gamification/monthlyBadgeEngine.js';
import { getMonthlyBadgesState, saveMonthlyBadgesState, KEYS } from '../src/utils/storage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    key: (i) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
  };
}

test('6E.10 adds 50+ unique advanced achievements across all rarity tiers including Mythic', () => {
  assert.ok(ADVANCED_BADGES.length >= 50, `Expected >= 50 advanced badges, got ${ADVANCED_BADGES.length}`);
  assert.ok(RARITY_CONFIG.Mythic);

  const ids = ALL_ACHIEVEMENTS.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, 'All achievement IDs must be unique');

  const rarities = new Set(ADVANCED_BADGES.map((b) => b.rarity));
  for (const r of ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic']) {
    assert.equal(rarities.has(r), true, `Missing rarity ${r}`);
  }
});

test('6E.10 evaluateAchievements prevents duplicate unlocks and evaluates new context metrics accurately', () => {
  const ctx = buildAchievementContext({
    sessions: [
      { id: '1', type: 'programmer', wpm: 65, accuracy: 98, durationSeconds: 40, totalKeystrokes: 200, incorrectKeystrokes: 0, timestamp: '2026-12-01T10:00:00' },
      { id: '2', type: 'quick-test', wpm: 105, accuracy: 99, durationSeconds: 60, totalKeystrokes: 500, incorrectKeystrokes: 1, timestamp: '2026-12-02T10:00:00' },
    ],
    gameHistory: [{ id: 'g1', gameId: 'speed-burst', score: 1600, timestamp: '2026-12-02T11:00:00' }],
    adaptiveProgress: { a: { drillsCompleted: 2 } },
    longestStreak: 7,
  });

  const firstPass = evaluateAchievements(ctx, {});
  assert.ok(firstPass.some((b) => b.id === 'adv-speed-100'));
  assert.ok(firstPass.some((b) => b.id === 'adv-prog-wpm-60'));
  assert.ok(firstPass.some((b) => b.id === 'adv-game-score-1500'));
  assert.ok(firstPass.some((b) => b.id === 'adv-secret-speed-acc-combo'));

  const unlockedMap = Object.fromEntries(firstPass.map((b) => [b.id, { unlockedAt: 'now' }]));
  const secondPass = evaluateAchievements(ctx, unlockedMap);
  assert.equal(secondPass.length, 0, 'Already unlocked achievements must not re-unlock');
});

test('6E.10 Monthly catalogue has 120 unique badges across 12 distinct monthly themes', () => {
  assert.equal(MONTHLY_THEMES.length, 12);
  assert.equal(MONTHLY_CATALOGUE.length, 120);
  const ids = MONTHLY_CATALOGUE.map((b) => b.id);
  assert.equal(new Set(ids).size, 120);
  for (let m = 1; m <= 12; m += 1) {
    assert.equal(getBadgesForMonth(m).length, 10);
  }
});

test('6E.10 Monthly engine handles reset, year transition, missed months, history preservation, and zero-activity guard', () => {
  // Zero activity -> never awards badges just for opening the site
  const emptyRes = reconcileMonthlyBadges({
    storedState: DEFAULT_MONTHLY_BADGES_STATE,
    sessions: [],
    gameHistory: [],
    now: new Date(2026, 11, 15, 12, 0, 0),
  });
  assert.equal(emptyRes.earnedCount, 0);
  assert.equal(emptyRes.newlyUnlocked.length, 0);

  // December 2026 activity earns Velocity Crest (60+ WPM)
  const decSessions = [
    { id: 'd1', wpm: 68, accuracy: 96, durationSeconds: 45, totalKeystrokes: 220, incorrectKeystrokes: 2, timestamp: new Date(2026, 11, 15, 12, 0, 0).toISOString() },
  ];
  const decRes = reconcileMonthlyBadges({
    storedState: DEFAULT_MONTHLY_BADGES_STATE,
    sessions: decSessions,
    gameHistory: [],
    now: new Date(2026, 11, 15, 12, 0, 0),
  });
  assert.equal(decRes.monthKey, '2026-12');
  assert.ok(decRes.newlyUnlocked.some((b) => b.id === 'm12_speed-60'));

  // Refresh in same month -> no duplicate unlock
  const decRefresh = reconcileMonthlyBadges({
    storedState: decRes.nextState,
    sessions: decSessions,
    gameHistory: [],
    now: new Date(2026, 11, 20, 12, 0, 0),
  });
  assert.equal(decRefresh.newlyUnlocked.length, 0);

  // Year transition & missed month (jump to Feb 2027): Dec 2026 history preserved, Feb 2027 resets cleanly
  const feb2027 = reconcileMonthlyBadges({
    storedState: decRefresh.nextState,
    sessions: decSessions,
    gameHistory: [],
    now: new Date(2027, 1, 10, 12, 0, 0),
  });
  assert.equal(feb2027.monthKey, '2027-02');
  assert.equal(feb2027.earnedCount, 0);
  assert.ok(feb2027.nextState.earnedByMonth['2026-12']['m12_speed-60'], 'Previous month badges must be preserved');
});

test('6E.10 Monthly storage tolerates corrupt JSON and new UI components have zero hard-coded hex', () => {
  globalThis.localStorage = createMemoryStorage();
  localStorage.setItem(KEYS.MONTHLY_BADGES, '{corrupt');
  const fallback = getMonthlyBadgesState();
  assert.deepEqual(fallback.earnedByMonth, {});

  saveMonthlyBadgesState({ activeMonthKey: '2026-12', earnedByMonth: { '2026-12': { m12_speed_60: { unlockedAt: 'now' } } } });
  const loaded = getMonthlyBadgesState();
  assert.equal(loaded.activeMonthKey, '2026-12');

  for (const rel of [
    '../src/components/gamification/MonthlyBadgeEmblem.jsx',
    '../src/components/gamification/MonthlyBadgesSection.jsx',
  ]) {
    const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false, `Found hard-coded hex in ${rel}`);
  }
});
