import { useEffect, useState } from 'react';
import { Art } from './Art';
import { KeyPilotLogo } from '../brand/KeyPilotLogo';
import { PAGE_SKELETONS } from '../ui/Skeleton';

export function RouteFallback({ section = 'generic' }) {
  const [showArt, setShowArt] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowArt(true);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const SectionSkeleton = PAGE_SKELETONS[section] || null;

  if (SectionSkeleton) {
    return (
      <div className="relative" role="status" aria-live="polite" aria-label={`Loading ${section}`}>
        <SectionSkeleton />
        {showArt && (
          <div
            className="kp-glass-raised fixed bottom-20 md:bottom-5 right-4 z-30 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 shadow-sm"
            style={{
              backgroundColor: 'var(--kp-glass-bg-strong)',
              borderColor: 'var(--kp-glass-border)',
            }}
          >
            <Art
              id="spot.loading"
              decorative
              style={{ height: 24, width: 'auto', maxWidth: '100%' }}
              className="object-contain select-none"
            />
            <span className="text-xs font-bold" style={{ color: 'var(--kp-text-muted)' }}>
              Loading...
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="kp-glass-panel kp-skeleton rounded-2xl border p-8 text-center flex flex-col items-center justify-center gap-3 min-h-[200px]"
      role="status"
      aria-live="polite"
    >
      <KeyPilotLogo variant="splash" subtitle={null} />
      {showArt && (
        <Art
          id="spot.loading"
          decorative
          style={{ height: 104, width: 'auto', maxWidth: '100%' }}
          className="object-contain select-none"
        />
      )}
      <span className="text-sm font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
        Loading module...
      </span>
    </div>
  );
}

export default RouteFallback;
