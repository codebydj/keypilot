import { Hand } from 'lucide-react';
import { FINGERS, getFingerGuidanceForChar } from '../../data/keyboard/fingerMapping';

const LEFT_HAND_ORDER = ['left-pinky', 'left-ring', 'left-middle', 'left-index', 'left-thumb'];
const RIGHT_HAND_ORDER = ['right-thumb', 'right-index', 'right-middle', 'right-ring', 'right-pinky'];

export function FingerGuide({ nextChar = null, showHints = true }) {
  if (!showHints) return null;

  const guidance = nextChar ? getFingerGuidanceForChar(nextChar) : null;
  const activeFinger = guidance?.finger || null;
  const activeFingerId = activeFinger?.id || null;

  const renderHand = (label, ids) => (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
        {label}
      </span>
      <div className="flex items-end gap-1">
        {ids.map((id) => {
          const f = FINGERS[id];
          const isActive = activeFingerId === id;
          const isShiftFinger =
            guidance?.shiftKeyId === 'ShiftLeft' && id === 'left-pinky'
              ? true
              : guidance?.shiftKeyId === 'ShiftRight' && id === 'right-pinky';

          const highlighted = isActive || isShiftFinger;
          const isThumb = f.finger === 'Thumb';

          return (
            <div
              key={id}
              className={`flex flex-col items-center gap-0.5 transition-transform ${
                highlighted ? 'scale-110' : 'opacity-70'
              }`}
            >
              <div
                className={`rounded-full border-2 flex items-center justify-center text-[10px] font-extrabold ${
                  isThumb ? 'w-6 h-6' : 'w-5 h-8 lg:w-6 lg:h-9'
                } ${highlighted ? 'text-white' : ''}`}
                style={{
                  backgroundColor: highlighted ? f.color : f.bgTint,
                  borderColor: f.color,
                  color: highlighted ? undefined : 'var(--kp-text)',
                }}
                title={`${f.label} (Home: ${f.homeKey === ' ' ? 'Space' : f.homeKey.toUpperCase()})`}
              >
                {f.homeKey === ' ' ? '⎵' : f.homeKey.toUpperCase()}
              </div>
              <span className="text-[9px] font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                {f.finger}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="rounded-2xl border p-3.5 sm:p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="p-2 rounded-xl border shrink-0"
          style={{
            backgroundColor: activeFinger ? activeFinger.bgTint : 'var(--kp-bg-subtle)',
            borderColor: activeFinger ? activeFinger.color : 'var(--kp-border)',
            color: activeFinger ? activeFinger.color : 'var(--kp-accent)',
          }}
        >
          <Hand className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
            Finger Guidance
          </div>
          <div className="text-sm font-extrabold">
            {guidance ? guidance.instruction : 'Rest fingers on Home Row: A S D F • J K L ;'}
          </div>
          <div className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            {guidance
              ? `Target key: "${nextChar === ' ' ? 'Space' : nextChar}"`
              : 'Thumbs rest lightly on the Spacebar.'}
          </div>
        </div>
      </div>

      {/* Full two-hand diagram from md up; compact badge on small screens */}
      <div className="hidden md:flex items-center gap-4 lg:gap-6 shrink-0">
        {renderHand('Left Hand', LEFT_HAND_ORDER)}
        {renderHand('Right Hand', RIGHT_HAND_ORDER)}
      </div>

      {activeFinger && (
        <div
          className="md:hidden inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-bold"
          style={{
            backgroundColor: activeFinger.bgTint,
            borderColor: activeFinger.color,
            color: 'var(--kp-text)',
          }}
        >
          <span>{activeFinger.label}</span>
        </div>
      )}
    </div>
  );
}
