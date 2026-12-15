const pendingTasks = new Map(); // id -> { run, cancelTimer }
const preFlushHooks = new Set();
const completedIds = new Set();
const COMPLETED_CAP = 120;
let listenersRegistered = false;

function rememberCompleted(id) {
  completedIds.add(id);
  if (completedIds.size > COMPLETED_CAP) {
    const first = completedIds.values().next().value;
    completedIds.delete(first);
  }
}

function executeTask(id, isSyncFlush = false) {
  const entry = pendingTasks.get(id);
  if (!entry) return false;
  pendingTasks.delete(id);
  if (entry.cancelTimer) {
    entry.cancelTimer();
  }
  if (completedIds.has(id)) return false;
  rememberCompleted(id);
  try {
    entry.run(isSyncFlush);
  } catch {
    // Keep UI resilient if storage throws in restricted browser modes
  }
  return true;
}

export function flushDeferredTaskSync(id) {
  return executeTask(id, true);
}

export function registerPreFlushHook(fn) {
  if (typeof fn !== 'function') return () => {};
  ensureLifecycleFlushListeners();
  preFlushHooks.add(fn);
  return () => preFlushHooks.delete(fn);
}

export function flushAllDeferredPersistenceSync() {
  for (const hook of preFlushHooks) {
    try {
      hook();
    } catch {
      // Ignore pre-flush hook errors
    }
  }
  const ids = Array.from(pendingTasks.keys());
  let flushedCount = 0;
  for (const id of ids) {
    if (executeTask(id, true)) {
      flushedCount += 1;
    }
  }
  return flushedCount;
}

function ensureLifecycleFlushListeners() {
  if (listenersRegistered) return;
  if (typeof window === 'undefined') return;
  listenersRegistered = true;

  window.addEventListener('pagehide', () => {
    flushAllDeferredPersistenceSync();
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushAllDeferredPersistenceSync();
      }
    });
  }
}

/**
 * Schedules a non-blocking persistence task in idle time (with timeout fallback),
 * ensuring idempotency per id and synchronous flush on navigation / pagehide.
 */
export function scheduleDeferredTask(id, run) {
  if (!id || typeof run !== 'function') return;
  if (completedIds.has(id) || pendingTasks.has(id)) return;

  ensureLifecycleFlushListeners();

  let cancelTimer = null;
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(() => executeTask(id, false), { timeout: 600 });
    cancelTimer = () => window.cancelIdleCallback(handle);
  } else {
    const handle = setTimeout(() => executeTask(id, false), 80);
    cancelTimer = () => clearTimeout(handle);
  }

  pendingTasks.set(id, { run, cancelTimer });
}

export function getPendingDeferredCount() {
  return pendingTasks.size;
}

export function _resetDeferredForTests() {
  for (const entry of pendingTasks.values()) {
    entry.cancelTimer?.();
  }
  pendingTasks.clear();
  completedIds.clear();
}
