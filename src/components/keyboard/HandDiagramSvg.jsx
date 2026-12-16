import { FINGERS, getFingerGuidanceForChar } from '../../data/keyboard/fingerMapping';

const LEFT_FINGERS = [
  { id: 'left-pinky', x: 8, y: 18, w: 12, h: 32, rx: 6 },
  { id: 'left-ring', x: 23, y: 8, w: 13, h: 40, rx: 6.5 },
  { id: 'left-middle', x: 39, y: 4, w: 14, h: 44, rx: 7 },
  { id: 'left-index', x: 56, y: 10, w: 13, h: 38, rx: 6.5 },
  { id: 'left-thumb', x: 73, y: 34, w: 13, h: 24, rx: 6.5, rot: 22 },
];

const RIGHT_FINGERS = [
  { id: 'right-thumb', x: 114, y: 34, w: 13, h: 24, rx: 6.5, rot: -22 },
  { id: 'right-index', x: 131, y: 10, w: 13, h: 38, rx: 6.5 },
  { id: 'right-middle', x: 147, y: 4, w: 14, h: 44, rx: 7 },
  { id: 'right-ring', x: 164, y: 8, w: 13, h: 40, rx: 6.5 },
  { id: 'right-pinky', x: 180, y: 18, w: 12, h: 32, rx: 6 },
];

/**
 * Anatomical SVG left & right hand diagram highlighting the next finger (and Shift pinky)
 * on desktop/tablet viewports. Uses FINGERS mapping + theme CSS tokens.
 */
export function HandDiagramSvg({ nextChar = null, compact = false }) {
  const guidance = nextChar ? getFingerGuidanceForChar(nextChar) : null;
  const activeFingerId = guidance?.finger?.id || null;
  const shiftFingerId =
    guidance?.shiftKeyId === 'ShiftLeft'
      ? 'left-pinky'
      : guidance?.shiftKeyId === 'ShiftRight'
      ? 'right-pinky'
      : null;

  const width = compact ? 168 : 220;
  const height = compact ? 44 : 62;

  const renderHandGroup = (palmX, fingers) => (
    <g>
      {/* Palm base */}
      <rect
        x={palmX}
        y="40"
        width="64"
        height="28"
        rx="12"
        fill="var(--kp-bg-subtle)"
        stroke="var(--kp-border-strong)"
        strokeWidth="1.5"
      />
      {fingers.map((spec) => {
        const fingerMeta = FINGERS[spec.id];
        const isPrimary = activeFingerId === spec.id;
        const isShift = shiftFingerId === spec.id;
        const isActive = isPrimary || isShift;
        const cx = spec.x + spec.w / 2;
        const cy = spec.y + spec.h / 2;
        const transform = spec.rot ? `rotate(${spec.rot} ${cx} ${cy})` : undefined;

        return (
          <g key={spec.id} transform={transform} data-finger-id={spec.id} data-finger-active={isActive ? 'true' : 'false'}>
            {isActive && (
              <rect
                x={spec.x - 2}
                y={spec.y - 2}
                width={spec.w + 4}
                height={spec.h + 4}
                rx={spec.rx + 2}
                fill="none"
                stroke={fingerMeta.color}
                strokeWidth="2"
                opacity="0.7"
              />
            )}
            <rect
              x={spec.x}
              y={spec.y}
              width={spec.w}
              height={spec.h}
              rx={spec.rx}
              fill={isActive ? fingerMeta.color : 'var(--kp-bg-elevated)'}
              stroke={isActive ? fingerMeta.color : 'var(--kp-border-strong)'}
              strokeWidth={isActive ? '2' : '1.4'}
              opacity={activeFingerId && !isActive ? 0.55 : 1}
            />
            {isActive && (
              <circle
                cx={cx}
                cy={spec.y + 7}
                r="2.6"
                fill="var(--kp-accent-contrast)"
              />
            )}
          </g>
        );
      })}
    </g>
  );

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 200 72"
      role="img"
      aria-label={
        guidance
          ? `Hand diagram highlighting ${guidance.finger.label}${shiftFingerId ? ' with opposite Shift pinky' : ''}`
          : 'Hand diagram resting on home row'
      }
      data-testid="hand-diagram-svg"
      className="shrink-0 select-none"
    >
      {renderHandGroup(8, LEFT_FINGERS)}
      {renderHandGroup(128, RIGHT_FINGERS)}
    </svg>
  );
}
