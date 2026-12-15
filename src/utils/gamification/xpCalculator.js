export const XP_REWARDS = {
  QUICK_TEST: 20,
  LESSON_FIRST_COMPLETE: 25,
  LESSON_REPLAY_IMPROVEMENT: 10,
  STAGE_FIRST_PASS: 30,
  STAGE_THREE_STAR_BONUS: 15,
  STAGE_REPLAY_IMPROVEMENT: 10,
  ADAPTIVE_DRILL: 20,
  GAME_RUN: 15,
  DAILY_MISSION: 50,
  ACHIEVEMENT_DEFAULT: 25,
};

/**
 * Computes idempotent XP for an activity.
 * Returns { xpAmount, sourceKey, reason } or null if already awarded / ineligible.
 */
export function computeActivityXP({
  type,
  id,
  sessionId = null,
  passed = true,
  stars = 0,
  improved = false,
  awardedSources = {},
}) {
  if (type === 'quick-test') {
    return {
      xpAmount: XP_REWARDS.QUICK_TEST,
      sourceKey: `qt_${id}`,
      reason: 'Completed Quick Test',
    };
  }

  if (type === 'lesson') {
    const firstKey = `lesson_first_${id}`;
    if (!awardedSources[firstKey]) {
      return {
        xpAmount: XP_REWARDS.LESSON_FIRST_COMPLETE,
        sourceKey: firstKey,
        reason: `Completed Lesson ${id}`,
      };
    }
    if (improved) {
      return {
        xpAmount: XP_REWARDS.LESSON_REPLAY_IMPROVEMENT,
        sourceKey: `lesson_pb_${id}_${sessionId || Date.now()}`,
        reason: `New personal best on Lesson ${id}`,
      };
    }
    return null;
  }

  if (type === 'stage') {
    if (!passed) return null;
    const firstKey = `stage_first_${id}`;
    if (!awardedSources[firstKey]) {
      const bonus = stars >= 3 ? XP_REWARDS.STAGE_THREE_STAR_BONUS : 0;
      return {
        xpAmount: XP_REWARDS.STAGE_FIRST_PASS + bonus,
        sourceKey: firstKey,
        reason: `Passed ${id}${bonus ? ' (3+ Star Bonus)' : ''}`,
      };
    }
    if (improved) {
      return {
        xpAmount: XP_REWARDS.STAGE_REPLAY_IMPROVEMENT,
        sourceKey: `stage_pb_${id}_${sessionId || Date.now()}`,
        reason: `Improved score on ${id}`,
      };
    }
    return null;
  }

  if (type === 'adaptive') {
    return {
      xpAmount: XP_REWARDS.ADAPTIVE_DRILL,
      sourceKey: `adapt_${id}`,
      reason: 'Completed Adaptive Weak-Key Drill',
    };
  }

  if (type === 'game') {
    return {
      xpAmount: XP_REWARDS.GAME_RUN,
      sourceKey: `game_${id}`,
      reason: 'Completed Typing Game',
    };
  }

  return null;
}
