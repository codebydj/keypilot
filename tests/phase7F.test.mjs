import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { verifyArtPipeline, CATEGORY_BUDGETS } from '../scripts/check-art.mjs';
import { normalizeArtFilename, getLogicalId, ART_BUDGETS } from '../scripts/optimize-art.mjs';
import { ART_MANIFEST } from '../src/data/art/artManifest.js';
import { resolveCharacterArt } from '../src/data/companion/companionAssets.js';
import {
  COMPANION_ITEM_STICKER_IDS,
  resolveAvailableArt,
  resolveAvailableBanner,
  resolveAvailableScene,
} from '../src/utils/artworkPolicy.js';
import { ALL_STAGES } from '../src/data/curriculum/index.js';
import { APP_VERSION, VERSION_HISTORY } from '../src/data/versionHistory.js';
import { calculateTypingMetrics } from '../src/utils/typingMetrics.js';
import { getCurrentAnimalRank } from '../src/utils/animalRank.js';

function collectFiles(dir, ext) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full, ext));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

describe('Phase 7F — Art Pack Expansion Pipeline, Prompts & Selective Integration (v0.8.1)', () => {
  it('tracks 0.8.1 Phase 7F entry cleanly in VERSION_HISTORY', () => {
    assert.ok(VERSION_HISTORY.some((v) => v.version === '0.8.1'));
  });

  it('provides prioritized Phase 7F prompt document covering all 5 groups and character/game targets', () => {
    const promptsDoc = fs.readFileSync('docs/PHASE_7F_ART_PROMPTS.md', 'utf8');
    for (const heading of [
      'Priority P0 — Character Expansion',
      'Priority P1 — Environment Expansion',
      'Priority P1 — Banner Expansion',
      'Priority P2 — Game Card Artwork',
      'Priority P3 — Reward & Collectible Artwork',
    ]) {
      assert.ok(promptsDoc.includes(heading), `Missing section in PHASE_7F_ART_PROMPTS.md: ${heading}`);
    }

    for (const token of [
      'kaede-stand',
      'kaede-explain',
      'rin-stand',
      'rin-explain',
      'kiri-stand',
      'kiri-explain',
      'mochi-celebrate',
      'yuki-reading',
      'arcade-world',
      'programmer-room',
      'victory-arena',
      'dojo-zen',
      'starlight-bridge',
      'banner-arcade',
      'banner-programmer',
      'banner-victory',
      'space-typing-race',
      'falling-word-defense',
      'typing-boss-battle',
      'keyboard-dungeon',
      'word-survival',
      'digital-treasure-hunt',
      'item-wing-badge',
      'season-spring',
    ]) {
      assert.ok(promptsDoc.includes(token), `Missing target prompt entry: ${token}`);
    }
  });

  it('validates image filenames, logical IDs, category budgets, dimensions, and transparency alpha channels', async () => {
    assert.equal(normalizeArtFilename('Kaede_Explain Master.PNG'), 'kaede-explain-master.webp');
    assert.equal(normalizeArtFilename('Space Typing Race.jpg'), 'space-typing-race.webp');
    assert.equal(getLogicalId('games', 'space-typing-race.webp'), 'game.space-typing-race');
    assert.equal(getLogicalId('rewards', 'item-wing-badge.webp'), 'reward.item-wing-badge');

    assert.ok(ART_BUDGETS.games && CATEGORY_BUDGETS.games);
    assert.ok(ART_BUDGETS.rewards && CATEGORY_BUDGETS.rewards);

    const artResult = await verifyArtPipeline();
    assert.equal(artResult.ok, true, artResult.errors.join('; '));
    assert.equal(artResult.alphaVerifiedCount, 30);
    assert.equal(artResult.checkedManifestCount, 52);
    assert.equal(artResult.checkedFilesCount, 73);
  });

  it('uses family-scoped fallback for Mochi/Yuki while keeping pending Kaede/Rin/Kiri unavailable', () => {
    const mochiHappy = resolveCharacterArt({ character: 'codex', expression: 'mochi-happy' });
    assert.equal(mochiHappy.available, true);
    assert.equal(mochiHappy.id, 'codex.mochi.stand');
    assert.equal(mochiHappy.usedFallback, true);

    const yukiReading = resolveCharacterArt({ character: 'codex', expression: 'yuki-reading' });
    assert.equal(yukiReading.available, true);
    assert.equal(yukiReading.id, 'codex.yuki.stand');
    assert.equal(yukiReading.usedFallback, true);

    for (const pending of [
      'kaede-stand',
      'kaede-cheer',
      'rin-stand',
      'rin-challenge',
      'kiri-stand',
      'kiri-mysterious',
    ]) {
      const res = resolveCharacterArt({ character: 'codex', expression: pending });
      assert.equal(res.available, false, `${pending} must remain unavailable until real artwork is added`);
    }
  });

  it('resolves banners, scenes, game cards, and companion items safely without inventing unavailable paths', () => {
    assert.equal(resolveAvailableBanner('banner.programmer', 'banner.night'), 'banner.night');
    assert.equal(resolveAvailableBanner('banner.arcade', 'banner.stars'), 'banner.stars');
    assert.equal(resolveAvailableScene('scene.arcade-world', 'scene.space-academy'), 'scene.space-academy');
    assert.equal(resolveAvailableArt('game.space-typing-race', 'sticker.flame'), 'sticker.flame');
    for (const stickerId of Object.values(COMPANION_ITEM_STICKER_IDS)) {
      assert.equal(ART_MANIFEST[stickerId]?.available, true, `Expected sticker ${stickerId} to be available`);
    }

    const programmerSrc = fs.readFileSync('src/pages/ProgrammerPage.jsx', 'utf8');
    const gamesSrc = fs.readFileSync('src/pages/GamesPage.jsx', 'utf8');
    const inventorySrc = fs.readFileSync('src/pages/InventoryPage.jsx', 'utf8');
    assert.ok(programmerSrc.includes('resolveAvailableBanner'));
    assert.ok(gamesSrc.includes('resolveAvailableArt'));
    assert.ok(inventorySrc.includes('COMPANION_ITEM_STICKER_IDS'));
  });

  it('preserves 684 stages, metrics, animal ranks, and zero hard-coded hex colors', () => {
    assert.equal(ALL_STAGES.length, 684);
    const metrics = calculateTypingMetrics({
      correctChars: 250,
      correctKeystrokes: 100,
      incorrectKeystrokes: 0,
      elapsedSeconds: 60,
    });
    assert.equal(metrics.wpm, 50);
    assert.equal(metrics.accuracy, 100);
    assert.equal(getCurrentAnimalRank([]).qualified, false);

    const jsxFiles = [
      ...collectFiles('src/components', '.jsx'),
      ...collectFiles('src/pages', '.jsx'),
    ].filter((file) => !file.includes(`src${path.sep}components${path.sep}effects${path.sep}`));
    for (const file of jsxFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(/#[0-9a-f]{3,8}\b/i.test(src), false, `Hard-coded hex found in ${file}`);
    }
  });
});
