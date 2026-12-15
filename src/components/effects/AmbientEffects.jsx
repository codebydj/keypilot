import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useMotion } from '../../hooks/useMotion';

export function AmbientEffects() {
  const { theme } = useTheme();
  const motion = useMotion();
  const canvasRef = useRef(null);

  const isPetalMode = theme === 'sakura' || theme === 'anime' || theme === 'meadow-breeze';
  const isEmberMode = theme === 'shonen-sunrise';
  const isStarMode = theme === 'space-academy' || theme === 'midnight-neon' || theme === 'magical-star';
  const isLanternMode = theme === 'moonlit-shrine';
  const isMoteMode = theme === 'retro-cel';
  const isCyberMode = theme === 'cyber-tokyo' || theme === 'mecha-neon';
  const usesCanvas = isPetalMode || isEmberMode || isStarMode || isLanternMode || isMoteMode;

  useEffect(() => {
    if (!motion.allowAmbient || !usesCanvas) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const syncCanvas = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncCanvas();
    window.addEventListener('resize', syncCanvas);

    const styles = getComputedStyle(document.documentElement);
    const petalColor = styles.getPropertyValue('--kp-accent-pink').trim() || 'rgba(244, 114, 182, 0.5)';
    const starColorA = styles.getPropertyValue('--kp-accent').trim() || 'rgba(251, 191, 36, 0.7)';
    const starColorB = styles.getPropertyValue('--kp-accent-blue').trim() || 'rgba(96, 165, 250, 0.7)';

    const maxCount = isPetalMode || isEmberMode || isLanternMode ? 16 : isMoteMode ? 14 : 26;

    const particles = Array.from({ length: maxCount }, () => {
      if (isPetalMode) {
        return {
          kind: 'petal',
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
      if (isEmberMode) {
        return {
          kind: 'ember',
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1.5 + Math.random() * 2.5,
          vx: -0.25 + Math.random() * 0.5,
          vy: -(0.5 + Math.random() * 0.8),
          alpha: 0.35 + Math.random() * 0.4,
          color: Math.random() > 0.4 ? starColorA : petalColor,
        };
      }
      if (isLanternMode) {
        return {
          kind: 'lantern',
          x: Math.random() * width,
          y: Math.random() * height,
          r: 3 + Math.random() * 4,
          vx: -0.12 + Math.random() * 0.24,
          vy: -(0.18 + Math.random() * 0.28),
          phase: Math.random() * Math.PI * 2,
          color: starColorA,
        };
      }
      return {
        kind: 'star',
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

      for (const p of particles) {
        if (p.kind === 'petal') {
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
        } else if (p.kind === 'ember' || p.kind === 'lantern') {
          p.x += p.vx + Math.sin(p.y * 0.01) * 0.18;
          p.y += p.vy;
          if (p.y < -16) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          ctx.save();
          ctx.globalAlpha = p.kind === 'lantern' ? 0.32 + Math.sin((p.phase += 0.02)) * 0.14 : p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          p.phase += p.speed;
          const alpha = 0.2 + ((Math.sin(p.phase) + 1) / 2) * 0.55;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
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
      window.removeEventListener('resize', syncCanvas);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animId) cancelAnimationFrame(animId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [motion.allowAmbient, usesCanvas, isPetalMode, isEmberMode, isLanternMode, isMoteMode, theme]);

  if (!motion.allowAmbient) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {usesCanvas && (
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
