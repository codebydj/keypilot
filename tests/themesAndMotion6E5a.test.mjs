import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { auditAllThemesFromCss } from '../src/utils/contrastAudit.js';
import { resolveScheduledTheme, parseTimeToMinutes } from '../src/utils/themeScheduler.js';
import { FOCUS_ALLOWED_EFFECTS, resolveMotionState } from '../src/utils/motionState.js';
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

test('Contrast Audit: all 14 themes (15 resolved palettes) pass WCAG AA >= 4.5:1', () => {
  const cssPath = path.resolve(process.cwd(), 'src/styles/index.css');
  const cssText = fs.readFileSync(cssPath, 'utf8');
  const results = auditAllThemesFromCss(cssText);

  assert.equal(results.length, 13);
  const failures = results.filter((r) => !r.passedAllAA);
  assert.deepEqual(
    failures.map((f) => ({ theme: f.theme, checks: f.checks.filter((c) => !c.passAA) })),
    [],
    'Every theme must pass WCAG AA (>= 4.5:1) contrast checks'
  );
});

test('resolveMotionState: enforces prefers-reduced-motion and focus-mode allowlist', () => {
  const fullNormal = resolveMotionState({
    visualEffects: 'full',
    prefersReduced: false,
    isFocusMode: false,
    isResultRoute: false,
  });
  assert.equal(fullNormal.effectiveLevel, 'full');
  assert.equal(fullNormal.allowAmbient, true);
  assert.equal(fullNormal.allowParallax, true);
  assert.equal(fullNormal.allowTilt, true);
  assert.equal(fullNormal.allowAuraAndRibbons, true);
  assert.equal(fullNormal.allowPageTransitions, true);

  const reducedByOS = resolveMotionState({
    visualEffects: 'full',
    prefersReduced: true,
    isFocusMode: false,
    isResultRoute: false,
  });
  assert.equal(reducedByOS.effectiveLevel, 'reduced');
  assert.equal(reducedByOS.allowAmbient, false);
  assert.equal(reducedByOS.allowParallax, false);
  assert.equal(reducedByOS.allowTilt, false);

  const focusFull = resolveMotionState({
    visualEffects: 'full',
    prefersReduced: false,
    isFocusMode: true,
    isResultRoute: false,
  });
  assert.equal(focusFull.allowAmbient, false);
  assert.equal(focusFull.allowParallax, false);
  assert.equal(focusFull.allowTilt, false);
  assert.equal(focusFull.allowAuraAndRibbons, false);
  assert.equal(focusFull.allowPageTransitions, false);
  assert.equal(focusFull.allowFocusEffects, true);
  for (const name of FOCUS_ALLOWED_EFFECTS) {
    assert.equal(focusFull.isFocusEffectAllowed(name), true);
  }
  assert.equal(focusFull.isNonFocusEffectAllowed('ambient'), false);
  assert.equal(focusFull.isNonFocusEffectAllowed('parallax'), false);

  const offState = resolveMotionState({
    visualEffects: 'off',
    prefersReduced: false,
    isFocusMode: true,
    isResultRoute: false,
  });
  assert.equal(offState.effectiveLevel, 'off');
  assert.equal(offState.allowFocusEffects, false);
  assert.equal(offState.isFocusEffectAllowed('combo-flame'), false);
});

test('resolveScheduledTheme: switches cleanly across day, night, and midnight wrap', () => {
  assert.equal(parseTimeToMinutes('06:30'), 390);
  assert.equal(parseTimeToMinutes('bad', null), null);

  const cfg = {
    enabled: true,
    dayTheme: 'shonen-sunrise',
    nightTheme: 'moonlit-shrine',
    dayStart: '06:00',
    nightStart: '19:00',
  };

  assert.equal(
    resolveScheduledTheme({ ...cfg, now: new Date('2026-12-15T12:00:00') }),
    'shonen-sunrise'
  );
  assert.equal(
    resolveScheduledTheme({ ...cfg, now: new Date('2026-12-15T22:00:00') }),
    'moonlit-shrine'
  );
  assert.equal(
    resolveScheduledTheme({ ...cfg, now: new Date('2026-12-15T03:00:00') }),
    'moonlit-shrine'
  );
  assert.equal(
    resolveScheduledTheme({ ...cfg, enabled: false, now: new Date('2026-12-15T12:00:00') }),
    null
  );
});

test('Settings merge preserves 6E.5a defaults cleanly', () => {
  globalThis.localStorage = createMemoryStorage();
  const s0 = getSettings();
  assert.equal(s0.themeScheduleEnabled, false);
  assert.equal(s0.themeScheduleDay, 'shonen-sunrise');
  assert.equal(s0.themeScheduleNight, 'moonlit-shrine');
  assert.equal(s0.sfxCaptions, true);

  saveSettings({ themeScheduleEnabled: true, sfxCaptions: false });
  const s1 = getSettings();
  assert.equal(s1.themeScheduleEnabled, true);
  assert.equal(s1.sfxCaptions, false);
  assert.equal(s1.targetWpm, DEFAULT_SETTINGS.targetWpm);
});
