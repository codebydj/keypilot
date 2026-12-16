/**
 * Consistent typing metrics calculation utilities.
 *
 * WPM = (Correct characters / 5) / elapsed minutes
 * Accuracy = (Correct keystrokes / Total keystrokes) * 100
 *
 * Note: Backspace is never counted as a correct keystroke, and incorrectKeystrokes
 * tracks every erroneous keystroke attempt separately from the final passage state.
 */
export function calculateTypingMetrics({
  correctChars,
  correctKeystrokes,
  incorrectKeystrokes,
  elapsedSeconds,
}) {
  const safeElapsedSeconds = Math.max(0, elapsedSeconds);
  const elapsedMinutes = safeElapsedSeconds / 60;
  const totalKeystrokes = correctKeystrokes + incorrectKeystrokes;

  // Guard against division by zero or sub-second startup spikes
  const effectiveMinutes = elapsedMinutes > 0 ? elapsedMinutes : 0;

  const wpm =
    effectiveMinutes > 0 && correctChars > 0
      ? Math.round((correctChars / 5) / effectiveMinutes)
      : 0;

  const cpm =
    effectiveMinutes > 0 && correctChars > 0
      ? Math.round(correctChars / effectiveMinutes)
      : 0;

  const accuracy =
    totalKeystrokes > 0
      ? Math.round(((correctKeystrokes / totalKeystrokes) * 100) * 10) / 10
      : 100;

  const errorPercentage =
    totalKeystrokes > 0
      ? Math.round(((incorrectKeystrokes / totalKeystrokes) * 100) * 10) / 10
      : 0;

  return {
    wpm,
    cpm,
    accuracy,
    errorPercentage,
    totalKeystrokes,
    correctKeystrokes,
    incorrectKeystrokes,
    correctChars,
    elapsedSeconds: safeElapsedSeconds,
  };
}

export function formatDuration(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function detectDevicePlatform() {
  if (typeof window === 'undefined') return 'desktop';
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
  return window.innerWidth <= 767 || coarse ? 'mobile' : 'desktop';
}

/**
 * Separates personal best WPM across desktop and mobile sessions.
 * Untagged legacy sessions default to desktop so existing records stay intact.
 */
export function computeDeviceBestSpeeds(sessions = []) {
  let desktopBestWpm = 0;
  let mobileBestWpm = 0;
  let desktopCount = 0;
  let mobileCount = 0;

  for (const s of sessions || []) {
    if (!s || typeof s !== 'object') continue;
    const wpm = Number(s.wpm) || 0;
    if (s.deviceType === 'mobile') {
      mobileCount += 1;
      if (wpm > mobileBestWpm) mobileBestWpm = wpm;
    } else {
      desktopCount += 1;
      if (wpm > desktopBestWpm) desktopBestWpm = wpm;
    }
  }

  return {
    desktopBestWpm,
    mobileBestWpm,
    desktopCount,
    mobileCount,
  };
}
