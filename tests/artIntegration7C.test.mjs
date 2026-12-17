import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ART_MANIFEST } from '../src/data/art/artManifest.js';
import {
  ARTWORK_LEVELS,
  STICKER_BY_TOAST_TYPE,
  GAME_STICKER_IDS,
  canShowScene,
  canShowBanner,
  canShowSticker,
  canShowCharacter,
  resolveArtworkLevel,
  resolveCharacterMaxSize,
  getStickerIdForToast,
} from '../src/utils/artworkPolicy.js';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '../src/utils/storage.js';
import { resolveDashboardHanaExpression } from '../src/data/companion/dialogue.js';
import { buildResultPayload } from '../src/utils/resultBuilder.js';

function createMockStorage() {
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

describe('Phase 7C — Page-by-Page Art Integration & Policy', () => {
  it('enforces Full / Minimal / Off artwork policy and auto-Minimal under reduced data', () => {
    assert.deepEqual(
      ARTWORK_LEVELS.map((l) => l.id),
      ['full', 'minimal', 'off']
    );

    assert.equal(canShowScene('full'), true);
    assert.equal(canShowScene('minimal'), false);
    assert.equal(canShowScene('off'), false);

    assert.equal(canShowBanner('full'), true);
    assert.equal(canShowBanner('minimal'), false);
    assert.equal(canShowBanner('off'), false);

    assert.equal(canShowSticker('full'), true);
    assert.equal(canShowSticker('minimal'), false);
    assert.equal(canShowSticker('off'), false);

    assert.equal(canShowCharacter('off'), true);
    assert.equal(resolveCharacterMaxSize(112, 'off'), 56);
    assert.equal(resolveCharacterMaxSize(112, 'full'), 112);

    assert.equal(resolveArtworkLevel(undefined, true), 'minimal');
    assert.equal(resolveArtworkLevel(undefined, false), 'full');
    assert.equal(resolveArtworkLevel('full', true), 'full');
  });

  it('merges artworkLevel into DEFAULT_SETTINGS and respects explicit vs reduced-data default', () => {
    const origLs = globalThis.localStorage;
    const origNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    globalThis.localStorage = createMockStorage();
    Object.defineProperty(globalThis, 'navigator', {
      value: { connection: { saveData: true } },
      configurable: true,
      writable: true,
    });

    try {
      assert.equal(DEFAULT_SETTINGS.artworkLevel, 'full');
      // Reduced data auto-switches when setting is unset
      assert.equal(getSettings().artworkLevel, 'minimal');

      // Explicit preference overrides reduced-data auto choice
      saveSettings({ artworkLevel: 'off' });
      assert.equal(getSettings().artworkLevel, 'off');
      saveSettings({ artworkLevel: 'full' });
      assert.equal(getSettings().artworkLevel, 'full');
    } finally {
      globalThis.localStorage = origLs;
      if (origNav) Object.defineProperty(globalThis, 'navigator', origNav);
    }
  });

  it('renders mapped banners in Academy chapter headers', () => {
    const curriculumSrc = fs.readFileSync(
      new URL('../src/components/curriculum/CurriculumSection.jsx', import.meta.url),
      'utf8'
    );
    assert.ok(curriculumSrc.includes("import { BannerStrip } from '../art/BannerStrip'"));
    assert.ok(curriculumSrc.includes('getBannerIdForChapter(idx + 1)'));
    assert.ok(curriculumSrc.includes('<BannerStrip'));
  });

  it('maps every toast type and game tile sticker cleanly to available ART_MANIFEST entries', () => {
    const requiredStickers = [
      'sticker.trophy',
      'sticker.sparkle',
      'sticker.flame',
      'sticker.thumbsup',
      'sticker.stars',
      'sticker.heart',
      'sticker.sleepy',
      'sticker.sweat',
    ];
    const mappedSet = new Set(Object.values(STICKER_BY_TOAST_TYPE));
    for (const st of requiredStickers) {
      assert.ok(mappedSet.has(st), `Missing toast mapping for ${st}`);
      assert.equal(ART_MANIFEST[st]?.available, true, `${st} must be available`);
    }
    assert.equal(getStickerIdForToast('achievement'), 'sticker.trophy');
    assert.equal(getStickerIdForToast('level-up'), 'sticker.sparkle');
    assert.equal(getStickerIdForToast('streak'), 'sticker.flame');
    assert.equal(getStickerIdForToast('mission'), 'sticker.thumbsup');
    assert.equal(getStickerIdForToast('animal-rank'), 'sticker.stars');
    assert.equal(getStickerIdForToast('backup'), 'sticker.heart');
    assert.equal(getStickerIdForToast('inactivity'), 'sticker.sleepy');
    assert.equal(getStickerIdForToast('error-streak'), 'sticker.sweat');

    for (const stickerId of Object.values(GAME_STICKER_IDS)) {
      assert.equal(ART_MANIFEST[stickerId]?.available, true);
    }
  });

  it('computes all 7 Dashboard Hana expressions from live activity and time state', () => {
    const todayKey = new Date().toLocaleDateString('en-CA');
    const nowIso = new Date().toISOString();
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    assert.equal(
      resolveDashboardHanaExpression({ sessions: [], hour: 14 }),
      'idle'
    );
    assert.equal(
      resolveDashboardHanaExpression({
        sessions: [{ completedAt: nowIso, accuracy: 96 }],
        todayKey,
        hour: 14,
      }),
      'cheer'
    );
    assert.equal(
      resolveDashboardHanaExpression({
        sessions: [{ completedAt: nowIso, accuracy: 96 }],
        todayKey,
        isMidPlan: true,
        hour: 14,
      }),
      'focused'
    );
    assert.equal(
      resolveDashboardHanaExpression({
        sessions: [{ completedAt: threeDaysAgo, accuracy: 95 }],
        todayKey,
        hour: 14,
      }),
      'worried'
    );
    assert.equal(
      resolveDashboardHanaExpression({
        sessions: [{ completedAt: nowIso, accuracy: 78 }],
        avgAccuracy: 94,
        todayKey,
        hour: 14,
      }),
      'worried'
    );
    assert.equal(
      resolveDashboardHanaExpression({ sessions: [], hour: 23 }),
      'sleepy'
    );
    assert.equal(
      resolveDashboardHanaExpression({ sessions: [], hour: 14, isIdle60s: true }),
      'sleepy'
    );
    assert.equal(
      resolveDashboardHanaExpression({ mood: 'celebrate', hour: 14 }),
      'celebrate'
    );
    assert.equal(
      resolveDashboardHanaExpression({ mood: 'surprised', hour: 14 }),
      'surprised'
    );
  });

  it('produces surprised Hana reaction on result payload when a Rare+ badge unlocks', () => {
    const payload = buildResultPayload({
      context: 'quick-test',
      sourceId: 'quick-test',
      title: 'Quick Test',
      metrics: { wpm: 75, accuracy: 99, elapsedSeconds: 30, correctKeystrokes: 190, incorrectKeystrokes: 2, totalKeystrokes: 192 },
      passed: true,
      stars: 4,
      score: 880,
      newBadges: [{ id: 'rare_1', name: 'Sharp Shooter', rarity: 'Rare', xp: 100 }],
      navigation: { primary: { label: 'New Test', to: '/quick-test', disabled: false }, retry: { label: 'Try Again', to: '/quick-test' }, back: { label: 'Dashboard', to: '/' } },
    });
    assert.equal(payload.reaction.expression, 'surprised');
  });

  it('keeps Focus mode scene-free, sets 400ms suspense threshold, adds ErrorBoundary/404, and uses zero hard-coded hex', () => {
    const practiceSrc = fs.readFileSync(new URL('../src/components/layout/PracticeLayout.jsx', import.meta.url), 'utf8');
    const resultSrc = fs.readFileSync(new URL('../src/pages/ResultPage.jsx', import.meta.url), 'utf8');
    assert.equal(practiceSrc.includes('SceneBackdrop'), false);
    assert.equal(practiceSrc.includes('BannerStrip'), false);
    assert.equal(resultSrc.includes('SceneBackdrop'), false);
    assert.equal(resultSrc.includes('BannerStrip'), false);

    const routeFallbackSrc = fs.readFileSync(new URL('../src/components/art/RouteFallback.jsx', import.meta.url), 'utf8');
    assert.ok(routeFallbackSrc.includes('400'));
    assert.ok(routeFallbackSrc.includes('spot.loading'));

    const notFoundSrc = fs.readFileSync(new URL('../src/pages/NotFoundPage.jsx', import.meta.url), 'utf8');
    assert.ok(notFoundSrc.includes('Back to Dashboard'));

    const errBoundarySrc = fs.readFileSync(new URL('../src/components/common/AppErrorBoundary.jsx', import.meta.url), 'utf8');
    assert.ok(errBoundarySrc.includes('spot.offline'));
    assert.ok(errBoundarySrc.includes('Reload'));
    assert.ok(errBoundarySrc.includes('Go Home'));

    const noHexFiles = [
      '../src/components/art/SceneBackdrop.jsx',
      '../src/components/art/BannerStrip.jsx',
      '../src/components/art/RouteFallback.jsx',
      '../src/components/common/AppErrorBoundary.jsx',
      '../src/pages/NotFoundPage.jsx',
      '../src/components/dashboard/DashboardHero.jsx',
      '../src/components/dashboard/GamesSpotlight.jsx',
      '../src/components/curriculum/AcademyHero.jsx',
      '../src/components/curriculum/CurriculumSection.jsx',
      '../src/components/gamification/RewardToast.jsx',
      '../src/components/animal/AnimalRankUpModal.jsx',
      '../src/components/common/QuickTestIntroModal.jsx',
    ];
    for (const rel of noHexFiles) {
      const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
      assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false, `Found hard-coded hex in ${rel}`);
    }
  });
});
