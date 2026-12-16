import {
  MIN_KEY_SAMPLE_SIZE,
  MASTERY_MIN_ATTEMPTS,
  STALE_DAYS_THRESHOLD,
  classifyKeyAccuracy,
  getAdaptiveDifficultyLevel,
} from '../data/adaptive/difficultyRules.js';
import { getFingerForKey } from '../data/keyboard/fingerMapping.js';
import { KEY_WORDS_BANK, SHORT_SENTENCE_BANK } from '../data/adaptive/exerciseTemplates.js';

export function formatBigramDisplay(bigram = '') {
  if (typeof bigram !== 'string' || bigram.length < 2) return bigram;
  return `${bigram[0]}→${bigram[1]}`;
}

export function formatTrigramDisplay(trigram = '') {
  if (typeof trigram !== 'string' || trigram.length < 3) return trigram;
  return `${trigram[0]}→${trigram[1]}→${trigram[2]}`;
}

export function isValidCompletedSession(session) {
  if (!session || typeof session !== 'object') return false;
  const dur = Number(session.durationSeconds);
  const keys = Number(session.totalKeystrokes);
  const wpm = Number(session.wpm);
  const acc = Number(session.accuracy);
  return (
    Number.isFinite(dur) &&
    dur > 0 &&
    Number.isFinite(keys) &&
    keys >= 5 &&
    Number.isFinite(wpm) &&
    wpm >= 0 &&
    Number.isFinite(acc) &&
    acc >= 0 &&
    acc <= 100
  );
}

export function computeSessionPerformanceSummary(sessions = []) {
  const valid = (Array.isArray(sessions) ? sessions : [])
    .filter(isValidCompletedSession)
    .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

  if (valid.length === 0) {
    return {
      validCount: 0,
      recentWpm: 0,
      recentAccuracy: 0,
      avgConsistencyPct: null,
      wpmDelta: 0,
      accuracyDelta: 0,
      netWpmAvg: 0,
    };
  }

  const recent = valid.slice(0, 5);
  const prior = valid.slice(5, 10);
  const avg = (list, pick) =>
    list.length ? list.reduce((s, r) => s + (Number(pick(r)) || 0), 0) / list.length : 0;

  const recentWpm = Math.round(avg(recent, (s) => s.wpm));
  const recentAccuracy = Math.round(avg(recent, (s) => s.accuracy) * 10) / 10;
  const netWpmAvg = Math.round(
    avg(recent, (s) => Math.max(0, Math.round((Number(s.wpm) || 0) * ((Number(s.accuracy) || 0) / 100))))
  );

  const consistencySamples = recent
    .map((s) => Number(s.consistencyPct))
    .filter((n) => Number.isFinite(n) && n > 0);
  const avgConsistencyPct = consistencySamples.length
    ? Math.round(consistencySamples.reduce((s, n) => s + n, 0) / consistencySamples.length)
    : null;

  const wpmDelta = prior.length ? Math.round(recentWpm - avg(prior, (s) => s.wpm)) : 0;
  const accuracyDelta = prior.length
    ? Math.round((recentAccuracy - avg(prior, (s) => s.accuracy)) * 10) / 10
    : 0;

  return {
    validCount: valid.length,
    recentWpm,
    recentAccuracy,
    avgConsistencyPct,
    wpmDelta,
    accuracyDelta,
    netWpmAvg,
  };
}

export function isTargetAllowedByLearnedKeys(target = '', allowedKeys = null) {
  if (!allowedKeys) return true;
  const allowedSet =
    allowedKeys instanceof Set
      ? allowedKeys
      : new Set(Array.from(allowedKeys).map((k) => String(k).toLowerCase()));
  const str = String(target || '').toLowerCase();
  if (!str) return false;
  for (let i = 0; i < str.length; i += 1) {
    if (!allowedSet.has(str[i])) return false;
  }
  return true;
}

export function analyzeKeyboardStats(
  keyboardStats = {},
  adaptiveProgress = {},
  minSample = MIN_KEY_SAMPLE_SIZE,
  timingStats = null,
  options = {}
) {
  const allowedKeys = options?.allowedKeys || null;
  const allowedSet = allowedKeys
    ? allowedKeys instanceof Set
      ? allowedKeys
      : new Set(Array.from(allowedKeys).map((k) => String(k).toLowerCase()))
    : null;
  const isKeyAllowed = (k) => !allowedSet || allowedSet.has(String(k || '').toLowerCase());
  const isSeqAllowed = (seq) => !allowedSet || isTargetAllowedByLearnedKeys(seq, allowedSet);
  const now = Date.now();
  const timingKeys = timingStats?.keys && typeof timingStats.keys === 'object' ? timingStats.keys : {};
  const timingBigrams =
    timingStats?.bigrams && typeof timingStats.bigrams === 'object' ? timingStats.bigrams : {};
  const timingTrigrams =
    timingStats?.trigrams && typeof timingStats.trigrams === 'object' ? timingStats.trigrams : {};

  // Baseline latency across qualified keys with >= minSample attempts
  const qualifiedTimingKeys = Object.entries(timingKeys)
    .filter(([k, s]) => k !== ' ' && (s?.attempts || 0) >= minSample && (s?.avgLatencyMs || 0) > 0);
  const baselineKeyLatencyMs = qualifiedTimingKeys.length
    ? Math.round(
        qualifiedTimingKeys.reduce((sum, [, s]) => sum + s.avgLatencyMs, 0) /
          qualifiedTimingKeys.length
      )
    : 0;

  // Include keys present either in keyboardStats or timingStats
  const allKeySet = new Set([...Object.keys(keyboardStats), ...Object.keys(timingKeys)]);
  const entries = Array.from(allKeySet)
    .filter((key) => key !== ' ')
    .map((key) => {
      const stat = keyboardStats[key] || {};
      const tStat = timingKeys[key] || {};
      const total = Math.max(stat.total || 0, tStat.attempts || 0);
      const hasKStats = (stat.total || 0) > 0;
      const correct = hasKStats ? stat.correct || 0 : Math.max(0, total - (tStat.errors || 0));
      const incorrect = hasKStats ? stat.incorrect || 0 : tStat.errors || 0;
      const accuracy = total > 0 ? Math.round((correct / total) * 1000) / 10 : 100;
      const classification = classifyKeyAccuracy(accuracy, total);
      const finger = getFingerForKey(key);
      const daysSince = stat.lastPracticedAt
        ? (now - new Date(stat.lastPracticedAt).getTime()) / (1000 * 60 * 60 * 24)
        : null;
      const prevAccuracy = adaptiveProgress[key]?.lastAccuracy ?? null;
      const improvement = prevAccuracy !== null ? Math.round((accuracy - prevAccuracy) * 10) / 10 : null;
      const isMastered = total >= MASTERY_MIN_ATTEMPTS && accuracy >= 95;

      const avgLatencyMs = tStat.avgLatencyMs || 0;
      const p90LatencyMs = tStat.p90LatencyMs || 0;
      const timingAttempts = tStat.attempts || 0;
      const slowerKeyPct =
        baselineKeyLatencyMs > 0 && avgLatencyMs > 0
          ? Math.round(((avgLatencyMs - baselineKeyLatencyMs) / baselineKeyLatencyMs) * 100)
          : 0;
      const isSlowKey =
        timingAttempts >= minSample &&
        avgLatencyMs > 0 &&
        (avgLatencyMs >= Math.max(250, Math.round(baselineKeyLatencyMs * 1.25)) ||
          p90LatencyMs >= Math.max(420, Math.round(baselineKeyLatencyMs * 1.7)));

      const adaptRec = adaptiveProgress?.[key] || null;
      const severity =
        total < minSample
          ? 'none'
          : accuracy < 50
            ? 'critical'
            : accuracy < 70
              ? 'high'
              : accuracy < 85
                ? 'moderate'
                : 'none';
      const severityScore =
        total < minSample
          ? 0
          : Math.round(
              Math.max(0, 95 - accuracy) * 2 +
                Math.min(40, incorrect * 1.5) +
                (isSlowKey ? 15 : 0) +
                (daysSince !== null && daysSince >= STALE_DAYS_THRESHOLD ? 8 : 0) -
                (adaptRec && accuracy >= 92 ? 25 : 0)
            );
      const recoveryStatus = isMastered
        ? adaptRec
          ? 'recovered'
          : 'mastered'
        : adaptRec && accuracy >= 90
          ? 'recovered'
          : improvement !== null && improvement > 0.5
            ? 'improving'
            : accuracy < 85 && total >= minSample
              ? 'needs-review'
              : 'steady';

      return {
        key,
        total,
        correct,
        incorrect,
        accuracy,
        classification,
        severity,
        severityScore,
        recoveryStatus,
        finger,
        lastPracticedAt: stat.lastPracticedAt || null,
        daysSince,
        improvement,
        isMastered,
        hasEnoughData: total >= minSample,
        timingAttempts,
        avgLatencyMs,
        p90LatencyMs,
        slowerKeyPct,
        isSlowKey,
      };
    });

  const qualified = entries.filter((e) => e.hasEnoughData);
  const qualifiedForTips = qualified.filter((e) => isKeyAllowed(e.key));
  const weakKeys = qualifiedForTips
    .filter((e) => e.accuracy < 85)
    .sort((a, b) => a.accuracy - b.accuracy || b.incorrect - a.incorrect);

  const slowKeys = entries
    .filter((e) => e.isSlowKey && isKeyAllowed(e.key))
    .sort((a, b) => b.avgLatencyMs - a.avgLatencyMs);

  const slowestKeys = entries
    .filter((e) => e.timingAttempts >= minSample && e.avgLatencyMs > 0 && isKeyAllowed(e.key))
    .sort((a, b) => b.avgLatencyMs - a.avgLatencyMs)
    .slice(0, 10);

  // Bigram analysis (keeping minSample = 10 threshold; filtered to learned keys when constrained)
  const qualifiedBigramEntries = Object.entries(timingBigrams)
    .filter(([bg, b]) => (b?.attempts || 0) >= minSample && (b?.avgLatencyMs || 0) > 0 && isSeqAllowed(bg))
    .map(([bigram, b]) => ({
      bigram,
      display: formatBigramDisplay(bigram),
      attempts: b.attempts,
      errors: b.errors || 0,
      avgLatencyMs: b.avgLatencyMs,
    }));

  const baselineBigramLatencyMs = qualifiedBigramEntries.length
    ? Math.round(
        qualifiedBigramEntries.reduce((sum, b) => sum + b.avgLatencyMs, 0) /
          qualifiedBigramEntries.length
      )
    : 0;

  const slowestBigrams = qualifiedBigramEntries
    .map((b) => {
      const slowerPct =
        baselineBigramLatencyMs > 0
          ? Math.round(((b.avgLatencyMs - baselineBigramLatencyMs) / baselineBigramLatencyMs) * 100)
          : 0;
      const isSlow =
        b.avgLatencyMs >= Math.max(220, Math.round(baselineBigramLatencyMs * 1.2));
      return {
        ...b,
        slowerPct,
        isSlow,
      };
    })
    .sort((a, b) => b.avgLatencyMs - a.avgLatencyMs)
    .slice(0, 12);

  const slowBigrams = slowestBigrams.filter((b) => b.isSlow);

  // Trigram analysis (keeping minSample threshold; filtered to learned keys when constrained)
  const qualifiedTrigramEntries = Object.entries(timingTrigrams)
    .filter(([tg, t]) => (t?.attempts || 0) >= minSample && isSeqAllowed(tg))
    .map(([trigram, t]) => {
      const errRate = t.attempts > 0 ? Math.round(((t.errors || 0) / t.attempts) * 1000) / 10 : 0;
      return {
        trigram,
        display: formatTrigramDisplay(trigram),
        attempts: t.attempts,
        errors: t.errors || 0,
        errorRate: errRate,
        avgLatencyMs: t.avgLatencyMs || 0,
      };
    });

  const timedTrigrams = qualifiedTrigramEntries.filter((t) => t.avgLatencyMs > 0);
  const baselineTrigramLatencyMs = timedTrigrams.length
    ? Math.round(timedTrigrams.reduce((sum, t) => sum + t.avgLatencyMs, 0) / timedTrigrams.length)
    : 0;

  const slowestTrigrams = qualifiedTrigramEntries
    .map((t) => {
      const slowerPct =
        baselineTrigramLatencyMs > 0 && t.avgLatencyMs > 0
          ? Math.round(((t.avgLatencyMs - baselineTrigramLatencyMs) / baselineTrigramLatencyMs) * 100)
          : 0;
      const isDifficult =
        t.errorRate >= 12 ||
        (t.avgLatencyMs > 0 && t.avgLatencyMs >= Math.max(250, Math.round(baselineTrigramLatencyMs * 1.2)));
      return {
        ...t,
        slowerPct,
        isDifficult,
      };
    })
    .sort((a, b) => b.errorRate * 10 + b.avgLatencyMs - (a.errorRate * 10 + a.avgLatencyMs))
    .slice(0, 10);

  const difficultTrigrams = slowestTrigrams.filter((t) => t.isDifficult);
  const recoveredKeys = entries.filter((e) => e.recoveryStatus === 'recovered');

  const masteredKeys = entries.filter((e) => e.isMastered);
  const mostIncorrectKeys = [...qualifiedForTips].sort((a, b) => b.incorrect - a.incorrect).slice(0, 5);
  const lowestAccuracyKeys = [...qualifiedForTips].sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);
  const staleKeys = qualifiedForTips.filter((e) => e.daysSince !== null && e.daysSince >= STALE_DAYS_THRESHOLD);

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
  } else if (qualifiedForTips.length === 0) {
    recommendations.push({
      id: 'need-more-samples',
      text: `Keep practicing! Learned keys need at least ${minSample} attempts before being classified as weak.`,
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

    if (slowBigrams.length > 0) {
      const topBg = slowBigrams[0];
      const pctText =
        topBg.slowerPct > 0 ? `${topBg.slowerPct}% slower than your average` : 'noticeably slower';
      recommendations.push({
        id: 'slow-bigram',
        text: `Your ${topBg.display} transition is ${pctText} (${topBg.avgLatencyMs} ms avg).`,
        targetBigrams: slowBigrams.slice(0, 5).map((b) => b.bigram),
        targetKeys: Array.from(new Set(slowBigrams.slice(0, 3).flatMap((b) => b.bigram.split('')))),
        actionType: 'train-bigram',
      });
    }

    const highAccSlowKey = slowKeys.find((k) => k.accuracy >= 85);
    if (highAccSlowKey) {
      recommendations.push({
        id: 'slow-accurate-key',
        text: `Key "${highAccSlowKey.key.toUpperCase()}" has ${highAccSlowKey.accuracy}% accuracy but averages ${highAccSlowKey.avgLatencyMs} ms. Practice quick bursts to build speed.`,
        targetKeys: [highAccSlowKey.key],
        actionType: 'train-key',
      });
    }

    if (difficultTrigrams.length > 0) {
      const topTg = difficultTrigrams[0];
      recommendations.push({
        id: 'difficult-trigram',
        text: `Trigram "${topTg.display}" shows ${topTg.errorRate}% error rate (${topTg.avgLatencyMs || '—'} ms avg). Practice 3-key flow.`,
        targetTrigrams: difficultTrigrams.slice(0, 4).map((t) => t.trigram),
        targetKeys: Array.from(new Set(difficultTrigrams.slice(0, 3).flatMap((t) => t.trigram.split('')))),
        actionType: 'train-trigram',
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
    slowKeys,
    slowestKeys,
    slowestBigrams,
    slowBigrams,
    slowestTrigrams,
    difficultTrigrams,
    baselineKeyLatencyMs,
    baselineBigramLatencyMs,
    baselineTrigramLatencyMs,
    masteredKeys,
    recoveredKeys,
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

const BIGRAM_WORD_BANK = [
  'the', 'this', 'that', 'there', 'with', 'then', 'when', 'what', 'where', 'which',
  'quick', 'quiet', 'queen', 'equal', 'query', 'quote', 'require', 'sequence', 'unique',
  'about', 'after', 'again', 'against', 'almost', 'already', 'always', 'another', 'around',
  'because', 'before', 'between', 'build', 'change', 'check', 'clean', 'could', 'create',
  'every', 'example', 'factor', 'first', 'focus', 'follow', 'found', 'frame', 'function',
  'general', 'github', 'great', 'group', 'handle', 'hover', 'index', 'input', 'into',
  'jacket', 'just', 'keep', 'key', 'keyboard', 'known', 'large', 'later', 'learn', 'level',
  'light', 'local', 'logic', 'longer', 'matrix', 'memory', 'metric', 'module', 'motion',
  'narrow', 'never', 'number', 'object', 'other', 'output', 'panel', 'parse', 'pattern',
  'people', 'pilot', 'place', 'point', 'power', 'practice', 'print', 'profile', 'project',
  'python', 'queue', 'range', 'react', 'ready', 'record', 'return', 'right', 'round',
  'route', 'sample', 'scale', 'score', 'script', 'search', 'second', 'select', 'session',
  'shift', 'should', 'signal', 'simple', 'single', 'slow', 'small', 'smooth', 'sound',
  'space', 'speed', 'stage', 'start', 'state', 'steady', 'still', 'store', 'stream',
  'string', 'strong', 'style', 'switch', 'symbol', 'system', 'table', 'target', 'theme',
  'think', 'third', 'those', 'three', 'through', 'timing', 'token', 'total', 'touch',
  'track', 'train', 'transition', 'typed', 'under', 'until', 'update', 'value', 'verify',
  'visual', 'water', 'while', 'white', 'whole', 'window', 'words', 'world', 'would', 'write',
  'young', 'zebra', 'zero', 'zone',
];

export function generateBigramDrill({
  targetBigrams = [],
  drillTitle = 'Slow Bigram Drill',
  difficultyLevel = 2,
}) {
  const cleanBigrams = targetBigrams
    .filter((b) => typeof b === 'string' && b.length >= 2)
    .slice(0, 6);
  const bigrams = cleanBigrams.length > 0 ? cleanBigrams : ['th', 'qu', 'st', 're'];

  const allBankWords = Array.from(
    new Set([
      ...BIGRAM_WORD_BANK,
      ...Object.values(KEY_WORDS_BANK).flat(),
    ])
  );

  const drillParts = [];
  for (const bg of bigrams) {
    const matchingWords = allBankWords.filter((w) => w.toLowerCase().includes(bg.toLowerCase()));
    if (matchingWords.length > 0) {
      drillParts.push(...matchingWords.slice(0, 3));
    } else {
      // Fallback for code/operator bigrams like => or ->
      drillParts.push(bg, `${bg}`, `a${bg}b`);
    }
  }

  // Repeat cleanly up to balanced ~14-18 tokens
  const tokens = [];
  for (let i = 0; i < Math.max(14, drillParts.length); i++) {
    tokens.push(drillParts[i % drillParts.length]);
  }

  return {
    title: drillTitle,
    targetKeys: Array.from(new Set(bigrams.flatMap((b) => b.split('')))),
    targetBigrams: bigrams,
    difficultyLevel,
    difficultyInfo: getAdaptiveDifficultyLevel(difficultyLevel === 1 ? 65 : difficultyLevel === 3 ? 90 : 80),
    text: tokens.join(' ').trim(),
  };
}

export function computeAdaptiveOptionalDifficulty({
  accuracy = 85,
  recentWpm = 0,
  recentAccuracy = 90,
  severity = 'moderate',
} = {}) {
  const effectiveAcc = Number.isFinite(Number(accuracy)) ? Number(accuracy) : recentAccuracy;
  if (severity === 'critical' || effectiveAcc < 68 || recentAccuracy < 82) {
    return getAdaptiveDifficultyLevel(60);
  }
  if (severity === 'high' || effectiveAcc < 84 || recentAccuracy < 90) {
    return getAdaptiveDifficultyLevel(78);
  }
  if (effectiveAcc < 94 || recentWpm < 45) {
    return getAdaptiveDifficultyLevel(90);
  }
  return getAdaptiveDifficultyLevel(96);
}

export function generateTrigramDrill({
  targetTrigrams = [],
  drillTitle = 'Difficult Trigram Drill',
  difficultyLevel = 2,
}) {
  const cleanTrigrams = targetTrigrams
    .filter((t) => typeof t === 'string' && t.length >= 3)
    .slice(0, 5);
  const trigrams = cleanTrigrams.length > 0 ? cleanTrigrams : ['the', 'ing', 'and', 'ion'];

  const allBankWords = Array.from(
    new Set([
      ...BIGRAM_WORD_BANK,
      ...Object.values(KEY_WORDS_BANK).flat(),
    ])
  );

  const drillParts = [];
  for (const tg of trigrams) {
    const matchingWords = allBankWords.filter((w) => w.toLowerCase().includes(tg.toLowerCase()));
    if (matchingWords.length > 0) {
      drillParts.push(...matchingWords.slice(0, 3));
    } else {
      drillParts.push(tg, `${tg} ${tg}`);
    }
  }

  const tokens = [];
  for (let i = 0; i < Math.max(12, drillParts.length); i++) {
    tokens.push(drillParts[i % drillParts.length]);
  }

  return {
    title: drillTitle,
    targetKeys: Array.from(new Set(trigrams.flatMap((t) => t.split('')))),
    targetTrigrams: trigrams,
    difficultyLevel,
    difficultyInfo: getAdaptiveDifficultyLevel(difficultyLevel === 1 ? 65 : difficultyLevel === 3 ? 90 : 80),
    text: tokens.join(' ').trim(),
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
