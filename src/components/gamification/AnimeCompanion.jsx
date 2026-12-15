import { HanaPanel } from '../companion/HanaPanel';

export function AnimeCompanion({ companionMood, stats, variant = 'full' }) {
  return <HanaPanel companionMood={companionMood} stats={stats} variant={variant} />;
}
