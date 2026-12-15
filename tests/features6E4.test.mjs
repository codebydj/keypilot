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

const storage = await import('../src/utils/storage.js');
const { mergeBackupSnapshots } = await import('../src/utils/backupRestore.js');
const { applySequenceToState } = await import('../src/utils/typingStep.js');
const { calculateTypingMetrics } = await import('../src/utils/typingMetrics.js');
const {
  computeGoalProgress,
  computeModePersonalBest,
  computeWeeklyReview,
  buildSmartLauncherItems,
  shouldShowBreakReminder,
  computeMetricsPureCheck,
} = await import('../src/utils/features6E4.js');
const { searchCommands } = await import('../src/utils/commandIndex.js');
const { buildResultPayload } = await import('../src/utils/resultBuilder.js');

test('stopOnError=false regression keeps exact character advancing and WPM/accuracy identical', () => {
  const passage = 'asdf';
  let state = { typedText: '', correctKeystrokes: 0, incorrectKeystrokes: 0 };

  for (const ch of ['a', 'x', 'd', 'f']) {
    const res = applySequenceToState({
      seq: ch,
      passageText: passage,
      typedText: state.typedText,
      correctKeystrokes: state.correctKeystrokes,
      incorrectKeystrokes: state.incorrectKeystrokes,
      stopOnError: false,
    });
    state = {
      typedText: res.nextTyped,
      correctKeystrokes: res.nextCorrectKeys,
      incorrectKeystrokes: res.nextIncorrectKeys,
    };
  }

  assert.equal(state.typedText, 'axdf');
  assert.equal(state.correctKeystrokes, 3);
  assert.equal(state.incorrectKeystrokes, 1);

  const metrics = calculateTypingMetrics({
    correctChars: 3,
    correctKeystrokes: state.correctKeystrokes,
    incorrectKeystrokes: state.incorrectKeystrokes,
    elapsedSeconds: 12,
  });
  assert.equal(metrics.wpm, 3);
  assert.equal(metrics.accuracy, 75);
});

test('stopOnError=true holds cursor until correct char is typed and counts wrong attempts accurately', () => {
  const passage = 'ab';
  let state = { typedText: '', correctKeystrokes: 0, incorrectKeystrokes: 0 };

  // Hit wrong key 'z' twice at position 0 -> cursor stays at 0 (''), errors = 2
  for (const ch of ['z', 'q']) {
    const res = applySequenceToState({
      seq: ch,
      passageText: passage,
      typedText: state.typedText,
      correctKeystrokes: state.correctKeystrokes,
      incorrectKeystrokes: state.incorrectKeystrokes,
      stopOnError: true,
    });
    assert.equal(res.nextTyped, '');
    assert.equal(res.events[0].isCorrect, false);
    state = {
      typedText: res.nextTyped,
      correctKeystrokes: res.nextCorrectKeys,
      incorrectKeystrokes: res.nextIncorrectKeys,
    };
  }
  assert.equal(state.incorrectKeystrokes, 2);

  // Now hit correct 'a' -> cursor advances to 'a'
  const hitA = applySequenceToState({
    seq: 'a',
    passageText: passage,
    ...state,
    stopOnError: true,
  });
  assert.equal(hitA.nextTyped, 'a');
  assert.equal(hitA.nextCorrectKeys, 1);
  assert.equal(hitA.completed, false);

  // Hit correct 'b' -> completes passage
  const hitB = applySequenceToState({
    seq: 'b',
    passageText: passage,
    typedText: hitA.nextTyped,
    correctKeystrokes: hitA.nextCorrectKeys,
    incorrectKeystrokes: hitA.nextIncorrectKeys,
    stopOnError: true,
  });
  assert.equal(hitB.nextTyped, 'ab');
  assert.equal(hitB.nextCorrectKeys, 2);
  assert.equal(hitB.nextIncorrectKeys, 2);
  assert.equal(hitB.completed, true);

  const metrics = calculateTypingMetrics({
    correctChars: 2,
    correctKeystrokes: hitB.nextCorrectKeys,
    incorrectKeystrokes: hitB.nextIncorrectKeys,
    elapsedSeconds: 6,
  });
  assert.equal(metrics.accuracy, 50);
  assert.equal(metrics.wpm, 4);
});

test('Caret and blind visual settings do not alter typing metric computation', () => {
  const baseline = calculateTypingMetrics({
    correctChars: 120,
    correctKeystrokes: 125,
    incorrectKeystrokes: 5,
    elapsedSeconds: 30,
  });
  const withVisualToggles = computeMetricsPureCheck({
    correctChars: 120,
    correctKeystrokes: 125,
    incorrectKeystrokes: 5,
    elapsedSeconds: 30,
  });
  assert.deepEqual(baseline, withVisualToggles);
});

test('searchCommands finds stages ("stage 25"), lessons, passages, themes, and toggles accurately', () => {
  const stageHits = searchCommands({ query: 'stage 25', stageProgress: { 'stage-024': { completed: true } } });
  assert.ok(stageHits.length > 0);
  assert.equal(stageHits[0].category, 'Stage');
  assert.match(stageHits[0].label, /Stage 25:/);
  assert.equal(stageHits[0].to, '/academy/stage-025');

  const themeHits = searchCommands({ query: 'sakura' });
  assert.ok(themeHits.some((h) => h.type === 'theme' && h.themeId === 'sakura'));

  const toggleHits = searchCommands({ query: 'blind', settings: { blindMode: false } });
  assert.ok(toggleHits.some((h) => h.type === 'toggle-setting' && h.key === 'blindMode' && h.value === true));

  const customHits = searchCommands({
    query: 'binary search',
    customPassages: [{ id: 'cp_bs', title: 'Binary Search Template', type: 'code', language: 'cpp' }],
  });
  assert.ok(customHits.some((h) => h.category === 'Passage' && h.label === 'Binary Search Template'));
});

test('Shortcut guards ignore Ctrl+K and ? during active typing and disable Tab->Enter restart in Code Mode', () => {
  const layoutSrc = fs.readFileSync(new URL('../src/components/layout/Layout.jsx', import.meta.url), 'utf8');
  const practiceLayoutSrc = fs.readFileSync(new URL('../src/components/layout/PracticeLayout.jsx', import.meta.url), 'utf8');

  assert.ok(layoutSrc.includes('if (hideAppChrome || inTypingInput) return;'));
  assert.ok(layoutSrc.includes("e.key.toLowerCase() === 'k'"));
  assert.ok(layoutSrc.includes("e.key === '?'"));
  assert.ok(practiceLayoutSrc.includes('if (disableTabRestart || pauseOpen || confirmExitOpen || pickerOpen) return;'));
});

test('computeGoalProgress computes daily, WPM, and accuracy goal percentages with bounds', () => {
  const res = computeGoalProgress({
    todayMinutes: 9,
    dailyGoalMinutes: 15,
    avgWpm: 36,
    targetWpm: 45,
    avgAccuracy: 95,
    targetAccuracy: 95,
  });
  assert.equal(res.dailyPct, 60);
  assert.equal(res.wpmPct, 80);
  assert.equal(res.accuracyPct, 100);

  const zeroed = computeGoalProgress({ todayMinutes: 0, dailyGoalMinutes: 15, avgWpm: 0, avgAccuracy: 0 });
  assert.equal(zeroed.wpmPct, 0);
  assert.equal(zeroed.accuracyPct, 0);
});

test('computeWeeklyReview aggregates current 7 days vs prior 7 days and picks most improved key', () => {
  const now = new Date('2026-12-20T12:00:00Z'); // Sunday
  const sessions = [
    { id: 's1', timestamp: '2026-12-19T10:00:00Z', wpm: 52, accuracy: 96, durationSeconds: 180 },
    { id: 's2', timestamp: '2026-12-18T10:00:00Z', wpm: 44, accuracy: 92, durationSeconds: 120 },
    // Previous week:
    { id: 'p1', timestamp: '2026-12-10T10:00:00Z', wpm: 40, accuracy: 90, durationSeconds: 180 },
  ];
  const keyboardStats = {
    q: { total: 20, correct: 18, incorrect: 2, accuracy: 90, lastPracticedAt: '2026-12-19T10:00:00Z' },
    f: { total: 30, correct: 29, incorrect: 1, accuracy: 96.7, lastPracticedAt: '2026-12-19T10:00:00Z' },
  };
  const adaptiveProgress = {
    q: { lastAccuracy: 72 },
    f: { lastAccuracy: 95 },
  };

  const review = computeWeeklyReview({ sessions, keyboardStats, adaptiveProgress, now });
  assert.equal(review.isSunday, true);
  assert.equal(review.sessionsCount, 2);
  assert.equal(review.totalMinutes, 5);
  assert.equal(review.bestWpm, 52);
  assert.equal(review.deltas.sessionsDelta, 1);
  assert.equal(review.deltas.bestWpmDelta, 12);
  assert.equal(review.mostImprovedKey.key, 'q');
  assert.equal(review.mostImprovedKey.delta, 18);
});

test('computeModePersonalBest and buildResultPayload show ▲/▼ deltas and personal best state per mode', () => {
  const prior = computeModePersonalBest({
    sessions: [
      { type: 'quick-test', wpm: 40, accuracy: 94 },
      { type: 'programmer', wpm: 62, accuracy: 98 },
    ],
    context: 'quick-test',
    subType: 'quick-test',
  });
  assert.equal(prior.bestWpm, 40);
  assert.equal(prior.bestAccuracy, 94);

  const payload = buildResultPayload({
    context: 'quick-test',
    sessionId: 'qt_pb_1',
    sourceId: 'focus-flow',
    title: 'Focused Flow',
    metrics: { wpm: 48, accuracy: 96, errorPercentage: 4, elapsedSeconds: 30, totalKeystrokes: 140 },
    previousWpm: prior.bestWpm,
    previousAccuracy: prior.bestAccuracy,
    deltaLabel: `vs ${prior.modeLabel} ${prior.bestWpm}`,
    isPersonalBest: true,
  });

  assert.equal(payload.isPersonalBest, true);
  assert.equal(payload.deltas.wpmDelta, 8);
  assert.equal(payload.deltas.accuracyDelta, 2);
});

test('Smart launcher gates weak keys & slow bigrams on 10-attempt rule and break reminder respects interval', () => {
  const locked = buildSmartLauncherItems({
    analysis: { weakKeys: [], slowBigrams: [] },
    keyboardStats: { a: { total: 4 } },
  });
  assert.equal(locked[0].disabled, true);
  assert.match(locked[0].hint, /≥10 attempts/);
  assert.equal(locked[1].disabled, true);
  assert.equal(locked[2].disabled, false);

  const unlocked = buildSmartLauncherItems({
    analysis: {
      weakKeys: [{ key: 'q', accuracy: 65 }],
      slowBigrams: [{ bigram: 'qu' }],
    },
    keyboardStats: { q: { total: 12 } },
  });
  assert.equal(unlocked[0].disabled, false);
  assert.equal(unlocked[1].disabled, false);

  const now = Date.now();
  assert.equal(
    shouldShowBreakReminder({ enabled: false, intervalMinutes: 20, sessions: [{ timestamp: new Date(now - 60000).toISOString(), durationSeconds: 1500 }], nowMs: now }),
    false
  );
  assert.equal(
    shouldShowBreakReminder({ enabled: true, intervalMinutes: 20, sessions: [{ timestamp: new Date(now - 60000).toISOString(), durationSeconds: 1260 }], nowMs: now }),
    true
  );
});

test('All new 6E.4 settings persist in DEFAULT_SETTINGS and merge cleanly across backup import', () => {
  localStorage.clear();
  const defs = storage.getSettings();
  assert.equal(defs.stopOnError, false);
  assert.equal(defs.caretStyle, 'underline');
  assert.equal(defs.smoothCaret, true);
  assert.equal(defs.typingTextSize, 26);
  assert.equal(defs.blindMode, false);
  assert.equal(defs.targetWpm, 45);
  assert.equal(defs.targetAccuracy, 95);
  assert.equal(defs.breakReminderEnabled, false);
  assert.equal(defs.breakReminderMinutes, 20);

  storage.saveSettings({ stopOnError: true, caretStyle: 'block', typingTextSize: 30, targetWpm: 65 });
  const loaded = storage.getSettings();
  assert.equal(loaded.stopOnError, true);
  assert.equal(loaded.caretStyle, 'block');
  assert.equal(loaded.typingTextSize, 30);
  assert.equal(loaded.targetWpm, 65);

  const merged = mergeBackupSnapshots(
    { data: { [storage.KEYS.SETTINGS]: { stopOnError: true, caretStyle: 'line' } }, idb: {} },
    { data: { [storage.KEYS.SETTINGS]: { blindMode: true, targetWpm: 80 } }, idb: {} }
  );
  assert.equal(merged.mergedData[storage.KEYS.SETTINGS].stopOnError, true);
  assert.equal(merged.mergedData[storage.KEYS.SETTINGS].targetWpm, 80);
});
