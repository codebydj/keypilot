import { Lock, Play, CheckCircle2, Crown, Sparkles } from 'lucide-react';

export function StageStatusBadge({ status = 'available', isRecommended = false }) {
  if (status === 'locked') {
    return (
      <span
        className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
          color: 'var(--kp-text-soft)',
        }}
      >
        <Lock className="w-3 h-3" aria-hidden="true" />
        <span>Locked</span>
      </span>
    );
  }

  if (status === 'mastered') {
    return (
      <span
        className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full border shrink-0"
        style={{
          backgroundColor: 'var(--kp-accent)',
          borderColor: 'var(--kp-accent)',
          color: 'var(--kp-accent-contrast)',
        }}
      >
        <Crown className="w-3 h-3" aria-hidden="true" />
        <span>Mastered</span>
      </span>
    );
  }

  if (status === 'completed') {
    return (
      <span
        className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full border shrink-0"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-success)',
          color: 'var(--kp-success)',
        }}
      >
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        <span>Completed</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full border shrink-0"
      style={{
        backgroundColor: isRecommended ? 'var(--kp-accent)' : 'var(--kp-bg-subtle)',
        borderColor: 'var(--kp-accent)',
        color: isRecommended ? 'var(--kp-accent-contrast)' : 'var(--kp-accent)',
      }}
    >
      {isRecommended ? (
        <>
          <Sparkles className="w-3 h-3" aria-hidden="true" />
          <span>Up Next</span>
        </>
      ) : (
        <>
          <Play className="w-3 h-3" aria-hidden="true" />
          <span>Available</span>
        </>
      )}
    </span>
  );
}
