import { CheckCircle2, Lock, Star, Play, ChevronRight } from 'lucide-react';
import {
  describeStageUnlock,
  formatStageKeysPreview,
  resolveStageStatus,
} from '../../utils/lessonPresentation';

/**
 * Single stage row inside the Lessons vertical path accordion.
 * Displays number, short title, keys, stars, status, and opens StagePreviewModal on tap.
 */
export function StagePathRow({
  stage,
  progress = null,
  unlocked = false,
  isCurrent = false,
  onInspect,
  variant = 'row',
}) {
  const isCard = variant === 'card';
  const baseStatus = resolveStageStatus({ progress, unlocked });
  const isDone = baseStatus === 'completed' || baseStatus === 'mastered';
  const isLocked = baseStatus === 'locked';
  const stars = Math.max(0, Math.min(5, Number(progress?.stars || 0)));
  const keys = formatStageKeysPreview(stage, 3);
  const unlockText = describeStageUnlock(stage);

  const statusLabel = isDone
    ? 'Done'
    : isCurrent
    ? 'Current'
    : isLocked
    ? 'Locked'
    : 'Ready';

  if (isCard) {
    const StatusIcon = isDone ? CheckCircle2 : isLocked ? Lock : Play;

    return (
      <button
        type="button"
        data-stage-id={stage.id}
        data-stage-status={statusLabel.toLowerCase()}
        onClick={() => onInspect?.(stage)}
        aria-label={`Stage ${stage.stageNumber}: ${stage.title} (${statusLabel}) — tap for details`}
        className="kp-stage-card"
      >
        <div className="kp-stage-card__heading">
          <span className="kp-stage-card__number">#{stage.stageNumber}</span>
          <div className="kp-stage-card__identity">
            <div className="kp-stage-card__title-line">
              <span className="kp-stage-card__title">{stage.title}</span>
              {isDone && progress?.legacyCompleted && !progress?.masteredInV2 && (
                <span className="kp-stage-card__updated">Updated</span>
              )}
            </div>
            <div className="kp-stage-card__meta">
              <span>{stage.stageType}</span>
              {keys.length > 0 && (
                <>
                  <span className="kp-stage-card__separator" aria-hidden="true">•</span>
                  <span className="font-mono-typing">{keys.join(' ')}</span>
                </>
              )}
              {isLocked && (
                <>
                  <span className="kp-stage-card__separator" aria-hidden="true">•</span>
                  <span className="kp-stage-card__unlock">{unlockText}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="kp-stage-card__footer">
          {keys.length > 0 && (
            <div className="kp-stage-card__keys" aria-label={`Keys: ${keys.join(', ')}`}>
              {keys.map((key) => (
                <kbd key={key} className="kp-stage-card__key">{key}</kbd>
              ))}
            </div>
          )}

          <div className="kp-stage-card__stars" aria-label={`${stars} of 5 stars`}>
            {[1, 2, 3, 4, 5].map((number) => (
              <Star
                key={number}
                className={`kp-stage-card__star ${
                  isDone && number <= stars ? 'kp-stage-card__star--earned' : ''
                }`}
                aria-hidden="true"
              />
            ))}
          </div>

          <span className="kp-stage-card__status">
            <StatusIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{statusLabel}</span>
            <ChevronRight className="kp-stage-card__chevron" aria-hidden="true" />
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-stage-id={stage.id}
      data-stage-status={statusLabel.toLowerCase()}
      onClick={() => onInspect?.(stage)}
      aria-label={`Stage ${stage.stageNumber}: ${stage.title} (${statusLabel}) — tap for details`}
      className={`w-full min-h-12 text-left rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
        isLocked ? 'opacity-70' : ''
      }`}
      style={{
        backgroundColor: isCurrent
          ? 'var(--kp-bg-subtle)'
          : 'var(--kp-bg-elevated)',
        borderColor: isCurrent
          ? 'var(--kp-accent)'
          : isDone
          ? 'var(--kp-border-strong)'
          : 'var(--kp-border)',
        boxShadow: isCurrent
          ? '0 0 0 1px var(--kp-accent)'
          : undefined,
      }}
    >
      {/* Left: Stage Number + Short Title + Role/Unlock hint */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span
          className="w-9 h-7 rounded-lg border text-[11px] font-extrabold font-mono-typing inline-flex items-center justify-center shrink-0"
          style={{
            backgroundColor: isCurrent ? 'var(--kp-accent)' : 'var(--kp-bg-subtle)',
            borderColor: isCurrent ? 'var(--kp-accent)' : 'var(--kp-border)',
            color: isCurrent ? 'var(--kp-accent-contrast)' : 'var(--kp-accent)',
          }}
        >
          #{stage.stageNumber}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs sm:text-sm font-extrabold truncate">
              {stage.title}
            </span>
            {isDone && progress?.legacyCompleted && !progress?.masteredInV2 && (
              <span
                className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text-soft)',
                }}
              >
                Updated
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] truncate" style={{ color: 'var(--kp-text-soft)' }}>
            <span>{stage.stageType}</span>
            {keys.length > 0 && (
              <span className="sm:hidden font-mono-typing font-bold" style={{ color: 'var(--kp-text-muted)' }}>
                • {keys.join(' ')}
              </span>
            )}
            {isLocked && (
              <>
                <span>•</span>
                <span>{unlockText}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right: Keys + Stars + Status */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {keys.length > 0 && (
          <div className="hidden sm:flex items-center gap-1" aria-label={`Keys: ${keys.join(', ')}`}>
            {keys.map((k) => (
              <kbd
                key={k}
                className="px-1.5 py-0.5 rounded border text-[10px] font-mono-typing font-bold"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text-muted)',
                }}
              >
                {k}
              </kbd>
            ))}
          </div>
        )}

        <div
          className="hidden sm:flex items-center gap-0.5 shrink-0"
          aria-label={`${stars} of 5 stars`}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <Star
              key={n}
              className={`w-3 h-3 ${
                isDone && n <= stars
                  ? 'text-amber-400 fill-amber-400'
                  : 'opacity-20'
              }`}
              aria-hidden="true"
            />
          ))}
        </div>
        {isDone && (
          <span className="sm:hidden inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-400">
            <Star className="w-3 h-3 fill-amber-400" aria-hidden="true" />
            {stars}
          </span>
        )}

        <span
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-extrabold shrink-0"
          style={{
            backgroundColor: isCurrent
              ? 'var(--kp-accent)'
              : 'var(--kp-bg-subtle)',
            borderColor: isCurrent
              ? 'var(--kp-accent)'
              : isDone
              ? 'var(--kp-success)'
              : 'var(--kp-border)',
            color: isCurrent
              ? 'var(--kp-accent-contrast)'
              : isDone
              ? 'var(--kp-success)'
              : isLocked
              ? 'var(--kp-text-soft)'
              : 'var(--kp-text)',
          }}
        >
          {isDone ? (
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
          ) : isLocked ? (
            <Lock className="w-3 h-3" aria-hidden="true" />
          ) : (
            <Play className="w-3 h-3" aria-hidden="true" />
          )}
          <span>{statusLabel}</span>
          <ChevronRight className="w-3 h-3 opacity-60 hidden sm:inline" aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}
