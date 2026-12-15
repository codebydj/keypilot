import { FINGERS } from '../../data/keyboard/fingerMapping';

const HEATMAP_TIERS = [
  { label: '95–100%', bg: 'rgba(16, 185, 129, 0.28)', border: 'rgba(16, 185, 129, 0.6)' },
  { label: '85–94%', bg: 'rgba(132, 204, 22, 0.28)', border: 'rgba(132, 204, 22, 0.6)' },
  { label: '70–84%', bg: 'rgba(234, 179, 8, 0.28)', border: 'rgba(234, 179, 8, 0.6)' },
  { label: '50–69%', bg: 'rgba(249, 115, 22, 0.28)', border: 'rgba(249, 115, 22, 0.6)' },
  { label: '< 50%', bg: 'rgba(244, 63, 94, 0.28)', border: 'rgba(244, 63, 94, 0.6)' },
  { label: 'No data', bg: 'var(--kp-bg-subtle)', border: 'var(--kp-border)' },
];

const SPEED_HEATMAP_TIERS = [
  { label: 'Fast', bg: 'rgba(16, 185, 129, 0.28)', border: 'rgba(16, 185, 129, 0.6)' },
  { label: 'Steady', bg: 'rgba(132, 204, 22, 0.28)', border: 'rgba(132, 204, 22, 0.6)' },
  { label: 'Moderate', bg: 'rgba(234, 179, 8, 0.28)', border: 'rgba(234, 179, 8, 0.6)' },
  { label: 'Slow', bg: 'rgba(249, 115, 22, 0.28)', border: 'rgba(249, 115, 22, 0.6)' },
  { label: 'Very Slow', bg: 'rgba(244, 63, 94, 0.28)', border: 'rgba(244, 63, 94, 0.6)' },
  { label: 'No data', bg: 'var(--kp-bg-subtle)', border: 'var(--kp-border)' },
];

const UNIQUE_FINGERS = [
  FINGERS['left-pinky'],
  FINGERS['left-ring'],
  FINGERS['left-middle'],
  FINGERS['left-index'],
  FINGERS['left-thumb'],
  FINGERS['right-index'],
  FINGERS['right-middle'],
  FINGERS['right-ring'],
  FINGERS['right-pinky'],
];

export function KeyboardLegend({ mode = 'fingers' }) {
  if (mode === 'speed-heatmap') {
    return (
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="font-bold" style={{ color: 'var(--kp-text-soft)' }}>
          Speed (Latency):
        </span>
        {SPEED_HEATMAP_TIERS.map((tier) => (
          <span key={tier.label} className="inline-flex items-center gap-1.5 font-semibold">
            <span
              className="w-3.5 h-3.5 rounded-sm border"
              style={{ backgroundColor: tier.bg, borderColor: tier.border }}
              aria-hidden="true"
            />
            <span style={{ color: 'var(--kp-text-muted)' }}>{tier.label}</span>
          </span>
        ))}
      </div>
    );
  }

  if (mode === 'heatmap') {
    return (
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="font-bold" style={{ color: 'var(--kp-text-soft)' }}>
          Accuracy:
        </span>
        {HEATMAP_TIERS.map((tier) => (
          <span key={tier.label} className="inline-flex items-center gap-1.5 font-semibold">
            <span
              className="w-3.5 h-3.5 rounded-sm border"
              style={{ backgroundColor: tier.bg, borderColor: tier.border }}
              aria-hidden="true"
            />
            <span style={{ color: 'var(--kp-text-muted)' }}>{tier.label}</span>
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      <span className="font-bold" style={{ color: 'var(--kp-text-soft)' }}>
        Fingers:
      </span>
      {UNIQUE_FINGERS.map((f) => (
        <span key={f.id} className="inline-flex items-center gap-1.5 font-semibold">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: f.color }}
            aria-hidden="true"
          />
          <span style={{ color: 'var(--kp-text-muted)' }}>{f.shortLabel}</span>
        </span>
      ))}
    </div>
  );
}
