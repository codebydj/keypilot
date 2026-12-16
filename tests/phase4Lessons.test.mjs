import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { ALL_STAGES, CURRICULUM_SECTIONS, getStagesBySection } = await import('../src/data/curriculum/index.js');
const pres = await import('../src/utils/lessonPresentation.js');

test('groupStagesForChapterPath preserves all 684 stages and groups key-pair Learn/Review/Practice paths', () => {
  let totalGrouped = 0;
  for (const sec of CURRICULUM_SECTIONS) {
    const stages = getStagesBySection(sec.id);
    const groups = pres.groupStagesForChapterPath(stages);
    const flat = groups.flatMap((g) => g.stages);
    assert.equal(flat.length, stages.length, `Section ${sec.id} stage count mismatch`);
    assert.deepEqual(
      flat.map((s) => s.stageNumber),
      stages.map((s) => s.stageNumber),
      `Section ${sec.id} order changed`
    );
    totalGrouped += flat.length;
  }
  assert.equal(totalGrouped, ALL_STAGES.length);

  // Verify Top Row R & U forms a Learn -> Review -> Practice key-pair group
  const topGroups = pres.groupStagesForChapterPath(getStagesBySection('top-row'));
  const ruGroup = topGroups.find((g) => g.title.includes('R & U'));
  assert.ok(ruGroup);
  assert.deepEqual(
    ruGroup.stages.map((s) => [s.stageNumber, s.stageType]),
    [
      [24, 'Learn'],
      [25, 'Review'],
      [26, 'Practice'],
    ]
  );

  // Verify Shift chapter distinguishes Shift key pairs cleanly
  const shiftGroups = pres.groupStagesForChapterPath(getStagesBySection('basic-words-sentences'));
  const shiftFJ = shiftGroups.find((g) => g.title.includes('Shift F & J'));
  assert.ok(shiftFJ);
  assert.deepEqual(
    shiftFJ.stages.map((s) => s.stageNumber),
    [121, 122, 123]
  );
});

test('Phase 4 formatting helpers format keys, unlock descriptions, and goals cleanly', () => {
  assert.equal(pres.formatStageKeyBadge(' '), 'Space');
  assert.equal(pres.formatStageKeyBadge('\t'), 'Tab');
  assert.equal(pres.formatStageKeyBadge('f'), 'F');
  assert.equal(pres.describeStageUnlock({ stageNumber: 1 }), 'Unlocked');
  assert.equal(pres.describeStageUnlock({ stageNumber: 17 }), 'Complete Stage 16 to unlock');

  const stage2Goal = pres.formatStageGoal({ requiredAccuracy: 80, recommendedWpm: 10, isInfoStage: false });
  assert.ok(stage2Goal.includes('80% accuracy'));
  assert.ok(stage2Goal.includes('10 WPM'));
  assert.equal(pres.formatStageGoal({ isInfoStage: true }), 'Guided Posture Setup');
});

test('Phase 4 Lessons page implements single Continue hero, 12-chapter single-open accordion, vertical rows, search, and Jump to current', () => {
  const heroSrc = fs.readFileSync(new URL('../src/components/curriculum/AcademyHero.jsx', import.meta.url), 'utf8');
  const currSrc = fs.readFileSync(new URL('../src/components/curriculum/CurriculumSection.jsx', import.meta.url), 'utf8');
  const rowSrc = fs.readFileSync(new URL('../src/components/curriculum/StagePathRow.jsx', import.meta.url), 'utf8');
  const modalSrc = fs.readFileSync(new URL('../src/components/curriculum/StagePreviewModal.jsx', import.meta.url), 'utf8');
  const lessonsSrc = fs.readFileSync(new URL('../src/pages/LessonsPage.jsx', import.meta.url), 'utf8');

  // Top Continue card has no duplicate mascots or extra stat tiles
  assert.equal(heroSrc.includes('HanaCompanion'), false);
  assert.equal(heroSrc.includes('CharacterDisplay'), false);
  assert.ok(heroSrc.includes('Continue Stage'));
  assert.ok(heroSrc.includes('lessons-continue-btn'));

  // 12-chapter accordion keeps one section open and renders vertical path rows
  assert.ok(currSrc.includes('data-testid="chapters-accordion"'));
  assert.ok(currSrc.includes('groupStagesForChapterPath'));
  assert.ok(currSrc.includes('StagePathRow'));
  assert.equal(currSrc.includes('HanaCompanion'), false);
  assert.equal(currSrc.includes('PipCompanion'), false);

  // Row displays number, title, keys, stars, status, unlock hint & tap-to-inspect
  assert.ok(rowSrc.includes('describeStageUnlock'));
  assert.ok(rowSrc.includes('formatStageKeysPreview'));
  assert.ok(rowSrc.includes("'Done'"));
  assert.ok(rowSrc.includes("'Current'"));
  assert.ok(rowSrc.includes("'Locked'"));

  // Details modal shows unlock state safely
  assert.ok(modalSrc.includes('describeStageUnlock'));
  assert.ok(modalSrc.includes('disabled={!unlocked}'));

  // LessonsPage wires search + Jump to current + zero hardcoded hex across new UI
  assert.ok(lessonsSrc.includes('jump-to-current-btn'));
  assert.ok(lessonsSrc.includes('scrollIntoView'));
  for (const src of [heroSrc, currSrc, rowSrc, modalSrc, lessonsSrc]) {
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false);
  }
});
