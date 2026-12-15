import { Modal } from '../ui';

const SHORTCUTS = [
  { keys: 'Ctrl + K / ⌘ + K', scope: 'Navigation', desc: 'Open Command Palette (outside typing)' },
  { keys: '?', scope: 'Help', desc: 'Show keyboard shortcuts cheat sheet (outside typing)' },
  { keys: 'Esc', scope: 'Focus Practice', desc: 'Open or close the pause menu' },
  { keys: 'Tab, then Enter', scope: 'Focus Practice', desc: 'Quick-restart current run (disabled in Code Mode)' },
  { keys: 'Enter', scope: 'Result Screen', desc: 'Launch primary action (Next Stage / New Passage)' },
  { keys: 'R', scope: 'Result Screen', desc: 'Retry finished stage or drill immediately' },
];

export function ShortcutCheatSheetModal({ isOpen, onClose }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Keyboard Shortcuts" maxWidth="max-w-lg">
      <div className="space-y-2">
        {SHORTCUTS.map((s) => (
          <div
            key={s.keys}
            className="rounded-xl border px-3 py-2.5 flex items-center justify-between gap-3 text-xs"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
            }}
          >
            <div className="min-w-0">
              <div className="font-bold">{s.desc}</div>
              <div className="text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
                {s.scope}
              </div>
            </div>
            <kbd
              className="px-2 py-1 rounded-lg border font-mono-typing font-extrabold shrink-0"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border-strong)',
                color: 'var(--kp-accent)',
              }}
            >
              {s.keys}
            </kbd>
          </div>
        ))}
      </div>
    </Modal>
  );
}
