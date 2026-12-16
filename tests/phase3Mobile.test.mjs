import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const mobileInput = await import('../src/utils/mobileInput.js');

test('resolveMobileInputEvent reads single and multi-char text from input events', () => {
  const s = mobileInput.INPUT_SENTINEL;

  const single = mobileInput.resolveMobileInputEvent({
    rawValue: `${s}f`,
    prevComposingText: '',
    isComposing: false,
    inputType: 'insertText',
  });
  assert.deepEqual(single, {
    backspaces: 0,
    inserted: 'f',
    nextComposingText: '',
    shouldResetSentinel: true,
  });

  const batch = mobileInput.resolveMobileInputEvent({
    rawValue: `${s}fj`,
    prevComposingText: '',
    isComposing: false,
    inputType: 'insertText',
  });
  assert.equal(batch.inserted, 'fj');
  assert.equal(batch.backspaces, 0);
  assert.equal(batch.shouldResetSentinel, true);
});

test('resolveMobileInputEvent detects Backspace when sentinel is deleted or deleteContentBackward fires', () => {
  const deletedSentinel = mobileInput.resolveMobileInputEvent({
    rawValue: '',
    prevComposingText: '',
    isComposing: false,
    inputType: 'deleteContentBackward',
  });
  assert.deepEqual(deletedSentinel, {
    backspaces: 1,
    inserted: '',
    nextComposingText: '',
    shouldResetSentinel: true,
  });

  const missingSentinelWithoutInputType = mobileInput.resolveMobileInputEvent({
    rawValue: '',
    prevComposingText: '',
    isComposing: false,
    inputType: '',
  });
  assert.equal(missingSentinelWithoutInputType.backspaces, 1);
  assert.equal(missingSentinelWithoutInputType.inserted, '');
});

test('resolveMobileInputEvent handles IME composition diffs, autocorrect replacement, and compositionend', () => {
  const s = mobileInput.INPUT_SENTINEL;

  const step1 = mobileInput.resolveMobileInputEvent({
    rawValue: `${s}t`,
    prevComposingText: '',
    isComposing: true,
    inputType: 'insertCompositionText',
  });
  assert.equal(step1.inserted, 't');
  assert.equal(step1.backspaces, 0);
  assert.equal(step1.nextComposingText, 't');
  assert.equal(step1.shouldResetSentinel, false);

  const step2 = mobileInput.resolveMobileInputEvent({
    rawValue: `${s}teh`,
    prevComposingText: step1.nextComposingText,
    isComposing: true,
    inputType: 'insertCompositionText',
  });
  assert.equal(step2.inserted, 'eh');
  assert.equal(step2.backspaces, 0);

  // Autocorrect swaps "teh" -> "the "
  const step3 = mobileInput.resolveMobileInputEvent({
    rawValue: `${s}the `,
    prevComposingText: step2.nextComposingText,
    isComposing: false,
    inputType: 'insertFromComposition',
  });
  assert.equal(step3.backspaces, 2);
  assert.equal(step3.inserted, 'he ');
  assert.equal(step3.nextComposingText, '');
  assert.equal(step3.shouldResetSentinel, true);
});

test('isUnreliableKeyDown catches Android Unidentified and keyCode 229 while preserving desktop keys', () => {
  assert.equal(mobileInput.isUnreliableKeyDown({ key: 'Unidentified', keyCode: 229 }), true);
  assert.equal(mobileInput.isUnreliableKeyDown({ key: 'Process', keyCode: 229 }), true);
  assert.equal(mobileInput.isUnreliableKeyDown({ key: 'a', keyCode: 65, nativeEvent: { isComposing: true } }), true);
  assert.equal(mobileInput.isUnreliableKeyDown({ key: 'a', keyCode: 65, nativeEvent: { isComposing: false } }), false);
});

test('Phase 3 components enforce 16px+ disabled-assist inputs, visualViewport 100dvh layout, mobile-tab-btn, and zero scrollIntoView', () => {
  const typingSrc = fs.readFileSync(new URL('../src/components/typing/TypingArea.jsx', import.meta.url), 'utf8');
  const practiceLayoutSrc = fs.readFileSync(new URL('../src/components/layout/PracticeLayout.jsx', import.meta.url), 'utf8');
  const gameArenaSrc = fs.readFileSync(new URL('../src/components/games/GameArenaLayout.jsx', import.meta.url), 'utf8');
  const stagePageSrc = fs.readFileSync(new URL('../src/pages/StageDetailPage.jsx', import.meta.url), 'utf8');

  for (const src of [typingSrc, gameArenaSrc]) {
    assert.equal(src.includes('scrollIntoView'), false, 'Typing inputs must never call scrollIntoView');
    assert.ok(src.includes("fontSize: '16px'"), 'Hidden input font size must be 16px+');
    assert.ok(src.includes('autoComplete="off"'));
    assert.ok(src.includes('autoCorrect="off"'));
    assert.ok(src.includes('autoCapitalize="off"'));
    assert.ok(src.includes('spellCheck={false}'));
    assert.ok(src.includes('onInput={handleNativeInput}'));
    assert.ok(src.includes('onBeforeInput={handleBeforeInput}'));
    assert.ok(src.includes('onCompositionEnd={handleCompositionEnd}'));
  }

  assert.ok(practiceLayoutSrc.includes('useVisualViewport'));
  assert.ok(practiceLayoutSrc.includes('h-dvh overflow-hidden'));
  assert.ok(practiceLayoutSrc.includes('mobile-practice-bar'));
  assert.ok(practiceLayoutSrc.includes('mobile-progress'));
  assert.ok(practiceLayoutSrc.includes('mobile-accuracy'));
  assert.ok(practiceLayoutSrc.includes('hidden md:flex h-12'));
  assert.ok(practiceLayoutSrc.includes('hidden md:block shrink-0'));

  assert.ok(typingSrc.includes('data-testid="mobile-tab-btn"'));
  assert.ok(stagePageSrc.includes('showTabButton={Boolean(stage?.usesTab)}'));
  assert.ok(stagePageSrc.includes('onTabInput={stage?.usesTab ? engine.processTab : undefined}'));
});
