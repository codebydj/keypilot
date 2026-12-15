/**
 * Pure single-sequence typing step evaluator used by useTypingEngine.
 * When stopOnError is false, behavior matches Phase 1–5 character advancing verbatim.
 * When stopOnError is true, wrong attempts increment incorrectKeystrokes without advancing nextTyped.
 */
export function applySequenceToState({
  seq,
  passageText,
  typedText,
  correctKeystrokes,
  incorrectKeystrokes,
  stopOnError = false,
}) {
  let nextTyped = typedText;
  let nextCorrectKeys = correctKeystrokes;
  let nextIncorrectKeys = incorrectKeystrokes;
  const events = [];

  for (let i = 0; i < seq.length; i++) {
    if (nextTyped.length >= passageText.length) break;
    const char = seq[i];
    const pos = nextTyped.length;
    const expected = passageText[pos];
    const isCorrect = char === expected;

    if (!stopOnError || isCorrect) {
      nextTyped += char;
    }

    if (isCorrect) {
      nextCorrectKeys += 1;
    } else {
      nextIncorrectKeys += 1;
    }

    events.push({
      seqIndex: i,
      expected,
      typedChar: char,
      isCorrect,
      position: pos,
    });
  }

  return {
    nextTyped,
    nextCorrectKeys,
    nextIncorrectKeys,
    events,
    completed: nextTyped.length >= passageText.length,
  };
}
