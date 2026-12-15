import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ALL_KEYBOARD_KEYS } from '../data/keyboard/keyboardLayout';

const SYMBOL_CHARS = new Set(['!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '-', '=', '[', ']', '\\', ';', "'", ',', '.', '/', '`']);

export function useKeyboardStats(rowFilter = 'all') {
  const { keyboardStats, recordKeyAttempt, resetKeyboardStats } = useApp();

  const filteredEntries = useMemo(() => {
    const allEntries = Object.entries(keyboardStats).map(([key, stat]) => ({
      key,
      ...stat,
    }));

    if (rowFilter === 'all') return allEntries;

    if (rowFilter === 'symbols') {
      return allEntries.filter((e) => SYMBOL_CHARS.has(e.key));
    }

    const rowKeySet = new Set(
      ALL_KEYBOARD_KEYS.filter((k) => k.row === rowFilter && !k.isSpecial).map((k) => k.key)
    );
    return allEntries.filter((e) => rowKeySet.has(e.key));
  }, [keyboardStats, rowFilter]);

  const totals = useMemo(() => {
    const totalAttempts = filteredEntries.reduce((acc, e) => acc + (e.total || 0), 0);
    const totalCorrect = filteredEntries.reduce((acc, e) => acc + (e.correct || 0), 0);
    const totalIncorrect = filteredEntries.reduce((acc, e) => acc + (e.incorrect || 0), 0);
    const overallAccuracy =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 1000) / 10 : 0;

    return {
      practicedKeysCount: filteredEntries.length,
      totalAttempts,
      totalCorrect,
      totalIncorrect,
      overallAccuracy,
    };
  }, [filteredEntries]);

  return {
    keyboardStats,
    filteredEntries,
    totals,
    recordKeyAttempt,
    resetKeyboardStats,
  };
}
