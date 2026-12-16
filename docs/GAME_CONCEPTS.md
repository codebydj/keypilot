# KeyPilot Future Typing Game Concepts

> **Status:** Concept Design Document Only (`v0.7.5`)  
> These concepts expand KeyPilot's isolated Typing Games Arcade beyond the currently live 4 modes (`Speed Burst`, `Combo Multiplier`, `Daily Challenge`, `Survival Mode`). None of these 6 modes are implemented yet.

---

## 1. Space Typing Race
- **Core gameplay idea:** Pilot an academy starfighter across a multi-lane orbital track against AI pace rivals calibrated around the player's recent WPM (e.g., `+5%`, `+15%`, and Personal Best ghosts). Clean keystrokes boost thrusters, while mistakes briefly flicker shields and slow acceleration.
- **Typing skill trained:** Sustained high WPM consistency, smooth word-to-word transitions, and steady cadence under mild time pressure.
- **Difficulty progression:** Starts with short common words at Novice pace (`25 WPM` ghost), advances through multi-clause sentences (`45–65 WPM` rival jets), and unlocks Meteor Belt rounds mixing capitalization and numbers (`75+ WPM`).
- **Possible character involvement:** **Hana** cheers from the pilot seat (`cheer`, `celebrate`, `surprised` on overtaking ghosts); **Pip** flashes quick telemetry pace callouts at lap checkpoints.
- **Required artwork:** Reuses existing `scene.space-academy` backdrop, `banner.stars`, `sticker.flame` / `sticker.rocket`, plus optional future mini top-down starship sprite variants (no external/copyrighted IP).
- **Potential rewards:** Bonus XP scaled by placement (`1st / 2nd / 3rd`), race win streak milestones, `"Starfighter Pilot"` title, and Speed-category achievements.

---

## 2. Falling-Word Defense
- **Core gameplay idea:** Words drift downward from orbit toward the Space Academy dome; typing a target word locks telemetry onto it and clears it cleanly before impact. Entering any prefix highlights matching falling targets, and clearing combo waves triggers shield recharges.
- **Typing skill trained:** Visual word scanning, rapid target switching, short-burst accuracy without spamming Backspace, and cross-row finger shifts.
- **Difficulty progression:** Wave 1 drops slow 3–4 letter home/top-row words; mid waves mix bottom-row vocabulary and faster descent speeds; Boss Waves include shielded two-word phrases, digits, and punctuation tokens.
- **Possible character involvement:** **Pip** acts as radar lookout (`alert`, `happy`, `worried` when dome HP drops to 1); **Hana** celebrates clean wave clears.
- **Required artwork:** Reuses existing `scene.cyber-city` / `scene.mecha-hangar`, `sticker.sparkle`, and `banner.night`; future wave sprites can use clean SVG/CSS energy beams and shield domes.
- **Potential rewards:** Wave survival XP, `"Orbital Defender"` title, Accuracy Mastery combo badges, and monthly wave-clear stamps.

---

## 3. Typing Boss Battle
- **Core gameplay idea:** Turn-free real-time encounter where a mechanized Glitch Sentinel launches timed attack bars containing syntax phrases, tricky bigrams (pulled from `keypilot_timing_stats`), or symbol shields. Typing each phrase cleanly breaks armor segments and deals damage, whereas mistypes weaken your block.
- **Typing skill trained:** High-pressure accuracy on personal weak keys, slow letter bigrams, shifted symbols, and endurance bursts.
- **Difficulty progression:** Tiered Bosses (`Mk-I Home Guardian`, `Mk-II Shift Core`, `Mk-III Syntax Warden`) scaling phrase complexity, shield HP, and adaptive injection of keys below 85% accuracy.
- **Possible character involvement:** **Hana** rallies at low HP (`worried` → `celebrate` on finisher); **Professor Mochi** (already in `characters/` codex) briefs the boss weakness before round start.
- **Required artwork:** Reuses `scene.mecha-hangar`, `characters/professor-mochi-*`, and `sticker.flame`; future phase will add original SVG/WebP Glitch Mech boss silhouettes.
- **Potential rewards:** Large first-clear Boss XP bounty, rare trophy stickers, `"Glitch Breaker"` title, and boss-specific Secret Challenges.

---

## 4. Keyboard Dungeon
- **Core gameplay idea:** Branching 5-room mini-dungeon crawl on a compact tile map. Each room presents a tactical typing encounter—Locked Chests (punctuation/number codes), Trap Bridges (strict 1-mistake crossings), Treasure Vaults (timed multi-word sprints), and Shrine Rests (zero-error slow calibration to heal).
- **Typing skill trained:** Intentional mode switching between pure precision (`Accuracy Challenge`) and controlled speed (`Mixed Practice`), plus number/symbol control.
- **Difficulty progression:** Floor 1 tests single-row locks and short words; deeper floors introduce multi-sentence riddles, programmer bracket locks (`{ } [ ]`), and optional risk/reward cursed chests.
- **Possible character involvement:** **Yuki the Archivist** (existing `characters/yuki-*`) narrates floor lore and chest clues; **Pip** sniffs out trapped tiles (`thinking` / `alert`).
- **Required artwork:** Reuses `scene.moonlit-shrine`, `characters/yuki-*`, and `sticker.trophy` / `sticker.thumbsup`; future additions could include compact pixel-anime room icons.
- **Potential rewards:** Relic XP bundles, Dungeon depth achievements, `"Dungeon Scholar"` title, and cumulative star bonuses.

---

## 5. Word Survival
- **Core gameplay idea:** Endless single-life endurance ladder expanding on KeyPilot's `Survival Mode`: words spawn in an endless ticker with a dynamic shrinking tolerance meter. Every 10 consecutive clean words restores a sliver of poise or triggers a Fever multiplier (`2x`–`4x` points), while 3 errors end the run.
- **Typing skill trained:** Long-form composure, muscle-memory endurance, error avoidance under fatigue, and clean Spacebar cadence.
- **Difficulty progression:** Smooth continuous curve—starting at high-frequency 4–5 letter words, shifting after 30 words into tricky letter combinations (`qu`, `th`, `tion`), and adding capitals/numbers past 60 words.
- **Possible character involvement:** **Hana** (`focused`, `surprised` at 50+ streaks, `worried` on last life) and **Pip** watching streak fever.
- **Required artwork:** Reuses `scene.sakura-night` / `banner.aurora` and `sticker.stars` with lightweight CSS streak pulse rings.
- **Potential rewards:** High-score leaderboard saved locally in `keypilot_game_history`, endurance XP ticks, and `"Unbroken Focus"` badge tiering.

---

## 6. Digital Treasure Hunt
- **Core gameplay idea:** Decode fragmented Academy logbook coordinates by typing short cipher clues, real-world travel notes, and symbol tags (`[N35.6]`, `#archive-04`, `lat:42.1`). Each completed snippet reveals a grid square on the Cyber Tokyo / Starlight Archipelago map until the hidden cache unlocks.
- **Typing skill trained:** Mixed prose + numbers + shifted symbols (`@ # $ : / - _`) and reading unfamiliar non-dictionary token patterns without staring at the keyboard.
- **Difficulty progression:** Bronze maps use clean lowercase words + dates; Silver maps weave coordinates and hashtags; Gold maps mix short JS/JSON key-value artifacts with narrative clues.
- **Possible character involvement:** **Pip** marks dug tiles (`happy`, `thinking`) while **Hana** and **Yuki** celebrate uncovering archival artifacts.
- **Required artwork:** Reuses `scene.retro-classroom` / `scene.meadow-hill`, `sticker.sparkle`, `sticker.trophy`, and `spot.welcome-scroll`.
- **Potential rewards:** Collectible Lore Entries, XP chests, `"Archipelago Explorer"` title, and Secret achievement triggers.
