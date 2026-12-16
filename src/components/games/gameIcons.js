import {
  Rocket,
  Shield,
  Swords,
  Compass,
  Zap,
  Flame,
  Calendar,
  HeartPulse,
  Gamepad2,
} from 'lucide-react';

export const GAME_ICON_MAP = {
  'space-typing-race': { icon: Rocket, difficulty: 'Race', color: 'var(--kp-accent)' },
  'falling-word-defense': { icon: Shield, difficulty: 'Defense', color: 'var(--kp-accent-blue, var(--kp-accent))' },
  'typing-boss-battle': { icon: Swords, difficulty: 'Boss', color: 'var(--kp-danger)' },
  'keyboard-dungeon': { icon: Compass, difficulty: 'Dungeon', color: 'var(--kp-accent-amber, var(--kp-accent))' },
  'speed-burst': { icon: Zap, difficulty: 'Fast', color: 'var(--kp-accent-pink, var(--kp-accent))' },
  'combo-mode': { icon: Flame, difficulty: 'Precision', color: 'var(--kp-accent-amber, var(--kp-accent))' },
  'daily-challenge': { icon: Calendar, difficulty: 'Daily', color: 'var(--kp-success, var(--kp-accent))' },
  'survival-mode': { icon: HeartPulse, difficulty: 'Hard', color: 'var(--kp-danger)' },
};

export function getGameIconMeta(gameId) {
  return GAME_ICON_MAP[gameId] || { icon: Gamepad2, difficulty: 'Arcade', color: 'var(--kp-accent)' };
}
