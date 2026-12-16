import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { APP_VERSION, VERSION_HISTORY } from '../src/data/versionHistory.js';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '../src/utils/storage.js';
import {
  MANGA_BUBBLE_LINES,
  pickMangaBubble,
  resolveMangaBubbleVariant,
} from '../src/data/companion/dialogue.js';
import { ACHIEVEMENT_CATEGORIES } from '../src/data/achievements/badges.js';
import { ALL_ACHIEVEMENTS } from '../src/utils/gamification/achievementEngine.js';
import { calculateTypingMetrics } from '../src/utils/typingMetrics.js';
import { getCurrentAnimalRank } from '../src/utils/animalRank.js';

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

function collectFiles(dir, ext) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full, ext));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

describe('Phase 7D — Modal Widths, Character Motion, Achievement Filters & Manga Bubbles', () => {
  it('preserves 0.7.4 Phase 7D changelog entry in VERSION_HISTORY', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    assert.ok(pkg.version);
    assert.ok(APP_VERSION);
    assert.ok(VERSION_HISTORY.some((entry) => entry.version === '0.7.4'));
  });

  it('constrains popup Modal width with responsive min(calc(100dvw - 1.5rem), var(--kp-modal-max)) rules', () => {
    const css = fs.readFileSync('src/styles/index.css', 'utf8');
    const modalSrc = fs.readFileSync('src/components/ui/Modal.jsx', 'utf8');
    const toastSrc = fs.readFileSync('src/components/gamification/RewardToast.jsx', 'utf8');

    assert.ok(css.includes('width: min(calc(100dvw - 1.5rem), var(--kp-modal-max, 30rem))'));
    assert.ok(modalSrc.includes('MODAL_MAX_WIDTH_MAP'));
    assert.ok(modalSrc.includes("'--kp-modal-max': resolvedMaxWidth"));
    assert.ok(modalSrc.includes('max-h-[calc(100dvh-2rem)] overflow-y-auto'));
    assert.ok(toastSrc.includes('top-16'));
    assert.ok(toastSrc.includes('calc(100vw-1.5rem)'));
  });

  it('removes scale zoom hover effects from BannerStrip', () => {
    const bannerSrc = fs.readFileSync('src/components/art/BannerStrip.jsx', 'utf8');
    assert.equal(bannerSrc.includes('group-hover:scale'), false);
    assert.equal(bannerSrc.includes('hover:scale'), false);
  });

  it('provides compact Achievement category dropdown + single-row scrollable chips + counts + Reset', () => {
    const pageSrc = fs.readFileSync('src/pages/AchievementsPage.jsx', 'utf8');
    assert.ok(pageSrc.includes('categoryCounts'));
    assert.ok(pageSrc.includes('aria-label="Achievement category"'));
    assert.ok(pageSrc.includes('<select'));
    assert.ok(pageSrc.includes('overflow-x-auto'));
    assert.ok(pageSrc.includes('resetFilters'));
    assert.ok(ACHIEVEMENT_CATEGORIES.length >= 18);
    assert.ok(ALL_ACHIEVEMENTS.length >= 90);
  });

  it('defines subtle transform/opacity character animations that honor reduced motion and Focus Mode', () => {
    const css = fs.readFileSync('src/styles/index.css', 'utf8');
    const charSrc = fs.readFileSync('src/components/companion/CharacterDisplay.jsx', 'utf8');

    for (const cls of [
      '.kp-char-breathe',
      '.kp-char-float',
      '.kp-char-think',
      '.kp-char-celebrate',
      '.kp-char-enter',
      '.kp-char-hover',
    ]) {
      assert.ok(css.includes(cls), `Missing character motion CSS class: ${cls}`);
    }
    assert.ok(css.includes(':root[data-motion="reduced"] .kp-char-breathe'));
    assert.ok(css.includes(':root[data-motion="off"] .kp-char-breathe'));
    assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
    assert.ok(charSrc.includes('resolveCharacterAnimationClass'));
    assert.ok(charSrc.includes('isFocusMode'));
  });

  it('provides non-repeating contextual manga bubble pools, thought/speech variants, and toggleable setting', () => {
    const expectedSituations = [
      'thinking',
      'encouragement',
      'mistake',
      'lesson_complete',
      'weak_key',
      'achievement',
      'daily_mission',
      'idle',
      'focus',
      'rank_progress',
      'games',
    ];
    for (const sit of expectedSituations) {
      assert.ok(Array.isArray(MANGA_BUBBLE_LINES[sit]) && MANGA_BUBBLE_LINES[sit].length >= 3, `Pool missing/too small: ${sit}`);
      const first = pickMangaBubble({ situation: sit, context: { weakestKey: 'q', latestWpm: 55 } });
      const second = pickMangaBubble({
        situation: sit,
        context: { weakestKey: 'q', latestWpm: 55 },
        lastMessage: first,
      });
      assert.ok(first && first.length > 0);
      assert.notEqual(second, first, `Repeated bubble message for ${sit}`);
    }

    assert.equal(resolveMangaBubbleVariant('thinking', 'idle'), 'thought');
    assert.equal(resolveMangaBubbleVariant('weak_key', 'alert'), 'thought');
    assert.equal(resolveMangaBubbleVariant('idle', 'sleepy'), 'thought');
    assert.equal(resolveMangaBubbleVariant('encouragement', 'cheer'), 'speech');

    const bubbleSrc = fs.readFileSync('src/components/companion/MangaBubble.jsx', 'utf8');
    assert.ok(bubbleSrc.includes("variant = 'speech'"));
    assert.ok(bubbleSrc.includes('showCompanionBubbles === false'));
    assert.ok(bubbleSrc.includes('tailPosition'));

    const settingsSrc = fs.readFileSync('src/pages/SettingsPage.jsx', 'utf8');
    assert.ok(settingsSrc.includes('showCompanionBubbles'));

    const origLs = globalThis.localStorage;
    globalThis.localStorage = createMemoryStorage();
    try {
      assert.equal(DEFAULT_SETTINGS.showCompanionBubbles, true);
      // Legacy settings without showCompanionBubbles still default safely to true
      globalThis.localStorage.setItem('keypilot_settings', JSON.stringify({ dailyGoalMinutes: 20 }));
      assert.equal(getSettings().showCompanionBubbles, true);
      saveSettings({ showCompanionBubbles: false });
      assert.equal(getSettings().showCompanionBubbles, false);
    } finally {
      globalThis.localStorage = origLs;
    }
  });

  it('keeps zero hard-coded hex colors across components and pages (excluding effects canvas) and preserves metrics', () => {
    const jsxFiles = [
      ...collectFiles('src/components', '.jsx'),
      ...collectFiles('src/pages', '.jsx'),
    ].filter((file) => !file.includes(`${path.sep}effects${path.sep}`));
    for (const file of jsxFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(src), false, `Found hex color in ${file}`);
    }

    const m = calculateTypingMetrics({
      correctChars: 300,
      correctKeystrokes: 96,
      incorrectKeystrokes: 4,
      elapsedSeconds: 60,
    });
    assert.equal(m.wpm, 60);
    assert.equal(m.accuracy, 96);

    const rank = getCurrentAnimalRank([
      { id: 'a1', wpm: 45, accuracy: 93, durationSeconds: 60 },
      { id: 'a2', wpm: 50, accuracy: 95, durationSeconds: 60 },
      { id: 'a3', wpm: 52, accuracy: 96, durationSeconds: 60 },
    ]);
    assert.equal(rank.qualified, true);
    assert.equal(rank.rank.id, 'deer');
  });
});
