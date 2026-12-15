export const KEYBOARD_ROWS = [
  // Row 1: Number Row
  [
    { id: 'Backquote', key: '`', label: '`', shiftChar: '~', row: 'number', width: 1 },
    { id: 'Digit1', key: '1', label: '1', shiftChar: '!', row: 'number', width: 1 },
    { id: 'Digit2', key: '2', label: '2', shiftChar: '@', row: 'number', width: 1 },
    { id: 'Digit3', key: '3', label: '3', shiftChar: '#', row: 'number', width: 1 },
    { id: 'Digit4', key: '4', label: '4', shiftChar: '$', row: 'number', width: 1 },
    { id: 'Digit5', key: '5', label: '5', shiftChar: '%', row: 'number', width: 1 },
    { id: 'Digit6', key: '6', label: '6', shiftChar: '^', row: 'number', width: 1 },
    { id: 'Digit7', key: '7', label: '7', shiftChar: '&', row: 'number', width: 1 },
    { id: 'Digit8', key: '8', label: '8', shiftChar: '*', row: 'number', width: 1 },
    { id: 'Digit9', key: '9', label: '9', shiftChar: '(', row: 'number', width: 1 },
    { id: 'Digit0', key: '0', label: '0', shiftChar: ')', row: 'number', width: 1 },
    { id: 'Minus', key: '-', label: '-', shiftChar: '_', row: 'number', width: 1 },
    { id: 'Equal', key: '=', label: '=', shiftChar: '+', row: 'number', width: 1 },
    { id: 'Backspace', key: 'Backspace', label: 'Backspace', row: 'number', width: 2, isSpecial: true },
  ],
  // Row 2: Top Row
  [
    { id: 'Tab', key: 'Tab', label: 'Tab', row: 'top', width: 1.5, isSpecial: true },
    { id: 'KeyQ', key: 'q', label: 'Q', shiftChar: 'Q', row: 'top', width: 1 },
    { id: 'KeyW', key: 'w', label: 'W', shiftChar: 'W', row: 'top', width: 1 },
    { id: 'KeyE', key: 'e', label: 'E', shiftChar: 'E', row: 'top', width: 1 },
    { id: 'KeyR', key: 'r', label: 'R', shiftChar: 'R', row: 'top', width: 1 },
    { id: 'KeyT', key: 't', label: 'T', shiftChar: 'T', row: 'top', width: 1 },
    { id: 'KeyY', key: 'y', label: 'Y', shiftChar: 'Y', row: 'top', width: 1 },
    { id: 'KeyU', key: 'u', label: 'U', shiftChar: 'U', row: 'top', width: 1 },
    { id: 'KeyI', key: 'i', label: 'I', shiftChar: 'I', row: 'top', width: 1 },
    { id: 'KeyO', key: 'o', label: 'O', shiftChar: 'O', row: 'top', width: 1 },
    { id: 'KeyP', key: 'p', label: 'P', shiftChar: 'P', row: 'top', width: 1 },
    { id: 'BracketLeft', key: '[', label: '[', shiftChar: '{', row: 'top', width: 1 },
    { id: 'BracketRight', key: ']', label: ']', shiftChar: '}', row: 'top', width: 1 },
    { id: 'Backslash', key: '\\', label: '\\', shiftChar: '|', row: 'top', width: 1.5 },
  ],
  // Row 3: Home Row
  [
    { id: 'CapsLock', key: 'CapsLock', label: 'Caps', row: 'home', width: 1.75, isSpecial: true },
    { id: 'KeyA', key: 'a', label: 'A', shiftChar: 'A', row: 'home', width: 1, isHomeAnchor: true },
    { id: 'KeyS', key: 's', label: 'S', shiftChar: 'S', row: 'home', width: 1, isHomeAnchor: true },
    { id: 'KeyD', key: 'd', label: 'D', shiftChar: 'D', row: 'home', width: 1, isHomeAnchor: true },
    { id: 'KeyF', key: 'f', label: 'F', shiftChar: 'F', row: 'home', width: 1, isHomeAnchor: true, hasBump: true },
    { id: 'KeyG', key: 'g', label: 'G', shiftChar: 'G', row: 'home', width: 1 },
    { id: 'KeyH', key: 'h', label: 'H', shiftChar: 'H', row: 'home', width: 1 },
    { id: 'KeyJ', key: 'j', label: 'J', shiftChar: 'J', row: 'home', width: 1, isHomeAnchor: true, hasBump: true },
    { id: 'KeyK', key: 'k', label: 'K', shiftChar: 'K', row: 'home', width: 1, isHomeAnchor: true },
    { id: 'KeyL', key: 'l', label: 'L', shiftChar: 'L', row: 'home', width: 1, isHomeAnchor: true },
    { id: 'Semicolon', key: ';', label: ';', shiftChar: ':', row: 'home', width: 1, isHomeAnchor: true },
    { id: 'Quote', key: "'", label: "'", shiftChar: '"', row: 'home', width: 1 },
    { id: 'Enter', key: 'Enter', label: 'Enter', row: 'home', width: 2.25, isSpecial: true },
  ],
  // Row 4: Bottom Row
  [
    { id: 'ShiftLeft', key: 'ShiftLeft', label: 'Shift', row: 'bottom', width: 2.25, isSpecial: true },
    { id: 'KeyZ', key: 'z', label: 'Z', shiftChar: 'Z', row: 'bottom', width: 1 },
    { id: 'KeyX', key: 'x', label: 'X', shiftChar: 'X', row: 'bottom', width: 1 },
    { id: 'KeyC', key: 'c', label: 'C', shiftChar: 'C', row: 'bottom', width: 1 },
    { id: 'KeyV', key: 'v', label: 'V', shiftChar: 'V', row: 'bottom', width: 1 },
    { id: 'KeyB', key: 'b', label: 'B', shiftChar: 'B', row: 'bottom', width: 1 },
    { id: 'KeyN', key: 'n', label: 'N', shiftChar: 'N', row: 'bottom', width: 1 },
    { id: 'KeyM', key: 'm', label: 'M', shiftChar: 'M', row: 'bottom', width: 1 },
    { id: 'Comma', key: ',', label: ',', shiftChar: '<', row: 'bottom', width: 1 },
    { id: 'Period', key: '.', label: '.', shiftChar: '>', row: 'bottom', width: 1 },
    { id: 'Slash', key: '/', label: '/', shiftChar: '?', row: 'bottom', width: 1 },
    { id: 'ShiftRight', key: 'ShiftRight', label: 'Shift', row: 'bottom', width: 2.75, isSpecial: true },
  ],
  // Row 5: Modifier & Space Row
  [
    { id: 'ControlLeft', key: 'ControlLeft', label: 'Ctrl', row: 'space', width: 1.5, isSpecial: true },
    { id: 'AltLeft', key: 'AltLeft', label: 'Alt', row: 'space', width: 1.25, isSpecial: true },
    { id: 'Space', key: ' ', label: 'Space', row: 'space', width: 7.5 },
    { id: 'AltRight', key: 'AltRight', label: 'Alt', row: 'space', width: 1.25, isSpecial: true },
    { id: 'ControlRight', key: 'ControlRight', label: 'Ctrl', row: 'space', width: 1.5, isSpecial: true },
  ],
];

export const ALL_KEYBOARD_KEYS = KEYBOARD_ROWS.flat();

export function findKeyForChar(char) {
  if (char === undefined || char === null) return null;
  for (const keyObj of ALL_KEYBOARD_KEYS) {
    if (keyObj.isSpecial) continue;
    if (keyObj.key === char) {
      return { keyObj, requiresShift: false };
    }
    if (keyObj.shiftChar === char) {
      return { keyObj, requiresShift: true };
    }
  }
  return null;
}
