import { motion } from 'framer-motion';

export function XPProgressBar({ levelInfo }) {
  return (
    <div className="space-y-1.5 w-full">
      <div className="flex items-center justify-between text-xs font-bold">
        <span style={{ color: 'var(--kp-text-muted)' }}>
          Level {levelInfo.level} • {levelInfo.rank.title}
        </span>
        <span style={{ color: 'var(--kp-accent)' }}>
          {levelInfo.xpIntoLevel} / {levelInfo.xpNeededForNext} XP
        </span>
      </div>
      <div
        className="h-2.5 w-full rounded-full overflow-hidden"
        style={{ backgroundColor: 'var(--kp-bg-subtle)' }}
        role="progressbar"
        aria-valuenow={levelInfo.progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Level XP progress"
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${levelInfo.progressPct}%` }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="h-full rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500"
        />
      </div>
    </div>
  );
}
