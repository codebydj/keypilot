import { ALL_STAGES, isStageUnlocked } from '../data/curriculum/index.js';
import { ALL_LESSONS } from '../data/lessons/index.js';
import { ALL_STARTER_PASSAGES } from '../data/starterPassages.js';
import { fuzzyMatchScore } from './features6E4.js';

export const COMMAND_PAGES = [
  { id: 'page-dashboard', label: 'Dashboard', hint: 'Home cockpit', to: '/' },
  { id: 'page-quick-test', label: 'Quick Test', hint: 'Timed speed sprint', to: '/quick-test' },
  { id: 'page-lessons', label: 'Academy & Lessons', hint: '600 stages + 36 lessons', to: '/lessons' },
  { id: 'page-passages', label: 'Custom Passages', hint: 'Prose, notes & starter packs', to: '/passages' },
  { id: 'page-programmer', label: 'Programmer Mode', hint: 'Symbols & C++/JS/Python', to: '/programmer' },
  { id: 'page-keyboard', label: 'Interactive Keyboard', hint: 'Finger guide & heatmap', to: '/keyboard' },
  { id: 'page-weak-keys', label: 'Weak Keys & Speed Profile', hint: 'Adaptive drills', to: '/weak-keys' },
  { id: 'page-analytics', label: 'Analytics', hint: 'Charts & weekly review', to: '/analytics' },
  { id: 'page-achievements', label: 'Achievements', hint: 'Badges & secret tasks', to: '/achievements' },
  { id: 'page-missions', label: 'Daily Missions', hint: 'Today goals & XP claims', to: '/daily-missions' },
  { id: 'page-inventory', label: 'Inventory', hint: 'Titles & ranks', to: '/inventory' },
  { id: 'page-games', label: 'Typing Games', hint: 'Combo & survival challenges', to: '/games' },
  { id: 'page-settings', label: 'Settings', hint: 'Appearance, typing, sound, backup', to: '/settings' },
];

export const COMMAND_THEMES = [
  { id: 'anime', label: 'Theme: Anime' },
  { id: 'light', label: 'Theme: Light' },
  { id: 'dark', label: 'Theme: Dark' },
  { id: 'sakura', label: 'Theme: Sakura' },
  { id: 'midnight-neon', label: 'Theme: Midnight Neon' },
  { id: 'cyber-tokyo', label: 'Theme: Cyber Tokyo' },
  { id: 'space-academy', label: 'Theme: Space Academy' },
  { id: 'shonen-sunrise', label: 'Theme: Shonen Sunrise' },
  { id: 'magical-star', label: 'Theme: Magical Star' },
  { id: 'mecha-neon', label: 'Theme: Mecha Neon' },
  { id: 'moonlit-shrine', label: 'Theme: Moonlit Shrine' },
  { id: 'meadow-breeze', label: 'Theme: Meadow Breeze' },
  { id: 'retro-cel', label: 'Theme: Retro Cel ’90s' },
  { id: 'system', label: 'Theme: System' },
];

/**
 * Pure ranked search across pages, stages ("stage 25"), lessons, passages, themes, and quick settings.
 */
export function searchCommands({
  query = '',
  customPassages = [],
  stageProgress = {},
  stageUnlocks = {},
  settings = {},
} = {}) {
  const q = query.trim().toLowerCase();
  const results = [];

  // 1. Direct stage number jump (e.g. "stage 25", "s25", "25")
  const stageNumMatch = q.match(/^(?:stage\s*#?|s)?(\d{1,3})$/i);
  if (stageNumMatch) {
    const num = Number(stageNumMatch[1]);
    const st = ALL_STAGES.find((s) => s.stageNumber === num);
    if (st) {
      const unlocked = isStageUnlocked(st, stageProgress, stageUnlocks);
      results.push({
        id: `stage_${st.id}`,
        category: 'Stage',
        label: `Stage ${st.stageNumber}: ${st.title}`,
        hint: unlocked ? st.sectionTitle : `Locked • Pass Stage ${st.stageNumber - 1} first`,
        type: 'navigate',
        to: unlocked ? `/academy/${st.id}` : '/lessons',
        score: 120,
      });
    }
  }

  // 2. Pages
  for (const p of COMMAND_PAGES) {
    const score = Math.max(fuzzyMatchScore(q, p.label), fuzzyMatchScore(q, p.hint));
    if (score > 0) {
      results.push({
        id: p.id,
        category: 'Page',
        label: p.label,
        hint: p.hint,
        type: 'navigate',
        to: p.to,
        score: q ? score + 10 : 90,
      });
    }
  }

  // 3. Quick Toggles & Settings
  const settingActions = [
    {
      id: 'toggle-stop-on-error',
      label: `Stop on Error: ${settings.stopOnError ? 'On -> Turn Off' : 'Off -> Turn On'}`,
      hint: 'Setting toggle',
      type: 'toggle-setting',
      key: 'stopOnError',
      value: !settings.stopOnError,
    },
    {
      id: 'toggle-blind-mode',
      label: `Blind Mode: ${settings.blindMode ? 'On -> Turn Off' : 'Off -> Turn On'}`,
      hint: 'Hide typed character feedback while typing',
      type: 'toggle-setting',
      key: 'blindMode',
      value: !settings.blindMode,
    },
    {
      id: 'density-compact',
      label: 'Density: Compact',
      hint: 'Tighten padding app-wide',
      type: 'toggle-setting',
      key: 'density',
      value: 'compact',
    },
    {
      id: 'density-auto',
      label: 'Density: Auto (<800px height)',
      hint: 'Automatic viewport-aware spacing',
      type: 'toggle-setting',
      key: 'density',
      value: 'auto',
    },
    {
      id: 'density-comfortable',
      label: 'Density: Comfortable',
      hint: 'Roomy spacing everywhere',
      type: 'toggle-setting',
      key: 'density',
      value: 'comfortable',
    },
  ];
  for (const act of settingActions) {
    const score = Math.max(fuzzyMatchScore(q, act.label), fuzzyMatchScore(q, act.hint));
    if (q && score > 0) {
      results.push({ ...act, category: 'Setting', score });
    }
  }

  // 4. Themes
  for (const t of COMMAND_THEMES) {
    const score = fuzzyMatchScore(q, t.label);
    if (q && score > 0) {
      results.push({
        id: `theme_${t.id}`,
        category: 'Theme',
        label: t.label,
        hint: 'Switch color palette immediately',
        type: 'theme',
        themeId: t.id,
        score,
      });
    }
  }

  // 5. Classic Lessons
  for (const l of ALL_LESSONS) {
    const text = `lesson ${l.level} ${l.title} ${l.categoryId}`;
    const score = fuzzyMatchScore(q, text);
    if (q && score > 0) {
      results.push({
        id: `lesson_${l.id}`,
        category: 'Lesson',
        label: `Lesson: ${l.title}`,
        hint: `${l.categoryId} • Level ${l.level}`,
        type: 'navigate',
        to: `/lessons/${l.id}`,
        score,
      });
    }
  }

  // 6. Stage text search (non-numeric)
  if (q && !stageNumMatch) {
    let stageHits = 0;
    for (const s of ALL_STAGES) {
      const score = fuzzyMatchScore(q, `stage ${s.stageNumber} ${s.title} ${s.sectionTitle}`);
      if (score >= 45) {
        results.push({
          id: `stage_txt_${s.id}`,
          category: 'Stage',
          label: `Stage ${s.stageNumber}: ${s.title}`,
          hint: s.sectionTitle,
          type: 'navigate',
          to: isStageUnlocked(s, stageProgress, stageUnlocks) ? `/academy/${s.id}` : '/lessons',
          score: score - 5,
        });
        stageHits += 1;
        if (stageHits >= 6) break;
      }
    }
  }

  // 7. Passages (custom + starters)
  if (q) {
    const allPassages = [
      ...(Array.isArray(customPassages) ? customPassages : []),
      ...ALL_STARTER_PASSAGES,
    ];
    let pHits = 0;
    for (const p of allPassages) {
      if (!p?.title) continue;
      const score = fuzzyMatchScore(q, `${p.title} ${p.type || ''} ${p.language || ''}`);
      if (score >= 45) {
        results.push({
          id: `passage_${p.id}`,
          category: 'Passage',
          label: p.title,
          hint: `Practice passage (${p.type || 'prose'})`,
          type: 'navigate',
          to: '/passages',
          state: { autoPassageId: p.id, nonce: Date.now() },
          score: score - 8,
        });
        pHits += 1;
        if (pHits >= 5) break;
      }
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, 14);
}
