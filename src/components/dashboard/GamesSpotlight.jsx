import { Gamepad2, Zap, Flame, Calendar, ShieldAlert, Play, ArrowRight } from 'lucide-react';
import { Card, Badge } from '../ui';
import { useApp } from '../../context/AppContext';
import { canShowSticker, GAME_STICKER_IDS } from '../../utils/artworkPolicy';
import { Art } from '../art/Art';
import { GAME_DEFINITIONS } from '../../data/games/gameDefinitions';

const GAME_META = {
  'space-typing-race': { icon: Zap, difficulty: 'Race' },
  'falling-word-defense': { icon: ShieldAlert, difficulty: 'Defense' },
  'typing-boss-battle': { icon: Flame, difficulty: 'Boss' },
  'keyboard-dungeon': { icon: Calendar, difficulty: 'Dungeon' },
  'speed-burst': { icon: Zap, difficulty: 'Fast' },
  'combo-mode': { icon: Flame, difficulty: 'Precision' },
  'daily-challenge': { icon: Calendar, difficulty: 'Daily' },
  'survival-mode': { icon: ShieldAlert, difficulty: 'Hard' },
};

const SPOTLIGHT_IDS = ['space-typing-race', 'falling-word-defense', 'speed-burst', 'daily-challenge'];

export function GamesSpotlight({ gameHistory = [], onPlayGame, onViewAllGames }) {
  const { settings } = useApp();
  const showStickers = canShowSticker(settings?.artworkLevel || 'full');

  const bestByGame = {};
  for (const run of gameHistory) {
    if (!run?.gameId) continue;
    const prev = bestByGame[run.gameId] || 0;
    if ((run.score || 0) > prev) bestByGame[run.gameId] = run.score || 0;
  }

  return (
    <Card
      as="section"
      level="flat"
      aria-label="Typing games spotlight"
      className="p-4 flex flex-col justify-between gap-3"
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="p-2 rounded-xl border shrink-0 kp-glass-subtle"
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
            <span>View All {GAME_DEFINITIONS.length} Games</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {GAME_DEFINITIONS.filter((g) => SPOTLIGHT_IDS.includes(g.id)).map((game) => {
            const meta = GAME_META[game.id] || { icon: Gamepad2, difficulty: 'Arcade' };
            const Icon = meta.icon;
            const stickerId = GAME_STICKER_IDS[game.id];
            const best = bestByGame[game.id];
            return (
              <div
                key={game.id}
                title={game.description}
                className="kp-glass-subtle rounded-xl border p-3 flex items-center justify-between gap-2.5"
              >
                {showStickers && stickerId ? (
                  <Art
                    id={stickerId}
                    decorative
                    style={{ height: 52, width: 52 }}
                    className="object-contain shrink-0 select-none"
                  />
                ) : (
                  <span className="p-2 rounded-xl border shrink-0" style={{ borderColor: 'var(--kp-border)' }}>
                    <Icon className="w-5 h-5" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
                  </span>
                )}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs sm:text-sm font-extrabold truncate">{game.title}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge>{meta.difficulty}</Badge>
                    <span className="text-[11px] font-bold truncate" style={{ color: 'var(--kp-text-soft)' }}>
                      {best ? `${best.toLocaleString()} pts` : 'New'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPlayGame(game.id)}
                    aria-label={`Play ${game.title}`}
                    className="min-h-9 w-full inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer mt-0.5"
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
