import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  BookOpen,
  FileText,
  Code2,
  Keyboard,
  Target,
  BarChart3,
  Gamepad2,
  Settings,
  Trophy,
  Compass,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import {
  PRIMARY_NAV_ITEMS,
  SIDEBAR_SECONDARY_ITEMS,
  SECONDARY_NAV_GROUPS,
  TOP_NAV_ITEMS,
} from '../../data/navigation';
import { useApp } from '../../context/AppContext';
import { useGamificationContext } from '../../context/GamificationContext';
import { KeyPilotLogo } from '../brand/KeyPilotLogo';
import { RankEmblem } from '../gamification/RankEmblem';

export const NAV_ICONS = {
  dashboard: LayoutDashboard,
  'quick-test': Zap,
  lessons: BookOpen,
  passages: FileText,
  programmer: Code2,
  keyboard: Keyboard,
  'weak-keys': Target,
  analytics: BarChart3,
  achievements: Trophy,
  'daily-missions': Compass,
  inventory: Package,
  games: Gamepad2,
  settings: Settings,
};

export function SidebarNavList({
  onNavigate,
  touchFriendly = false,
  collapsed = false,
  includeDrawerExtras = false,
}) {
  const renderItem = (item) => {
    const Icon = NAV_ICONS[item.id] || BookOpen;
    return (
      <li key={item.id}>
        <NavLink
          to={item.path}
          end={item.path === '/'}
          onClick={onNavigate}
          title={collapsed ? item.label : undefined}
          aria-label={item.label}
          className={`w-full flex items-center rounded-xl transition-colors ${
            collapsed
              ? 'justify-center px-2 py-2.5 min-h-11'
              : touchFriendly
              ? 'gap-3 px-3.5 py-2.5 min-h-11'
              : 'gap-3 px-3.5 py-2.5 min-h-11'
          }`}
          style={({ isActive }) => ({
            backgroundColor: isActive ? 'var(--kp-bg-subtle)' : 'transparent',
            color: isActive ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
            borderLeft: isActive ? '3px solid var(--kp-accent)' : '3px solid transparent',
            fontSize: '14.5px',
            fontWeight: isActive ? 700 : 600,
          })}
        >
          <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </NavLink>
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <ul className="flex flex-col gap-1">
        {PRIMARY_NAV_ITEMS.map(renderItem)}
        {SIDEBAR_SECONDARY_ITEMS.map(renderItem)}
      </ul>

      {includeDrawerExtras && (
        <>
          <div>
            <div
              className="px-3.5 pb-1 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--kp-text-soft)' }}
            >
              Goals
            </div>
            <ul className="flex flex-col gap-1">{TOP_NAV_ITEMS.map(renderItem)}</ul>
          </div>

          {SECONDARY_NAV_GROUPS.map((group) => (
            <div key={group.id}>
              <div
                className="px-3.5 pb-1 text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--kp-text-soft)' }}
              >
                {group.label}
              </div>
              <ul className="flex flex-col gap-1">{group.items.map(renderItem)}</ul>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export function Sidebar() {
  const navigate = useNavigate();
  const { settings, updateSettings } = useApp();
  const { levelInfo } = useGamificationContext();
  const collapsed = Boolean(settings.sidebarCollapsed);

  const toggleCollapsed = () => {
    updateSettings({ sidebarCollapsed: !collapsed });
  };

  return (
    <aside
      aria-label="Sidebar"
      className={`hidden lg:flex lg:flex-col lg:shrink-0 border-r backdrop-blur-md lg:sticky lg:top-0 lg:h-dvh z-20 transition-[width] duration-200 ${
        collapsed ? 'lg:w-[72px]' : 'lg:w-[232px]'
      }`}
      style={{
        backgroundColor: 'var(--kp-glass-bg-strong)',
        borderColor: 'var(--kp-glass-border)',
      }}
    >
      <div
        className={`flex items-center shrink-0 px-3.5 py-3.5 ${
          collapsed ? 'flex-col justify-center gap-1' : 'justify-between gap-2'
        }`}
      >
        {!collapsed ? (
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-left cursor-pointer min-w-0"
          >
            <KeyPilotLogo variant="horizontal" subtitle="Typing Academy" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="KeyPilot Home"
            title="KeyPilot Dashboard"
            className="cursor-pointer mb-1.5 inline-flex items-center justify-center"
          >
            <KeyPilotLogo variant="icon" size={32} />
          </button>
        )}

        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-xl border cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2.5 py-2">
        <SidebarNavList collapsed={collapsed} />
      </nav>
      <div className="shrink-0 border-t px-2.5 py-2" style={{ borderColor: 'var(--kp-glass-border)' }}>
        <button
          type="button"
          onClick={() => navigate('/inventory')}
          aria-label={`Rank: ${levelInfo.rank.title}, Level ${levelInfo.level}, ${levelInfo.totalXp} XP`}
          title={`Rewards & Rank: Level ${levelInfo.level} • ${levelInfo.rank.title}`}
          className={`w-full min-h-10 inline-flex items-center gap-2 rounded-xl border text-xs font-bold cursor-pointer ${
            collapsed ? 'justify-center px-2' : 'px-2.5 py-1'
          }`}
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text)',
          }}
        >
          <RankEmblem rank={levelInfo.rank} size={20} />
          {!collapsed && (
            <>
              <span>Lv. {levelInfo.level}</span>
              <span className="hidden xl:inline text-[11px] font-mono-typing" style={{ color: 'var(--kp-accent)' }}>
                {levelInfo.progressPct}%
              </span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
