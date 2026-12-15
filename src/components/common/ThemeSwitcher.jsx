import { useState, useRef, useEffect } from 'react';
import {
  Sun,
  Moon,
  Sparkles,
  Monitor,
  Cherry,
  Zap,
  Cpu,
  Rocket,
  Flame,
  Stars,
  Leaf,
  Film,
  Check,
  ChevronDown,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const ICONS = {
  anime: Sparkles,
  light: Sun,
  dark: Moon,
  sakura: Cherry,
  'midnight-neon': Zap,
  'cyber-tokyo': Cpu,
  'space-academy': Rocket,
  'shonen-sunrise': Flame,
  'magical-star': Stars,
  'mecha-neon': Cpu,
  'moonlit-shrine': Moon,
  'meadow-breeze': Leaf,
  'retro-cel': Film,
  system: Monitor,
};

function ThemeSwatches({ swatches }) {
  return (
    <span className="inline-flex items-center -space-x-1 shrink-0" aria-hidden="true">
      {swatches.map((color, idx) => (
        <span
          key={idx}
          className="w-3 h-3 rounded-full border"
          style={{
            backgroundColor: color,
            borderColor: 'var(--kp-border-strong)',
          }}
        />
      ))}
    </span>
  );
}

export function ThemeSwitcher({ compact = false, variant = 'popover' }) {
  const { theme, setTheme, themes } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const activeOption = themes.find((t) => t.id === theme) || themes[0];
  const ActiveIcon = ICONS[activeOption.id] || Sparkles;

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  // Settings full live-preview card grid
  if (variant === 'grid') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" role="radiogroup" aria-label="Theme selection">
        {themes.map((option) => {
          const Icon = ICONS[option.id] || Sparkles;
          const isActive = theme === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => setTheme(option.id)}
              className="text-left rounded-2xl border p-3.5 transition-all cursor-pointer space-y-2.5"
              style={{
                backgroundColor: isActive ? 'var(--kp-bg-subtle)' : 'var(--kp-bg)',
                borderColor: isActive ? 'var(--kp-accent)' : 'var(--kp-border)',
                boxShadow: isActive ? '0 0 0 2px var(--kp-accent)' : 'none',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold" style={{ color: isActive ? 'var(--kp-accent)' : 'var(--kp-text)' }}>
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {option.label}
                </span>
                {isActive && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />}
              </div>
              <ThemeSwatches swatches={option.swatches} />
              <p className="text-[11px] leading-snug" style={{ color: 'var(--kp-text-muted)' }}>
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
    );
  }

  // Mobile icon dropdown
  if (variant === 'dropdown') {
    return (
      <div className="relative" ref={containerRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={`Change theme (${activeOption.label})`}
          className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-accent)',
          }}
        >
          <ActiveIcon className="w-4 h-4" aria-hidden="true" />
        </button>

        {open && (
          <div
            role="menu"
            aria-label="Theme options"
            className="absolute right-0 mt-2 w-52 rounded-2xl border p-1.5 shadow-xl z-50 space-y-1"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border-strong)',
            }}
          >
            {themes.map((option) => {
              const Icon = ICONS[option.id] || Sparkles;
              const isActive = theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => {
                    setTheme(option.id);
                    setOpen(false);
                  }}
                  className="w-full min-h-11 flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer text-left"
                  style={{
                    backgroundColor: isActive ? 'var(--kp-bg-subtle)' : 'transparent',
                    color: isActive ? 'var(--kp-accent)' : 'var(--kp-text)',
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{option.label}</span>
                  </span>
                  <ThemeSwatches swatches={option.swatches} />
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Desktop grid popover trigger
  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Theme: ${activeOption.label}`}
        className={`min-h-10 inline-flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
          compact ? 'w-full' : ''
        }`}
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
          color: 'var(--kp-text)',
        }}
      >
        <span className="inline-flex items-center gap-2">
          <ActiveIcon className="w-3.5 h-3.5" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
          <span>{activeOption.label}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ThemeSwatches swatches={activeOption.swatches} />
          <ChevronDown className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Choose theme"
          className={`absolute ${compact ? 'bottom-full mb-2 left-0' : 'right-0 mt-2'} w-72 rounded-2xl border p-2.5 shadow-xl z-50 grid grid-cols-2 gap-1.5`}
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border-strong)',
          }}
        >
          {themes.map((option) => {
            const Icon = ICONS[option.id] || Sparkles;
            const isActive = theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  setTheme(option.id);
                  setOpen(false);
                }}
                className="flex flex-col gap-1.5 rounded-xl border p-2.5 text-left cursor-pointer transition-colors"
                style={{
                  backgroundColor: isActive ? 'var(--kp-bg-subtle)' : 'transparent',
                  borderColor: isActive ? 'var(--kp-accent)' : 'var(--kp-border)',
                  color: isActive ? 'var(--kp-accent)' : 'var(--kp-text)',
                }}
              >
                <div className="flex items-center justify-between gap-1 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{option.label}</span>
                  </span>
                </div>
                <ThemeSwatches swatches={option.swatches} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
