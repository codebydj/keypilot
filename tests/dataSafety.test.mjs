import test from 'node:test';
import assert from 'node:assert/strict';

// ---------------------------------------------------------------------------
// Test Helpers: Mock localStorage + In-memory IndexedDB Factory
// ---------------------------------------------------------------------------

function createMockLocalStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => {
      map.delete(k);
    },
    clear: () => {
      map.clear();
    },
    key: (i) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
    _rawMap: map,
  };
}

function createFakeIndexedDB({ failWrite = false, corruptReadback = false } = {}) {
  const stores = new Map();

  function makeRequest(executor) {
    const req = {
      result: undefined,
      error: null,
      onsuccess: null,
      onerror: null,
      onupgradeneeded: null,
      onblocked: null,
    };
    queueMicrotask(() => executor(req));
    return req;
  }

  return {
    open(dbName) {
      return makeRequest((openReq) => {
        if (!stores.has(dbName)) {
          stores.set(dbName, new Map());
        }
        const dbData = stores.get(dbName);
        const objectStoreNames = {
          contains: (name) => dbData.has(name),
        };
        const db = {
          objectStoreNames,
          addEventListener: () => {},
          createObjectStore: (name) => {
            if (!dbData.has(name)) dbData.set(name, new Map());
            return {};
          },
          transaction: (storeName) => {
            const storeMap = dbData.get(storeName) || new Map();
            const tx = {
              oncomplete: null,
              onerror: null,
              onabort: null,
              objectStore: () => ({
                get: (key) =>
                  makeRequest((r) => {
                    const val = storeMap.get(key);
                    if (corruptReadback && val && Array.isArray(val.value)) {
                      r.result = { ...val, value: val.value.slice(0, 1) };
                    } else if (corruptReadback && val?.value?.passages) {
                      r.result = {
                        ...val,
                        value: { ...val.value, passages: val.value.passages.slice(0, 1) },
                      };
                    } else {
                      r.result = val;
                    }
                    r.onsuccess?.({ target: r });
                    queueMicrotask(() => tx.oncomplete?.());
                  }),
                put: (record) =>
                  makeRequest((r) => {
                    if (failWrite) {
                      queueMicrotask(() => {
                        r.onerror?.();
                        tx.onerror?.();
                      });
                      return;
                    }
                    storeMap.set(record.id, structuredClone(record));
                    r.result = record.id;
                    r.onsuccess?.({ target: r });
                    queueMicrotask(() => tx.oncomplete?.());
                  }),
                delete: (key) =>
                  makeRequest((r) => {
                    storeMap.delete(key);
                    r.onsuccess?.({ target: r });
                    queueMicrotask(() => tx.oncomplete?.());
                  }),
                getAll: () =>
                  makeRequest((r) => {
                    r.result = Array.from(storeMap.values()).map((v) => structuredClone(v));
                    r.onsuccess?.({ target: r });
                    queueMicrotask(() => tx.oncomplete?.());
                  }),
                clear: () =>
                  makeRequest((r) => {
                    storeMap.clear();
                    r.onsuccess?.({ target: r });
                    queueMicrotask(() => tx.oncomplete?.());
                  }),
              }),
            };
            return tx;
          },
        };

        openReq.result = db;
        openReq.onupgradeneeded?.({ target: openReq });
        openReq.onsuccess?.({ target: openReq });
      });
    },
  };
}

// Install initial mocks before module imports
globalThis.localStorage = createMockLocalStorage();
globalThis.indexedDB = createFakeIndexedDB();

const { idbStore, IDB_COLLECTIONS } = await import('../src/utils/idbStore.js');
const storage = await import('../src/utils/storage.js');
const backup = await import('../src/utils/backupRestore.js');

function resetEnv(opts = {}) {
  const idb = 'idb' in opts ? opts.idb : createFakeIndexedDB();
  globalThis.localStorage = createMockLocalStorage();
  globalThis.indexedDB = idb;
  idbStore._resetForTests();
  storage._resetStorageMemoryCacheForTests();
  backup._clearUndoSnapshotForTests();
}

// ---------------------------------------------------------------------------
// 1. IndexedDB Adapter & Private Mode Fallback Tests
// ---------------------------------------------------------------------------

test('idbStore supports CRUD, getAll, clear, and byte estimation', async () => {
  resetEnv();
  assert.equal(await idbStore.isAvailable(), true);
  assert.equal(await idbStore.set('alpha', { count: 42 }), true);
  assert.deepEqual(await idbStore.get('alpha'), { count: 42 });

  assert.equal(await idbStore.set('beta', [1, 2, 3]), true);
  const all = await idbStore.getAll();
  assert.deepEqual(all, { alpha: { count: 42 }, beta: [1, 2, 3] });
  assert.ok((await idbStore.estimateBytes()) > 20);

  assert.equal(await idbStore.delete('alpha'), true);
  assert.equal(await idbStore.get('alpha'), null);

  assert.equal(await idbStore.clear(), true);
  assert.deepEqual(await idbStore.getAll(), {});
});

test('idbStore gracefully handles unavailable IndexedDB (private mode or SecurityError)', async () => {
  resetEnv({ idb: null });
  assert.equal(await idbStore.isAvailable(), false);
  assert.equal(await idbStore.get('x'), null);
  assert.equal(await idbStore.set('x', { a: 1 }), false);
  assert.equal(await idbStore.delete('x'), false);
  assert.deepEqual(await idbStore.getAll(), {});
  assert.equal(await idbStore.clear(), false);

  // Also simulate browser throwing SecurityError on indexedDB.open (Firefox Private Browsing)
  resetEnv({
    idb: {
      open() {
        throw new Error('SecurityError: The operation is insecure.');
      },
    },
  });
  assert.equal(await idbStore.isAvailable(), false);
  assert.equal(await idbStore.set('y', 1), false);
});

// ---------------------------------------------------------------------------
// 2. Auto-Migration + Verified Copy + Fallback in storage.js
// ---------------------------------------------------------------------------

test('sessions > 500 auto-migrate to IndexedDB with verified copy before removing localStorage', async () => {
  resetEnv();

  const sessions = Array.from({ length: 505 }, (_, i) => ({
    id: `sess_${i}`,
    wpm: 50 + (i % 20),
    accuracy: 96,
    durationSeconds: 30,
    timestamp: new Date(Date.now() - i * 60000).toISOString(),
  }));
  localStorage.setItem(storage.KEYS.SESSIONS, JSON.stringify(sessions));

  const res = await storage.hydrateSessionsFromIdb();
  assert.equal(res.source, 'idb');
  assert.equal(res.migrated, true);
  assert.equal(res.sessions.length, 505);
  assert.equal(localStorage.getItem(storage.KEYS.SESSIONS), null, 'Old localStorage copy removed after verification');

  const storedInIdb = await idbStore.get(IDB_COLLECTIONS.SESSIONS);
  assert.equal(storedInIdb.length, 505);

  // Saving #506 keeps all 506 sessions instead of capping at 500
  const afterSave = await storage.saveSessionAsync({
    id: 'sess_new',
    wpm: 72,
    accuracy: 99,
    durationSeconds: 30,
    timestamp: new Date().toISOString(),
  });
  assert.equal(afterSave.length, 506);
});

test('aborts removing localStorage if IDB copy verification fails', async () => {
  resetEnv({ idb: createFakeIndexedDB({ corruptReadback: true }) });

  const passages = Array.from({ length: 18 }, (_, i) => ({
    id: `p_${i}`,
    title: `Passage ${i}`,
    text: `Practice text number ${i} for verification test.`,
    type: 'prose',
  }));
  localStorage.setItem(
    storage.KEYS.CUSTOM_PASSAGES,
    JSON.stringify({ schemaVersion: 2, passages })
  );

  const res = await storage.hydrateCustomPassagesFromIdb();
  assert.equal(res.source, 'localStorage');
  assert.equal(res.migrated, false);
  assert.notEqual(
    localStorage.getItem(storage.KEYS.CUSTOM_PASSAGES),
    null,
    'Old localStorage data MUST NOT be removed when IDB verification fails'
  );
});

test('custom passages > threshold migrate to IndexedDB, and fall back when IDB unavailable', async () => {
  resetEnv();

  const largePassages = Array.from({ length: 18 }, (_, i) => ({
    id: `cp_${i}`,
    title: `Snippet ${i}`,
    text: `const item${i} = "sample typing practice text";`,
    type: 'code',
    language: 'js',
  }));
  localStorage.setItem(
    storage.KEYS.CUSTOM_PASSAGES,
    JSON.stringify({ schemaVersion: 2, passages: largePassages })
  );

  const migrated = await storage.hydrateCustomPassagesFromIdb();
  assert.equal(migrated.source, 'idb');
  assert.equal(migrated.migrated, true);
  assert.equal(migrated.passages.length, 18);
  assert.equal(localStorage.getItem(storage.KEYS.CUSTOM_PASSAGES), null);

  // Now simulate private mode where IDB is unavailable
  resetEnv({ idb: null });
  const fallbackSaved = await storage.upsertCustomPassageAsync({
    id: 'private_p1',
    title: 'Private Mode Passage',
    text: 'Fallback works cleanly without IndexedDB.',
    type: 'prose',
  });
  assert.equal(fallbackSaved.length, 1);
  assert.notEqual(localStorage.getItem(storage.KEYS.CUSTOM_PASSAGES), null);
  assert.equal(await idbStore.isAvailable(), false);
});

test('handles corrupt JSON and merges new reminder settings with existing saved settings', () => {
  resetEnv();
  localStorage.setItem(storage.KEYS.SETTINGS, '{corrupt json');
  const defaults = storage.getSettings();
  assert.equal(defaults.backupReminderEnabled, true);
  assert.equal(defaults.lastBackupAt, null);

  // Legacy saved settings without new Phase 6 keys preserve existing choices
  localStorage.setItem(storage.KEYS.SETTINGS, JSON.stringify({ dailyGoalMinutes: 25 }));
  const merged = storage.getSettings();
  assert.equal(merged.dailyGoalMinutes, 25);
  assert.equal(merged.showOnScreenKeyboard, 'auto');
  assert.equal(merged.backupReminderEnabled, true);
});

// ---------------------------------------------------------------------------
// 3. Backup Export, Validation, Merge, Replace, Undo, Reset & 14-Day Reminder
// ---------------------------------------------------------------------------

test('backup export includes metadata, schemaVersions, localStorage keys (incl theme & phase 6), and IDB data', async () => {
  resetEnv();
  localStorage.setItem(storage.KEYS.THEME, 'sakura');
  localStorage.setItem(storage.KEYS.SETTINGS, JSON.stringify({ dailyGoalMinutes: 20, visualEffects: 'reduced' }));
  localStorage.setItem('keypilot_custom_future_flag', JSON.stringify({ schemaVersion: 3, enabled: true }));
  await idbStore.set(IDB_COLLECTIONS.SESSIONS, [{ id: 's1', wpm: 55, timestamp: '2026-12-01T10:00:00.000Z' }]);
  await idbStore.set(IDB_COLLECTIONS.CUSTOM_PASSAGES, {
    schemaVersion: 2,
    passages: [{ id: 'p1', title: 'Test', text: 'Hello world snippet' }],
  });

  const { payload, filename } = await backup.buildBackupPayloadAsync();
  assert.equal(payload.app, 'KeyPilot');
  assert.equal(payload.exportVersion, 1);
  assert.match(filename, /^keypilot-backup-\d{4}-\d{2}-\d{2}\.json$/);
  assert.equal(payload.data[storage.KEYS.THEME], 'sakura');
  assert.equal(payload.schemaVersions[storage.KEYS.CUSTOM_PASSAGES], 2);
  assert.equal(payload.schemaVersions.keypilot_custom_future_flag, 3);
  assert.equal(payload.idb.sessions.length, 1);
});

test('validateBackupPayload rejects invalid JSON, wrong app, empty data, and newer exportVersion', () => {
  assert.equal(backup.validateBackupPayload('').valid, false);
  assert.equal(backup.validateBackupPayload('{not valid').valid, false);

  const wrongApp = backup.validateBackupPayload(JSON.stringify({ app: 'OtherApp', exportVersion: 1, data: {} }));
  assert.equal(wrongApp.valid, false);
  assert.match(wrongApp.error, /OtherApp/);

  const newerVer = backup.validateBackupPayload(
    JSON.stringify({ app: 'KeyPilot', exportVersion: 99, data: {} })
  );
  assert.equal(newerVer.valid, false);
  assert.match(newerVer.error, /v99/);
});

test('mergeBackupSnapshots keeps higher XP/progress, dedupes history by id, and is idempotent', () => {
  const current = {
    app: 'KeyPilot',
    exportVersion: 1,
    data: {
      [storage.KEYS.THEME]: 'anime',
      [storage.KEYS.GAMIFICATION_PROFILE]: {
        schemaVersion: 1,
        xp: 200,
        awardedSources: { 'stage_stage-001': true },
        flags: { beatPersonalBestCount: 1 },
      },
      [storage.KEYS.ACHIEVEMENTS]: {
        schemaVersion: 1,
        unlocked: { 'first-test': { unlockedAt: '2026-12-02T00:00:00Z', claimed: true } },
      },
      [storage.KEYS.STAGE_PROGRESS]: {
        'stage-001': { stageId: 'stage-001', completed: true, bestWpm: 35, bestAccuracy: 92, bestScore: 1700, stars: 3 },
      },
      [storage.KEYS.SESSIONS]: [
        { id: 's1', wpm: 45, timestamp: '2026-12-01T10:00:00Z' },
        { id: 's2', wpm: 50, timestamp: '2026-12-02T10:00:00Z' },
      ],
    },
    idb: {},
  };

  const incoming = {
    app: 'KeyPilot',
    exportVersion: 1,
    data: {
      [storage.KEYS.THEME]: 'midnight-neon',
      [storage.KEYS.GAMIFICATION_PROFILE]: {
        schemaVersion: 1,
        xp: 450,
        awardedSources: { 'stage_stage-002': true },
        flags: { beatPersonalBestCount: 3, hasBigComeback: true },
      },
      [storage.KEYS.ACHIEVEMENTS]: {
        schemaVersion: 1,
        unlocked: {
          'first-test': { unlockedAt: '2026-12-01T00:00:00Z', claimed: true },
          'speed-40': { unlockedAt: '2026-12-03T00:00:00Z', claimed: true },
        },
      },
      [storage.KEYS.STAGE_PROGRESS]: {
        'stage-001': { stageId: 'stage-001', completed: true, bestWpm: 52, bestAccuracy: 96, bestScore: 1950, stars: 5 },
        'stage-002': { stageId: 'stage-002', completed: true, bestWpm: 40, bestAccuracy: 90, bestScore: 1650, stars: 3 },
      },
      [storage.KEYS.XP_TRANSACTIONS]: [
        { id: 'tx1', amount: 30, sourceKey: 'stage_stage-001', timestamp: '2026-12-01T10:00:00Z' },
      ],
    },
    idb: {
      sessions: [
        { id: 's2', wpm: 50, timestamp: '2026-12-02T10:00:00Z' }, // duplicate ID
        { id: 's3', wpm: 60, timestamp: '2026-12-03T10:00:00Z' },
      ],
      custom_passages: {
        schemaVersion: 2,
        passages: [{ id: 'p1', title: 'Imported', text: 'Practice C++ templates cleanly', timesTyped: 2, bestWpm: 58 }],
      },
    },
  };

  const merged = backup.mergeBackupSnapshots(current, incoming);
  assert.equal(merged.mergedData[storage.KEYS.THEME], 'anime', 'Keeps local theme');
  assert.equal(merged.mergedData[storage.KEYS.GAMIFICATION_PROFILE].xp, 450);
  assert.equal(merged.mergedData[storage.KEYS.GAMIFICATION_PROFILE].flags.beatPersonalBestCount, 3);
  assert.equal(merged.mergedData[storage.KEYS.GAMIFICATION_PROFILE].flags.hasBigComeback, true);
  assert.equal(Object.keys(merged.mergedData[storage.KEYS.ACHIEVEMENTS].unlocked).length, 2);
  assert.equal(merged.mergedData[storage.KEYS.STAGE_PROGRESS]['stage-001'].stars, 5);
  assert.equal(merged.mergedData[storage.KEYS.STAGE_PROGRESS]['stage-002'].completed, true);
  assert.equal(merged.mergedSessions.length, 3, 'Unions s1, s2, s3 with no duplicates');
  assert.equal(merged.mergedPassages.length, 1);

  // Merge again with incoming -> idempotent
  const secondPass = backup.mergeBackupSnapshots(
    {
      data: {
        ...merged.mergedData,
        [storage.KEYS.SESSIONS]: merged.mergedSessions,
        [storage.KEYS.CUSTOM_PASSAGES]: { schemaVersion: 2, passages: merged.mergedPassages },
      },
      idb: {},
    },
    incoming
  );
  assert.equal(secondPass.mergedSessions.length, 3);
  assert.equal(secondPass.mergedPassages.length, 1);
  assert.equal(secondPass.mergedData[storage.KEYS.GAMIFICATION_PROFILE].xp, 450);
});

test('replace mode, safety snapshot undo, and clearAllKeyPilotData work across localStorage & IDB', async () => {
  resetEnv();
  localStorage.setItem(storage.KEYS.THEME, 'anime');
  localStorage.setItem(storage.KEYS.SESSIONS, JSON.stringify([{ id: 'orig_1', wpm: 40, timestamp: '2026-12-01T00:00:00Z' }]));
  localStorage.setItem(storage.KEYS.GAMIFICATION_PROFILE, JSON.stringify({ schemaVersion: 1, xp: 100, awardedSources: {}, flags: {} }));

  const incomingPayload = {
    app: 'KeyPilot',
    exportVersion: 1,
    exportedAt: '2026-12-10T00:00:00Z',
    schemaVersions: { [storage.KEYS.THEME]: 1 },
    data: {
      [storage.KEYS.THEME]: 'cyber-tokyo',
      [storage.KEYS.GAMIFICATION_PROFILE]: { schemaVersion: 1, xp: 999, awardedSources: {}, flags: {} },
    },
    idb: {
      sessions: Array.from({ length: 510 }, (_, i) => ({
        id: `inc_${i}`,
        wpm: 75,
        timestamp: '2026-12-10T00:00:00Z',
      })),
    },
  };

  const replaceRes = await backup.importBackupAsync(incomingPayload, 'replace');
  assert.equal(replaceRes.ok, true);
  assert.equal(replaceRes.canUndo, true);
  assert.equal(replaceRes.sessionsCount, 510);
  assert.equal(localStorage.getItem(storage.KEYS.THEME), 'cyber-tokyo');
  assert.equal(storage.getGamificationProfile().xp, 999);
  assert.equal(backup.hasUndoSnapshot(), true);

  // One-tap Undo restores pre-import snapshot exactly
  const undoRes = await backup.undoLastImportAsync();
  assert.equal(undoRes.ok, true);
  assert.equal(backup.hasUndoSnapshot(), false);
  assert.equal(localStorage.getItem(storage.KEYS.THEME), 'anime');
  assert.equal(storage.getGamificationProfile().xp, 100);
  assert.equal((await storage.getSessionsAsync()).length, 1);

  // Clear all KeyPilot data removes Phase 6 dynamic keys and IDB while preserving theme
  localStorage.setItem('keypilot_extra_phase6_key', JSON.stringify({ hello: 'world' }));
  await idbStore.set(IDB_COLLECTIONS.SESSIONS, [{ id: 's_idb', wpm: 60 }]);
  await storage.clearAllKeyPilotData({ preserveTheme: true });
  assert.equal(localStorage.getItem(storage.KEYS.THEME), 'anime');
  assert.equal(localStorage.getItem('keypilot_extra_phase6_key'), null);
  assert.deepEqual(await idbStore.getAll(), {});
});

test('mergeBackupSnapshots tolerates empty and corrupt nested collections gracefully', () => {
  const corruptIncoming = {
    app: 'KeyPilot',
    exportVersion: 1,
    data: {
      [storage.KEYS.SESSIONS]: 'corrupt-not-array',
      [storage.KEYS.CUSTOM_PASSAGES]: 12345,
      [storage.KEYS.GAMIFICATION_PROFILE]: { xp: 'nan', awardedSources: null, flags: null },
      [storage.KEYS.XP_TRANSACTIONS]: null,
      [storage.KEYS.ACHIEVEMENTS]: 'bad',
    },
    idb: {},
  };
  const emptyCurrent = { app: 'KeyPilot', exportVersion: 1, data: {}, idb: {} };
  const merged = backup.mergeBackupSnapshots(emptyCurrent, corruptIncoming);
  assert.deepEqual(merged.mergedSessions, []);
  assert.deepEqual(merged.mergedPassages, []);
  assert.equal(merged.mergedData[storage.KEYS.GAMIFICATION_PROFILE].xp, 0);
  assert.deepEqual(merged.mergedData[storage.KEYS.XP_TRANSACTIONS], []);

  // Verify prototype-pollution keys inside imported JSON cannot pollute Object.prototype
  const protoPayload = JSON.parse(
    '{"app":"KeyPilot","exportVersion":1,"data":{"keypilot_stage_unlocks":{"__proto__":{"polluted":true},"stage-001":true},"keypilot_gamification_profile":{"xp":10,"flags":{"constructor":{"polluted":true}}}}}'
  );
  const protoMerged = backup.mergeBackupSnapshots(emptyCurrent, protoPayload);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.hasOwn(protoMerged.mergedData[storage.KEYS.STAGE_UNLOCKS], '__proto__'), false);
});

test('14-day backup reminder evaluates age, dismissal, and export timestamps correctly', () => {
  const dayMs = 24 * 60 * 60 * 1000;
  const now = Date.UTC(2026, 11, 15, 12, 0, 0);

  // New user with no sessions/passages -> false
  assert.equal(backup.shouldShowBackupReminder({ backupReminderEnabled: true }, [], [], now), false);

  // Active user whose oldest session is 10 days old -> false
  const recentSessions = [{ id: 'r1', timestamp: new Date(now - 10 * dayMs).toISOString() }];
  assert.equal(backup.shouldShowBackupReminder({ backupReminderEnabled: true }, recentSessions, [], now), false);

  // Active user whose oldest session is 15 days old & no backup -> true
  const oldSessions = [{ id: 'o1', timestamp: new Date(now - 15 * dayMs).toISOString() }];
  assert.equal(backup.shouldShowBackupReminder({ backupReminderEnabled: true }, oldSessions, [], now), true);

  // Dismissed 3 days ago -> false
  assert.equal(
    backup.shouldShowBackupReminder(
      { backupReminderEnabled: true, backupReminderDismissedAt: new Date(now - 3 * dayMs).toISOString() },
      oldSessions,
      [],
      now
    ),
    false
  );

  // Backed up 15 days ago -> true again
  assert.equal(
    backup.shouldShowBackupReminder(
      { backupReminderEnabled: true, lastBackupAt: new Date(now - 15 * dayMs).toISOString() },
      oldSessions,
      [],
      now
    ),
    true
  );

  // Reminder disabled -> false
  assert.equal(backup.shouldShowBackupReminder({ backupReminderEnabled: false }, oldSessions, [], now), false);
});
