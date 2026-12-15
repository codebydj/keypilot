import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { KEYS, getSettings } from '../utils/storage';
import { resolveScheduledTheme } from '../utils/themeScheduler';
import { preloadActiveThemeScene } from '../utils/artPreload';

const ThemeContext = createContext(null);

export const THEME_OPTIONS = [
  {
    id: 'anime',
    label: 'Anime',
    description: 'Soft sakura, lavender & sky gradients',
    scheme: 'light',
    themeColor: '#faf5ff',
    swatches: ['#faf5ff', '#ffffff', '#9333ea', '#ec4899'],
  },
  {
    id: 'light',
    label: 'Light',
    description: 'Crisp daylight workspace',
    scheme: 'light',
    themeColor: '#f8f7fc',
    swatches: ['#f8f7fc', '#ffffff', '#7c3aed', '#3b82f6'],
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Low-glare twilight indigo',
    scheme: 'dark',
    themeColor: '#0d0b14',
    swatches: ['#0d0b14', '#161322', '#a78bfa', '#f472b6'],
  },
  {
    id: 'sakura',
    label: 'Sakura',
    description: 'Warm cream & cherry-blossom pinks',
    scheme: 'light',
    themeColor: '#fff7fa',
    swatches: ['#fff7fa', '#ffe4ef', '#be185d', '#f43f5e'],
  },
  {
    id: 'midnight-neon',
    label: 'Midnight Neon',
    description: 'Deep navy canvas with cyan & magenta glow',
    scheme: 'dark',
    themeColor: '#060914',
    swatches: ['#060914', '#0e1429', '#22d3ee', '#f472b6'],
  },
  {
    id: 'cyber-tokyo',
    label: 'Cyber Tokyo',
    description: 'Dark violet with neon pink & yellow highlights',
    scheme: 'dark',
    themeColor: '#11081f',
    swatches: ['#11081f', '#1c1033', '#f472b6', '#facc15'],
  },
  {
    id: 'space-academy',
    label: 'Space Academy',
    description: 'Deep orbital blue with starlight gold accents',
    scheme: 'dark',
    themeColor: '#081024',
    swatches: ['#081024', '#101c3a', '#fbbf24', '#60a5fa'],
  },
  {
    id: 'shonen-sunrise',
    label: 'Shonen Sunrise',
    description: 'Warm amber cream with fiery tangerine & crimson sparks',
    scheme: 'light',
    themeColor: '#fff9f2',
    swatches: ['#fff9f2', '#ffedd5', '#c2410c', '#e11d48'],
  },
  {
    id: 'magical-star',
    label: 'Magical Star',
    description: 'Pastel prism lavender with starlight magenta accents',
    scheme: 'light',
    themeColor: '#f7f3ff',
    swatches: ['#f7f3ff', '#ede4ff', '#9333ea', '#db2777'],
  },
  {
    id: 'mecha-neon',
    label: 'Mecha Neon',
    description: 'Dark tungsten cockpit with hazard amber & plasma cyan',
    scheme: 'dark',
    themeColor: '#0b1016',
    swatches: ['#0b1016', '#121a24', '#f59e0b', '#22d3ee'],
  },
  {
    id: 'moonlit-shrine',
    label: 'Moonlit Shrine',
    description: 'Midnight indigo with torii vermilion & floating lanterns',
    scheme: 'dark',
    themeColor: '#0c0e1d',
    swatches: ['#0c0e1d', '#141830', '#fb7185', '#fbbf24'],
  },
  {
    id: 'meadow-breeze',
    label: 'Meadow Breeze',
    description: 'Sunlit emerald ivory with drifting spring petals',
    scheme: 'light',
    themeColor: '#f3fbf6',
    swatches: ['#f3fbf6', '#dcfce7', '#047857', '#0284c7'],
  },
  {
    id: 'retro-cel',
    label: 'Retro Cel ’90s',
    description: 'Warm cel-paper cream, crisp ink outlines & VHS cobalt',
    scheme: 'light',
    themeColor: '#faf3e0',
    swatches: ['#faf3e0', '#fffdf5', '#1d4ed8', '#be123c'],
  },
  {
    id: 'system',
    label: 'System',
    description: 'Follow OS appearance',
    scheme: 'system',
    themeColor: '#faf5ff',
    swatches: ['#f8f7fc', '#161322', '#7c3aed', '#a78bfa'],
  },
];

const VALID_THEME_IDS = new Set(THEME_OPTIONS.map((t) => t.id));

function applyThemeToDOM(theme) {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="color-scheme"]');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const cfg = THEME_OPTIONS.find((t) => t.id === theme) || THEME_OPTIONS[0];

  if (theme === 'system') {
    delete root.dataset.theme;
    if (meta) meta.setAttribute('content', 'light dark');
  } else {
    root.dataset.theme = cfg.id;
    if (meta) meta.setAttribute('content', cfg.scheme);
  }

  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', cfg.themeColor);
  }
}

function readStoredTheme() {
  try {
    const s = getSettings();
    if (s.themeScheduleEnabled) {
      const scheduled = resolveScheduledTheme({
        enabled: true,
        dayTheme: s.themeScheduleDay,
        nightTheme: s.themeScheduleNight,
        dayStart: s.themeScheduleDayStart,
        nightStart: s.themeScheduleNightStart,
      });
      if (scheduled && VALID_THEME_IDS.has(scheduled)) return scheduled;
    }
    const stored = localStorage.getItem(KEYS.THEME);
    if (stored && VALID_THEME_IDS.has(stored) && stored !== 'system') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'anime';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readStoredTheme());

  const setTheme = useCallback((nextTheme) => {
    const valid = VALID_THEME_IDS.has(nextTheme) ? nextTheme : 'anime';
    const commit = () => {
      setThemeState(valid);
      applyThemeToDOM(valid);
    };
    const canViewTransition =
      typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function' &&
      document.documentElement.dataset.motion === 'full' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (canViewTransition) {
      document.startViewTransition(commit);
    } else {
      commit();
    }
    try {
      if (valid === 'system') {
        localStorage.removeItem(KEYS.THEME);
      } else {
        localStorage.setItem(KEYS.THEME, valid);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  useEffect(() => {
    applyThemeToDOM(theme);
    const s = getSettings();
    if (s.artworkLevel === 'full') {
      return preloadActiveThemeScene(theme);
    }
    return undefined;
  }, [theme]);

  const syncScheduledTheme = useCallback((overrideSettings = null) => {
    const s = overrideSettings || getSettings();
    if (!s.themeScheduleEnabled) return;
    const next = resolveScheduledTheme({
      enabled: true,
      dayTheme: s.themeScheduleDay,
      nightTheme: s.themeScheduleNight,
      dayStart: s.themeScheduleDayStart,
      nightStart: s.themeScheduleNightStart,
    });
    if (next && VALID_THEME_IDS.has(next) && next !== theme) {
      setThemeState(next);
      applyThemeToDOM(next);
    }
  }, [theme]);

  useEffect(() => {
    syncScheduledTheme();
    const timer = setInterval(() => syncScheduledTheme(), 60000);
    return () => clearInterval(timer);
  }, [syncScheduledTheme]);

  const refreshThemeFromStorage = useCallback(() => {
    const next = readStoredTheme();
    setThemeState(next);
    applyThemeToDOM(next);
    return next;
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === KEYS.THEME) {
        const next = event.newValue && VALID_THEME_IDS.has(event.newValue) ? event.newValue : 'system';
        setThemeState(next);
        applyThemeToDOM(next);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const contextValue = useMemo(
    () => ({ theme, setTheme, themes: THEME_OPTIONS, refreshThemeFromStorage, syncScheduledTheme }),
    [theme, setTheme, refreshThemeFromStorage, syncScheduledTheme]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
