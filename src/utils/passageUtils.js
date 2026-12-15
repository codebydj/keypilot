export const LONG_PASSAGE_WARNING_CHARS = 3000;

export function computePassageDifficulty(text = '', type = 'prose') {
  if (!text) return 'Beginner';
  const len = text.length;
  const specialMatches = text.match(/[^a-zA-Z0-9\s.,]/g) || [];
  const upperMatches = text.match(/[A-Z]/g) || [];
  const specialRatio = specialMatches.length / Math.max(1, len);
  const upperRatio = upperMatches.length / Math.max(1, len);

  if (type === 'code' || specialRatio > 0.08 || len > 700) return 'Advanced';
  if (specialRatio > 0.025 || upperRatio > 0.08 || len > 260) return 'Intermediate';
  return 'Beginner';
}

export function normalizePassageText(
  rawText = '',
  {
    smartQuotes = true,
    stripTrailingSpaces = true,
    collapseWhitespace = false,
    preserveIndentation = false,
    tabSize = 2,
  } = {}
) {
  let text = String(rawText).replace(/\r\n?/g, '\n');

  if (smartQuotes) {
    text = text
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2026/g, '...');
  }

  if (preserveIndentation) {
    const spaces = ' '.repeat(tabSize);
    text = text.replace(/\t/g, spaces);
  }

  if (stripTrailingSpaces) {
    text = text
      .split('\n')
      .map((line) => line.replace(/[ \t]+$/g, ''))
      .join('\n');
  }

  if (collapseWhitespace && !preserveIndentation) {
    text = text.replace(/\s+/g, ' ').trim();
  } else {
    text = text.replace(/\n{3,}/g, '\n\n').trim();
  }

  return text;
}

export function splitPassageIntoChunks(text = '', maxChars = 750) {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const words = clean.split(/(\s+)/);
  const chunks = [];
  let current = '';

  for (const part of words) {
    if (current.length + part.length > maxChars && current.trim().length > 0) {
      chunks.push(current.trim());
      current = part.trimStart();
    } else {
      current += part;
    }
  }
  if (current.trim().length > 0) {
    chunks.push(current.trim());
  }
  return chunks;
}

export function estimateTypingSeconds(charCountOrText = 0, avgWpm = 40) {
  const charCount =
    typeof charCountOrText === 'string' ? charCountOrText.length : Number(charCountOrText) || 0;
  if (charCount <= 0) return 0;
  const effectiveWpm = Math.max(15, avgWpm || 40);
  const charsPerSecond = (effectiveWpm * 5) / 60;
  return Math.max(1, Math.round(charCount / charsPerSecond));
}
