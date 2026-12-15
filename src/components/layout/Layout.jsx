import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { NAV_ITEMS } from '../../context/AppContext';
import { AnimeMascot } from '../common/AnimeMascot';
import { ThemeSwitcher } from '../common/ThemeSwitcher';
import { Drawer } from '../ui/Drawer';
import { Sidebar, SidebarNavList } from './Sidebar';
import { TopBar } from './TopBar';
import { BottomTabBar } from './BottomTabBar';
import { AmbientEffects } from '../effects/AmbientEffects';
import { SparkleBurstCanvas } from '../effects/SparkleBurstCanvas';
import { BackupReminderBanner } from '../common/BackupReminderBanner';

export function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const currentItem =
    NAV_ITEMS.find((item) =>
      item.path === '/'
        ? location.pathname === '/'
        : location.pathname.startsWith(item.path) ||
          (item.path === '/lessons' && location.pathname.startsWith('/academy'))
    ) || NAV_ITEMS[0];

  const isTypingFocusRoute =
    location.pathname.startsWith('/quick-test') ||
    location.pathname.startsWith('/lessons/') ||
    location.pathname.startsWith('/academy/');

  // Close drawer automatically on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row relative">
      <AmbientEffects />
      <SparkleBurstCanvas />
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col min-h-dvh relative z-10">
        <TopBar
          currentLabel={currentItem.label}
          mobileOpen={mobileOpen}
          onOpenDrawer={() => setMobileOpen(true)}
        />

        <Drawer
          isOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ariaLabel="Navigation menu"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AnimeMascot size={36} />
                <span className="font-extrabold text-base bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">
                  KeyPilot
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border cursor-pointer"
                style={{
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text-muted)',
                }}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile Primary">
              <SidebarNavList onNavigate={() => setMobileOpen(false)} />
            </nav>
          </div>
          <div className="pt-4 border-t" style={{ borderColor: 'var(--kp-border)' }}>
            <ThemeSwitcher />
          </div>
        </Drawer>

        <main
          className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pb-24 md:pb-8 ${
            isTypingFocusRoute ? 'max-w-4xl' : 'max-w-7xl'
          }`}
        >
          {!isTypingFocusRoute && <BackupReminderBanner />}
          {children}
        </main>

        <BottomTabBar onOpenMore={() => setMobileOpen(true)} />
      </div>
    </div>
  );
}
