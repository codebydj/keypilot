/**
 * Pure layout & tokenization helpers for TypingArea (Phase 2).
 * Keeps word units intact, inserts visual 3-char gaps on no-space drills without
 * altering passage text or typed indices, computes S/M/L clamp() font sizes,
 * and computes the 3-line sliding viewport window index.
 */

export const TYPING_SIZE_OPTIONS = [
  { id: 'S', label: 'S', px: 20 },
  { id: 'M', label: 'M', px: 26 },
  { id: 'L', label: 'L', px: 34 },
];

export function resolveTypingSizePreset(settings = {}) {
  if (settings?.typingSize === 'S' || settings?.typingSize === 'M' || settings?.typingSize === 'L') {
    return settings.typingSize;
  }
  const px = Number(settings?.typingTextSize) || 26;
  if (px <= 22) return 'S';
  if (px >= 30) return 'L';
  return 'M';
}

export function resolveTypingClampFontSize(sizePreset = 'M', preserveWhitespace = false) {
  if (preserveWhitespace) {
    if (sizePreset === 'S') return 'clamp(16px, calc(14px + 0.8vw), 26px)';
    if (sizePreset === 'L') return 'clamp(20px, calc(17px + 1.1vw), 34px)';
    return 'clamp(18px, calc(15px + 0.95vw), 30px)';
  }
  if (sizePreset === 'S') return 'clamp(20px, calc(16px + 1.0vw), 30px)';
  if (sizePreset === 'L') return 'clamp(26px, calc(22px + 1.35vw), 42px)';
  // M default: ~24px at 390px, ~28px at 768px, 36px at 1440px
  return 'clamp(24px, calc(19.6px + 1.12vw), 36px)';
}

/**
 * Splits `text` into render groups preserving 1:1 character indices (`0..text.length - 1`).
 * - No-space drills (like Stage 2) group every 3 characters with visual gap metadata.
 * - Normal prose keeps each word + optional single trailing space together so words never split.
 * - Code / Tab mode keeps lines & whitespace tokens explicit while grouping words.
 */
export function tokenizeTypingPassage(text = '', preserveWhitespace = false) {
  const str = String(text || '');
  if (!str) return { hasNoSpaces: false, tokens: [] };

  const hasNoSpaces = !preserveWhitespace && !/[\s\t\n]/.test(str);
  if (hasNoSpaces) {
    const tokens = [];
    for (let i = 0; i < str.length; i += 3) {
      const slice = str.slice(i, i + 3);
      tokens.push({
        kind: 'nospace-group',
        start: i,
        text: slice,
        gapAfter: i + 3 < str.length,
      });
    }
    return { hasNoSpaces: true, tokens };
  }

  if (preserveWhitespace) {
    const tokens = [];
    let idx = 0;
    while (idx < str.length) {
      const ch = str[idx];
      if (ch === '\n' || ch === '\t' || ch === ' ') {
        tokens.push({ kind: 'char', start: idx, text: ch });
        idx += 1;
      } else {
        let end = idx + 1;
        while (end < str.length && str[end] !== '\n' && str[end] !== '\t' && str[end] !== ' ') {
          end += 1;
        }
        tokens.push({
          kind: 'word',
          start: idx,
          text: str.slice(idx, end),
          allowEmergencyBreak: end - idx > 22,
        });
        idx = end;
      }
    }
    return { hasNoSpaces: false, tokens };
  }

  const tokens = [];
  let idx = 0;
  while (idx < str.length) {
    if (str[idx] === ' ') {
      tokens.push({ kind: 'space', start: idx, text: ' ' });
      idx += 1;
      continue;
    }
    let end = idx + 1;
    while (end < str.length && str[end] !== ' ') {
      end += 1;
    }
    // Attach single trailing space so spaces never wrap orphaned or collapse at line end
    const hasTrailingSpace = end < str.length && str[end] === ' ';
    const sliceEnd = hasTrailingSpace ? end + 1 : end;
    tokens.push({
      kind: 'word',
      start: idx,
      text: str.slice(idx, sliceEnd),
      allowEmergencyBreak: end - idx > 22,
    });
    idx = sliceEnd;
  }

  return { hasNoSpaces: false, tokens };
}

/**
 * Computes which line sits at the top of the 3-line viewport.
 * Line 0 keeps topLine = 0 (showing lines 1..3).
 * Once cursor reaches line 2 (index 1+), shifts smoothly up 1 line per line advance
 * while never scrolling past the last 3 lines.
 */
export function computeTopVisibleLine(currentLine = 0, totalLines = 1, maxVisibleLines = 3) {
  const safeTotal = Math.max(1, totalLines);
  if (safeTotal <= maxVisibleLines) return 0;
  if (currentLine < 1) return 0;
  const maxTop = Math.max(0, safeTotal - maxVisibleLines);
  return Math.min(currentLine, maxTop);
}
