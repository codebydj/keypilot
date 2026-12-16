import { MIN_KEY_SAMPLE_SIZE } from '../data/adaptive/difficultyRules.js';
import { isStageUnlocked } from '../data/curriculum/index.js';
import {
  analyzeKeyboardStats,
  computeSessionPerformanceSummary,
  formatBigramDisplay,
  formatTrigramDisplay,
  isTargetAllowedByLearnedKeys,
  isValidCompletedSession,
} from './adaptiveEngine.js';
import { getDueRevisionItems } from './revisionScheduler.js';

const LOWERCASE_LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');

/**
 * Returns a Set of single-character keys (lowercase) learned up through completed
 * or currently unlocked Academy stages, or null once the full keyboard is unlocked.
 */
export function getLearnedKeysSet({
  stages = [],
  stageProgress = {},
  stageUnlocks = {},
  isUnlockedFn = null,
} = {}) {
  if (!Array.isArray(stages) || stages.length === 0) return null;
  const checkUnlocked = (stage) =>
    isUnlockedFn ? isUnlockedFn(stage) : isStageUnlocked(stage, stageProgress, stageUnlocks);

  const learned = new Set();
  for (const s of stages) {
    if (!s) continue;
    const reached = Boolean(stageProgress?.[s.id]?.completed) || checkUnlocked(s);
    if (!reached) continue;
    const keys = Array.isArray(s.learnedKeys) ? s.learnedKeys : [];
    if (keys.includes('Full Keyboard') || Number(s.stageNumber) >= 340) {
      return null;
    }
    if (!s.restrictedKeysMode || keys.includes('all-letters')) {
      for (const ch of LOWERCASE_LETTERS) learned.add(ch);
      learned.add(' ');
      learned.add(',');
      learned.add('.');
      learned.add('/');
      learned.add(';');
    }
    for (const k of keys) {
      if (typeof k === 'string' && k.length === 1) {
        learned.add(k.toLowerCase());
      }
    }
  }

  if (learned.size === 0) {
    learned.add('f');
    learned.add('j');
  }
  return learned;
}

/**
 * Deterministic local mastery-based recommendation engine.
 * Combines:
 * - Unlocked curriculum progression & incomplete attempts
 * - Weak keys (< 85% across >= 10 samples) and slow bigrams
 * - Rolling recent accuracy and typing speed trend
 * - Recent session source deduplication (avoids repeatedly suggesting recently completed items)
 * - Sensible Stage 1 fallback when insufficient performance data exists
 * Never recommends locked stages.
 */
export function computeMasteryRecommendation({
  stages = [],
  stageProgress = {},
  stageAttempts = {},
  stageUnlocks = {},
  isUnlockedFn = null,
  sessions = [],
  keyboardStats = {},
  timingStats = {},
  adaptiveProgress = {},
  revisionSchedule = null,
} = {}) {
  if (!Array.isArray(stages) || stages.length === 0) {
    return {
      stage: null,
      isNewUser: true,
      allCompleted: false,
      focusKind: 'starter-fallback',
      reason: 'Start with Stage 1 to establish baseline speed and accuracy.',
      secondaryAction: null,
      learningPath: [],
      telemetrySnapshot: {
        recentWpm: 0,
        recentAccuracy: 0,
        avgConsistencyPct: null,
        weakestKey: null,
        slowBigram: null,
        difficultTrigram: null,
        dueRevisionsCount: 0,
        sampleCount: 0,
      },
    };
  }

  const checkUnlocked = (stage) =>
    isUnlockedFn ? isUnlockedFn(stage) : isStageUnlocked(stage, stageProgress, stageUnlocks);

  const safeSessions = Array.isArray(sessions)
    ? sessions.filter((s) => {
        if (!s || typeof s !== 'object') return false;
        if (s.durationSeconds !== undefined && Number(s.durationSeconds) <= 0) return false;
        if (s.totalKeystrokes !== undefined && Number(s.totalKeystrokes) < 5) return false;
        return true;
      })
    : [];
  const sortedSessions = [...safeSessions].sort(
    (a, b) => new Date(b?.timestamp || 0) - new Date(a?.timestamp || 0)
  );
  const recentSessions = sortedSessions.slice(0, 5);
  const strictPerf = computeSessionPerformanceSummary(safeSessions);
  const recentSourceIds = new Set(
    recentSessions
      .map((s) => s?.stageId || s?.lessonId || s?.passageId || s?.sourceId || null)
      .filter(Boolean)
  );
  const latestSessionType = sortedSessions[0]?.type || null;

  const recentWpm = recentSessions.length
    ? Math.round(recentSessions.reduce((sum, s) => sum + (Number(s?.wpm) || 0), 0) / recentSessions.length)
    : 0;
  const recentAccuracy = recentSessions.length
    ? Math.round(
        (recentSessions.reduce((sum, s) => sum + (Number(s?.accuracy) || 0), 0) /
          recentSessions.length) *
          10
      ) / 10
    : 0;
  const perfSummary = { ...strictPerf, recentWpm, recentAccuracy };

  const learnedKeysSet = getLearnedKeysSet({
    stages,
    stageProgress,
    stageUnlocks,
    isUnlockedFn,
  });

  const analysis = analyzeKeyboardStats(
    keyboardStats,
    adaptiveProgress,
    MIN_KEY_SAMPLE_SIZE,
    timingStats,
    { allowedKeys: learnedKeysSet }
  );
  const weakestKey = analysis.weakKeys?.[0] || null;
  const slowBigram = analysis.slowBigrams?.[0] || null;
  const difficultTrigram = analysis.difficultTrigrams?.[0] || null;
  const rawDueRevision = revisionSchedule ? getDueRevisionItems(revisionSchedule, Date.now(), 4) : null;
  const dueItemsFiltered = rawDueRevision?.dueItems
    ? rawDueRevision.dueItems.filter((item) => isTargetAllowedByLearnedKeys(item.target, learnedKeysSet))
    : [];
  const dueRevision = rawDueRevision
    ? {
        ...rawDueRevision,
        dueItems: dueItemsFiltered,
        totalDueCount: dueItemsFiltered.length,
      }
    : null;

  const completedStages = stages.filter((s) => stageProgress[s.id]?.completed);
  const isNewUser = completedStages.length === 0 && safeSessions.length === 0;
  const allCompleted = completedStages.length >= stages.length;

  // Candidate unlocked incomplete stages
  const availableIncomplete = stages.filter(
    (s) => !stageProgress[s.id]?.completed && checkUnlocked(s)
  );

  // Resume attempted-but-incomplete stage first
  const attemptedIncomplete = availableIncomplete.find(
    (s) => Array.isArray(stageAttempts[s.id]) && stageAttempts[s.id].length > 0
  );

  let chosenStage = null;
  if (allCompleted) {
    // Pick least recently practiced completed stage to avoid repeating the latest run
    chosenStage =
      [...stages].reverse().find((s) => !recentSourceIds.has(s.id)) || stages[stages.length - 1];
  } else {
    chosenStage =
      attemptedIncomplete ||
      availableIncomplete.find((s) => !recentSourceIds.has(s.id)) ||
      availableIncomplete[0] ||
      stages[0];
  }

  let focusKind = 'stage-progression';
  let reason = isNewUser
    ? 'Start here to master home-row finger placement and steady accuracy.'
    : `Next unlocked stage in ${chosenStage?.sectionTitle || 'your Academy path'}.`;
  let secondaryAction = null;

  if (allCompleted) {
    focusKind = 'mastery-replay';
    reason = `All ${stages.length} Academy stages completed! Replay "${chosenStage.title}" to sharpen 5-star speed and precision.`;
  } else if (analysis.totalAttempts < MIN_KEY_SAMPLE_SIZE) {
    focusKind = 'starter-fallback';
    reason = isNewUser
      ? 'Complete Stage 1 or a Quick Test to gather real accuracy baseline data.'
      : `Continue with Stage ${chosenStage.stageNumber} while building at least ${MIN_KEY_SAMPLE_SIZE} attempts per key.`;
  } else if (weakestKey && latestSessionType !== 'adaptive') {
    focusKind = 'weak-keys';
    const weakKeysList = analysis.weakKeys.slice(0, 3).map((k) => k.key);
    reason = `Accuracy on "${weakestKey.key.toUpperCase()}" is ${weakestKey.accuracy}%—combine a focused drill with Stage ${chosenStage.stageNumber}.`;
    secondaryAction = {
      label: `Drill "${weakestKey.key.toUpperCase()}" (${weakestKey.accuracy}%)`,
      to: '/weak-keys',
      state: {
        autoDrill: {
          targetKeys: weakKeysList,
          title: `Mastery Drill: ${weakKeysList.map((k) => k.toUpperCase()).join(' ')}`,
          initialAccuracy: weakestKey.accuracy,
          nonce: `rec_${chosenStage.id}`,
        },
      },
    };
  } else if (slowBigram && latestSessionType !== 'adaptive') {
    focusKind = 'slow-bigrams';
    const bigrams = analysis.slowBigrams.slice(0, 2).map((b) => b.bigram);
    const keys = Array.from(new Set(bigrams.flatMap((bg) => bg.split(''))));
    reason = `Transition "${formatBigramDisplay(slowBigram.bigram)}" is ${slowBigram.slowerPct}% slower than average—smooth it before Stage ${chosenStage.stageNumber}.`;
    secondaryAction = {
      label: `Drill "${formatBigramDisplay(slowBigram.bigram)}"`,
      to: '/weak-keys',
      state: {
        autoDrill: {
          targetKeys: keys,
          targetBigrams: bigrams,
          title: `Transition Drill: ${bigrams.map(formatBigramDisplay).join(' ')}`,
          initialAccuracy: 82,
          nonce: `rec_bg_${chosenStage.id}`,
        },
      },
    };
  } else if (difficultTrigram && latestSessionType !== 'adaptive') {
    focusKind = 'difficult-trigrams';
    const trigrams = analysis.difficultTrigrams.slice(0, 3).map((t) => t.trigram);
    const keys = Array.from(new Set(trigrams.flatMap((tg) => tg.split(''))));
    reason = `3-key cluster "${formatTrigramDisplay(difficultTrigram.trigram)}" has ${difficultTrigram.errorRate}% errors—drill it before Stage ${chosenStage.stageNumber}.`;
    secondaryAction = {
      label: `Drill "${formatTrigramDisplay(difficultTrigram.trigram)}"`,
      to: '/weak-keys',
      state: {
        autoDrill: {
          targetKeys: keys,
          targetTrigrams: trigrams,
          title: `Trigram Flow Drill: ${trigrams.map(formatTrigramDisplay).join(' ')}`,
          initialAccuracy: Math.max(65, Math.round(100 - (difficultTrigram.errorRate || 15))),
          nonce: `rec_tg_${chosenStage.id}`,
        },
      },
    };
  } else if (recentSessions.length >= 2 && recentAccuracy > 0 && recentAccuracy < 88) {
    focusKind = 'accuracy-consolidation';
    reason = `Recent accuracy dipped to ${recentAccuracy}%—ease the pace slightly on Stage ${chosenStage.stageNumber} (${chosenStage.requiredAccuracy}% goal).`;
    secondaryAction = {
      label: 'Calm Home-Row Drill',
      to: '/keyboard',
      state: { autoKeyboard: { modeId: 'home' } },
    };
  } else if (
    recentSessions.length >= 2 &&
    recentAccuracy >= 95 &&
    recentWpm >= (chosenStage?.recommendedWpm || 20) + 12
  ) {
    focusKind = 'advance-pace';
    reason = `Strong pace (${recentWpm} WPM at ${recentAccuracy}% accuracy)—breeze through Stage ${chosenStage.stageNumber} toward tougher sections.`;
  }

  // Build ranked Personalized Learning Path with clear explanations
  const learningPath = [];
  if (dueRevision && dueRevision.totalDueCount > 0) {
    const dueKeys = dueRevision.dueItems.filter((d) => d.kind === 'key').map((d) => d.target);
    const dueBgs = dueRevision.dueItems.filter((d) => d.kind === 'bigram').map((d) => d.target);
    const dueTgs = dueRevision.dueItems.filter((d) => d.kind === 'trigram').map((d) => d.target);
    const targetKeys = Array.from(
      new Set([...dueKeys, ...dueBgs.flatMap((b) => b.split('')), ...dueTgs.flatMap((t) => t.split(''))])
    );
    learningPath.push({
      id: 'smart-revision',
      kind: 'revision',
      label: `Smart Revision (${dueRevision.totalDueCount} due)`,
      why: `Spaced repetition queued ${dueRevision.dueItems.map((i) => i.target.toUpperCase()).slice(0, 3).join(', ')} based on past mistakes.`,
      to: '/weak-keys',
      state: {
        autoDrill: {
          targetKeys:
            targetKeys.length > 0
              ? targetKeys
              : Array.from(learnedKeysSet || ['f', 'j']).filter((k) => k !== ' ').slice(0, 4),
          targetBigrams: dueBgs,
          targetTrigrams: dueTgs,
          revisionTargets: dueRevision.dueItems.map((i) => i.id),
          title: 'Scheduled Smart Revision',
          initialAccuracy: weakestKey?.accuracy ?? 80,
          nonce: `rev_${Date.now()}`,
        },
      },
    });
  }

  if (weakestKey) {
    const earlierReviewStage = stages.find(
      (s) =>
        stageProgress[s.id]?.completed &&
        Array.isArray(s.newKeys) &&
        s.newKeys.some((k) => k.toLowerCase() === weakestKey.key.toLowerCase())
    );
    if (earlierReviewStage) {
      learningPath.push({
        id: 'review-earlier-stage',
        kind: 'stage-review',
        label: `Review Stage ${earlierReviewStage.stageNumber}`,
        why: `Focuses directly on "${weakestKey.key.toUpperCase()}" (${weakestKey.accuracy}% accuracy) using keys you already mastered.`,
        to: `/academy/${earlierReviewStage.id}`,
      });
    }
  }

  learningPath.push({
    id: 'next-curriculum-stage',
    kind: attemptedIncomplete ? 'retry-stage' : allCompleted ? 'mastery-challenge' : 'next-stage',
    label: attemptedIncomplete
      ? `Retry Stage ${chosenStage.stageNumber}`
      : allCompleted
        ? `Mastery Run: Stage ${chosenStage.stageNumber}`
        : `Continue Stage ${chosenStage.stageNumber}`,
    why: reason,
    to: `/academy/${chosenStage.id}`,
  });

  if (secondaryAction) {
    learningPath.push({
      id: 'secondary-skill-drill',
      kind: focusKind,
      label: secondaryAction.label,
      why: reason,
      to: secondaryAction.to,
      state: secondaryAction.state,
    });
  }

  return {
    stage: chosenStage,
    isNewUser,
    allCompleted,
    focusKind,
    reason,
    secondaryAction,
    learningPath,
    telemetrySnapshot: {
      recentWpm,
      recentAccuracy,
      avgConsistencyPct: perfSummary.avgConsistencyPct,
      weakestKey: weakestKey?.key || null,
      slowBigram: slowBigram?.bigram || null,
      difficultTrigram: difficultTrigram?.trigram || null,
      dueRevisionsCount: dueRevision?.totalDueCount || 0,
      sampleCount: analysis.totalAttempts,
    },
  };
}
