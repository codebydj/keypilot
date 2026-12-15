import { Play } from 'lucide-react';
import { Card } from '../ui';
import { CharacterDisplay } from '../companion/CharacterDisplay';
import { RankEmblem } from '../gamification/RankEmblem';
import { XPProgressBar } from '../gamification/XPProgressBar';

export function DashboardHero({
  hasProgress,
  hanaExpression,
  hanaMessage,
  reminderText = null,
  levelInfo,
  continueTarget,
  onContinue,
}) {
  return (
    <Card
      as="section"
      aria-label="Welcome and learning status"
      className="p-4 sm:p-5"
      style={{ borderColor: 'var(--kp-border-strong)' }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Welcome + Hana Companion (primary above-the-fold character) */}
        <div className="lg:col-span-5 flex items-center gap-3.5 min-w-0">
          <CharacterDisplay
            character="hana"
            expression={hanaExpression}
            size={88}
            variant="main"
            priority
            framed={false}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">
              {hasProgress ? 'Welcome back!' : 'Welcome to KeyPilot'}
            </h1>
            <p className="text-xs sm:text-sm leading-snug line-clamp-2" style={{ color: 'var(--kp-text-muted)' }}>
              {hanaMessage}
            </p>
            {reminderText && (
              <p className="text-[11px] font-bold truncate" style={{ color: 'var(--kp-accent)' }}>
                {reminderText}
              </p>
            )}
          </div>
        </div>

        {/* Current Rank & XP Progress */}
        <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
          <RankEmblem rank={levelInfo.rank} size={42} className="shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold truncate">{levelInfo.rank.title}</span>
              <span className="font-bold shrink-0 font-mono-typing" style={{ color: 'var(--kp-accent)' }}>
                {levelInfo.totalXp.toLocaleString()} XP
              </span>
            </div>
            <XPProgressBar levelInfo={levelInfo} />
          </div>
        </div>

        {/* Single Primary CTA */}
        <div className="lg:col-span-3 flex">
          <button
            type="button"
            onClick={onContinue}
            className="min-h-12 w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-left font-extrabold cursor-pointer shadow-sm transition-transform hover:scale-[1.01]"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <div className="min-w-0">
              <div className="text-sm leading-tight truncate">
                {hasProgress ? 'Continue Learning' : 'Start Learning'}
              </div>
              <div className="text-[11px] opacity-85 font-semibold truncate">
                {continueTarget.subtitle}
              </div>
            </div>
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Card>
  );
}
