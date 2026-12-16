import { getFingerForKey } from '../../data/keyboard/fingerMapping';
import { getHeatmapTier, getLatencyHeatmapTier } from '../../utils/keyboardMetrics';

export function KeyboardKey({
  keyObj,
  buttonRef = null,
  isTarget = false,
  isShiftTarget = false,
  isUpcomingTarget = false,
  showFingerColors = true,
  heatmapMode = false,
  heatmapType = 'accuracy',
  stat = null,
  timingStat = null,
  baselineLatencyMs = 180,
  isSelected = false,
  compact = false,
  onSelectKey,
}) {
  const finger = getFingerForKey(keyObj.key);
  const heatmapTier = heatmapMode
    ? heatmapType === 'speed'
      ? getLatencyHeatmapTier(timingStat, baselineLatencyMs)
      : getHeatmapTier(stat)
    : null;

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
    ringStyle = { outline: '2px solid var(--kp-accent)', outlineOffset: '1px' };
  } else if (isUpcomingTarget) {
    borderColor = 'var(--kp-border-strong)';
    ringStyle = { outline: '1.5px dashed var(--kp-accent-blue)', outlineOffset: '0px' };
  }

  if (isSelected) {
    ringStyle = { outline: '2px solid var(--kp-accent-pink)', outlineOffset: '1px' };
  }

  const showShiftTop =
    keyObj.shiftChar && !keyObj.isSpecial && keyObj.shiftChar !== keyObj.label;

  return (
    <button
      ref={buttonRef}
      type="button"
      tabIndex={-1}
      onClick={() => onSelectKey && onSelectKey(keyObj, stat, timingStat)}
      style={{
        flex: keyObj.width,
        height: compact
          ? 'clamp(1.85rem, 4.15dvh, 2.35rem)'
          : 'clamp(2.15rem, 3.2vw, 2.7rem)',
        backgroundColor: bg,
        borderColor,
        color: textColor,
        ...ringStyle,
      }}
      title={
        heatmapMode && !keyObj.isSpecial
          ? heatmapType === 'speed'
            ? `${keyObj.label}: ${
                timingStat?.attempts
                  ? `${timingStat.avgLatencyMs}ms avg • P90 ${timingStat.p90LatencyMs}ms (${timingStat.attempts} attempts)`
                  : 'No timing data yet'
              }`
            : `${keyObj.label}: ${stat ? `${stat.accuracy}% (${stat.total} attempts)` : 'No attempts yet'}`
          : finger
          ? `${keyObj.label} — ${finger.label}`
          : keyObj.label
      }
      className={`kp-vkey relative overflow-hidden min-w-0 rounded-lg border flex flex-col items-center justify-center px-0.5 select-none ${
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
    </button>
  );
}
