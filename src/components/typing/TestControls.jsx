import { Play, Pause, RotateCcw, Shuffle, Timer } from 'lucide-react';
import { DURATION_OPTIONS } from '../../hooks/useTypingEngine';
import { formatDuration } from '../../utils/typingMetrics';

export function TestControls({
  selectedMode,
  onSelectMode,
  status,
  remainingSeconds,
  elapsedSeconds,
  onPause,
  onResume,
  onRestart,
  onNewPassage,
}) {
  const displayTime =
    remainingSeconds !== null
      ? formatDuration(remainingSeconds)
      : formatDuration(elapsedSeconds);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {/* Duration & Passage Mode Selector */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
        }}
        role="group"
        aria-label="Test duration mode"
      >
        {DURATION_OPTIONS.map((opt) => {
          const isActive = selectedMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectMode(opt.id)}
              aria-pressed={isActive}
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              style={{
                backgroundColor: isActive ? 'var(--kp-bg-elevated)' : 'transparent',
                color: isActive ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Timer & Action Controls */}
      <div className="flex items-center gap-2">
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm font-extrabold font-mono-typing"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-accent)',
          }}
          aria-live="off"
        >
          <Timer className="w-4 h-4" aria-hidden="true" />
          <span>{displayTime}</span>
        </div>

        {status === 'running' && (
          <button
            type="button"
            onClick={onPause}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            Pause
          </button>
        )}

        {status === 'paused' && (
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            Resume
          </button>
        )}

        <button
          type="button"
          onClick={onRestart}
          title="Restart current passage"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text)',
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Restart
        </button>

        <button
          type="button"
          onClick={onNewPassage}
          title="Load a different passage"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text)',
          }}
        >
          <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
          New Passage
        </button>
      </div>
    </div>
  );
}
