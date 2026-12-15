import {
  MIN_KEY_SAMPLE_SIZE,
  MASTERY_MIN_ATTEMPTS,
  STALE_DAYS_THRESHOLD,
  classifyKeyAccuracy,
  getAdaptiveDifficultyLevel,
} from '../data/adaptive/difficultyRules.js';
import { getFingerForKey } from '../data/keyboard/fingerMapping.js';
import { KEY_WORDS_BANK, SHORT_SENTENCE_BANK } from '../data/adaptive/exerciseTemplates.js';

export function analyzeKeyboardStats(keyboardStats = {}, adaptiveProgress = {}, minSample = MIN_KEY_SAMPLE_SIZE) {
  const now = Date.now();
  const entries = Object.entries(keyboardStats)
    .filter(([key]) => key !== ' ')
    .map(([key, stat]) => {
      const total = stat.total || 0;
      const correct = stat.correct || 0;
      const incorrect = stat.incorrect || 0;
      const accuracy = total > 0 ? Math.round((correct / total) * 1000) / 10 : 100;
      const classification = classifyKeyAccuracy(accuracy, total);
      const finger = getFingerForKey(key);
      const daysSince = stat.lastPracticedAt
        ? (now - new Date(stat.lastPracticedAt).getTime()) / (1000 * 60 * 60 * 24)
        : null;
      const prevAccuracy = adaptiveProgress[key]?.lastAccuracy ?? null;
      const improvement = prevAccuracy !== null ? Math.round((accuracy - prevAccuracy) * 10) / 10 : null;
      const isMastered = total >= MASTERY_MIN_ATTEMPTS && accuracy >= 95;

      return {
        key,
        total,
        correct,
        incorrect,
        accuracy,
        classification,
        finger,
        lastPracticedAt: stat.lastPracticedAt || null,
        daysSince,
        improvement,
        isMastered,
        hasEnoughData: total >= minSample,
      };
    });

  const qualified = entries.filter((e) => e.hasEnoughData);
  const weakKeys = qualified
    .filter((e) => e.accuracy < 85)
    .sort((a, b) => a.accuracy - b.accuracy || b.incorrect - a.incorrect);

  const masteredKeys = entries.filter((e) => e.isMastered);
  const mostIncorrectKeys = [...qualified].sort((a, b) => b.incorrect - a.incorrect).slice(0, 5);
  const lowestAccuracyKeys = [...qualified].sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);
  const staleKeys = qualified.filter((e) => e.daysSince !== null && e.daysSince >= STALE_DAYS_THRESHOLD);

  const totalAttempts = entries.reduce((sum, e) => sum + e.total, 0);
  const totalCorrect = entries.reduce((sum, e) => sum + e.correct, 0);
  const totalIncorrect = entries.reduce((sum, e) => sum + e.incorrect, 0);
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 1000) / 10 : 0;

  // Build personalized recommendations from actual stats
  const recommendations = [];
  if (totalAttempts === 0) {
    recommendations.push({
      id: 'start-typing',
      text: 'Complete a Quick Test or Lesson so KeyPilot can gather at least 10 attempts per key.',
      actionType: 'quick-test',
    });
  } else if (qualified.length === 0) {
    recommendations.push({
      id: 'need-more-samples',
      text: `Keep practicing! Keys need at least ${minSample} attempts before being classified as weak.`,
      actionType: 'quick-test',
    });
  } else {
    if (weakKeys.length > 0) {
      const topWeak = weakKeys[0];
      recommendations.push({
        id: 'weakest-key',
        text: `Your weakest key is "${topWeak.key.toUpperCase()}" (${topWeak.accuracy}% accuracy across ${topWeak.total} attempts).`,
        targetKeys: [topWeak.key],
        actionType: 'train-key',
      });
      if (topWeak.finger) {
        recommendations.push({
          id: 'weak-finger',
          text: `Focus on your ${topWeak.finger.label.toLowerCase()} for cleaner "${topWeak.key.toUpperCase()}" reaches.`,
          targetKeys: [topWeak.key],
          actionType: 'train-finger',
        });
      }
    } else {
      recommendations.push({
        id: 'all-strong',
        text: 'All qualified keys are at 85%+ accuracy! Push toward 95%+ mastery on your lowest keys.',
        targetKeys: lowestAccuracyKeys.slice(0, 3).map((k) => k.key),
        actionType: 'train-multi',
      });
    }

    const improved = qualified.find((e) => e.improvement !== null && e.improvement > 1);
    if (improved) {
      recommendations.push({
        id: 'improving-key',
        text: `Your accuracy on "${improved.key.toUpperCase()}" improved by +${improved.improvement}%.`,
        targetKeys: [improved.key],
        actionType: 'train-key',
      });
    }

    const numberWeak = weakKeys.filter((e) => e.key >= '0' && e.key <= '9');
    if (numberWeak.length > 0) {
      recommendations.push({
        id: 'number-weak',
        text: `You need more practice with number keys (${numberWeak.map((n) => n.key).join(', ')}).`,
        targetKeys: numberWeak.map((n) => n.key),
        actionType: 'train-multi',
      });
    }
  }

  return {
    entries,
    qualified,
    weakKeys,
    masteredKeys,
    mostIncorrectKeys,
    lowestAccuracyKeys,
    staleKeys,
    totalAttempts,
    totalCorrect,
    totalIncorrect,
    overallAccuracy,
    recommendations,
  };
}

export function generateAdaptiveDrill({ targetKeys = [], difficultyLevel = 2, drillTitle = 'Adaptive Drill' }) {
  const cleanKeys = targetKeys.filter(Boolean);
  const keys = cleanKeys.length > 0 ? cleanKeys : ['a', 's', 'd', 'f'];
  const primary = keys[0];
  const anchor = primary === 'f' ? 'j' : 'f';

  let text = '';

  if (difficultyLevel <= 1) {
    // Level 1: Individual characters + simple anchor pairs
    const tokens = [];
    for (let i = 0; i < 6; i++) {
      const k = keys[i % keys.length];
      tokens.push(`${k} ${k} ${k}`);
      tokens.push(`${k}${anchor} ${anchor}${k}`);
    }
    text = tokens.join(' ');
  } else if (difficultyLevel === 2) {
    // Level 2: Repeated combinations + real words
    const words = keys.flatMap((k) => KEY_WORDS_BANK[k] || [`${k}${anchor}${k}`, `${anchor}${k}${anchor}`]);
    const combos = keys.map((k) => `${k}${k} ${k}${anchor}${k}`);
    const selected = [...combos.slice(0, 4), ...words.slice(0, 8)];
    text = selected.join(' ');
  } else if (difficultyLevel === 3) {
    // Level 3: Real words focused on weak keys
    const pool = keys.flatMap((k) => KEY_WORDS_BANK[k] || [k.repeat(2)]);
    const unique = [...new Set(pool)];
    const chosen = [];
    for (let i = 0; i < 12; i++) {
      chosen.push(unique[i % unique.length]);
    }
    text = chosen.join(' ');
  } else {
    // Level 4: Words + short sentences
    const words = keys.flatMap((k) => (KEY_WORDS_BANK[k] || []).slice(0, 3));
    const sentence = SHORT_SENTENCE_BANK[Math.floor(Math.random() * SHORT_SENTENCE_BANK.length)];
    text = `${words.slice(0, 6).join(' ')}. ${sentence}`;
  }

  return {
    title: drillTitle,
    targetKeys: keys,
    difficultyLevel,
    difficultyInfo: getAdaptiveDifficultyLevel(
      difficultyLevel === 1 ? 60 : difficultyLevel === 2 ? 78 : difficultyLevel === 3 ? 90 : 96
    ),
    text: text.trim(),
  };
}
