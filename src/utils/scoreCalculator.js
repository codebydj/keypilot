/**
 * Calculates stage pass/fail, 1–5 star rating, and numerical score (up to 2000+).
 */
export function evaluateStageResult({
  wpm,
  accuracy,
  errorPercentage,
  requiredAccuracy = 80,
  recommendedWpm = 15,
  accuracyPriority = false,
}) {
  const metAccuracy = accuracy >= requiredAccuracy;
  const metSpeed = accuracyPriority ? true : wpm >= Math.max(5, Math.floor(recommendedWpm * 0.7));
  const passed = metAccuracy && metSpeed;

  let stars = 0;
  if (passed) {
    stars = 1;
    if (accuracy >= requiredAccuracy + 3 || wpm >= recommendedWpm) stars = 2;
    if (accuracy >= requiredAccuracy + 5 && wpm >= recommendedWpm) stars = 3;
    if (accuracy >= 95 && wpm >= recommendedWpm * 1.15) stars = 4;
    if (accuracy >= 98 && wpm >= recommendedWpm * 1.3) stars = 5;
  }

  // Score calculation: Accuracy (max 1000) + Speed (max 800) + Cleanliness bonus (max 200)
  const accRatio = Math.min(1, Math.max(0, accuracy / 100));
  const speedRatio = Math.min(1.25, Math.max(0, wpm / Math.max(10, recommendedWpm)));
  const errorPenalty = Math.min(200, Math.round((errorPercentage || 0) * 10));

  const rawScore =
    Math.round(accRatio * 1000) +
    Math.round(Math.min(1, speedRatio) * 800) +
    Math.max(0, 200 - errorPenalty);

  const score = passed ? rawScore : Math.round(rawScore * 0.45);

  let message = 'Stage complete! Improve accuracy to unlock the next stage.';
  if (!passed && !metAccuracy) {
    message = `You completed this stage. Reach ${requiredAccuracy}% accuracy to unlock the next stage.`;
  } else if (!passed && !metSpeed) {
    message = `Nice accuracy! Reach ${Math.max(5, Math.floor(recommendedWpm * 0.7))} WPM to pass this stage.`;
  } else if (stars === 5) {
    message = 'Outstanding typing! Five-star performance!';
  } else if (stars === 4) {
    message = 'Excellent work! Time to move on to the next stage.';
  } else if (stars === 3) {
    message = 'Great improvement! Solid speed and precision.';
  } else if (stars >= 1) {
    message = 'Stage passed! Keep practicing to earn more stars.';
  }

  return {
    passed,
    metAccuracy,
    metSpeed,
    stars,
    score,
    message,
  };
}
