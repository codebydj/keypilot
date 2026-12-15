import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { NAV_ITEMS, useApp } from '../../context/AppContext';
import { hasSeenQuickTestIntro, markQuickTestIntroSeen } from '../../utils/storage';
import { AnimeMascot } from '../common/AnimeMascot';
import { ThemeSwitcher } from '../common/ThemeSwitcher';
import { CommandPaletteModal } from '../common/CommandPaletteModal';
import { ShortcutCheatSheetModal } from '../common/ShortcutCheatSheetModal';
import { QuickTestIntroModal } from '../common/QuickTestIntroModal';
import { Drawer } from '../ui/Drawer';
import { Sidebar, SidebarNavList } from './Sidebar';
import { TopBar } from './TopBar';
import { BottomTabBar } from './BottomTabBar';
import { AmbientEffects } from '../effects/AmbientEffects';
import { SparkleBurstCanvas } from '../effects/SparkleBurstCanvas';
import { BackupReminderBanner } from '../common/BackupReminderBanner';

export function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [quickTestIntroOpen, setQuickTestIntroOpen] = useState(false);
  const checkedIntroRef = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isFocusMode, sessions } = useApp();

  const currentItem =
    NAV_ITEMS.find((item) =>
      item.path === '/'
        ? location.pathname === '/'
        : location.pathname.startsWith(item.path) ||
          (item.path === '/lessons' && location.pathname.startsWith('/academy'))
    ) || NAV_ITEMS[0];

  const isResultRoute = location.pathname.endsWith('/result');
  const isStandaloneFocusRoute =
    !isResultRoute &&
    (location.pathname.startsWith('/lessons/') ||
      location.pathname.startsWith('/academy/'));

  const hideAppChrome = isResultRoute || isStandaloneFocusRoute || isFocusMode;

  const isTypingFocusRoute =
    location.pathname.startsWith('/quick-test') ||
    location.pathname.startsWith('/lessons/') ||
    location.pathname.startsWith('/academy/');

  const isPracticeOrResultRoute =
    isTypingFocusRoute ||
    isFocusMode ||
    location.pathname.startsWith('/keyboard') ||
    location.pathname.startsWith('/programmer') ||
    location.pathname.startsWith('/passages') ||
    location.pathname.startsWith('/games') ||
    isResultRoute;

  // Close drawer automatically on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // First-visit Quick Test welcome popup (checked once per browser profile)
  useEffect(() => {
    if (checkedIntroRef.current || hideAppChrome) return;
    checkedIntroRef.current = true;
    if (!hasSeenQuickTestIntro(sessions)) {
      setQuickTestIntroOpen(true);
    }
  }, [hideAppChrome, sessions]);

  // Global Command Palette (Ctrl+K) & Shortcut Cheat Sheet (?) outside active typing
  useEffect(() => {
    const onKeyDown = (e) => {
      const activeEl = document.activeElement;
      const inTypingInput =
        activeEl?.getAttribute?.('aria-label') === 'Typing practice input';
      if (hideAppChrome || inTypingInput) return;

      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setPaletteOpen((v) => !v);
        return;
      }

      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !paletteOpen) {
        const tag = activeEl?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || activeEl?.isContentEditable) {
          return;
        }
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hideAppChrome, paletteOpen]);

  return (
    <div className={hideAppChrome ? 'min-h-dvh relative' : 'min-h-dvh flex flex-col lg:flex-row relative'}>
      {!isPracticeOrResultRoute && <AmbientEffects />}
      {!isPracticeOrResultRoute && <SparkleBurstCanvas />}
      {!hideAppChrome && <Sidebar />}

      <div className={hideAppChrome ? 'min-h-dvh w-full relative' : 'flex-1 min-w-0 flex flex-col min-h-dvh relative z-10'}>
        {!hideAppChrome && (
          <TopBar
            currentLabel={currentItem.label}
            mobileOpen={mobileOpen}
            onOpenDrawer={() => setMobileOpen(true)}
            onOpenCommandPalette={() => setPaletteOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        )}

        {!hideAppChrome && (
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
                <SidebarNavList touchFriendly includeDrawerExtras onNavigate={() => setMobileOpen(false)} />
              </nav>
            </div>
            <div className="pt-4 border-t" style={{ borderColor: 'var(--kp-border)' }}>
              <ThemeSwitcher />
            </div>
          </Drawer>
        )}

        <main
          className={
            hideAppChrome
              ? 'min-h-dvh w-full'
              : `flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 pb-24 md:pb-6 ${
                  isTypingFocusRoute ? 'max-w-4xl' : 'max-w-7xl'
                }`
          }
          style={
            hideAppChrome
              ? undefined
              : { paddingTop: 'var(--kp-main-py)', paddingBottom: 'var(--kp-main-py)' }
          }
        >
          {!hideAppChrome && !isTypingFocusRoute && <BackupReminderBanner />}
          {children}
        </main>

        {!hideAppChrome && <BottomTabBar onOpenMore={() => setMobileOpen(true)} />}
      </div>

      <CommandPaletteModal isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <ShortcutCheatSheetModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <QuickTestIntroModal
        isOpen={quickTestIntroOpen}
        onStartQuickTest={() => {
          markQuickTestIntroSeen();
          setQuickTestIntroOpen(false);
          navigate('/quick-test');
        }}
        onDismiss={() => {
          markQuickTestIntroSeen();
          setQuickTestIntroOpen(false);
        }}
      />
    </div>
  );
}
