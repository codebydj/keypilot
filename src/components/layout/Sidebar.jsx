import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  BookOpen,
  FileText,
  Keyboard,
  Target,
  BarChart3,
  Gamepad2,
  Settings,
  Flame,
  Trophy,
  Compass,
  Package,
} from 'lucide-react';
import { NAV_ITEMS } from '../../context/AppContext';
import { useGamificationContext } from '../../context/GamificationContext';
import { pluralize } from '../../utils/format';
import { ThemeSwitcher } from '../common/ThemeSwitcher';
import { AnimeMascot } from '../common/AnimeMascot';
import { RankEmblem } from '../gamification/RankEmblem';

export const NAV_ICONS = {
  dashboard: LayoutDashboard,
  'quick-test': Zap,
  lessons: BookOpen,
  passages: FileText,
  keyboard: Keyboard,
  'weak-keys': Target,
  analytics: BarChart3,
  achievements: Trophy,
  'daily-missions': Compass,
  inventory: Package,
  games: Gamepad2,
  settings: Settings,
};

export function SidebarNavList({ onNavigate }) {
  return (
    <ul className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = NAV_ICONS[item.id];
        return (
          <li key={item.id}>
            <NavLink
              to={item.path}
              end={item.path === '/'}
              onClick={onNavigate}
              className="w-full min-h-11 flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all"
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--kp-bg-subtle)' : 'transparent',
                color: isActive ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                borderLeft: isActive ? '3px solid var(--kp-accent)' : '3px solid transparent',
              })}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}

export function Sidebar() {
  const navigate = useNavigate();
  const { streaks, levelInfo } = useGamificationContext();

  return (
    <aside
      className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r sticky top-0 h-dvh relative z-20"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
      }}
    >
      <div className="p-5 pb-3 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-3 px-1 text-left cursor-pointer w-full"
        >
          <AnimeMascot size={44} />
          <div>
            <div className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">
              KeyPilot
            </div>
            <div className="text-xs font-medium" style={{ color: 'var(--kp-text-soft)' }}>
              Adaptive Typing Tutor
            </div>
          </div>
        </button>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-4 py-2">
        <SidebarNavList />
      </nav>

      <div className="p-4 pt-3 border-t space-y-3 shrink-0" style={{ borderColor: 'var(--kp-border)' }}>
        <div
          className="flex items-center justify-between px-3 py-2 rounded-xl border-2 text-xs font-bold"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-pink-500" aria-hidden="true" />
            {pluralize(streaks.currentStreak, 'day')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RankEmblem rank={levelInfo.rank} size={20} />
            Lv. {levelInfo.level}
          </span>
        </div>
        <ThemeSwitcher compact />
      </div>
    </aside>
  );
}
