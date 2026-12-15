import { CalendarRange, TrendingUp, TrendingDown, Award } from 'lucide-react';
import { Card, Badge } from '../ui';

function WeekDelta({ value, unit = '' }) {
  if (typeof value !== 'number' || Number.isNaN(value) || value === 0) return null;
  const pos = value > 0;
  const Icon = pos ? TrendingUp : TrendingDown;
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[11px] font-bold"
      style={{ color: pos ? 'var(--kp-success)' : 'var(--kp-danger)' }}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {pos ? `+${value}` : value}
      {unit} vs last week
    </span>
  );
}

export function WeeklyReviewCard({ review }) {
  if (!review) return null;

  return (
    <Card as="section" id="weekly-review" aria-label="Weekly typing review" className="kp-density-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarRange className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
          <h2 className="text-base font-bold">Weekly Review (Last 7 Days)</h2>
        </div>
        {review.isSunday && <Badge color="var(--kp-accent)">Sunday Summary</Badge>}
      </div>

      {review.sessionsCount === 0 ? (
        <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
          No sessions recorded in the past 7 days yet. Complete a run to build your weekly comparison!
        </p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border p-3 space-y-1" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>Sessions</div>
            <div className="text-xl font-extrabold">{review.sessionsCount}</div>
            {review.hasLastWeekData && <WeekDelta value={review.deltas.sessionsDelta} />}
          </div>

          <div className="rounded-xl border p-3 space-y-1" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>Practice Time</div>
            <div className="text-xl font-extrabold">{review.totalMinutes} min</div>
            {review.hasLastWeekData && <WeekDelta value={review.deltas.minutesDelta} unit="m" />}
          </div>

          <div className="rounded-xl border p-3 space-y-1" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>Best WPM</div>
            <div className="text-xl font-extrabold">{review.bestWpm} WPM</div>
            {review.hasLastWeekData && <WeekDelta value={review.deltas.bestWpmDelta} />}
          </div>

          <div className="rounded-xl border p-3 space-y-1" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[11px] font-bold uppercase flex items-center gap-1" style={{ color: 'var(--kp-text-soft)' }}>
              <Award className="w-3 h-3 text-amber-500" aria-hidden="true" />
              Most Improved Key
            </div>
            {review.mostImprovedKey ? (
              <>
                <div className="text-xl font-extrabold font-mono-typing">
                  “{review.mostImprovedKey.key.toUpperCase()}”
                </div>
                <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-success)' }}>
                  {review.mostImprovedKey.accuracy}% acc
                  {review.mostImprovedKey.delta ? ` (+${review.mostImprovedKey.delta}%)` : ''}
                </div>
              </>
            ) : (
              <div className="text-xs font-semibold pt-1" style={{ color: 'var(--kp-text-muted)' }}>
                Avg Acc: {review.avgAccuracy}%
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
