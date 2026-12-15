export function summarizeMistakes(mistakes = []) {
  const charCounts = {};
  const wordCounts = {};

  for (const m of mistakes) {
    if (!m || !m.expected) continue;
    const ch = m.expected;
    charCounts[ch] = (charCounts[ch] || 0) + 1;

    if (m.word && m.word.trim().length >= 2) {
      const cleanWord = m.word.trim();
      wordCounts[cleanWord] = (wordCounts[cleanWord] || 0) + 1;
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

export function buildMistakeReplayPassage(mistakes = []) {
  const { topWords, topCharacters } = summarizeMistakes(mistakes);
  if (topWords.length >= 3) {
    const words = [];
    for (let i = 0; i < 12; i++) {
      words.push(topWords[i % topWords.length].word);
    }
    return words.join(' ');
  }
  if (topCharacters.length > 0) {
    const chars = topCharacters.map((c) => c.char);
    const groups = [];
    for (let i = 0; i < 10; i++) {
      const c = chars[i % chars.length];
      groups.push(`${c}${c} ${c}`);
    }
    return groups.join(' ');
  }
  return '';
}
