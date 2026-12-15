import { useNavigate } from 'react-router-dom';
import { Menu, Search, HelpCircle, Compass } from 'lucide-react';
import { useGamificationContext } from '../../context/GamificationContext';
import { AnimeMascot } from '../common/AnimeMascot';
import { ThemeSwitcher } from '../common/ThemeSwitcher';
import { RankEmblem } from '../gamification/RankEmblem';

export function TopBar({
  currentLabel,
  mobileOpen,
  onOpenDrawer,
  onOpenCommandPalette,
  onOpenShortcuts,
}) {
  const navigate = useNavigate();
  const { levelInfo, dailyMissions } = useGamificationContext();
  const claimableMissions = dailyMissions.filter((m) => m.completed && !m.claimed).length;

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
        paddingTop: 'var(--kp-topbar-py)',
        paddingBottom: 'var(--kp-topbar-py)',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
          className="lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text)',
          }}
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="lg:hidden flex items-center gap-2 min-w-0 cursor-pointer"
        >
          <AnimeMascot size={30} />
          <span className="text-sm font-extrabold truncate">KeyPilot</span>
        </button>

        <div className="hidden lg:flex items-center gap-2 text-sm font-bold truncate">
          <span>{currentLabel}</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Rank & Rewards */}
        <button
          type="button"
          onClick={() => navigate('/inventory')}
          aria-label={`Rank: ${levelInfo.rank.title}, Level ${levelInfo.level}, ${levelInfo.totalXp} XP`}
          title={`Rewards & Rank: Level ${levelInfo.level} • ${levelInfo.rank.title}`}
          className="hidden lg:inline-flex min-h-10 items-center gap-2 px-2.5 py-1 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text)',
          }}
        >
          <RankEmblem rank={levelInfo.rank} size={20} />
          <span>Lv. {levelInfo.level}</span>
          <span className="hidden xl:inline text-[11px] font-mono-typing" style={{ color: 'var(--kp-accent)' }}>
            {levelInfo.progressPct}%
          </span>
        </button>

        {/* Daily Missions */}
        <button
          type="button"
          onClick={() => navigate('/daily-missions')}
          aria-label={`Daily Missions${claimableMissions > 0 ? ` (${claimableMissions} ready to claim)` : ''}`}
          title={
            claimableMissions > 0
              ? `Daily Missions (${claimableMissions} ready to claim)`
              : 'Daily Missions'
          }
          className="relative min-h-10 min-w-10 inline-flex items-center justify-center rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: claimableMissions > 0 ? 'var(--kp-accent)' : 'var(--kp-border)',
            color: claimableMissions > 0 ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
          }}
        >
          <Compass className="w-4 h-4" aria-hidden="true" />
          {claimableMissions > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              {claimableMissions}
            </span>
          )}
        </button>

        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open Command Palette (Ctrl+K)"
            title="Search (Ctrl+K)"
            className="min-h-10 min-w-10 sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text-muted)',
            }}
          >
            <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden xl:inline text-[10px] px-1 rounded border" style={{ borderColor: 'var(--kp-border)' }}>
              Ctrl+K
            </kbd>
          </button>
        )}

        {onOpenShortcuts && (
          <button
            type="button"
            onClick={onOpenShortcuts}
            aria-label="Keyboard shortcuts (?)"
            title="Keyboard shortcuts (?)"
            className="hidden md:inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text-muted)',
            }}
          >
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}

        <div className="hidden md:block">
          <ThemeSwitcher />
        </div>
        <div className="md:hidden">
          <ThemeSwitcher variant="dropdown" />
        </div>
      </div>
    </header>
  );
}
