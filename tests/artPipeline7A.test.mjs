import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { verifyArtPipeline } from '../scripts/check-art.mjs';
import {
  ART_MANIFEST,
  THEME_SCENE_MAP,
  getArtEntry,
  getSceneIdForTheme,
  getBannerIdForChapter,
} from '../src/data/art/artManifest.js';
import {
  buildArtImageSpec,
  getScenePreloadUrl,
  preloadActiveThemeScene,
  getPreloadedSceneUrls,
  resetPreloadedSceneUrlsForTest,
} from '../src/utils/artPreload.js';

describe('Phase 7A — Art Asset Pipeline', () => {
  it('verifies all art assets obey budgets, case sensitivity, and manifest integrity', async () => {
    const result = await verifyArtPipeline();
    assert.equal(result.ok, true, `Art check failed: ${result.errors.join('; ')}`);
    assert.equal(result.checkedManifestCount, 52);
    assert.equal(result.checkedFilesCount, 73);
    assert.equal(result.themeCount, 14);
  });

  it('keeps normalized filenames and reserves pending character slots safely', () => {
    const idleHana = getArtEntry('hana.idle');
    assert.ok(idleHana && idleHana.available);
    assert.equal(idleHana.src, '/art/hana/idle.webp');
    assert.equal(idleHana.thumbSrc, '/art/hana/idle-thumb.webp');

    const mochi = getArtEntry('codex.mochi.stand');
    assert.ok(mochi && mochi.available);
    assert.equal(mochi.src, '/art/characters/mochi-stand.webp');

    const yuki = getArtEntry('codex.yuki.explain');
    assert.ok(yuki && yuki.available);
    assert.equal(yuki.src, '/art/characters/yuki-explain.webp');

    const pendingIds = [
      'codex.kaede.stand',
      'codex.kaede.explain',
      'codex.rin.stand',
      'codex.rin.explain',
      'codex.kiri.stand',
      'codex.kiri.explain',
    ];
    for (const id of pendingIds) {
      const entry = getArtEntry(id);
      assert.ok(entry, `Missing pending slot ${id}`);
      assert.equal(entry.available, false);
      const spec = buildArtImageSpec(id);
      assert.equal(spec.resolvedSrc, null);
    }
  });

  it('maps every theme and chapter banner cleanly to available assets', () => {
    const expectedThemes = [
      'anime',
      'light',
      'dark',
      'sakura',
      'midnight-neon',
      'cyber-tokyo',
      'space-academy',
      'shonen-sunrise',
      'magical-star',
      'mecha-neon',
      'moonlit-shrine',
      'meadow-breeze',
      'retro-cel',
    ];
    for (const theme of expectedThemes) {
      assert.ok(THEME_SCENE_MAP[theme], `Missing THEME_SCENE_MAP for ${theme}`);
      const sceneId = getSceneIdForTheme(theme, 'light');
      const entry = ART_MANIFEST[sceneId];
      assert.ok(entry?.available, `Scene ${sceneId} for theme ${theme} must be available`);
    }
    assert.equal(getSceneIdForTheme('system', 'light'), 'scene.sakura-day');
    assert.equal(getSceneIdForTheme('system', 'dark'), 'scene.rainy-cafe');

    for (let ch = 1; ch <= 12; ch += 1) {
      const bannerId = getBannerIdForChapter(ch);
      const entry = ART_MANIFEST[bannerId];
      assert.ok(entry?.available, `Banner ${bannerId} for chapter ${ch} must be available`);
    }
  });

  it('builds responsive specs with intrinsic dimensions, thumb, sm, and srcSet variants', () => {
    const sceneSpec = buildArtImageSpec('scene.sakura-day', 'auto');
    assert.equal(sceneSpec.width, 1920);
    assert.equal(sceneSpec.height, 1080);
    assert.match(sceneSpec.srcSet, /sakura-day-sm\.webp \d+w, \/art\/scenes\/sakura-day\.webp 1920w/);

    const hanaThumb = buildArtImageSpec('hana.cheer', 'thumb');
    assert.equal(hanaThumb.resolvedSrc, '/art/hana/cheer-thumb.webp');
    assert.equal(hanaThumb.height, 256);

    const smScene = buildArtImageSpec('scene.space-academy', 'sm');
    assert.equal(smScene.resolvedSrc, '/art/scenes/space-academy-sm.webp');
    assert.equal(smScene.width, 960);
  });

  describe('idle single-theme scene preloader', () => {
    const origWindow = globalThis.window;
    const origDocument = globalThis.document;
    const origImage = globalThis.Image;
    const origNavDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    let loadedSrcs;

    beforeEach(() => {
      resetPreloadedSceneUrlsForTest();
      loadedSrcs = [];

      globalThis.document = { hidden: false };
      Object.defineProperty(globalThis, 'navigator', {
        value: { connection: { saveData: false } },
        configurable: true,
        writable: true,
      });
      globalThis.Image = class MockImage {
        set src(val) {
          loadedSrcs.push(val);
        }
      };
      globalThis.window = {
        innerWidth: 1366,
        requestIdleCallback: (cb) => {
          cb();
          return 1;
        },
        cancelIdleCallback: () => {},
        setTimeout,
        clearTimeout,
        matchMedia: () => ({ matches: false }),
      };
    });

    afterEach(() => {
      globalThis.window = origWindow;
      globalThis.document = origDocument;
      globalThis.Image = origImage;
      if (origNavDescriptor) {
        Object.defineProperty(globalThis, 'navigator', origNavDescriptor);
      }
    });

    it('preloads ONLY the active theme scene idempotently', () => {
      preloadActiveThemeScene('anime', 'light');
      assert.deepEqual(loadedSrcs, ['/art/scenes/sakura-day.webp']);
      assert.deepEqual(getPreloadedSceneUrls(), ['/art/scenes/sakura-day.webp']);

      // Second call for same theme does not duplicate preload
      preloadActiveThemeScene('anime', 'light');
      assert.equal(loadedSrcs.length, 1);

      // Small viewport selects -sm variant
      const mobileSpec = getScenePreloadUrl('space-academy', 'dark', 390);
      assert.equal(mobileSpec.url, '/art/scenes/space-academy-sm.webp');
    });

    it('skips speculative preloads when Save-Data is enabled', () => {
      Object.defineProperty(globalThis, 'navigator', {
        value: { connection: { saveData: true } },
        configurable: true,
        writable: true,
      });
      preloadActiveThemeScene('cyber-tokyo', 'dark');
      assert.equal(loadedSrcs.length, 0);
    });
  });
});
