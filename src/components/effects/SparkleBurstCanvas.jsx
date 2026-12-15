import { useEffect, useRef } from 'react';
import { effectsBus } from './effectsBus';
import { useMotion } from '../../hooks/useMotion';

export function SparkleBurstCanvas() {
  const motion = useMotion();
  const { effectiveLevel, allowAuraAndRibbons } = motion;
  const canvasRef = useRef(null);
  const speedLinesRef = useRef(null);
  const ribbonRef = useRef(null);

  useEffect(() => {
    if (!allowAuraAndRibbons) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let particles = [];
    let animId = null;
    const syncSize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    const drawLoop = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (document.hidden || particles.length === 0) {
        ctx.clearRect(0, 0, vw, vh);
        animId = null;
        return;
      }

      ctx.clearRect(0, 0, vw, vh);
      particles = particles.filter((p) => p.life > 0);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.life -= p.decay;
        if (p.life <= 0) continue;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        p.rot += 0.08;

        // 4-point sparkle star
        ctx.beginPath();
        const r = p.size;
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.35, -r * 0.35);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.35, r * 0.35);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.35, r * 0.35);
        ctx.lineTo(-r, 0);
        ctx.lineTo(-r * 0.35, -r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (particles.length > 0) {
        animId = requestAnimationFrame(drawLoop);
      } else {
        ctx.clearRect(0, 0, vw, vh);
        animId = null;
      }
    };

    const spawnBurst = ({ count, originX, originY, speed }) => {
      const styles = getComputedStyle(document.documentElement);
      const colors = [
        styles.getPropertyValue('--kp-accent').trim() || '#9333ea',
        styles.getPropertyValue('--kp-accent-pink').trim() || '#ec4899',
        styles.getPropertyValue('--kp-accent-blue').trim() || '#38bdf8',
        styles.getPropertyValue('--kp-warn').trim() || '#fbbf24',
      ];

      const maxAllowed = 30;
      const cap = Math.min(maxAllowed - particles.length, effectiveLevel === 'reduced' ? Math.min(10, count) : Math.min(30, count));
      for (let i = 0; i < cap; i++) {
        const angle = (Math.PI * 2 * i) / cap + Math.random() * 0.4;
        const vel = speed * (0.5 + Math.random() * 0.8);
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * vel,
          vy: Math.sin(angle) * vel - 1.5,
          size: 4 + Math.random() * 5,
          life: 1,
          decay: 0.02 + Math.random() * 0.018,
          rot: Math.random() * Math.PI,
          color: colors[i % colors.length],
        });
      }

      if (!animId && !document.hidden) {
        animId = requestAnimationFrame(drawLoop);
      }
    };

    const triggerSpeedLines = () => {
      const el = speedLinesRef.current;
      if (!el || effectiveLevel !== 'full') return;
      el.animate(
        [
          { opacity: 0, transform: 'scale(0.92)' },
          { opacity: 0.4, transform: 'scale(1.02)' },
          { opacity: 0, transform: 'scale(1.08)' },
        ],
        { duration: 650, easing: 'ease-out' }
      );
    };

    const triggerTransformationRibbon = () => {
      const el = ribbonRef.current;
      if (!el || effectiveLevel !== 'full') return;
      el.animate(
        [
          { opacity: 0, transform: 'translateX(-30%) rotate(-4deg) scale(0.95)' },
          { opacity: 0.85, transform: 'translateX(0%) rotate(-2deg) scale(1)' },
          { opacity: 0, transform: 'translateX(35%) rotate(2deg) scale(1.04)' },
        ],
        { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    };

    const unsubscribe = effectsBus.subscribe((event) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (event.type === 'combo') {
        const count = event.combo >= 50 ? 24 : 16;
        spawnBurst({
          count,
          originX: vw * 0.5,
          originY: vh * 0.35,
          speed: 5.5,
        });
      } else if (event.type === 'level-up') {
        triggerSpeedLines();
        triggerTransformationRibbon();
        spawnBurst({
          count: 28,
          originX: vw * 0.5,
          originY: vh * 0.32,
          speed: 7.5,
        });
      } else if (event.type === 'stage-complete') {
        triggerSpeedLines();
        spawnBurst({
          count: 28,
          originX: vw * 0.5,
          originY: vh * 0.32,
          speed: 7.5,
        });
      }
    });

    return () => {
      unsubscribe();
      window.removeEventListener('resize', syncSize);
      if (animId) cancelAnimationFrame(animId);
    };
  }, [allowAuraAndRibbons, effectiveLevel]);

  if (!allowAuraAndRibbons) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {/* Level-up Transformation Ribbon */}
      <div
        ref={ribbonRef}
        className="absolute left-0 right-0 top-[28%] h-14 opacity-0"
        style={{
          background:
            'linear-gradient(90deg, transparent, var(--kp-accent-pink), var(--kp-accent), var(--kp-accent-blue), transparent)',
        }}
      />
      {/* Manga Speed Lines Burst */}
      <div
        ref={speedLinesRef}
        className="absolute inset-0 opacity-0"
        style={{
          background:
            'repeating-conic-gradient(from 0deg at 50% 35%, transparent 0deg 8deg, var(--kp-accent) 8deg 9deg)',
          maskImage: 'radial-gradient(circle at 50% 35%, transparent 22%, black 75%)',
          WebkitMaskImage: 'radial-gradient(circle at 50% 35%, transparent 22%, black 75%)',
        }}
      />
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
