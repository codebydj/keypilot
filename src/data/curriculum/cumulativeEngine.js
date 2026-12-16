/**
 * Cumulative Typing Curriculum Key Validation & Progressive Exercise Generator.
 * Guarantees every word, combo, phrase, and sentence in key-restricted stages
 * only uses keys already introduced up to that stage.
 */

export const HOME_ROW_ANCHORS = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
export const HOME_ROW_ALL = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'];
export const TOP_ROW_INTRO_ORDER = [
  { keys: ['e', 'i'], label: 'Middle Finger Upper Reaches (E & I)', guidance: 'Reach straight up with your left and right middle fingers cleanly from D and K.' },
  { keys: ['r', 'u'], label: 'Index Finger Upper Reaches (R & U)', guidance: 'Extend left index from F to R and right index from J to U while keeping pinkies resting lightly.' },
  { keys: ['t', 'y'], label: 'Inner Index Upper Stretches (T & Y)', guidance: 'Stretch index fingers diagonally up-center from F to T and J to Y without twisting your wrists.' },
  { keys: ['w', 'o'], label: 'Ring Finger Upper Reaches (W & O)', guidance: 'Lift your left ring finger smoothly from S to W and right ring finger from L to O.' },
  { keys: ['q', 'p'], label: 'Pinky Upper Reaches (Q & P)', guidance: 'Move left pinky cleanly from A to Q and right pinky from semicolon to P without dropping other fingers.' },
];

export const BOTTOM_ROW_INTRO_ORDER = [
  { keys: ['c', 'n'], label: 'Lower Index/Middle Reaches (C & N)', guidance: 'Curl left middle or index smoothly to C and right index cleanly down-left to N.' },
  { keys: ['v', 'm'], label: 'Lower Index Reaches (V & M)', guidance: 'Tuck left index from F to V and right index from J directly down to M.' },
  { keys: ['b', 'x'], label: 'Lower Stretch & Ring Reaches (B & X)', guidance: 'Reach left index diagonally to B and left ring cleanly down from S to X.' },
  { keys: ['z', ',', '.', '/'], label: 'Z & Lower Punctuation (Z , . /)', guidance: 'Use left pinky for Z, right middle for comma, right ring for period, and right pinky for slash.' },
];

export const FULL_LOWERCASE_ALPHABET = [
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm',
  'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z',
];

/**
 * Checks whether every character in `text` belongs to `learnedKeys` (plus Space),
 * honoring permissions for capitals (Shift) and digits/symbols.
 */
export function isTextPermittedByKeys(text, learnedKeys = [], options = {}) {
  if (typeof text !== 'string' || text.length === 0) return false;
  const allowUppercase = Boolean(options.allowUppercase || learnedKeys.includes('Shift') || learnedKeys.includes('A–Z'));
  const allowDigits = Boolean(options.allowDigits || learnedKeys.includes('0–9'));
  const allowedSet = new Set([' ', ...(learnedKeys || []).map((k) => String(k).toLowerCase())]);
  if (learnedKeys.includes('all-letters') || learnedKeys.includes('A–Z')) {
    for (const ch of FULL_LOWERCASE_ALPHABET) allowedSet.add(ch);
  }
  if (allowDigits) {
    for (const d of '0123456789') allowedSet.add(d);
  }

  for (const ch of text) {
    if (ch === ' ' || ch === '\n') continue;
    const isUpper = ch >= 'A' && ch <= 'Z';
    if (isUpper) {
      if (!allowUppercase) return false;
      if (!allowedSet.has(ch.toLowerCase())) return false;
      continue;
    }
    if (!allowedSet.has(ch.toLowerCase())) {
      return false;
    }
  }
  return true;
}

/**
 * Filters curated real words strictly by `learnedKeys`, optionally requiring
 * at least one key from `focusKeys` so newly introduced keys get active practice.
 */
export function filterWordsByKeys(
  wordBank = [],
  learnedKeys = [],
  { focusKeys = [], minLen = 2, maxLen = 12 } = {}
) {
  const focusLower = (focusKeys || []).filter((k) => k.length === 1).map((k) => k.toLowerCase());
  const eligible = [];
  for (const word of wordBank) {
    if (typeof word !== 'string') continue;
    if (word.length < minLen || word.length > maxLen) continue;
    if (!isTextPermittedByKeys(word, learnedKeys)) continue;
    eligible.push(word);
  }

  if (focusLower.length === 0) return Array.from(new Set(eligible));
  const withFocus = eligible.filter((w) => {
    const low = w.toLowerCase();
    return focusLower.some((fk) => low.includes(fk));
  });
  return Array.from(new Set(withFocus.length > 0 ? withFocus : eligible));
}

/**
 * Generates multi-line structured key recognition drills strictly using permitted keys.
 */
export function buildStructuredKeyWarmup(focusKeys = [], learnedKeys = [], variant = 0, wordCount = 16) {
  const cleanFocus = focusKeys.filter((k) => k.length === 1);
  const cleanLearned = learnedKeys.filter((k) => k.length === 1);
  const primary = cleanFocus.length ? cleanFocus : HOME_ROW_ANCHORS;
  const anchors = cleanLearned.filter((k) => ['f', 'j', 'd', 'k', 's', 'l', 'a', ';'].includes(k));
  const partnerPool = cleanLearned.length >= 2 ? cleanLearned : primary;

  const tokens = [];
  for (let i = 0; i < wordCount; i++) {
    const f = primary[(variant + i) % primary.length];
    const p = (anchors.length ? anchors : partnerPool)[(variant + i * 2) % (anchors.length || partnerPool.length)];
    const step = (i + variant) % 4;
    if (step === 0) tokens.push(`${f}${f}${f}`);
    else if (step === 1) tokens.push(`${f}${p}${f}`);
    else if (step === 2) tokens.push(`${p}${f}${p}`);
    else tokens.push(`${f}${p}${f}${p}`);
  }
  return tokens.join(' ');
}

/**
 * Generates realistic multi-group character combination lines (2–4 letter syllables/alternations)
 * using strictly keys in `learnedKeys`.
 */
export function buildCombinationLines(focusKeys = [], learnedKeys = [], variant = 0, lineCount = 4, groupsPerLine = 6) {
  const cleanFocus = focusKeys.filter((k) => k.length === 1);
  const cleanPool = learnedKeys.filter((k) => k.length === 1);
  const primary = cleanFocus.length ? cleanFocus : cleanPool.slice(0, 4);
  const pool = cleanPool.length >= 2 ? cleanPool : HOME_ROW_ANCHORS;

  const lines = [];
  for (let l = 0; l < lineCount; l++) {
    const tokens = [];
    for (let g = 0; g < groupsPerLine; g++) {
      const a = primary[(variant + l + g) % primary.length];
      const b = pool[(variant + l * 3 + g * 2) % pool.length];
      const c = pool[(variant + l + g * 3 + 1) % pool.length];
      if ((l + g) % 3 === 0) tokens.push(`${a}${b}${c}`);
      else if ((l + g) % 3 === 1) tokens.push(`${a}${a}${b}${b}`);
      else tokens.push(`${b}${a}${c}${a}`);
    }
    lines.push(tokens.join(' '));
  }
  return lines.join(' ');
}

/**
 * Selects a varied, non-repetitive sequence of words/phrases/sentences from a pool.
 */
export function pickVariedSequence(pool = [], offset = 0, count = 12) {
  if (!Array.isArray(pool) || pool.length === 0) return '';
  const chosen = [];
  const stride = pool.length > 7 ? 3 : 1;
  for (let i = 0; i < count; i++) {
    const idx = (offset * 5 + i * stride) % pool.length;
    chosen.push(pool[idx]);
  }
  return chosen.join(' ');
}
