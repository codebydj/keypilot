/**
 * Cumulative Typing Curriculum Key Validation & Progressive Exercise Generator.
 * Enforces strict key purity across all 684 stages (space, Tab, lowercase,
 * Shift/capitals, digits, and punctuation/symbols).
 */

export const HOME_ROW_ANCHORS = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
export const HOME_ROW_ALL = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'];
export const TOP_ROW_ALL = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
export const BOTTOM_ROW_ALL = ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'];

export const FULL_LOWERCASE_ALPHABET = [
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm',
  'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z',
];

export const ALL_THREE_ROWS_KEYS = [
  ...HOME_ROW_ALL,
  ...TOP_ROW_ALL,
  ...BOTTOM_ROW_ALL,
];

/**
 * Checks whether every character in `text` belongs strictly to `learnedKeys`.
 * Spaces and Tabs are only permitted when explicitly included in `learnedKeys`
 * (or enabled via options for later chapters).
 */
export function isTextPermittedByKeys(text, learnedKeys = [], options = {}) {
  if (typeof text !== 'string' || text.length === 0) return false;
  const allowSpace = Boolean(
    options.allowSpace ||
      learnedKeys.includes(' ') ||
      learnedKeys.includes('space') ||
      learnedKeys.includes('Full Keyboard')
  );
  const allowTab = Boolean(options.allowTab || learnedKeys.includes('\t') || learnedKeys.includes('Tab'));
  const allowAllLower = Boolean(
    options.allowAllLower ||
      learnedKeys.includes('all-letters') ||
      learnedKeys.includes('Full Keyboard')
  );
  const allowAllCaps = Boolean(
    options.allowUppercase ||
      learnedKeys.includes('A–Z') ||
      learnedKeys.includes('Full Keyboard')
  );
  const allowDigits = Boolean(
    options.allowDigits ||
      learnedKeys.includes('0–9') ||
      learnedKeys.includes('Full Keyboard')
  );

  const allowedExact = new Set();
  for (const k of learnedKeys || []) {
    if (typeof k === 'string' && k.length === 1) {
      allowedExact.add(k);
    }
  }
  if (allowAllLower) {
    for (const ch of FULL_LOWERCASE_ALPHABET) allowedExact.add(ch);
  }
  if (allowAllCaps) {
    for (const ch of FULL_LOWERCASE_ALPHABET) allowedExact.add(ch.toUpperCase());
  }
  if (allowDigits) {
    for (const d of '0123456789') allowedExact.add(d);
  }
  if (learnedKeys.includes('Full Keyboard')) {
    for (const ch of ' ,.;:/?!@#$%^&*()[]{}-_=+\'"`~\\|<>') allowedExact.add(ch);
  }

  for (const ch of text) {
    if (ch === ' ') {
      if (!allowSpace) return false;
      continue;
    }
    if (ch === '\t') {
      if (!allowTab) return false;
      continue;
    }
    if (ch === '\n') continue;
    if (!allowedExact.has(ch)) {
      return false;
    }
  }
  return true;
}

/**
 * Filters curated real words strictly by `learnedKeys`, optionally requiring
 * at least one key from `focusKeys`.
 */
export function filterWordsByKeys(
  wordBank = [],
  learnedKeys = [],
  { focusKeys = [], minLen = 2, maxLen = 12 } = {}
) {
  const focusLower = (focusKeys || []).filter((k) => k.length === 1).map((k) => k.toLowerCase());
  const keysWithSpace = learnedKeys.includes(' ') ? learnedKeys : [...learnedKeys, ' '];
  const eligible = [];

  for (const word of wordBank) {
    if (typeof word !== 'string') continue;
    if (word.length < minLen || word.length > maxLen) continue;
    if (!isTextPermittedByKeys(word, keysWithSpace)) continue;
    eligible.push(word);
  }

  if (focusLower.length === 0) return Array.from(new Set(eligible));
  const withFocus = eligible.filter((w) => {
    const low = w.toLowerCase();
    return focusLower.some((fk) => low.includes(fk));
  });
  return Array.from(new Set(withFocus));
}

/**
 * Verifies no token or consecutive 2-char/3-char group repeats more than 3 times in a row.
 */
export function hasExcessiveRepeats(text = '', maxConsecutive = 3) {
  const tokens = String(text).trim().split(/\s+/).filter(Boolean);
  let run = 1;
  for (let i = 1; i < tokens.length; i++) {
    if (tokens[i] === tokens[i - 1]) {
      run += 1;
      if (run > maxConsecutive) return true;
    } else {
      run = 1;
    }
  }
  // Check adjacent character-pair repeats inside no-space strings (e.g. fjfjfjfj)
  for (const tok of tokens) {
    if (tok.length >= 8) {
      for (const size of [2, 3, 4]) {
        for (let idx = 0; idx + size * (maxConsecutive + 1) <= tok.length; idx++) {
          const unit = tok.slice(idx, idx + size);
          let matches = 1;
          let pos = idx + size;
          while (pos + size <= tok.length && tok.slice(pos, pos + size) === unit) {
            matches += 1;
            if (matches > maxConsecutive) return true;
            pos += size;
          }
        }
      }
    }
  }
  return false;
}

/**
 * Generates varied no-space drills for Stage 2 (f/j before space is taught)
 * without ever repeating the same group more than 3 times consecutively.
 */
export function buildNoSpacePairExercises(a, b) {
  const drill = `${a}${a}${a}${b}${b}${b}${a}${a}${a}${b}${b}${b}${a}${a}${a}${b}${b}${b}${a}${a}${b}${b}`;
  const mix = `${a}${b}${b}${a}${a}${b}${a}${b}${a}${b}${b}${a}${a}${b}${b}${a}${b}${a}${b}${a}${a}${b}`;
  return { drill, mix };
}

/**
 * Generates compact 2-exercise set for Phase 1 Learn stages (20–30 chars each):
 * 1) Single keys: aaa bbb aaa bbb aaa bbb (23c)
 * 2) Mixed: ab ba aab bba ab ba abb (23c)
 */
export function buildPairLearnExercises(a, b) {
  return {
    drill: `${a}${a}${a} ${b}${b}${b} ${a}${a}${a} ${b}${b}${b} ${a}${a}${a} ${b}${b}${b}`,
    mix: `${a}${b} ${b}${a} ${a}${a}${b} ${b}${b}${a} ${a}${b} ${b}${a} ${a}${b}${b}`,
  };
}

/**
 * Generates Review exercises keeping new keys (a, b) at ~60% (55–68%)
 * and older learned keys at ~40% in EVERY exercise.
 */
export function buildPairReviewExercises(newA, newB, olderKeys = [], variant = 0) {
  const older = olderKeys.filter((k) => k.length === 1 && k !== newA && k !== newB);
  const oldPool = older.length > 0 ? older : [newA, newB];
  const o = (idx) => oldPool[(variant + idx) % oldPool.length];

  const makeTokens = (seed, count, salt = 1) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      const k1 = (i * salt + seed) % 2 === 0 ? newA : newB;
      const k2 = k1 === newA ? newB : newA;
      const old1 = o(i * 2 + seed);
      const old2 = o(i * 3 + seed + salt);
      const mode = (i + seed + Math.floor(i / 2) * salt) % 5;
      if (mode === 0) out.push(`${k1}${k1}${old1}`);
      else if (mode === 1) out.push(`${k1}${old1}${k2}${k1}`);
      else if (mode === 2) out.push(`${k2}${k1}${old2}`);
      else if (mode === 3) out.push(`${k1}${k2}${old1}${k2}${old2}`);
      else out.push(`${old1}${k1}${k2}${k1}`);
    }
    return out.join(' ');
  };

  return {
    drill: makeTokens(variant, 13, 1),
    mix: makeTokens(variant + 1, 14, 2),
    patterns: makeTokens(variant + 2, 14, 3),
  };
}

/**
 * Selects a varied, non-repetitive sequence from a pool (avoiding wrap duplicates when pool >= count).
 */
export function pickVariedSequence(pool = [], offset = 0, count = 12) {
  if (!Array.isArray(pool) || pool.length === 0) return '';
  const chosen = [];
  const used = new Set();
  let stride = pool.length > 5 ? 3 : 1;
  while (stride > 1 && pool.length % stride === 0) {
    stride += 1;
  }
  for (let i = 0; i < count; i++) {
    let idx = (offset * 5 + i * stride) % pool.length;
    if (used.size < pool.length) {
      let guard = 0;
      while (used.has(idx) && guard < pool.length) {
        idx = (idx + 1) % pool.length;
        guard += 1;
      }
      used.add(idx);
    }
    const candidate = pool[idx];
    if (
      chosen.length >= 1 &&
      chosen[chosen.length - 1] === candidate &&
      pool.length > 1
    ) {
      chosen.push(pool[(idx + 1) % pool.length]);
    } else {
      chosen.push(candidate);
    }
  }
  return chosen.join(' ');
}

export function buildPatternTokens(pool = [], variant = 0, count = 13) {
  const keys = pool.filter((k) => k.length === 1);
  if (keys.length === 0) return '';
  const tokens = [];
  for (let i = 0; i < count; i++) {
    const a = keys[(i + variant) % keys.length];
    const b = keys[(i * 2 + variant + 1) % keys.length];
    const c = keys[(i * 3 + variant + 2) % keys.length];
    const altB = b === a && keys.length > 1 ? keys[(i * 2 + variant + 2) % keys.length] : b;
    const altC = c === altB && keys.length > 1 ? keys[(i * 3 + variant + 3) % keys.length] : c;
    const m = (i + variant) % 4;
    if (m === 0) tokens.push(`${a}${altB}${altC}`);
    else if (m === 1) tokens.push(`${a}${altB}${a}${altC}`);
    else if (m === 2) tokens.push(`${altB}${altC}${a}${altB}`);
    else tokens.push(`${altC}${a}${altB}`);
  }
  return tokens.join(' ');
}

export function buildStructuredKeyWarmup(focusKeys = [], learnedKeys = [], variant = 0, count = 14) {
  return buildPatternTokens(focusKeys.length ? focusKeys : learnedKeys, variant, count);
}

export function buildCombinationLines(focusKeys = [], learnedKeys = [], variant = 0, _lines = 3, count = 14) {
  return buildPatternTokens([...focusKeys, ...learnedKeys.slice(0, 4)], variant, count);
}
