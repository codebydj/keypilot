import { Lock, Star, Play, RotateCcw } from 'lucide-react';

export function StageCard({ stage, progress, unlocked, onOpen }) {
  const isCompleted = Boolean(progress?.completed);
  const stars = progress?.stars || 0;

  return (
    <button
      type="button"
      disabled={!unlocked}
      onClick={() => onOpen(stage.id)}
      className={`text-left rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
        unlocked ? 'cursor-pointer hover:scale-[1.01]' : 'opacity-65 cursor-not-allowed'
      }`}
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: isCompleted ? 'var(--kp-border-strong)' : 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      <div className="space-y-1.5 w-full">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-extrabold font-mono-typing px-2 py-0.5 rounded-md"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)' }}
          >
            Stage {stage.stageNumber}
          </span>
          <span className="text-[10px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
            {stage.stageType}
          </span>
        </div>

        <h3 className="text-sm font-extrabold leading-snug line-clamp-1">{stage.title}</h3>
        <p className="text-xs line-clamp-2" style={{ color: 'var(--kp-text-muted)' }}>
          {stage.objective}
        </p>
      </div>

      <div className="w-full pt-2.5 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--kp-border)' }}>
        {isCompleted ? (
          <div className="flex items-center gap-0.5" aria-label={`${stars} of 5 stars`}>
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
        ) : !unlocked ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
            <Lock className="w-3 h-3" aria-hidden="true" />
            Locked
          </span>
        ) : (
          <span className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
            Target: {stage.recommendedWpm} WPM • {stage.requiredAccuracy}%
          </span>
        )}

        <span
          className="inline-flex items-center gap-1 text-xs font-bold"
          style={{ color: unlocked ? 'var(--kp-accent)' : 'var(--kp-text-soft)' }}
        >
          {isCompleted ? (
            <>
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              {progress.bestWpm} WPM
            </>
          ) : unlocked ? (
            <>
              <Play className="w-3 h-3" aria-hidden="true" />
              Play
            </>
          ) : null}
        </span>
      </div>
    </button>
  );
}
