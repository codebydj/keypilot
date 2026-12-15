export const MIN_KEY_SAMPLE_SIZE = 10;
export const MASTERY_MIN_ATTEMPTS = 20;
export const STALE_DAYS_THRESHOLD = 3;

export const KEY_CLASSIFICATIONS = [
  { id: 'excellent', min: 95, label: 'Excellent', color: '#10b981' },
  { id: 'good', min: 85, label: 'Good', color: '#84cc16' },
  { id: 'needs-practice', min: 70, label: 'Needs Practice', color: '#eab308' },
  { id: 'weak', min: 50, label: 'Weak', color: '#f97316' },
  { id: 'very-weak', min: 0, label: 'Very Weak', color: '#f43f5e' },
];

export function classifyKeyAccuracy(accuracy, totalAttempts) {
  if (!totalAttempts || totalAttempts < MIN_KEY_SAMPLE_SIZE) {
    return {
      id: 'insufficient',
      label: 'Insufficient Data',
      color: '#94a3b8',
    };
  }
  const match = KEY_CLASSIFICATIONS.find((c) => accuracy >= c.min);
  return match || KEY_CLASSIFICATIONS[KEY_CLASSIFICATIONS.length - 1];
}

export function getAdaptiveDifficultyLevel(accuracy) {
  if (accuracy < 70) {
    return {
      level: 1,
      label: 'Foundation',
      description: 'Focused single-key and simple pair drills to rebuild accuracy.',
    };
  }
  if (accuracy < 85) {
    return {
      level: 2,
      label: 'Focused Combos',
      description: 'Repeated patterns and short words targeting your weak keys.',
    };
  }
  if (accuracy < 95) {
    return {
      level: 3,
      label: 'Applied Words & Sentences',
      description: 'Natural words and short sentences to cement muscle memory.',
    };
  }
  return {
    level: 4,
    label: 'Mastery Flow',
    description: 'Mixed-context sentences to verify sustained 95%+ mastery.',
  };
}
