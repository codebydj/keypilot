import { useNavigate } from 'react-router-dom';
import { Star, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { Card } from '../ui';
import { getStagesBySection } from '../../data/curriculum';
import { pickContextualDialogue } from '../../data/companion/dialogue';
import { resolveStageDifficultyTier, getStageXpReward } from '../../utils/lessonPresentation';
import { DifficultyBadge } from './DifficultyBadge';
import { RankEmblem } from '../gamification/RankEmblem';
import { AnimalRankCard } from '../animal/AnimalRankCard';
import { HanaCompanion } from '../companion/HanaCompanion';
import { CharacterDisplay } from '../companion/CharacterDisplay';

function AcademyRing({ pct = 0 }) {
  const safe = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (safe / 100) * c;

  return (
    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
      <svg width="64" height="64" viewBox="0 0 64 64" className="-rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--kp-border)" strokeWidth="6" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="var(--kp-accent)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-xs font-extrabold">{safe}%</span>
    </div>
  );
}

export function AcademyHero({
  stats,
  streakDays,
  levelInfo,
  animalStatus = null,
  recommendation,
  stageProgress,
  onStartStage,
}) {
  const navigate = useNavigate();
  const altSteps = (recommendation?.learningPath || [])
    .filter((step) => step.id !== 'next-curriculum-stage')
    .slice(0, 2);
  const recStage = recommendation?.stage;
  const recProgress = recStage ? stageProgress?.[recStage.id] : null;
  const recDiff = resolveStageDifficultyTier(recStage);
  const recXp = getStageXpReward(recStage);
  const chapterStages = recStage ? getStagesBySection(recStage.sectionId) : [];
  const remainingInChapter = chapterStages.filter((s) => !stageProgress?.[s.id]?.completed).length;
  const hanaAcademyExpr = recommendation?.allCompleted
    ? 'celebrate'
    : recommendation?.isNewUser
      ? 'cheer'
      : remainingInChapter === 1
        ? 'focused'
        : 'idle';
  const hanaAcademyLine = pickContextualDialogue('academy_intro', {
    isNewUser: recommendation?.isNewUser,
    remainingInChapter,
    sectionTitle: recStage?.sectionTitle,
    completedStages: stats.completedStages,
    totalStages: stats.totalStages,
    stageNumber: recStage?.stageNumber || 1,
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Academy Progress Hero */}
      <Card
        as="section"
        level="raised"
        aria-label="Academy progress overview"
        className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-accent)',
                }}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Typing Academy
              </span>
              {levelInfo?.rank && (
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full border"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                >
                  <RankEmblem rank={levelInfo.rank} size={16} />
                  <span>{levelInfo.rank.title}</span>
                </span>
              )}
              {animalStatus && <AnimalRankCard status={animalStatus} variant="pill" />}
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold leading-snug">
              {recStage?.sectionTitle || 'Introduction & Home Row'}
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--kp-text-muted)' }}>
              Build lasting speed and accuracy one chapter at a time — {stats.completedStages} of {stats.totalStages} stages completed.
            </p>
          </div>
          <AcademyRing pct={stats.completionPct} />
        </div>

        <HanaCompanion
          expression={hanaAcademyExpr}
          title="Hana • Academy Guide"
          badgeText={remainingInChapter === 1 ? 'Almost There!' : 'Lesson Tip'}
          message={hanaAcademyLine}
          size={136}
          variant="main"
          priority
          framed={false}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="kp-glass-subtle p-3">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              Completed
            </div>
            <div className="text-base sm:text-lg font-extrabold mt-0.5">
              {stats.completedStages}/{stats.totalStages}
            </div>
          </div>
          <div className="kp-glass-subtle p-3">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              Stars Earned
            </div>
            <div className="text-base sm:text-lg font-extrabold flex items-center gap-1 mt-0.5">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" aria-hidden="true" />
              {stats.totalStars}
            </div>
          </div>
          <div className="kp-glass-subtle p-3">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              Best WPM
            </div>
            <div className="text-base sm:text-lg font-extrabold mt-0.5">
              {stats.bestWpm > 0 ? stats.bestWpm : '—'}
            </div>
          </div>
          <div className="kp-glass-subtle p-3">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              Streak
            </div>
            <div className="text-base sm:text-lg font-extrabold mt-0.5">{streakDays}d</div>
          </div>
        </div>
      </Card>

      {/* Next Recommended Stage Card */}
      <Card
        as="section"
        level="hero"
        aria-label="Next recommended stage"
        className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-3"
      >
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
                  {recommendation?.allCompleted
                    ? 'Academy Complete'
                    : recommendation?.isNewUser
                    ? 'Start Here • Stage 1'
                    : `Recommended • Stage ${recStage?.stageNumber || 1}`}
                </span>
                <DifficultyBadge tier={recDiff} />
              </div>

              <h3 className="text-lg font-extrabold leading-snug">
                {recStage?.title || 'Home Row Posture & Anchors'}
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                {recommendation?.reason}
              </p>
            </div>
            <CharacterDisplay
              character="hana"
              expression={recommendation?.isNewUser ? 'cheer' : 'focused'}
              size={116}
              variant="main"
              decorative
              framed={false}
              className="!h-[92px] sm:!h-[116px]"
              imgClassName="!h-full !w-auto"
            />
          </div>

          {recStage && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold" style={{ color: 'var(--kp-text-soft)' }}>
              <span>Goal: {recStage.recommendedWpm} WPM</span>
              <span>•</span>
              <span>{recStage.requiredAccuracy}% accuracy</span>
              <span>•</span>
              <span style={{ color: 'var(--kp-accent)' }}>+{recXp} XP</span>
            </div>
          )}

          {recProgress?.bestWpm > 0 && (
            <div
              className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              Previous best: {recProgress.bestWpm} WPM ({recProgress.bestAccuracy}%)
            </div>
          )}
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => recStage && onStartStage(recStage.id)}
            className="min-h-11 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer transition-transform hover:scale-[1.01]"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <span>
              {recommendation?.isNewUser
                ? 'Start Stage 1'
                : `Continue Stage ${recStage?.stageNumber || 1}`}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          {altSteps.length > 0 && (
            <div className="flex flex-wrap gap-1.5" aria-label="Personalized adaptive suggestions">
              {altSteps.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => navigate(step.to, step.state ? { state: step.state } : undefined)}
                  title={step.why}
                  className="min-h-10 flex-1 min-w-[140px] px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer truncate"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-accent)',
                  }}
                >
                  {step.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
