import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { PRIMARY_NAV_ITEMS, SECONDARY_NAV_GROUPS } from '../src/data/navigation.js';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '../src/utils/storage.js';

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

test('6E.7B Sidebar retains only 3 primary items, removes Programmer Mode from sidebar, and persists collapsed state', () => {
  assert.deepEqual(
    PRIMARY_NAV_ITEMS.map((i) => i.id),
    ['dashboard', 'lessons', 'games']
  );

  const secondaryIds = new Set(SECONDARY_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id)));
  assert.equal(secondaryIds.has('programmer'), false);

  globalThis.localStorage = createMemoryStorage();
  assert.equal(DEFAULT_SETTINGS.sidebarCollapsed, false);
  assert.equal(getSettings().sidebarCollapsed, false);

  saveSettings({ sidebarCollapsed: true });
  assert.equal(getSettings().sidebarCollapsed, true);
});

test('6E.7B Sidebar uses uniform active styling and 232px/72px widths, TopBar has no Quick Test duplicate', () => {
  const sidebarSrc = fs.readFileSync(new URL('../src/components/layout/Sidebar.jsx', import.meta.url), 'utf8');
  assert.ok(sidebarSrc.includes('lg:w-[232px]'));
  assert.ok(sidebarSrc.includes('lg:w-[72px]'));
  assert.ok(sidebarSrc.includes('sidebarCollapsed'));
  assert.ok(sidebarSrc.includes('14.5px'));
  assert.equal(sidebarSrc.includes('emphasized'), false);

  const topBarSrc = fs.readFileSync(new URL('../src/components/layout/TopBar.jsx', import.meta.url), 'utf8');
  assert.equal(topBarSrc.includes('Quick Test'), false);
  assert.equal(topBarSrc.includes('/settings'), false);
  assert.ok(topBarSrc.includes('/daily-missions'));
});

test('6E.7B DashboardHero removes Speed Rank placeholder and Quick Test button, LearningPriorityCard uses simple copy', () => {
  const heroSrc = fs.readFileSync(new URL('../src/components/dashboard/DashboardHero.jsx', import.meta.url), 'utf8');
  assert.equal(heroSrc.includes('Speed Rank'), false);
  assert.equal(heroSrc.includes('Quick Speed Test'), false);
  assert.ok(heroSrc.includes('Continue Learning'));
  assert.ok(heroSrc.includes('Start Learning'));

  const learnSrc = fs.readFileSync(new URL('../src/components/dashboard/LearningPriorityCard.jsx', import.meta.url), 'utf8');
  assert.ok(learnSrc.includes('Your Next Lesson'));
  assert.ok(learnSrc.includes('Continue where you left off'));
});
