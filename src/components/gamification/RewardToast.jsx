import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Trophy, X } from 'lucide-react';
import { useGamificationContext } from '../../context/GamificationContext';

export function RewardToast() {
  const { toasts, dismissToast } = useGamificationContext();

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            className="pointer-events-auto rounded-2xl border p-3.5 shadow-lg flex items-start justify-between gap-2.5"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-accent)',
            }}
          >
            <div className="flex items-start gap-2.5">
              <div
                className="p-2 rounded-xl shrink-0"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)' }}
              >
                {toast.type === 'achievement' || toast.type === 'level' ? (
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
        ))}
      </AnimatePresence>
    </div>
  );
}
