import { Gamepad2, Trophy, Clock, Target, TrendingUp, Gauge } from 'lucide-react';
import { Card, StatTile, Badge } from '../ui';
import { computeGameAnalytics } from '../../utils/games/gameAnalytics';
import { formatDuration } from '../../utils/typingMetrics';

export function GameAnalyticsSection({ gameHistory = [], onPlayGames }) {
  const summary = computeGameAnalytics(gameHistory);

  return (
    <Card as="section" aria-label="Arcade game analytics" className="kp-density-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <Gamepad2 className="w-4 h-4" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
            Typing Games Analytics
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            Performance breakdown across your arcade &amp; adaptive battle runs.
          </p>
        </div>
        {onPlayGames && (
          <button
            type="button"
            onClick={onPlayGames}
            className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-accent)',
            }}
          >
            Open Arcade
          </button>
        )}
      </div>

      {summary.totalGamesPlayed === 0 ? (
        <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
          No game runs recorded yet. Complete a match in Games to unlock mode-by-mode game analytics!
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <StatTile label="Games Played" value={summary.totalGamesPlayed} icon={Gamepad2} />
            <StatTile label="Game Time" value={formatDuration(summary.totalGameTimeSeconds)} icon={Clock} />
            <StatTile label="Highest Score" value={summary.highestGameScore.toLocaleString()} icon={Trophy} />
            <StatTile label="Best Game WPM" value={summary.bestGameWpm} icon={Gauge} />
            <StatTile label="Avg Accuracy" value={`${summary.avgGameAccuracy}%`} icon={Target} />
          </div>

          {summary.mostImprovedGame && (
            <div
              className="rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
            >
              <span className="inline-flex items-center gap-1.5 font-bold">
                <TrendingUp className="w-4 h-4" style={{ color: 'var(--kp-success)' }} aria-hidden="true" />
                Most Improved Game: <span style={{ color: 'var(--kp-accent)' }}>{summary.mostImprovedGame.title}</span>
              </span>
              <Badge>+{summary.mostImprovedGame.wpmDelta} WPM trend ({summary.mostImprovedGame.runsCount} runs)</Badge>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {summary.perGameProgress.map((item) => (
              <div
                key={item.gameId}
                className="rounded-xl border p-3 space-y-1.5 text-xs"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-extrabold truncate">{item.title}</span>
                  <Badge>{item.runsCount} runs</Badge>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
                  <span>Best Score: <strong style={{ color: 'var(--kp-text)' }}>{item.bestScore}</strong></span>
                  <span>Best WPM: <strong style={{ color: 'var(--kp-text)' }}>{item.bestWpm}</strong></span>
                  <span>Avg Acc: <strong style={{ color: 'var(--kp-text)' }}>{item.avgAccuracy}%</strong></span>
                  <span>Win Rate: <strong style={{ color: 'var(--kp-text)' }}>{item.winRate}%</strong></span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
