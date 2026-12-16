import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('lesson and play result screens place the back action at the top of the result card', () => {
  const resultSrc = fs.readFileSync(new URL('../src/pages/ResultPage.jsx', import.meta.url), 'utf8');

  assert.ok(resultSrc.includes("routeContext === 'lesson' || routeContext === 'play'"));
  assert.ok(resultSrc.includes('<ArrowLeft'));
  assert.ok(resultSrc.includes('onClick={handleBack}'));
  assert.ok(resultSrc.includes('{!showTopBackButton && ('));
});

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
const deferred = await import('../src/utils/deferredPersistence.js');
const { evaluateStageResult } = await import('../src/utils/scoreCalculator.js');
const { getStageById, getNextStage, isStageUnlocked } = await import('../src/data/curriculum/index.js');
const { buildResultPayload, extractTopMistakes } = await import('../src/utils/resultBuilder.js');
const { computeActivityXP } = await import('../src/utils/gamification/xpCalculator.js');
const { mergeBackupSnapshots } = await import('../src/utils/backupRestore.js');

test('saveLastResult and getLastResult persist result payload across simulated reload and tolerate corrupt JSON', () => {
  localStorage.clear();
  const payload = buildResultPayload({
    context: 'stage',
    sessionId: 'sess_stage_1',
    sourceId: 'stage-001',
    title: 'Home Row Basics',
    metrics: {
      wpm: 28,
      accuracy: 94,
      cpm: 140,
      elapsedSeconds: 18,
      correctKeystrokes: 50,
      incorrectKeystrokes: 3,
      totalKeystrokes: 53,
      errorPercentage: 5.7,
    },
    evaluation: evaluateStageResult({
      wpm: 28,
      accuracy: 94,
      errorPercentage: 5.7,
      requiredAccuracy: 80,
      recommendedWpm: 10,
      accuracyPriority: true,
    }),
    primaryAction: {
      label: 'Next Stage (2)',
      to: '/academy/stage-002',
      disabled: false,
    },
    retryAction: {
      label: 'Retry Stage',
      to: '/academy/stage-001',
      replace: true,
    },
    backAction: { label: 'Back to Curriculum', to: '/lessons' },
  });

  storage.saveLastResult(payload);
  const restored = storage.getLastResult();
  assert.ok(restored);
  assert.equal(restored.context, 'stage');
  assert.equal(restored.sourceId, 'stage-001');
  assert.equal(restored.metrics.wpm, 28);
  assert.equal(restored.navigation.primary.disabled, false);

  localStorage.setItem(storage.KEYS.LAST_RESULT, '{corrupt json!!');
  assert.equal(storage.getLastResult(), null);
});

test('Stage gating disables Next Stage with explicit reason on fail and enables on pass', () => {
  const stage1 = getStageById('stage-001');
  const stage2 = getNextStage('stage-001');
  assert.ok(stage1 && stage2);

  const failEval = evaluateStageResult({
    wpm: 15,
    accuracy: 60,
    errorPercentage: 40,
    requiredAccuracy: stage1.requiredAccuracy,
    recommendedWpm: stage1.recommendedWpm,
    accuracyPriority: stage1.accuracyPriority,
  });
  assert.equal(failEval.passed, false);

  const failPayload = buildResultPayload({
    context: 'stage',
    sessionId: 'fail_1',
    sourceId: stage1.id,
    title: stage1.title,
    metrics: { wpm: 15, accuracy: 60, errorPercentage: 40, elapsedSeconds: 20, totalKeystrokes: 40 },
    evaluation: failEval,
    primaryAction: {
      label: `Next Stage (${stage2.stageNumber})`,
      to: `/academy/${stage2.id}`,
      disabled: !failEval.passed,
      disabledReason: !failEval.passed ? `Reach ${stage1.requiredAccuracy}% accuracy to unlock Stage ${stage2.stageNumber}` : null,
    },
  });

  assert.equal(failPayload.passed, false);
  assert.equal(failPayload.navigation.primary.disabled, true);
  assert.match(failPayload.navigation.primary.disabledReason, /80% accuracy/);

  const passEval = evaluateStageResult({
    wpm: 25,
    accuracy: 96,
    errorPercentage: 4,
    requiredAccuracy: stage1.requiredAccuracy,
    recommendedWpm: stage1.recommendedWpm,
    accuracyPriority: stage1.accuracyPriority,
  });
  assert.equal(passEval.passed, true);

  const passPayload = buildResultPayload({
    context: 'stage',
    sessionId: 'pass_1',
    sourceId: stage1.id,
    title: stage1.title,
    metrics: { wpm: 25, accuracy: 96, errorPercentage: 4, elapsedSeconds: 16, totalKeystrokes: 50 },
    evaluation: passEval,
    primaryAction: {
      label: `Next Stage (${stage2.stageNumber})`,
      to: `/academy/${stage2.id}`,
      disabled: !passEval.passed,
      disabledReason: null,
    },
  });

  assert.equal(passPayload.passed, true);
  assert.equal(passPayload.navigation.primary.disabled, false);
  assert.equal(passPayload.reaction.lines.length, 2);
});

test('extractTopMistakes ranks up to 3 most frequent mistyped keys and bigrams', () => {
  const top = extractTopMistakes(
    {
      perKey: {
        q: { errors: 4, attempts: 12, avgLatencyMs: 220 },
        z: { errors: 1, attempts: 10, avgLatencyMs: 180 },
        a: { errors: 0, attempts: 20, avgLatencyMs: 110 },
      },
      perBigram: {
        th: { errors: 3, attempts: 10, avgLatencyMs: 260 },
        qu: { errors: 5, attempts: 8, avgLatencyMs: 310 },
      },
    },
    {},
    3
  );

  assert.equal(top.length, 3);
  assert.deepEqual(
    top.map((t) => `${t.kind}:${t.target}:${t.errors}`),
    ['bigram:qu:5', 'key:q:4', 'bigram:th:3']
  );
});

test('Deferred persistence + immediate Next/Retry flush unlocks stage-002 once with zero duplicate sessions', async () => {
  localStorage.clear();
  await storage.clearAllKeyPilotData({ preserveTheme: false });
  deferred._resetDeferredForTests();

  const stage1 = getStageById('stage-001');
  const stage2 = getStageById('stage-002');
  const evalPass = evaluateStageResult({
    wpm: 26,
    accuracy: 95,
    errorPercentage: 5,
    requiredAccuracy: stage1.requiredAccuracy,
    recommendedWpm: stage1.recommendedWpm,
    accuracyPriority: stage1.accuracyPriority,
  });

  const sessionId = 'stage_result_flush_test_1';
  const metrics = {
    wpm: 26,
    cpm: 130,
    accuracy: 95,
    errorPercentage: 5,
    correctChars: 48,
    correctKeystrokes: 48,
    incorrectKeystrokes: 2,
    totalKeystrokes: 50,
    elapsedSeconds: 22,
  };

  let xpCalls = 0;
  const awarded = {};
  deferred.scheduleDeferredTask(sessionId, () => {
    storage.saveStageAttemptAndProgress(stage1, evalPass, metrics, sessionId);
    storage.saveSession({
      id: sessionId,
      type: 'stage',
      stageId: stage1.id,
      timestamp: new Date().toISOString(),
      passageId: stage1.id,
      passageTitle: `Stage ${stage1.stageNumber}: ${stage1.title}`,
      mode: 'Academy',
      wpm: metrics.wpm,
      accuracy: metrics.accuracy,
      durationSeconds: metrics.elapsedSeconds,
    });
    const xp = computeActivityXP({
      type: 'stage',
      id: stage1.id,
      sessionId,
      passed: evalPass.passed,
      stars: evalPass.stars,
      improved: false,
      awardedSources: awarded,
    });
    if (xp && !awarded[xp.sourceKey]) {
      awarded[xp.sourceKey] = true;
      xpCalls += 1;
    }
  });

  // Simulate immediate click on Next Stage / Retry
  deferred.flushAllDeferredPersistenceSync();
  // Simulate second flush on ResultPage unmount
  deferred.flushAllDeferredPersistenceSync();

  assert.equal(storage.getSessions().length, 1);
  assert.equal(xpCalls, 1);
  assert.equal(
    isStageUnlocked(stage2, storage.getStageProgress(), storage.getStageUnlocks()),
    true
  );
});

test('DEFAULT_SETTINGS includes storyMode=false and clearAll/backup handles LAST_RESULT cleanly', async () => {
  localStorage.clear();
  const s = storage.getSettings();
  assert.equal(s.storyMode, false);

  storage.saveSettings({ storyMode: true });
  assert.equal(storage.getSettings().storyMode, true);

  const merged = mergeBackupSnapshots(
    {
      data: {
        [storage.KEYS.LAST_RESULT]: { savedAt: '2026-12-15T10:00:00.000Z', payload: { context: 'quick-test' } },
      },
      idb: {},
    },
    {
      data: {
        [storage.KEYS.LAST_RESULT]: { savedAt: '2026-12-15T12:00:00.000Z', payload: { context: 'stage' } },
      },
      idb: {},
    }
  );
  assert.equal(merged.mergedData[storage.KEYS.LAST_RESULT].payload.context, 'stage');

  await storage.clearAllKeyPilotData({ preserveTheme: false });
  assert.equal(storage.getLastResult(), null);
});

test('Focus routes and Result routes wire Layout sidebar suppression cleanly', () => {
  const layoutSrc = fs.readFileSync(new URL('../src/components/layout/Layout.jsx', import.meta.url), 'utf8');
  const appSrc = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const practiceLayoutSrc = fs.readFileSync(new URL('../src/components/layout/PracticeLayout.jsx', import.meta.url), 'utf8');

  assert.ok(layoutSrc.includes("location.pathname.endsWith('/result')"));
  assert.ok(layoutSrc.includes('isFocusMode'));
  assert.ok(layoutSrc.includes('hideAppChrome'));

  assert.ok(appSrc.includes('/academy/:stageId/result'));
  assert.ok(appSrc.includes('/lessons/:lessonId/result'));
  assert.ok(appSrc.includes('/quick-test/result'));
  assert.ok(appSrc.includes('/play/result'));

  assert.ok(practiceLayoutSrc.includes('h-12'));
  assert.ok(practiceLayoutSrc.includes('Practice Paused'));
  assert.ok(practiceLayoutSrc.includes('On-Screen Keyboard'));
});
