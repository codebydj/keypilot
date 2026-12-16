import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { ART_MANIFEST } from '../src/data/art/artManifest.js';
import { resolveCharacterArt } from '../src/data/companion/companionAssets.js';
import {
  HANA_EXPRESSIONS,
  MANGA_BUBBLE_LINES,
  pickMochiDialogue,
  pickYukiDialogue,
  resolveMangaBubbleVariant,
} from '../src/data/companion/dialogue.js';
import { STICKER_BY_TOAST_TYPE, resolveArtworkLevel } from '../src/utils/artworkPolicy.js';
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

describe('Phase 7E — Complete Anime Character Artwork Integration (v0.8.0)', () => {
  it('tracks Phase 7E changelog entry cleanly in VERSION_HISTORY', () => {
    assert.ok(VERSION_HISTORY.some((entry) => entry.version === '0.8.0'));
  });

  it('verifies all available manifest assets exist on disk and keeps missing characters unavailable', () => {
    for (const [id, entry] of Object.entries(ART_MANIFEST)) {
      if (entry.available) {
        const diskPath = path.join('public', entry.src.replace(/^\//, ''));
        assert.ok(fs.existsSync(diskPath), `Available asset missing on disk: ${id} -> ${diskPath}`);
        if (entry.thumbSrc) {
          assert.ok(fs.existsSync(path.join('public', entry.thumbSrc.replace(/^\//, ''))));
        }
        if (entry.smSrc) {
          assert.ok(fs.existsSync(path.join('public', entry.smSrc.replace(/^\//, ''))));
        }
      }
    }

    for (const expr of HANA_EXPRESSIONS) {
      assert.equal(resolveCharacterArt({ character: 'hana', expression: expr }).available, true);
    }
    for (const pipExpr of ['idle', 'happy', 'alert', 'thinking', 'sleepy', 'wave']) {
      assert.equal(resolveCharacterArt({ character: 'pip', expression: pipExpr }).available, true);
    }
    for (const codexAvail of ['mochi-stand', 'mochi-explain', 'yuki-stand', 'yuki-explain']) {
      assert.equal(resolveCharacterArt({ character: 'codex', expression: codexAvail }).available, true);
    }
    for (const codexMissing of [
      'kaede-stand',
      'kaede-explain',
      'rin-stand',
      'rin-explain',
      'kiri-stand',
      'kiri-explain',
    ]) {
      assert.equal(
        resolveCharacterArt({ character: 'codex', expression: codexMissing }).available,
        false,
        `Unavailable character ${codexMissing} must stay unavailable`
      );
    }
  });

  it('integrates Mochi, Yuki, all Pip poses, Hana missions, stickers, and guards against missing character renders', () => {
    const analyticsSrc = fs.readFileSync('src/pages/AnalyticsPage.jsx', 'utf8');
    const lessonsSrc = fs.readFileSync('src/pages/LessonsPage.jsx', 'utf8');
    const missionsSrc = fs.readFileSync('src/pages/DailyMissionsPage.jsx', 'utf8');
    const breakSrc = fs.readFileSync('src/components/common/BreakReminderBanner.jsx', 'utf8');
    const resultSrc = fs.readFileSync('src/pages/ResultPage.jsx', 'utf8');
    const weakSrc = fs.readFileSync('src/pages/WeakKeysPage.jsx', 'utf8');
    const quickSrc = fs.readFileSync('src/pages/QuickTest.jsx', 'utf8');

    assert.ok(analyticsSrc.includes('mochi-explain'));
    assert.ok(analyticsSrc.includes('mochi-stand'));
    assert.ok(lessonsSrc.includes('CurriculumSection'));
    assert.ok(lessonsSrc.includes('AcademyHero'));
    assert.ok(missionsSrc.includes('HanaCompanion'));
    assert.ok(missionsSrc.includes('sticker.heart'));
    assert.ok(breakSrc.includes('pip'));
    assert.ok(breakSrc.includes('sleepy'));
    assert.ok(breakSrc.includes('sticker.sleepy'));
    assert.ok(resultSrc.includes('sticker.sweat'));
    assert.ok(resultSrc.includes('sticker.sparkle'));
    assert.ok(weakSrc.includes('bubbleVariant'));
    assert.ok(quickSrc.includes('PipCompanion'));

    // Never display missing Kaede, Rin, or Kiri portraits in JSX pages/components
    const jsxFiles = [
      ...collectFiles('src/components', '.jsx'),
      ...collectFiles('src/pages', '.jsx'),
    ];
    for (const file of jsxFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(/kaede-|rin-|kiri-|codex\.(kaede|rin|kiri)/.test(src), false, `Referenced missing char in ${file}`);
    }
  });

  it('supports all 8 MangaBubble variants, Focus Mode suppression, Save-Data policy, and game/character dialogues', () => {
    const bubbleSrc = fs.readFileSync('src/components/companion/MangaBubble.jsx', 'utf8');
    for (const variant of [
      'speech',
      'thought',
      'question',
      'motivation',
      'surprise',
      'warning',
      'celebration',
      'teaching',
    ]) {
      assert.ok(bubbleSrc.includes(`${variant}:`), `Missing MangaBubble variant: ${variant}`);
    }
    assert.ok(bubbleSrc.includes('isFocusMode'));
    assert.ok(bubbleSrc.includes('showCompanionBubbles === false'));

    assert.ok(MANGA_BUBBLE_LINES.game_victory.length >= 3);
    assert.ok(MANGA_BUBBLE_LINES.game_failure.length >= 3);
    assert.equal(resolveMangaBubbleVariant('game_victory', 'celebrate'), 'celebration');
    assert.equal(resolveMangaBubbleVariant('game_failure', 'worried'), 'warning');
    assert.equal(resolveMangaBubbleVariant('teaching', 'focused'), 'teaching');

    assert.ok(pickMochiDialogue({ sessionsCount: 0 }).length > 10);
    assert.ok(pickMochiDialogue({ sessionsCount: 4, avgWpm: 52, avgAccuracy: 96 }).includes('52 WPM'));
    const yuki0 = pickYukiDialogue({ completedLessons: 3, totalLessons: 36 }, 0);
    const yuki1 = pickYukiDialogue({ completedLessons: 3, totalLessons: 36 }, 1);
    assert.ok(yuki0.length > 10 && yuki1.length > 10);
    assert.notEqual(yuki0, yuki1);
    assert.equal(resolveArtworkLevel(undefined, true), 'minimal');
    assert.equal(resolveArtworkLevel('full', true), 'full');
    assert.ok(Object.values(STICKER_BY_TOAST_TYPE).length >= 10);
  });

  it('documents all missing assets & prompts in docs/MISSING_ART_PROMPTS.md and preserves core logic', () => {
    const doc = fs.readFileSync('docs/MISSING_ART_PROMPTS.md', 'utf8');
    for (const name of ['kaede-stand', 'kaede-explain', 'rin-stand', 'rin-explain', 'kiri-stand', 'kiri-explain']) {
      assert.ok(doc.includes(name), `Missing prompt section for ${name}`);
    }

    assert.equal(ALL_STAGES.length, 684);
    const jsxFiles = [
      ...collectFiles('src/components', '.jsx'),
      ...collectFiles('src/pages', '.jsx'),
    ].filter((file) => !file.includes(`${path.sep}effects${path.sep}`));
    for (const file of jsxFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(src), false, `Found hex color in ${file}`);
    }

    const metrics = calculateTypingMetrics({
      correctChars: 250,
      correctKeystrokes: 95,
      incorrectKeystrokes: 5,
      elapsedSeconds: 60,
    });
    assert.equal(metrics.wpm, 50);

    const rank = getCurrentAnimalRank([
      { id: '1', wpm: 45, accuracy: 92, durationSeconds: 60 },
      { id: '2', wpm: 48, accuracy: 94, durationSeconds: 60 },
      { id: '3', wpm: 50, accuracy: 96, durationSeconds: 60 },
    ]);
    assert.equal(rank.rank.id, 'deer');
  });
});
