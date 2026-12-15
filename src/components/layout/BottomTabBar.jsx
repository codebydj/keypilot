import { NavLink } from 'react-router-dom';
import { Home, BookOpen, Gamepad2, Settings, Menu } from 'lucide-react';

const TABS = [
  { label: 'Home', path: '/', icon: Home, end: true },
  { label: 'Lessons', path: '/lessons', icon: BookOpen },
  { label: 'Games', path: '/games', icon: Gamepad2 },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export function BottomTabBar({ onOpenMore }) {
  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
        paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom, 0px))',
      }}
    >
      <ul className="grid grid-cols-5 items-stretch">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <li key={tab.path} className="flex">
              <NavLink
                to={tab.path}
                end={tab.end}
                className="flex-1 min-h-12 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold py-1.5 transition-colors"
                style={({ isActive }) => ({
                  color: isActive ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                })}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{tab.label}</span>
              </NavLink>
            </li>
          );
        })}

        <li className="flex">
          <button
            type="button"
            onClick={onOpenMore}
            aria-label="Open more navigation items"
            className="flex-1 min-h-12 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold py-1.5 cursor-pointer"
            style={{ color: 'var(--kp-text-muted)' }}
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
            <span>More</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
