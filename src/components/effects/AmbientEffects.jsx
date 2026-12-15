import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useVisualEffects } from '../../hooks/useVisualEffects';

export function AmbientEffects() {
  const { theme } = useTheme();
  const { effectiveLevel } = useVisualEffects();
  const canvasRef = useRef(null);

  const isSakuraMode = theme === 'sakura' || theme === 'anime';
  const isStarMode = theme === 'space-academy' || theme === 'midnight-neon';
  const isCyberMode = theme === 'cyber-tokyo';

  useEffect(() => {
    if (effectiveLevel === 'off') return undefined;
    if (!isSakuraMode && !isStarMode) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animId = null;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const styles = getComputedStyle(document.documentElement);
    const petalColor = styles.getPropertyValue('--kp-accent-pink').trim() || 'rgba(244, 114, 182, 0.5)';
    const starColorA = styles.getPropertyValue('--kp-accent').trim() || 'rgba(251, 191, 36, 0.7)';
    const starColorB = styles.getPropertyValue('--kp-accent-blue').trim() || 'rgba(96, 165, 250, 0.7)';

    const maxCount = isSakuraMode
      ? effectiveLevel === 'reduced'
        ? 7
        : 16
      : effectiveLevel === 'reduced'
      ? 12
      : 28;

    const particles = Array.from({ length: maxCount }, () => {
      if (isSakuraMode) {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 3.5 + Math.random() * 4,
          vx: -0.35 + Math.random() * 0.7,
          vy: 0.45 + Math.random() * 0.65,
          rot: Math.random() * Math.PI * 2,
          vRot: -0.02 + Math.random() * 0.04,
          alpha: 0.22 + Math.random() * 0.25,
        };
      }
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025,
        color: Math.random() > 0.4 ? starColorA : starColorB,
      };
    });

    const renderFrame = () => {
      if (document.hidden) {
        animId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      if (isSakuraMode) {
        for (const p of particles) {
          p.x += p.vx + Math.sin(p.y * 0.012) * 0.25;
          p.y += p.vy;
          p.rot += p.vRot;
          if (p.y > height + 16) {
            p.y = -12;
            p.x = Math.random() * width;
          }
          if (p.x > width + 16) p.x = -12;
          if (p.x < -16) p.x = width + 12;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = petalColor;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (isStarMode) {
        for (const s of particles) {
          s.phase += s.speed;
          const alpha = 0.2 + ((Math.sin(s.phase) + 1) / 2) * 0.55;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(renderFrame);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      } else if (!animId) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    if (!document.hidden) {
      animId = requestAnimationFrame(renderFrame);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animId) cancelAnimationFrame(animId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [effectiveLevel, isSakuraMode, isStarMode, theme]);

  if (effectiveLevel === 'off') return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {(isSakuraMode || isStarMode) && (
        <canvas ref={canvasRef} className="w-full h-full block" />
      )}
      {isCyberMode && (
        <div
          className="w-full h-full opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--kp-accent) 1px, transparent 1px), linear-gradient(to bottom, var(--kp-accent-blue) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
      )}
    </div>
  );
}
