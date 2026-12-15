import { useState, useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { getLocalDateKey } from '../../data/missions/dailyMissions';
import { pluralize } from '../../utils/format';
import { Card } from '../ui/Card';
import { Tooltip } from '../ui/Tooltip';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function ActivityCalendar({ streaks }) {
  const { dayMap = {}, currentStreak = 0, longestStreak = 0, totalActiveDays = 0 } = streaks || {};
  const [selectedDay, setSelectedDay] = useState(null);

  const { weeks, monthLabels } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Build 16 full weeks (Sun-Sat) ending on the Saturday of the current week
    const endSaturday = new Date(today);
    endSaturday.setDate(today.getDate() + (6 - today.getDay()));

    const totalWeeks = 16;
    const startSunday = new Date(endSaturday);
    startSunday.setDate(endSaturday.getDate() - (totalWeeks * 7 - 1));

    const builtWeeks = [];
    const labels = [];
    let lastMonth = -1;

    for (let w = 0; w < totalWeeks; w++) {
      const weekCols = [];
      let weekMonthLabel = '';
      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(startSunday);
        cellDate.setDate(startSunday.getDate() + w * 7 + d);
        const isFuture = cellDate > today;
        const key = getLocalDateKey(cellDate);
        const entry = dayMap[key];

        if (d === 0 && cellDate.getMonth() !== lastMonth) {
          weekMonthLabel = MONTH_NAMES[cellDate.getMonth()];
          lastMonth = cellDate.getMonth();
        }

        weekCols.push({
          key,
          isFuture,
          sessions: entry?.sessions || 0,
          minutes: entry ? Math.round((entry.seconds / 60) * 10) / 10 : 0,
          xp: entry?.xp || 0,
        });
      }
      builtWeeks.push(weekCols);
      labels.push(weekMonthLabel);
    }

    return { weeks: builtWeeks, monthLabels: labels };
  }, [dayMap]);

  const getCellBg = (day) => {
    if (day.isFuture) return 'transparent';
    if (day.sessions === 0) return 'var(--kp-bg-subtle)';
    if (day.sessions === 1) return 'rgba(167, 139, 250, 0.42)';
    if (day.sessions <= 3) return 'rgba(139, 92, 246, 0.7)';
    return 'var(--kp-accent)';
  };

  const legendLevels = [
    'var(--kp-bg-subtle)',
    'rgba(167, 139, 250, 0.42)',
    'rgba(139, 92, 246, 0.7)',
    'var(--kp-accent)',
  ];

  return (
    <Card as="section" aria-label="Activity calendar" className="p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-purple-500" aria-hidden="true" />
          <h2 className="text-base font-bold">Practice Activity (16 Weeks)</h2>
        </div>

        <div className="flex flex-wrap gap-3 sm:gap-4 text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
          <span>
            Active: <strong style={{ color: 'var(--kp-text)' }}>{pluralize(totalActiveDays, 'day')}</strong>
          </span>
          <span>
            Current: <strong style={{ color: 'var(--kp-accent)' }}>{pluralize(currentStreak, 'day')}</strong>
          </span>
          <span>
            Longest: <strong style={{ color: 'var(--kp-text)' }}>{pluralize(longestStreak, 'day')}</strong>
          </span>
        </div>
      </div>

      {/* Month labels + weekday labels + full-width grid */}
      <div className="w-full space-y-1.5">
        <div className="grid grid-cols-[2rem_1fr] gap-2 items-end">
          <div aria-hidden="true" />
          <div
            className="grid gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-bold"
            style={{
              gridTemplateColumns: 'repeat(16, minmax(0, 1fr))',
              color: 'var(--kp-text-soft)',
            }}
          >
            {monthLabels.map((lbl, idx) => (
              <span key={idx} className="truncate">
                {lbl}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[2rem_1fr] gap-2 items-stretch">
          {/* Mon / Wed / Fri weekday labels */}
          <div className="grid grid-rows-7 gap-1 sm:gap-1.5 text-[10px] font-semibold items-center" style={{ color: 'var(--kp-text-soft)' }}>
            <span />
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
          </div>

          {/* Stretched 16x7 activity cells */}
          <div
            className="grid gap-1 sm:gap-1.5"
            style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
          >
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1 sm:gap-1.5">
                {week.map((day) => {
                  if (day.isFuture) {
                    return <div key={day.key} className="w-full aspect-square" aria-hidden="true" />;
                  }
                  const tooltipText = `${day.key}: ${day.minutes}m practiced • ${day.xp} XP`;
                  return (
                    <Tooltip key={day.key} content={tooltipText}>
                      <button
                        type="button"
                        onClick={() => setSelectedDay(day)}
                        aria-label={tooltipText}
                        className="w-full aspect-square rounded-[3px] sm:rounded-xs border transition-transform hover:scale-110 cursor-pointer"
                        style={{
                          backgroundColor: getCellBg(day),
                          borderColor:
                            selectedDay?.key === day.key ? 'var(--kp-accent)' : 'var(--kp-border)',
                        }}
                      />
                    </Tooltip>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tap details on mobile + Less -> More legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
        <div>
          {selectedDay ? (
            <span>
              <strong>{selectedDay.key}</strong>: {selectedDay.minutes} min practiced •{' '}
              {pluralize(selectedDay.sessions, 'session')} • {selectedDay.xp} XP
            </span>
          ) : (
            <span className="hidden sm:inline">Hover or tap any day to view minutes and XP earned.</span>
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 ml-auto font-semibold">
          <span>Less</span>
          {legendLevels.map((bg, i) => (
            <span
              key={i}
              className="w-3 h-3 rounded-xs border"
              style={{ backgroundColor: bg, borderColor: 'var(--kp-border)' }}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </Card>
  );
}
