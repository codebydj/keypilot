import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Mock localStorage before importing storage modules
const memStore = new Map();
globalThis.localStorage = {
  get length() {
    return memStore.size;
  },
  key(idx) {
    return Array.from(memStore.keys())[idx] ?? null;
  },
  getItem(k) {
    return memStore.has(k) ? memStore.get(k) : null;
  },
  setItem(k, v) {
    memStore.set(k, String(v));
  },
  removeItem(k) {
    memStore.delete(k);
  },
  clear() {
    memStore.clear();
  },
};

const { APP_VERSION, VERSION_HISTORY } = await import('../src/data/versionHistory.js');
const {
  MAX_TRIGRAMS_STORED,
  createTimingAccumulator,
  recordTimingSampleInAccumulator,
  finalizeSessionTimingSummary,
  aggregateTimingIntoStore,
  computeRhythmConsistency,
  mergeTimingStatsObjects,
} = await import('../src/utils/timingMetrics.js');
const {
  analyzeKeyboardStats,
  computeSessionPerformanceSummary,
  computeAdaptiveOptionalDifficulty,
  generateTrigramDrill,
  isValidCompletedSession,
} = await import('../src/utils/adaptiveEngine.js');
const {
  REVISION_INTERVAL_HOURS,
  syncRevisionQueueFromAnalysis,
  recordRevisionOutcome,
  getDueRevisionItems,
  mergeRevisionScheduleObjects,
} = await import('../src/utils/revisionScheduler.js');
const { computeMasteryRecommendation } = await import('../src/utils/masteryRecommendations.js');
const { ALL_STAGES } = await import('../src/data/curriculum/index.js');
const { computeActivityXP } = await import('../src/utils/gamification/xpCalculator.js');
const { buildAchievementContext, evaluateAchievements } = await import(
  '../src/utils/gamification/achievementEngine.js'
);
const { reconcileMonthlyBadges } = await import('../src/utils/gamification/monthlyBadgeEngine.js');
const { reconcileAnimalRankState } = await import('../src/utils/animalRank.js');
const { evaluateUnlockedRewards } = await import('../src/utils/gamification/rewardEngine.js');
const {
  KEYS,
  getInventoryState,
  saveInventoryState,
  getSoundSettings,
  getRevisionSchedule,
  saveRevisionSchedule,
  clearAllKeyPilotData,
} = await import('../src/utils/storage.js');
const { buildBackupPayloadAsync, mergeBackupSnapshots } = await import('../src/utils/backupRestore.js');

describe('Phase 10 — Advanced Learning, Gamification & UX Upgrade (v0.11.0)', () => {
  beforeEach(() => {
    memStore.clear();
  });

  it('sets the current app version and retains the Phase 10 release history', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    assert.equal(APP_VERSION, '0.12.0');
    assert.equal(pkg.version, '0.12.0');
    assert.ok(VERSION_HISTORY.some((v) => v.version === '0.12.0' && v.tag === 'Phase 11'));
    assert.ok(VERSION_HISTORY.some((v) => v.version === '0.11.0' && v.tag === 'Phase 10'));
  });

  it('tracks trigrams, caps trigram storage, and computes rhythm consistency without invalid runs', () => {
    const acc = createTimingAccumulator();
    const seq = ['t', 'h', 'e', 't', 'h', 'e', 'q', 'u', 'i'];
    let prev = null;
    let prevPrev = null;
    for (let i = 0; i < seq.length; i++) {
      const ch = seq[i];
      recordTimingSampleInAccumulator(acc, {
        expectedChar: ch,
        isCorrect: ch !== 'e',
        latencyMs: 140 + (i % 3) * 15,
        prevChar: prev,
        prevPrevChar: prevPrev,
      });
      prevPrev = prev;
      prev = ch;
    }

    const summary = finalizeSessionTimingSummary(acc);
    assert.ok(summary.perTrigram.the, 'Expected "the" trigram metrics');
    assert.equal(summary.perTrigram.the.attempts, 2);
    assert.equal(summary.perTrigram.the.errors, 2);
    assert.ok(typeof summary.consistencyPct === 'number' && summary.consistencyPct >= 75);

    // Bounded capping check
    let store = aggregateTimingIntoStore(null, summary);
    const bigTrigrams = {};
    for (let i = 0; i < MAX_TRIGRAMS_STORED + 40; i++) {
      const tg = `a${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + ((i * 7) % 26))}`;
      bigTrigrams[tg] = { attempts: 12, errors: 1, avgLatencyMs: 180, timedCount: 12 };
    }
    store = aggregateTimingIntoStore(store, { perKey: {}, perBigram: {}, perTrigram: bigTrigrams });
    assert.ok(Object.keys(store.trigrams).length <= MAX_TRIGRAMS_STORED);

    const merged = mergeTimingStatsObjects(store, {
      trigrams: { xqz: { attempts: 15, errors: 3, avgLatencyMs: 320 } },
    });
    assert.ok(Object.keys(merged.trigrams).length <= MAX_TRIGRAMS_STORED);

    assert.equal(computeRhythmConsistency([150, 155, 148, 152, 150]) >= 95, true);
    assert.equal(isValidCompletedSession({ durationSeconds: 0, totalKeystrokes: 20, wpm: 40, accuracy: 95 }), false);
    assert.equal(isValidCompletedSession({ durationSeconds: 5, totalKeystrokes: 3, wpm: 40, accuracy: 95 }), false);
    assert.equal(isValidCompletedSession({ durationSeconds: 10, totalKeystrokes: 30, wpm: 42, accuracy: 95 }), true);
  });

  it('detects weak-key severity, recovery status, difficult trigrams, and deterministic revision intervals', () => {
    const keyboardStats = {
      r: { total: 20, correct: 11, incorrect: 9, accuracy: 55, lastPracticedAt: new Date().toISOString() },
      k: { total: 20, correct: 15, incorrect: 5, accuracy: 75, lastPracticedAt: new Date().toISOString() },
      f: { total: 30, correct: 29, incorrect: 1, accuracy: 96.7, lastPracticedAt: new Date().toISOString() },
    };
    const timingStats = {
      keys: { r: { attempts: 20, errors: 9, avgLatencyMs: 310, p90LatencyMs: 490 } },
      bigrams: { rt: { attempts: 15, errors: 5, avgLatencyMs: 330 } },
      trigrams: { the: { attempts: 14, errors: 4, avgLatencyMs: 280 } },
    };
    const adaptiveProgress = {
      r: { drillsCompleted: 1, lastAccuracy: 58, bestAccuracy: 60 },
      k: { drillsCompleted: 1, lastAccuracy: 71, bestAccuracy: 75 },
      f: { drillsCompleted: 2, lastAccuracy: 94, bestAccuracy: 97, mastered: true },
    };

    const analysis = analyzeKeyboardStats(keyboardStats, adaptiveProgress, 10, timingStats);
    const rEntry = analysis.entries.find((e) => e.key === 'r');
    const kEntry = analysis.entries.find((e) => e.key === 'k');
    const fEntry = analysis.entries.find((e) => e.key === 'f');
    assert.equal(rEntry.severity, 'high');
    assert.equal(rEntry.recoveryStatus, 'needs-review');
    assert.equal(kEntry.recoveryStatus, 'improving');
    assert.equal(fEntry.recoveryStatus, 'recovered');
    assert.ok(analysis.difficultTrigrams.some((t) => t.trigram === 'the'));

    const tgDrill = generateTrigramDrill({ targetTrigrams: ['the'], difficultyLevel: 2 });
    assert.ok(tgDrill.text.includes('the'));

    // Deterministic Smart Revision scheduling
    const now = Date.UTC(2026, 11, 16, 10, 0, 0);
    let sched = syncRevisionQueueFromAnalysis(null, analysis, now);
    const dueInit = getDueRevisionItems(sched, now);
    assert.ok(dueInit.dueItems.some((d) => d.id === 'key:r'));
    assert.ok(!dueInit.dueItems.some((d) => d.id === 'key:f'));

    // Passing with >= 92% accuracy pushes interval step from 0 -> 1 (12 hours)
    sched = recordRevisionOutcome(sched, { targets: ['key:r'], accuracy: 95, passed: true, nowMs: now });
    assert.equal(sched.items['key:r'].intervalStep, 1);
    assert.equal(sched.items['key:r'].intervalHours, REVISION_INTERVAL_HOURS[1]);
    assert.equal(sched.completedRevisionsCount, 1);
    // Cooldown suppresses immediate re-drill 10 minutes later
    assert.equal(getDueRevisionItems(sched, now + 10 * 60 * 1000).dueItems.some((d) => d.id === 'key:r'), false);
    // Struggling (<85%) resets interval back to step 0
    sched = recordRevisionOutcome(sched, { targets: ['key:r'], accuracy: 78, passed: true, nowMs: now + 13 * 3600 * 1000 });
    assert.equal(sched.items['key:r'].intervalStep, 0);

    const diff = computeAdaptiveOptionalDifficulty({ accuracy: 62, severity: 'critical' });
    assert.equal(diff.level, 1);

    const rec = computeMasteryRecommendation({
      stages: ALL_STAGES,
      stageProgress: { 'stage-001': { completed: true }, 'stage-005': { completed: true }, 'stage-024': { completed: true } },
      sessions: [{ durationSeconds: 25, totalKeystrokes: 80, wpm: 45, accuracy: 92, timestamp: new Date(now).toISOString() }],
      keyboardStats,
      timingStats,
      adaptiveProgress,
      revisionSchedule: sched,
    });
    assert.ok(Array.isArray(rec.learningPath) && rec.learningPath.length >= 2);
    assert.ok(rec.learningPath.every((step) => typeof step.why === 'string' && step.why.length > 0));
    assert.notEqual(computeSessionPerformanceSummary([]).validCount, 1);
  });

  it('prevents XP farming on invalid sessions, keeps monthly rollover intact, and unlocks Phase 10 badges/ranks/inventory', async () => {
    assert.equal(computeActivityXP({ type: 'quick-test', id: 'q1', totalKeystrokes: 2, durationSeconds: 10 }), null);
    assert.equal(computeActivityXP({ type: 'adaptive', id: 'a1', totalKeystrokes: 40, durationSeconds: 0 }), null);
    assert.equal(computeActivityXP({ type: 'adaptive', id: 'a2', passed: false, totalKeystrokes: 40, durationSeconds: 15 }), null);
    const validAdapt = computeActivityXP({ type: 'adaptive', id: 'a3', passed: true, improved: true, totalKeystrokes: 40, durationSeconds: 15 });
    assert.equal(validAdapt.xpAmount, 25);

    const oldMonthState = {
      schemaVersion: 1,
      activeMonthKey: '2026-11',
      earnedByMonth: { '2026-11': { 'nov-active-5-days': { unlockedAt: '2026-11-10T00:00:00Z', xpAwarded: true } } },
    };
    const decRes = reconcileMonthlyBadges({
      storedState: oldMonthState,
      sessions: [{ timestamp: '2026-12-16T10:00:00Z', wpm: 65, accuracy: 97, durationSeconds: 45, totalKeystrokes: 180, incorrectKeystrokes: 2 }],
      now: new Date('2026-12-16T10:00:00Z'),
    });
    assert.ok(decRes.nextState.earnedByMonth['2026-11']['nov-active-5-days'], 'Prior month must never be deleted');
    assert.equal(decRes.season, 'Winter');
    assert.ok(decRes.lifetimeEarnedCount >= 1);

    const sessions = [1, 2, 3].map((i) => ({
      timestamp: `2026-12-16T10:0${i}:00Z`,
      wpm: 125,
      accuracy: 97,
      consistencyPct: 93,
      durationSeconds: 30,
      totalKeystrokes: 150,
    }));
    const rankRes = reconcileAnimalRankState(sessions, undefined, '2026-12-16T10:05:00Z');
    assert.equal(rankRes.current.rank.id, 'dragon');
    assert.equal(rankRes.state.highestRankId, 'dragon');

    const ctx = buildAchievementContext({
      sessions,
      stageProgress: { 'stage-001': { completed: true } },
      adaptiveProgress: {
        r: { drillsCompleted: 1, bestAccuracy: 92 },
        t: { drillsCompleted: 1, bestAccuracy: 94 },
        q: { drillsCompleted: 1, bestAccuracy: 95 },
      },
      animalRankState: rankRes.state,
      revisionSchedule: { completedRevisionsCount: 10 },
      monthlyBadgesState: decRes.nextState,
    });
    const badges = evaluateAchievements(ctx, {});
    const ids = new Set(badges.map((b) => b.id));
    assert.ok(ids.has('adv-rank-dragon'));
    assert.ok(ids.has('adv-adapt-recovery-3'));
    assert.ok(ids.has('adv-revision-10'));
    assert.ok(ids.has('adv-consistency-90'));

    const rewards = evaluateUnlockedRewards({ ...ctx, level: 25 });
    assert.ok(rewards.unlockedTitles.includes('title-dragon'));
    assert.ok(rewards.unlockedItems.includes('item-dragon-crest'));
    assert.ok(rewards.unlockedItems.includes('item-revision-compass'));

    saveInventoryState({ equippedTitleId: 'title-dragon', equippedItemId: 'item-dragon-crest' });
    assert.equal(getInventoryState().equippedItemId, 'item-dragon-crest');
    assert.equal(getSoundSettings().focusSoundEnabled, true);
    assert.equal(getSoundSettings().ambientSoundEnabled, false);

    // Revision schedule backup export + merge + clear test
    saveRevisionSchedule({
      items: { 'key:z': { id: 'key:z', kind: 'key', target: 'z', intervalStep: 2, intervalHours: 24, successStreak: 2 } },
      completedRevisionsCount: 4,
    });
    const { payload } = await buildBackupPayloadAsync();
    assert.equal(payload.data[KEYS.REVISION_SCHEDULE].completedRevisionsCount, 4);

    const mergedRev = mergeRevisionScheduleObjects(
      getRevisionSchedule(),
      { items: { 'key:x': { id: 'key:x', kind: 'key', target: 'x', intervalStep: 1, intervalHours: 12, successStreak: 1 } }, completedRevisionsCount: 7 }
    );
    assert.equal(mergedRev.completedRevisionsCount, 7);
    assert.ok(mergedRev.items['key:z'] && mergedRev.items['key:x']);

    const { payload: incoming } = await buildBackupPayloadAsync();
    const fullMerged = mergeBackupSnapshots(payload, {
      ...incoming,
      data: {
        ...incoming.data,
        [KEYS.REVISION_SCHEDULE]: { items: { 'key:q': { id: 'key:q', kind: 'key', target: 'q', intervalStep: 3, intervalHours: 72 } }, completedRevisionsCount: 9 },
      },
    });
    assert.equal(fullMerged.mergedData[KEYS.REVISION_SCHEDULE].completedRevisionsCount, 9);

    await clearAllKeyPilotData({ preserveTheme: true });
    assert.equal(getRevisionSchedule().completedRevisionsCount, 0);
  });

  it('keeps zero hard-coded hex colors in Phase 10 modified UI JSX files', () => {
    const filesToCheck = [
      'src/components/adaptive/WeakKeyCard.jsx',
      'src/components/adaptive/SpeedProfilePanel.jsx',
      'src/pages/WeakKeysPage.jsx',
      'src/pages/InventoryPage.jsx',
      'src/components/animal/AnimalRankCard.jsx',
      'src/components/gamification/MonthlyBadgesSection.jsx',
      'src/components/curriculum/AcademyHero.jsx',
      'src/components/gamification/RewardToast.jsx',
      'src/components/ui/Modal.jsx',
    ];
    for (const rel of filesToCheck) {
      const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
      assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(content), false, `Found hard-coded hex in ${rel}`);
    }
  });
});
