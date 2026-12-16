import { CheckCircle2, Lock } from 'lucide-react';
import { RARITY_CONFIG } from '../../data/achievements/badges';
import { BadgeEmblemSvg } from './BadgeEmblemSvg';

export function AchievementCard({ badge, onSelect, showProgress = true }) {
  const isSeries = Boolean(badge?.isSeries);
  const displayBadge = isSeries ? badge.activeBadge : badge;
  const isSecretLocked = Boolean(displayBadge?.hidden && !displayBadge?.unlocked);
  const isUnlocked = isSeries ? badge.unlockedLevels > 0 : Boolean(displayBadge?.unlocked);
  const rarity = RARITY_CONFIG[displayBadge?.rarity] || RARITY_CONFIG.Common;
  const isHighTier =
    displayBadge?.rarity === 'Epic' ||
    displayBadge?.rarity === 'Legendary' ||
    displayBadge?.rarity === 'Mythic';
  const progress = badge?.progress || displayBadge?.progress || null;

  return (
    <button
      type="button"
      data-achievement-id={badge.id}
      onClick={() => onSelect(badge)}
      className={`text-left kp-glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer ${
        isUnlocked ? 'hover:scale-[1.01]' : 'opacity-90'
      } ${isHighTier && isUnlocked ? 'border-2' : 'border'}`}
      style={{
        background:
          isUnlocked && displayBadge?.rarity === 'Mythic'
            ? 'var(--kp-hero-gradient)'
            : 'var(--kp-glass-bg)',
        borderColor: isUnlocked && !isSecretLocked ? rarity.color : 'var(--kp-glass-border)',
        boxShadow:
          isUnlocked && isHighTier
            ? `0 0 0 1px ${rarity.color}, var(--kp-glass-shadow)`
            : 'var(--kp-shadow)',
      }}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <BadgeEmblemSvg badge={displayBadge} size={48} />

        <div className="flex flex-col items-end gap-1">
          <span
            className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
            style={{
              backgroundColor: isSecretLocked ? 'var(--kp-bg-subtle)' : rarity.bg,
              color: isSecretLocked ? 'var(--kp-text-soft)' : rarity.color,
            }}
          >
            {isSecretLocked ? 'Secret' : displayBadge?.rarity}
          </span>
          {isSeries && (
            <span
              className="text-[10px] font-extrabold font-mono-typing px-2 py-0.5 rounded-full border"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: badge.allUnlocked ? 'var(--kp-success)' : 'var(--kp-accent)',
              }}
            >
              Lv {badge.unlockedLevels}/{badge.totalLevels}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1 w-full">
        <h3 className="text-sm font-extrabold leading-snug">
          {isSecretLocked
            ? '??? Secret Challenge'
            : isSeries
            ? badge.name
            : displayBadge?.name}
        </h3>
        <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--kp-text-muted)' }}>
          {isSecretLocked
            ? displayBadge?.clue || 'Complete a hidden feat to uncover this challenge.'
            : isSeries && !badge.allUnlocked
            ? `Next: ${displayBadge?.name} — ${displayBadge?.description}`
            : displayBadge?.description}
        </p>
      </div>

      {isSeries && Array.isArray(badge.levels) && (
        <div className="flex flex-wrap gap-1 w-full" aria-label="Series tier levels">
          {badge.levels.map((lvl) => (
            <span
              key={lvl.id}
              className="px-1.5 py-0.5 rounded border text-[10px] font-mono-typing font-bold"
              style={{
                backgroundColor: lvl.unlocked ? rarity.bg : 'var(--kp-bg-subtle)',
                borderColor: lvl.unlocked ? rarity.color : 'var(--kp-border)',
                color: lvl.unlocked ? rarity.color : 'var(--kp-text-soft)',
              }}
            >
              {lvl.stepLabel}
            </span>
          ))}
        </div>
      )}

      {showProgress && !isSecretLocked && !displayBadge?.unlocked && progress && (
        <div className="w-full space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold" style={{ color: 'var(--kp-text-soft)' }}>
            <span>Progress</span>
            <span className="font-mono-typing">{progress.text}</span>
          </div>
          <progress
            className="kp-progress"
            value={progress.pct}
            max={100}
            aria-label={`${badge.name} progress`}
          />
        </div>
      )}

      <div
        className="pt-2 border-t flex items-center justify-between text-xs w-full"
        style={{ borderColor: 'var(--kp-border)' }}
      >
        <span className="font-bold" style={{ color: 'var(--kp-accent)' }}>
          {isSecretLocked ? '??? XP' : `+${displayBadge?.xp || 0} XP`}
        </span>
        {displayBadge?.unlocked ? (
          <span className="inline-flex items-center gap-1 font-bold text-emerald-500">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            {isSeries ? 'Mastered' : 'Unlocked'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
            <Lock className="w-3 h-3" aria-hidden="true" />
            {isSeries && badge.unlockedLevels > 0 ? `${badge.unlockedLevels} Earned` : 'Locked'}
          </span>
        )}
      </div>
    </button>
  );
}
