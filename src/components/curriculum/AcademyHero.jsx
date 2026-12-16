import { ArrowRight, Target, Keyboard } from 'lucide-react';
import { Card } from '../ui';
import { formatStageGoal, formatStageKeysPreview } from '../../utils/lessonPresentation';

/**
 * Single top "Continue Stage X" card on LessonsPage.
 * Shows only title, focus keys, goal, and one Continue action (zero duplicate stats/mascots).
 */
export function AcademyHero({
  stats,
  recommendation,
  onStartStage,
}) {
  const recStage = recommendation?.stage;
  const stageNum = recStage?.stageNumber || 1;
  const focusKeys = formatStageKeysPreview(recStage, 6);
  const goalText = formatStageGoal(recStage);
  const ctaLabel = recommendation?.allCompleted
    ? `Replay Stage ${stageNum}`
    : recommendation?.isNewUser
    ? 'Continue Stage 1'
    : `Continue Stage ${stageNum}`;

  return (
    <Card
      as="section"
      level="hero"
      data-testid="lessons-continue-card"
      aria-label={`Continue Stage ${stageNum}`}
      className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
    >
      <div className="space-y-2 min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          <span
            className="px-2.5 py-0.5 rounded-full border"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-accent)',
            }}
          >
            {recommendation?.allCompleted
              ? 'Academy Complete'
              : `Continue Stage ${stageNum}`}
          </span>
          <span style={{ color: 'var(--kp-text-soft)' }}>
            {recStage?.sectionTitle || 'Home Row'} • {stats?.completedStages || 0}/{stats?.totalStages || 684}
          </span>
        </div>

        <h1 className="text-lg sm:text-xl font-extrabold leading-snug truncate">
          {recStage?.title || 'Posture and F and J Bumps'}
        </h1>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {focusKeys.length > 0 && (
            <div className="inline-flex items-center gap-1.5 flex-wrap" aria-label="Focus keys">
              <Keyboard className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kp-text-soft)' }} aria-hidden="true" />
              {focusKeys.map((k) => (
                <kbd
                  key={k}
                  className="px-2 py-0.5 rounded-md border text-[11px] font-mono-typing font-bold"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                >
                  {k}
                </kbd>
              ))}
            </div>
          )}

          {goalText && (
            <span
              className="inline-flex items-center gap-1 font-bold"
              style={{ color: 'var(--kp-text-muted)' }}
            >
              <Target className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              {goalText}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        data-testid="lessons-continue-btn"
        onClick={() => recStage && onStartStage?.(recStage.id)}
        className="min-h-11 px-5 py-2.5 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-transform hover:scale-[1.01]"
        style={{
          backgroundColor: 'var(--kp-accent)',
          color: 'var(--kp-accent-contrast)',
        }}
      >
        <span>{ctaLabel}</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </Card>
  );
}
