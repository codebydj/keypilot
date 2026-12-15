import { KEY_TO_FINGER } from './fingerMapping.js';

export const PRACTICE_MODES = [
  {
    id: 'full',
    label: 'Full Keyboard',
    description: 'All letters, numbers, and common punctuation.',
    keys: 'asdfghjkl;qwertyuiopzxcvbnm1234567890,.'.split(''),
  },
  {
    id: 'home',
    label: 'Home Row',
    description: 'Anchor keys: A S D F G H J K L ;',
    keys: ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  },
  {
    id: 'top',
    label: 'Top Row',
    description: 'Upper reach: Q W E R T Y U I O P',
    keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  },
  {
    id: 'bottom',
    label: 'Bottom Row',
    description: 'Lower curl: Z X C V B N M , . /',
    keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
  },
  {
    id: 'number',
    label: 'Number Row',
    description: 'Digits: 1 2 3 4 5 6 7 8 9 0',
    keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  },
  {
    id: 'symbols',
    label: 'Symbols',
    description: 'Shifted symbols: ! @ # $ % ^ & * ( )',
    keys: ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'],
  },
  {
    id: 'left-hand',
    label: 'Left Hand',
    description: 'All left-hand keys (Q–T, A–G, Z–B, 1–5)',
    keys: ['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g', 'z', 'x', 'c', 'v', 'b', '1', '2', '3', '4', '5'],
  },
  {
    id: 'right-hand',
    label: 'Right Hand',
    description: 'All right-hand keys (Y–P, H–;, N–/, 6–0)',
    keys: ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', ';', 'n', 'm', ',', '.', '/', '6', '7', '8', '9', '0'],
  },
];

export const FINGER_PRACTICE_OPTIONS = [
  { id: 'left-pinky', label: 'L. Little' },
  { id: 'left-ring', label: 'L. Ring' },
  { id: 'left-middle', label: 'L. Middle' },
  { id: 'left-index', label: 'L. Index' },
  { id: 'right-index', label: 'R. Index' },
  { id: 'right-middle', label: 'R. Middle' },
  { id: 'right-ring', label: 'R. Ring' },
  { id: 'right-pinky', label: 'R. Little' },
];

export function getKeysForFinger(fingerId) {
  return Object.entries(KEY_TO_FINGER)
    .filter(([, fId]) => fId === fingerId)
    .map(([k]) => k)
    .filter((k) => k.length === 1 && k !== ' ');
}

export function generateKeyboardExercise({ modeId = 'home', fingerId = null, wordCount = 10 }) {
  let pool = [];
  let title = 'Home Row Drill';

  if (fingerId) {
    pool = getKeysForFinger(fingerId);
    const fingerOpt = FINGER_PRACTICE_OPTIONS.find((f) => f.id === fingerId);
    title = `${fingerOpt?.label || 'Finger'} Drill`;
  } else {
    const mode = PRACTICE_MODES.find((m) => m.id === modeId) || PRACTICE_MODES[1];
    pool = mode.keys;
    title = `${mode.label} Drill`;
  }

  if (!pool.length) {
    pool = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
  }

  const groups = [];
  for (let i = 0; i < wordCount; i++) {
    const len = 3 + (i % 3); // 3 to 5 chars per group
    let group = '';
    for (let j = 0; j < len; j++) {
      const idx = Math.floor(Math.random() * pool.length);
      group += pool[idx];
    }
    groups.push(group);
  }

  return {
    title,
    keys: pool,
    text: groups.join(' '),
  };
}
