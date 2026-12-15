import { Trophy, Sparkles, ArrowRight, Calendar } from 'lucide-react';
import { Card, Badge } from '../ui';
import { useGamificationContext } from '../../context/GamificationContext';

export function DashboardAchievements({ achievements = [], onViewAll }) {
  const { monthlyStatus } = useGamificationContext();
  const unlockedList = achievements
    .filter((a) => a.unlocked)
    .sort((a, b) => new Date(b.unlockedAt || 0) - new Date(a.unlockedAt || 0));
  const latest = unlockedList[0] || null;
  const nextBadge = achievements.find((a) => !a.unlocked && !a.hidden) || null;
  const totalCount = achievements.length;
  const unlockedCount = unlockedList.length;
  const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  return (
    <Card as="section" aria-label="Achievements summary" className="p-4 space-y-3 h-full flex flex-col justify-between">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-extrabold">Achievements</h2>
          </div>
          <button
            type="button"
            onClick={onViewAll}
            className="min-h-10 inline-flex items-center gap-1 px-2 text-xs font-bold cursor-pointer"
            style={{ color: 'var(--kp-accent)' }}
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Overall progress bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span style={{ color: 'var(--kp-text-muted)' }}>
              {unlockedCount} of {totalCount} badges unlocked
            </span>
            <span style={{ color: 'var(--kp-accent)' }}>{pct}%</span>
          </div>
          <div
            className="h-2 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--kp-bg-subtle)' }}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Achievement unlock progress"
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${pct}%`, backgroundColor: 'var(--kp-accent)' }}
            />
          </div>
        </div>

        {/* Recently unlocked */}
        <div
          className="rounded-xl border p-2.5 space-y-1"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        >
          <div className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
            Latest Unlocked
          </div>
          {latest ? (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold truncate">{latest.name}</span>
              <Badge color="var(--kp-accent)">+{latest.xp} XP</Badge>
            </div>
          ) : (
            <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
              Complete your first test or lesson to unlock your first badge.
            </p>
          )}
        </div>

        {/* Next achievable badge */}
        {nextBadge && (
          <div
            className="rounded-xl border p-2.5 space-y-1"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Next Badge
              </span>
              <span className="text-[11px] font-bold" style={{ color: 'var(--kp-text-soft)' }}>
                +{nextBadge.xp} XP
              </span>
            </div>
            <div className="text-xs font-extrabold">{nextBadge.name}</div>
            <div className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
              {nextBadge.description}
            </div>
          </div>
        )}

        {monthlyStatus && (
          <div
            className="rounded-xl border px-3 py-2 flex items-center justify-between text-xs"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            <span className="inline-flex items-center gap-1.5 font-bold">
              <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              {monthlyStatus.monthTheme?.name} Badges
            </span>
            <span className="font-extrabold" style={{ color: 'var(--kp-accent)' }}>
              {monthlyStatus.earnedCount} / {monthlyStatus.totalCount}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
