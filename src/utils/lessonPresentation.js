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

  if (raw === 'master' || num >= 551) return 'Master';
  if (raw === 'expert' || (num >= 501 && num <= 550) || type === 'mastery assessment') {
    return num >= 551 ? 'Master' : 'Expert';
  }
  if (raw === 'advanced') return 'Advanced';
  if (raw === 'intermediate') return 'Intermediate';
  if (raw === 'easy' || (raw === 'beginner' && num >= 61)) return 'Easy';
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
