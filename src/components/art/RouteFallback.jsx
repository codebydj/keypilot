import { useEffect, useState } from 'react';
import { Art } from './Art';
import { KeyPilotLogo } from '../brand/KeyPilotLogo';

export function RouteFallback() {
  const [showArt, setShowArt] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowArt(true);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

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
