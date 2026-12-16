import { evaluateStageResult } from './scoreCalculator.js';
import { computeActivityXP } from './gamification/xpCalculator.js';
import { calculateLevelInfo } from './gamification/levelCalculator.js';
import {
  buildAchievementContext,
  evaluateAchievements,
} from './gamification/achievementEngine.js';

export function formatMistakeTargetLabel(kind, target) {
  if (!target) return '';
  if (kind === 'bigram') {
    return `${target[0]?.toUpperCase() || ''}\u2192${target[1]?.toUpperCase() || ''}`;
  }
  if (target === ' ') return 'Space';
  if (target === '\n') return 'Enter';
  if (target === '\t') return 'Tab';
  return target.length === 1 ? target.toUpperCase() : target;
}

/**
 * Extracts up to `limit` top mistyped keys or bigrams from a single completed run's
 * timingSummary and/or per-key attempt fallback, purely in memory.
 */
export function extractTopMistakes(timingSummary = {}, sessionKeyAttempts = {}, limit = 3) {
  const items = [];
  const seenTargets = new Set();

  if (timingSummary && typeof timingSummary === 'object') {
    for (const [k, stat] of Object.entries(timingSummary.perKey || {})) {
      const errors = Number(stat?.errors) || 0;
      if (errors <= 0) continue;
      seenTargets.add(`key:${k}`);
      items.push({
        kind: 'key',
        target: k,
        display: formatMistakeTargetLabel('key', k),
        errors,
        attempts: Number(stat?.attempts) || errors,
        avgLatencyMs: Number(stat?.avgLatencyMs) || 0,
      });
    }

    for (const [bg, stat] of Object.entries(timingSummary.perBigram || {})) {
      const errors = Number(stat?.errors) || 0;
      if (errors <= 0 || bg.length !== 2) continue;
      seenTargets.add(`bigram:${bg}`);
      items.push({
        kind: 'bigram',
        target: bg,
        display: formatMistakeTargetLabel('bigram', bg),
        errors,
        attempts: Number(stat?.attempts) || errors,
        avgLatencyMs: Number(stat?.avgLatencyMs) || 0,
      });
    }
  }

  if (sessionKeyAttempts && typeof sessionKeyAttempts === 'object') {
    for (const [k, stat] of Object.entries(sessionKeyAttempts)) {
      const errors = Number(stat?.incorrect) || 0;
      if (errors <= 0 || seenTargets.has(`key:${k}`)) continue;
      items.push({
        kind: 'key',
        target: k,
        display: formatMistakeTargetLabel('key', k),
        errors,
        attempts: Number(stat?.total) || errors,
        avgLatencyMs: 0,
      });
    }
  }

  items.sort((a, b) => {
    if (b.errors !== a.errors) return b.errors - a.errors;
    if (a.kind !== b.kind) return a.kind === 'key' ? -1 : 1;
    return b.avgLatencyMs - a.avgLatencyMs;
  });

  return items.slice(0, limit);
}

const RARE_OR_HIGHER = new Set(['Rare', 'Epic', 'Legendary', 'Mythic']);

function buildReaction({ passed, stars, wpm, accuracy, isPersonalBest, headline, newBadges = [] }) {
  if (!passed) {
    return {
      expression: 'worried',
      lines: [
        `Keep your shoulders relaxed — you typed ${wpm} WPM at ${accuracy}% accuracy.`,
        'Slow down slightly on tricky transitions and you will clear this stage cleanly.',
      ],
    };
  }
  const hasRareBadge = Array.isArray(newBadges) && newBadges.some((b) => RARE_OR_HIGHER.has(b?.rarity));
  if (hasRareBadge) {
    return {
      expression: 'surprised',
      lines: [
        `Whoa — rare badge unlocked! Clocking ${wpm} WPM at ${accuracy}% accuracy surprised even telemetry!`,
        'Check your Achievements showcase to inspect your newly unlocked reward.',
      ],
    };
  }
  if (isPersonalBest || stars >= 5) {
    return {
      expression: 'celebrate',
      lines: [
        `${headline} Clocking ${wpm} WPM at ${accuracy}% accuracy shows rock-solid finger control.`,
        'Your home-row discipline is turning into effortless flight speed!',
      ],
    };
  }
  if (stars >= 3) {
    return {
      expression: 'cheer',
      lines: [
        `Smooth landing at ${wpm} WPM with ${accuracy}% accuracy.`,
        'Steady breathing between sentences will unlock even higher precision next run.',
      ],
    };
  }
  return {
    expression: 'idle',
    lines: [
      `Run logged at ${wpm} WPM and ${accuracy}% accuracy.`,
      'Try another lap or drill your weakest key combo to sharpen rhythm.',
    ],
  };
}

/**
 * Predicts newly unlocked badges purely in memory before deferred storage flushes.
 */
export function predictNewBadgesInMemory({
  sessions = [],
  newSession = null,
  lessonsProgress = {},
  stageProgress = {},
  stageAttempts = {},
  keyboardStats = {},
  longestStreak = 0,
  flags = {},
  unlockedAchievements = {},
}) {
  try {
    const nextSessions = newSession ? [newSession, ...sessions] : sessions;
    const ctx = buildAchievementContext({
      sessions: nextSessions,
      lessonsProgress,
      stageProgress,
      stageAttempts,
      keyboardStats,
      longestStreak,
      flags,
    });
    return evaluateAchievements(ctx, unlockedAchievements).map((b) => ({
      id: b.id,
      name: b.name,
      rarity: b.rarity,
      xp: b.xp,
    }));
  } catch {
    return [];
  }
}

/**
 * Builds an in-memory result payload for /academy/:stageId/result, /lessons/:lessonId/result,
 * /quick-test/result, or /play/result so the ResultPage paints immediately with zero storage reads.
 */
export function buildResultPayload({
  context, // 'stage' | 'lesson' | 'quick-test' | 'play'
  subType = null, // 'keyboard' | 'passage' | 'programmer' | 'adaptive' | 'game'
  sessionId,
  sourceId,
  title,
  subtitle = '',
  badgeLabel = '',
  metrics,
  evaluation = null, // from evaluateStageResult for stages
  explicitScore = null,
  explicitPassed = true,
  previousWpm = null,
  previousAccuracy = null,
  deltaLabel = 'vs prev',
  isPersonalBest = false,
  requirements = null, // { requiredAccuracy, recommendedWpm, metAccuracy, metSpeed, evaluationMessage }
  xpType,
  xpId,
  xpProfile = { xp: 0, awardedSources: {} },
  newBadges = [],
  timingSummary = null,
  sessionKeyAttempts = null,
  sessionMistakes = [],
  primaryAction = null, // { label, to, state, disabled, disabledReason }
  retryAction = null, // { label, to, state, replace }
  backAction = { label: 'Back', to: '/' },
  extraStats = null, // e.g. game maxCombo or codeMetrics
  exerciseResults = null,
  recommendationText = null,
}) {
  const wpm = Number(metrics?.wpm) || 0;
  const accuracy = Number(metrics?.accuracy) || 0;
  const errorPercentage = Number(metrics?.errorPercentage) || 0;

  // Stages supply exact evaluateStageResult output; other activities use consistent star visuals without touching stage gating
  const visualEval =
    evaluation ||
    evaluateStageResult({
      wpm,
      accuracy,
      errorPercentage,
      requiredAccuracy: 85,
      recommendedWpm: 35,
      accuracyPriority: false,
    });

  const passed = evaluation ? Boolean(evaluation.passed) : Boolean(explicitPassed);
  const stars = evaluation ? evaluation.stars : visualEval.stars;
  const score =
    typeof explicitScore === 'number'
      ? explicitScore
      : evaluation
      ? evaluation.score
      : visualEval.score;

  const wpmDelta =
    typeof previousWpm === 'number' && previousWpm > 0 ? Math.round(wpm - previousWpm) : null;
  const accuracyDelta =
    typeof previousAccuracy === 'number' && previousAccuracy > 0
      ? Math.round((accuracy - previousAccuracy) * 10) / 10
      : null;

  const xpActivity = xpType
    ? computeActivityXP({
        type: xpType,
        id: xpId || sessionId,
        sessionId,
        passed,
        stars,
        improved: isPersonalBest,
        awardedSources: xpProfile?.awardedSources || {},
      })
    : null;

  const badgesXp = newBadges.reduce((sum, b) => sum + (Number(b.xp) || 0), 0);
  const baseXp = Number(xpProfile?.xp) || 0;
  const xpGained = (xpActivity?.xpAmount || 0) + badgesXp;
  const levelBefore = calculateLevelInfo(baseXp).level;
  const levelAfter = calculateLevelInfo(baseXp + xpGained).level;

  const headline = evaluation
    ? passed
      ? stars >= 5
        ? 'Outstanding Flight!'
        : 'Stage Passed!'
      : 'Keep Practicing!'
    : explicitPassed
    ? 'Great Flight!'
    : 'Out of Lives!';

  const topMistakes = extractTopMistakes(timingSummary, sessionKeyAttempts, 3);
  const reaction = buildReaction({ passed, stars, wpm, accuracy, isPersonalBest, headline, newBadges });

  return {
    schemaVersion: 1,
    sessionId,
    context,
    subType,
    sourceId,
    title,
    subtitle,
    badgeLabel,
    headline,
    passed,
    stars,
    score,
    isPersonalBest,
    metrics: {
      wpm,
      accuracy,
      cpm: Number(metrics?.cpm) || 0,
      elapsedSeconds: Number(metrics?.elapsedSeconds) || 0,
      correctKeystrokes: Number(metrics?.correctKeystrokes) || 0,
      incorrectKeystrokes: Number(metrics?.incorrectKeystrokes) || 0,
      totalKeystrokes: Number(metrics?.totalKeystrokes) || 0,
      errorPercentage,
    },
    deltas: {
      wpmDelta,
      accuracyDelta,
      referenceLabel: deltaLabel,
    },
    requirements,
    xp: {
      amount: xpGained,
      reason: xpActivity?.reason || (newBadges.length ? 'Badge Unlocked' : null),
      levelBefore,
      levelAfter,
      leveledUp: levelAfter > levelBefore,
    },
    newBadges,
    topMistakes,
    sessionMistakes: Array.isArray(sessionMistakes) ? sessionMistakes.slice(0, 30) : [],
    reaction,
    extraStats,
    exerciseResults: Array.isArray(exerciseResults) ? exerciseResults : null,
    recommendationText: recommendationText || null,
    navigation: {
      primary: primaryAction,
      retry: retryAction,
      back: backAction,
    },
    createdAt: new Date().toISOString(),
  };
}
