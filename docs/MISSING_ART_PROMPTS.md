# KeyPilot Missing Art Assets & Generation Prompts (`v0.8.1`)

> **Phase 7F Expansion:** For the full prioritized **Character, Environment, Banner, Game, and Reward** prompt catalog (P0–P3) plus drop-in pipeline instructions, see [PHASE_7F_ART_PROMPTS.md](./PHASE_7F_ART_PROMPTS.md).

This document summarizes the **currently installed art pack** (`46` available manifest assets across `73` WebP files in `public/art/`), the **`6` registered pending character slots** (`available: false` in `src/data/art/artManifest.js`), and cross-links the expanded Phase 7F targets.

> **Important:** Per Phase 7E rules, **none of the missing images below are generated automatically**, and the UI strictly avoids displaying any unavailable character slots (`kaede`, `rin`, `kiri`) until real WebP artwork is placed in `public/art/` and indexed via `npm run art:optimize`.

---

## 1. Existing Inventory Summary (`public/art/`)

| Group | Manifest Count | Disk Files | Notes |
|---|---:|---:|---|
| `hana/*` (7 expressions) | 7 | 14 | `idle`, `cheer`, `celebrate`, `focused`, `worried`, `sleepy`, `surprised` + `-thumb` (`400×800`, 100% integrated) |
| `pip/*` (6 expressions) | 6 | 12 | `idle`, `happy`, `alert`, `thinking`, `sleepy`, `wave` + `-thumb` (`800×800`, 100% integrated) |
| `characters/*` (Mochi & Yuki) | 4 | 8 | `mochi-stand`, `mochi-explain`, `yuki-stand`, `yuki-explain` + `-thumb` (`available: true`, integrated on Analytics & Lessons) |
| `characters/*` (Pending slots) | 6 | 0 | `kaede-*`, `rin-*`, `kiri-*` (`available: false`, intentionally unrendered) |
| `scenes/*` (10 themes/environments) | 10 | 20 | `cyber-city`, `meadow-hill`, `mecha-hangar`, `moonlit-shrine`, `rainy-cafe`, `retro-classroom`, `sakura-day`, `sakura-night`, `space-academy`, `sunset-rooftop` + `-sm` |
| `banners/*` (6 chapter headers) | 6 | 6 | `banner-aurora`, `banner-dawn`, `banner-day`, `banner-night`, `banner-stars`, `banner-sunset` |
| `stickers/*` (8 UI reactions) | 8 | 8 | `flame`, `heart`, `sleepy`, `sparkle`, `stars`, `sweat`, `thumbsup`, `trophy` |
| `spot/*` (5 system states) | 5 | 5 | `404`, `empty-passages`, `empty-sessions`, `loading`, `offline` |
| **Total** | **52** | **73** | **46 active slots (`3.62 MB`), 6 pending slots** |

---

## 2. Missing Character Artwork (`6` Registered Pending Slots + Optional Cast Poses)

Shared style tag to prepend to all prompts:  
`Original cel-shaded modern anime character portrait illustration, crisp dark-violet/slate lineart, soft pastel gradients, clean transparent PNG/WebP background, full-body standing composition, 400x800 aspect ratio (1:2 portrait), KeyPilot Space Typing Academy original character design, no copyrighted logos or text.`

### A. Kaede — Speed & Learning Coach (`characters/kaede-stand.webp`, `characters/kaede-explain.webp`)
- **kaede-stand:** Confident energetic anime typing coach wearing a crimson-rose & pearl track jacket over academy uniform, subtle sporty wristband, warm encouraging smile, natural upright standing pose holding a lightweight holographic stopwatch clipboard, clean transparent background.
- **kaede-explain:** Same original character Kaede leaning slightly forward with one hand gesturing upward in a crisp coaching pose, sparkle eyes, upbeat teaching expression, clean transparent background.

### B. Rin — Rhythm Specialist & Arcade Challenger (`characters/rin-stand.webp`, `characters/rin-explain.webp`)
- **rin-stand:** Cool sky-blue & silver anime music-rhythm student wearing sleek geometric over-ear headphones and cropped synthwave vest, relaxed confident stance tapping fingers rhythmically, crisp cel-shaded highlight, transparent background.
- **rin-explain:** Same original character Rin smiling brightly while pointing lightly toward floating beat bars / air keys, dynamic playful arcade energy, transparent background.

### C. Kiri — Precision & Secret Strategist (`characters/kiri-stand.webp`, `characters/kiri-explain.webp`)
- **kiri-stand:** Composed teal & midnight-indigo anime scholar wearing minimalist half-rim glasses and tailored academy capelet, calm focused eyes, holding a sleek pocket star-chart keycap tablet, clean transparent background.
- **kiri-explain:** Same original character Kiri tilting glasses thoughtfully while raising one finger in a sharp analytical deduction gesture, composed knowing smile, clean transparent background.

### D. Optional Expanded Reaction Poses (Mochi & Yuki Additional Expressions)
- `characters/mochi-celebrate.webp`: Professor Mochi raising a small star chart happily with sparkling anime eyes (`533×800`).
- `characters/yuki-happy.webp`: Yuki the Archivist clutching an open glowing handbook with a gentle smile (`400×800`).

---

## 3. Missing Environment & Banner Artwork (Toward Full 106-Asset Studio Vision)

Shared style tag: `Wide painterly anime background art, atmospheric lighting, crisp architectural perspective, zero characters, zero text, WebP ready.`

- **`banners/banner-arcade.webp` (`1600×400`):** Wide neon sakura & orbital arcade ribbon banner with subtle pixel-star trails and pastel violet horizon, clean left-side negative space for white/dark UI text.
- **`banners/banner-programmer.webp` (`1600×400`):** Wide modern Tokyo glass study desk overlooking twilight city lights with faint holographic code glyphs (`{ } =>`), muted contrast for readable header text.
- **`banners/banner-victory.webp` (`1600×400`):** Wide sunlit sky terrace above drifting clouds with sakura petals and golden sunrise flare for milestone celebrations.
- **`scenes/dojo-zen.webp` (`1920×1080` + `960×540` `-sm`):** Warm sunlit wooden tatami study studio with shoji screens framing distant Mount Fuji silhouette and floating cherry blossoms.
- **`scenes/starlight-bridge.webp` (`1920×1080` + `960×540` `-sm`):** Panoramic KeyPilot orbital flight deck bridge looking out onto nebula clouds and constellation lines.

---

## 4. Missing UI, Sticker & Future Game Concept Artwork

Shared style tag: `Cute chibi anime UI sticker / game sprite on clean transparent background, bold crisp outline, glossy cel highlights, 512x512 square, no baked text.`

- **`stickers/sticker-levelup.webp`:** Winged golden chevron keycap bursting with cyan and pink anime sparkles.
- **`stickers/sticker-combo.webp`:** Chibi Hana pumping both fists beside an anime lightning speed crest.
- **`stickers/sticker-focus.webp`:** Chibi Pip wearing focused headphones poised cleanly over mini F and J keys.
- **`spot/spot-empty-weakkeys.webp`:** Cute celebratory chibi Pip holding a sparkling green checkmark shield surrounded by tiny stars (for 0 weak keys state).
- **`spot/spot-achievement-secret.webp`:** Glowing mysterious crescent lock emblem wrapped in indigo starlight mist (for Secret Challenges section).
- **Future Arcade Game Sprites (see `docs/GAME_CONCEPTS.md`):**
  - `games/ship-hana.webp`: Stylized pastel-violet KeyPilot academy mini starfighter (`256×256`).
  - `games/boss-glitch-sentinel.webp`: Original geometric dark-indigo & neon-cyan Glitch Sentinel mech silhouette (`512×512`).
  - `games/chest-treasure.webp`: Ornate anime archival starlight treasure chest (`512×512`).
