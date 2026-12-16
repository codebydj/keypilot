import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  PRIMARY_NAV_ITEMS,
  SIDEBAR_SECONDARY_ITEMS,
  SECONDARY_NAV_GROUPS,
  TOP_NAV_ITEMS,
  ALL_ROUTE_META,
} from '../src/data/navigation.js';

test('6E.6 Navigation structure keeps Dashboard, Lessons, Games in primary nav and removes Keyboard/Missions/Achievements/QuickTest from sidebar', () => {
  assert.deepEqual(
    PRIMARY_NAV_ITEMS.map((i) => i.id),
    ['dashboard', 'lessons', 'games']
  );
  assert.deepEqual(
    SIDEBAR_SECONDARY_ITEMS.slice(0, 2).map((i) => i.id),
    ['weak-keys', 'analytics']
  );

  const sidebarIds = new Set([
    ...PRIMARY_NAV_ITEMS.map((i) => i.id),
    ...SECONDARY_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id)),
  ]);
  assert.equal(sidebarIds.has('keyboard'), false);
  assert.equal(sidebarIds.has('daily-missions'), false);
  assert.equal(sidebarIds.has('achievements'), false);
  assert.equal(sidebarIds.has('programmer'), false);

  assert.deepEqual(
    TOP_NAV_ITEMS.map((i) => i.id),
    ['daily-missions']
  );

  // All legacy routes remain registered in metadata and App.jsx
  const allPaths = new Set(ALL_ROUTE_META.map((i) => i.path));
  for (const p of [
    '/',
    '/quick-test',
    '/lessons',
    '/passages',
    '/programmer',
    '/keyboard',
    '/weak-keys',
    '/analytics',
    '/achievements',
    '/daily-missions',
    '/inventory',
    '/games',
    '/settings',
  ]) {
    assert.equal(allPaths.has(p), true, `Missing route meta for ${p}`);
  }
});

test('6E.6 Dashboard and LessonsPage wire all required sections and zero hard-coded hex colors', () => {
  const files = [
    '../src/components/dashboard/DashboardHero.jsx',
    '../src/components/dashboard/LearningPriorityCard.jsx',
    '../src/components/dashboard/GamesSpotlight.jsx',
    '../src/components/dashboard/DashboardStats.jsx',
    '../src/components/dashboard/DashboardMissions.jsx',
    '../src/components/dashboard/DashboardAchievements.jsx',
    '../src/pages/Dashboard.jsx',
    '../src/components/layout/TopBar.jsx',
    '../src/components/layout/Sidebar.jsx',
    '../src/components/layout/BottomTabBar.jsx',
  ];

  for (const rel of files) {
    const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false, `Found hard-coded hex in ${rel}`);
  }

  const dashSrc = fs.readFileSync(new URL('../src/pages/Dashboard.jsx', import.meta.url), 'utf8');
  for (const sym of [
    'DashboardHero',
    'LearningPriorityCard',
    'GamesSpotlight',
    'DashboardStats',
    'DashboardMissions',
    'DashboardAchievements',
    'ActivityCalendar',
  ]) {
    assert.ok(dashSrc.includes(sym), `Dashboard missing ${sym}`);
  }

  const lessonsSrc = fs.readFileSync(new URL('../src/pages/LessonsPage.jsx', import.meta.url), 'utf8');
  assert.ok(lessonsSrc.includes('Special Practice'));
  assert.ok(lessonsSrc.includes('/programmer'));
});

test('Inventory rank shortcut is pinned to the bottom of the desktop sidebar', () => {
  const sidebarSrc = fs.readFileSync(new URL('../src/components/layout/Sidebar.jsx', import.meta.url), 'utf8');
  const topBarSrc = fs.readFileSync(new URL('../src/components/layout/TopBar.jsx', import.meta.url), 'utf8');

  assert.ok(sidebarSrc.includes('shrink-0 border-t'));
  assert.ok(sidebarSrc.includes("navigate('/inventory')"));
  assert.equal(topBarSrc.includes("navigate('/inventory')"), false);
});

test('route changes disable browser scroll restoration and start pages at the top', () => {
  const layoutSrc = fs.readFileSync(new URL('../src/components/layout/Layout.jsx', import.meta.url), 'utf8');

  assert.ok(layoutSrc.includes("window.history.scrollRestoration = 'manual'"));
  assert.ok(layoutSrc.includes('window.scrollTo(0, 0)'));
  assert.ok(layoutSrc.includes('[location.pathname]'));
});
