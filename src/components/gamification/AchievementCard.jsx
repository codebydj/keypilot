import { Lock, CheckCircle2, HelpCircle, Trophy } from 'lucide-react';
import { RARITY_CONFIG } from '../../data/achievements/badges';

export function AchievementCard({ badge, onSelect }) {
  const isSecretLocked = badge.hidden && !badge.unlocked;
  const rarity = RARITY_CONFIG[badge.rarity] || RARITY_CONFIG.Common;
  const isHighTier = badge.rarity === 'Legendary' || badge.rarity === 'Mythic';

  return (
    <button
      type="button"
      onClick={() => onSelect(badge)}
      className={`text-left kp-glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer ${
        badge.unlocked ? 'hover:scale-[1.01]' : 'opacity-85'
      } ${isHighTier ? 'border-2' : 'border'}`}
      style={{
        background:
          badge.unlocked && badge.rarity === 'Mythic'
            ? 'var(--kp-hero-gradient)'
            : 'var(--kp-glass-bg)',
        borderColor: badge.unlocked ? rarity.color : 'var(--kp-glass-border)',
        boxShadow:
          badge.unlocked && isHighTier
            ? `0 0 0 1px ${rarity.color}, var(--kp-glass-shadow)`
            : 'var(--kp-shadow)',
      }}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <div
          className="p-2.5 rounded-xl border"
          style={{
            backgroundColor: badge.unlocked ? rarity.bg : 'var(--kp-bg-subtle)',
            borderColor: badge.unlocked ? rarity.color : 'var(--kp-border)',
            color: badge.unlocked ? rarity.color : 'var(--kp-text-soft)',
          }}
        >
          {isSecretLocked ? (
            <HelpCircle className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Trophy className={`w-5 h-5 ${badge.unlocked ? 'kp-svg-draw' : ''}`} aria-hidden="true" />
          )}
        </div>

        <span
          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
          style={{ backgroundColor: rarity.bg, color: rarity.color }}
        >
          {isSecretLocked ? 'Secret' : badge.rarity}
        </span>
      </div>

      <div className="space-y-1">
        <h3 className="text-sm font-extrabold">
          {isSecretLocked ? '??? Secret Challenge' : badge.name}
        </h3>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
          {isSecretLocked
            ? badge.clue || 'Complete a hidden feat to uncover this challenge.'
            : badge.description}
        </p>
      </div>

      <div className="pt-2 border-t flex items-center justify-between text-xs w-full" style={{ borderColor: 'var(--kp-border)' }}>
        <span className="font-bold" style={{ color: 'var(--kp-accent)' }}>
          {isSecretLocked ? '??? XP' : `+${badge.xp} XP`}
        </span>
        {badge.unlocked ? (
          <span className="inline-flex items-center gap-1 font-bold text-emerald-500">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Unlocked
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
            <Lock className="w-3 h-3" aria-hidden="true" />
            Locked
          </span>
        )}
      </div>
    </button>
  );
}
