import { XP_REWARDS } from './gamification/xpCalculator.js';

export const DIFFICULTY_TIERS = [
  'Beginner',
  'Easy',
  'Intermediate',
  'Advanced',
  'Expert',
  'Master',
];

/**
 * Maps existing stage metadata to one of the 6 visual difficulty tiers
 * without mutating any curriculum data or stage IDs.
 */
export function resolveStageDifficultyTier(stage) {
  if (!stage) return 'Beginner';
  const raw = String(stage.difficulty || '').toLowerCase();
  const num = Number(stage.stageNumber || 1);
  const type = String(stage.stageType || '').toLowerCase();

  if (raw === 'master' || num >= 601) return 'Master';
  if (raw === 'expert' || (num >= 501 && num <= 600) || type === 'mastery assessment') {
    return num >= 601 ? 'Master' : 'Expert';
  }
  if (raw === 'advanced') return 'Advanced';
  if (raw === 'intermediate') return 'Intermediate';
  if (raw === 'easy' || (raw === 'beginner' && num >= 24)) return 'Easy';
  return 'Beginner';
}

export function resolveLessonDifficultyTier(difficulty) {
  const raw = String(difficulty || '').toUpperCase();
  if (raw === 'ADVANCED') return 'Advanced';
  if (raw === 'INTERMEDIATE') return 'Intermediate';
  return 'Beginner';
}

/**
 * Derives one of the 4 stage states ('locked' | 'available' | 'completed' | 'mastered')
 * strictly from existing progression and unlock rules.
 */
export function resolveStageStatus({ progress = null, unlocked = false } = {}) {
  if (!unlocked) return 'locked';
  if (progress?.completed) {
    const stars = Number(progress.stars || 0);
    return stars >= 5 ? 'mastered' : 'completed';
  }
  return 'available';
}

export function getStageXpReward(stage) {
  if (typeof stage?.xpReward === 'number') return stage.xpReward;
  return XP_REWARDS?.STAGE_FIRST_PASS || 30;
}

/**
 * Recommends the next unlocked incomplete stage without ever recommending a locked stage.
 */
export function computeRecommendedStage({
  stages = [],
  stageProgress = {},
  isUnlockedFn,
} = {}) {
  if (!Array.isArray(stages) || stages.length === 0) {
    return { stage: null, isNewUser: true, allCompleted: false, reason: '' };
  }

  const completedCount = stages.filter((s) => stageProgress[s.id]?.completed).length;
  const isNewUser = completedCount === 0;

  if (completedCount >= stages.length) {
    const lastStage = stages[stages.length - 1];
    return {
      stage: lastStage,
      isNewUser: false,
      allCompleted: true,
      reason: `All ${stages.length} Academy stages completed! Replay any stage to aim for 5-star mastery.`,
    };
  }

  const nextUnlocked = stages.find(
    (s) => !stageProgress[s.id]?.completed && (isUnlockedFn ? isUnlockedFn(s) : true)
  );

  const chosen = nextUnlocked || stages[0];
  return {
    stage: chosen,
    isNewUser,
    allCompleted: false,
    reason: isNewUser
      ? 'Start here to master home-row finger placement and steady accuracy.'
      : `Next unlocked stage in ${chosen.sectionTitle || 'your Academy path'}.`,
  };
}

export function formatStageKeyBadge(rawKey) {
  if (rawKey === ' ') return 'Space';
  if (rawKey === '\t' || rawKey === 'Tab') return 'Tab';
  if (rawKey === '\n') return 'Enter';
  if (rawKey === 'Full Keyboard') return 'Full';
  if (rawKey === 'all-letters') return 'A–Z';
  const str = String(rawKey ?? '');
  return str.length === 1 && /[a-z]/.test(str) ? str.toUpperCase() : str;
}

export function formatStageKeysPreview(stage, limit = 4) {
  const src = Array.isArray(stage?.newKeys) && stage.newKeys.length > 0
    ? stage.newKeys
    : Array.isArray(stage?.targetKeys)
    ? stage.targetKeys
    : [];
  const badges = [];
  for (const k of src) {
    const label = formatStageKeyBadge(k);
    if (label && !badges.includes(label)) badges.push(label);
    if (badges.length >= limit) break;
  }
  return badges;
}

export function describeStageUnlock(stage) {
  if (!stage || stage.stageNumber <= 1) return 'Unlocked';
  const prevNum = Math.max(1, Number(stage.stageNumber) - 1);
  return `Complete Stage ${prevNum} to unlock`;
}

export function formatStageGoal(stage) {
  if (!stage) return '';
  if (stage.isInfoStage) return 'Guided Posture Setup';
  const acc = Number(stage.requiredAccuracy || 80);
  const wpm = Number(stage.recommendedWpm || 0);
  return wpm > 0 ? `${acc}% accuracy • ${wpm} WPM goal` : `${acc}% accuracy`;
}

function isKeyPairLearnStage(stage) {
  if (!stage || stage.stageType !== 'Learn') return false;
  const keys = Array.isArray(stage.newKeys) ? stage.newKeys : [];
  return keys.length >= 1 && keys.length <= 2 && keys[0] !== 'Tab' && keys[0] !== ' ';
}

function normalizePairSig(keys = []) {
  return keys.map((k) => String(k).toLowerCase()).sort().join('|');
}

/**
 * Groups chapter stages into a vertical learning path grouped by key pair
 * (Learn → Review → Practice) and unit checkpoints.
 */
export function groupStagesForChapterPath(stages = []) {
  if (!Array.isArray(stages) || stages.length === 0) return [];

  const groups = [];
  let activeGroup = null;
  let activePairSig = '';

  const flushGroup = () => {
    if (activeGroup && activeGroup.stages.length > 0) {
      groups.push(activeGroup);
    }
    activeGroup = null;
    activePairSig = '';
  };

  for (const stage of stages) {
    if (isKeyPairLearnStage(stage)) {
      flushGroup();
      const pairLabels = formatStageKeysPreview(stage, 2);
      activePairSig = normalizePairSig(stage.newKeys);
      const isShiftStage = String(stage.unitTitle || '').toLowerCase().includes('shift');
      const pairText =
        pairLabels.length === 2
          ? `${pairLabels[0]} & ${pairLabels[1]}`
          : pairLabels[0] || stage.title;
      activeGroup = {
        id: `pair-${stage.stageNumber}`,
        kind: 'key-pair',
        title: isShiftStage ? `Shift ${pairText}` : `Keys ${pairText}`,
        keys: pairLabels,
        stages: [stage],
      };
      continue;
    }

    // Include Ch1 Space bar + Review/Practice/Timed follow-ups inside the active key-pair group
    const canAttachToPair =
      activeGroup?.kind === 'key-pair' &&
      (
        (stage.stageType === 'Learn' && stage.newKeys?.[0] === ' ') ||
        stage.stageType === 'Review' ||
        stage.stageType === 'Practice' ||
        (stage.stageType === 'Timed Drill' && stage.stageNumber <= 20)
      ) &&
      activeGroup.stages.length < 4 &&
      (
        stage.sectionId === 'intro-home-row'
          ? !['Left Hand Home Row', 'Right Hand Home Row', 'Full Home Row Review'].some((p) => stage.title.startsWith(p))
          : normalizePairSig(stage.newKeys) === activePairSig
      );

    if (canAttachToPair) {
      activeGroup.stages.push(stage);
      if (stage.stageType === 'Learn' && stage.newKeys?.[0] === ' ') {
        activeGroup.title = `${activeGroup.title} + Space`;
      }
      continue;
    }

    if (activeGroup?.kind === 'key-pair') {
      flushGroup();
    }

    const unitLabel = stage.unitTitle || stage.sectionTitle || 'Practice Block';
    if (
      activeGroup &&
      activeGroup.kind === 'unit' &&
      activeGroup.baseTitle === unitLabel &&
      activeGroup.stages.length < 10
    ) {
      activeGroup.stages.push(stage);
    } else {
      flushGroup();
      activeGroup = {
        id: `unit-${stage.stageNumber}`,
        kind: 'unit',
        baseTitle: unitLabel,
        title: unitLabel,
        keys: [],
        stages: [stage],
      };
    }
  }

  flushGroup();
  return groups.map((g) => {
    if (g.kind === 'unit' && g.stages.length > 1) {
      const first = g.stages[0].stageNumber;
      const last = g.stages[g.stages.length - 1].stageNumber;
      return { ...g, rangeLabel: `Stages ${first}–${last}` };
    }
    return g;
  });
}
