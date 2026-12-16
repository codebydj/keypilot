/**
 * Utilities for reading text reliably from Android/iOS input, beforeinput, and
 * composition events (where keydown frequently reports Unidentified / 229).
 */

export const INPUT_SENTINEL = '\u200B';

export function stripSentinel(value = '') {
  return String(value ?? '').replace(/\u200B/g, '');
}

export function computeCompositionDiff(prevText = '', nextText = '') {
  const prev = String(prevText ?? '');
  const next = String(nextText ?? '');
  const minLen = Math.min(prev.length, next.length);
  let prefixLen = 0;
  while (prefixLen < minLen && prev[prefixLen] === next[prefixLen]) {
    prefixLen += 1;
  }
  return {
    backspaces: prev.length - prefixLen,
    inserted: next.slice(prefixLen),
  };
}

export function isUnreliableKeyDown(event) {
  if (!event) return false;
  return (
    event.key === 'Unidentified' ||
    event.key === 'Process' ||
    event.keyCode === 229 ||
    Boolean(event.nativeEvent?.isComposing) ||
    Boolean(event.isComposing)
  );
}

/**
 * Computes backspaces and inserted text from an input/compositionend event.
 * Keeps a 1-char sentinel in uncontrolled inputs so mobile Backspace works even
 * when no visible text is shown inside the hidden input element.
 */
export function resolveMobileInputEvent({
  rawValue = '',
  prevComposingText = '',
  isComposing = false,
  inputType = '',
} = {}) {
  const str = String(rawValue ?? '');
  const hadSentinel = str.includes(INPUT_SENTINEL);
  const cleanText = stripSentinel(str);
  const isBackspaceType =
    inputType === 'deleteContentBackward' || inputType === 'deleteWordBackward';

  if (isComposing) {
    const diff = computeCompositionDiff(prevComposingText, cleanText);
    return {
      backspaces: diff.backspaces,
      inserted: diff.inserted,
      nextComposingText: cleanText,
      shouldResetSentinel: false,
    };
  }

  if (prevComposingText.length > 0) {
    const diff = computeCompositionDiff(prevComposingText, cleanText);
    return {
      backspaces: diff.backspaces,
      inserted: diff.inserted,
      nextComposingText: '',
      shouldResetSentinel: true,
    };
  }

  if ((!hadSentinel && cleanText.length === 0) || (isBackspaceType && cleanText.length === 0)) {
    return {
      backspaces: 1,
      inserted: '',
      nextComposingText: '',
      shouldResetSentinel: true,
    };
  }

  return {
    backspaces: 0,
    inserted: cleanText,
    nextComposingText: '',
    shouldResetSentinel: true,
  };
}

export function resetInputWithSentinel(inputEl) {
  if (!inputEl) return;
  if (inputEl.value !== INPUT_SENTINEL) {
    inputEl.value = INPUT_SENTINEL;
  }
  if (typeof document !== 'undefined' && document.activeElement === inputEl) {
    try {
      inputEl.setSelectionRange(1, 1);
    } catch {
      // Ignore selection errors on unsupported input states
    }
  }
}

export function focusMobileInputElement(inputEl, { forceReopen = false } = {}) {
  if (!inputEl) return;
  if (forceReopen && typeof document !== 'undefined' && document.activeElement === inputEl) {
    inputEl.blur();
  }
  inputEl.focus({ preventScroll: true });
  resetInputWithSentinel(inputEl);
}
