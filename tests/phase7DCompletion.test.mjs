import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  ALL_STAGES,
  CURRICULUM_SECTIONS,
  TOTAL_CURRICULUM_STAGES,
  getStageById,
  getNextStage,
  isStageUnlocked,
} from '../src/data/curriculum/index.js';
import { PRACTICE_MODES, FINGER_PRACTICE_OPTIONS } from '../src/data/keyboard/keyboardExercises.js';
import { getFingerGuidanceForChar } from '../src/data/keyboard/fingerMapping.js';
import { computeMasteryRecommendation } from '../src/utils/masteryRecommendations.js';
import { saveStageAttemptAndProgress, getStageUnlocks, getStageProgress } from '../src/utils/storage.js';
import { APP_VERSION, VERSION_HISTORY } from '../src/data/versionHistory.js';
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

describe('Phase 7D Completion (v0.7.5)', () => {
  it('preserves 0.7.5 Phase 7D Completion entry in VERSION_HISTORY', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    assert.ok(pkg.version);
    assert.ok(APP_VERSION);
    assert.ok(VERSION_HISTORY.some((entry) => entry.version === '0.7.5'));
  });

  it('validates all 684 stages, preserves 1-600 IDs/sections, and unlocks Stage 601 smoothly', () => {
    assert.equal(TOTAL_CURRICULUM_STAGES, 684);
    assert.equal(ALL_STAGES.length, 684);
    assert.equal(CURRICULUM_SECTIONS.length, 12);
    assert.equal(ALL_STAGES[0].id, 'stage-001');
    assert.equal(ALL_STAGES[599].id, 'stage-600');
    assert.equal(ALL_STAGES[600].id, 'stage-601');
    assert.equal(ALL_STAGES[683].id, 'stage-684');
    assert.equal(ALL_STAGES[599].sectionId, 'advanced-paragraphs');
    assert.equal(ALL_STAGES[600].sectionId, 'speed-accuracy-mastery');
    assert.equal(ALL_STAGES[683].sectionId, 'speed-accuracy-mastery');

    const ids = new Set();
    for (let i = 0; i < ALL_STAGES.length; i += 1) {
      const stage = ALL_STAGES[i];
      assert.equal(stage.stageNumber, i + 1);
      assert.equal(ids.has(stage.id), false, `Duplicate stage id: ${stage.id}`);
      ids.add(stage.id);
      if (!stage.isInfoStage) {
        assert.ok(typeof stage.exerciseText === 'string' && stage.exerciseText.trim().length >= 15, `Invalid text on ${stage.id}`);
      }
      assert.ok(stage.title && stage.objective && stage.sectionTitle);
      if (i > 0) {
        assert.equal(stage.unlockRequirement, ALL_STAGES[i - 1].id);
      } else {
        assert.equal(stage.unlockRequirement, null);
      }
    }

    assert.equal(getNextStage('stage-600')?.id, 'stage-601');
    assert.equal(getNextStage('stage-684'), null);

    // Passing stage-600 persists stage-600 completion and unlocks stage-601 cleanly
    const origLs = globalThis.localStorage;
    globalThis.localStorage = createMemoryStorage();
    try {
      const stage600 = getStageById('stage-600');
      saveStageAttemptAndProgress(
        stage600,
        { passed: true, stars: 5, score: 960 },
        { wpm: 62, accuracy: 96, elapsedSeconds: 30, correctKeystrokes: 160, incorrectKeystrokes: 5 }
      );
      const progress = getStageProgress();
      const unlocks = getStageUnlocks();
      assert.equal(progress['stage-600']?.completed, true);
      assert.equal(unlocks['stage-601'], true);
      assert.equal(isStageUnlocked(getStageById('stage-601'), progress, unlocks), true);
      assert.equal(isStageUnlocked(getStageById('stage-602'), progress, unlocks), false);
    } finally {
      globalThis.localStorage = origLs;
    }
  });

  it('keeps both key-drill & real-world learning styles and dual keyboard/hand guidance synchronized', () => {
    assert.ok(PRACTICE_MODES.length >= 8);
    assert.ok(FINGER_PRACTICE_OPTIONS.length === 8);

    const lowerA = getFingerGuidanceForChar('a');
    assert.equal(lowerA.finger.id, 'left-pinky');
    assert.equal(lowerA.movement, 'Home Row');

    const upperQ = getFingerGuidanceForChar('Q');
    assert.equal(upperQ.finger.id, 'left-pinky');
    assert.equal(upperQ.shiftKeyId, 'ShiftRight');
    assert.match(upperQ.movement, /Shift.*Reach Up/);

    const space = getFingerGuidanceForChar(' ');
    assert.equal(space.movement, 'Thumb Tap');

    const enter = getFingerGuidanceForChar('\n');
    assert.equal(enter.finger.id, 'right-pinky');

    const fingerGuideSrc = fs.readFileSync('src/components/keyboard/FingerGuide.jsx', 'utf8');
    const virtualKbSrc = fs.readFileSync('src/components/keyboard/VirtualKeyboard.jsx', 'utf8');
    assert.ok(fingerGuideSrc.includes('renderMiniHand'));
    assert.ok(fingerGuideSrc.includes('guidance?.movement'));
    assert.ok(virtualKbSrc.includes('upcomingChar'));
  });

  it('upgrades TypingArea spacing, 3-line practice framing, and page Skeleton loaders', () => {
    const typingSrc = fs.readFileSync('src/components/typing/TypingArea.jsx', 'utf8');
    const layoutHelperSrc = fs.readFileSync('src/utils/typingLayout.js', 'utf8');
    assert.ok(typingSrc.includes('data-typing-layout'));
    assert.ok(typingSrc.includes('lineHeight: 1.65'));
    assert.ok(typingSrc.includes('overflow-hidden') && typingSrc.includes('translateY('));
    assert.ok(layoutHelperSrc.includes('clamp(24px,'));

    const skeletonSrc = fs.readFileSync('src/components/ui/Skeleton.jsx', 'utf8');
    const fallbackSrc = fs.readFileSync('src/components/art/RouteFallback.jsx', 'utf8');
    const appSrc = fs.readFileSync('src/App.jsx', 'utf8');
    for (const sym of [
      'DashboardSkeleton',
      'LessonsSkeleton',
      'AchievementsSkeleton',
      'AnalyticsSkeleton',
      'GamesSkeleton',
      'PAGE_SKELETONS',
    ]) {
      assert.ok(skeletonSrc.includes(sym), `Missing skeleton export: ${sym}`);
    }
    assert.ok(fallbackSrc.includes('PAGE_SKELETONS'));
    assert.ok(appSrc.includes('section="dashboard"'));
    assert.ok(appSrc.includes('section="lessons"'));
    assert.ok(appSrc.includes('section="achievements"'));
    assert.ok(appSrc.includes('section="analytics"'));
    assert.ok(appSrc.includes('section="games"'));
  });

  it('computes deterministic mastery recommendations using weak keys, speed/accuracy, recent history, and fallbacks', () => {
    // 1. Insufficient data -> fallback to Stage 1
    const fallbackRec = computeMasteryRecommendation({
      stages: ALL_STAGES,
      stageProgress: {},
      sessions: [],
      keyboardStats: {},
    });
    assert.equal(fallbackRec.focusKind, 'starter-fallback');
    assert.equal(fallbackRec.stage.id, 'stage-001');

    // 2. Weak key detected among learned keys (>= 10 samples, < 85% accuracy); untaught 'o'/'r' ignored
    const weakRec = computeMasteryRecommendation({
      stages: ALL_STAGES,
      stageProgress: { 'stage-001': { completed: true } },
      sessions: [{ id: 's1', type: 'stage', stageId: 'stage-001', wpm: 35, accuracy: 86, timestamp: '2026-12-16T08:00:00Z' }],
      keyboardStats: {
        f: { total: 15, correct: 10, incorrect: 5, lastPracticedAt: '2026-12-16T08:00:00Z' },
        r: { total: 20, correct: 5, incorrect: 15, lastPracticedAt: '2026-12-16T08:00:00Z' },
      },
    });
    assert.equal(weakRec.focusKind, 'weak-keys');
    assert.equal(weakRec.telemetrySnapshot.weakestKey, 'f');
    assert.equal(weakRec.stage.id, 'stage-002');
    assert.ok(weakRec.secondaryAction?.to === '/weak-keys');

    // 3. Just completed adaptive drill -> avoids repeating adaptive recommendation loop
    const postAdaptiveRec = computeMasteryRecommendation({
      stages: ALL_STAGES,
      stageProgress: { 'stage-001': { completed: true } },
      sessions: [
        { id: 's2', type: 'adaptive', wpm: 32, accuracy: 82, timestamp: '2026-12-16T08:10:00Z' },
        { id: 's1', type: 'stage', stageId: 'stage-001', wpm: 34, accuracy: 84, timestamp: '2026-12-16T08:00:00Z' },
      ],
      keyboardStats: { q: { total: 15, correct: 10, incorrect: 5 } },
    });
    assert.equal(postAdaptiveRec.focusKind, 'accuracy-consolidation');
    assert.equal(isStageUnlocked(postAdaptiveRec.stage, { 'stage-001': { completed: true } }, {}), true);

    // 4. High pace & accuracy
    const fastRec = computeMasteryRecommendation({
      stages: ALL_STAGES,
      stageProgress: { 'stage-001': { completed: true } },
      sessions: [
        { id: 's2', type: 'stage', stageId: 'stage-001', wpm: 58, accuracy: 97, timestamp: '2026-12-16T08:10:00Z' },
        { id: 's1', type: 'quick-test', wpm: 56, accuracy: 96, timestamp: '2026-12-16T08:00:00Z' },
      ],
      keyboardStats: { a: { total: 20, correct: 20, incorrect: 0 } },
    });
    assert.equal(fastRec.focusKind, 'advance-pace');
    assert.equal(fastRec.stage.id, 'stage-002');
  });

  it('documents all 6 future game concepts cleanly in docs/GAME_CONCEPTS.md', () => {
    const doc = fs.readFileSync('docs/GAME_CONCEPTS.md', 'utf8');
    for (const title of [
      'Space Typing Race',
      'Falling-Word Defense',
      'Typing Boss Battle',
      'Keyboard Dungeon',
      'Word Survival',
      'Digital Treasure Hunt',
    ]) {
      assert.ok(doc.includes(title), `Missing game concept: ${title}`);
    }
    for (const sectionHeading of [
      'Core gameplay idea:',
      'Typing skill trained:',
      'Difficulty progression:',
      'Possible character involvement:',
      'Required artwork:',
      'Potential rewards:',
    ]) {
      assert.ok(doc.includes(sectionHeading), `Missing concept detail: ${sectionHeading}`);
    }
  });

  it('preserves zero hard-coded hex in JSX (excluding effects) and keeps typing/rank invariance', () => {
    const jsxFiles = [
      ...collectFiles('src/components', '.jsx'),
      ...collectFiles('src/pages', '.jsx'),
    ].filter((file) => !file.includes(`${path.sep}effects${path.sep}`));
    for (const file of jsxFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(src), false, `Found hex color in ${file}`);
    }

    const m = calculateTypingMetrics({
      correctChars: 250,
      correctKeystrokes: 95,
      incorrectKeystrokes: 5,
      elapsedSeconds: 60,
    });
    assert.equal(m.wpm, 50);
    assert.equal(m.accuracy, 95);

    const rank = getCurrentAnimalRank([
      { id: 'r1', wpm: 62, accuracy: 94, durationSeconds: 60 },
      { id: 'r2', wpm: 66, accuracy: 95, durationSeconds: 60 },
      { id: 'r3', wpm: 70, accuracy: 96, durationSeconds: 60 },
    ]);
    assert.equal(rank.rank.id, 'cheetah');
  });
});
