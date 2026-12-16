import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trash2,
  Check,
  Volume2,
  Settings,
  Palette,
  Keyboard,
  Database,
  Info,
  ShieldCheck,
  Sparkles,
  Clock,
  BarChart3,
  Trophy,
  Zap,
  FileText,
  Package,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useGamificationContext } from '../context/GamificationContext';
import { useMotion } from '../hooks/useMotion';
import { effectsBus } from '../components/effects/effectsBus';
import { AnimeMascot } from '../components/common/AnimeMascot';
import { ThemeSwitcher } from '../components/common/ThemeSwitcher';
import { BackupDataCard } from '../components/settings/BackupDataCard';
import { VersionHistoryCard } from '../components/settings/VersionHistoryCard';
import { PageHeader, Card, Modal } from '../components/ui';
import { clearAllKeyPilotData } from '../utils/storage';
import { _clearUndoSnapshotForTests } from '../utils/backupRestore';
import { DENSITY_OPTIONS, resolveDensityMode } from '../utils/uiDensity';
import { ARTWORK_LEVELS, isReducedDataPreferred } from '../utils/artworkPolicy';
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

const CARET_STYLE_OPTIONS = [
  { id: 'underline', label: 'Underline' },
  { id: 'block', label: 'Block' },
  { id: 'line', label: 'Line' },
];

const SETTINGS_TABS = [
  { id: 'general', label: 'General & Hub', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'typing', label: 'Typing', icon: Keyboard },
  { id: 'sound', label: 'Sound', icon: Volume2 },
  { id: 'data', label: 'Data & Backup', icon: Database },
  { id: 'about', label: 'About', icon: Info },
];

export function SettingsPage() {
  const navigate = useNavigate();
  const { settings, updateSettings, refreshFromStorageAsync } = useApp();
  const { themes, syncScheduledTheme } = useTheme();
  const motion = useMotion();
  const { soundSettings, updateSoundSettings, clearMistakes, refreshGamificationFromStorage } =
    useGamificationContext();
  const [activeTab, setActiveTab] = useState('general');
  const [cleared, setCleared] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [previewHanaExpr, setPreviewHanaExpr] = useState('idle');
  const [previewNote, setPreviewNote] = useState('Tap an effect button to test.');

  const resolvedDensity =
    typeof window !== 'undefined'
      ? resolveDensityMode(settings.density, window.innerHeight)
      : 'comfortable';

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
    <div className="kp-density-stack w-full">
      <PageHeader
        title="Settings"
        subtitle="Preferences are saved locally in your browser."
        icon={Settings}
      />

      {/* Category Tabs */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border w-fit max-w-full"
        style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        role="tablist"
        aria-label="Settings categories"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className="min-h-10 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? 'var(--kp-bg-elevated)' : 'transparent',
                color: active ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
              }}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 0: General & Destination Hub */}
      {activeTab === 'general' && (
        <div role="tabpanel" aria-label="General settings and destinations" className="kp-density-stack">
          <Card as="section" className="kp-density-card space-y-3">
            <div>
              <h2 className="text-sm font-bold">Progress, Achievements &amp; Tools</h2>
              <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                Jump directly to full analytics, badge collection, or a standalone Quick Test.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[
                {
                  label: 'Progress & Analytics',
                  desc: 'WPM trends, accuracy charts, and activity calendar',
                  to: '/analytics',
                  icon: BarChart3,
                },
                {
                  label: 'Achievements',
                  desc: 'View unlocked badges and secret challenges',
                  to: '/achievements',
                  icon: Trophy,
                },
                {
                  label: 'Quick Test',
                  desc: 'Timed speed sprints (15s–120s) or full passage',
                  to: '/quick-test',
                  icon: Zap,
                },
                {
                  label: 'Custom Passages',
                  desc: 'Import, normalize, and practice your own text',
                  to: '/passages',
                  icon: FileText,
                },
                {
                  label: 'Rewards & Titles',
                  desc: 'Equip unlocked academy titles and view ranks',
                  to: '/inventory',
                  icon: Package,
                },
              ].map((dest) => {
                const Icon = dest.icon;
                return (
                  <button
                    key={dest.to}
                    type="button"
                    onClick={() => navigate(dest.to)}
                    className="min-h-12 rounded-xl border p-3 text-left flex items-start justify-between gap-2.5 cursor-pointer transition-transform hover:scale-[1.01]"
                    style={{
                      backgroundColor: 'var(--kp-bg-subtle)',
                      borderColor: 'var(--kp-border)',
                    }}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold truncate">{dest.label}</div>
                        <div className="text-[11px] leading-snug" style={{ color: 'var(--kp-text-muted)' }}>
                          {dest.desc}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-1" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </Card>

          <Card as="section" className="kp-density-card space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">General Preferences</h2>
                <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                  Quick access to daily minutes goal and sidebar behavior.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer min-h-10">
                <input
                  type="checkbox"
                  checked={Boolean(settings.sidebarCollapsed)}
                  onChange={(e) => updateSettings({ sidebarCollapsed: e.target.checked })}
                  className="w-4 h-4 accent-purple-500"
                />
                <span>Compact desktop sidebar (icons only)</span>
              </label>
            </div>
          </Card>

          <Card as="section" className="kp-density-card space-y-3">
            <div>
              <h2 className="text-sm font-bold">Animal Speed Rank</h2>
              <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                Control how your Turtle-to-Dragon typing speed rank appears on the Dashboard and Result screens.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer min-h-10">
                  <input
                    type="checkbox"
                    checked={settings.animalRankAnimations !== false}
                    onChange={(e) => updateSettings({ animalRankAnimations: e.target.checked })}
                    className="w-4 h-4 accent-purple-500"
                  />
                  <span>Rank-up animations</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer min-h-10">
                  <input
                    type="checkbox"
                    checked={settings.animalRankSound !== false}
                    onChange={(e) => updateSettings({ animalRankSound: e.target.checked })}
                    className="w-4 h-4 accent-purple-500"
                  />
                  <span>Rank-up sound effects</span>
                </label>
              </div>

              <div
                className="inline-flex items-center gap-1 rounded-xl p-1 border"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                role="group"
                aria-label="Animal rank display mode"
              >
                {[
                  { id: 'detailed', label: 'Detailed' },
                  { id: 'compact', label: 'Compact' },
                ].map((opt) => {
                  const active = (settings.animalRankDisplay || 'detailed') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateSettings({ animalRankDisplay: opt.id })}
                      aria-pressed={active}
                      className="min-h-9 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer"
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
          </Card>
        </div>
      )}

      {/* Tab 1: Appearance (Density + Themes) */}
      {activeTab === 'appearance' && (
        <div role="tabpanel" aria-label="Appearance settings" className="kp-density-stack">
          <Card as="section" className="kp-density-card space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">Interface Density</h2>
                <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                  Auto uses Compact layout on screens under 800 px height (currently{' '}
                  <strong>{resolvedDensity}</strong>).
                </p>
              </div>
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                role="group"
                aria-label="UI Density"
              >
                {DENSITY_OPTIONS.map((opt) => {
                  const active = (settings.density || 'auto') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateSettings({ density: opt.id })}
                      aria-pressed={active}
                      className="min-h-10 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--kp-bg-elevated)' : 'transparent',
                        color: active ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                      }}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          <Card as="section" className="kp-density-card space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">Artwork</h2>
                <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                  Controls scene backgrounds, chapter banners, and stickers.
                  {isReducedDataPreferred() ? ' (Reduced-data detected)' : ''}
                </p>
              </div>
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                role="group"
                aria-label="Artwork level"
              >
                {ARTWORK_LEVELS.map((opt) => {
                  const active = (settings.artworkLevel || 'full') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateSettings({ artworkLevel: opt.id })}
                      aria-pressed={active}
                      title={opt.description}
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

            <label
              className="flex items-center justify-between gap-3 pt-2.5 border-t min-h-11 cursor-pointer"
              style={{ borderColor: 'var(--kp-border)' }}
            >
              <div>
                <div className="text-xs font-bold">Character speech &amp; thought bubbles</div>
                <div className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
                  Show manga-style Hana and Pip reaction messages outside active typing.
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showCompanionBubbles !== false}
                onChange={(e) => updateSettings({ showCompanionBubbles: e.target.checked })}
                aria-label="Show character speech and thought bubbles"
                className="w-5 h-5 shrink-0"
              />
            </label>
          </Card>

          <Card as="section" className="kp-density-card space-y-3">
            <div>
              <h2 className="text-sm font-bold">Themes</h2>
              <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                Choose from 14 WCAG-verified themes. Changes apply immediately and persist locally.
              </p>
            </div>
            <ThemeSwitcher variant="grid" />
          </Card>

          <Card as="section" className="kp-density-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold">Theme by Time of Day</h2>
                  <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                    Automatically switch between a day theme and a night theme.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer min-h-10">
                <input
                  type="checkbox"
                  checked={Boolean(settings.themeScheduleEnabled)}
                  onChange={(e) => {
                    const next = updateSettings({ themeScheduleEnabled: e.target.checked });
                    syncScheduledTheme(next);
                  }}
                  className="w-4 h-4 accent-purple-500"
                />
                <span>{settings.themeScheduleEnabled ? 'Enabled' : 'Off'}</span>
              </label>
            </div>

            {settings.themeScheduleEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                    Day Theme
                  </span>
                  <select
                    value={settings.themeScheduleDay}
                    onChange={(e) => {
                      const next = updateSettings({ themeScheduleDay: e.target.value });
                      syncScheduledTheme(next);
                    }}
                    className="w-full min-h-10 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--kp-bg-subtle)',
                      borderColor: 'var(--kp-border)',
                      color: 'var(--kp-text)',
                    }}
                  >
                    {themes.filter((t) => t.id !== 'system').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                    Day Starts
                  </span>
                  <input
                    type="time"
                    value={settings.themeScheduleDayStart}
                    onChange={(e) => {
                      const next = updateSettings({ themeScheduleDayStart: e.target.value });
                      syncScheduledTheme(next);
                    }}
                    className="w-full min-h-10 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--kp-bg-subtle)',
                      borderColor: 'var(--kp-border)',
                      color: 'var(--kp-text)',
                    }}
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                    Night Theme
                  </span>
                  <select
                    value={settings.themeScheduleNight}
                    onChange={(e) => {
                      const next = updateSettings({ themeScheduleNight: e.target.value });
                      syncScheduledTheme(next);
                    }}
                    className="w-full min-h-10 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--kp-bg-subtle)',
                      borderColor: 'var(--kp-border)',
                      color: 'var(--kp-text)',
                    }}
                  >
                    {themes.filter((t) => t.id !== 'system').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                    Night Starts
                  </span>
                  <input
                    type="time"
                    value={settings.themeScheduleNightStart}
                    onChange={(e) => {
                      const next = updateSettings({ themeScheduleNightStart: e.target.value });
                      syncScheduledTheme(next);
                    }}
                    className="w-full min-h-10 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--kp-bg-subtle)',
                      borderColor: 'var(--kp-border)',
                      color: 'var(--kp-text)',
                    }}
                  />
                </label>
              </div>
            )}
          </Card>

          <Card as="section" className="kp-density-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold">Visual Effects &amp; Anime Preview</h2>
                  <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                    Active motion level: <strong>{motion.effectiveLevel}</strong>
                    {motion.prefersReduced ? ' (OS reduced motion)' : ''}.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer min-h-10">
                  <input
                    type="checkbox"
                    checked={settings.sfxCaptions !== false}
                    onChange={(e) => updateSettings({ sfxCaptions: e.target.checked })}
                    className="w-4 h-4 accent-purple-500"
                  />
                  <span>English SFX captions</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer min-h-10">
                  <input
                    type="checkbox"
                    checked={settings.companionMotion !== false}
                    onChange={(e) => updateSettings({ companionMotion: e.target.checked })}
                    className="w-4 h-4 accent-purple-500"
                  />
                  <span>Companion motion</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer min-h-10">
                  <input
                    type="checkbox"
                    checked={settings.celebrationEffects !== false}
                    onChange={(e) => updateSettings({ celebrationEffects: e.target.checked })}
                    className="w-4 h-4 accent-purple-500"
                  />
                  <span>Celebration effects</span>
                </label>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div
                className="flex items-center gap-3 rounded-xl border px-3 py-2 shrink-0"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
              >
                <AnimeMascot size={64} expression={previewHanaExpr} powerUp={previewHanaExpr === 'celebrate'} />
                <div className="text-xs max-w-[170px]">
                  <div className="font-extrabold capitalize">{previewHanaExpr}</div>
                  <div style={{ color: 'var(--kp-text-muted)' }}>{previewNote}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  {
                    id: 'sparkle',
                    label: 'Sparkle Burst',
                    run: () => {
                      effectsBus.emit({ type: 'combo', combo: 25 });
                      setPreviewHanaExpr('cheer');
                      setPreviewNote('Combo sparkle burst (パチッ!)');
                    },
                  },
                  {
                    id: 'speedlines',
                    label: 'Speed Lines',
                    run: () => {
                      effectsBus.emit({ type: 'stage-complete' });
                      setPreviewHanaExpr('celebrate');
                      setPreviewNote('Manga speed lines + aura!');
                    },
                  },
                  {
                    id: 'levelup',
                    label: 'Level-Up Ribbon',
                    run: () => {
                      effectsBus.emit({ type: 'level-up', level: 2 });
                      setPreviewHanaExpr('celebrate');
                      setPreviewNote('Transformation ribbon + petals!');
                    },
                  },
                  {
                    id: 'chibi',
                    label: 'Chibi / Curious',
                    run: () => {
                      setPreviewHanaExpr((p) => (p === 'chibi' ? 'curious' : 'chibi'));
                      setPreviewNote('Chibi idle / ? trope');
                    },
                  },
                  {
                    id: 'surprised',
                    label: 'Surprised (!)',
                    run: () => {
                      setPreviewHanaExpr('surprised');
                      setPreviewNote('Anime ! surprise pop');
                    },
                  },
                  {
                    id: 'anger',
                    label: 'Anger Cross',
                    run: () => {
                      setPreviewHanaExpr('anger');
                      setPreviewNote('Anime 4-point anger mark');
                    },
                  },
                  {
                    id: 'worried',
                    label: 'Sweat Drop',
                    run: () => {
                      setPreviewHanaExpr('worried');
                      setPreviewNote('Anime sweat drop');
                    },
                  },
                ].map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={btn.run}
                    className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--kp-bg-subtle)',
                      borderColor: 'var(--kp-border)',
                      color: 'var(--kp-text)',
                    }}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 2: Typing & Preferences */}
      {activeTab === 'typing' && (
        <div role="tabpanel" aria-label="Typing settings" className="kp-density-stack">
          <Card as="section" className="kp-density-card space-y-3.5">
            <h2 className="text-sm font-bold">Targets, Caret &amp; Typing Behavior</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                  Daily Minutes Goal
                </span>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={settings.dailyGoalMinutes}
                  onChange={(e) =>
                    updateSettings({ dailyGoalMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 15)) })
                  }
                  className="w-full min-h-10 rounded-xl border px-3 py-1.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                  Daily Sessions Goal
                </span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={settings.dailyGoalSessions}
                  onChange={(e) =>
                    updateSettings({ dailyGoalSessions: Math.max(1, Math.min(50, Number(e.target.value) || 3)) })
                  }
                  className="w-full min-h-10 rounded-xl border px-3 py-1.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                  Target WPM (10–200)
                </span>
                <input
                  type="number"
                  min={10}
                  max={200}
                  value={settings.targetWpm ?? 45}
                  onChange={(e) =>
                    updateSettings({ targetWpm: Math.max(10, Math.min(200, Number(e.target.value) || 45)) })
                  }
                  className="w-full min-h-10 rounded-xl border px-3 py-1.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                  Target Accuracy % (50–100)
                </span>
                <input
                  type="number"
                  min={50}
                  max={100}
                  value={settings.targetAccuracy ?? 95}
                  onChange={(e) =>
                    updateSettings({ targetAccuracy: Math.max(50, Math.min(100, Number(e.target.value) || 95)) })
                  }
                  className="w-full min-h-10 rounded-xl border px-3 py-1.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
              <div className="space-y-1.5">
                <span className="text-xs font-semibold block" style={{ color: 'var(--kp-text-muted)' }}>
                  Caret style
                </span>
                <div
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
                  style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                  role="group"
                  aria-label="Caret style"
                >
                  {CARET_STYLE_OPTIONS.map((opt) => {
                    const active = (settings.caretStyle || 'underline') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ caretStyle: opt.id })}
                        aria-pressed={active}
                        className="min-h-9 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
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

              <div className="space-y-1.5">
                <span className="text-xs font-semibold block" style={{ color: 'var(--kp-text-muted)' }}>
                  Typing text size
                </span>
                <div
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
                  style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                  role="group"
                  aria-label="Typing text size"
                >
                  {[
                    { id: 'S', label: 'S', px: 20 },
                    { id: 'M', label: 'M', px: 26 },
                    { id: 'L', label: 'L', px: 34 },
                  ].map((opt) => {
                    const currentPreset =
                      settings.typingSize ||
                      ((settings.typingTextSize ?? 26) <= 22
                        ? 'S'
                        : (settings.typingTextSize ?? 26) >= 30
                          ? 'L'
                          : 'M');
                    const active = currentPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ typingSize: opt.id, typingTextSize: opt.px })}
                        aria-pressed={active}
                        className="min-h-9 min-w-10 px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer"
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

              <div className="space-y-1.5">
                <span className="text-xs font-semibold block" style={{ color: 'var(--kp-text-muted)' }}>
                  On-screen keyboard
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
                        className="min-h-9 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="space-y-1.5">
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
                        className="min-h-9 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer"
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

              <label className="flex items-center gap-2 text-xs font-semibold">
                <span style={{ color: 'var(--kp-text-muted)' }}>Break reminder every</span>
                <input
                  type="number"
                  min={5}
                  max={120}
                  disabled={!settings.breakReminderEnabled}
                  value={settings.breakReminderMinutes ?? 20}
                  onChange={(e) =>
                    updateSettings({ breakReminderMinutes: Math.max(5, Math.min(120, Number(e.target.value) || 20)) })
                  }
                  className="w-16 min-h-9 rounded-lg border px-2 py-1 text-xs font-bold disabled:opacity-45"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                />
                <span style={{ color: 'var(--kp-text-muted)' }}>min</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 divide-y md:divide-y-0 pt-1" style={{ borderColor: 'var(--kp-border)' }}>
              <label className="flex items-center justify-between py-2 min-h-11 cursor-pointer gap-2">
                <span className="text-sm font-medium">Stop on error (hold cursor until right key)</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.stopOnError)}
                  onChange={(e) => updateSettings({ stopOnError: e.target.checked })}
                  className="w-5 h-5 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between py-2 min-h-11 cursor-pointer gap-2">
                <span className="text-sm font-medium">Blind mode (hide typed colors)</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.blindMode)}
                  onChange={(e) => updateSettings({ blindMode: e.target.checked })}
                  className="w-5 h-5 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between py-2 min-h-11 cursor-pointer gap-2">
                <span className="text-sm font-medium">Smooth caret transitions</span>
                <input
                  type="checkbox"
                  checked={settings.smoothCaret !== false}
                  onChange={(e) => updateSettings({ smoothCaret: e.target.checked })}
                  className="w-5 h-5 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between py-2 min-h-11 cursor-pointer gap-2">
                <span className="text-sm font-medium">Show finger-position guidance</span>
                <input
                  type="checkbox"
                  checked={settings.showFingerHints}
                  onChange={(e) => updateSettings({ showFingerHints: e.target.checked })}
                  className="w-5 h-5 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between py-2 min-h-11 cursor-pointer gap-2">
                <span className="text-sm font-medium">Story mode on result screens</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.storyMode)}
                  onChange={(e) => updateSettings({ storyMode: e.target.checked })}
                  className="w-5 h-5 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between py-2 min-h-11 cursor-pointer gap-2">
                <span className="text-sm font-medium">Break &amp; posture reminder (idle/results only)</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.breakReminderEnabled)}
                  onChange={(e) => updateSettings({ breakReminderEnabled: e.target.checked })}
                  className="w-5 h-5 shrink-0"
                />
              </label>

              <label className="flex items-center justify-between py-2 min-h-11 cursor-pointer gap-2 md:col-span-2">
                <span className="text-sm font-medium">Capture mistakes locally for Mistake Replay</span>
                <input
                  type="checkbox"
                  checked={settings.saveMistakeHistory !== false}
                  onChange={(e) => updateSettings({ saveMistakeHistory: e.target.checked })}
                  className="w-5 h-5 shrink-0"
                />
              </label>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 3: Sound */}
      {activeTab === 'sound' && (
        <div role="tabpanel" aria-label="Sound settings" className="kp-density-stack">
          <Card as="section" className="kp-density-card space-y-4">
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
              <label className="flex items-center gap-2 text-sm font-medium min-h-11 cursor-pointer">
                <input
                  type="checkbox"
                  checked={soundSettings.focusSoundEnabled !== false}
                  onChange={(e) => updateSoundSettings({ focusSoundEnabled: e.target.checked })}
                  className="w-5 h-5"
                />
                Keystrokes in Focus Mode
              </label>
              <label className="flex items-center gap-2 text-sm font-medium min-h-11 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(soundSettings.ambientSoundEnabled)}
                  onChange={(e) => updateSoundSettings({ ambientSoundEnabled: e.target.checked })}
                  className="w-5 h-5"
                />
                Soft ambient synth hum
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {[
                { key: 'keyboardVolume', label: 'Keyboard Volume' },
                { key: 'uiVolume', label: 'UI Volume' },
                { key: 'rewardVolume', label: 'Reward Volume' },
                { key: 'ambientSoundVolume', label: 'Ambient Volume' },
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
        </div>
      )}

      {/* Tab 4: Data & Backup */}
      {activeTab === 'data' && (
        <div role="tabpanel" aria-label="Data and backup settings" className="kp-density-stack">
          <BackupDataCard />

          <Card as="section" className="kp-density-card flex flex-wrap items-center justify-between gap-4">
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
        </div>
      )}

      {/* Tab 5: About */}
      {activeTab === 'about' && (
        <div role="tabpanel" aria-label="About KeyPilot" className="kp-density-stack">
          <Card as="section" className="kp-density-card flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--kp-success)' }} aria-hidden="true" />
            <div className="space-y-1 text-xs">
              <div className="font-bold text-sm">100% Local-First &amp; Offline-Ready</div>
              <p style={{ color: 'var(--kp-text-muted)' }}>
                All typing sessions, key latency statistics, custom passages, and badges stay strictly in your browser (localStorage &amp; IndexedDB) with zero external requests or cloud accounts.
              </p>
            </div>
          </Card>

          <VersionHistoryCard />
        </div>
      )}

      <Modal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset All Local KeyPilot Data?"
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm" style={{ color: 'var(--kp-text-muted)' }}>
            This permanently removes all sessions, lessons, 684-stage academy progress, XP/achievements, custom passages, settings, and IndexedDB collections from this browser (your selected visual theme will stay). Consider exporting a backup first.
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
