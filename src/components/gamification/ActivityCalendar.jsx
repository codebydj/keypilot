import { useState, useMemo, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { buildCalendarGridData } from '../../utils/calendarGrid';
import { pluralize } from '../../utils/format';
import { Card } from '../ui/Card';
import { Tooltip } from '../ui/Tooltip';

export function ActivityCalendar({ streaks, compact = false }) {
  const { dayMap = {}, currentStreak = 0, longestStreak = 0, totalActiveDays = 0 } = streaks || {};
  const [selectedDay, setSelectedDay] = useState(null);
  const [isMdUp, setIsMdUp] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(min-width: 768px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 768px)');
    setIsMdUp(mq.matches);
    const onChange = (e) => setIsMdUp(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const totalWeeks = isMdUp ? 16 : 12;

  const { weeks, monthLabels } = useMemo(
    () => buildCalendarGridData(dayMap, totalWeeks),
    [dayMap, totalWeeks]
  );

  const legendTiers = [
    { cls: 'kp-cal-tier-0', label: '0 sessions' },
    { cls: 'kp-cal-tier-1', label: '1 session' },
    { cls: 'kp-cal-tier-2', label: '2–3 sessions' },
    { cls: 'kp-cal-tier-3', label: '4–5 sessions' },
    { cls: 'kp-cal-tier-4', label: '6+ sessions' },
  ];

  return (
    <Card
      as="section"
      aria-label="Activity calendar"
      className={compact ? 'p-3.5 space-y-2 h-full flex flex-col justify-between' : 'p-4 space-y-3'}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
          <h2 className={compact ? 'text-sm font-bold' : 'text-sm sm:text-base font-bold'}>
            Practice Activity ({totalWeeks} Weeks)
          </h2>
        </div>

        <div className="flex flex-wrap gap-2.5 sm:gap-3 text-[11px] sm:text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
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

      {/* Container-query fixed-size 7-row calendar grid */}
      <div
        className="w-full"
        style={{
          containerType: 'inline-size',
          '--weeks': totalWeeks,
          '--label-w': compact ? '1.75rem' : '2rem',
          '--cell-gap': compact ? '3px' : '4px',
          '--cell': compact
            ? 'clamp(11px, calc((100cqw - var(--label-w) - 6px - (var(--weeks) - 1) * var(--cell-gap)) / var(--weeks)), 16px)'
            : 'clamp(12px, calc((100cqw - var(--label-w) - 8px - (var(--weeks) - 1) * var(--cell-gap)) / var(--weeks)), 20px)',
        }}
      >
        <div className="flex flex-col items-start gap-1">
          {/* Month labels row */}
          <div className="flex items-end gap-2">
            <div style={{ width: 'var(--label-w)' }} aria-hidden="true" />
            <div
              className="grid text-[10px] sm:text-[11px] font-bold"
              style={{
                gridTemplateColumns: 'repeat(var(--weeks), var(--cell))',
                gap: 'var(--cell-gap)',
                color: 'var(--kp-text-soft)',
              }}
            >
              {monthLabels.map((lbl, idx) => (
                <span key={idx} className="overflow-visible whitespace-nowrap leading-none">
                  {lbl}
                </span>
              ))}
            </div>
          </div>

          {/* Weekday labels + fixed-cell 7-row calendar */}
          <div className="flex items-start gap-2">
            <div
              className="grid text-[10px] font-semibold items-center shrink-0"
              style={{
                width: 'var(--label-w)',
                gridTemplateRows: 'repeat(7, var(--cell))',
                gap: 'var(--cell-gap)',
                color: 'var(--kp-text-soft)',
              }}
            >
              <span />
              <span>Mon</span>
              <span />
              <span>Wed</span>
              <span />
              <span>Fri</span>
              <span />
            </div>

            <div
              className="grid"
              style={{
                gridTemplateColumns: 'repeat(var(--weeks), var(--cell))',
                gap: 'var(--cell-gap)',
              }}
            >
              {weeks.map((week, wIdx) => (
                <div
                  key={wIdx}
                  className="grid"
                  style={{
                    gridTemplateRows: 'repeat(7, var(--cell))',
                    gap: 'var(--cell-gap)',
                  }}
                >
                  {week.map((day) => {
                    if (day.isFuture) {
                      return (
                        <div
                          key={day.key}
                          style={{ width: 'var(--cell)', height: 'var(--cell)' }}
                          aria-hidden="true"
                        />
                      );
                    }
                    const tooltipText = `${day.key}: ${day.minutes}m practiced • ${day.xp} XP`;
                    return (
                      <Tooltip
                        key={day.key}
                        content={tooltipText}
                        className="block"
                        triggerClassName="block w-full h-full"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedDay(day)}
                          aria-label={tooltipText}
                          data-today={day.isToday ? 'true' : undefined}
                          data-tier={day.tierClass}
                          style={{
                            width: 'var(--cell)',
                            height: 'var(--cell)',
                            borderColor:
                              selectedDay?.key === day.key
                                ? 'var(--kp-accent)'
                                : day.isToday
                                ? 'var(--kp-accent-pink)'
                                : undefined,
                          }}
                          className={`kp-cal-cell ${day.tierClass} block rounded-[3px] transition-transform hover:scale-110 cursor-pointer`}
                        />
                      </Tooltip>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Selected day readout + Less -> More legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
        <div>
          {selectedDay ? (
            <span>
              <strong>{selectedDay.key}</strong>: {selectedDay.minutes} min practiced •{' '}
              {pluralize(selectedDay.sessions, 'session')} • {selectedDay.xp} XP
            </span>
          ) : (
            <span className="hidden sm:inline">Hover or tap any day for minutes and XP.</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 ml-auto">
          <span style={{ color: 'var(--kp-text-soft)' }}>Less</span>
          {legendTiers.map((tier) => (
            <span
              key={tier.cls}
              title={tier.label}
              className={`kp-cal-cell ${tier.cls} w-3 h-3 rounded-[3px] inline-block`}
              aria-hidden="true"
            />
          ))}
          <span style={{ color: 'var(--kp-text-soft)' }}>More</span>
        </div>
      </div>
    </Card>
  );
}
