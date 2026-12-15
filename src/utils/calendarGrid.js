import { getLocalDateKey } from '../data/missions/dailyMissions.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getCalendarTierClass(day) {
  if (!day || day.isFuture) return 'kp-cal-future';
  if ((day.sessions || 0) <= 0) return 'kp-cal-tier-0';
  if (day.sessions === 1) return 'kp-cal-tier-1';
  if (day.sessions <= 3) return 'kp-cal-tier-2';
  if (day.sessions <= 5) return 'kp-cal-tier-3';
  return 'kp-cal-tier-4';
}

export function buildCalendarGridData(dayMap = {}, totalWeeks = 16, todayDate = new Date()) {
  const today = new Date(todayDate);
  today.setHours(0, 0, 0, 0);
  const todayKey = getLocalDateKey(today);

  const endSaturday = new Date(today);
  endSaturday.setDate(today.getDate() + (6 - today.getDay()));

  const startSunday = new Date(endSaturday);
  startSunday.setDate(endSaturday.getDate() - (totalWeeks * 7 - 1));

  const weeks = [];
  const monthLabels = [];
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

      const dayData = {
        key,
        isToday: key === todayKey,
        isFuture,
        sessions: entry?.sessions || 0,
        minutes: entry ? Math.round((entry.seconds / 60) * 10) / 10 : 0,
        xp: entry?.xp || 0,
      };
      dayData.tierClass = getCalendarTierClass(dayData);
      weekCols.push(dayData);
    }
    weeks.push(weekCols);
    monthLabels.push(weekMonthLabel);
  }

  return { weeks, monthLabels, todayKey };
}
