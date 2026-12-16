import { Award, Crown, Sparkles } from 'lucide-react';
import { Card, Badge } from '../ui';
import { AnimalAvatar } from './AnimalAvatar';
import { ANIMAL_RANKS, getAnimalRankById, MIN_QUALIFYING_SESSIONS } from '../../utils/animalRank';

export function AnimalRankCard({
  status,
  historyState = null,
  variant = 'detailed', // 'detailed' | 'compact' | 'pill'
  previousRank = null,
  achievedWpm = null,
  className = '',
}) {
  const highestRank = getAnimalRankById(historyState?.highestRankId);

  if (variant === 'pill') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full border ${className}`}
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
          color: 'var(--kp-text)',
        }}
        title={
          status?.qualified
            ? `${status.rank.name} (${status.qualifyingWpm} WPM qualifying)`
            : status?.message
        }
      >
        <AnimalAvatar animalId={status?.rank?.id || null} size={18} />
        <span>
          {status?.qualified
            ? `${status.rank.name} • ${status.qualifyingWpm} WPM`
            : `Rank: ${status?.qualifiedCount || 0}/${MIN_QUALIFYING_SESSIONS}`}
        </span>
      </span>
    );
  }

  if (!status?.qualified) {
    const count = status?.qualifiedCount || 0;
    const pct = Math.round((count / MIN_QUALIFYING_SESSIONS) * 100);
    return (
      <Card
        as="section"
        aria-label="Animal speed rank"
        className={`p-4 space-y-3 ${className}`}
      >
        <div className="flex items-center gap-3.5">
          <AnimalAvatar animalId={null} size={variant === 'compact' ? 46 : 58} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold">Animal Speed Rank</h2>
              <Badge>{count} / {MIN_QUALIFYING_SESSIONS} valid</Badge>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
              {status?.message || 'Complete 3 valid typing sessions to discover your animal rank.'}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
              Requires 90%+ accuracy and completed non-zero runs.
            </p>
          </div>
        </div>
        <div
          className="h-2 w-full rounded-full overflow-hidden"
          style={{ backgroundColor: 'var(--kp-bg-subtle)' }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Animal rank qualification progress"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: 'var(--kp-accent)' }}
          />
        </div>
      </Card>
    );
  }

  const { rank, qualifyingWpm, nextRank, progress } = status;
  const isDetailed = variant === 'detailed';

  return (
    <Card
      as="section"
      aria-label="Animal speed rank"
      className={`p-4 sm:p-5 space-y-3 ${className}`}
      style={{ borderColor: 'var(--kp-border-strong)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <AnimalAvatar animalId={rank.id} size={isDetailed ? 64 : 48} />
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold leading-tight">
                {rank.name}
              </h2>
              <Badge color={rank.accentVar}>{rank.title}</Badge>
              {previousRank && previousRank.id !== rank.id && (
                <span className="text-[11px] font-bold" style={{ color: 'var(--kp-success)' }}>
                  from {previousRank.name}
                </span>
              )}
            </div>
            <div className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
              Qualifying speed: <strong style={{ color: 'var(--kp-text)' }}>{qualifyingWpm} WPM</strong>
              {typeof achievedWpm === 'number' ? ` • This run: ${achievedWpm} WPM` : ''}
            </div>
            {isDetailed && (
              <p className="text-xs" style={{ color: 'var(--kp-text-soft)' }}>
                {rank.tagline}
              </p>
            )}
          </div>
        </div>

        {highestRank && (
          <div
            className="rounded-xl border px-3 py-1.5 text-xs flex items-center gap-2 shrink-0"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-bold">Highest: {highestRank.name}</div>
              {historyState?.highestAchievedAt && (
                <div className="text-[10px]" style={{ color: 'var(--kp-text-soft)' }}>
                  {new Date(historyState.highestAchievedAt).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Progress to next animal or Dragon Max Rank */}
      {progress?.isMaxRank ? (
        <div
          className="rounded-xl border px-3 py-2 flex items-center gap-2 text-xs font-extrabold"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-accent)',
            color: 'var(--kp-accent)',
          }}
        >
          <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Maximum Animal Rank Reached — Dragon Tier (120+ WPM)</span>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--kp-text-muted)' }}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              <span>
                Next Rank: <strong>{nextRank.name}</strong> – {nextRank.minWpm} WPM
              </span>
            </span>
            <span className="font-mono-typing font-bold" style={{ color: 'var(--kp-accent)' }}>
              {qualifyingWpm} / {nextRank.minWpm} WPM ({progress.remainingWpm} WPM to go)
            </span>
          </div>
          <div
            className="h-2.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--kp-bg-subtle)' }}
            role="progressbar"
            aria-valuenow={progress.progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progress to ${nextRank.name}`}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progress.progressPct}%`,
                backgroundColor: 'var(--kp-accent)',
              }}
            />
          </div>
        </div>
      )}

      {/* Detailed Milestones, Explanation & Rank History */}
      {isDetailed && (
        <div className="pt-2 border-t space-y-2.5" style={{ borderColor: 'var(--kp-border)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
            <span>
              Qualification rule: Best WPM across {MIN_QUALIFYING_SESSIONS}+ valid sessions at 90%+ accuracy.
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5" aria-label="Animal speed rank tiers">
            {ANIMAL_RANKS.map((tierRank) => {
              const reached = qualifyingWpm >= tierRank.minWpm || (highestRank && highestRank.tier >= tierRank.tier);
              const isCur = rank.id === tierRank.id;
              return (
                <div
                  key={tierRank.id}
                  className={`rounded-xl border px-2 py-1.5 text-center ${reached ? '' : 'opacity-50'}`}
                  style={{
                    backgroundColor: isCur ? 'var(--kp-bg-elevated)' : 'var(--kp-bg-subtle)',
                    borderColor: isCur ? 'var(--kp-accent)' : 'var(--kp-border)',
                  }}
                >
                  <div className="text-[11px] font-extrabold truncate">{tierRank.name}</div>
                  <div className="text-[10px]" style={{ color: 'var(--kp-text-soft)' }}>
                    {tierRank.minWpm}{tierRank.maxWpm === Infinity ? '+' : `–${tierRank.maxWpm}`}
                  </div>
                </div>
              );
            })}
          </div>

          {Array.isArray(historyState?.history) && historyState.history.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold" style={{ color: 'var(--kp-text-soft)' }}>
                Rank History:
              </span>
              {historyState.history.map((h) => {
                const info = getAnimalRankById(h.rankId);
                return (
                  <span
                    key={`${h.rankId}_${h.achievedAt}`}
                    className="px-2 py-0.5 rounded-full border font-semibold"
                    style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                  >
                    {info?.name || h.rankId} ({h.wpm} WPM • {new Date(h.achievedAt).toLocaleDateString()})
                  </span>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
