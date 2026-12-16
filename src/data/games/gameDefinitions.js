import { getLocalDateKey } from '../missions/dailyMissions.js';
import { createSeededRng, selectAdaptiveWords } from '../../utils/games/gameAdaptive.js';

export const GAME_DEFINITIONS = [
  // Featured Interactive Academy Modes (Phase 8)
  {
    id: 'space-typing-race',
    title: 'Space Typing Race',
    subtitle: '3-Rival Orbital Sprint',
    category: 'Academy Arcade',
    engineType: 'race',
    difficultyLabel: 'Adaptive Speed',
    description: 'Pilot your starfighter across an orbital track against 3 calibrated AI pace rivals. Clean words boost thrusters!',
    instructions: 'Type each target word cleanly to propel your starfighter ahead of Cadet Echo, Comet Wing, and Solaris Ace.',
    adaptiveFocus: 'Gradually scales word speed & rival WPM from your recent typing baseline.',
    durationSeconds: 0,
    maxErrors: null,
    accent: 'from-violet-500/20 to-indigo-500/20',
  },
  {
    id: 'falling-word-defense',
    title: 'Falling-Word Defense',
    subtitle: 'Orbital Dome Shield',
    category: 'Academy Arcade',
    engineType: 'defense',
    difficultyLabel: 'Weak-Key Radar',
    description: 'Intercept descending words before they strike the Academy dome. Prioritize glowing targets to protect your 3 shields!',
    instructions: 'Type the opening letters of any falling word to lock on and clear it before it reaches the shield line.',
    adaptiveFocus: 'Weights falling words toward your weak keys and slowest letter transitions.',
    durationSeconds: 0,
    maxErrors: null,
    accent: 'from-cyan-500/20 to-sky-500/20',
  },
  {
    id: 'typing-boss-battle',
    title: 'Typing Boss Battle',
    subtitle: 'Glitch Sentinel Raid',
    category: 'Academy Arcade',
    engineType: 'boss',
    difficultyLabel: 'Boss Challenge',
    description: 'Break armored Glitch Sentinel attack waves before its charge bar fills. Combos deal critical strikes!',
    instructions: 'Type each incoming Sentinel phrase cleanly before its attack gauge reaches 100%.',
    adaptiveFocus: 'Targets difficult bigrams, weak keys, and Shift/symbol shields at higher tiers.',
    durationSeconds: 0,
    maxErrors: null,
    accent: 'from-rose-500/20 to-pink-500/20',
  },
  {
    id: 'keyboard-dungeon',
    title: 'Keyboard Dungeon',
    subtitle: '5-Room Tactical Crawl',
    category: 'Academy Arcade',
    engineType: 'dungeon',
    difficultyLabel: 'Tactical Precision',
    description: 'Clear 5 escalating dungeon rooms—Entry Gate, 1-Error Trap Bridge, Number/Symbol Vault, Calm Shrine, and Crypt Guardian.',
    instructions: 'Adapt to each room rule—precision traps tolerate almost no mistakes while shrines reward high accuracy.',
    adaptiveFocus: 'Calibrates vault symbols and room prompts dynamically to your typing ability.',
    durationSeconds: 0,
    maxErrors: null,
    accent: 'from-amber-500/20 to-purple-500/20',
  },

  // Classic Typing Engine Modes (Preserved & Replay-Enhanced)
  {
    id: 'speed-burst',
    title: 'Speed Burst',
    subtitle: '20-Second Sprint',
    category: 'Classic Sprint',
    engineType: 'classic',
    difficultyLabel: 'Fast',
    description: 'Race against a 20-second clock to maximize your WPM and clean character count.',
    instructions: 'Type as quickly and accurately as possible until the 20-second timer finishes.',
    adaptiveFocus: 'Tracks pure burst WPM and records personal best deltas.',
    durationSeconds: 20,
    maxErrors: null,
    accent: 'from-pink-500/20 to-purple-500/20',
  },
  {
    id: 'combo-mode',
    title: 'Combo Multiplier',
    subtitle: 'Streak Scoring',
    category: 'Classic Sprint',
    engineType: 'classic',
    difficultyLabel: 'Precision',
    description: 'Consecutive correct keystrokes build your combo multiplier up to 5x! One mistake resets the combo.',
    instructions: 'Keep an unbroken keystroke streak to raise your multiplier from 1x up to 5x over 45 seconds.',
    adaptiveFocus: 'Builds rhythm consistency and rewards zero-error bursts.',
    durationSeconds: 45,
    maxErrors: null,
    accent: 'from-purple-500/20 to-blue-500/20',
  },
  {
    id: 'daily-challenge',
    title: 'Daily Challenge',
    subtitle: 'One Global Passage Per Day',
    category: 'Classic Sprint',
    engineType: 'classic',
    difficultyLabel: 'Daily',
    description: 'Complete today’s deterministic passage challenge and log your daily high score.',
    instructions: 'Every visit on the same calendar date gets the exact same passage seed for fair personal comparisons.',
    adaptiveFocus: 'Compares today’s score directly against past daily runs.',
    durationSeconds: 0,
    maxErrors: null,
    accent: 'from-blue-500/20 to-cyan-500/20',
  },
  {
    id: 'survival-mode',
    title: 'Survival Mode',
    subtitle: '3-Error Limit',
    category: 'Classic Sprint',
    engineType: 'classic',
    difficultyLabel: 'Hard',
    description: 'Type as accurately as possible—if you make 3 mistakes, the run ends immediately!',
    instructions: 'Complete the full passage cleanly while keeping total mistakes under 3.',
    adaptiveFocus: 'Blends standard prose with subtle weak-key precision challenges on Ace/Master.',
    durationSeconds: 0,
    maxErrors: 3,
    accent: 'from-rose-500/20 to-orange-500/20',
  },
];

const GAME_PASSAGES = [
  'Starlight drifted across the quiet orbital deck as the pilot aligned every keystroke with calm precision and steady speed.',
  'Crisp rhythm and relaxed shoulders turn rapid typing into an effortless flow across every row of the keyboard.',
  'Nebula signals pulsed across the display while focused fingers glided smoothly through numbers, capitals, and punctuation.',
  'Small daily improvements compound into remarkable fluency when you prioritize clean accuracy over rushed guesses.',
  'Bright lanterns lined the evening street as commuters checked schedules, typed quick notes, and boarded the express train.',
  'Moonlit footsteps crossed the quiet stone courtyard where drifting blossoms settled beside luminous archival lanterns.',
  'Balanced posture and steady anticipation keep both hands relaxed through swift sprints and tricky symbol transitions.',
];

export function getPassageForGame(gameId, { seed = null, playerProfile = null, difficultyId = 'standard' } = {}) {
  if (gameId === 'daily-challenge') {
    const dateKey = getLocalDateKey();
    let sum = 0;
    for (let i = 0; i < dateKey.length; i++) sum += dateKey.charCodeAt(i);
    return GAME_PASSAGES[sum % GAME_PASSAGES.length];
  }

  if (difficultyId === 'ace' || difficultyId === 'master') {
    if (playerProfile && (playerProfile.weakKeys?.length > 0 || playerProfile.slowBigrams?.length > 0)) {
      const words = selectAdaptiveWords({
        count: difficultyId === 'master' ? 22 : 18,
        playerProfile,
        difficultyId,
        seed: seed || `${gameId}_${Date.now()}`,
      });
      if (words.length >= 12) {
        return `${words.join(' ')}.`.replace(/^[a-z]/, (c) => c.toUpperCase());
      }
    }
  }

  if (seed !== null && seed !== undefined) {
    const rng = createSeededRng(seed);
    return GAME_PASSAGES[Math.floor(rng() * GAME_PASSAGES.length)];
  }
  return GAME_PASSAGES[Math.floor(Math.random() * GAME_PASSAGES.length)];
}
