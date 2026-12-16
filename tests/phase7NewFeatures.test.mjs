import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { computeDeviceBestSpeeds } = await import('../src/utils/typingMetrics.js');
const { buildMistakeReplayPassage, summarizeMistakes, filterMistakesToLearnedKeys } = await import('../src/utils/mistakeReplay.js');
const { buildDailyWarmupPassage, getDailyWarmupStatus } = await import('../src/utils/dailyWarmup.js');

test('Phase 7 computeDeviceBestSpeeds tracks desktop and mobile best WPM separately', () => {
  const sessions = [
    { id: '1', wpm: 54 }, // legacy untagged -> desktop
    { id: '2', deviceType: 'desktop', wpm: 72 },
    { id: '3', deviceType: 'mobile', wpm: 38 },
    { id: '4', deviceType: 'mobile', wpm: 43 },
  ];
  const res = computeDeviceBestSpeeds(sessions);
  assert.equal(res.desktopBestWpm, 72);
  assert.equal(res.mobileBestWpm, 43);
  assert.equal(res.desktopCount, 2);
  assert.equal(res.mobileCount, 2);
});

test('Phase 7 Practice My Mistakes filters mistakes strictly to learned keys', () => {
  const learnedHome = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '];
  const rawMistakes = [
    { expected: 'q', typed: 'w', word: 'quick' },
    { expected: 'r', typed: 't', word: 'red' },
    { expected: 'f', typed: 'd', word: 'fall' },
    { expected: 's', typed: 'a', word: 'sad' },
    { expected: 'a', typed: 's', word: 'sad' },
    { expected: 'd', typed: 'f', word: 'dad' },
  ];

  const filtered = filterMistakesToLearnedKeys(rawMistakes, learnedHome);
  assert.equal(filtered.length, 4);
  assert.equal(filtered.some((m) => m.expected === 'q' || m.expected === 'r'), false);

  const summary = summarizeMistakes(rawMistakes, { allowedKeys: learnedHome });
  assert.equal(summary.topWords.some((w) => w.word === 'quick' || w.word === 'red'), false);
  assert.ok(summary.topWords.some((w) => w.word === 'sad' || w.word === 'dad' || w.word === 'fall'));

  const replay = buildMistakeReplayPassage(rawMistakes, { allowedKeys: learnedHome });
  assert.ok(replay.length > 0);
  for (const ch of replay) {
    assert.ok(learnedHome.includes(ch.toLowerCase()), `Unexpected unlearned char "${ch}" in mistake replay`);
  }
});

test('Phase 7 Optional 2-minute daily warm-up adapts to learned keys and tracks today completion', () => {
  const beginnerWarmup = buildDailyWarmupPassage({
    dateKey: '2026-12-16',
    stageProgress: { 'stage-002': { completed: true }, 'stage-003': { completed: true } },
  });
  assert.ok(beginnerWarmup.length > 0);
  for (const ch of beginnerWarmup) {
    assert.ok(['f', 'j', ' '].includes(ch), `Warmup leaked unlearned char "${ch}"`);
  }

  const sameDayRepeat = buildDailyWarmupPassage({
    dateKey: '2026-12-16',
    stageProgress: { 'stage-002': { completed: true }, 'stage-003': { completed: true } },
  });
  assert.equal(beginnerWarmup, sameDayRepeat);

  const statusBefore = getDailyWarmupStatus([], '2026-12-16');
  assert.equal(statusBefore.completedToday, false);

  const statusAfter = getDailyWarmupStatus(
    [{ id: 'w1', type: 'daily-warmup', wpm: 44, accuracy: 96, timestamp: '2026-12-16T09:00:00.000Z' }],
    '2026-12-16'
  );
  assert.equal(statusAfter.completedToday, true);
  assert.equal(statusAfter.bestWpmToday, 44);
});

test('Phase 7 wires Desktop HandDiagramSvg, Badge unlock animation with reduced-motion guard, Warm-Up UI, Mistakes & Device Speeds', () => {
  const handSrc = fs.readFileSync(new URL('../src/components/keyboard/HandDiagramSvg.jsx', import.meta.url), 'utf8');
  const fingerSrc = fs.readFileSync(new URL('../src/components/keyboard/FingerGuide.jsx', import.meta.url), 'utf8');
  const toastSrc = fs.readFileSync(new URL('../src/components/gamification/RewardToast.jsx', import.meta.url), 'utf8');
  const resultSrc = fs.readFileSync(new URL('../src/pages/ResultPage.jsx', import.meta.url), 'utf8');
  const cssSrc = fs.readFileSync(new URL('../src/styles/index.css', import.meta.url), 'utf8');
  const dashStatsSrc = fs.readFileSync(new URL('../src/components/dashboard/DashboardStats.jsx', import.meta.url), 'utf8');
  const quickSrc = fs.readFileSync(new URL('../src/pages/QuickTest.jsx', import.meta.url), 'utf8');

  assert.ok(handSrc.includes('data-testid="hand-diagram-svg"'));
  assert.ok(fingerSrc.includes('HandDiagramSvg'));
  assert.ok(fingerSrc.includes('hidden md:flex'));

  assert.ok(cssSrc.includes('.kp-badge-unlock-anim'));
  assert.ok(cssSrc.includes(':root[data-motion="reduced"] .kp-badge-unlock-anim'));
  assert.ok(toastSrc.includes('unlockAnimate={animateUnlock}'));
  assert.ok(resultSrc.includes('unlockAnimate={badgeUnlockAnimEnabled}'));
  assert.ok(resultSrc.includes('Practice My Mistakes'));
  assert.ok(resultSrc.includes('Learned Keys Only'));

  assert.ok(dashStatsSrc.includes('desktopBestWpm'));
  assert.ok(dashStatsSrc.includes('mobileBestWpm'));
  assert.ok(quickSrc.includes('daily-warmup-btn'));

  for (const src of [handSrc, fingerSrc, toastSrc, dashStatsSrc]) {
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), false);
  }
});
