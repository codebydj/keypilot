import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

if (!globalThis.localStorage) {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

const {
  resolveTypingSizePreset,
  resolveTypingClampFontSize,
  tokenizeTypingPassage,
  computeTopVisibleLine,
} = await import('../src/utils/typingLayout.js');
const { DEFAULT_SETTINGS, getSettings, saveSettings } = await import('../src/utils/storage.js');
const { ALL_STAGES } = await import('../src/data/curriculum/index.js');
const { calculateTypingMetrics } = await import('../src/utils/typingMetrics.js');

describe('Phase 2 — Practice Screen & Responsive Typing Layout', () => {
  it('groups no-space drills every 3 characters with visual gaps only (no added chars)', () => {
    const s2 = ALL_STAGES[1]; // Stage 2: "fffjjjfffjjjfffjjjffjj"
    const res = tokenizeTypingPassage(s2.exercises[0].text);
    assert.equal(res.hasNoSpaces, true);
    const reconstructed = res.tokens.map((t) => t.text).join('');
    assert.equal(reconstructed, s2.exercises[0].text);
    assert.equal(reconstructed.length, s2.exercises[0].text.length);
    for (let i = 0; i < res.tokens.length - 1; i += 1) {
      assert.equal(res.tokens[i].text.length, 3);
      assert.equal(res.tokens[i].gapAfter, true);
    }
    assert.equal(res.tokens[res.tokens.length - 1].gapAfter, false);
  });

  it('keeps words intact without mid-word splitting across Stages 24, 121, 600 and Tab Stage 66', () => {
    for (const num of [24, 121, 600]) {
      const exText = ALL_STAGES[num - 1].exercises[num === 600 ? 2 : 0].text;
      const res = tokenizeTypingPassage(exText, false);
      assert.equal(res.tokens.map((t) => t.text).join(''), exText);
      const wordTokens = res.tokens.filter((t) => t.kind === 'word');
      assert.ok(wordTokens.length >= 4);
      for (const wt of wordTokens) {
        assert.equal(wt.text.trim().includes(' '), false);
      }
    }

    const s66Text = ALL_STAGES[65].exercises[0].text;
    const tabRes = tokenizeTypingPassage(s66Text, true);
    assert.equal(tabRes.tokens.map((t) => t.text).join(''), s66Text);
    assert.ok(tabRes.tokens.some((t) => t.kind === 'char' && t.text === '\t'));
  });

  it('slides smoothly at line 2+ without exceeding max top line or scrolling short exercises', () => {
    assert.equal(computeTopVisibleLine(0, 1, 3), 0);
    assert.equal(computeTopVisibleLine(0, 3, 3), 0);
    assert.equal(computeTopVisibleLine(1, 3, 3), 0);
    assert.equal(computeTopVisibleLine(0, 8, 3), 0);
    assert.equal(computeTopVisibleLine(1, 8, 3), 1);
    assert.equal(computeTopVisibleLine(2, 8, 3), 2);
    assert.equal(computeTopVisibleLine(5, 8, 3), 5);
    assert.equal(computeTopVisibleLine(6, 8, 3), 5);
    assert.equal(computeTopVisibleLine(7, 8, 3), 5);
  });

  it('supports S/M/L typing size setting with clamp() and preserves legacy typingTextSize compatibility', () => {
    localStorage.clear();
    assert.equal(DEFAULT_SETTINGS.typingSize, 'M');
    assert.equal(getSettings().typingSize, 'M');

    saveSettings({ typingSize: 'S', typingTextSize: 20 });
    assert.equal(getSettings().typingSize, 'S');
    assert.match(resolveTypingClampFontSize('S'), /clamp\(20px/);

    saveSettings({ typingSize: 'L', typingTextSize: 34 });
    assert.equal(getSettings().typingSize, 'L');
    assert.match(resolveTypingClampFontSize('L'), /clamp\(26px/);

    assert.match(resolveTypingClampFontSize('M'), /clamp\(24px.*36px\)/);
    assert.equal(resolveTypingSizePreset({ typingTextSize: 20 }), 'S');
    assert.equal(resolveTypingSizePreset({ typingTextSize: 32 }), 'L');
  });

  it('removes scrollIntoView and scrollbars from TypingArea and prevents mobile header overlap', () => {
    const typingSrc = fs.readFileSync('src/components/typing/TypingArea.jsx', 'utf8');
    const practiceSrc = fs.readFileSync('src/components/layout/PracticeLayout.jsx', 'utf8');
    assert.equal(typingSrc.includes('scrollIntoView'), false);
    assert.equal(typingSrc.includes('overflow-y-auto'), false);
    assert.ok(typingSrc.includes('overflow-hidden'));
    assert.ok(typingSrc.includes('ResizeObserver'));
    assert.ok(typingSrc.includes('decoration-wavy'));
    assert.ok(practiceSrc.includes('flex-1 flex items-center'));
    assert.ok(practiceSrc.includes('justify-center'));
  });

  it('preserves WPM and accuracy calculations cleanly', () => {
    const m = calculateTypingMetrics({
      correctChars: 150,
      correctKeystrokes: 150,
      incorrectKeystrokes: 10,
      elapsedSeconds: 30,
    });
    assert.equal(m.wpm, 60);
    assert.equal(m.accuracy, 93.8);
  });
});
