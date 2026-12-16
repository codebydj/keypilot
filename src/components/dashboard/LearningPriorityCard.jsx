import { Play, ArrowRight } from 'lucide-react';
import { Card } from '../ui';
import { CharacterDisplay } from '../companion/CharacterDisplay';
import { MangaBubble } from '../companion/MangaBubble';
import { DifficultyBadge } from '../curriculum/DifficultyBadge';
import { resolveStageDifficultyTier } from '../../utils/lessonPresentation';

export function LearningPriorityCard({
  hasProgress,
  stage,
  completedStages,
  totalStages,
  motivationTip = '',
  recommendationReason = '',
  secondaryAction = null,
  onStartStage,
  onSecondaryAction = null,
  onBrowseLessons,
}) {
  const completionPct = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;
  const difficultyTier = resolveStageDifficultyTier(stage);

  return (
    <Card
      as="section"
      level="raised"
      aria-label="Your next lesson"
      className="p-4 sm:p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <CharacterDisplay
            character="hana"
            expression={hasProgress ? 'focused' : 'cheer'}
            size={116}
            variant="main"
            animate="hover"
            decorative
            framed={false}
            className="!h-[96px] sm:!h-[116px]"
            imgClassName="!h-full !w-auto"
          />
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
                Your Next Lesson
              </div>
              <DifficultyBadge tier={difficultyTier} />
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold leading-tight">
              {stage
                ? `Stage ${stage.stageNumber} – ${stage.title}`
                : 'Stage 1 – Home Row Posture & Anchors'}
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--kp-text-muted)' }}>
              {recommendationReason ||
                (hasProgress
                  ? `Continue where you left off in ${stage?.sectionTitle || 'the Academy'}.`
                  : 'Start here with simple home-row keys to build comfort and accuracy.')}
            </p>
            {motivationTip && (
              <MangaBubble variant="thought" tailPosition="left" compact className="mt-1 w-fit max-w-xl">
                {motivationTip}
              </MangaBubble>
            )}

            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span style={{ color: 'var(--kp-text-muted)' }}>
                  Academy Progress: {completedStages} of {totalStages} stages completed
                </span>
                <span style={{ color: 'var(--kp-accent)' }}>{completionPct}%</span>
              </div>
              <div
                className="h-2 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--kp-bg-subtle)' }}
                role="progressbar"
                aria-valuenow={completionPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Academy completion percentage"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(completionPct, hasProgress ? 3 : 0)}%`,
                    backgroundColor: 'var(--kp-accent)',
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
              <button
                type="button"
                onClick={onStartStage}
                className="min-h-11 inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-extrabold cursor-pointer shadow-sm transition-transform hover:scale-[1.01]"
                style={{
                  backgroundColor: 'var(--kp-accent)',
                  color: 'var(--kp-accent-contrast)',
                }}
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>{hasProgress ? 'Continue' : 'Start Learning'}</span>
              </button>

              <button
                type="button"
                onClick={onBrowseLessons}
                className="min-h-11 kp-glass-subtle inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ color: 'var(--kp-text)' }}
              >
                <span>All Lessons</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {secondaryAction && onSecondaryAction && (
                <button
                  type="button"
                  onClick={() => onSecondaryAction(secondaryAction)}
                  className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border-strong)',
                    color: 'var(--kp-accent)',
                  }}
                >
                  <span>{secondaryAction.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
