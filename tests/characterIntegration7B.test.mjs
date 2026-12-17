import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ART_MANIFEST } from '../src/data/art/artManifest.js';
import {
  HANA_EXPRESSION_TO_ART_ID,
  PIP_EXPRESSION_TO_ART_ID,
  SPOT_EXPRESSION_TO_ART_ID,
  resolveCharacterArt,
  buildCharacterAltText,
} from '../src/data/companion/companionAssets.js';
import {
  pickContextualDialogue,
  pickPipDialogue,
  resolveHanaSituation,
} from '../src/data/companion/dialogue.js';
import { buildArtImageSpec } from '../src/utils/artPreload.js';
import { getAnimalRank } from '../src/utils/animalRank.js';

describe('Phase 7B — Character Artwork Integration', () => {
  it('1 & 4. resolves all Hana, Pip, and Spot expressions cleanly from ART_MANIFEST', () => {
    for (const [expr, expectedId] of Object.entries(HANA_EXPRESSION_TO_ART_ID)) {
      const res = resolveCharacterArt({ character: 'hana', expression: expr });
      assert.equal(res.id, expectedId);
      assert.equal(res.available, true, `Expected ${expectedId} to be available`);
      assert.equal(res.usedFallback, false);
    }

    for (const [expr, expectedId] of Object.entries(PIP_EXPRESSION_TO_ART_ID)) {
      const res = resolveCharacterArt({ character: 'pip', expression: expr });
      assert.equal(res.id, expectedId);
      assert.equal(res.available, true, `Expected ${expectedId} to be available`);
      assert.equal(res.usedFallback, false);
    }

    for (const [expr, expectedId] of Object.entries(SPOT_EXPRESSION_TO_ART_ID)) {
      const res = resolveCharacterArt({ character: 'spot', expression: expr });
      assert.equal(res.id, expectedId);
      assert.equal(res.available, true, `Expected ${expectedId} to be available`);
      assert.equal(res.usedFallback, false);
    }
  });

  it('2. falls back gracefully for unknown or missing artwork IDs without broken URLs', () => {
    const hanaUnknown = resolveCharacterArt({ character: 'hana', expression: 'nonexistent-pose' });
    assert.equal(hanaUnknown.id, 'hana.idle');
    assert.equal(hanaUnknown.available, true);
    assert.equal(hanaUnknown.usedFallback, true);
    assert.equal(hanaUnknown.fallbackSvgExpression, 'nonexistent-pose');

    const pipUnknown = resolveCharacterArt({ character: 'pip', expression: 'galactic-backflip' });
    assert.equal(pipUnknown.id, 'pip.idle');
    assert.equal(pipUnknown.available, true);
    assert.equal(pipUnknown.usedFallback, true);

    const missingExplicit = resolveCharacterArt({ character: 'hana', artId: 'hana.does_not_exist' });
    assert.equal(missingExplicit.available, false);
    assert.equal(missingExplicit.entry, null);
    assert.equal(missingExplicit.usedFallback, true);
  });

  it('3. handles unavailable reserved manifest slots cleanly', () => {
    const pendingKaede = resolveCharacterArt({ character: 'codex', expression: 'kaede-stand' });
    assert.equal(pendingKaede.id, 'codex.kaede.stand');
    assert.equal(pendingKaede.available, false);
    assert.equal(pendingKaede.usedFallback, true);

    const spec = buildArtImageSpec('codex.kaede.stand');
    assert.equal(spec.resolvedSrc, null);
  });

  it('5. builds crisp responsive thumbnail and main specs cleanly', () => {
    const thumbHana = buildArtImageSpec('hana.cheer', 'thumb');
    assert.equal(thumbHana.resolvedSrc, '/art/hana/cheer-thumb.webp');
    assert.equal(thumbHana.height, 256);
    assert.ok(thumbHana.width > 0);

    const mainHana = buildArtImageSpec('hana.cheer', 'main');
    assert.equal(mainHana.resolvedSrc, '/art/hana/cheer.webp');
    assert.equal(mainHana.height, 800);

    const thumbPip = buildArtImageSpec('pip.thinking', 'thumb');
    assert.equal(thumbPip.resolvedSrc, '/art/pip/pip-thinking-thumb.webp');
    assert.equal(thumbPip.width, 256);
    assert.equal(thumbPip.height, 256);
  });

  it('replaces the inline mascot drawing with Hana artwork and a celebratory sticker', () => {
    const mascotSrc = fs.readFileSync(
      new URL('../src/components/common/AnimeMascot.jsx', import.meta.url),
      'utf8'
    );

    assert.ok(mascotSrc.includes('resolveCharacterArt'));
    assert.ok(mascotSrc.includes("buildArtImageSpec('sticker.sparkle'"));
    assert.equal(mascotSrc.includes('<svg'), false);
    assert.equal(buildArtImageSpec('hana.idle', 'thumb').resolvedSrc, '/art/hana/idle-thumb.webp');
  });

  it('6 & 9. uses Art + CharacterDisplay (no hardcoded /art/ paths) and keeps below-the-fold lazy', () => {
    const componentsToInspect = [
      '../src/components/companion/CharacterDisplay.jsx',
      '../src/components/companion/HanaCompanion.jsx',
      '../src/components/companion/PipCompanion.jsx',
      '../src/components/companion/HanaPanel.jsx',
      '../src/components/dashboard/DashboardHero.jsx',
      '../src/components/dashboard/LearningPriorityCard.jsx',
      '../src/components/dashboard/RecentSessionsCard.jsx',
      '../src/components/curriculum/AcademyHero.jsx',
      '../src/components/curriculum/CurriculumSection.jsx',
      '../src/pages/PassagesPage.jsx',
      '../src/pages/WeakKeysPage.jsx',
    ];

    for (const rel of componentsToInspect) {
      const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
      assert.equal(/\/art\/[a-z0-9/_-]+\.webp/i.test(src), false, `Found hardcoded art path in ${rel}`);
    }

    const artSrc = fs.readFileSync(new URL('../src/components/art/Art.jsx', import.meta.url), 'utf8');
    assert.ok(artSrc.includes("loading={priority ? 'eager' : 'lazy'}"));
    assert.ok(artSrc.includes('decoding="async"'));
    assert.ok(artSrc.includes('fetchPriority={priority ? \'high\' : undefined}'));
  });

  it('7. generates accessible alt text and respects decorative mode', () => {
    assert.equal(
      buildCharacterAltText({ character: 'hana', expression: 'celebrate' }),
      'Hana companion (celebrate)'
    );
    assert.equal(
      buildCharacterAltText({ character: 'pip', expression: 'thinking' }),
      'Pip companion mascot (thinking)'
    );
    assert.equal(
      buildCharacterAltText({
        character: 'spot',
        expression: 'empty-passages',
        entry: ART_MANIFEST['spot.empty-passages'],
      }),
      'Pip illustration: Empty Passages'
    );

    const artSrc = fs.readFileSync(new URL('../src/components/art/Art.jsx', import.meta.url), 'utf8');
    assert.ok(artSrc.includes("decorative ? ''"));
    assert.ok(artSrc.includes("aria-hidden={decorative ? 'true' : undefined}"));
  });

  it('8. new & updated UI components support all themes with zero hard-coded hex colors', () => {
    const themedFiles = [
      '../src/components/companion/CharacterDisplay.jsx',
      '../src/components/companion/HanaCompanion.jsx',
      '../src/components/companion/PipCompanion.jsx',
      '../src/components/companion/HanaPanel.jsx',
      '../src/components/dashboard/DashboardHero.jsx',
      '../src/components/dashboard/LearningPriorityCard.jsx',
      '../src/components/dashboard/DashboardMissions.jsx',
      '../src/components/dashboard/RecentSessionsCard.jsx',
      '../src/components/curriculum/AcademyHero.jsx',
      '../src/components/curriculum/CurriculumSection.jsx',
    ];
    for (const rel of themedFiles) {
      const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
      assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false, `Found hard-coded hex in ${rel}`);
    }
  });

  it('11 & 12. preserves Animal Speed Rank & Dashboard integration cleanly alongside deterministic dialogue', () => {
    const dashSrc = fs.readFileSync(new URL('../src/pages/Dashboard.jsx', import.meta.url), 'utf8');
    assert.ok(dashSrc.includes('AnimalRankCard'));
    assert.ok(dashSrc.includes('DashboardHero'));
    assert.ok(dashSrc.includes('LearningPriorityCard'));
    assert.ok(dashSrc.includes('DashboardMissions'));
    assert.ok(dashSrc.includes('GamesSpotlight'));

    // Deterministic dialogue across repeated render calls (no Math.random())
    const d1 = pickContextualDialogue('dashboard_welcome', {
      hasProgress: true,
      latestWpm: 62,
      avgAccuracy: 97,
      streakDays: 4,
      nextTitle: 'Stage 12',
      dateKey: '2026-12-16',
      totalSessions: 5,
      hour: 10,
    });
    const d2 = pickContextualDialogue('dashboard_welcome', {
      hasProgress: true,
      latestWpm: 62,
      avgAccuracy: 97,
      streakDays: 4,
      nextTitle: 'Stage 12',
      dateKey: '2026-12-16',
      totalSessions: 5,
      hour: 10,
    });
    assert.equal(d1, d2);
    assert.ok(d1.length > 10);

    const pip1 = pickPipDialogue('weak_keys', { weakestKey: 'q', weakestAcc: 72 }, 0);
    const pip2 = pickPipDialogue('weak_keys', { weakestKey: 'q', weakestAcc: 72 }, 1);
    assert.notEqual(pip1, pip2);

    assert.equal(resolveHanaSituation({ latestWpm: 72, avgAccuracy: 97, hour: 14 }), 'surprised');
    assert.equal(getAnimalRank(65)?.id, 'cheetah');
  });
});
