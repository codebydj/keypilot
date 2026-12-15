import { useNavigate } from 'react-router-dom';
import { Menu, Zap } from 'lucide-react';
import { AnimeMascot } from '../common/AnimeMascot';
import { ThemeSwitcher } from '../common/ThemeSwitcher';

export function TopBar({ currentLabel, mobileOpen, onOpenDrawer }) {
  const navigate = useNavigate();

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 py-2.5 border-b backdrop-blur-md"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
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
          <span className="text-sm font-extrabold bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent truncate">
            KeyPilot
          </span>
        </button>

        <div className="hidden lg:flex items-center gap-2 text-sm font-bold truncate">
          <span>{currentLabel}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="hidden md:block">
          <ThemeSwitcher />
        </div>
        <div className="md:hidden">
          <ThemeSwitcher variant="dropdown" />
        </div>

        <button
          type="button"
          onClick={() => navigate('/quick-test')}
          aria-label="Start Quick Test"
          className="min-h-11 min-w-11 sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm transition-transform hover:scale-[1.01] cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Quick Test</span>
        </button>
      </div>
    </header>
  );
}
