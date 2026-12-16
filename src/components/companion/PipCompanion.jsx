import { RefreshCw } from 'lucide-react';
import { Badge } from '../ui';
import { CharacterDisplay } from './CharacterDisplay';
import { MangaBubble } from './MangaBubble';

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
  size = 104,
  variant = 'auto',
  bubbleVariant = 'thought',
  animate = 'think',
  priority = false,
  decorativeArt = false,
  onNextTip = null,
  action = null,
  className = '',
}) {
  const label = badgeText || PIP_EXPRESSION_LABELS[expression] || 'Quick Tip';

  return (
    <div
      className={`kp-glass-panel rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${className}`}
    >
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <CharacterDisplay
          character={character}
          expression={expression}
          size={size}
          variant={variant}
          animate={animate}
          priority={priority}
          decorative={decorativeArt}
          framed={false}
        />
        <div className="min-w-0 flex-1">
          {message ? (
            <MangaBubble
              variant={bubbleVariant}
              tailPosition="left"
              speaker={title}
              badge={label}
              compact
            >
              {message}
            </MangaBubble>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold">{title}</span>
              <Badge>{label}</Badge>
            </div>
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
