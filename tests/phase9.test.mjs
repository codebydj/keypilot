import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  ALL_STAGES,
  CURRICULUM_SECTIONS,
  getStageById,
  isStageUnlocked,
} from '../src/data/curriculum/index.js';
import { isTextPermittedByKeys, filterWordsByKeys } from '../src/data/curriculum/cumulativeEngine.js';
import { CURATED_CUMULATIVE_WORDS } from '../src/data/curriculum/curriculumContentBank.js';
import {
  CURRICULUM_VERSION,
  migrateLegacyCurriculumState,
} from '../src/utils/curriculumMigration.js';
import { buildAdaptiveStageContext } from '../src/utils/adaptiveStageHelper.js';
import {
  KEYS,
  ensureCurriculumMigrated,
  saveStageAttemptAndProgress,
  getStageProgress,
  getStageUnlocks,
  getCurriculumMeta,
  _resetStorageMemoryCacheForTests,
} from '../src/utils/storage.js';
import { computeActivityXP } from '../src/utils/gamification/xpCalculator.js';
import { evaluateStageResult } from '../src/utils/scoreCalculator.js';
import { calculateTypingMetrics } from '../src/utils/typingMetrics.js';
import { mergeBackupSnapshots } from '../src/utils/backupRestore.js';
import { APP_VERSION, VERSION_HISTORY } from '../src/data/versionHistory.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    get length() { return store.size; },
    key(idx) { return Array.from(store.keys())[idx] ?? null; },
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); },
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

describe('Phase 9 — Complete 684-Stage Cumulative Curriculum Redesign (v0.10.0)', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
    _resetStorageMemoryCacheForTests();
  });

  it('preserves 0.10.0 Phase 9 entry in VERSION_HISTORY across version bumps', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    assert.ok(pkg.version);
    assert.ok(APP_VERSION);
    assert.ok(VERSION_HISTORY.some((v) => v.version === '0.10.0'));
  });

  it('validates all 684 stages have unique titles, objectives, >=3 progressive exercises, and natural length growth', () => {
    assert.equal(ALL_STAGES.length, 684);
    assert.equal(CURRICULUM_SECTIONS.length, 12);

    const ids = new Set();
    const titles = new Set();
    const uniqueCombinedTexts = new Set();

    for (const s of ALL_STAGES) {
      assert.ok(!ids.has(s.id), `Duplicate ID ${s.id}`);
      ids.add(s.id);

      assert.ok(!titles.has(s.title), `Duplicate stage title "${s.title}" on ${s.id}`);
      titles.add(s.title);

      assert.ok(s.objective && s.objective.length >= 20, `Missing objective on ${s.id}`);
      if (!s.isInfoStage) {
        if (s.stageType === 'Learn') {
          assert.equal(s.exercises.length, 2, `${s.id} Learn stage must have 2 exercises`);
          assert.ok(s.totalChars >= 40, `${s.id} Learn stage too short (${s.totalChars} chars)`);
        } else {
          assert.ok(Array.isArray(s.exercises) && s.exercises.length >= 3, `${s.id} must have >=3 exercises`);
          const minTotal = s.stageNumber <= 67 ? 120 : 140;
          assert.ok(s.totalChars >= minTotal, `${s.id} too short (${s.totalChars} chars)`);
        }
      }
      assert.ok(s.xpReward >= 30 && s.estimatedMinutes >= 1);

      for (const ex of s.exercises) {
        const minExLen = s.stageType === 'Learn' ? 20 : 25;
        assert.ok(ex.text && ex.text.length >= minExLen, `${s.id}/${ex.id} too short (${ex.text?.length || 0})`);
      }
      uniqueCombinedTexts.add(s.exerciseText);
    }

    // Content grows meaningfully from early stages to paragraph/mastery stages
    assert.ok(ALL_STAGES[683].totalChars > ALL_STAGES[1].totalChars * 2);
    assert.ok(ALL_STAGES[520].totalChars > ALL_STAGES[10].totalChars);
    assert.ok(uniqueCombinedTexts.size >= 675, `Expected high stage text uniqueness, got ${uniqueCombinedTexts.size}`);
  });

  it('strictly enforces cumulative learned keys with zero unlearned characters across all 684 stages', () => {
    for (const stage of ALL_STAGES) {
      if (stage.isInfoStage) continue;
      for (const ex of stage.exercises) {
        assert.equal(
          isTextPermittedByKeys(ex.text, stage.learnedKeys),
          true,
          `Unlearned character found in ${stage.id}/${ex.id}: "${ex.text.slice(0, 60)}" (allowed: ${stage.learnedKeys.join('')})`
        );
      }
    }

    // Verify filterWordsByKeys excludes unlearned keys deterministically
    const homeWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';']);
    assert.ok(homeWords.includes('salad') && homeWords.includes('glass'));
    assert.equal(homeWords.includes('quiet'), false);
    assert.equal(homeWords.includes('type'), false);
  });

  it('prevents adaptive weak-key stage warm-ups from leaking unlearned keys', () => {
    // Stage 8 teaches FJDK game: user struggles with 'q' (unlearned) and 'd' (learned)
    const stage8 = getStageById('stage-008');
    const ctx = buildAdaptiveStageContext({
      stage: stage8,
      keyboardStats: {
        d: { total: 20, correct: 10, incorrect: 10, accuracy: 50, lastPracticedAt: new Date().toISOString() },
        q: { total: 20, correct: 8, incorrect: 12, accuracy: 40, lastPracticedAt: new Date().toISOString() },
      },
    });
    assert.ok(ctx.weakStageKeys.some((k) => k.key === 'd'));
    assert.equal(ctx.weakStageKeys.some((k) => k.key === 'q'), false);
    if (ctx.reinforcementWords) {
      assert.equal(isTextPermittedByKeys(ctx.reinforcementWords, stage8.learnedKeys), true);
    }
  });

  it('migrates legacy v1 stage progress cleanly without data loss, locks, or XP farming', () => {
    // Seed pre-Phase 9 legacy progress (stages 1..15 completed, NO curriculum_meta key)
    const legacyProgress = {};
    for (let i = 1; i <= 15; i++) {
      const id = `stage-${String(i).padStart(3, '0')}`;
      legacyProgress[id] = {
        stageId: id,
        completed: true,
        bestWpm: 25 + i,
        bestAccuracy: 94,
        bestScore: 1400,
        stars: 4,
      };
    }
    localStorage.setItem(KEYS.STAGE_PROGRESS, JSON.stringify(legacyProgress));
    localStorage.setItem(KEYS.STAGE_UNLOCKS, JSON.stringify({ 'stage-001': true, 'stage-016': true }));

    const migrated = ensureCurriculumMigrated();
    assert.equal(migrated.migrated, true);
    assert.equal(getCurriculumMeta().curriculumVersion, CURRICULUM_VERSION);
    assert.equal(getCurriculumMeta().legacyCompletedCount, 15);

    const prog = getStageProgress();
    const unlocks = getStageUnlocks();
    assert.equal(prog['stage-015']?.completed, true);
    assert.equal(prog['stage-015']?.legacyCompleted, true);
    assert.equal(prog['stage-015']?.masteredInV2, false);
    assert.equal(unlocks['stage-016'], true);
    assert.equal(isStageUnlocked(getStageById('stage-016'), prog, unlocks), true);

    // XP anti-farming: stage_first already awarded previously cannot award first-clear again
    assert.equal(
      computeActivityXP({
        type: 'stage',
        id: 'stage-015',
        passed: true,
        stars: 4,
        improved: false,
        awardedSources: { 'stage_first_stage-015': true },
      }),
      null
    );

    // Completing stage-015 on v2 upgrades masteredInV2 while preserving legacy record & exerciseResults
    const stage15 = getStageById('stage-015');
    const eval15 = evaluateStageResult({ wpm: 45, accuracy: 96, errorPercentage: 4, requiredAccuracy: 80, recommendedWpm: 15 });
    const metrics15 = calculateTypingMetrics({ correctChars: 220, correctKeystrokes: 220, incorrectKeystrokes: 8, elapsedSeconds: 58 });
    saveStageAttemptAndProgress(stage15, eval15, metrics15, 'att_v2_15', {
      exerciseResults: [{ id: 'ex-1', label: 'Warm-up', accuracy: 96, passed: true }],
    });
    assert.equal(getStageProgress()['stage-015']?.masteredInV2, true);
    assert.equal(getStageProgress()['stage-015']?.legacyCompleted, true);
  });

  it('merges keypilot_curriculum_meta cleanly in backup restore and preserves zero hard-coded hex', () => {
    const merged = mergeBackupSnapshots(
      {
        data: {
          [KEYS.CURRICULUM_META]: { schemaVersion: 1, curriculumVersion: 1, legacyStagesPreserved: ['stage-001'] },
        },
        idb: {},
      },
      {
        data: {
          [KEYS.CURRICULUM_META]: { schemaVersion: 1, curriculumVersion: 2, legacyStagesPreserved: ['stage-002'] },
        },
        idb: {},
      }
    );
    const meta = merged.mergedData[KEYS.CURRICULUM_META];
    assert.equal(meta.curriculumVersion, 2);
    assert.equal(meta.legacyStagesPreserved.length, 2);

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
