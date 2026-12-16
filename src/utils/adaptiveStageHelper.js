import { analyzeKeyboardStats } from './adaptiveEngine.js';
import { filterWordsByKeys, pickVariedSequence } from '../data/curriculum/cumulativeEngine.js';
import { CURATED_CUMULATIVE_WORDS } from '../data/curriculum/curriculumContentBank.js';

/**
 * Computes stage-level adaptive insights and optional reinforcement word set
 * strictly restricted to keys already permitted in `stage.learnedKeys`.
 */
export function buildAdaptiveStageContext({
  stage,
  keyboardStats = {},
  adaptiveProgress = {},
  timingStats = null,
  sessions = [],
} = {}) {
  if (!stage) {
    return {
      weakStageKeys: [],
      slowStageBigrams: [],
      reinforcementWords: '',
      difficultyAdjustment: 0,
      recommendedReviewMessage: null,
    };
  }

  const analysis = analyzeKeyboardStats(keyboardStats, adaptiveProgress, 10, timingStats);
  const learnedSet = new Set(
    (stage.learnedKeys || []).filter((k) => k.length === 1).map((k) => k.toLowerCase())
  );
  const fullAlphaAllowed =
    !stage.restrictedKeysMode ||
    stage.learnedKeys?.includes('Full Keyboard') ||
    stage.learnedKeys?.includes('all-letters');

  const weakStageKeys = (analysis.weakKeys || [])
    .filter((w) => fullAlphaAllowed || learnedSet.has(w.key.toLowerCase()))
    .slice(0, 4);

  const slowStageBigrams = (analysis.slowBigrams || [])
    .filter((b) => fullAlphaAllowed || (learnedSet.has(b.bigram[0]) && learnedSet.has(b.bigram[1])))
    .slice(0, 3);

  let reinforcementWords = '';
  if (weakStageKeys.length > 0 && stage.stageNumber >= 5) {
    const allowedKeys = fullAlphaAllowed
      ? ['a','b','c','d','e','f','g','h','i','j','k','l','m','n','o','p','q','r','s','t','u','v','w','x','y','z']
      : Array.from(learnedSet);
    const matchingWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, allowedKeys, {
      focusKeys: weakStageKeys.map((k) => k.key),
      minLen: 2,
      maxLen: 9,
    });
    if (matchingWords.length >= 4) {
      reinforcementWords = pickVariedSequence(matchingWords, stage.stageNumber, 12);
    }
  }

  const recent = (Array.isArray(sessions) ? sessions : []).slice(0, 6);
  const avgRecentAcc = recent.length
    ? recent.reduce((s, r) => s + (Number(r?.accuracy) || 0), 0) / recent.length
    : 92;

  let recommendedReviewMessage = null;
  if (weakStageKeys.length > 0) {
    const top = weakStageKeys[0];
    recommendedReviewMessage = `Key "${top.key.toUpperCase()}" is at ${top.accuracy}% accuracy — slow slightly when it appears in this stage.`;
  } else if (slowStageBigrams.length > 0) {
    recommendedReviewMessage = `Transition "${slowStageBigrams[0].display}" averages ${slowStageBigrams[0].avgLatencyMs} ms — aim for smooth two-letter flow.`;
  } else if (recent.length >= 3 && avgRecentAcc < 86) {
    recommendedReviewMessage = 'Recent accuracy dipped slightly — prioritize precision over burst speed on each exercise.';
  }

  return {
    weakStageKeys,
    slowStageBigrams,
    reinforcementWords,
    recommendedReviewMessage,
    adjustedTargetWpm:
      recent.length >= 3 && avgRecentAcc < 85
        ? Math.max(8, stage.recommendedWpm - 3)
        : stage.recommendedWpm,
  };
}
