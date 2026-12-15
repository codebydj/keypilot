import { RefreshCw } from 'lucide-react';
import { Badge } from '../ui';
import { CharacterDisplay } from './CharacterDisplay';

const PIP_EXPRESSION_LABELS = {
  idle: 'Practice Buddy',
  happy: 'Spot On!',
  alert: 'Quick Tip',
  thinking: 'Analysis Hint',
  sleepy: 'Rest Break',
  wave: 'Hello!',
};

export function PipCompanion({
  character = 'pip',
  expression = 'alert',
  message = '',
  title = 'Pip',
  badgeText = null,
  size = 64,
  variant = 'auto',
  priority = false,
  decorativeArt = false,
  onNextTip = null,
  action = null,
  className = '',
}) {
  const label = badgeText || PIP_EXPRESSION_LABELS[expression] || 'Quick Tip';

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${className}`}
      style={{
        backgroundColor: 'var(--kp-bg-subtle)',
        borderColor: 'var(--kp-border)',
      }}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <CharacterDisplay
          character={character}
          expression={expression}
          size={size}
          variant={variant}
          priority={priority}
          decorative={decorativeArt}
          framed={false}
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold">{title}</span>
            <Badge>{label}</Badge>
          </div>
          {message && (
            <p className="text-xs sm:text-sm leading-snug" style={{ color: 'var(--kp-text-muted)' }}>
              {message}
            </p>
          )}
        </div>
      </div>

      {(onNextTip || action) && (
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          {onNextTip && (
            <button
              type="button"
              onClick={onNextTip}
              aria-label="Next Pip tip"
              className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Next tip</span>
            </button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}

export default PipCompanion;
