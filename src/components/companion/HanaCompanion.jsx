import { Badge, Card } from '../ui';
import { EXPRESSION_LABELS } from '../../data/companion/dialogue';
import { CharacterDisplay } from './CharacterDisplay';
import { MangaBubble } from './MangaBubble';

export function HanaCompanion({
  expression = 'idle',
  message = '',
  title = 'Hana',
  badgeText = null,
  size = 'md',
  variant = 'auto',
  bubbleVariant = 'speech',
  animate = 'float',
  priority = false,
  decorativeArt = false,
  framed = false,
  layout = 'strip', // 'strip' | 'compact' | 'inline'
  action = null,
  className = '',
}) {
  const statusLabel = badgeText || EXPRESSION_LABELS[expression] || EXPRESSION_LABELS.idle;

  if (layout === 'inline') {
    return (
      <div className={`flex items-center gap-3.5 min-w-0 ${className}`}>
        <CharacterDisplay
          character="hana"
          expression={expression}
          size={size}
          variant={variant}
          animate={animate}
          priority={priority}
          decorative={decorativeArt}
          framed={framed}
        />
        {message && (
          <div className="min-w-0 flex-1">
            <MangaBubble
              variant={bubbleVariant}
              tailPosition="left"
              speaker={title}
              badge={statusLabel}
              compact
            >
              {message}
            </MangaBubble>
          </div>
        )}
        {action && <div className="shrink-0">{action}</div>}
      </div>
    );
  }

  if (layout === 'compact') {
    return (
      <Card className={`px-3.5 py-2.5 flex items-center gap-3 ${className}`}>
        <CharacterDisplay
          character="hana"
          expression={expression}
          size={68}
          variant="thumb"
          priority={priority}
          decorative={decorativeArt}
          framed={false}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold">{title}</span>
            <Badge>{statusLabel}</Badge>
          </div>
          {message && (
            <p className="text-xs truncate mt-0.5 font-medium" style={{ color: 'var(--kp-text-muted)' }}>
              {message}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </Card>
    );
  }

  return (
    <div
      className={`kp-glass-subtle rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 ${className}`}
    >
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <CharacterDisplay
          character="hana"
          expression={expression}
          size={size}
          variant={variant}
          animate={animate}
          priority={priority}
          decorative={decorativeArt}
          framed={framed}
        />
        <div className="min-w-0 flex-1">
          {message ? (
            <MangaBubble
              variant={bubbleVariant}
              tailPosition="left"
              speaker={title}
              badge={statusLabel}
              compact
            >
              {message}
            </MangaBubble>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold">{title}</span>
              <Badge>{statusLabel}</Badge>
            </div>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export default HanaCompanion;
