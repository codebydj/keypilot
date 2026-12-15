import { getLocalDateKey } from '../missions/dailyMissions.js';

export const GAME_DEFINITIONS = [
  {
    id: 'speed-burst',
    title: 'Speed Burst',
    subtitle: '20-Second Sprint',
    description: 'Race against a 20-second clock to maximize your WPM and clean character count.',
    durationSeconds: 20,
    maxErrors: null,
    accent: 'from-pink-500/20 to-purple-500/20',
  },
  {
    id: 'combo-mode',
    title: 'Combo Multiplier',
    subtitle: 'Streak Scoring',
    description: 'Consecutive correct keystrokes build your combo multiplier up to 5x! One mistake resets the combo.',
    durationSeconds: 45,
    maxErrors: null,
    accent: 'from-purple-500/20 to-blue-500/20',
  },
  {
    id: 'daily-challenge',
    title: 'Daily Challenge',
    subtitle: 'One Global Passage Per Day',
    description: 'Complete today’s deterministic passage challenge and log your daily high score.',
    durationSeconds: 0,
    maxErrors: null,
    accent: 'from-blue-500/20 to-cyan-500/20',
  },
  {
    id: 'survival-mode',
    title: 'Survival Mode',
    subtitle: '3-Error Limit',
    description: 'Type as accurately as possible—if you make 3 mistakes, the run ends immediately!',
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
];

export function getPassageForGame(gameId) {
  if (gameId === 'daily-challenge') {
    const dateKey = getLocalDateKey();
    let sum = 0;
    for (let i = 0; i < dateKey.length; i++) sum += dateKey.charCodeAt(i);
    return GAME_PASSAGES[sum % GAME_PASSAGES.length];
  }
  return GAME_PASSAGES[Math.floor(Math.random() * GAME_PASSAGES.length)];
}
