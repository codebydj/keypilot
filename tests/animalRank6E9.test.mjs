import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  ANIMAL_RANKS,
  getAnimalRank,
  getNextAnimalRank,
  getQualifiedTypingSessions,
  getAnimalRankProgress,
  getCurrentAnimalRank,
  reconcileAnimalRankState,
  DEFAULT_ANIMAL_RANK_STATE,
} from '../src/utils/animalRank.js';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '../src/utils/storage.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
    key: (i) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
  };
}

test('6E.9 WPM thresholds map accurately across all 6 animal tiers and boundary values', () => {
  assert.equal(ANIMAL_RANKS.length, 6);
  assert.equal(getAnimalRank(0).id, 'turtle');
  assert.equal(getAnimalRank(19).id, 'turtle');
  assert.equal(getAnimalRank(20).id, 'rabbit');
  assert.equal(getAnimalRank(39).id, 'rabbit');
  assert.equal(getAnimalRank(40).id, 'deer');
  assert.equal(getAnimalRank(59).id, 'deer');
  assert.equal(getAnimalRank(60).id, 'cheetah');
  assert.equal(getAnimalRank(89).id, 'cheetah');
  assert.equal(getAnimalRank(90).id, 'falcon');
  assert.equal(getAnimalRank(119).id, 'falcon');
  assert.equal(getAnimalRank(120).id, 'dragon');
  assert.equal(getAnimalRank(165).id, 'dragon');
});

test('6E.9 Qualification requires >= 3 valid sessions, >= 90% accuracy, and duration > 0', () => {
  const emptyStatus = getCurrentAnimalRank([]);
  assert.equal(emptyStatus.qualified, false);
  assert.equal(emptyStatus.message, 'Complete 3 valid typing sessions to discover your animal rank.');

  const mixedSessions = [
    { id: 's1', wpm: 45, accuracy: 92, durationSeconds: 30 }, // valid
    { id: 's2', wpm: 80, accuracy: 89.9, durationSeconds: 30 }, // accuracy < 90 -> ignored
    { id: 's3', wpm: 75, accuracy: 98, durationSeconds: 0 }, // zero duration -> ignored
    null,
    { id: 's4', wpm: -5, accuracy: 95, durationSeconds: 20 }, // invalid wpm -> ignored
    { id: 's5', wpm: 35, accuracy: 95, durationSeconds: 25 }, // valid
  ];

  assert.equal(getQualifiedTypingSessions(mixedSessions).length, 2);
  const insufficient = getCurrentAnimalRank(mixedSessions);
  assert.equal(insufficient.qualified, false);
  assert.equal(insufficient.qualifiedCount, 2);
  assert.equal(insufficient.neededCount, 1);

  const threeValid = [
    ...mixedSessions,
    { id: 's6', wpm: 38, accuracy: 91, durationSeconds: 20 }, // valid -> best qualifying is 45 (Deer)
  ];
  const qualified = getCurrentAnimalRank(threeValid);
  assert.equal(qualified.qualified, true);
  assert.equal(qualified.qualifyingWpm, 45);
  assert.equal(qualified.rank.id, 'deer');
  assert.equal(qualified.nextRank.id, 'cheetah');
});

test('6E.9 Next-rank progress and Dragon max-rank state compute accurately', () => {
  const rabbit = getAnimalRank(35);
  const next = getNextAnimalRank(rabbit);
  assert.equal(next.id, 'deer');
  const prog = getAnimalRankProgress(35, next);
  assert.equal(prog.currentWpm, 35);
  assert.equal(prog.targetWpm, 40);
  assert.equal(prog.remainingWpm, 5);
  assert.equal(prog.isMaxRank, false);

  const dragon = getAnimalRank(125);
  assert.equal(getNextAnimalRank(dragon), null);
  const maxProg = getAnimalRankProgress(125, null);
  assert.equal(maxProg.isMaxRank, true);
  assert.equal(maxProg.progressPct, 100);
  assert.equal(maxProg.remainingWpm, 0);
});

test('6E.9 Historical highest rank never downgrades and upgrade triggers only once', () => {
  const sessionsRabbit = [
    { id: 'a1', wpm: 25, accuracy: 95, durationSeconds: 20 },
    { id: 'a2', wpm: 30, accuracy: 94, durationSeconds: 20 },
    { id: 'a3', wpm: 35, accuracy: 96, durationSeconds: 20 },
  ];

  // First qualification -> upgraded = true
  const r1 = reconcileAnimalRankState(sessionsRabbit, DEFAULT_ANIMAL_RANK_STATE, '2026-12-15T10:00:00Z');
  assert.equal(r1.upgraded, true);
  assert.equal(r1.current.rank.id, 'rabbit');
  assert.equal(r1.state.highestRankId, 'rabbit');

  // Acknowledge notification -> same rank should NOT re-trigger
  const ackedState = { ...r1.state, lastNotifiedRankId: 'rabbit' };
  const r2 = reconcileAnimalRankState(sessionsRabbit, ackedState);
  assert.equal(r2.upgraded, false);

  // Advance to Cheetah -> upgraded = true, highestRankId updates
  const sessionsCheetah = [
    ...sessionsRabbit,
    { id: 'a4', wpm: 68, accuracy: 95, durationSeconds: 30 },
  ];
  const r3 = reconcileAnimalRankState(sessionsCheetah, ackedState, '2026-12-15T10:05:00Z');
  assert.equal(r3.upgraded, true);
  assert.equal(r3.previousRank.id, 'rabbit');
  assert.equal(r3.current.rank.id, 'cheetah');
  assert.equal(r3.state.highestRankId, 'cheetah');

  // Even if sessions drop back to Rabbit, historical highestRankId stays Cheetah
  const r4 = reconcileAnimalRankState(sessionsRabbit, { ...r3.state, lastNotifiedRankId: 'cheetah' });
  assert.equal(r4.current.rank.id, 'rabbit');
  assert.equal(r4.state.highestRankId, 'cheetah');
  assert.equal(r4.upgraded, false);
});

test('6E.9 Settings defaults and animal components have zero hard-coded hex colors', () => {
  globalThis.localStorage = createMemoryStorage();
  assert.equal(DEFAULT_SETTINGS.animalRankAnimations, true);
  assert.equal(DEFAULT_SETTINGS.animalRankSound, true);
  assert.equal(DEFAULT_SETTINGS.animalRankDisplay, 'detailed');
  saveSettings({ animalRankDisplay: 'compact', animalRankAnimations: false });
  const s = getSettings();
  assert.equal(s.animalRankDisplay, 'compact');
  assert.equal(s.animalRankAnimations, false);

  for (const rel of [
    '../src/components/animal/AnimalAvatar.jsx',
    '../src/components/animal/AnimalRankCard.jsx',
    '../src/components/animal/AnimalRankUpModal.jsx',
  ]) {
    const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false, `Found hard-coded hex in ${rel}`);
  }
});
