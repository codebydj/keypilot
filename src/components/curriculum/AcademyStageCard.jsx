import { Lock, Star, Play, RotateCcw, Crown, Eye } from 'lucide-react';
import {
  resolveStageDifficultyTier,
  resolveStageStatus,
  getStageXpReward,
} from '../../utils/lessonPresentation';
import { DifficultyBadge } from './DifficultyBadge';
import { StageStatusBadge } from './StageStatusBadge';

export function AcademyStageCard({
  stage,
  progress,
  unlocked,
  isRecommended = false,
  onOpen,
  onPreview = null,
}) {
  const status = resolveStageStatus({ progress, unlocked });
  const difficultyTier = resolveStageDifficultyTier(stage);
  const stars = Number(progress?.stars || 0);
  const xpReward = getStageXpReward(stage);

  const isLocked = status === 'locked';
  const isMastered = status === 'mastered';
  const isCompleted = status === 'completed';

  const borderColor = isLocked
    ? 'var(--kp-border)'
    : isRecommended || isMastered
    ? 'var(--kp-accent)'
    : isCompleted
    ? 'var(--kp-border-strong)'
    : 'var(--kp-border-strong)';

  const cardBackground = isMastered
    ? 'var(--kp-hero-gradient)'
    : 'var(--kp-bg-elevated)';

  return (
    <div
      role={isLocked ? undefined : 'button'}
      tabIndex={isLocked ? -1 : 0}
      aria-disabled={isLocked ? 'true' : undefined}
      onClick={() => !isLocked && onOpen(stage.id)}
      onKeyDown={(e) => {
        if (!isLocked && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onOpen(stage.id);
        }
      }}
      aria-label={
        isLocked
          ? `Stage ${stage.stageNumber}: ${stage.title} — Locked`
          : `Stage ${stage.stageNumber}: ${stage.title} — ${status}`
      }
      className={`text-left rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
        isLocked
          ? 'opacity-60 cursor-not-allowed'
          : 'cursor-pointer hover:-translate-y-0.5'
      }`}
      style={{
        background: cardBackground,
        borderColor,
        boxShadow: isRecommended || isMastered ? '0 0 0 2px var(--kp-accent), var(--kp-shadow)' : 'var(--kp-shadow)',
      }}
    >
      <div className="space-y-2 w-full">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className="text-[11px] font-extrabold font-mono-typing px-2 py-0.5 rounded-md border"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-accent)',
            }}
          >
            Stage {stage.stageNumber}
          </span>
          <StageStatusBadge status={status} isRecommended={isRecommended} />
        </div>

        <h3 className="text-sm font-extrabold leading-snug line-clamp-1">{stage.title}</h3>
        <p className="text-xs line-clamp-2 min-h-[2rem]" style={{ color: 'var(--kp-text-muted)' }}>
          {stage.objective}
        </p>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <DifficultyBadge tier={difficultyTier} />
          <div className="flex items-center gap-2">
            {!isLocked && onPreview && (
              <button
                type="button"
                aria-label={`Preview Stage ${stage.stageNumber}`}
                title="Preview stage"
                onClick={(e) => {
                  e.stopPropagation();
                  onPreview(stage);
                }}
                className="p-1 rounded-md border hover:opacity-80 cursor-pointer"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text-muted)',
                }}
              >
                <Eye className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
            <span className="text-[11px] font-bold" style={{ color: 'var(--kp-text-soft)' }}>
              +{xpReward} XP
            </span>
          </div>
        </div>
      </div>

      <div
        className="w-full pt-2.5 border-t space-y-1.5"
        style={{ borderColor: 'var(--kp-border)' }}
      >
        <div className="flex items-center justify-between gap-2">
          {isCompleted || isMastered ? (
            <div className="flex items-center gap-0.5 shrink-0" aria-label={`${stars} of 5 stars`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-3.5 h-3.5 ${
                    n <= stars ? 'text-amber-400 fill-amber-400' : 'opacity-25'
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
          ) : isLocked ? (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold"
              style={{ color: 'var(--kp-text-soft)' }}
            >
              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
              Complete Stage {Math.max(1, stage.stageNumber - 1)}
            </span>
          ) : (
            <span className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              {stage.exercises?.length ? `${stage.exercises.length} steps • ${stage.totalChars || 0}c • ` : ''}
              {stage.recommendedWpm} WPM • {stage.requiredAccuracy}%
            </span>
          )}

          <span
            className="inline-flex items-center gap-1 text-xs font-extrabold shrink-0"
            style={{ color: isLocked ? 'var(--kp-text-soft)' : 'var(--kp-accent)' }}
          >
            {isMastered ? (
              <>
                <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                {progress?.bestWpm || 0} WPM
              </>
            ) : isCompleted ? (
              <>
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                {progress?.bestWpm || 0} WPM
              </>
            ) : !isLocked ? (
              <>
                <Play className="w-3 h-3" aria-hidden="true" />
                Start
              </>
            ) : null}
          </span>
        </div>

        {(isCompleted || isMastered) && progress?.legacyCompleted && !progress?.masteredInV2 && (
          <div
            className="inline-block text-[10px] font-bold px-2 py-0.5 rounded border"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text-muted)',
            }}
          >
            Updated, replay optional
          </div>
        )}
      </div>
    </div>
  );
}
