import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { GAME_DEFINITIONS } = await import('../src/data/games/gameDefinitions.js');
const { GAME_ICON_MAP, getGameIconMeta } = await import('../src/components/games/gameIcons.js');

test('Phase 5 assigns a distinct icon to every game in GAME_DEFINITIONS', () => {
  const icons = new Set();
  for (const game of GAME_DEFINITIONS) {
    assert.ok(GAME_ICON_MAP[game.id], `Missing icon entry for ${game.id}`);
    const meta = getGameIconMeta(game.id);
    assert.ok(meta.icon, `Missing Lucide icon component for ${game.id}`);
    icons.add(meta.icon);
  }
  assert.equal(icons.size, GAME_DEFINITIONS.length, 'Each game must use a unique icon');
});

test('Phase 5 Dashboard follows required order with single Continue CTA, single ThemeSwitcher, faint art, and sticky full-height Sidebar', () => {
  const dashSrc = fs.readFileSync(new URL('../src/pages/Dashboard.jsx', import.meta.url), 'utf8');
  const heroSrc = fs.readFileSync(new URL('../src/components/dashboard/DashboardHero.jsx', import.meta.url), 'utf8');
  const learnSrc = fs.readFileSync(new URL('../src/components/dashboard/LearningPriorityCard.jsx', import.meta.url), 'utf8');
  const sidebarSrc = fs.readFileSync(new URL('../src/components/layout/Sidebar.jsx', import.meta.url), 'utf8');
  const topBarSrc = fs.readFileSync(new URL('../src/components/layout/TopBar.jsx', import.meta.url), 'utf8');
  const layoutSrc = fs.readFileSync(new URL('../src/components/layout/Layout.jsx', import.meta.url), 'utf8');
  const backdropSrc = fs.readFileSync(new URL('../src/components/art/ThemeBackdrop.jsx', import.meta.url), 'utf8');

  // Strict section ordering in Dashboard JSX
  const sectionOrder = [
    'data-dash-section="continue"',
    'data-dash-section="missions"',
    'data-dash-section="stats"',
    'data-dash-section="rank"',
    'data-dash-section="games"',
    'data-dash-section="activity"',
    'data-dash-section="recent-sessions"',
  ];
  let prevIdx = -1;
  for (const marker of sectionOrder) {
    const idx = dashSrc.indexOf(marker);
    assert.ok(idx > prevIdx, `Dashboard section out of order or missing: ${marker}`);
    prevIdx = idx;
  }

  // Only one primary Continue CTA
  assert.ok(heroSrc.includes('data-testid="dashboard-primary-continue"'));
  assert.equal(learnSrc.includes('onStartStage'), false);
  assert.equal(learnSrc.includes("hasProgress ? 'Continue' : 'Start Learning'"), false);

  // Only one ThemeSwitcher (TopBar), none duplicated in Sidebar or Layout Drawer
  assert.ok(topBarSrc.includes('ThemeSwitcher'));
  assert.equal(sidebarSrc.includes('ThemeSwitcher'), false);
  assert.equal(layoutSrc.includes('ThemeSwitcher'), false);

  // Sticky full-height sidebar without conflicting 'relative' class; mobile uses BottomTabBar cleanly
  assert.ok(sidebarSrc.includes('lg:sticky lg:top-0 lg:h-dvh'));
  assert.equal(/\bsticky\b[^"]*?\brelative\b/.test(sidebarSrc), false);
  assert.ok(layoutSrc.includes('BottomTabBar'));
  assert.equal(layoutSrc.includes("paddingBottom: 'var(--kp-main-py)'"), false);

  // Faint background artwork opacity
  assert.ok(backdropSrc.includes('opacity: 0.22'));
  assert.ok(heroSrc.includes('opacity={0.26}'));

  // Zero hardcoded hex across edited Dashboard/Layout files
  for (const src of [
    fs.readFileSync(new URL('../src/components/games/gameIcons.js', import.meta.url), 'utf8'),
    fs.readFileSync(new URL('../src/components/dashboard/GamesSpotlight.jsx', import.meta.url), 'utf8'),
    heroSrc,
    learnSrc,
    dashSrc,
    sidebarSrc,
    layoutSrc,
    backdropSrc,
  ]) {
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false);
  }
});
