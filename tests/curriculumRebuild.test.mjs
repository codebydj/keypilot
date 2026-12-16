import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const { ALL_STAGES, CURRICULUM_SECTIONS } = await import('../src/data/curriculum/index.js');
const { isTextPermittedByKeys, hasExcessiveRepeats } = await import(
  '../src/data/curriculum/cumulativeEngine.js'
);
const { migrateLegacyCurriculumState, CURRICULUM_VERSION } = await import(
  '../src/utils/curriculumMigration.js'
);
const { computeMasteryRecommendation } = await import('../src/utils/masteryRecommendations.js');
const { BADGES } = await import('../src/data/achievements/badges.js');
const { SECRET_CHALLENGES } = await import('../src/data/achievements/secretChallenges.js');

describe('Rebuilt Academy Curriculum — Batch 1 (Chapters 1–3, Stages 1–67)', () => {
  it('maintains 684 stages total and exact Ch1–3 ranges (1–23, 24–46, 47–67)', () => {
    assert.equal(ALL_STAGES.length, 684);
    assert.equal(CURRICULUM_SECTIONS[0].startStage, 1);
    assert.equal(CURRICULUM_SECTIONS[0].endStage, 23);
    assert.equal(CURRICULUM_SECTIONS[1].startStage, 24);
    assert.equal(CURRICULUM_SECTIONS[1].endStage, 46);
    assert.equal(CURRICULUM_SECTIONS[2].startStage, 47);
    assert.equal(CURRICULUM_SECTIONS[2].endStage, 67);
  });

  it('validates Stages 1–67 and all Learn stages against Phase 1 shorter-lesson rules', () => {
    const ch1to3 = ALL_STAGES.slice(0, 67);
    const seenNonLearnTexts = new Set();

    for (const st of ALL_STAGES) {
      if (st.isInfoStage) {
        assert.equal(st.exercises.length, 0);
        continue;
      }
      if (st.stageType === 'Learn') {
        const words = st.objective.trim().split(/\s+/).filter(Boolean);
        assert.ok(words.length <= 12, `Learn Stage ${st.stageNumber} objective > 12 words (${words.length})`);
        assert.equal(st.exercises.length, 2, `Learn Stage ${st.stageNumber} must have 2 exercises`);
        for (const ex of st.exercises) {
          assert.ok(
            ex.text.length >= 20 && ex.text.length <= 30,
            `Learn Stage ${st.stageNumber} ${ex.id} len=${ex.text.length} outside 20-30`
          );
        }
      } else if (st.stageNumber <= 67) {
        assert.ok(
          st.exercises.length >= 1 && st.exercises.length <= 3,
          `Ch1-3 Stage ${st.stageNumber} must have max 3 exercises`
        );
        for (const ex of st.exercises) {
          assert.ok(
            ex.text.length >= 40 && ex.text.length <= 80,
            `Ch1-3 Stage ${st.stageNumber} ${ex.id} len=${ex.text.length} outside 40-80`
          );
        }
      }
    }

    for (const st of ch1to3) {
      assert.ok(st.title && st.title.length >= 4, `Stage ${st.stageNumber} missing title`);
      assert.ok(st.requiredAccuracy >= 80 && st.requiredAccuracy <= 85, `Stage ${st.stageNumber} acc ${st.requiredAccuracy}`);
      assert.equal(st.completionRule.minWpm, 0, `Stage ${st.stageNumber} should have minWpm 0`);

      if (st.isInfoStage) continue;

      for (const ex of st.exercises) {
        assert.equal(
          isTextPermittedByKeys(ex.text, st.learnedKeys),
          true,
          `Stage ${st.stageNumber} ${ex.id} contains untaught character: "${ex.text}" (learned: ${st.learnedKeys.join(',')})`
        );
        assert.equal(
          hasExcessiveRepeats(ex.text, 3),
          false,
          `Stage ${st.stageNumber} ${ex.id} repeats a group > 3 times: "${ex.text}"`
        );
        assert.equal(seenNonLearnTexts.has(ex.text), false, `Duplicate exercise text in Stage ${st.stageNumber}: "${ex.text}"`);
        seenNonLearnTexts.add(ex.text);
      }
    }

    // Stage 2: no space
    const s2 = ALL_STAGES[1];
    assert.equal(s2.exercises.some((e) => e.text.includes(' ')), false, 'Stage 2 must not contain spaces');

    // Stage 10 Ex 3 labeled Patterns
    const s10 = ALL_STAGES[9];
    assert.equal(s10.exercises[2].label, 'Patterns');

    // Stage 18: right-hand J K L ; only
    const s18 = ALL_STAGES[17];
    for (const ex of s18.exercises) {
      assert.equal(/^[jkl; ]+$/.test(ex.text), true, `Stage 18 has non-right-hand chars: ${ex.text}`);
    }

    // Stage 19 & 22: no stray single 'h' token and no 'hag'
    for (const num of [19, 22]) {
      const st = ALL_STAGES[num - 1];
      for (const ex of st.exercises) {
        assert.equal(/\bh\b/.test(ex.text), false, `Stage ${num} has stray single h`);
        assert.equal(/\bhag\b/i.test(ex.text), false, `Stage ${num} has unnatural word hag`);
      }
    }

    // Review stages keep new keys ~60% (50%-75%) in every exercise
    const reviewStagesWithOlder = [6, 10, 13, 20, 25, 28, 35, 38, 41, 48, 51, 54, 57, 60];
    for (const num of reviewStagesWithOlder) {
      const st = ALL_STAGES[num - 1];
      const newSet = new Set(st.newKeys.map((k) => k.toLowerCase()));
      for (const ex of st.exercises) {
        const nonSpace = ex.text.replace(/\s+/g, '');
        const newHits = nonSpace.split('').filter((ch) => newSet.has(ch.toLowerCase())).length;
        const ratio = newHits / nonSpace.length;
        assert.ok(ratio >= 0.5 && ratio <= 0.75, `Stage ${num} ${ex.id} new-key ratio ${Math.round(ratio * 100)}% outside 50-75%`);
      }
    }

    // Stage 66: Tab key
    const s66 = ALL_STAGES[65];
    assert.equal(s66.usesTab, true);
    for (const ex of s66.exercises) {
      assert.ok(ex.text.includes('\t'), `Stage 66 ${ex.id} must include Tab`);
    }
  });

  it('validates Batch 2 (Chapters 4–12, Stages 68–684) cumulative key purity & 3-stage pair structure', () => {
    const ch4to12 = ALL_STAGES.slice(67);
    assert.equal(ch4to12.length, 617);
    for (const st of ch4to12) {
      const expectedMinEx = st.stageType === 'Learn' ? 2 : 3;
      assert.ok(st.exercises.length >= expectedMinEx, `Stage ${st.stageNumber} must have >=${expectedMinEx} exercises`);
      for (const ex of st.exercises) {
        assert.equal(
          isTextPermittedByKeys(ex.text, st.learnedKeys),
          true,
          `Stage ${st.stageNumber} ${ex.id} has untaught chars: "${ex.text}"`
        );
      }
    }
    // Check Ch5 (121-162), Ch7 (251-265), Ch8 (291-329) Learn/Review/Practice triplets
    for (const [start, end] of [[121, 162], [251, 265], [291, 329]]) {
      for (let num = start; num <= end; num += 3) {
        assert.equal(ALL_STAGES[num - 1].stageType, 'Learn');
        assert.equal(ALL_STAGES[num].stageType, 'Review');
        assert.equal(ALL_STAGES[num + 1].stageType, 'Practice');
      }
    }
  });

  it('preserves passed legacy v2 stages, filters weak-key tips to learned keys, and updates 684 badge text', () => {
    const res = migrateLegacyCurriculumState({
      stageProgress: {
        'stage-001': { stageId: 'stage-001', completed: true, masteredInV2: true, stars: 5, bestWpm: 30 },
      },
      stageUnlocks: { 'stage-001': true, 'stage-002': true },
      curriculumMeta: { schemaVersion: 1, curriculumVersion: 2, legacyStagesPreserved: [] },
    });
    assert.equal(res.migrated, true);
    assert.equal(res.curriculumMeta.curriculumVersion, CURRICULUM_VERSION);
    assert.equal(res.stageProgress['stage-001'].completed, true);
    assert.equal(res.stageProgress['stage-001'].stars, 5);
    assert.equal(res.stageProgress['stage-001'].legacyCompleted, true);
    assert.equal(res.stageProgress['stage-001'].masteredInV2, false);

    // Stage 17 user must NEVER be recommended unlearned 'o' or 'r'
    const progress16 = {};
    for (let i = 1; i <= 16; i++) {
      progress16[`stage-${String(i).padStart(3, '0')}`] = { completed: true };
    }
    const rec = computeMasteryRecommendation({
      stages: ALL_STAGES,
      stageProgress: progress16,
      stageUnlocks: { 'stage-017': true },
      keyboardStats: {
        o: { total: 30, correct: 15, incorrect: 15, accuracy: 50 },
        r: { total: 30, correct: 12, incorrect: 18, accuracy: 40 },
      },
    });
    assert.notEqual(rec.focusKind, 'weak-keys');
    assert.equal(rec.telemetrySnapshot.weakestKey, null);

    const gradBadge = BADGES.find((b) => b.id === 'stages-600');
    const secBadge = SECRET_CHALLENGES.find((b) => b.id === 'secret-galaxy-master');
    assert.ok(gradBadge.description.includes('684'));
    assert.ok(secBadge.description.includes('684'));
    assert.equal(gradBadge.check({ completedStages: 600 }), false);
    assert.equal(gradBadge.check({ completedStages: 684 }), true);
    assert.equal(secBadge.check({ completedStages: 684 }), true);
  });
});
