import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

function createMockLocalStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
    key: (i) => Array.from(map.keys())[i] ?? null,
    get length() { return map.size; },
  };
}

globalThis.localStorage = createMockLocalStorage();
globalThis.indexedDB = undefined;

const storage = await import('../src/utils/storage.js');
const { mergeBackupSnapshots } = await import('../src/utils/backupRestore.js');
const { resolveDensityMode } = await import('../src/utils/uiDensity.js');
const { computeContinueTarget, buildTodaysPlan } = await import('../src/utils/todayPlan.js');

test('resolveDensityMode respects Auto (<800px compact, >=800px comfortable) and explicit overrides', () => {
  assert.equal(resolveDensityMode('auto', 768), 'compact');
  assert.equal(resolveDensityMode('auto', 799), 'compact');
  assert.equal(resolveDensityMode('auto', 800), 'comfortable');
  assert.equal(resolveDensityMode('auto', 900), 'comfortable');
  assert.equal(resolveDensityMode('compact', 1080), 'compact');
  assert.equal(resolveDensityMode('comfortable', 700), 'comfortable');
});

test('DEFAULT_SETTINGS includes density=auto and safe merges keep valid settings', () => {
  localStorage.clear();
  assert.equal(storage.DEFAULT_SETTINGS.density, 'auto');
  assert.equal(storage.getSettings().density, 'auto');

  storage.saveSettings({ density: 'compact' });
  assert.equal(storage.getSettings().density, 'compact');

  localStorage.setItem(storage.KEYS.SETTINGS, JSON.stringify({ dailyGoalMinutes: 25, density: 'invalid' }));
  const merged = storage.getSettings();
  assert.equal(merged.dailyGoalMinutes, 25);
  assert.equal(merged.density, 'auto');

  const backupMerged = mergeBackupSnapshots(
    { data: { [storage.KEYS.SETTINGS]: { density: 'compact' } }, idb: {} },
    { data: { [storage.KEYS.SETTINGS]: { dailyGoalMinutes: 40, density: 'comfortable' } }, idb: {} }
  );
  assert.equal(backupMerged.mergedData[storage.KEYS.SETTINGS].density, 'compact');
});

test('computeContinueTarget picks stage-001 for new user, resumes attempted stage, and advances sequentially', () => {
  const fresh = computeContinueTarget({});
  assert.equal(fresh.kind, 'stage');
  assert.equal(fresh.id, 'stage-001');
  assert.equal(fresh.to, '/academy/stage-001');

  const resumed = computeContinueTarget({
    stageProgress: { 'stage-001': { completed: true }, 'stage-002': { completed: false } },
    stageAttempts: { 'stage-002': [{ timestamp: '2026-12-15T10:00:00Z', passed: false }] },
    stageUnlocks: { 'stage-002': true },
  });
  assert.equal(resumed.id, 'stage-002');
  assert.match(resumed.ctaLabel, /Continue Stage 2/);

  const afterPass = computeContinueTarget({
    stageProgress: {
      'stage-001': { completed: true },
      'stage-002': { completed: true },
    },
    stageUnlocks: { 'stage-002': true, 'stage-003': true },
  });
  assert.equal(afterPass.id, 'stage-003');
  assert.equal(afterPass.to, '/academy/stage-003');

  const lessonTrack = computeContinueTarget({
    stageProgress: {},
    lessonsProgress: { 'home-row-1': { completed: true } },
    sessions: [{ type: 'lesson', timestamp: '2026-12-15T09:00:00Z' }],
  });
  assert.equal(lessonTrack.kind, 'lesson');
  assert.equal(lessonTrack.id, 'home-row-2');
});

test('buildTodaysPlan is deterministic for the date and derives step completion from real today sessions', () => {
  const dateKey = '2026-12-15';
  const baseInput = {
    dateKey,
    keyboardStats: {
      f: { total: 20, correct: 10, incorrect: 10, accuracy: 50, lastPracticedAt: '2026-12-15T08:00:00Z' },
      o: { total: 25, correct: 5, incorrect: 20, accuracy: 20, lastPracticedAt: '2026-12-15T08:00:00Z' },
    },
    stageProgress: { 'stage-001': { completed: true } },
    stageUnlocks: { 'stage-002': true },
  };

  const planA = buildTodaysPlan({ ...baseInput, sessions: [] });
  const planB = buildTodaysPlan({ ...baseInput, sessions: [] });

  assert.deepEqual(
    planA.steps.map((s) => ({ title: s.title, to: s.to })),
    planB.steps.map((s) => ({ title: s.title, to: s.to }))
  );
  assert.equal(planA.completedCount, 0);
  assert.match(planA.steps[1].title, /Weak-Key Drill: F/);
  assert.doesNotMatch(planA.steps[1].title, /\bO\b/);
  assert.equal(planA.steps[2].to, '/academy/stage-002');

  // Yesterday's sessions must not complete today's steps
  const withYesterday = buildTodaysPlan({
    ...baseInput,
    sessions: [
      { id: 'y1', type: 'quick-test', timestamp: '2026-12-14T22:00:00' },
      { id: 'y2', type: 'adaptive', timestamp: '2026-12-14T22:05:00' },
    ],
  });
  assert.equal(withYesterday.completedCount, 0);

  // Today's sessions mark matching steps completed
  const withToday = buildTodaysPlan({
    ...baseInput,
    sessions: [
      { id: 't1', type: 'quick-test', timestamp: '2026-12-15T09:00:00' },
      { id: 't2', type: 'adaptive', timestamp: '2026-12-15T09:05:00' },
      { id: 't3', type: 'stage', timestamp: '2026-12-15T09:10:00' },
    ],
  });
  assert.equal(withToday.completedCount, 3);
  assert.equal(withToday.allComplete, true);
  assert.equal(withToday.steps.every((s) => s.completed), true);
});

test('SettingsPage and Dashboard source wire density tabs and compact layout', () => {
  const dashSrc = fs.readFileSync(new URL('../src/pages/Dashboard.jsx', import.meta.url), 'utf8');
  const heroSrc = fs.readFileSync(new URL('../src/components/dashboard/DashboardHero.jsx', import.meta.url), 'utf8');
  const settingsSrc = fs.readFileSync(new URL('../src/pages/SettingsPage.jsx', import.meta.url), 'utf8');

  assert.ok(dashSrc.includes('computeContinueTarget') || dashSrc.includes('buildTodaysPlan'));
  assert.ok(heroSrc.includes('RankEmblem'));
  assert.ok(dashSrc.includes('DashboardMissions'));
  assert.ok(settingsSrc.includes("role=\"tablist\""));
  assert.ok(settingsSrc.includes('DENSITY_OPTIONS'));
});
