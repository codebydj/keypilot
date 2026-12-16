import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, Code2, FileText, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { useAchievements } from '../hooks/useAchievements';
import { ALL_STAGES, isStageUnlocked } from '../data/curriculum';
import { getLocalDateKey } from '../data/missions/dailyMissions';
import { buildTodaysPlan } from '../utils/todayPlan';
import { computeMasteryRecommendation } from '../utils/masteryRecommendations';
import { computeWeeklyReview } from '../utils/features6E4';
import { resolveDashboardHanaExpression, pickContextualDialogue } from '../data/companion/dialogue';
import { Card } from '../components/ui';
import { BreakReminderBanner } from '../components/common/BreakReminderBanner';
import { ActivityCalendar } from '../components/gamification/ActivityCalendar';
import { RecentSessionsCard } from '../components/dashboard/RecentSessionsCard';
import { WeeklyReviewCard } from '../components/analytics/WeeklyReviewCard';
import { DashboardHero } from '../components/dashboard/DashboardHero';
import { LearningPriorityCard } from '../components/dashboard/LearningPriorityCard';
import { GamesSpotlight } from '../components/dashboard/GamesSpotlight';
import { DashboardStats } from '../components/dashboard/DashboardStats';
import { DashboardMissions } from '../components/dashboard/DashboardMissions';
import { DashboardAchievements } from '../components/dashboard/DashboardAchievements';
import { AnimalRankCard } from '../components/animal/AnimalRankCard';

export function Dashboard() {
  const navigate = useNavigate();
  const {
    sessions,
    summary,
    stageProgress,
    stageAttempts,
    stageUnlocks,
    lessonsProgress,
    keyboardStats,
    adaptiveProgress,
    timingStats,
    settings,
    animalRankState,
    animalRankStatus,
    revisionSchedule,
  } = useApp();
  const {
    levelInfo,
    companionMood,
    dailyMissions,
    claimMission,
    streaks,
    gameHistory,
  } = useGamificationContext();
  const { achievements } = useAchievements();

  const weeklyReview = useMemo(
    () => computeWeeklyReview({ sessions, keyboardStats, adaptiveProgress }),
    [sessions, keyboardStats, adaptiveProgress]
  );

  const todayKey = getLocalDateKey();
  const todaysPlan = useMemo(
    () =>
      buildTodaysPlan({
        dateKey: todayKey,
        sessions,
        stageProgress,
        stageAttempts,
        stageUnlocks,
        lessonsProgress,
        keyboardStats,
        adaptiveProgress,
        timingStats,
      }),
    [
      todayKey,
      sessions,
      stageProgress,
      stageAttempts,
      stageUnlocks,
      lessonsProgress,
      keyboardStats,
      adaptiveProgress,
      timingStats,
    ]
  );

  const completedStages = useMemo(
    () => ALL_STAGES.filter((s) => stageProgress[s.id]?.completed).length,
    [stageProgress]
  );

  const masteryRec = useMemo(
    () =>
      computeMasteryRecommendation({
        stages: ALL_STAGES,
        stageProgress,
        stageAttempts,
        stageUnlocks,
        sessions,
        keyboardStats,
        timingStats,
        adaptiveProgress,
        revisionSchedule,
      }),
    [
      stageProgress,
      stageAttempts,
      stageUnlocks,
      sessions,
      keyboardStats,
      timingStats,
      adaptiveProgress,
      revisionSchedule,
    ]
  );

  const activeStage = masteryRec.stage || ALL_STAGES[0];

  const completedLessonsCount = useMemo(
    () => Object.values(lessonsProgress || {}).filter((l) => l?.completed).length,
    [lessonsProgress]
  );

  const hasProgress =
    summary.totalSessions > 0 || completedStages > 0 || completedLessonsCount > 0;

  const [isIdle60s, setIsIdle60s] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    let timer = null;
    const arm = () => {
      if (timer) window.clearTimeout(timer);
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        if (!document.hidden) setIsIdle60s(true);
      }, 60000);
    };
    const onActivity = () => {
      setIsIdle60s(false);
      arm();
    };
    const onVisibility = () => {
      if (document.hidden) {
        if (timer) window.clearTimeout(timer);
      } else {
        arm();
      }
    };
    arm();
    window.addEventListener('pointerdown', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const continueTarget = todaysPlan.continueTarget;
  const isMidPlan =
    todaysPlan.steps.some((s) => s.completed) && !todaysPlan.steps.every((s) => s.completed);
  const hanaExpression = resolveDashboardHanaExpression({
    mood: companionMood?.mood,
    sessions,
    todayKey,
    isMidPlan,
    isIdle60s,
    avgAccuracy: summary.avgAccuracy,
  });
  const hanaMessage =
    companionMood?.message ||
    pickContextualDialogue('dashboard_welcome', {
      hasProgress,
      latestWpm: summary.latestWpm,
      avgAccuracy: summary.avgAccuracy,
      streakDays: streaks?.currentStreak ?? summary.streakDays ?? 0,
      nextTitle: continueTarget.subtitle,
      dateKey: todayKey,
      totalSessions: summary.totalSessions,
    });
  const practiceReminder = pickContextualDialogue('practice_reminder', {
    streakDays: streaks?.currentStreak ?? summary.streakDays ?? 0,
    dateKey: todayKey,
    totalSessions: summary.totalSessions,
  });
  const motivationTip = pickContextualDialogue('dashboard_motivation', {
    avgAccuracy: summary.avgAccuracy,
    latestWpm: summary.latestWpm,
    bestWpm: summary.bestWpm,
    dateKey: todayKey,
    totalSessions: summary.totalSessions,
  });

  return (
    <div className="kp-density-stack">
      {/* 1. Welcome / Continue Learning */}
      <DashboardHero
        hasProgress={hasProgress}
        hanaExpression={hanaExpression}
        hanaMessage={hanaMessage}
        reminderText={practiceReminder}
        artworkLevel={settings?.artworkLevel || 'full'}
        levelInfo={levelInfo}
        continueTarget={continueTarget}
        onContinue={() => navigate(continueTarget.to)}
      />

      {/* 2. Your Next Lesson (Most Important Section) */}
      <LearningPriorityCard
        hasProgress={hasProgress}
        stage={activeStage}
        completedStages={completedStages}
        totalStages={ALL_STAGES.length}
        motivationTip={motivationTip}
        recommendationReason={masteryRec.reason}
        secondaryAction={masteryRec.secondaryAction}
        onStartStage={() =>
          navigate(activeStage ? `/academy/${activeStage.id}` : '/lessons')
        }
        onSecondaryAction={(act) => navigate(act.to, { state: act.state })}
        onBrowseLessons={() => navigate('/lessons')}
      />

      {/* 3. Typing Games */}
      <GamesSpotlight
        gameHistory={gameHistory}
        onPlayGame={(gameId) => navigate('/games', { state: { autoGameId: gameId } })}
        onViewAllGames={() => navigate('/games')}
      />

      {/* 4. Performance Statistics */}
      <DashboardStats summary={summary} />

      {/* 4B. Animal Speed Rank */}
      <AnimalRankCard
        status={animalRankStatus?.current}
        historyState={animalRankState}
        variant={settings?.animalRankDisplay || 'detailed'}
      />

      {/* 5. Daily Missions & Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7">
          <DashboardMissions
            missions={dailyMissions}
            onClaim={claimMission}
            onViewAll={() => navigate('/daily-missions')}
          />
        </div>
        <div className="lg:col-span-5">
          <DashboardAchievements
            achievements={achievements}
            onViewAll={() => navigate('/achievements')}
          />
        </div>
      </div>

      {/* Break Reminder & Sunday Weekly Review */}
      <BreakReminderBanner />
      {weeklyReview.isSunday && <WeeklyReviewCard review={weeklyReview} />}

      {/* 6. Activity Calendar & Recent Sessions (Balanced 2-Column) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6">
          <ActivityCalendar streaks={streaks} compact />
        </div>
        <div className="lg:col-span-6">
          <RecentSessionsCard
            sessions={sessions}
            onStartPractice={() => navigate('/quick-test')}
          />
        </div>
      </div>

      {/* 7. Optional Practice Shortcuts */}
      <Card as="section" aria-label="Optional practice shortcuts" className="p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
            More Practice
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: 'Weak Keys', to: '/weak-keys', icon: Target },
              { label: 'Programmer Mode', to: '/programmer', icon: Code2 },
              { label: 'Custom Passages', to: '/passages', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className="min-h-10 rounded-xl border px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
                  <span>{item.label}</span>
                  <ArrowRight className="w-3 h-3 opacity-65" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
