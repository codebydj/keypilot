import { ArrowRight, Sparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { Modal, Badge } from '../ui';
import { AnimalAvatar } from './AnimalAvatar';
import { CharacterDisplay } from '../companion/CharacterDisplay';

export function AnimalRankUpModal({
  isOpen,
  previousRank,
  newRank,
  qualifyingWpm,
  animationsEnabled = true,
  onClose,
}) {
  const prefersReduced = useReducedMotion();
  const animate = animationsEnabled && !prefersReduced;

  if (!newRank) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Animal Speed Rank!">
      <div className="space-y-4 text-center">
        <div className="flex items-center justify-center gap-4 py-2">
          {previousRank && (
            <>
              <div className="flex flex-col items-center gap-1 opacity-70">
                <AnimalAvatar animalId={previousRank.id} size={52} />
                <span className="text-xs font-bold">{previousRank.name}</span>
              </div>
              <ArrowRight className="w-5 h-5" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
            </>
          )}

          <motion.div
            initial={animate ? { scale: 0.75, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            className="flex flex-col items-center gap-1"
          >
            <AnimalAvatar animalId={newRank.id} size={76} />
            <span className="text-sm font-extrabold">{newRank.name}</span>
          </motion.div>

          <CharacterDisplay
            character="hana"
            expression="celebrate"
            size={124}
            variant="main"
            animate="celebrate"
            decorative
            framed={false}
          />
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5">
            <Badge color={newRank.accentVar}>
              <Sparkles className="w-3 h-3 mr-1" aria-hidden="true" />
              {newRank.title} • {qualifyingWpm} WPM
            </Badge>
          </div>
          <p className="text-sm font-bold">
            {previousRank
              ? `Congratulations! You advanced from ${previousRank.name} to ${newRank.name}!`
              : `Congratulations! You qualified for the ${newRank.name} speed rank!`}
          </p>
          <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            {newRank.tagline}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-11 w-full rounded-xl text-xs font-extrabold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          Awesome!
        </button>
      </div>
    </Modal>
  );
}
