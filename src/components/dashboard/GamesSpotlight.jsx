import { Gamepad2, Zap, Flame, Calendar, ShieldAlert, Play, ArrowRight } from 'lucide-react';
import { Card, Badge } from '../ui';
import { GAME_DEFINITIONS } from '../../data/games/gameDefinitions';

const GAME_META = {
  'speed-burst': { icon: Zap, difficulty: 'Fast' },
  'combo-mode': { icon: Flame, difficulty: 'Precision' },
  'daily-challenge': { icon: Calendar, difficulty: 'Daily' },
  'survival-mode': { icon: ShieldAlert, difficulty: 'Hard' },
};

export function GamesSpotlight({ gameHistory = [], onPlayGame, onViewAllGames }) {
  const bestByGame = {};
  for (const run of gameHistory) {
    if (!run?.gameId) continue;
    const prev = bestByGame[run.gameId] || 0;
    if ((run.score || 0) > prev) bestByGame[run.gameId] = run.score || 0;
  }

  return (
    <Card
      as="section"
      aria-label="Typing games spotlight"
      className="p-4 sm:p-5 flex flex-col justify-between gap-4"
      style={{
        borderColor: 'var(--kp-accent-pink)',
        background: 'var(--kp-bg-elevated)',
      }}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="p-2 rounded-xl border shrink-0"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
              }}
            >
              <Gamepad2 className="w-4 h-4" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
            </span>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-accent-pink)' }}>
                Arcade Spotlight
              </div>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight">Typing Games</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onViewAllGames}
            className="min-h-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold cursor-pointer"
            style={{ color: 'var(--kp-accent-pink)' }}
          >
            <span>View All Games</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {GAME_DEFINITIONS.map((game) => {
            const meta = GAME_META[game.id] || { icon: Gamepad2, difficulty: 'Arcade' };
            const Icon = meta.icon;
            const best = bestByGame[game.id];
            return (
              <div
                key={game.id}
                className="rounded-xl border p-3 flex flex-col justify-between gap-2"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border-strong)',
                }}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold truncate">
                      <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
                      <span className="truncate">{game.title}</span>
                    </span>
                    <Badge>{meta.difficulty}</Badge>
                  </div>
                  <p className="text-[11px] leading-snug line-clamp-2" style={{ color: 'var(--kp-text-muted)' }}>
                    {game.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-bold" style={{ color: 'var(--kp-text-soft)' }}>
                    {best ? `Best: ${best.toLocaleString()} pts` : 'No runs yet'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPlayGame(game.id)}
                    aria-label={`Play ${game.title}`}
                    className="min-h-9 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--kp-accent)',
                      color: 'var(--kp-accent-contrast)',
                    }}
                  >
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>Play</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
