import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { calculateTypingMetrics } from '../utils/typingMetrics';
import { effectsBus } from '../components/effects/effectsBus';

const COMBO_MILESTONES = new Set([10, 25, 50, 100]);

export const DURATION_OPTIONS = [
  { id: 15, label: '15s', seconds: 15 },
  { id: 30, label: '30s', seconds: 30 },
  { id: 60, label: '60s', seconds: 60 },
  { id: 120, label: '120s', seconds: 120 },
  { id: 'passage', label: 'Passage', seconds: 0 },
];

export function useTypingEngine({
  passageText,
  modeSeconds = 30,
  onComplete,
  onKeyAttempt,
  codeMode = false,
  tabSize = 2,
  autoIndent = true,
}) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'running' | 'paused' | 'completed'
  const [typedText, setTypedText] = useState('');
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [incorrectKeystrokes, setIncorrectKeystrokes] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const accumulatedMsRef = useRef(0);
  const lastStartMsRef = useRef(null);
  const completedRef = useRef(false);
  const usedBackspaceRef = useRef(false);
  const comboRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  const onKeyAttemptRef = useRef(onKeyAttempt);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onKeyAttemptRef.current = onKeyAttempt;
  }, [onKeyAttempt]);

  const finishTest = useCallback(
    (finalTyped, finalCorrectKeys, finalIncorrectKeys, finalElapsedSeconds) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setStatus('completed');

      const correctChars = finalTyped
        .split('')
        .filter((ch, idx) => ch === passageText[idx]).length;

      const metrics = calculateTypingMetrics({
        correctChars,
        correctKeystrokes: finalCorrectKeys,
        incorrectKeystrokes: finalIncorrectKeys,
        elapsedSeconds: Math.max(0.5, finalElapsedSeconds),
      });

      if (onCompleteRef.current) {
        onCompleteRef.current({
          ...metrics,
          mode: modeSeconds > 0 ? `${modeSeconds}s` : 'passage',
          targetSeconds: modeSeconds,
          passageLength: passageText.length,
          completedPassage: finalTyped.length >= passageText.length,
          usedBackspace: usedBackspaceRef.current,
          typedSecretCallsign: finalTyped.toLowerCase().includes('keypilot'),
        });
      }
    },
    [passageText, modeSeconds]
  );

  const reset = useCallback(() => {
    accumulatedMsRef.current = 0;
    lastStartMsRef.current = null;
    completedRef.current = false;
    usedBackspaceRef.current = false;
    comboRef.current = 0;
    setStatus('idle');
    setTypedText('');
    setCorrectKeystrokes(0);
    setIncorrectKeystrokes(0);
    setElapsedSeconds(0);
  }, []);

  // Reset when passage or mode changes
  useEffect(() => {
    reset();
  }, [passageText, modeSeconds, reset]);

  const pause = useCallback(() => {
    if (status !== 'running') return;
    if (lastStartMsRef.current !== null) {
      accumulatedMsRef.current += performance.now() - lastStartMsRef.current;
      lastStartMsRef.current = null;
    }
    setElapsedSeconds(accumulatedMsRef.current / 1000);
    setStatus('paused');
  }, [status]);

  const resume = useCallback(() => {
    if (status !== 'paused') return;
    lastStartMsRef.current = performance.now();
    setStatus('running');
  }, [status]);

  // High-resolution timer loop while running
  useEffect(() => {
    if (status !== 'running') return undefined;

    if (lastStartMsRef.current === null) {
      lastStartMsRef.current = performance.now();
    }

    const interval = setInterval(() => {
      const totalMs =
        accumulatedMsRef.current + (performance.now() - lastStartMsRef.current);
      const secs = Math.max(0, totalMs / 1000);

      if (modeSeconds > 0 && secs >= modeSeconds) {
        setElapsedSeconds(modeSeconds);
        finishTest(typedText, correctKeystrokes, incorrectKeystrokes, modeSeconds);
      } else {
        setElapsedSeconds(secs);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    status,
    modeSeconds,
    typedText,
    correctKeystrokes,
    incorrectKeystrokes,
    finishTest,
  ]);

  const processSequence = useCallback(
    (seq) => {
      if (!seq || status === 'completed' || status === 'paused') return;
      if (typedText.length >= passageText.length) return;

      let currentElapsed = elapsedSeconds;
      if (status === 'idle') {
        accumulatedMsRef.current = 0;
        lastStartMsRef.current = performance.now();
        setStatus('running');
        currentElapsed = 0.1;
      } else if (lastStartMsRef.current !== null) {
        currentElapsed =
          (accumulatedMsRef.current + (performance.now() - lastStartMsRef.current)) /
          1000;
      }

      let nextTyped = typedText;
      let nextCorrectKeys = correctKeystrokes;
      let nextIncorrectKeys = incorrectKeystrokes;

      for (let i = 0; i < seq.length; i++) {
        if (nextTyped.length >= passageText.length) break;
        const char = seq[i];
        const pos = nextTyped.length;
        const expected = passageText[pos];
        const isCorrect = char === expected;

        if (isCorrect) {
          comboRef.current += 1;
          if (COMBO_MILESTONES.has(comboRef.current)) {
            effectsBus.emit({ type: 'combo', combo: comboRef.current });
          }
        } else {
          comboRef.current = 0;
          effectsBus.emit({ type: 'error' });
        }

        if (onKeyAttemptRef.current) {
          let word = '';
          if (!isCorrect) {
            let start = pos;
            while (start > 0 && passageText[start - 1] !== ' ' && passageText[start - 1] !== '\n') start -= 1;
            let end = pos;
            while (end < passageText.length && passageText[end] !== ' ' && passageText[end] !== '\n') end += 1;
            word = passageText.slice(start, end);
          }
          onKeyAttemptRef.current({ expectedChar: expected, typedChar: char, isCorrect, position: pos, word });
        }

        nextTyped += char;
        nextCorrectKeys += isCorrect ? 1 : 0;
        nextIncorrectKeys += isCorrect ? 0 : 1;
      }

      setTypedText(nextTyped);
      setCorrectKeystrokes(nextCorrectKeys);
      setIncorrectKeystrokes(nextIncorrectKeys);

      if (nextTyped.length >= passageText.length) {
        const finalSecs = Math.max(0.5, currentElapsed);
        setElapsedSeconds(finalSecs);
        finishTest(nextTyped, nextCorrectKeys, nextIncorrectKeys, finalSecs);
      }
    },
    [
      status,
      typedText,
      passageText,
      elapsedSeconds,
      correctKeystrokes,
      incorrectKeystrokes,
      finishTest,
    ]
  );

  const processCharacter = useCallback(
    (char) => processSequence(char),
    [processSequence]
  );

  const processBackspace = useCallback(() => {
    if (status !== 'running' && status !== 'idle') return;
    if (typedText.length === 0) return;
    usedBackspaceRef.current = true;
    setTypedText((prev) => prev.slice(0, -1));
  }, [status, typedText.length]);

  const handleKeyDown = useCallback(
    (event) => {
      if (status === 'completed') return;

      // Ignore unsupported modifier combinations (Ctrl, Cmd/Meta, Alt)
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      // Allow Shift alone without starting or recording errors
      if (event.key === 'Shift' || event.key === 'CapsLock') {
        return;
      }

      if (event.key === 'Tab') {
        if (!codeMode) return;
        event.preventDefault();
        if (status === 'paused') return;
        const pos = typedText.length;
        const expected = passageText[pos];
        if (expected === '\t') {
          processSequence('\t');
        } else if (expected === ' ') {
          let spaceCount = 0;
          while (spaceCount < tabSize && passageText[pos + spaceCount] === ' ') {
            spaceCount += 1;
          }
          processSequence(' '.repeat(Math.max(1, spaceCount)));
        } else {
          processSequence(' ');
        }
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        if (status === 'running') pause();
        else if (status === 'paused') resume();
        return;
      }

      if (status === 'paused') return;

      if (event.key === 'Backspace') {
        event.preventDefault();
        processBackspace();
        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        const pos = typedText.length;
        const expected = passageText[pos];
        if (expected === '\n') {
          let seq = '\n';
          if (codeMode && autoIndent) {
            let i = pos + 1;
            while (i < passageText.length && passageText[i] === ' ') {
              seq += ' ';
              i += 1;
            }
          }
          processSequence(seq);
        } else if (expected === ' ') {
          processSequence(' ');
        }
        return;
      }

      // Single printable character
      if (event.key.length === 1) {
        event.preventDefault();
        processCharacter(event.key);
      }
    },
    [
      status,
      codeMode,
      tabSize,
      autoIndent,
      passageText,
      typedText.length,
      pause,
      resume,
      processBackspace,
      processCharacter,
      processSequence,
    ]
  );

  const liveMetrics = useMemo(() => {
    const correctChars = typedText
      .split('')
      .filter((ch, idx) => ch === passageText[idx]).length;

    return calculateTypingMetrics({
      correctChars,
      correctKeystrokes,
      incorrectKeystrokes,
      elapsedSeconds,
    });
  }, [typedText, passageText, correctKeystrokes, incorrectKeystrokes, elapsedSeconds]);

  const remainingSeconds =
    modeSeconds > 0 ? Math.max(0, Math.ceil(modeSeconds - elapsedSeconds)) : null;

  return {
    status,
    typedText,
    elapsedSeconds,
    remainingSeconds,
    liveMetrics,
    handleKeyDown,
    processCharacter,
    processBackspace,
    pause,
    resume,
    reset,
  };
}
