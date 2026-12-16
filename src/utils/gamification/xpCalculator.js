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
  totalKeystrokes = undefined,
  durationSeconds = undefined,
  awardedSources = {},
}) {
  // Invalid / trivial run guard across all activity modes
  if (totalKeystrokes !== undefined && Number(totalKeystrokes) < 5) return null;
  if (durationSeconds !== undefined && Number(durationSeconds) < 1) return null;

  if (type === 'quick-test') {
    return {
      xpAmount: XP_REWARDS.QUICK_TEST,
      sourceKey: `qt_${id}`,
      reason: 'Completed Quick Test',
    };
  }

  if (type === 'lesson') {
    if (!passed) return null;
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
    if (!passed) return null;
    const bonus = improved ? 5 : 0;
    return {
      xpAmount: XP_REWARDS.ADAPTIVE_DRILL + bonus,
      sourceKey: `adapt_${id}`,
      reason: bonus ? 'Mastered Weak-Key Revision Drill' : 'Completed Adaptive Weak-Key Drill',
    };
  }

  if (type === 'game') {
    const bonus = passed && improved ? 5 : 0;
    return {
      xpAmount: XP_REWARDS.GAME_RUN + bonus,
      sourceKey: `game_${id}`,
      reason: bonus ? 'Typing Game Personal Best!' : 'Completed Typing Game',
    };
  }

  return null;
}
