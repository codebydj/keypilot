import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  KEYS,
  hasSeenQuickTestIntro,
  markQuickTestIntroSeen,
} from '../src/utils/storage.js';
import { PRIMARY_NAV_ITEMS, SIDEBAR_SECONDARY_ITEMS } from '../src/data/navigation.js';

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

test('6E.8 First-visit Quick Test intro flag persists dismissal and respects existing Quick Test sessions', () => {
  globalThis.localStorage = createMemoryStorage();
  assert.equal(KEYS.QUICK_TEST_INTRO_SEEN, 'keypilot_quick_test_intro_seen');
  assert.equal(hasSeenQuickTestIntro([]), false);

  // If user already completed a Quick Test, do not show intro
  assert.equal(hasSeenQuickTestIntro([{ id: 's1', type: 'quick-test' }]), true);

  // Dismissal persists in localStorage
  markQuickTestIntroSeen();
  assert.equal(hasSeenQuickTestIntro([]), true);
  assert.equal(localStorage.getItem(KEYS.QUICK_TEST_INTRO_SEEN), '1');
});

test('6E.8 Navigation, TopBar, Settings Hub, and Chapter Map / Stage Preview are wired cleanly', () => {
  assert.deepEqual(
    PRIMARY_NAV_ITEMS.map((i) => i.id),
    ['dashboard', 'lessons', 'games']
  );
  assert.deepEqual(
    SIDEBAR_SECONDARY_ITEMS.map((i) => i.id),
    ['analytics', 'achievements', 'settings']
  );

  const topBarSrc = fs.readFileSync(new URL('../src/components/layout/TopBar.jsx', import.meta.url), 'utf8');
  assert.equal(topBarSrc.includes('/analytics'), false);
  assert.equal(topBarSrc.includes('/achievements'), false);

  const settingsSrc = fs.readFileSync(new URL('../src/pages/SettingsPage.jsx', import.meta.url), 'utf8');
  assert.ok(settingsSrc.includes('Progress & Analytics'));
  assert.ok(settingsSrc.includes('/analytics'));
  assert.ok(settingsSrc.includes('/achievements'));
  assert.ok(settingsSrc.includes('/quick-test'));

  const currSrc = fs.readFileSync(new URL('../src/components/curriculum/CurriculumSection.jsx', import.meta.url), 'utf8');
  assert.ok(currSrc.includes('chapters-accordion'));

  const lessonsSrc = fs.readFileSync(new URL('../src/pages/LessonsPage.jsx', import.meta.url), 'utf8');
  assert.ok(lessonsSrc.includes('StagePreviewModal'));

  const modalSrc = fs.readFileSync(new URL('../src/components/common/QuickTestIntroModal.jsx', import.meta.url), 'utf8');
  assert.ok(modalSrc.includes('Discover Your Typing Speed!'));
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(modalSrc), false);

  const previewSrc = fs.readFileSync(new URL('../src/components/curriculum/StagePreviewModal.jsx', import.meta.url), 'utf8');
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(previewSrc), false);
});
