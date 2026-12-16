import { Play } from 'lucide-react';

export function WeakKeyCard({ keyInfo, onPractice }) {
  return (
    <div
      className="rounded-2xl border p-4 flex flex-col justify-between gap-3"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl border flex items-center justify-center font-mono-typing text-lg font-extrabold"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: keyInfo.classification.color,
              color: 'var(--kp-text)',
            }}
          >
            {keyInfo.key.toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1">
              <div
                className="text-[11px] font-bold px-2 py-0.5 rounded-full inline-block"
                style={{
                  backgroundColor: `${keyInfo.classification.color}20`,
                  color: keyInfo.classification.color,
                }}
              >
                {keyInfo.classification.label}
              </div>
              {keyInfo.recoveryStatus === 'improving' && (
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    color: 'var(--kp-success)',
                  }}
                >
                  Improving
                </span>
              )}
              {keyInfo.severity === 'critical' && (
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    color: 'var(--kp-danger)',
                  }}
                >
                  Priority
                </span>
              )}
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
              {keyInfo.finger ? keyInfo.finger.shortLabel : 'Keyboard'}
            </div>
          </div>
        </div>

        <div className="text-right">
          <div className="text-lg font-extrabold" style={{ color: keyInfo.classification.color }}>
            {keyInfo.accuracy}%
          </div>
          <div className="text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
            {keyInfo.total} tries • {keyInfo.incorrect} err
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onPractice(keyInfo)}
        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-transform hover:scale-[1.01]"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          color: 'var(--kp-accent)',
        }}
      >
        <Play className="w-3.5 h-3.5" aria-hidden="true" />
        Practice "{keyInfo.key.toUpperCase()}"
      </button>
    </div>
  );
}
