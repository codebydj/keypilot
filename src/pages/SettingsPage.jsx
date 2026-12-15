import { useState } from 'react';
import { Trash2, Check, Volume2, Settings } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { ThemeSwitcher } from '../components/common/ThemeSwitcher';
import { BackupDataCard } from '../components/settings/BackupDataCard';
import { VersionHistoryCard } from '../components/settings/VersionHistoryCard';
import { PageHeader, Card, Modal } from '../components/ui';
import { clearAllKeyPilotData } from '../utils/storage';
import { _clearUndoSnapshotForTests } from '../utils/backupRestore';
import { soundManager } from '../utils/soundManager';

const KEYBOARD_DISPLAY_OPTIONS = [
  { id: 'auto', label: 'Auto (Desktop only)' },
  { id: 'on', label: 'Always On' },
  { id: 'off', label: 'Off' },
];

const VISUAL_EFFECTS_OPTIONS = [
  { id: 'full', label: 'Full' },
  { id: 'reduced', label: 'Reduced' },
  { id: 'off', label: 'Off' },
];

export function SettingsPage() {
  const { settings, updateSettings, refreshFromStorageAsync } = useApp();
  const { soundSettings, updateSoundSettings, clearMistakes, refreshGamificationFromStorage } =
    useGamificationContext();
  const [cleared, setCleared] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleClearData = async () => {
    await clearAllKeyPilotData({ preserveTheme: true });
    _clearUndoSnapshotForTests();
    clearMistakes();
    await refreshFromStorageAsync();
    refreshGamificationFromStorage();
    setConfirmResetOpen(false);
    setCleared(true);
    setTimeout(() => setCleared(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Settings"
        subtitle="Preferences are saved locally in your browser."
        icon={Settings}
      />

      {/* Theme */}
      <Card as="section" className="p-5 space-y-3">
        <h2 className="text-sm font-bold">Appearance & Themes</h2>
        <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
          Choose from 8 WCAG-verified themes. Changes apply immediately and persist locally.
        </p>
        <ThemeSwitcher variant="grid" />
      </Card>

      {/* Daily Goal, On-Screen Keyboard & Privacy */}
      <Card as="section" className="p-5 space-y-4">
        <h2 className="text-sm font-bold">Practice, Keyboard & Privacy</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
              Daily Minutes Target
            </span>
            <input
              type="number"
              min={5}
              max={180}
              value={settings.dailyGoalMinutes}
              onChange={(e) =>
                updateSettings({ dailyGoalMinutes: Math.max(5, Number(e.target.value) || 15) })
              }
              className="w-full min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
              Daily Sessions Target
            </span>
            <input
              type="number"
              min={1}
              max={50}
              value={settings.dailyGoalSessions}
              onChange={(e) =>
                updateSettings({ dailyGoalSessions: Math.max(1, Number(e.target.value) || 3) })
              }
              className="w-full min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            />
          </label>
        </div>

        {/* Show on-screen keyboard setting */}
        <div className="space-y-2 pt-1">
          <span className="text-xs font-semibold block" style={{ color: 'var(--kp-text-muted)' }}>
            Show on-screen keyboard during typing
          </span>
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
            role="group"
            aria-label="Show on-screen keyboard"
          >
            {KEYBOARD_DISPLAY_OPTIONS.map((opt) => {
              const active = (settings.showOnScreenKeyboard || 'auto') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSettings({ showOnScreenKeyboard: opt.id })}
                  aria-pressed={active}
                  className="min-h-10 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--kp-bg-elevated)' : 'transparent',
                    color: active ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual effects setting */}
        <div className="space-y-2 pt-1">
          <span className="text-xs font-semibold block" style={{ color: 'var(--kp-text-muted)' }}>
            Visual effects (particles, ambient backdrop, parallax)
          </span>
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
            role="group"
            aria-label="Visual effects level"
          >
            {VISUAL_EFFECTS_OPTIONS.map((opt) => {
              const active = (settings.visualEffects || 'full') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSettings({ visualEffects: opt.id })}
                  aria-pressed={active}
                  className="min-h-10 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--kp-bg-elevated)' : 'transparent',
                    color: active ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center justify-between pt-2 min-h-11 cursor-pointer">
          <span className="text-sm font-medium">Show finger-position guidance</span>
          <input
            type="checkbox"
            checked={settings.showFingerHints}
            onChange={(e) => updateSettings({ showFingerHints: e.target.checked })}
            className="w-5 h-5"
          />
        </label>

        <label className="flex items-center justify-between min-h-11 cursor-pointer gap-3">
          <div>
            <span className="text-sm font-medium block">Capture mistakes locally for Mistake Replay</span>
            <span className="text-xs" style={{ color: 'var(--kp-text-soft)' }}>
              Stored only in your browser’s localStorage.
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.saveMistakeHistory !== false}
            onChange={(e) => updateSettings({ saveMistakeHistory: e.target.checked })}
            className="w-5 h-5 shrink-0"
          />
        </label>
      </Card>

      {/* Sound Settings */}
      <Card as="section" className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-purple-500" aria-hidden="true" />
            <h2 className="text-sm font-bold">Sound Effects (Soft Synth)</h2>
          </div>
          <button
            type="button"
            onClick={() => soundManager.playReward(soundSettings)}
            className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            Test Sound
          </button>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm font-medium min-h-11 cursor-pointer">
            <input
              type="checkbox"
              checked={soundSettings.enabled}
              onChange={(e) => updateSoundSettings({ enabled: e.target.checked })}
              className="w-5 h-5"
            />
            Enable sound effects
          </label>
          <label className="flex items-center gap-2 text-sm font-medium min-h-11 cursor-pointer">
            <input
              type="checkbox"
              checked={soundSettings.muted}
              onChange={(e) => updateSoundSettings({ muted: e.target.checked })}
              className="w-5 h-5"
            />
            Master mute
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {[
            { key: 'keyboardVolume', label: 'Keyboard Volume' },
            { key: 'uiVolume', label: 'UI Volume' },
            { key: 'rewardVolume', label: 'Reward Volume' },
          ].map((ctrl) => (
            <label key={ctrl.key} className="block space-y-1">
              <span className="font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                {ctrl.label}: {Math.round((soundSettings[ctrl.key] ?? 0.5) * 100)}%
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundSettings[ctrl.key] ?? 0.5}
                onChange={(e) => updateSoundSettings({ [ctrl.key]: Number(e.target.value) })}
                className="w-full"
              />
            </label>
          ))}
        </div>
      </Card>

      {/* Backup & Restore */}
      <BackupDataCard />

      {/* App Version & Release History */}
      <VersionHistoryCard />

      {/* Local Data Reset */}
      <Card as="section" className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold">Local Practice Data</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            Clear all recorded sessions, key stats, passages, gamification progress, and IndexedDB data from this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            borderColor: 'var(--kp-border-strong)',
            backgroundColor: 'var(--kp-bg-subtle)',
            color: 'var(--kp-text)',
          }}
        >
          {cleared ? (
            <>
              <Check className="w-3.5 h-3.5" style={{ color: 'var(--kp-success)' }} aria-hidden="true" />
              Cleared
            </>
          ) : (
            <>
              <Trash2 className="w-3.5 h-3.5" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
              Reset Data
            </>
          )}
        </button>
      </Card>

      <Modal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset All Local KeyPilot Data?"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm" style={{ color: 'var(--kp-text-muted)' }}>
            This permanently removes all sessions, lessons, 600-stage academy progress, XP/achievements, custom passages, settings, and IndexedDB collections from this browser (your selected visual theme will stay). Consider exporting a backup first.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="min-h-11 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleClearData}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--kp-danger)', color: 'var(--kp-accent-contrast)' }}
            >
              Confirm Reset
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
