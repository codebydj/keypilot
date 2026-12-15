import { useRef, useEffect } from 'react';
import { Sparkles, Zap, ArrowRight, BookOpen } from 'lucide-react';
import { useVisualEffects } from '../../hooks/useVisualEffects';
import { Card, Badge } from '../ui';

export function ParallaxHero({
  todayMinutes,
  dailyGoalMinutes,
  dailyPct,
  onStartPractice,
  onOpenAcademy,
}) {
  const { effectiveLevel } = useVisualEffects();
  const enabled = effectiveLevel === 'full';
  const farLayerRef = useRef(null);
  const nearLayerRef = useRef(null);

  useEffect(() => {
    if (!enabled) {
      if (farLayerRef.current) farLayerRef.current.style.transform = '';
      if (nearLayerRef.current) nearLayerRef.current.style.transform = '';
      return undefined;
    }

    const onScroll = () => {
      const y = Math.min(80, window.scrollY * 0.14);
      if (farLayerRef.current) {
        farLayerRef.current.style.transform = `translate3d(0, ${y * 0.4}px, 0)`;
      }
      if (nearLayerRef.current) {
        nearLayerRef.current.style.transform = `translate3d(0, ${y * 0.8}px, 0)`;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [enabled]);

  const handlePointerMove = (e) => {
    if (!enabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ry = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    if (farLayerRef.current) {
      farLayerRef.current.style.transform = `translate3d(${rx * -8}px, ${ry * -6}px, 0)`;
    }
    if (nearLayerRef.current) {
      nearLayerRef.current.style.transform = `translate3d(${rx * 12}px, ${ry * 8}px, 0)`;
    }
  };

  const handlePointerLeave = () => {
    if (!enabled) return;
    if (farLayerRef.current) farLayerRef.current.style.transform = 'translate3d(0,0,0)';
    if (nearLayerRef.current) nearLayerRef.current.style.transform = 'translate3d(0,0,0)';
  };

  return (
    <Card
      as="section"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="p-5 sm:p-7 relative overflow-hidden"
      style={{
        background: 'var(--kp-hero-gradient)',
      }}
    >
      {/* Far Space-Academy Orbital Layer */}
      <div
        ref={farLayerRef}
        className="pointer-events-none absolute inset-0 transition-transform duration-150 ease-out opacity-35"
        aria-hidden="true"
      >
        <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 800 220" fill="none">
          <circle cx="690" cy="48" r="34" fill="var(--kp-accent-blue)" opacity="0.28" />
          <ellipse
            cx="690"
            cy="48"
            rx="58"
            ry="14"
            transform="rotate(-14 690 48)"
            stroke="var(--kp-accent)"
            strokeWidth="2"
            opacity="0.45"
          />
          <circle cx="560" cy="36" r="2.5" fill="var(--kp-accent-pink)" />
          <circle cx="620" cy="84" r="2" fill="var(--kp-accent)" />
          <circle cx="755" cy="95" r="2.5" fill="var(--kp-warn)" />
        </svg>
      </div>

      {/* Near Skyline Silhouette Layer */}
      <div
        ref={nearLayerRef}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 transition-transform duration-150 ease-out opacity-20"
        aria-hidden="true"
      >
        <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 800 80" fill="none">
          <path
            d="M0 80V54H48V38H84V58H132V28H166V62H230V44H270V65H350V52H410V36H455V60H530V42H575V64H640V22H678V54H735V34H770V58H800V80H0Z"
            fill="var(--kp-accent)"
          />
        </svg>
      </div>

      {/* Contrast Scrim & Foreground Content */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2 max-w-xl">
          <Badge>
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            KeyPilot • Anime Space Academy
          </Badge>
          <h1 className="text-xl sm:text-2xl font-extrabold leading-snug text-balance">
            Build effortless typing speed, rhythm, and pinpoint accuracy.
          </h1>
          <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
            Daily Goal: {todayMinutes} / {dailyGoalMinutes} min ({dailyPct}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onStartPractice}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold shadow-sm cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Zap className="w-4 h-4" aria-hidden="true" />
            Start Practicing
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenAcademy}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border-2 cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border-strong)',
              color: 'var(--kp-text)',
            }}
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            600-Stage Academy
          </button>
        </div>
      </div>
    </Card>
  );
}
