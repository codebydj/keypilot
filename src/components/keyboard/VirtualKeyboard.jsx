import { useEffect, useState } from 'react';
import { KEYBOARD_ROWS, findKeyForChar } from '../../data/keyboard/keyboardLayout';
import { getFingerGuidanceForChar } from '../../data/keyboard/fingerMapping';
import { normalizeKeyForStats } from '../../utils/keyboardMetrics';
import { useApp } from '../../context/AppContext';
import { KeyboardKey } from './KeyboardKey';

export function VirtualKeyboard({
  nextChar = null,
  lastAttempt = null,
  showFingerColors = true,
  heatmapMode = false,
  keyboardStats = {},
  selectedKeyId = null,
  onSelectKey = null,
  respectDisplaySetting = false,
}) {
  const { settings } = useApp();
  const [pressedCodes, setPressedCodes] = useState(() => new Set());
  const [flashKeyId, setFlashKeyId] = useState(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(pointer: coarse)');
    setIsTouchDevice(mq.matches);
    const onChange = (e) => setIsTouchDevice(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (!e.code) return;
      setPressedCodes((prev) => {
        if (prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.add(e.code);
        return next;
      });
    };

    const onKeyUp = (e) => {
      if (!e.code) return;
      setPressedCodes((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };

    const clearAll = () => setPressedCodes(new Set());

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
    };
  }, []);

  useEffect(() => {
    if (!lastAttempt?.expectedChar) return undefined;
    const match = findKeyForChar(lastAttempt.expectedChar);
    if (!match) return undefined;
    setFlashKeyId({ id: match.keyObj.id, type: lastAttempt.isCorrect ? 'correct' : 'incorrect' });
    const t = setTimeout(() => setFlashKeyId(null), 180);
    return () => clearTimeout(t);
  }, [lastAttempt]);

  if (respectDisplaySetting) {
    if (settings.showOnScreenKeyboard === 'off') return null;
    if (settings.showOnScreenKeyboard === 'auto' && isTouchDevice) return null;
  }

  const guidance = nextChar ? getFingerGuidanceForChar(nextChar) : null;
  const targetKeyId = guidance?.keyObj?.id || null;
  const shiftKeyId = guidance?.shiftKeyId || null;

  const wrapperVisibility =
    respectDisplaySetting && settings.showOnScreenKeyboard === 'auto'
      ? 'hidden md:block'
      : '';

  return (
    <div
      className={`${wrapperVisibility} rounded-2xl border p-2.5 sm:p-3.5 overflow-x-auto`}
      style={{
        backgroundColor: 'var(--kp-bg-subtle)',
        borderColor: 'var(--kp-border)',
      }}
      aria-label="Interactive QWERTY keyboard"
    >
      <div className="min-w-[520px] md:min-w-0 w-full space-y-1.5">
        {KEYBOARD_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex items-center gap-1 sm:gap-1.5">
            {row.map((keyObj) => {
              const norm = normalizeKeyForStats(keyObj.key);
              const stat =
                (norm && keyboardStats[norm]) ||
                (keyObj.shiftChar && keyboardStats[keyObj.shiftChar]) ||
                null;

              const feedback =
                flashKeyId && flashKeyId.id === keyObj.id ? flashKeyId.type : null;

              return (
                <KeyboardKey
                  key={keyObj.id}
                  keyObj={keyObj}
                  isTarget={!heatmapMode && targetKeyId === keyObj.id}
                  isShiftTarget={!heatmapMode && shiftKeyId === keyObj.id}
                  isPressed={pressedCodes.has(keyObj.id)}
                  feedback={feedback}
                  showFingerColors={showFingerColors}
                  heatmapMode={heatmapMode}
                  stat={stat}
                  isSelected={selectedKeyId === keyObj.id}
                  onSelectKey={onSelectKey}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
