import { useEffect, useRef, useState } from 'react';
import { KEYBOARD_ROWS, findKeyForChar } from '../../data/keyboard/keyboardLayout';
import { getFingerGuidanceForChar } from '../../data/keyboard/fingerMapping';
import { normalizeKeyForStats } from '../../utils/keyboardMetrics';
import { useApp } from '../../context/AppContext';
import { effectsBus } from '../effects/effectsBus';
import { KeyboardKey } from './KeyboardKey';
import { FingerGuide } from './FingerGuide';

export function VirtualKeyboard({
  nextChar = null,
  upcomingChar = null,
  lastAttempt = null,
  showFingerColors = true,
  heatmapMode = false,
  heatmapType = 'accuracy',
  keyboardStats = {},
  timingStats = {},
  baselineLatencyMs = 180,
  selectedKeyId = null,
  onSelectKey = null,
  respectDisplaySetting = false,
  compact = false,
  showMergedFingerGuide = false,
}) {
  const { settings } = useApp();
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const keyRefs = useRef(new Map());
  const pressedSetRef = useRef(new Set());
  const flashTimerRef = useRef(null);
  const lastFlashedElRef = useRef(null);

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
      if (!e.code || pressedSetRef.current.has(e.code)) return;
      pressedSetRef.current.add(e.code);
      const el = keyRefs.current.get(e.code);
      if (el) el.setAttribute('data-pressed', 'true');
    };

    const onKeyUp = (e) => {
      if (!e.code || !pressedSetRef.current.has(e.code)) return;
      pressedSetRef.current.delete(e.code);
      const el = keyRefs.current.get(e.code);
      if (el) el.removeAttribute('data-pressed');
    };

    const clearAll = () => {
      for (const code of pressedSetRef.current) {
        const el = keyRefs.current.get(code);
        if (el) el.removeAttribute('data-pressed');
      }
      pressedSetRef.current.clear();
    };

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
    const flashKey = (expectedChar, isCorrect) => {
      if (!expectedChar) return;
      const match = findKeyForChar(expectedChar);
      if (!match) return;
      const el = keyRefs.current.get(match.keyObj.id);
      if (!el) return;
      if (lastFlashedElRef.current && lastFlashedElRef.current !== el) {
        lastFlashedElRef.current.removeAttribute('data-flash');
      }
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      el.setAttribute('data-flash', isCorrect ? 'correct' : 'incorrect');
      lastFlashedElRef.current = el;
      flashTimerRef.current = setTimeout(() => {
        el.removeAttribute('data-flash');
        if (lastFlashedElRef.current === el) lastFlashedElRef.current = null;
      }, 180);
    };

    const unsub = effectsBus.subscribe((ev) => {
      if (ev?.type === 'key-attempt') {
        flashKey(ev.expectedChar, ev.isCorrect);
      }
    });

    if (lastAttempt?.expectedChar) {
      flashKey(lastAttempt.expectedChar, lastAttempt.isCorrect);
    }

    return () => {
      unsub();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, [lastAttempt]);

  const guidance = nextChar ? getFingerGuidanceForChar(nextChar) : null;
  const targetKeyId = guidance?.keyObj?.id || null;
  const shiftKeyId = guidance?.shiftKeyId || null;
  const upcomingGuidance =
    upcomingChar && upcomingChar !== nextChar ? getFingerGuidanceForChar(upcomingChar) : null;
  const upcomingKeyId = upcomingGuidance?.keyObj?.id || null;

  if (respectDisplaySetting) {
    if (settings.showOnScreenKeyboard === 'off') {
      return showMergedFingerGuide && settings.showFingerHints ? (
        <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} compact />
      ) : null;
    }
    if (settings.showOnScreenKeyboard === 'auto' && isTouchDevice) {
      return showMergedFingerGuide && settings.showFingerHints ? (
        <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} compact />
      ) : null;
    }
  }

  const wrapperVisibility =
    respectDisplaySetting && settings.showOnScreenKeyboard === 'auto'
      ? 'hidden md:block'
      : '';

  return (
    <div className={compact ? 'space-y-1.5' : ''}>
      {respectDisplaySetting && settings.showOnScreenKeyboard === 'auto' && showMergedFingerGuide && settings.showFingerHints && (
        <div className="md:hidden">
          <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} compact />
        </div>
      )}
      <div
        className={`${wrapperVisibility} rounded-2xl border ${
          compact ? 'p-2 sm:p-2.5' : 'p-2.5 sm:p-3.5'
        } overflow-x-auto space-y-1.5`}
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
        }}
        aria-label="Interactive QWERTY keyboard"
      >
        {showMergedFingerGuide && settings.showFingerHints && (
          <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} compact />
        )}
        <div className={`min-w-[520px] md:min-w-0 w-full ${compact ? 'space-y-1' : 'space-y-1.5'}`}>
          {KEYBOARD_ROWS.map((row, rowIdx) => (
            <div key={rowIdx} className="flex items-center gap-1 sm:gap-1.5">
              {row.map((keyObj) => {
                const norm = normalizeKeyForStats(keyObj.key);
                const stat =
                  (norm && keyboardStats[norm]) ||
                  (keyObj.shiftChar && keyboardStats[keyObj.shiftChar]) ||
                  null;
                const timingKeys = timingStats?.keys || {};
                const timingStat =
                  (norm && timingKeys[norm]) ||
                  (keyObj.shiftChar && timingKeys[keyObj.shiftChar]) ||
                  null;

                return (
                  <KeyboardKey
                    key={keyObj.id}
                    buttonRef={(el) => {
                      if (el) keyRefs.current.set(keyObj.id, el);
                      else keyRefs.current.delete(keyObj.id);
                    }}
                    keyObj={keyObj}
                    isTarget={!heatmapMode && targetKeyId === keyObj.id}
                    isShiftTarget={!heatmapMode && shiftKeyId === keyObj.id}
                    isUpcomingTarget={!heatmapMode && upcomingKeyId === keyObj.id && upcomingKeyId !== targetKeyId}
                    showFingerColors={showFingerColors}
                    heatmapMode={heatmapMode}
                    heatmapType={heatmapType}
                    stat={stat}
                    timingStat={timingStat}
                    baselineLatencyMs={baselineLatencyMs}
                    isSelected={selectedKeyId === keyObj.id}
                    compact={compact}
                    onSelectKey={onSelectKey}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
