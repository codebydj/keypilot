import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { getCustomPassages } from '../../utils/storage';
import { searchCommands } from '../../utils/commandIndex';
import { Modal, Badge } from '../ui';

export function CommandPaletteModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { settings, stageProgress, stageUnlocks, updateSettings } = useApp();
  const { setTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  const customPassages = useMemo(
    () => (isOpen ? getCustomPassages() : []),
    [isOpen]
  );

  const items = useMemo(
    () =>
      searchCommands({
        query,
        customPassages,
        stageProgress,
        stageUnlocks,
        settings,
      }),
    [query, customPassages, stageProgress, stageUnlocks, settings]
  );

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIdx(0);
    const id = setTimeout(() => inputRef.current?.focus(), 20);
    return () => clearTimeout(id);
  }, [isOpen]);

  useEffect(() => {
    setActiveIdx(0);
  }, [items.length]);

  const executeItem = (item) => {
    if (!item) return;
    if (item.type === 'navigate') {
      navigate(item.to, item.state ? { state: item.state } : undefined);
    } else if (item.type === 'theme') {
      setTheme(item.themeId);
    } else if (item.type === 'toggle-setting') {
      updateSettings({ [item.key]: item.value });
    }
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIdx]) {
      e.preventDefault();
      executeItem(items[activeIdx]);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Command Palette" maxWidth="max-w-xl">
      <div className="space-y-3" onKeyDown={handleKeyDown}>
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-60"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page, “stage 25”, lesson, passage, theme, or setting..."
            aria-label="Command search"
            className="w-full min-h-11 rounded-xl border pl-10 pr-3 py-2 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border-strong)',
              color: 'var(--kp-text)',
            }}
          />
        </div>

        <ul
          role="listbox"
          aria-label="Matching commands"
          className="max-h-72 overflow-y-auto space-y-1 pr-0.5"
        >
          {items.length === 0 ? (
            <li className="py-6 text-center text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
              No matching pages, stages, passages, or settings found.
            </li>
          ) : (
            items.map((item, idx) => {
              const selected = idx === activeIdx;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => executeItem(item)}
                    className="w-full min-h-11 px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: selected ? 'var(--kp-bg-subtle)' : 'var(--kp-bg-elevated)',
                      borderColor: selected ? 'var(--kp-accent)' : 'var(--kp-border)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge>{item.category}</Badge>
                        <span className="text-xs sm:text-sm font-extrabold truncate">
                          {item.label}
                        </span>
                      </div>
                      {item.hint && (
                        <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
                          {item.hint}
                        </div>
                      )}
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-65" aria-hidden="true" />
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between text-[11px] font-semibold pt-1" style={{ color: 'var(--kp-text-soft)' }}>
          <span>↑ / ↓ navigate • Enter run</span>
          <span>Esc close</span>
        </div>
      </div>
    </Modal>
  );
}
