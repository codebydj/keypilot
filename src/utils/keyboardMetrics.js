/**
 * Normalizes a character for key-level statistics tracking.
 * Uppercase letters A-Z normalize to lowercase a-z so letter accuracy
 * aggregates consistently, while symbols and digits retain their own key.
 */
export function normalizeKeyForStats(char) {
  if (typeof char !== 'string' || char.length === 0) return null;
  if (char >= 'A' && char <= 'Z') {
    return char.toLowerCase();
  }
  return char;
}

export function getHeatmapTier(stat) {
  if (!stat || !stat.total) {
    return {
      id: 'untested',
      label: 'No data',
      bg: 'var(--kp-bg-subtle)',
      border: 'var(--kp-border)',
      text: 'var(--kp-text-muted)',
    };
  }
  const acc = stat.accuracy ?? 0;
  if (acc >= 95) {
    return {
      id: 'excellent',
      label: '95–100%',
      bg: 'rgba(16, 185, 129, 0.24)',
      border: 'rgba(16, 185, 129, 0.55)',
      text: 'var(--kp-text)',
    };
  }
  if (acc >= 85) {
    return {
      id: 'good',
      label: '85–94%',
      bg: 'rgba(132, 204, 22, 0.24)',
      border: 'rgba(132, 204, 22, 0.55)',
      text: 'var(--kp-text)',
    };
  }
  if (acc >= 70) {
    return {
      id: 'fair',
      label: '70–84%',
      bg: 'rgba(234, 179, 8, 0.24)',
      border: 'rgba(234, 179, 8, 0.55)',
      text: 'var(--kp-text)',
    };
  }
  if (acc >= 50) {
    return {
      id: 'weak',
      label: '50–69%',
      bg: 'rgba(249, 115, 22, 0.25)',
      border: 'rgba(249, 115, 22, 0.55)',
      text: 'var(--kp-text)',
    };
  }
  return {
    id: 'critical',
    label: '< 50%',
    bg: 'rgba(244, 63, 94, 0.26)',
    border: 'rgba(244, 63, 94, 0.6)',
    text: 'var(--kp-text)',
  };
}

export function getLatencyHeatmapTier(timingStat, baselineLatencyMs = 180) {
  if (!timingStat || !timingStat.attempts || !timingStat.avgLatencyMs) {
    return {
      id: 'untested',
      label: 'No data',
      bg: 'var(--kp-bg-subtle)',
      border: 'var(--kp-border)',
      text: 'var(--kp-text-muted)',
    };
  }
  const base = Math.max(90, baselineLatencyMs || 180);
  const avg = timingStat.avgLatencyMs;
  if (avg <= Math.max(120, Math.round(base * 0.85))) {
    return {
      id: 'fast',
      label: 'Fast',
      bg: 'rgba(16, 185, 129, 0.24)',
      border: 'rgba(16, 185, 129, 0.55)',
      text: 'var(--kp-text)',
    };
  }
  if (avg <= Math.max(185, Math.round(base * 1.1))) {
    return {
      id: 'steady',
      label: 'Steady',
      bg: 'rgba(132, 204, 22, 0.24)',
      border: 'rgba(132, 204, 22, 0.55)',
      text: 'var(--kp-text)',
    };
  }
  if (avg <= Math.max(250, Math.round(base * 1.3))) {
    return {
      id: 'moderate',
      label: 'Moderate',
      bg: 'rgba(234, 179, 8, 0.24)',
      border: 'rgba(234, 179, 8, 0.55)',
      text: 'var(--kp-text)',
    };
  }
  if (avg <= Math.max(350, Math.round(base * 1.55))) {
    return {
      id: 'slow',
      label: 'Slow',
      bg: 'rgba(249, 115, 22, 0.25)',
      border: 'rgba(249, 115, 22, 0.55)',
      text: 'var(--kp-text)',
    };
  }
  return {
    id: 'very-slow',
    label: 'Very Slow',
    bg: 'rgba(244, 63, 94, 0.26)',
    border: 'rgba(244, 63, 94, 0.6)',
    text: 'var(--kp-text)',
  };
}

export function getMostDifficultKeys(sessionAttempts = {}, limit = 5) {
  return Object.entries(sessionAttempts)
    .map(([key, stat]) => ({
      key,
      total: stat.total,
      correct: stat.correct,
      incorrect: stat.incorrect,
      accuracy: stat.total > 0 ? Math.round((stat.correct / stat.total) * 1000) / 10 : 100,
    }))
    .filter((item) => item.incorrect > 0)
    .sort((a, b) => b.incorrect - a.incorrect || a.accuracy - b.accuracy)
    .slice(0, limit);
}
