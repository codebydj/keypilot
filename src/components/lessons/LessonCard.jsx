import { CheckCircle2, Lock, Play, RotateCcw } from 'lucide-react';

const DIFFICULTY_STYLES = {
  BEGINNER: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  INTERMEDIATE: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/25',
  ADVANCED: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/25',
};

export function LessonCard({ lesson, progress, unlocked, onStart }) {
  const isCompleted = Boolean(progress?.completed);
  const diffStyle = DIFFICULTY_STYLES[lesson.difficulty] || DIFFICULTY_STYLES.BEGINNER;

  return (
    <div
      className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
        unlocked ? '' : 'opacity-75'
      }`}
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: isCompleted ? 'var(--kp-border-strong)' : 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
            Level {lesson.level}
          </span>
          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${diffStyle}`}>
            {lesson.difficulty}
          </span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-extrabold leading-snug">{lesson.title}</h3>
          {isCompleted ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" aria-label="Completed" />
          ) : !unlocked ? (
            <Lock className="w-4 h-4 shrink-0" style={{ color: 'var(--kp-text-soft)' }} aria-label="Locked" />
          ) : null}
        </div>

        <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
          {lesson.objective}
        </p>

        <div className="flex flex-wrap gap-1 pt-1">
          {lesson.targetChars.slice(0, 8).map((ch) => (
            <span
              key={ch}
              className="px-2 py-0.5 rounded-md border text-[11px] font-mono-typing font-semibold"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              {ch}
            </span>
          ))}
          {lesson.targetChars.length > 8 && (
            <span className="text-[11px] font-semibold px-1.5 py-0.5" style={{ color: 'var(--kp-text-soft)' }}>
              +{lesson.targetChars.length - 8}
            </span>
          )}
        </div>
      </div>

      <div className="pt-3 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--kp-border)' }}>
        {isCompleted ? (
          <div className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            Best: <strong style={{ color: 'var(--kp-accent)' }}>{progress.bestWpm} WPM</strong> •{' '}
            {progress.bestAccuracy}%
          </div>
        ) : !unlocked ? (
          <div className="text-xs" style={{ color: 'var(--kp-text-soft)' }}>
            Complete Level {lesson.level - 1} to unlock
          </div>
        ) : (
          <div className="text-xs font-medium" style={{ color: 'var(--kp-text-soft)' }}>
            Ready to start
          </div>
        )}

        <button
          type="button"
          disabled={!unlocked}
          onClick={() => onStart(lesson.id)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            unlocked ? 'cursor-pointer hover:scale-[1.02]' : 'cursor-not-allowed opacity-50'
          }`}
          style={{
            backgroundColor: isCompleted ? 'var(--kp-bg-subtle)' : 'var(--kp-accent)',
            color: isCompleted ? 'var(--kp-accent)' : 'var(--kp-accent-contrast)',
          }}
        >
          {isCompleted ? (
            <>
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Practice Again
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Start
            </>
          )}
        </button>
      </div>
    </div>
  );
}
