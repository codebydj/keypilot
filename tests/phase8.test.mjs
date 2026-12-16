import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GAME_DEFINITIONS, getPassageForGame } from '../src/data/games/gameDefinitions.js';
import {
  buildAdaptiveGameProfile,
  selectAdaptiveWords,
  buildBossEncounterPhrases,
  getGameDifficultyConfig,
} from '../src/utils/games/gameAdaptive.js';
import {
  DEFAULT_GAME_PROGRESS,
  computePerGameRecords,
  isDifficultyUnlocked,
  getDailyFeaturedGame,
  computeWeeklyGameGoal,
  applyRunToGameProgress,
  getLocalWeekKey,
} from '../src/utils/games/gameProgress.js';
import { computeGameAnalytics } from '../src/utils/games/gameAnalytics.js';
import { computeActivityXP } from '../src/utils/gamification/xpCalculator.js';
import { buildAchievementContext, evaluateAchievements } from '../src/utils/gamification/achievementEngine.js';
import { computeTodayMissionMetrics } from '../src/utils/gamification/missionEngine.js';
import {
  KEYS,
  getGameHistory,
  saveGameRun,
  getGameProgress,
  saveGameProgress,
  _resetStorageMemoryCacheForTests,
} from '../src/utils/storage.js';
import { mergeBackupSnapshots } from '../src/utils/backupRestore.js';
import { ALL_STAGES } from '../src/data/curriculum/index.js';
import { calculateTypingMetrics } from '../src/utils/typingMetrics.js';
import { getCurrentAnimalRank } from '../src/utils/animalRank.js';
import { APP_VERSION, VERSION_HISTORY } from '../src/data/versionHistory.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key(idx) {
      return Array.from(store.keys())[idx] ?? null;
    },
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
  };
}

function collectFiles(dir, ext) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full, ext));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

describe('Phase 8 — Gameplay Expansion & Engagement (v0.9.0)', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
    _resetStorageMemoryCacheForTests();
  });

  it('preserves 0.9.0 Phase 8 entry cleanly in VERSION_HISTORY', () => {
    assert.ok(VERSION_HISTORY.some((v) => v.version === '0.9.0'));
  });

  it('defines 8 playable game modes and deterministic seed replays', () => {
    assert.equal(GAME_DEFINITIONS.length, 8);
    const ids = new Set(GAME_DEFINITIONS.map((g) => g.id));
    for (const expected of [
      'space-typing-race',
      'falling-word-defense',
      'typing-boss-battle',
      'keyboard-dungeon',
      'speed-burst',
      'combo-mode',
      'daily-challenge',
      'survival-mode',
    ]) {
      assert.ok(ids.has(expected), `Missing game definition: ${expected}`);
    }

    const p1 = getPassageForGame('speed-burst', { seed: 'seed_123', difficultyId: 'standard' });
    const p2 = getPassageForGame('speed-burst', { seed: 'seed_123', difficultyId: 'standard' });
    assert.equal(p1, p2);
  });

  it('connects adaptive weak keys, slow bigrams, and WPM into game difficulty and word selection', () => {
    const keyboardStats = {
      q: { total: 20, correct: 10, incorrect: 10, accuracy: 50, lastPracticedAt: new Date().toISOString() },
      z: { total: 20, correct: 12, incorrect: 8, accuracy: 60, lastPracticedAt: new Date().toISOString() },
    };
    const profile = buildAdaptiveGameProfile({
      sessions: [{ wpm: 68, accuracy: 96, durationSeconds: 60, timestamp: new Date().toISOString() }],
      keyboardStats,
      timingStats: {
        keys: { q: { attempts: 20, errors: 10, avgLatencyMs: 320, p90LatencyMs: 500 } },
        bigrams: {
          th: { attempts: 20, errors: 0, avgLatencyMs: 120 },
          qu: { attempts: 15, errors: 3, avgLatencyMs: 380 },
        },
      },
    });

    assert.ok(profile.weakKeys.includes('q'));
    assert.ok(profile.slowBigrams.includes('qu'));
    assert.equal(profile.recommendedDifficulty, 'ace');

    const words = selectAdaptiveWords({ count: 20, playerProfile: profile, difficultyId: 'standard', seed: 99 });
    assert.equal(words.length, 20);
    assert.ok(words.some((w) => w.includes('q') || w.includes('z')));

    const bossPhrases = buildBossEncounterPhrases({ playerProfile: profile, difficultyId: 'ace', seed: 55, waves: 5 });
    assert.equal(bossPhrases.length, 5);

    const raceCfg = getGameDifficultyConfig('space-typing-race', 'ace', profile);
    assert.equal(raceCfg.rivals.length, 3);
    assert.ok(raceCfg.rivals[2].targetWpm > raceCfg.rivals[0].targetWpm);
  });

  it('tracks game progression, unlocks Master difficulty, computes Weekly Goal, and avoids XP farming', () => {
    const nowIso = new Date().toISOString();
    // Invalid / tiny run gets rejected from XP
    assert.equal(
      computeActivityXP({ type: 'game', id: 'fake1', totalKeystrokes: 2, durationSeconds: 10 }),
      null
    );
    assert.equal(
      computeActivityXP({ type: 'game', id: 'fake2', totalKeystrokes: 20, durationSeconds: 0 }),
      null
    );

    const validXp = computeActivityXP({
      type: 'game',
      id: 'valid1',
      totalKeystrokes: 40,
      durationSeconds: 15,
      passed: true,
      improved: true,
    });
    assert.equal(validXp.xpAmount, 20);

    // Deduplicate identical game run IDs
    const run1 = {
      id: 'run_1',
      gameId: 'typing-boss-battle',
      title: 'Typing Boss Battle',
      score: 900,
      wpm: 52,
      accuracy: 94,
      totalKeystrokes: 80,
      durationSeconds: 30,
      difficulty: 'ace',
      passed: true,
      timestamp: nowIso,
    };
    saveGameRun(run1);
    saveGameRun(run1);
    assert.equal(getGameHistory().length, 1);

    let prog = applyRunToGameProgress(DEFAULT_GAME_PROGRESS, run1);
    saveGameProgress(prog);
    assert.equal(prog.consecutiveWins, 1);
    assert.equal(prog.unlockedChallenges['typing-boss-battle']?.masterUnlocked, true);

    const records = computePerGameRecords([run1], getGameProgress());
    assert.equal(isDifficultyUnlocked('typing-boss-battle', 'master', records), true);
    assert.equal(isDifficultyUnlocked('keyboard-dungeon', 'master', records), false);

    const weekKey = getLocalWeekKey(new Date(nowIso));
    const runsForWeek = [1, 2, 3, 4, 5].map((i) => ({
      ...run1,
      id: `wk_${i}`,
      gameId: i % 2 === 0 ? 'keyboard-dungeon' : 'typing-boss-battle',
    }));
    const weekly = computeWeeklyGameGoal({ gameHistory: runsForWeek, gameProgress: prog });
    assert.equal(weekly.weekKey, weekKey);
    assert.equal(weekly.completed, true);
    assert.equal(weekly.claimed, false);

    const daily = getDailyFeaturedGame('2026-12-16', GAME_DEFINITIONS);
    assert.ok(daily.game && daily.seed === 'daily_2026-12-16');
  });

  it('computes accurate game analytics, unlocks new game achievements, and merges backups safely', () => {
    const history = [
      { id: 'g1', gameId: 'space-typing-race', title: 'Space Typing Race', score: 600, wpm: 40, accuracy: 90, durationSeconds: 25, placement: 2, passed: true, timestamp: '2026-12-14T10:00:00Z' },
      { id: 'g2', gameId: 'space-typing-race', title: 'Space Typing Race', score: 950, wpm: 58, accuracy: 96, durationSeconds: 22, placement: 1, passed: true, timestamp: '2026-12-15T10:00:00Z' },
      { id: 'g3', gameId: 'falling-word-defense', title: 'Falling-Word Defense', score: 1100, wpm: 50, accuracy: 94, durationSeconds: 45, waveReached: 3, passed: true, timestamp: '2026-12-15T11:00:00Z' },
      { id: 'g4', gameId: 'typing-boss-battle', title: 'Typing Boss Battle', score: 1300, wpm: 55, accuracy: 95, durationSeconds: 50, passed: true, timestamp: '2026-12-16T08:00:00Z' },
      { id: 'g5', gameId: 'keyboard-dungeon', title: 'Keyboard Dungeon', score: 1400, wpm: 53, accuracy: 96, durationSeconds: 60, passed: true, timestamp: '2026-12-16T09:00:00Z' },
    ];
    const analytics = computeGameAnalytics(history);
    assert.equal(analytics.totalGamesPlayed, 5);
    assert.equal(analytics.highestGameScore, 1400);
    assert.equal(analytics.bestGameWpm, 58);
    assert.equal(analytics.mostImprovedGame?.gameId, 'space-typing-race');
    assert.equal(analytics.perGameProgress.length, 4);

    const achCtx = buildAchievementContext({ gameHistory: history });
    const unlockedIds = new Set(evaluateAchievements(achCtx, {}).map((a) => a.id));
    assert.ok(unlockedIds.has('adv-game-boss-clear'));
    assert.ok(unlockedIds.has('adv-game-defense-wave3'));
    assert.ok(unlockedIds.has('adv-game-dungeon-clear'));

    const todayMetrics = computeTodayMissionMetrics([], {}, [
      { ...history[4], timestamp: new Date().toISOString() },
    ]);
    assert.equal(todayMetrics.todayGamesCount, 1);

    const merged = mergeBackupSnapshots(
      {
        data: {
          [KEYS.GAME_PROGRESS]: {
            schemaVersion: 1,
            consecutiveWins: 2,
            bestConsecutiveWins: 3,
            unlockedChallenges: { 'space-typing-race': { winsCount: 2, masterUnlocked: true } },
            weeklyGoals: {},
            dailyCompletedDates: {},
          },
        },
        idb: {},
      },
      {
        data: {
          [KEYS.GAME_PROGRESS]: {
            schemaVersion: 1,
            consecutiveWins: 4,
            bestConsecutiveWins: 5,
            unlockedChallenges: { 'keyboard-dungeon': { winsCount: 2, masterUnlocked: true } },
            weeklyGoals: { '2026-W51': { claimed: true, claimedAt: '2026-12-16T00:00:00Z' } },
            dailyCompletedDates: {},
          },
        },
        idb: {},
      }
    );
    const gp = merged.mergedData[KEYS.GAME_PROGRESS];
    assert.equal(gp.bestConsecutiveWins, 5);
    assert.equal(gp.unlockedChallenges['space-typing-race']?.masterUnlocked, true);
    assert.equal(gp.unlockedChallenges['keyboard-dungeon']?.masterUnlocked, true);
    assert.equal(gp.weeklyGoals['2026-W51']?.claimed, true);
  });

  it('preserves 684 stages, metrics, animal ranks, and zero hard-coded hex colors', () => {
    assert.equal(ALL_STAGES.length, 684);
    const metrics = calculateTypingMetrics({
      correctChars: 250,
      correctKeystrokes: 100,
      incorrectKeystrokes: 0,
      elapsedSeconds: 60,
    });
    assert.equal(metrics.wpm, 50);
    assert.equal(getCurrentAnimalRank([]).qualified, false);

    const jsxFiles = [
      ...collectFiles('src/components', '.jsx'),
      ...collectFiles('src/pages', '.jsx'),
    ].filter((file) => !file.includes(`src${path.sep}components${path.sep}effects${path.sep}`));
    for (const file of jsxFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.equal(/#[0-9a-f]{3,8}\b/i.test(src), false, `Hard-coded hex found in ${file}`);
    }
  });
});
