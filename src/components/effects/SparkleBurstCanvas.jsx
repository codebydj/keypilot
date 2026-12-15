import { useEffect, useRef } from 'react';
import { effectsBus } from './effectsBus';
import { useVisualEffects } from '../../hooks/useVisualEffects';

export function SparkleBurstCanvas() {
  const { effectiveLevel } = useVisualEffects();
  const canvasRef = useRef(null);
  const speedLinesRef = useRef(null);

  useEffect(() => {
    if (effectiveLevel === 'off') return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let particles = [];
    let animId = null;

    const syncSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    const drawLoop = () => {
      if (document.hidden || particles.length === 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        animId = null;
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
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
        ctx.clearRect(0, 0, canvas.width, canvas.height);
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

      const cap = effectiveLevel === 'reduced' ? Math.min(10, count) : Math.min(36, count);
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

    const unsubscribe = effectsBus.subscribe((event) => {
      if (event.type === 'combo') {
        const count = event.combo >= 50 ? 28 : 18;
        spawnBurst({
          count,
          originX: canvas.width * 0.5,
          originY: canvas.height * 0.35,
          speed: 5.5,
        });
      } else if (event.type === 'level-up' || event.type === 'stage-complete') {
        triggerSpeedLines();
        spawnBurst({
          count: 34,
          originX: canvas.width * 0.5,
          originY: canvas.height * 0.32,
          speed: 7.5,
        });
      }
    });

    return () => {
      unsubscribe();
      window.removeEventListener('resize', syncSize);
      if (animId) cancelAnimationFrame(animId);
    };
  }, [effectiveLevel]);

  if (effectiveLevel === 'off') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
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
