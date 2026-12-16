import { KEYBOARD_ROWS, findKeyForChar } from './keyboardLayout.js';

export const FINGERS = {
  'left-pinky': {
    id: 'left-pinky',
    hand: 'left',
    finger: 'Little',
    label: 'Left Little Finger',
    shortLabel: 'L. Pinky',
    color: '#ec4899', // pink-500
    bgTint: 'rgba(236, 72, 153, 0.16)',
    homeKey: 'a',
  },
  'left-ring': {
    id: 'left-ring',
    hand: 'left',
    finger: 'Ring',
    label: 'Left Ring Finger',
    shortLabel: 'L. Ring',
    color: '#a855f7', // purple-500
    bgTint: 'rgba(168, 85, 247, 0.16)',
    homeKey: 's',
  },
  'left-middle': {
    id: 'left-middle',
    hand: 'left',
    finger: 'Middle',
    label: 'Left Middle Finger',
    shortLabel: 'L. Middle',
    color: '#3b82f6', // blue-500
    bgTint: 'rgba(59, 130, 246, 0.16)',
    homeKey: 'd',
  },
  'left-index': {
    id: 'left-index',
    hand: 'left',
    finger: 'Index',
    label: 'Left Index Finger',
    shortLabel: 'L. Index',
    color: '#10b981', // emerald-500
    bgTint: 'rgba(16, 185, 129, 0.16)',
    homeKey: 'f',
  },
  'left-thumb': {
    id: 'left-thumb',
    hand: 'left',
    finger: 'Thumb',
    label: 'Thumb',
    shortLabel: 'Thumb',
    color: '#6366f1', // indigo-500
    bgTint: 'rgba(99, 102, 241, 0.16)',
    homeKey: ' ',
  },
  'right-thumb': {
    id: 'right-thumb',
    hand: 'right',
    finger: 'Thumb',
    label: 'Thumb',
    shortLabel: 'Thumb',
    color: '#6366f1',
    bgTint: 'rgba(99, 102, 241, 0.16)',
    homeKey: ' ',
  },
  'right-index': {
    id: 'right-index',
    hand: 'right',
    finger: 'Index',
    label: 'Right Index Finger',
    shortLabel: 'R. Index',
    color: '#14b8a6', // teal-500
    bgTint: 'rgba(20, 184, 166, 0.16)',
    homeKey: 'j',
  },
  'right-middle': {
    id: 'right-middle',
    hand: 'right',
    finger: 'Middle',
    label: 'Right Middle Finger',
    shortLabel: 'R. Middle',
    color: '#0ea5e9', // sky-500
    bgTint: 'rgba(14, 165, 233, 0.16)',
    homeKey: 'k',
  },
  'right-ring': {
    id: 'right-ring',
    hand: 'right',
    finger: 'Ring',
    label: 'Right Ring Finger',
    shortLabel: 'R. Ring',
    color: '#8b5cf6', // violet-500
    bgTint: 'rgba(139, 92, 246, 0.16)',
    homeKey: 'l',
  },
  'right-pinky': {
    id: 'right-pinky',
    hand: 'right',
    finger: 'Little',
    label: 'Right Little Finger',
    shortLabel: 'R. Pinky',
    color: '#f43f5e', // rose-500
    bgTint: 'rgba(244, 63, 94, 0.16)',
    homeKey: ';',
  },
};

export const KEY_TO_FINGER = {
  // Left pinky
  '`': 'left-pinky',
  '~': 'left-pinky',
  '1': 'left-pinky',
  '!': 'left-pinky',
  q: 'left-pinky',
  a: 'left-pinky',
  z: 'left-pinky',
  Tab: 'left-pinky',
  CapsLock: 'left-pinky',
  ShiftLeft: 'left-pinky',
  ControlLeft: 'left-pinky',

  // Left ring
  '2': 'left-ring',
  '@': 'left-ring',
  w: 'left-ring',
  s: 'left-ring',
  x: 'left-ring',

  // Left middle
  '3': 'left-middle',
  '#': 'left-middle',
  e: 'left-middle',
  d: 'left-middle',
  c: 'left-middle',

  // Left index
  '4': 'left-index',
  '$': 'left-index',
  '5': 'left-index',
  '%': 'left-index',
  r: 'left-index',
  t: 'left-index',
  f: 'left-index',
  g: 'left-index',
  v: 'left-index',
  b: 'left-index',

  // Thumbs
  ' ': 'right-thumb',
  AltLeft: 'left-thumb',
  AltRight: 'right-thumb',

  // Right index
  '6': 'right-index',
  '^': 'right-index',
  '7': 'right-index',
  '&': 'right-index',
  y: 'right-index',
  u: 'right-index',
  h: 'right-index',
  j: 'right-index',
  n: 'right-index',
  m: 'right-index',

  // Right middle
  '8': 'right-middle',
  '*': 'right-middle',
  i: 'right-middle',
  k: 'right-middle',
  ',': 'right-middle',
  '<': 'right-middle',

  // Right ring
  '9': 'right-ring',
  '(': 'right-ring',
  o: 'right-ring',
  l: 'right-ring',
  '.': 'right-ring',
  '>': 'right-ring',

  // Right pinky
  '0': 'right-pinky',
  ')': 'right-pinky',
  '-': 'right-pinky',
  _: 'right-pinky',
  '=': 'right-pinky',
  '+': 'right-pinky',
  p: 'right-pinky',
  '[': 'right-pinky',
  '{': 'right-pinky',
  ']': 'right-pinky',
  '}': 'right-pinky',
  '\\': 'right-pinky',
  '|': 'right-pinky',
  ';': 'right-pinky',
  ':': 'right-pinky',
  "'": 'right-pinky',
  '"': 'right-pinky',
  '/': 'right-pinky',
  '?': 'right-pinky',
  Backspace: 'right-pinky',
  Enter: 'right-pinky',
  ShiftRight: 'right-pinky',
  ControlRight: 'right-pinky',
};

export function getFingerForKey(baseKey) {
  const fingerId = KEY_TO_FINGER[baseKey];
  return fingerId ? FINGERS[fingerId] : null;
}

function resolveRowMovement(keyId, requiresShift, finger) {
  if (!keyId) return 'Home Row';
  const rowIndex = KEYBOARD_ROWS.findIndex((row) => row.some((k) => k.id === keyId));
  let base = 'Home Row';
  if (keyId === 'Space') base = 'Thumb Tap';
  else if (rowIndex === 0) base = 'Number Row ↑↑';
  else if (rowIndex === 1) base = 'Reach Up ↑';
  else if (rowIndex === 3) base = 'Reach Down ↓';
  else if (finger && keyId.toLowerCase() !== `key${finger.homeKey.toLowerCase()}` && finger.homeKey !== ' ') {
    base = 'Side Reach ↔';
  }
  return requiresShift ? `Shift + ${base}` : base;
}

export function getFingerGuidanceForChar(char) {
  if (!char) return null;

  if (char === '\n') {
    const finger = getFingerForKey('Enter');
    return {
      keyObj: { id: 'Enter', key: 'Enter', label: 'Enter', row: 'home' },
      finger,
      requiresShift: false,
      shiftKeyId: null,
      movement: 'Reach Right →',
      instruction: `Press Enter with your ${finger.label.toLowerCase()}`,
    };
  }

  if (char === '\t') {
    const finger = getFingerForKey('Tab');
    return {
      keyObj: { id: 'Tab', key: 'Tab', label: 'Tab', row: 'top' },
      finger,
      requiresShift: false,
      shiftKeyId: null,
      movement: 'Reach Left ←',
      instruction: `Press Tab with your ${finger.label.toLowerCase()}`,
    };
  }

  const match = findKeyForChar(char);
  if (!match) return null;

  const { keyObj, requiresShift } = match;
  const finger = getFingerForKey(keyObj.key);
  if (!finger) return null;

  const shiftKeyId =
    requiresShift && finger.hand === 'left'
      ? 'ShiftRight'
      : requiresShift
      ? 'ShiftLeft'
      : null;

  const shiftHandLabel = finger.hand === 'left' ? 'Right Shift' : 'Left Shift';
  const movement = resolveRowMovement(keyObj.id, requiresShift, finger);

  let instruction =
    keyObj.key === ' '
      ? 'Press Space with your thumb'
      : `Use your ${finger.label.toLowerCase()}`;

  if (requiresShift) {
    instruction = `Hold ${shiftHandLabel} + press "${char}" (${keyObj.label}) with your ${finger.label.toLowerCase()}`;
  }

  return {
    keyObj,
    finger,
    requiresShift,
    shiftKeyId,
    shiftHandLabel: requiresShift ? shiftHandLabel : null,
    movement,
    instruction,
  };
}

export function getSymbolComboGuide(symbol) {
  if (!symbol || typeof symbol !== 'string') return null;
  const chars = symbol.split('');
  const primary = chars[0];
  const g = getFingerGuidanceForChar(primary);
  if (!g) return null;
  const combo = g.requiresShift
    ? `${g.shiftHandLabel} + ${g.keyObj.label}`
    : g.keyObj.label;
  return {
    symbol,
    combo,
    requiresShift: g.requiresShift,
    shiftHandLabel: g.shiftHandLabel,
    fingerLabel: g.finger.shortLabel,
    fingerColor: g.finger.color,
    instruction: g.instruction,
  };
}
