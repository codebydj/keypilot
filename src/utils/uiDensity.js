export const DENSITY_OPTIONS = [
  { id: 'auto', label: 'Auto (Compact <800px)', shortLabel: 'Auto' },
  { id: 'compact', label: 'Compact', shortLabel: 'Compact' },
  { id: 'comfortable', label: 'Comfortable', shortLabel: 'Comfortable' },
];

export const COMPACT_HEIGHT_THRESHOLD = 800;

/**
 * Resolves effective UI density from setting ('auto' | 'compact' | 'comfortable')
 * and viewport height. Auto switches to compact when viewportHeight < 800.
 */
export function resolveDensityMode(densitySetting = 'auto', viewportHeight = 900) {
  if (densitySetting === 'compact') return 'compact';
  if (densitySetting === 'comfortable') return 'comfortable';
  const h = Number(viewportHeight);
  if (Number.isFinite(h) && h > 0 && h < COMPACT_HEIGHT_THRESHOLD) {
    return 'compact';
  }
  return 'comfortable';
}
