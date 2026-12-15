import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  ART_MANIFEST,
  THEME_SCENE_MAP,
  getSceneIdForTheme,
  getBannerIdForChapter,
} from '../src/data/art/artManifest.js';
import { APP_VERSION, VERSION_HISTORY } from '../src/data/versionHistory.js';
import { canShowScene, canShowBanner, canShowSticker } from '../src/utils/artworkPolicy.js';
import { calculateTypingMetrics } from '../src/utils/typingMetrics.js';
import { getCurrentAnimalRank } from '../src/utils/animalRank.js';

function collectFiles(dir, ext) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, ext));
    } else if (entry.name.endsWith(ext)) {
      results.push(full);
    }
  }
  return results;
}

describe('Phase 7C.1 — Visual Polish, Glassmorphism & Brand Redesign', () => {
  it('bumps APP_VERSION, VERSION_HISTORY and package.json to 0.7.3', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    assert.equal(pkg.version, '0.7.3');
    assert.equal(APP_VERSION, '0.7.3');
    assert.equal(VERSION_HISTORY[0]?.version, '0.7.3');
  });

  it('defines enlarged CharacterDisplay size tokens (64px to 196px)', () => {
    const src = fs.readFileSync('src/components/companion/CharacterDisplay.jsx', 'utf8');
    for (const entry of ['xs: 64', 'sm: 88', 'md: 120', 'lg: 156', 'xl: 196']) {
      assert.ok(src.includes(entry), `Expected CharacterDisplay SIZE_TO_PX to include ${entry}`);
    }
  });

  it('uses main artwork variant and enlarged sizing across primary character placements', () => {
    const checks = [
      ['src/components/dashboard/DashboardHero.jsx', "'main'", '!h-[136px] sm:!h-[192px]'],
      ['src/components/dashboard/LearningPriorityCard.jsx', 'variant="main"', 'size={116}'],
      ['src/components/curriculum/AcademyHero.jsx', 'variant="main"', 'size={136}'],
      ['src/pages/ResultPage.jsx', 'variant="main"', '!h-[118px] md:!h-[180px]'],
      ['src/pages/StageDetailPage.jsx', 'variant="main"', 'size={128}'],
      ['src/pages/LessonDetailPage.jsx', 'variant="main"', 'size={128}'],
      ['src/components/common/QuickTestIntroModal.jsx', 'size={124}', 'size={80}'],
      ['src/components/animal/AnimalRankUpModal.jsx', 'size={124}', 'variant="main"'],
      ['src/components/layout/PracticeLayout.jsx', 'size={72}', 'variant="thumb"'],
    ];
    for (const [file, tokenA, tokenB] of checks) {
      const src = fs.readFileSync(file, 'utf8');
      assert.ok(src.includes(tokenA), `${file} missing ${tokenA}`);
      assert.ok(src.includes(tokenB), `${file} missing ${tokenB}`);
    }
  });

  it('defines glassmorphism CSS tokens, elevation surfaces, mobile cap and fallback rules', () => {
    const css = fs.readFileSync('src/styles/index.css', 'utf8');
    for (const token of [
      '--kp-radius-xl',
      '--kp-glass-bg',
      '--kp-glass-bg-raised',
      '--kp-glass-bg-strong',
      '--kp-glass-subtle',
      '--kp-glass-blur',
      '.kp-glass-panel',
      '.kp-glass-raised',
      '.kp-glass-hero',
      '.kp-glass-subtle',
      '@supports not (backdrop-filter: blur(1px))',
      '--kp-glass-blur: 7px',
    ]) {
      assert.ok(css.includes(token), `Missing CSS token/class: ${token}`);
    }
  });

  it('integrates ThemeBackdrop into Layout while keeping Focus Mode scene-free', () => {
    const layoutSrc = fs.readFileSync('src/components/layout/Layout.jsx', 'utf8');
    const backdropSrc = fs.readFileSync('src/components/art/ThemeBackdrop.jsx', 'utf8');
    const practiceSrc = fs.readFileSync('src/components/layout/PracticeLayout.jsx', 'utf8');

    assert.match(layoutSrc, /ThemeBackdrop/);
    assert.match(layoutSrc, /!hideAppChrome && <ThemeBackdrop \/>/);
    assert.match(backdropSrc, /if \(isFocusMode\) return null/);
    assert.match(backdropSrc, /if \(artworkLevel === 'off'\) return null/);
    assert.equal(practiceSrc.includes('ThemeBackdrop'), false);
    assert.equal(practiceSrc.includes('SceneBackdrop'), false);
  });

  it('maps every registered theme (including system light/dark) to an available scene ID', () => {
    for (const themeId of [...Object.keys(THEME_SCENE_MAP), 'system']) {
      const id = getSceneIdForTheme(themeId, 'light');
      const entry = ART_MANIFEST[id];
      assert.ok(entry?.available, `Missing available scene for theme ${themeId}: ${id}`);
    }
    assert.ok(ART_MANIFEST[THEME_SCENE_MAP.light]?.available, 'Light theme must resolve to an active scene');
    for (let ch = 1; ch <= 12; ch += 1) {
      const bannerId = getBannerIdForChapter(ch);
      assert.ok(ART_MANIFEST[bannerId]?.available, `Missing available banner for chapter ${ch}`);
    }
    assert.equal(canShowScene('full'), true);
    assert.equal(canShowScene('minimal'), false);
    assert.equal(canShowBanner('full'), true);
    assert.equal(canShowSticker('full'), true);
  });

  it('replaces legacy bolt/logo artwork with bespoke KeyPilotLogo across chrome and icons', () => {
    const logoSrc = fs.readFileSync('src/components/brand/KeyPilotLogo.jsx', 'utf8');
    assert.match(logoSrc, /variant = 'horizontal'/);
    assert.match(logoSrc, /viewBox="0 0 64 64"/);

    for (const chromeFile of [
      'src/components/layout/Sidebar.jsx',
      'src/components/layout/TopBar.jsx',
      'src/components/layout/Layout.jsx',
      'src/components/art/RouteFallback.jsx',
    ]) {
      const src = fs.readFileSync(chromeFile, 'utf8');
      assert.match(src, /KeyPilotLogo/, `${chromeFile} must render KeyPilotLogo`);
    }

    const faviconSvg = fs.readFileSync('public/favicon.svg', 'utf8');
    const iconsSvg = fs.readFileSync('public/icons.svg', 'utf8');
    assert.equal(faviconSvg.includes('#863bff'), false, 'Legacy Vite/bolt purple hex must not remain in favicon.svg');
    assert.match(faviconSvg, /viewBox="0 0 64 64"/);
    assert.match(iconsSvg, /id="keypilot-emblem"/);
  });

  it('contains zero hard-coded hex color literals across UI components, brand, art, and pages', () => {
    const jsxFiles = [
      ...collectFiles('src/components', '.jsx'),
      ...collectFiles('src/pages', '.jsx'),
    ].filter((file) => !file.includes(`${path.sep}effects${path.sep}`));
    for (const file of jsxFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(
        /#[0-9a-fA-F]{3,8}\b/.test(src),
        false,
        `Found hard-coded hex color in ${file}`
      );
    }
  });

  it('preserves typing metric formulas and animal speed rank gating unchanged', () => {
    const metrics = calculateTypingMetrics({
      correctChars: 250,
      correctKeystrokes: 95,
      incorrectKeystrokes: 5,
      elapsedSeconds: 60,
    });
    assert.equal(metrics.wpm, 50);
    assert.equal(metrics.accuracy, 95);

    const lockedRank = getCurrentAnimalRank([
      { id: 'r1', wpm: 80, accuracy: 96, durationSeconds: 60 },
      { id: 'r2', wpm: 85, accuracy: 97, durationSeconds: 60 },
    ]);
    assert.equal(lockedRank.qualified, false);

    const qualifiedRank = getCurrentAnimalRank([
      { id: 'q1', wpm: 62, accuracy: 94, durationSeconds: 60 },
      { id: 'q2', wpm: 68, accuracy: 95, durationSeconds: 60 },
      { id: 'q3', wpm: 72, accuracy: 96, durationSeconds: 60 },
    ]);
    assert.equal(qualifiedRank.qualified, true);
    assert.equal(qualifiedRank.rank.id, 'cheetah');
  });
});
