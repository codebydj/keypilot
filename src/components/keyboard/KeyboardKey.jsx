import { motion } from 'framer-motion';
import { getFingerForKey } from '../../data/keyboard/fingerMapping';
import { getHeatmapTier } from '../../utils/keyboardMetrics';

export function KeyboardKey({
  keyObj,
  isTarget = false,
  isShiftTarget = false,
  isPressed = false,
  feedback = null,
  showFingerColors = true,
  heatmapMode = false,
  stat = null,
  isSelected = false,
  onSelectKey,
}) {
  const finger = getFingerForKey(keyObj.key);
  const heatmapTier = heatmapMode ? getHeatmapTier(stat) : null;

  let bg = 'var(--kp-bg-elevated)';
  let borderColor = 'var(--kp-border)';
  let textColor = 'var(--kp-text)';
  let ringStyle = {};

  if (heatmapMode && !keyObj.isSpecial) {
    bg = heatmapTier.bg;
    borderColor = heatmapTier.border;
    textColor = heatmapTier.text;
  } else if (showFingerColors && finger && !keyObj.isSpecial) {
    bg = finger.bgTint;
  }

  if (isTarget || isShiftTarget) {
    borderColor = 'var(--kp-accent)';
    ringStyle = { boxShadow: '0 0 0 2px var(--kp-accent)' };
  }

  if (feedback === 'correct') {
    bg = 'rgba(16, 185, 129, 0.28)';
    borderColor = 'var(--kp-success)';
  } else if (feedback === 'incorrect') {
    bg = 'var(--kp-typing-incorrect-bg)';
    borderColor = 'var(--kp-danger)';
  }

  if (isSelected) {
    ringStyle = { boxShadow: '0 0 0 2px var(--kp-accent-pink)' };
  }

  const showShiftTop =
    keyObj.shiftChar && !keyObj.isSpecial && keyObj.shiftChar !== keyObj.label;

  return (
    <motion.button
      type="button"
      tabIndex={-1}
      onClick={() => onSelectKey && onSelectKey(keyObj, stat)}
      animate={{
        scale: isPressed ? 0.94 : 1,
        y: isPressed ? 2 : 0,
      }}
      transition={{ duration: 0.06 }}
      style={{
        flex: keyObj.width,
        height: 'clamp(2.15rem, 3.2vw, 2.7rem)',
        backgroundColor: bg,
        borderColor,
        color: textColor,
        ...ringStyle,
      }}
      title={
        heatmapMode && !keyObj.isSpecial
          ? `${keyObj.label}: ${stat ? `${stat.accuracy}% (${stat.total} attempts)` : 'No attempts yet'}`
          : finger
          ? `${keyObj.label} — ${finger.label}`
          : keyObj.label
      }
      className={`relative min-w-0 rounded-lg border flex flex-col items-center justify-center px-0.5 select-none transition-colors ${
        onSelectKey ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      {showShiftTop && (
        <span
          className="leading-none opacity-65 font-mono-typing mb-0.5"
          style={{ fontSize: 'clamp(0.5rem, 0.7vw, 0.6rem)' }}
        >
          {keyObj.shiftChar}
        </span>
      )}

      <span
        className="font-mono-typing leading-none font-bold truncate max-w-full"
        style={{
          fontSize: keyObj.isSpecial
            ? 'clamp(0.55rem, 0.75vw, 0.7rem)'
            : 'clamp(0.68rem, 1vw, 0.875rem)',
        }}
      >
        {keyObj.label}
      </span>

      {!heatmapMode && showFingerColors && finger && !keyObj.isSpecial && (
        <span
          className="absolute bottom-1 left-1.5 right-1.5 h-0.5 rounded-full opacity-80"
          style={{ backgroundColor: finger.color }}
          aria-hidden="true"
        />
      )}

      {keyObj.hasBump && (
        <span
          className="absolute bottom-1.5 w-2.5 h-0.5 rounded-full"
          style={{ backgroundColor: 'var(--kp-text-muted)' }}
          aria-hidden="true"
        />
      )}
    </motion.button>
  );
}
