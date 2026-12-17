import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { ALL_STAGES, CURRICULUM_SECTIONS, isStageUnlocked } from '../src/data/curriculum/index.js';
import { ALL_LESSONS, LESSON_CATEGORIES } from '../src/data/lessons/index.js';
import {
  DIFFICULTY_TIERS,
  resolveStageDifficultyTier,
  resolveLessonDifficultyTier,
  resolveStageStatus,
  computeRecommendedStage,
} from '../src/utils/lessonPresentation.js';

test('6E.7 preserves all 684 Academy stages, 12 sections, and 36 classic lessons across 6 categories', () => {
  assert.equal(ALL_STAGES.length, 684);
  assert.equal(CURRICULUM_SECTIONS.length, 12);
  assert.equal(ALL_STAGES[0].id, 'stage-001');
  assert.equal(ALL_STAGES[599].id, 'stage-600');
  assert.equal(ALL_STAGES[683].id, 'stage-684');

  assert.equal(ALL_LESSONS.length, 36);
  assert.equal(LESSON_CATEGORIES.length, 6);
});

test('6E.7 difficulty resolver maps all 6 difficulty tiers deterministically', () => {
  assert.deepEqual(DIFFICULTY_TIERS, [
    'Beginner',
    'Easy',
    'Intermediate',
    'Advanced',
    'Expert',
    'Master',
  ]);
  assert.equal(resolveStageDifficultyTier(ALL_STAGES[0]), 'Beginner');
  assert.equal(resolveStageDifficultyTier(ALL_STAGES[40]), 'Easy');
  assert.equal(resolveStageDifficultyTier(ALL_STAGES[130]), 'Intermediate');
  assert.equal(resolveStageDifficultyTier(ALL_STAGES[350]), 'Advanced');
  assert.equal(resolveStageDifficultyTier(ALL_STAGES[510]), 'Expert');
  assert.equal(resolveStageDifficultyTier(ALL_STAGES[610]), 'Master');

  assert.equal(resolveLessonDifficultyTier('BEGINNER'), 'Beginner');
  assert.equal(resolveLessonDifficultyTier('INTERMEDIATE'), 'Intermediate');
  assert.equal(resolveLessonDifficultyTier('ADVANCED'), 'Advanced');
});

test('6E.7 stage status resolver distinguishes locked, available, completed, and mastered', () => {
  assert.equal(resolveStageStatus({ progress: null, unlocked: false }), 'locked');
  assert.equal(resolveStageStatus({ progress: null, unlocked: true }), 'available');
  assert.equal(
    resolveStageStatus({ progress: { completed: true, stars: 3 }, unlocked: true }),
    'completed'
  );
  assert.equal(
    resolveStageStatus({ progress: { completed: true, stars: 5 }, unlocked: true }),
    'mastered'
  );
});

test('6E.7 recommendation engine picks Stage 1 for new users, next unlocked for returning, and never recommends locked', () => {
  const recNew = computeRecommendedStage({
    stages: ALL_STAGES,
    stageProgress: {},
    isUnlockedFn: (s) => isStageUnlocked(s, {}, {}),
  });
  assert.equal(recNew.isNewUser, true);
  assert.equal(recNew.stage.id, 'stage-001');

  const progress = {
    'stage-001': { completed: true, stars: 4 },
    'stage-002': { completed: true, stars: 5 },
  };
  const recReturning = computeRecommendedStage({
    stages: ALL_STAGES,
    stageProgress: progress,
    isUnlockedFn: (s) => isStageUnlocked(s, progress, {}),
  });
  assert.equal(recReturning.isNewUser, false);
  assert.equal(recReturning.stage.id, 'stage-003');
  assert.equal(isStageUnlocked(recReturning.stage, progress, {}), true);
});

test('6E.7 UI components contain zero hard-coded hex colors', () => {
  const files = [
    '../src/components/curriculum/DifficultyBadge.jsx',
    '../src/components/curriculum/StageStatusBadge.jsx',
    '../src/components/curriculum/AcademyStageCard.jsx',
    '../src/components/curriculum/AcademyHero.jsx',
    '../src/components/curriculum/CurriculumSection.jsx',
    '../src/components/lessons/LessonCard.jsx',
  ];
  for (const rel of files) {
    const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false, `Found hard-coded hex in ${rel}`);
  }
});

test('Lessons chapter stages render as responsive cards while search results can remain rows', () => {
  const curriculumSrc = fs.readFileSync(
    new URL('../src/components/curriculum/CurriculumSection.jsx', import.meta.url),
    'utf8'
  );
  const stageRowSrc = fs.readFileSync(
    new URL('../src/components/curriculum/StagePathRow.jsx', import.meta.url),
    'utf8'
  );
  const stylesSrc = fs.readFileSync(new URL('../src/styles/index.css', import.meta.url), 'utf8');

  assert.ok(curriculumSrc.includes('grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'));
  assert.ok(curriculumSrc.includes('variant="card"'));
  assert.ok(stageRowSrc.includes('className="kp-stage-card"'));
  assert.ok(stylesSrc.includes('.kp-stage-card[data-stage-status="done"]'));
  assert.ok(stylesSrc.includes('.kp-stage-card[data-stage-status="current"]'));
  assert.ok(stylesSrc.includes('.kp-stage-card[data-stage-status="ready"]'));
  const stageCardCss = stylesSrc.match(/\.kp-stage-card\s*\{([^}]+)\}/)?.[1] || '';
  assert.notEqual(stageCardCss, '');
  assert.equal(/\b(?:min-height|height)\s*:/.test(stageCardCss), false);
  assert.ok(stylesSrc.includes('@media (prefers-reduced-motion: reduce)'));
});
