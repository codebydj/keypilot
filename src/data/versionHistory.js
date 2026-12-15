export const APP_VERSION = '0.6.4';

export const VERSION_HISTORY = [
  {
    version: '0.6.4',
    date: '2026-12-15',
    tag: 'Data Safety',
    title: 'Backup/Restore, IndexedDB Auto-Migration & Version History',
    changes: [
      'Added IndexedDB storage adapter (idbStore) with verified migration for >500 sessions and large custom passage libraries, plus automatic localStorage fallback.',
      'Added full JSON Export & Import (Merge and Replace modes) with preview counts, pre-import safety backup, one-tap Undo, and 14-day backup reminders.',
      'Extended Settings reset to clean all Phase 6 localStorage keys and IndexedDB stores while keeping the active theme.',
      'Added Version & History timeline in Settings and hardened JSON import against prototype keys.',
    ],
  },
  {
    version: '0.6.3',
    date: '2026-12-14',
    tag: 'Phase 6D',
    title: 'Custom Practice Passages & CS Starter Packs',
    changes: [
      'Built /passages manager with search, type/language filters, favorites, duplication, and normalization tools.',
      'Added 23 starter passages across prose/notes and C++, JavaScript, and Python code snippets.',
      'Extended useTypingEngine and TypingArea with Tab alignment and Enter auto-indent for code mode.',
    ],
  },
  {
    version: '0.6.2',
    date: '2026-12-13',
    tag: 'Phase 6C',
    title: 'Anime Visual Language & Hana Companion Upgrade',
    changes: [
      'Integrated self-hosted Nunito rounded typography and offset anime card surfaces.',
      'Upgraded HanaPanel with 7 SVG expressions and situation-aware non-repeating dialogue.',
      'Added theme-aware particle/ambient effects, parallax hero, 8 Rank Emblems, and visual-novel stage completion scene.',
    ],
  },
  {
    version: '0.6.1',
    date: '2026-12-12',
    tag: 'Phase 6A–6B',
    title: 'Responsive App Shell & 8-Theme Token Architecture',
    changes: [
      'Refactored responsive Sidebar, TopBar, slide-in Drawer, and mobile BottomTabBar for 360px–1440px+ viewports.',
      'Added Tailwind v4 @theme design tokens with 8 WCAG-verified themes (Anime, Light, Dark, Sakura, Midnight Neon, Cyber Tokyo, Space Academy, System).',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-10',
    tag: 'Phase 5',
    title: 'Analytics, Gamification Engine & Arcade',
    changes: [
      'Added Recharts typing trend analytics with 7d/30d/90d/All-time filtering and activity calendar heatmap.',
      'Built XP & Rank progression, 28 badges + 8 secret challenges, daily deterministic missions, inventory, mistake replay, Web Audio soft synth, and 4 mini-games.',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-08',
    tag: 'Phase 4',
    title: 'Adaptive Weak-Key Engine & 600-Stage Academy',
    changes: [
      'Launched 600 progressive typing stages across 12 curriculum sections with star & score evaluation.',
      'Added statistical weak-key detection (10+ attempt threshold) and multi-level personalized drill generation.',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-06',
    tag: 'Phase 3',
    title: 'Interactive QWERTY Keyboard & Finger Guidance',
    changes: [
      'Built full 5-row visual QWERTY keyboard with Shift/symbol support, hand/finger position guides, and per-key accuracy heatmap.',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-04',
    tag: 'Phase 2',
    title: 'Structured Lesson Progression',
    changes: [
      'Created 36 structured lessons spanning Home Row, Top Row, Bottom Row, Numbers, Symbols, and Mixed Practice.',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-01',
    tag: 'Phase 1',
    title: 'KeyPilot Foundation & Core Typing Engine',
    changes: [
      'Built Dashboard, Quick Test modes (15s–120s & passage mode), real-time WPM/CPM/accuracy metrics, and local-first LocalStorage persistence.',
    ],
  },
];
