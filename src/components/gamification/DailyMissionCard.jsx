import { CheckCircle2, Gift } from 'lucide-react';

export function DailyMissionCard({ mission, onClaim, compact = false }) {
  if (compact) {
    return (
      <div
        className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: mission.completed ? 'var(--kp-border-strong)' : 'var(--kp-border)',
        }}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold truncate">{mission.title}</span>
            <span className="text-[11px] font-bold shrink-0" style={{ color: 'var(--kp-text-soft)' }}>
              {Math.min(mission.current, mission.target)}/{mission.target}
            </span>
          </div>
          <progress
            className="kp-progress"
            value={mission.pct}
            max={100}
            aria-label={`${mission.title} progress`}
          />
        </div>

        <div className="shrink-0">
          {mission.completed && !mission.claimed ? (
            <button
              type="button"
              onClick={() => onClaim(mission.id)}
              className="min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              <Gift className="w-3 h-3" aria-hidden="true" />
              +{mission.xpReward} XP
            </button>
          ) : mission.claimed ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500 px-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              Done
            </span>
          ) : (
            <span
              className="text-[11px] font-bold px-2 py-0.5 rounded-full inline-block"
              style={{ backgroundColor: 'var(--kp-bg-elevated)', color: 'var(--kp-accent)' }}
            >
              +{mission.xpReward} XP
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-2xl border p-4 space-y-2.5"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: mission.completed ? 'var(--kp-border-strong)' : 'var(--kp-border)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold">{mission.title}</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            {mission.description}
          </p>
        </div>
        <span
          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)' }}
        >
          +{mission.xpReward} XP
        </span>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
          <span>
            {Math.min(mission.current, mission.target)} / {mission.target}
          </span>
          <span>{mission.pct}%</span>
        </div>
        <progress
          className="kp-progress"
          value={mission.pct}
          max={100}
          aria-label={`${mission.title} progress`}
        />
      </div>

      {mission.completed && !mission.claimed && (
        <button
          type="button"
          onClick={() => onClaim(mission.id)}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          <Gift className="w-3.5 h-3.5" aria-hidden="true" />
          Claim +{mission.xpReward} XP
        </button>
      )}

      {mission.claimed && (
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          Reward Claimed
        </div>
      )}
    </div>
  );
}
