import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Trophy, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useGamificationContext } from '../../context/GamificationContext';
import { useMotion } from '../../hooks/useMotion';
import { canShowSticker, getStickerIdForToast } from '../../utils/artworkPolicy';
import { Art } from '../art/Art';
import { BadgeEmblemSvg } from './BadgeEmblemSvg';

export function RewardToast() {
  const { settings } = useApp();
  const { toasts, dismissToast } = useGamificationContext();
  const motionCtrl = useMotion();
  const showStickers = canShowSticker(settings?.artworkLevel || 'full');
  const animateUnlock =
    motionCtrl.effectiveLevel === 'full' && !motionCtrl.prefersReducedMotion;

  return (
    <div
      data-testid="reward-toast-region"
      className="kp-reward-toast-region fixed top-16 right-3 sm:right-4 z-50 flex flex-col gap-2 max-w-[min(21rem,calc(100vw-1.5rem))] w-full pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isBadgeToast =
            toast.type === 'achievement' ||
            toast.type === 'badge' ||
            toast.type === 'monthly-badge';
          const stickerId = getStickerIdForToast(toast.type);
          return (
            <motion.div
              key={toast.id}
              initial={animateUnlock ? { opacity: 0, y: 16, scale: 0.95 } : false}
              animate={animateUnlock ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={animateUnlock ? { opacity: 0, y: 8, scale: 0.95 } : { opacity: 0 }}
              transition={animateUnlock ? { duration: 0.24 } : { duration: 0 }}
              className="kp-glass-raised pointer-events-auto rounded-2xl border p-3.5 shadow-lg flex items-start justify-between gap-2.5"
              style={{
                backgroundColor: 'var(--kp-glass-bg-strong)',
                borderColor: 'var(--kp-accent)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="p-1 rounded-xl shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: 'var(--kp-glass-subtle)', color: 'var(--kp-accent)' }}
                >
                  {isBadgeToast ? (
                    <BadgeEmblemSvg
                      badge={
                        toast.badge || {
                          category: toast.category || 'Special',
                          rarity: toast.rarity || 'Rare',
                          unlocked: true,
                        }
                      }
                      size={40}
                      unlockAnimate={animateUnlock}
                    />
                  ) : showStickers ? (
                    <Art
                      id={stickerId}
                      decorative
                      style={{ height: 42, width: 42 }}
                      className="object-contain select-none"
                    />
                  ) : toast.type === 'level' ? (
                    <Trophy className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-extrabold">{toast.title}</div>
                  {toast.description && (
                    <div className="text-[11px] mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
                      {toast.description}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
