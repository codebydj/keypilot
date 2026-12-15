export const APP_VERSION = '0.7.1';

export const VERSION_HISTORY = [
  {
    version: '0.7.1',
    date: '2026-12-16',
    tag: 'Phase 7B',
    title: 'Anime Character Artwork Integration',
    changes: [
      'Created CharacterDisplay, HanaCompanion, PipCompanion, and pure companionAssets resolver built strictly on top of the Phase 7A Art manifest with zero hard-coded asset paths.',
      'Integrated Hana anime character artwork across Dashboard Hero (priority main portrait), Next Lesson recommendation, Practice Reminders, Typing Academy Hero, Chapter Completion headers, Locked stage/lesson states, and ResultPage celebrations/retry feedback.',
      'Integrated Pip secondary companion artwork across Keyboard Practice guidance, Weak-Key Analysis hints, and Passages / Recent Sessions empty states with deterministic local dialogue.',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-16',
    tag: 'Phase 7A',
    title: 'Art Asset Pipeline & Responsive Image Manifest',
    changes: [
      'Backed up original 46 art assets to art-src/ (gitignored) and normalized filenames (hana/file.webp -> hana/idle.webp, mochi-*, yuki-*) for case-sensitive hosts.',
      'Built sharp-based WebP optimizer (npm run art:optimize) with alpha preservation, -thumb and -sm responsive variants, average placeholder colors, and generated src/data/art/artManifest.js (including 6 reserved kaede/rin/kiri slots with available: false).',
      'Added npm run art:check verification script, <Art /> component with intrinsic sizing (zero CLS), idle single-theme scene preloading, and docs/ART_LICENSE.md provenance log.',
    ],
  },
  {
    version: '0.6.15',
    date: '2026-12-15',
    tag: 'Phase 6E.10',
    title: 'Advanced Achievements & Monthly Badge System',
    changes: [
      'Added 55 new challenging achievements across 10 categories (Typing Speed, Accuracy Mastery, Consistency, Practice Time, Academy Progress, Lessons, Weak-Key Improvement, Games, Programmer Mode, Special/Secret) plus Mythic rarity tier.',
      'Built 120-badge Monthly Badge collection (10 badges/month x 12 unique monthly themes/emblem shapes) with automatic calendar month/year reset, permanent history archive, and idempotent XP rewards.',
      'Upgraded AchievementsPage with Achievements vs Monthly Badges tabs, difficulty filters, completion %, total badge XP, recent unlocks, and Unlocked/Locked/Hidden sections.',
    ],
  },
  {
    version: '0.6.14',
    date: '2026-12-15',
    tag: 'Phase 6E.9',
    title: 'Animal-Based Typing Speed & Rank System',
    changes: [
      'Added centralized 6-tier Animal Speed Rank engine (Turtle, Rabbit, Deer, Cheetah, Falcon, Dragon) requiring 3+ valid completed sessions at >= 90% accuracy.',
      'Created original theme-reactive SVG animal emblems (AnimalAvatar), reusable AnimalRankCard, and one-time AnimalRankUpModal with sound & reduced-motion support.',
      'Integrated Animal Speed Rank into Dashboard, AcademyHero, ResultPage, and Settings (animation, sound, and detailed/compact display toggles) while preserving historical highest rank in keypilot_animal_rank.',
    ],
  },
  {
    version: '0.6.13',
    date: '2026-12-15',
    tag: 'Phase 6E.8',
    title: 'Immersive Academy Experience & Navigation Refinement',
    changes: [
      'Upgraded Lessons Academy with Rank display, XP/goal preview on Recommended Stage, Chapter Map vs Compact Grid view toggle across 12 chapters, and StagePreviewModal for inspecting stage targets before starting.',
      'Streamlined Sidebar to 3 core items (Dashboard, Lessons, Games), removed Analytics & Achievements shortcuts from TopBar, and added a General & Hub tab in Settings linking to Progress & Analytics, Achievements, Quick Test, Passages, and Rewards.',
      'Added one-time first-visit Quick Test welcome popup (QuickTestIntroModal) persisted via keypilot_quick_test_intro_seen.',
    ],
  },
  {
    version: '0.6.12',
    date: '2026-12-15',
    tag: 'Phase 6E.7B',
    title: 'Dashboard, Sidebar & Navigation Usability Correction',
    changes: [
      'Simplified desktop Sidebar to 4 neutral primary items (Dashboard, Lessons, Games, Quick Test) with 14.5px labels, persistent 232px/72px collapse/expand toggle, hover tooltips when collapsed, and zero permanent colored backgrounds or Programmer Mode clutter.',
      'Removed duplicate Quick Test buttons from TopBar and DashboardHero while keeping Quick Test in the sidebar and moving Progress, Missions, Achievements, Rewards, and Settings cleanly into TopBar and mobile Drawer.',
      'Streamlined Dashboard order (Welcome Hero -> Your Next Lesson -> Typing Games -> 4 Performance Stats -> Missions & Achievements -> 2-column Activity & Recent Sessions -> More Practice) and unified Anime theme surface contrast across Sidebar, TopBar, and Dashboard.',
    ],
  },
  {
    version: '0.6.11',
    date: '2026-12-15',
    tag: 'Phase 6E.7',
    title: 'Advanced Lesson & Difficulty UI Redesign',
    changes: [
      'Redesigned /lessons Academy view with AcademyHero (SVG completion ring, stars, best WPM, streak) and Next Recommended Stage card recommending Stage 1 for new users and the next unlocked incomplete stage for returning users.',
      'Upgraded CurriculumSection (12 numbered sections with lock/unlock indicators and paginated 20-stage grid) and created AcademyStageCard with 6 visual difficulty tiers (Beginner, Easy, Intermediate, Advanced, Expert, Master) and 4 distinct status designs (Locked, Available/Up Next, Completed, Mastered).',
      'Aligned Classic 36 Lesson cards with DifficultyBadge and upgraded Special Practice (Programmer Mode with language tags + Adaptive Weak-Key Practice with live weak-key status).',
    ],
  },
  {
    version: '0.6.10',
    date: '2026-12-15',
    tag: 'Phase 6E.6',
    title: 'Navigation & Dashboard Redesign',
    changes: [
      'Reorganized sidebar navigation around Primary destinations (Dashboard, Lessons, Quick Test, Games) with emphasized Lessons/Games treatment, grouped Secondary tracks (Practice, Progress, More -> Custom Passages, Settings), and moved Missions & Achievements + Rank/XP into TopBar.',
      'Removed standalone Keyboard from the main sidebar while keeping /keyboard, virtual keyboard, finger guidance, and key stats fully functional inside practice screens; added Special Practice (Programmer Mode & Weak Keys) inside LessonsPage.',
      'Redesigned Dashboard with a 3-level visual hierarchy: Welcome Hero (Hana, Rank/XP, Animal Speed Rank placeholder, Start/Continue Learning CTA), Learning Priority card, Games Spotlight (4 playable games with live best scores), 4 Quick Statistics tiles, compact Daily Missions, Achievements summary, ActivityCalendar, and Practice shortcuts.',
    ],
  },
  {
    version: '0.6.9',
    date: '2026-12-15',
    tag: 'Phase 6E.5a',
    title: '6 New Anime Themes, Motion System, Focus-Mode Allowlist & Hot-Path Fix',
    changes: [
      'Eliminated the keystroke/completion LoAF by buffering keyboard stats and mistake history in-memory until completion/pause/exit/pagehide and converting VirtualKeyboard + KeyboardKey to pure DOM refs via effectsBus.',
      'Added 6 WCAG AA-verified anime themes (Shonen Sunrise, Magical Star, Mecha Neon, Moonlit Shrine, Meadow Breeze, Retro Cel ’90s) plus pre-paint Theme by Time of Day scheduling.',
      'Built useMotion() and a strict Focus-Mode allowlist (combo flame meter, key ripple, word-complete pop, smooth caret, error cross, and edge katakana SFX pops with optional English captions).',
      'Upgraded Hana SVG tropes (sparkle eyes, blush, sweat drop, anger cross, !/? pops, power-up aura, chibi mode), theme-specific ambient effects, Level-Up transformation ribbon, rank emblem tinting, count-up stat tiles, and Settings -> Effects Preview.',
    ],
  },
  {
    version: '0.6.8',
    date: '2026-12-15',
    tag: 'Phase 6E.4',
    title: 'Useful Features Pack, Typing Options, Command Palette & Goals',
    changes: [
      'Prefetched the ResultPage chunk during idle focus entry to eliminate the cold first-completion long task.',
      'Added Stop on error, Caret style (underline/block/line), Smooth caret, Text size slider, and Blind mode with zero hot-path per-keystroke React state and quick Pause Menu toggles.',
      'Added Command Palette (Ctrl+K), Shortcut Cheat Sheet (?), and Tab -> Enter quick restart (disabled in Code Mode), strictly guarded outside typing inputs.',
      'Added Target WPM and Target Accuracy progress rings on Dashboard stat tiles, per-mode Personal Bests with ▲/▼ deltas, Smart Practice Launcher, Stage/Lesson search & picker filter, optional Break/Posture reminder, and Sunday/on-demand Weekly Review.',
    ],
  },
  {
    version: '0.6.7',
    date: '2026-12-15',
    tag: 'Phase 6E.3',
    title: 'Compact Bento Dashboard, Today’s Plan & App-Wide UI Density',
    changes: [
      'Redesigned Dashboard into a 3-row bento layout fitting above the fold at 1366x768 and 1440x900: compact merged Hana + Rank/XP + Continue hero strip, 4 compact stat tiles, and side-by-side 3-row Daily Missions + tightened Activity Calendar.',
      'Added computeContinueTarget (resuming attempted or next unlocked stage/lesson) and deterministic 3-step Today’s Plan with session-derived completion and one-tap Focus Mode launches.',
      'Implemented app-wide UI Density (Auto/Compact/Comfortable) via CSS --kp-space-scale tokens, auto-switching to Compact under 800px viewport height so all 13 desktop sidebar items fit with zero nav scrollbar.',
      'Grouped Settings into 5 tabs (Appearance, Typing, Sound, Data & Backup, About) and tuned Weak Keys, Analytics, and Passages first-screen density.',
    ],
  },
  {
    version: '0.6.6',
    date: '2026-12-15',
    tag: 'Phase 6E.2',
    title: 'Full-Screen Focus Practice Mode & Separate Result Routes',
    changes: [
      'Added full-screen PracticeLayout (slim 48px bar, Esc pause menu, section-only stage/lesson picker, and exit confirmation while mid-session) across Academy stages, Classic Lessons, Quick Test runs, Keyboard drills, Custom Passages, Programmer Mode, Weak-Key drills, and Games.',
      'Merged compact FingerGuide directly into VirtualKeyboard during focus mode and clamped key row heights so typing + keyboard fit within 1366x768 without vertical scroll.',
      'Moved completion views onto dedicated /academy/:stageId/result, /lessons/:lessonId/result, /quick-test/result, and /play/result routes backed by in-memory payloads and synchronous keypilot_last_result reload fallback.',
      'Added Enter (primary) and R (retry) keyboard shortcuts, ▲/▼ performance deltas, top-3 mistyped key/bigram Drill These navigation, in-modal Mistake Replay, and Settings -> Story mode toggle.',
    ],
  },
  {
    version: '0.6.5',
    date: '2026-12-15',
    tag: 'Phase 6E.1',
    title: 'Calendar Contrast Fix, Completion Frame Optimization & Context Memoization',
    changes: [
      'Fixed Tooltip wrapper sizing and rebuilt ActivityCalendar with a container-query fixed 7-row cell grid (12w <md, 16w >=md), distinct theme-safe tiers, and today indicator ring.',
      'Eliminated post-stage lag: paint completion UI first in memory, defer persistence to idle time with synchronous pagehide/Next Stage flush, and memoized App/Gamification contexts.',
      'Replaced per-character React typewriter state in StageCompletionReport with ref-driven textContent updates, capped canvas DPR to 1.5, and unmounted ambient/particle canvases on practice/result routes.',
    ],
  },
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
