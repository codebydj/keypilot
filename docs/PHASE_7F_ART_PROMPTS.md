# KeyPilot Phase 7F — Prioritized Anime Art Pack Prompts (`v0.8.1`)

This prompt catalog expands KeyPilot's original anime artwork pack in strict priority order (**P0 → P3**) and is grouped by **Character**, **Environment**, **Banner**, **Game**, and **Reward**.

> **Workflow Policy:** Images are **not** generated automatically. After generating or supplying images externally, place source masters in `art-src/<category>/` (supporting `.png`, `.jpg`, `.jpeg`, or `.webp`) and run `npm run art:optimize` followed by `npm run art:check` to normalize filenames, validate dimensions and alpha transparency, generate `-thumb` / `-sm` variants, and update `src/data/art/artManifest.js`.

---

## Visual Continuity Reference (Match Existing Cast)
- **Hana** (`hana/*.webp`): Main Academy flyer wearing lavender/pink star-ribbon jacket, warm violet-blue eyes, pastel anime cel shading.
- **Pip** (`pip/*.webp`): Compact rounded white-and-cyan/pastel starship mascot with floating glowing ear-fins and crisp dark-slate lineart.
- **Professor Mochi** (`characters/mochi-*.webp`): Fluffy white cat scholar wearing circular wire glasses with starry galaxy eyes and a pastel-blue lab coat with pocket microscope & clipboard (`533×800`).
- **Yuki the Archivist** (`characters/yuki-*.webp`): Soft silver-haired archivist wearing a warm cream/slate academy knit sweater over pleated skirt holding an archival logbook (`400×800`).

---

## Priority P0 — Character Expansion (`public/art/characters/`)

**Shared Character Style Tag:**  
`Original cel-shaded modern anime character portrait, crisp dark-violet/slate lineart, soft pastel lighting, transparent alpha PNG/WebP background, full-body composition matching KeyPilot Academy style, no text, no watermark, no copyrighted logos.`  
**Target Spec:** Portrait `400×800` (or `533×800` for rounded mascot), transparent RGBA (`<= 150 KB` WebP + `256px` `-thumb.webp`).

### 1. Kaede — Speed & Coaching Specialist (`codex.kaede.*`)
- **`characters/kaede-stand.webp`** *(Registered Slot `codex.kaede.stand`)*  
  Energetic crimson-rose and pearl-white track jacket over academy uniform, sporty wristband, warm confident smile, standing upright holding a lightweight holographic stopwatch tablet.
- **`characters/kaede-explain.webp`** *(Registered Slot `codex.kaede.explain`)*  
  Kaede leaning slightly forward pointing upward with one hand in a crisp coaching gesture, bright sparkle eyes, upbeat teaching smile.
- **`characters/kaede-cheer.webp`** *(Teaching / Encouragement Expansion)*  
  Kaede giving an encouraging two-finger victory/thumbs-up sign with warm glowing cheek highlight and cheerful motivational expression.
- **`characters/kaede-focused.webp`** *(Teaching / Drill Concentration Expansion)*  
  Kaede looking steadily ahead with subtle focused brow and fingers poised near holographic floating keycaps, calm cadence-coaching stance.

### 2. Rin — Rhythm Specialist & Arcade Challenger (`codex.rin.*`)
- **`characters/rin-stand.webp`** *(Registered Slot `codex.rin.stand`)*  
  Cool sky-blue and silver anime rhythm student wearing sleek geometric over-ear headphones and cropped synthwave academy vest, relaxed stance tapping fingers lightly to a beat.
- **`characters/rin-explain.webp`** *(Registered Slot `codex.rin.explain`)*  
  Rin smiling brightly while gesturing toward floating holographic beat bars / rhythm key-lanes, playful confident posture.
- **`characters/rin-challenge.webp`** *(Challenge Expression Expansion)*  
  Rin leaning into a friendly competitive smirk, adjusting headphones with one hand, subtle neon-cyan highlight shimmer ready for an arcade duel.
- **`characters/rin-victory.webp`** *(Arcade Victory Expression Expansion)*  
  Rin winking with a bright celebratory grin holding up an illuminated star-rank combo tally gesture.

### 3. Kiri — Precision Scholar & Secret Strategist (`codex.kiri.*`)
- **`characters/kiri-stand.webp`** *(Registered Slot `codex.kiri.stand`)*  
  Composed teal and midnight-indigo scholar wearing minimalist half-rim glasses and tailored academy capelet, calm attentive eyes, holding a pocket star-chart keycap slate.
- **`characters/kiri-explain.webp`** *(Registered Slot `codex.kiri.explain`)*  
  Kiri adjusting glasses lightly with one hand while raising a finger in an analytical deduction pose, composed knowing smile.
- **`characters/kiri-mysterious.webp`** *(Mysterious Expression Expansion)*  
  Kiri standing with capelet angled slightly, subtle starlight glint across glasses, soft enigmatic half-smile hinting at hidden academy challenges.
- **`characters/kiri-friendly.webp`** *(Friendly Expression Expansion)*  
  Kiri with relaxed shoulders, warm gentle smile, lowered slate, welcoming players with approachable scholarly warmth.

### 4. Professor Mochi — Expanded Analytics Expressions (`codex.mochi.*`)
*(Preserve exact white fluffy cat design, round glasses, starry eyes, and pastel-blue lab coat from `mochi-stand.webp`.)*
- **`characters/mochi-celebrate.webp`**: Mochi raising both front paws happily beside a glowing floating chart star, bright sparkling anime eyes (`533×800`).
- **`characters/mochi-happy.webp`**: Mochi beaming gently while hugging the clipboard comfortably with curled happy tail (`533×800`).
- **`characters/mochi-thinking.webp`**: Mochi tilting head slightly with one paw resting thoughtfully on chin and subtle floating question-mark aura beside ears (`533×800`).

### 5. Yuki the Archivist — Expanded Curriculum Expressions (`codex.yuki.*`)
*(Preserve exact silver hair, warm cream sweater, slate skirt, and archival styling from `yuki-stand.webp`.)*
- **`characters/yuki-happy.webp`**: Yuki hugging her leather-bound Academy chronicle with a serene warm smile (`400×800`).
- **`characters/yuki-thinking.webp`**: Yuki placing a fingertip near chin while gazing upward reflectively with a closed bookmark ribbon (`400×800`).
- **`characters/yuki-reading.webp`**: Yuki holding an open softly glowing typing chronicle in both hands, absorbed in calm study (`400×800`).

---

## Priority P1 — Environment Expansion (`public/art/scenes/`)

**Shared Environment Style Tag:**  
`Wide painterly anime background illustration, crisp architectural perspective, atmospheric depth, soft readable pastel-to-rich sky contrast, ZERO characters, ZERO embedded text, opaque landscape 16:9 composition.`  
**Target Spec:** `1920×1080` WebP (`<= 250 KB`) + `960×540` `-sm.webp` (`<= 90 KB`), opaque RGB (no alpha needed).  
*(These enrich modal/arcade/context backdrops without altering the existing 14-theme palette bindings.)*

1. **`scenes/arcade-world.webp`** — *Arcade World*: Pastel neon sakura and starlight orbital game parlor with glowing arcade cabinets (blank abstract glass displays, no text), floating hologram rings, and twilight violet sky.
2. **`scenes/programmer-room.webp`** — *Programmer Training Room*: Clean twilight glass study observatory with sleek minimalist mechanical keyboard desk silhouette, dual soft-glow monitors showing abstract geometric bracket shapes, warm desk lamp, night skyline outside.
3. **`scenes/victory-arena.webp`** — *Victory Arena*: Open sunlit orbital celebration terrace above soft drifting clouds, floating golden-rose confetti ribbons, crystal archways framing radiant morning sky.
4. **`scenes/dojo-zen.webp`** — *Zen Typing Dojo*: Serene morning wooden tatami study room with open shoji screens looking out onto cherry blossom trees, subtle incense mist, and distant misty mountain silhouette.
5. **`scenes/starlight-bridge.webp`** — *Starlight Bridge*: Panoramic glass orbital flight deck bridge curving over sapphire nebula clouds, soft holographic constellation arc rails, calm high-altitude starlight.

---

## Priority P1 — Banner Expansion (`public/art/banners/`)

**Shared Banner Style Tag:**  
`Ultra-wide atmospheric anime ribbon banner illustration, smooth panoramic lighting, clean negative space on left third for UI typography contrast, zero characters, zero text.`  
**Target Spec:** `1600×400` WebP (`<= 120 KB`), opaque RGB.

- **Chapter Banner Audit:** The 6 existing banners (`banner-dawn`, `banner-day`, `banner-sunset`, `banner-night`, `banner-stars`, `banner-aurora`) cleanly map two chapters per banner across Chapters 1–12. No extra chapter banners are required right now; prioritize the 3 specialized functional banners below:
1. **`banners/banner-arcade.webp`** — *Arcade Banner*: Vibrant lavender-rose arcade skyline strip with starry light trails on right half, calm soft gradient on left third (`GamesPage`).
2. **`banners/banner-programmer.webp`** — *Programmer Banner*: Sleek indigo studio dusk panorama with subtle glowing geometric prism keycaps and faint abstract glyph silhouettes on right, dark-clean left zone (`ProgrammerPage`).
3. **`banners/banner-victory.webp`** — *Victory Banner*: Bright aurora-gold celebration horizon with sunlit petals and soft star-confetti bokeh along right edge (`Victory / Personal Best` accents).

---

## Priority P2 — Game Card Artwork (`public/art/games/`)

**Shared Game Card Style Tag:**  
`Vibrant anime key-art game card illustration, dynamic central focal composition, crisp cel shading + atmospheric glow, landscape 16:9 framing, NO baked title text or logos.`  
**Target Spec:** `800×450` WebP (`<= 120 KB`) + `400×225` `-sm.webp` (`<= 35 KB`), opaque RGB.  
*(Active 4 arcade modes currently reuse `sticker.flame`, `sticker.stars`, `sticker.sparkle`, `sticker.trophy`; these 6 match the documented modes in `docs/GAME_CONCEPTS.md`.)*

1. **`games/space-typing-race.webp`** — *Space Typing Race*: Sleek pastel-violet and white academy starfighter streaking along an illuminated orbital light-ring track with rival neon trails ahead against starlight clouds.
2. **`games/falling-word-defense.webp`** — *Falling-Word Defense*: Translucent cyan hexagonal academy dome shield catching luminous meteor orbs drifting down through violet twilight skies above rooftops.
3. **`games/typing-boss-battle.webp`** — *Typing Boss Battle*: Imposing original dark-indigo and neon-cyan geometric Glitch Sentinel mech hovering in a docking bay facing glowing sonic energy barriers.
4. **`games/keyboard-dungeon.webp`** — *Keyboard Dungeon*: Atmospheric moonlit crystal library dungeon chamber with floating luminous rune keycap stepping stones leading toward an ornate glowing pedestal.
5. **`games/word-survival.webp`** — *Word Survival*: Quiet sakura-night shrine stone path under swirling blossom petals lit by floating paper lanterns and a calm glowing hourglass ring.
6. **`games/digital-treasure-hunt.webp`** — *Digital Treasure Hunt*: Sunlit coastal sky-island archipelago archipelago map table with brass compass, holographic starlight grid projection, and open archival chest.

---

## Priority P3 — Reward & Collectible Artwork (`public/art/rewards/`)

**Shared Reward Style Tag:**  
`Polished chibi anime UI emblem / collectible icon on clean transparent background, crisp dark-slate outline, luminous cel highlights, centered square 512x512 composition, ZERO baked text.`  
**Target Spec:** `512×512` transparent RGBA WebP (`<= 60 KB`) + `192px` `-thumb.webp` (`<= 25 KB`).

> **Sticker Reuse Policy:** Existing `stickers/*` (`flame`, `heart`, `sleepy`, `sparkle`, `stars`, `sweat`, `thumbsup`, `trophy`) already power all `RewardToast` notifications, `DailyMissionsPage` header reactions, `BreakReminderBanner`, and `ResultPage` status reactions—so avoid creating duplicate reaction stickers.

### A. Achievement Emblems
- **`rewards/emblem-speed.webp`**: Aerodynamic winged silver-and-cyan starlight keycap crest with subtle supersonic wind trails.
- **`rewards/emblem-accuracy.webp`**: Faceted emerald-and-gold precision prism target reticle framing a pristine glowing diamond keycap.
- **`rewards/emblem-mythic.webp`**: Radiant astral crescent crown emblem forged in lavender-gold with floating constellation sparkles.

### B. Special Mission Rewards
- **`rewards/mission-crest.webp`**: Wax-sealed pastel crimson and gold Space Academy daily dispatch ribbon rosette with tiny star emblem.
- **`rewards/mission-streak-orb.webp`**: Luminous crystal starlight hourglass orb containing miniature swirling cherry-blossom petals and flame core.

### C. Collectible Companion Items (`COMPANION_ITEMS` in `src/data/achievements/rewards.js`)
- **`rewards/item-wing-badge.webp`**: Polished sakura-pink and gold winged pilot insignia pin (*Sakura Wing Emblem*).
- **`rewards/item-nebula-visor.webp`**: Sleek curved translucent violet-cyan holographic flight visor (*Nebula Visor*).
- **`rewards/item-starlight-halo.webp`**: Delicate floating iridescent lavender ring studded with four miniature twinkling star gems (*Starlight Halo*).

### D. Seasonal Reward Illustrations
- **`rewards/season-spring.webp`**: Delicate cherry-blossom porcelain hairpin ribbon crest for Spring challenges.
- **`rewards/season-summer.webp`**: Translucent sea-glass festival windchime with glowing azure star talisman.
- **`rewards/season-autumn.webp`**: Crisp amber maple leaf crest woven with golden archival bookmark cord.
- **`rewards/season-winter.webp`**: Crystalline snowflake compass medallion with warm aurora core glow.

---

## Drop-In Post-Supply Checklist
1. Place master files (`.png`, `.jpg`, `.jpeg`, or `.webp`) under `art-src/<category>/<target-name>` (exact kebab-case names above, e.g., `art-src/characters/kaede-stand.png` or `art-src/games/space-typing-race.png`).
2. Run `npm run art:optimize` — preserves originals in `art-src/`, normalizes names, generates compressed `.webp` + `-thumb.webp` / `-sm.webp` in `public/art/`, computes dominant placeholder hexes, and regenerates `src/data/art/artManifest.js`.
3. Run `npm run art:check` — validates manifest integrity, file casing, byte budgets, WebP metadata dimensions, and alpha transparency.
4. Record tool/date provenance rows in `docs/ART_LICENSE.md`.
5. Run `node --test tests\*.test.mjs` and `npm run build` before visually inspecting the live pages in Chrome.
