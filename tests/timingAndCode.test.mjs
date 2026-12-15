import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

function createMockLocalStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
    key: (i) => Array.from(map.keys())[i] ?? null,
    get length() { return map.size; },
  };
}

globalThis.localStorage = createMockLocalStorage();
globalThis.indexedDB = undefined;

const timingMetrics = await import('../src/utils/timingMetrics.js');
const storage = await import('../src/utils/storage.js');
const backup = await import('../src/utils/backupRestore.js');
const adaptive = await import('../src/utils/adaptiveEngine.js');
const fingerMapping = await import('../src/data/keyboard/fingerMapping.js');
const programmer = await import('../src/data/programmer/programmerContent.js');
const analytics = await import('../src/utils/analyticsMetrics.js');
const typingMetrics = await import('../src/utils/typingMetrics.js');
const scoreCalc = await import('../src/utils/scoreCalculator.js');

// ---------------------------------------------------------------------------
// 1. Zero external requests in index.html & self-hosted fonts
// ---------------------------------------------------------------------------
test('index.html has zero external font/CDN URLs', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(html.includes('fonts.googleapis.com'), false);
  assert.equal(html.includes('fonts.gstatic.com'), false);
  assert.equal(/https?:\/\//i.test(html), false);
});

// ---------------------------------------------------------------------------
// 2. Finger mapping covers all programmer symbols + Tab/Enter
// ---------------------------------------------------------------------------
test('fingerMapping provides finger and shift combo for all programmer symbols', () => {
  const singles = [
    '{', '}', '[', ']', '(', ')', '<', '>', ';', '"', "'", '`',
    '/', '\\', '|', '~', '^', '%', '$', '#', '@', '_', '=', '+', '-', '&', '!', ':', '\n', '\t',
  ];
  for (const ch of singles) {
    const g = fingerMapping.getFingerGuidanceForChar(ch);
    assert.ok(g && g.finger, `Missing finger guidance for symbol: ${JSON.stringify(ch)}`);
    const combo = fingerMapping.getSymbolComboGuide(ch);
    assert.ok(combo && combo.fingerLabel, `Missing symbol combo guide for: ${JSON.stringify(ch)}`);
  }
});

// ---------------------------------------------------------------------------
// 3. Programmer drills cover all required symbols + C++/JS/Python tiered snippets
// ---------------------------------------------------------------------------
test('programmer drills cover every required symbol and C++/JS/Python have 3 difficulty tiers', () => {
  const combinedDrillText = programmer.SYMBOL_DRILLS.map((d) => d.text).join(' ');
  for (const sym of programmer.REQUIRED_PROGRAMMER_SYMBOLS) {
    assert.ok(
      combinedDrillText.includes(sym),
      `Expected symbol drill text to include: ${sym}`
    );
  }

  for (const lang of ['cpp', 'js', 'py']) {
    const byLang = programmer.PROGRAMMER_SNIPPETS.filter((s) => s.language === lang);
    const diffs = new Set(byLang.map((s) => s.difficulty));
    assert.ok(diffs.has('Beginner'), `${lang} missing Beginner tier`);
    assert.ok(diffs.has('Intermediate'), `${lang} missing Intermediate tier`);
    assert.ok(diffs.has('Advanced'), `${lang} missing Advanced tier`);
  }
});

// ---------------------------------------------------------------------------
// 4. Timing aggregation, P90 reservoir & bigram capping
// ---------------------------------------------------------------------------
test('timing accumulator tracks latency, P90 reservoir, code metrics, and ignores long gaps', () => {
  const acc = timingMetrics.createTimingAccumulator();
  const sampleText = '  if (x) {\n  return y;\n}';

  // Leading indent miss at pos 0
  timingMetrics.recordTimingSampleInAccumulator(acc, {
    expectedChar: ' ',
    isCorrect: false,
    latencyMs: null,
    prevChar: null,
    isIndentPos: timingMetrics.isLeadingIndentPosition(sampleText, 0),
  });

  // Timed characters forming 'if' and '()'
  const steps = [
    { ch: 'i', ok: true, ms: 120, prev: ' ' },
    { ch: 'f', ok: true, ms: 340, prev: 'i' },
    { ch: '(', ok: false, ms: 420, prev: ' ' },
    { ch: 'x', ok: true, ms: 140, prev: '(' },
    { ch: ')', ok: true, ms: 260, prev: 'x' },
    { ch: '{', ok: true, ms: 99999, prev: ' ' }, // > 5000ms idle pause should be ignored
  ];

  for (const st of steps) {
    timingMetrics.recordTimingSampleInAccumulator(acc, {
      expectedChar: st.ch,
      isCorrect: st.ok,
      latencyMs: st.ms,
      prevChar: st.prev,
      isIndentPos: false,
    });
  }

  const summary = timingMetrics.finalizeSessionTimingSummary(acc);
  assert.equal(summary.perKey.f.attempts, 1);
  assert.equal(summary.perKey.f.avgLatencyMs, 340);
  assert.equal(summary.perKey['{'].avgLatencyMs, 0, 'Idle gap >5000ms must not skew average latency');
  assert.equal(summary.perBigram.if.attempts, 1);
  assert.equal(summary.perBigram.if.avgLatencyMs, 340);
  assert.equal(summary.codeMetrics.indentErrors, 1);
  assert.equal(summary.codeMetrics.bracketAttempts, 3);
  assert.equal(summary.codeMetrics.bracketCorrect, 2);
  assert.equal(summary.codeMetrics.bracketPairAccuracy, 66.7);
  assert.equal(summary.codeMetrics.symbolAttempts, 3);
});

test('timing store caps reservoir samples at MAX_RESERVOIR_SAMPLES and caps bigrams at MAX_BIGRAMS_STORED', () => {
  let store = timingMetrics.createEmptyTimingStats();
  const perKeySamples = Array.from({ length: 40 }, (_, i) => 100 + i * 5);

  const perBigram = {};
  // Generate 320 unique bigrams, with 5 high-attempt priority bigrams
  for (let i = 0; i < 315; i++) {
    const a = String.fromCharCode(97 + (i % 26));
    const b = String.fromCharCode(65 + Math.floor(i / 26)) + (i % 10);
    const key = `${a}${b.slice(0, 1)}`;
    perBigram[`${key}_${i}`] = { attempts: 1, errors: 0, avgLatencyMs: 120 };
  }
  perBigram.th = { attempts: 25, errors: 1, avgLatencyMs: 280 };
  perBigram.qu = { attempts: 20, errors: 0, avgLatencyMs: 310 };

  store = timingMetrics.aggregateTimingIntoStore(store, {
    perKey: {
      e: {
        attempts: 40,
        errors: 0,
        avgLatencyMs: 198,
        timedCount: 40,
        samples: perKeySamples,
      },
    },
    perBigram,
  });

  assert.ok(store.keys.e.samples.length <= timingMetrics.MAX_RESERVOIR_SAMPLES);
  assert.ok(
    Object.keys(store.bigrams).length <= timingMetrics.MAX_BIGRAMS_STORED,
    `Expected <= ${timingMetrics.MAX_BIGRAMS_STORED} bigrams, got ${Object.keys(store.bigrams).length}`
  );
  assert.ok(store.bigrams.th, 'High-attempt bigram th must be retained under cap');
  assert.ok(store.bigrams.qu, 'High-attempt bigram qu must be retained under cap');
});

// ---------------------------------------------------------------------------
// 5. Adaptive engine speed & bigram detection (respecting 10-attempt min)
// ---------------------------------------------------------------------------
test('adaptiveEngine flags high-accuracy slow keys and slow bigrams only when >= 10 attempts', () => {
  const keyboardStats = {
    e: { total: 40, correct: 40, incorrect: 0, accuracy: 100 },
    z: { total: 20, correct: 20, incorrect: 0, accuracy: 100 }, // 100% accurate
    x: { total: 5, correct: 5, incorrect: 0, accuracy: 100 }, // below 10 min attempts
  };
  const timingStats = {
    schemaVersion: 1,
    keys: {
      e: { attempts: 40, errors: 0, avgLatencyMs: 110, p90LatencyMs: 140, samples: [110] },
      z: { attempts: 20, errors: 0, avgLatencyMs: 420, p90LatencyMs: 520, samples: [420] },
      x: { attempts: 5, errors: 0, avgLatencyMs: 800, p90LatencyMs: 900, samples: [800] },
    },
    bigrams: {
      th: { attempts: 30, errors: 0, avgLatencyMs: 130 },
      qu: { attempts: 15, errors: 1, avgLatencyMs: 360 },
      zx: { attempts: 4, errors: 0, avgLatencyMs: 700 }, // below 10 min attempts
    },
  };

  const analysis = adaptive.analyzeKeyboardStats(keyboardStats, {}, 10, timingStats);
  assert.ok(analysis.slowKeys.some((k) => k.key === 'z'), 'High-accuracy slow key z should be flagged');
  assert.equal(analysis.slowKeys.some((k) => k.key === 'x'), false, 'Sub-10 attempt key x must NOT be flagged');
  assert.ok(analysis.slowBigrams.some((b) => b.bigram === 'qu'), 'Slow bigram qu should be flagged');
  assert.equal(analysis.slowBigrams.some((b) => b.bigram === 'zx'), false, 'Sub-10 bigram zx must NOT be flagged');
  assert.ok(analysis.recommendations.some((r) => r.actionType === 'train-bigram'));

  const drill = adaptive.generateBigramDrill({ targetBigrams: ['qu', 'th'] });
  assert.ok(drill.text.includes('qu') || drill.text.includes('th'));
});

// ---------------------------------------------------------------------------
// 6. Code analytics & timing merge/export/reset
// ---------------------------------------------------------------------------
test('analytics computes code metrics and backup merge/export/reset handles keypilot_timing_stats without touching keypilot_key_stats', async () => {
  globalThis.localStorage = createMockLocalStorage();
  storage._resetStorageMemoryCacheForTests();

  const codeSummary = analytics.computeCodeMetricsSummary([
    { isCode: true, codeMetrics: { symbolAccuracy: 90, bracketPairAccuracy: 100, indentErrors: 1 } },
    { isCode: true, codeMetrics: { symbolAccuracy: 80, bracketPairAccuracy: 80, indentErrors: 2 } },
    { type: 'quick-test' },
  ]);
  assert.equal(codeSummary.codeSessionsCount, 2);
  assert.equal(codeSummary.avgSymbolAccuracy, 85);
  assert.equal(codeSummary.avgBracketPairAccuracy, 90);
  assert.equal(codeSummary.totalIndentErrors, 3);

  // Save key_stats + timing_stats
  localStorage.setItem(storage.KEYS.KEY_STATS, JSON.stringify({ preserved: true }));
  storage.recordTimingSessionStats({
    perKey: { a: { attempts: 12, errors: 1, avgLatencyMs: 150, timedCount: 12, samples: [150] } },
    perBigram: { ab: { attempts: 12, errors: 0, avgLatencyMs: 145, timedCount: 12 } },
  });
  assert.deepEqual(storage.getKeyStats(), { preserved: true }, 'keypilot_key_stats remains unchanged');

  const { payload } = await backup.buildBackupPayloadAsync();
  assert.ok(payload.data[storage.KEYS.TIMING_STATS]);

  const incoming = {
    app: 'KeyPilot',
    exportVersion: 1,
    data: {
      [storage.KEYS.TIMING_STATS]: {
        schemaVersion: 1,
        keys: { z: { attempts: 18, errors: 0, avgLatencyMs: 280, p90LatencyMs: 310, samples: [280] } },
        bigrams: { qu: { attempts: 15, errors: 0, avgLatencyMs: 320 } },
      },
    },
    idb: {},
  };

  const merged = backup.mergeBackupSnapshots(payload, incoming);
  const mergedTiming = merged.mergedData[storage.KEYS.TIMING_STATS];
  assert.equal(mergedTiming.keys.a.attempts, 12);
  assert.equal(mergedTiming.keys.z.attempts, 18);
  assert.equal(mergedTiming.bigrams.ab.attempts, 12);
  assert.equal(mergedTiming.bigrams.qu.attempts, 15);

  await storage.clearAllKeyPilotData({ preserveTheme: true });
  assert.equal(localStorage.getItem(storage.KEYS.TIMING_STATS), null);
});

// ---------------------------------------------------------------------------
// 7. Regression test: typing metrics & stage evaluation formulas unchanged
// ---------------------------------------------------------------------------
test('regression: calculateTypingMetrics and stage scoring retain identical behavior', () => {
  const m = typingMetrics.calculateTypingMetrics({
    correctChars: 250,
    correctKeystrokes: 250,
    incorrectKeystrokes: 10,
    elapsedSeconds: 60,
  });
  assert.equal(m.wpm, 50);
  assert.equal(m.cpm, 250);
  assert.equal(m.totalKeystrokes, 260);
  assert.equal(m.accuracy, 96.2);
  assert.equal(m.errorPercentage, 3.8);

  const stageRes = scoreCalc.evaluateStageResult({
    wpm: m.wpm,
    accuracy: m.accuracy,
    errorPercentage: m.errorPercentage,
    requiredAccuracy: 85,
    recommendedWpm: 30,
  });
  assert.equal(stageRes.passed, true);
  assert.equal(stageRes.stars, 4);
  assert.equal(stageRes.score, 962 + 800 + (200 - 38)); // 1924 exact regression check
});
