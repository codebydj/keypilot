import { GAME_DEFINITIONS } from '../../data/games/gameDefinitions.js';

/**
 * Computes real game-mode telemetry strictly from recorded keypilot_game_history runs.
 */
export function computeGameAnalytics(gameHistory = []) {
  const validRuns = (Array.isArray(gameHistory) ? gameHistory : []).filter(
    (r) => r && typeof r === 'object' && r.gameId
  );

  const totalGamesPlayed = validRuns.length;
  const totalGameTimeSeconds = validRuns.reduce(
    (sum, r) => sum + Math.max(0, Number(r.durationSeconds) || 0),
    0
  );
  const highestGameScore = totalGamesPlayed
    ? Math.max(...validRuns.map((r) => Number(r.score) || 0))
    : 0;
  const bestGameWpm = totalGamesPlayed
    ? Math.max(...validRuns.map((r) => Number(r.wpm) || 0))
    : 0;
  const avgGameAccuracy = totalGamesPlayed
    ? Math.round(
        (validRuns.reduce((sum, r) => sum + (Number(r.accuracy) || 0), 0) / totalGamesPlayed) * 10
      ) / 10
    : 0;
  const avgGameWpm = totalGamesPlayed
    ? Math.round(validRuns.reduce((sum, r) => sum + (Number(r.wpm) || 0), 0) / totalGamesPlayed)
    : 0;

  const titleById = new Map(GAME_DEFINITIONS.map((g) => [g.id, g.title]));
  const grouped = {};
  for (const run of validRuns) {
    if (!grouped[run.gameId]) grouped[run.gameId] = [];
    grouped[run.gameId].push(run);
  }

  const perGameProgress = [];
  let mostImprovedGame = null;

  for (const [gameId, runs] of Object.entries(grouped)) {
    const ordered = [...runs].sort(
      (a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0)
    );
    const bestScore = Math.max(...ordered.map((r) => Number(r.score) || 0));
    const bestWpm = Math.max(...ordered.map((r) => Number(r.wpm) || 0));
    const avgAcc =
      Math.round(
        (ordered.reduce((s, r) => s + (Number(r.accuracy) || 0), 0) / ordered.length) * 10
      ) / 10;
    const wins = ordered.filter((r) => r.passed !== false && !r.failedSurvival).length;

    let wpmDelta = null;
    if (ordered.length >= 2) {
      const splitIdx = Math.floor(ordered.length / 2);
      const early = ordered.slice(0, splitIdx);
      const recent = ordered.slice(splitIdx);
      const earlyAvg = early.reduce((s, r) => s + (Number(r.wpm) || 0), 0) / early.length;
      const recentAvg = recent.reduce((s, r) => s + (Number(r.wpm) || 0), 0) / recent.length;
      wpmDelta = Math.round((recentAvg - earlyAvg) * 10) / 10;

      if (
        wpmDelta > 0 &&
        (!mostImprovedGame || wpmDelta > mostImprovedGame.wpmDelta)
      ) {
        mostImprovedGame = {
          gameId,
          title: titleById.get(gameId) || ordered[0].title || gameId,
          wpmDelta,
          runsCount: ordered.length,
        };
      }
    }

    perGameProgress.push({
      gameId,
      title: titleById.get(gameId) || ordered[0].title || gameId,
      runsCount: ordered.length,
      winsCount: wins,
      winRate: Math.round((wins / ordered.length) * 100),
      bestScore,
      bestWpm,
      avgAccuracy: avgAcc,
      wpmDelta,
      lastPlayedAt: ordered[ordered.length - 1]?.timestamp || null,
    });
  }

  perGameProgress.sort((a, b) => b.runsCount - a.runsCount || b.bestScore - a.bestScore);

  const gameTrendSeries = [...validRuns]
    .sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0))
    .slice(-20)
    .map((r, idx) => ({
      index: idx + 1,
      title: titleById.get(r.gameId) || r.title || r.gameId,
      wpm: Number(r.wpm) || 0,
      accuracy: Number(r.accuracy) || 0,
      score: Number(r.score) || 0,
    }));

  return {
    totalGamesPlayed,
    totalGameTimeSeconds,
    totalGameMinutes: Math.round((totalGameTimeSeconds / 60) * 10) / 10,
    highestGameScore,
    bestGameWpm,
    avgGameWpm,
    avgGameAccuracy,
    mostImprovedGame,
    perGameProgress,
    gameTrendSeries,
  };
}
