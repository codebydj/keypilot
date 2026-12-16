function isAllowedToken(text, allowedSet) {
  if (!allowedSet || allowedSet.size === 0) return true;
  for (const ch of String(text || '')) {
    if (ch === ' ') continue;
    const lower = ch.toLowerCase();
    if (!allowedSet.has(ch) && !allowedSet.has(lower)) {
      return false;
    }
  }
  return true;
}

export function normalizeAllowedKeysSet(allowedKeys = null) {
  if (!Array.isArray(allowedKeys) || allowedKeys.length === 0) return null;
  const set = new Set();
  for (const raw of allowedKeys) {
    if (!raw) continue;
    const str = String(raw);
    if (str === 'Space') set.add(' ');
    else if (str === 'Tab') set.add('\t');
    else if (str.length === 1) {
      set.add(str);
      set.add(str.toLowerCase());
    }
  }
  return set.size > 0 ? set : null;
}

export function filterMistakesToLearnedKeys(mistakes = [], allowedKeys = null) {
  const allowedSet = normalizeAllowedKeysSet(allowedKeys);
  if (!allowedSet) return Array.isArray(mistakes) ? mistakes : [];

  return (mistakes || []).filter((m) => {
    if (!m || !m.expected) return false;
    const ch = String(m.expected);
    return allowedSet.has(ch) || allowedSet.has(ch.toLowerCase());
  });
}

export function summarizeMistakes(mistakes = [], { allowedKeys = null } = {}) {
  const allowedSet = normalizeAllowedKeysSet(allowedKeys);
  const charCounts = {};
  const wordCounts = {};

  for (const m of mistakes) {
    if (!m || !m.expected) continue;
    const ch = m.expected;
    if (allowedSet && !allowedSet.has(ch) && !allowedSet.has(ch.toLowerCase())) {
      continue;
    }
    charCounts[ch] = (charCounts[ch] || 0) + 1;

    if (m.word && m.word.trim().length >= 2) {
      const cleanWord = m.word.trim();
      if (!allowedSet || isAllowedToken(cleanWord, allowedSet)) {
        wordCounts[cleanWord] = (wordCounts[cleanWord] || 0) + 1;
      }
    }
  }

  const topCharacters = Object.entries(charCounts)
    .map(([char, count]) => ({ char, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const topWords = Object.entries(wordCounts)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    totalCaptured: mistakes.length,
    topCharacters,
    topWords,
  };
}

export function buildMistakeReplayPassage(mistakes = [], { allowedKeys = null } = {}) {
  const { topWords, topCharacters } = summarizeMistakes(mistakes, { allowedKeys });
  if (topWords.length >= 3) {
    const words = [];
    for (let i = 0; i < 12; i++) {
      words.push(topWords[i % topWords.length].word);
    }
    return words.join(' ');
  }
  if (topCharacters.length > 0) {
    const allowedSet = normalizeAllowedKeysSet(allowedKeys);
    const hasSpace = !allowedSet || allowedSet.has(' ');
    const chars = topCharacters.map((c) => c.char).filter((c) => c !== '\t' && c !== '\n');
    if (chars.length === 0) return '';
    const groups = [];
    for (let i = 0; i < 10; i++) {
      const c = chars[i % chars.length];
      groups.push(c === ' ' ? c : `${c}${c}${hasSpace ? ` ${c}` : c}`);
    }
    return groups.join(hasSpace ? ' ' : '');
  }
  return '';
}
