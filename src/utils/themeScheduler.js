export function parseTimeToMinutes(hhmm = '06:00', fallbackMinutes = 360) {
  if (typeof hhmm !== 'string') return fallbackMinutes;
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return fallbackMinutes;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return fallbackMinutes;
  }
  return hh * 60 + mm;
}

/**
 * Determines active theme ID based on local wall-clock time when theme scheduling is enabled.
 */
export function resolveScheduledTheme({
  enabled = false,
  dayTheme = 'shonen-sunrise',
  nightTheme = 'moonlit-shrine',
  dayStart = '06:00',
  nightStart = '19:00',
  now = new Date(),
} = {}) {
  if (!enabled) return null;
  const mins = now.getHours() * 60 + now.getMinutes();
  const dStart = parseTimeToMinutes(dayStart, 360);
  const nStart = parseTimeToMinutes(nightStart, 1140);

  let isDay;
  if (dStart === nStart) {
    isDay = true;
  } else if (dStart < nStart) {
    isDay = mins >= dStart && mins < nStart;
  } else {
    isDay = mins >= dStart || mins < nStart;
  }

  return isDay ? dayTheme : nightTheme;
}
