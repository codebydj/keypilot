import { normalizeKeyForStats } from './keyboardMetrics.js';

export const MAX_RESERVOIR_SAMPLES = 25;
export const MAX_BIGRAMS_STORED = 250;
export const MAX_TRIGRAMS_STORED = 200;
export const MAX_VALID_LATENCY_MS = 5000;

export const BRACKET_CHARS = new Set(['(', ')', '[', ']', '{', '}', '<', '>']);

export function isSymbolChar(char) {
  return typeof char === 'string' && char.length === 1 && /[^a-zA-Z0-9\s]/.test(char);
}

export function isLeadingIndentPosition(text = '', pos = 0) {
  if (!text || pos < 0 || pos >= text.length) return false;
  const ch = text[pos];
  if (ch !== ' ' && ch !== '\t') return false;
  const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
  for (let i = lineStart; i < pos; i++) {
    if (text[i] !== ' ' && text[i] !== '\t') {
      return false;
    }
  }
  return true;
}

export function computeP90(samples = []) {
  const valid = (Array.isArray(samples) ? samples : [])
    .filter((n) => typeof n === 'number' && Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  const idx = Math.min(valid.length - 1, Math.max(0, Math.ceil(0.9 * valid.length) - 1));
  return Math.round(valid[idx]);
}

export function mergeLatencyReservoir(
  existing = [],
  incoming = [],
  maxSamples = MAX_RESERVOIR_SAMPLES
) {
  const combined = [
    ...(Array.isArray(existing) ? existing : []),
    ...(Array.isArray(incoming) ? incoming : []),
  ].filter((n) => typeof n === 'number' && Number.isFinite(n) && n > 0);

  if (combined.length <= maxSamples) return combined;
  return combined.slice(combined.length - maxSamples);
}

export function computeRhythmConsistency(samples = []) {
  const valid = (Array.isArray(samples) ? samples : []).filter(
    (n) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= MAX_VALID_LATENCY_MS
  );
  if (valid.length < 5) return null;
  const mean = valid.reduce((sum, n) => sum + n, 0) / valid.length;
  if (mean <= 0) return null;
  const variance = valid.reduce((sum, n) => sum + (n - mean) ** 2, 0) / valid.length;
  const cv = Math.sqrt(variance) / mean;
  return Math.max(0, Math.min(100, Math.round((1 - Math.min(1, cv * 0.65)) * 100)));
}

function capSequenceEntries(entriesMap = {}, maxCount = MAX_BIGRAMS_STORED) {
  const entries = Object.entries(entriesMap || {}).filter(
    ([, stat]) => stat && typeof stat === 'object' && (Number(stat.attempts) || 0) > 0
  );
  if (entries.length <= maxCount) {
    const clean = {};
    for (const [k, v] of entries) clean[k] = v;
    return clean;
  }

  entries.sort(([, a], [, b]) => {
    const scoreA =
      (a.attempts >= 5 ? 1000 : 0) +
      a.attempts * 2 +
      (a.errors || 0) * 5 +
      Math.min(500, a.avgLatencyMs || 0) / 100;
    const scoreB =
      (b.attempts >= 5 ? 1000 : 0) +
      b.attempts * 2 +
      (b.errors || 0) * 5 +
      Math.min(500, b.avgLatencyMs || 0) / 100;
    return scoreB - scoreA;
  });

  const out = {};
  for (const [k, v] of entries.slice(0, maxCount)) {
    out[k] = v;
  }
  return out;
}

export function capBigramEntries(bigrams = {}, maxCount = MAX_BIGRAMS_STORED) {
  return capSequenceEntries(bigrams, maxCount);
}

export function capTrigramEntries(trigrams = {}, maxCount = MAX_TRIGRAMS_STORED) {
  return capSequenceEntries(trigrams, maxCount);
}

export function createEmptyTimingStats() {
  return {
    schemaVersion: 1,
    keys: {},
    bigrams: {},
    trigrams: {},
    updatedAt: null,
  };
}

export function normalizeTimingStatsShape(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createEmptyTimingStats();
  }
  const safeKeys = {};
  if (raw.keys && typeof raw.keys === 'object' && !Array.isArray(raw.keys)) {
    for (const [k, v] of Object.entries(raw.keys)) {
      if (!v || typeof v !== 'object') continue;
      const samples = mergeLatencyReservoir([], v.samples);
      safeKeys[k] = {
        attempts: Math.max(0, Number(v.attempts) || 0),
        errors: Math.max(0, Number(v.errors) || 0),
        avgLatencyMs: Math.max(0, Math.round(Number(v.avgLatencyMs) || 0)),
        p90LatencyMs:
          samples.length > 0
            ? computeP90(samples)
            : Math.max(0, Math.round(Number(v.p90LatencyMs) || 0)),
        samples,
      };
    }
  }

  const rawBigrams =
    raw.bigrams && typeof raw.bigrams === 'object' && !Array.isArray(raw.bigrams)
      ? raw.bigrams
      : {};
  const safeBigrams = {};
  for (const [bg, v] of Object.entries(rawBigrams)) {
    if (!v || typeof v !== 'object') continue;
    safeBigrams[bg] = {
      attempts: Math.max(0, Number(v.attempts) || 0),
      errors: Math.max(0, Number(v.errors) || 0),
      avgLatencyMs: Math.max(0, Math.round(Number(v.avgLatencyMs) || 0)),
    };
  }

  const rawTrigrams =
    raw.trigrams && typeof raw.trigrams === 'object' && !Array.isArray(raw.trigrams)
      ? raw.trigrams
      : {};
  const safeTrigrams = {};
  for (const [tg, v] of Object.entries(rawTrigrams)) {
    if (!v || typeof v !== 'object') continue;
    safeTrigrams[tg] = {
      attempts: Math.max(0, Number(v.attempts) || 0),
      errors: Math.max(0, Number(v.errors) || 0),
      avgLatencyMs: Math.max(0, Math.round(Number(v.avgLatencyMs) || 0)),
    };
  }

  return {
    schemaVersion: 1,
    keys: safeKeys,
    bigrams: capBigramEntries(safeBigrams, MAX_BIGRAMS_STORED),
    trigrams: capTrigramEntries(safeTrigrams, MAX_TRIGRAMS_STORED),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
  };
}

export function createTimingAccumulator() {
  return {
    keys: {},
    bigrams: {},
    trigrams: {},
    sessionLatencies: [],
    symbolAttempts: 0,
    symbolCorrect: 0,
    bracketAttempts: 0,
    bracketCorrect: 0,
    indentErrors: 0,
  };
}

export function recordTimingSampleInAccumulator(
  acc,
  { expectedChar, isCorrect, latencyMs = null, prevChar = null, prevPrevChar = null, isIndentPos = false }
) {
  if (!acc || !expectedChar) return;

  const validLatency =
    typeof latencyMs === 'number' &&
    Number.isFinite(latencyMs) &&
    latencyMs > 0 &&
    latencyMs <= MAX_VALID_LATENCY_MS
      ? Math.round(latencyMs)
      : null;

  if (validLatency !== null && Array.isArray(acc.sessionLatencies) && acc.sessionLatencies.length < 400) {
    acc.sessionLatencies.push(validLatency);
  }

  // Code metrics accumulation (lightweight, zero allocation when possible)
  if (isSymbolChar(expectedChar)) {
    acc.symbolAttempts += 1;
    if (isCorrect) acc.symbolCorrect += 1;
  }
  if (BRACKET_CHARS.has(expectedChar)) {
    acc.bracketAttempts += 1;
    if (isCorrect) acc.bracketCorrect += 1;
  }
  if (isIndentPos && !isCorrect) {
    acc.indentErrors += 1;
  }

  const normKey = normalizeKeyForStats(expectedChar);
  if (normKey && normKey !== ' ' && normKey !== '\n' && normKey !== '\t') {
    let kStat = acc.keys[normKey];
    if (!kStat) {
      kStat = { attempts: 0, errors: 0, latencySum: 0, latencyCount: 0, samples: [] };
      acc.keys[normKey] = kStat;
    }
    kStat.attempts += 1;
    if (!isCorrect) kStat.errors += 1;
    if (validLatency !== null) {
      kStat.latencySum += validLatency;
      kStat.latencyCount += 1;
      if (kStat.samples.length < MAX_RESERVOIR_SAMPLES) {
        kStat.samples.push(validLatency);
      } else {
        // Keep bounded reservoir evenly updated
        kStat.samples.shift();
        kStat.samples.push(validLatency);
      }
    }
  }

  const normPrev = prevChar ? normalizeKeyForStats(prevChar) : null;
  if (
    normPrev &&
    normKey &&
    !/\s/.test(normPrev) &&
    !/\s/.test(normKey)
  ) {
    const bgKey = `${normPrev}${normKey}`;
    let bStat = acc.bigrams[bgKey];
    if (!bStat) {
      bStat = { attempts: 0, errors: 0, latencySum: 0, latencyCount: 0 };
      acc.bigrams[bgKey] = bStat;
    }
    bStat.attempts += 1;
    if (!isCorrect) bStat.errors += 1;
    if (validLatency !== null) {
      bStat.latencySum += validLatency;
      bStat.latencyCount += 1;
    }
  }

  const normPrevPrev = prevPrevChar ? normalizeKeyForStats(prevPrevChar) : null;
  if (
    normPrevPrev &&
    normPrev &&
    normKey &&
    !/\s/.test(normPrevPrev) &&
    !/\s/.test(normPrev) &&
    !/\s/.test(normKey)
  ) {
    const tgKey = `${normPrevPrev}${normPrev}${normKey}`;
    if (!acc.trigrams) acc.trigrams = {};
    let tStat = acc.trigrams[tgKey];
    if (!tStat) {
      tStat = { attempts: 0, errors: 0, latencySum: 0, latencyCount: 0 };
      acc.trigrams[tgKey] = tStat;
    }
    tStat.attempts += 1;
    if (!isCorrect) tStat.errors += 1;
    if (validLatency !== null) {
      tStat.latencySum += validLatency;
      tStat.latencyCount += 1;
    }
  }
}

export function finalizeSessionTimingSummary(acc) {
  if (!acc) return { perKey: {}, perBigram: {}, perTrigram: {}, consistencyPct: null, codeMetrics: null };

  const perKey = {};
  for (const [k, v] of Object.entries(acc.keys || {})) {
    const avgLatencyMs =
      v.latencyCount > 0 ? Math.round(v.latencySum / v.latencyCount) : 0;
    perKey[k] = {
      attempts: v.attempts,
      errors: v.errors,
      avgLatencyMs,
      timedCount: v.latencyCount,
      samples: v.samples.slice(-MAX_RESERVOIR_SAMPLES),
      p90LatencyMs: computeP90(v.samples),
    };
  }

  const perBigram = {};
  for (const [bg, v] of Object.entries(acc.bigrams || {})) {
    perBigram[bg] = {
      attempts: v.attempts,
      errors: v.errors,
      avgLatencyMs: v.latencyCount > 0 ? Math.round(v.latencySum / v.latencyCount) : 0,
      timedCount: v.latencyCount,
    };
  }

  const perTrigram = {};
  for (const [tg, v] of Object.entries(acc.trigrams || {})) {
    perTrigram[tg] = {
      attempts: v.attempts,
      errors: v.errors,
      avgLatencyMs: v.latencyCount > 0 ? Math.round(v.latencySum / v.latencyCount) : 0,
      timedCount: v.latencyCount,
    };
  }

  const consistencyPct = computeRhythmConsistency(acc.sessionLatencies || []);

  const codeMetrics = {
    symbolAttempts: acc.symbolAttempts,
    symbolCorrect: acc.symbolCorrect,
    symbolAccuracy:
      acc.symbolAttempts > 0
        ? Math.round((acc.symbolCorrect / acc.symbolAttempts) * 1000) / 10
        : null,
    bracketAttempts: acc.bracketAttempts,
    bracketCorrect: acc.bracketCorrect,
    bracketPairAccuracy:
      acc.bracketAttempts > 0
        ? Math.round((acc.bracketCorrect / acc.bracketAttempts) * 1000) / 10
        : null,
    indentErrors: acc.indentErrors,
  };

  return { perKey, perBigram, perTrigram, consistencyPct, codeMetrics };
}

function mergeSequenceMapIntoStore(baseMap = {}, incomingMap = {}) {
  const next = { ...baseMap };
  for (const [seq, s] of Object.entries(incomingMap || {})) {
    if (!s || !s.attempts) continue;
    const prev = next[seq] || { attempts: 0, errors: 0, avgLatencyMs: 0 };
    const timedNew = s.timedCount ?? (s.avgLatencyMs > 0 ? s.attempts : 0);
    const prevWeight = prev.avgLatencyMs > 0 ? Math.min(prev.attempts, 120) : 0;

    let nextAvg = prev.avgLatencyMs;
    if (timedNew > 0 && s.avgLatencyMs > 0) {
      nextAvg = Math.round(
        (prev.avgLatencyMs * prevWeight + s.avgLatencyMs * timedNew) /
          (prevWeight + timedNew)
      );
    }

    next[seq] = {
      attempts: prev.attempts + s.attempts,
      errors: prev.errors + (s.errors || 0),
      avgLatencyMs: nextAvg,
    };
  }
  return next;
}

export function aggregateTimingIntoStore(currentStats, sessionSummary) {
  const base = normalizeTimingStatsShape(currentStats);
  if (!sessionSummary || typeof sessionSummary !== 'object') return base;

  const nextKeys = { ...base.keys };
  for (const [k, s] of Object.entries(sessionSummary.perKey || {})) {
    if (!s || !s.attempts) continue;
    const prev = nextKeys[k] || {
      attempts: 0,
      errors: 0,
      avgLatencyMs: 0,
      p90LatencyMs: 0,
      samples: [],
    };
    const nextSamples = mergeLatencyReservoir(prev.samples, s.samples, MAX_RESERVOIR_SAMPLES);
    const timedNew = s.timedCount ?? (s.avgLatencyMs > 0 ? s.attempts : 0);
    const prevWeight = prev.avgLatencyMs > 0 ? Math.min(prev.attempts, 120) : 0;

    let nextAvg = prev.avgLatencyMs;
    if (timedNew > 0 && s.avgLatencyMs > 0) {
      nextAvg = Math.round(
        (prev.avgLatencyMs * prevWeight + s.avgLatencyMs * timedNew) /
          (prevWeight + timedNew)
      );
    }

    nextKeys[k] = {
      attempts: prev.attempts + s.attempts,
      errors: prev.errors + (s.errors || 0),
      avgLatencyMs: nextAvg,
      p90LatencyMs: nextSamples.length > 0 ? computeP90(nextSamples) : prev.p90LatencyMs,
      samples: nextSamples,
    };
  }

  const nextBigrams = mergeSequenceMapIntoStore(base.bigrams, sessionSummary.perBigram);
  const nextTrigrams = mergeSequenceMapIntoStore(base.trigrams, sessionSummary.perTrigram);

  return {
    schemaVersion: 1,
    keys: nextKeys,
    bigrams: capBigramEntries(nextBigrams, MAX_BIGRAMS_STORED),
    trigrams: capTrigramEntries(nextTrigrams, MAX_TRIGRAMS_STORED),
    updatedAt: new Date().toISOString(),
  };
}

const UNSAFE_PROP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Deterministic idempotent merge for two keypilot_timing_stats payloads.
 */
export function mergeTimingStatsObjects(rawA, rawB) {
  const a = normalizeTimingStatsShape(rawA);
  const b = normalizeTimingStatsShape(rawB);

  const mergedKeys = {};
  const allKeyNames = new Set([...Object.keys(a.keys), ...Object.keys(b.keys)]);
  for (const k of allKeyNames) {
    if (UNSAFE_PROP_KEYS.has(k)) continue;
    const ka = a.keys[k];
    const kb = b.keys[k];
    if (ka && !kb) mergedKeys[k] = { ...ka };
    else if (!ka && kb) mergedKeys[k] = { ...kb };
    else if (ka && kb) {
      const winner = (kb.attempts || 0) > (ka.attempts || 0) ? kb : ka;
      const samples = mergeLatencyReservoir(ka.samples, kb.samples, MAX_RESERVOIR_SAMPLES);
      mergedKeys[k] = {
        attempts: Math.max(ka.attempts || 0, kb.attempts || 0),
        errors: Math.max(ka.errors || 0, kb.errors || 0),
        avgLatencyMs: winner.avgLatencyMs || 0,
        p90LatencyMs: samples.length > 0 ? computeP90(samples) : winner.p90LatencyMs || 0,
        samples,
      };
    }
  }

  const mergeSeq = (mapA = {}, mapB = {}) => {
    const out = {};
    const names = new Set([...Object.keys(mapA), ...Object.keys(mapB)]);
    for (const seq of names) {
      if (UNSAFE_PROP_KEYS.has(seq)) continue;
      const aItem = mapA[seq];
      const bItem = mapB[seq];
      if (aItem && !bItem) out[seq] = { ...aItem };
      else if (!aItem && bItem) out[seq] = { ...bItem };
      else if (aItem && bItem) {
        const winner = (bItem.attempts || 0) > (aItem.attempts || 0) ? bItem : aItem;
        out[seq] = {
          attempts: Math.max(aItem.attempts || 0, bItem.attempts || 0),
          errors: Math.max(aItem.errors || 0, bItem.errors || 0),
          avgLatencyMs: winner.avgLatencyMs || 0,
        };
      }
    }
    return out;
  };

  const mergedBigrams = mergeSeq(a.bigrams, b.bigrams);
  const mergedTrigrams = mergeSeq(a.trigrams, b.trigrams);

  const latestTs =
    new Date(a.updatedAt || 0) >= new Date(b.updatedAt || 0) ? a.updatedAt : b.updatedAt;

  return {
    schemaVersion: 1,
    keys: mergedKeys,
    bigrams: capBigramEntries(mergedBigrams, MAX_BIGRAMS_STORED),
    trigrams: capTrigramEntries(mergedTrigrams, MAX_TRIGRAMS_STORED),
    updatedAt: latestTs || null,
  };
}
