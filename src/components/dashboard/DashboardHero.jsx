import { Play } from 'lucide-react';
import { Card } from '../ui';
import { SceneBackdrop } from '../art/SceneBackdrop';
import { CharacterDisplay } from '../companion/CharacterDisplay';
import { MangaBubble } from '../companion/MangaBubble';
import { resolveMangaBubbleVariant } from '../../data/companion/dialogue';
import { RankEmblem } from '../gamification/RankEmblem';
import { XPProgressBar } from '../gamification/XPProgressBar';
import { resolveCharacterMaxSize } from '../../utils/artworkPolicy';

export function DashboardHero({
  hasProgress,
  hanaExpression,
  hanaMessage,
  reminderText = null,
  artworkLevel = 'full',
  levelInfo,
  continueTarget,
  onContinue,
}) {
  const hanaSize = resolveCharacterMaxSize(192, artworkLevel);
  const compactPortrait = artworkLevel === 'off';

  return (
    <Card
      as="section"
      level="hero"
      aria-label="Welcome and learning status"
      className="relative overflow-hidden p-4 sm:p-5"
    >
      <SceneBackdrop priority opacity={0.26} />

      <div className="relative z-10 grid grid-cols-[1fr_auto] gap-x-4 sm:gap-x-6 gap-y-2.5 items-center">
        {/* Welcome + Hana Message (Text side protected by gradient scrim) */}
        <div className="min-w-0 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold kp-glass-subtle">
            <span style={{ color: 'var(--kp-accent)' }}>Flight Deck</span>
            <span style={{ color: 'var(--kp-text-soft)' }}>•</span>
            <span style={{ color: 'var(--kp-text-muted)' }}>Hana Companion</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {hasProgress ? 'Welcome back!' : 'Welcome to KeyPilot'}
          </h1>
          <MangaBubble
            variant={resolveMangaBubbleVariant('idle', hanaExpression)}
            tailPosition="right"
            compact
            className="max-w-2xl"
          >
            {hanaMessage}
          </MangaBubble>
          {reminderText && (
            <p className="text-[11px] font-bold truncate" style={{ color: 'var(--kp-accent)' }}>
              {reminderText}
            </p>
          )}
        </div>

        {/* Single Large Hana Companion on the Right */}
        <div className="row-span-1 lg:row-span-2 flex items-end justify-end shrink-0">
          <CharacterDisplay
            key={hanaExpression}
            character="hana"
            expression={hanaExpression}
            size={hanaSize}
            variant={compactPortrait ? 'thumb' : 'main'}
            animate="auto"
            priority
            framed={false}
            className={`kp-expr-fade ${compactPortrait ? '' : '!h-[136px] sm:!h-[192px]'}`}
            imgClassName="!h-full !w-auto"
          />
        </div>

        {/* Rank & XP + Single Primary CTA */}
        <div className="col-span-2 lg:col-span-1 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-0.5">
          <div className="sm:col-span-7 kp-glass-subtle px-3 py-2 flex items-center gap-3 min-w-0">
            <RankEmblem rank={levelInfo.rank} size={38} className="shrink-0" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-extrabold truncate">{levelInfo.rank.title}</span>
                <span className="font-bold shrink-0 font-mono-typing" style={{ color: 'var(--kp-accent)' }}>
                  {levelInfo.totalXp.toLocaleString()} XP
                </span>
              </div>
              <XPProgressBar levelInfo={levelInfo} />
            </div>
          </div>

          <div className="sm:col-span-5 flex">
            <button
              type="button"
              data-testid="dashboard-primary-continue"
              onClick={onContinue}
              className="min-h-12 w-full inline-flex items-center justify-between gap-2 px-4 py-2 rounded-xl text-left font-extrabold cursor-pointer shadow-sm transition-transform hover:scale-[1.01]"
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
      </div>
    </Card>
  );
}
