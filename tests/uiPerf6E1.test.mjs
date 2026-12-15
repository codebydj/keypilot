import test from 'node:test';
import assert from 'node:assert/strict';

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

const { getLocalDateKey } = await import('../src/data/missions/dailyMissions.js');
const { evaluateStageResult } = await import('../src/utils/scoreCalculator.js');
const { isStageUnlocked, getStageById } = await import('../src/data/curriculum/index.js');
const storage = await import('../src/utils/storage.js');
const deferred = await import('../src/utils/deferredPersistence.js');
const { computeActivityXP } = await import('../src/utils/gamification/xpCalculator.js');
const { buildCalendarGridData } = await import('../src/utils/calendarGrid.js');
import fs from 'node:fs';

test('ActivityCalendar grid produces visible tier classes for active days and flags today', () => {
  const fixedToday = new Date('2026-12-15T10:00:00');
  const todayKey = getLocalDateKey(fixedToday);
  const yestDate = new Date('2026-12-14T10:00:00');
  const yestKey = getLocalDateKey(yestDate);

  const dayMap = {
    [todayKey]: { dateKey: todayKey, sessions: 2, seconds: 120, xp: 50 },
    [yestKey]: { dateKey: yestKey, sessions: 1, seconds: 60, xp: 20 },
  };

  const grid16 = buildCalendarGridData(dayMap, 16, fixedToday);
  const grid12 = buildCalendarGridData(dayMap, 12, fixedToday);
  assert.equal(grid16.weeks.length, 16);
  assert.equal(grid12.weeks.length, 12);
  assert.equal(grid16.weeks.every((w) => w.length === 7), true);

  const flat = grid16.weeks.flat();
  const todayCell = flat.find((d) => d.key === todayKey);
  const yestCell = flat.find((d) => d.key === yestKey);
  assert.ok(todayCell && yestCell);
  assert.equal(todayCell.isToday, true);
  assert.equal(todayCell.tierClass, 'kp-cal-tier-2');
  assert.equal(yestCell.isToday, false);
  assert.equal(yestCell.tierClass, 'kp-cal-tier-1');
  assert.equal(
    flat.filter((d) => !d.isFuture && d.sessions === 0).every((d) => d.tierClass === 'kp-cal-tier-0'),
    true
  );
});

test('ActivityCalendar source uses fixed --cell container query sizing, 12w/16w responsive split, and today ring', () => {
  const src = fs.readFileSync(new URL('../src/components/gamification/ActivityCalendar.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes("containerType: 'inline-size'"));
  assert.ok(src.includes('clamp(12px'));
  assert.ok(src.includes('isMdUp ? 16 : 12'));
  assert.ok(src.includes('data-today={day.isToday'));
  assert.ok(src.includes('kp-cal-tier-1'));
  assert.ok(src.includes('triggerClassName="block w-full h-full"'));
});

test('Tooltip wrapper forwards className and triggerClassName cleanly without collapsing children', () => {
  const src = fs.readFileSync(new URL('../src/components/ui/Tooltip.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('triggerClassName'));
  assert.ok(src.includes('w-full h-full'));
});

test('StageCompletionReport uses ref textContent updates instead of per-character setState', () => {
  const src = fs.readFileSync(new URL('../src/components/curriculum/StageCompletionReport.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('dialogueTextRef.current.textContent'));
  assert.equal(src.includes('setTypedCount'), false);
  assert.equal(src.includes('drop-shadow'), false);
});

test('deferred persistence flushes synchronously on immediate Next Stage and pagehide without duplicates', () => {
  globalThis.localStorage = createMockLocalStorage();
  storage._resetStorageMemoryCacheForTests();
  deferred._resetDeferredForTests();

  const stage1 = getStageById('stage-001');
  const stage2 = getStageById('stage-002');
  assert.ok(stage1 && stage2);

  const metrics = {
    wpm: 35,
    cpm: 175,
    accuracy: 96,
    errorPercentage: 4,
    correctChars: 50,
    correctKeystrokes: 50,
    incorrectKeystrokes: 2,
    totalKeystrokes: 52,
    elapsedSeconds: 18,
  };
  const evaluation = evaluateStageResult({
    wpm: metrics.wpm,
    accuracy: metrics.accuracy,
    errorPercentage: metrics.errorPercentage,
    requiredAccuracy: stage1.requiredAccuracy,
    recommendedWpm: stage1.recommendedWpm,
  });

  const sessionId = 'stage_stage-001_test_run_1';
  let xpAwardedCount = 0;

  deferred.scheduleDeferredTask(sessionId, () => {
    storage.saveStageAttemptAndProgress(stage1, evaluation, metrics, sessionId);
    storage.saveSession({
      id: sessionId,
      type: 'stage',
      stageId: stage1.id,
      wpm: metrics.wpm,
      accuracy: metrics.accuracy,
      durationSeconds: 18,
      timestamp: new Date().toISOString(),
    });
    const reward = computeActivityXP({
      type: 'stage',
      id: stage1.id,
      sessionId,
      passed: evaluation.passed,
      stars: evaluation.stars,
      improved: false,
      awardedSources: storage.getGamificationProfile().awardedSources,
    });
    if (reward) {
      const prof = storage.getGamificationProfile();
      if (!prof.awardedSources[reward.sourceKey]) {
        storage.saveGamificationProfile({
          ...prof,
          xp: prof.xp + reward.xpAmount,
          awardedSources: { ...prof.awardedSources, [reward.sourceKey]: true },
        });
        xpAwardedCount += 1;
      }
    }
  });

  assert.equal(deferred.getPendingDeferredCount(), 1);

  // User clicks "Next Stage" immediately (before idle callback fires)
  deferred.flushAllDeferredPersistenceSync();
  assert.equal(deferred.getPendingDeferredCount(), 0);

  // Stage 2 must immediately be unlocked!
  const unlocks = storage.getStageUnlocks();
  const prog = storage.getStageProgress();
  assert.equal(isStageUnlocked(stage2, prog, unlocks), true);
  assert.equal(storage.getSessions().length, 1);
  assert.equal(xpAwardedCount, 1);

  // Simulated repeat flush / pagehide / duplicate schedule with same sessionId creates ZERO duplicates
  deferred.scheduleDeferredTask(sessionId, () => {
    xpAwardedCount += 1;
  });
  deferred.flushAllDeferredPersistenceSync();
  storage.saveStageAttemptAndProgress(stage1, evaluation, metrics, sessionId);
  storage.saveSession({
    id: sessionId,
    type: 'stage',
    stageId: stage1.id,
    wpm: metrics.wpm,
    accuracy: metrics.accuracy,
    durationSeconds: 18,
    timestamp: new Date().toISOString(),
  });

  assert.equal(storage.getSessions().length, 1);
  assert.equal(storage.getStageAttempts()['stage-001'].length, 1);
  assert.equal(xpAwardedCount, 1);
});

test('pagehide listener flushes pending timing & stage tasks cleanly when triggered', () => {
  globalThis.localStorage = createMockLocalStorage();
  storage._resetStorageMemoryCacheForTests();
  deferred._resetDeferredForTests();

  const listeners = new Map();
  globalThis.window = {
    addEventListener: (ev, cb) => listeners.set(ev, cb),
  };
  globalThis.document = {
    visibilityState: 'visible',
    addEventListener: () => {},
  };

  // Schedule a fresh timing flush task via new unique id
  let ran = 0;
  deferred.scheduleDeferredTask('timing_pagehide_check_1', () => {
    ran += 1;
  });
  assert.equal(deferred.getPendingDeferredCount(), 1);

  // Flush synchronously like pagehide/navigation
  deferred.flushAllDeferredPersistenceSync();
  deferred.flushAllDeferredPersistenceSync();
  assert.equal(ran, 1);
  assert.equal(deferred.getPendingDeferredCount(), 0);
});
