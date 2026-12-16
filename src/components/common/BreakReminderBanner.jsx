import { Coffee, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { shouldShowBreakReminder } from '../../utils/features6E4';
import { canShowSticker } from '../../utils/artworkPolicy';
import { CharacterDisplay } from '../companion/CharacterDisplay';
import { Art } from '../art/Art';

export function BreakReminderBanner({ className = '' }) {
  const { settings, sessions, updateSettings } = useApp();

  const due = shouldShowBreakReminder({
    enabled: settings.breakReminderEnabled,
    intervalMinutes: settings.breakReminderMinutes,
    sessions,
    lastDismissedAt: settings.lastBreakDismissedAt,
  });

  if (!due) return null;

  const showStickers = canShowSticker(settings?.artworkLevel || 'full');

  return (
    <div
      role="status"
      aria-label="Break and posture reminder"
      className={`kp-glass-panel rounded-2xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs ${className}`}
      style={{
        borderColor: 'var(--kp-accent)',
        color: 'var(--kp-text)',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <CharacterDisplay
          character="pip"
          expression="sleepy"
          size={48}
          variant="thumb"
          decorative
          framed={false}
        />
        {showStickers && (
          <Art
            id="sticker.sleepy"
            decorative
            style={{ height: 28, width: 28 }}
            className="object-contain shrink-0 select-none hidden sm:block"
          />
        )}
        <Coffee className="w-4 h-4 shrink-0 sm:hidden" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
        <span className="font-bold leading-snug">
          Posture check! You’ve practiced {settings.breakReminderMinutes || 20}+ minutes — drop your shoulders, blink, and stretch your wrists.
        </span>
      </div>

      <button
        type="button"
        onClick={() => updateSettings({ lastBreakDismissedAt: Date.now() })}
        className="min-h-9 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold cursor-pointer shrink-0"
        style={{
          backgroundColor: 'var(--kp-bg-elevated)',
          borderColor: 'var(--kp-border)',
          color: 'var(--kp-accent)',
        }}
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
        Dismiss
      </button>
    </div>
  );
}
