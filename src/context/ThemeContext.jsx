import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { KEYS } from '../utils/storage';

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
    setThemeState(valid);
    applyThemeToDOM(valid);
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
  }, [theme]);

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

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEME_OPTIONS, refreshThemeFromStorage }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
