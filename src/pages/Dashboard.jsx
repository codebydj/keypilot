import { useNavigate } from 'react-router-dom';
import {
  Gauge,
  CheckCircle2,
  Clock,
  CalendarCheck,
  ArrowRight,
  Target,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { useAdaptiveLearning } from '../hooks/useAdaptiveLearning';
import { useAchievements } from '../hooks/useAchievements';
import { pluralize } from '../utils/format';
import { Card, StatTile } from '../components/ui';
import { ParallaxHero } from '../components/dashboard/ParallaxHero';
import { RecentSessionsCard } from '../components/dashboard/RecentSessionsCard';
import { PlayerLevelCard } from '../components/gamification/PlayerLevelCard';
import { AnimeCompanion } from '../components/gamification/AnimeCompanion';
import { DailyMissionPanel } from '../components/gamification/DailyMissionPanel';
import { ActivityCalendar } from '../components/gamification/ActivityCalendar';

export function Dashboard() {
  const navigate = useNavigate();
  const { sessions, summary, settings } = useApp();
  const { levelInfo, equippedTitle, companionMood, dailyMissions, claimMission, streaks } =
    useGamificationContext();
  const adaptive = useAdaptiveLearning();
  const { achievements } = useAchievements();

  const recentUnlocked = achievements
    .filter((a) => a.unlocked)
    .sort((a, b) => new Date(b.unlockedAt) - new Date(a.unlockedAt))
    .slice(0, 4);

  const dailyPct = Math.min(
    100,
    Math.round((summary.todayMinutes / Math.max(1, settings.dailyGoalMinutes)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Top Row: Companion & Player Level */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AnimeCompanion
          companionMood={companionMood}
          stats={{
            latestWpm: summary.latestWpm,
            bestWpm: summary.bestWpm,
            avgAccuracy: summary.avgAccuracy,
            streakDays: streaks.currentStreak,
          }}
        />
        <PlayerLevelCard levelInfo={levelInfo} equippedTitle={equippedTitle} />
      </div>

      {/* Parallax Welcome Hero */}
      <ParallaxHero
        todayMinutes={summary.todayMinutes}
        dailyGoalMinutes={settings.dailyGoalMinutes}
        dailyPct={dailyPct}
        onStartPractice={() => navigate('/quick-test')}
        onOpenAcademy={() => navigate('/lessons')}
      />

      {/* Core Metrics Grid: 2 cols on mobile, 4 cols on lg */}
      <section aria-label="Typing statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatTile
          label="Current Speed"
          value={summary.totalSessions > 0 ? `${summary.latestWpm} WPM` : '—'}
          sub={
            summary.totalSessions > 0
              ? `Avg ${summary.avgWpm} • Best ${summary.bestWpm} WPM`
              : 'Complete a test to measure'
          }
          icon={Gauge}
          accent="text-purple-500"
        />
        <StatTile
          label="Average Accuracy"
          value={summary.totalSessions > 0 ? `${summary.avgAccuracy}%` : '—'}
          sub={
            summary.totalSessions > 0
              ? `Across ${pluralize(summary.totalSessions, 'session')}`
              : 'Keystroke precision tracker'
          }
          icon={CheckCircle2}
          accent="text-blue-500"
        />
        <StatTile
          label="Practice Time"
          value={`${summary.totalPracticeMinutes} min`}
          sub={`${summary.todayMinutes} min practiced today`}
          icon={Clock}
          accent="text-emerald-500"
        />
        <button
          type="button"
          onClick={() => navigate('/analytics')}
          className="text-left cursor-pointer group"
          title="View full activity & streak breakdown in Analytics"
        >
          <StatTile
            label="Daily Goal"
            value={`${dailyPct}%`}
            sub={`Best streak: ${pluralize(streaks.longestStreak, 'day')}`}
            icon={CalendarCheck}
            accent="text-pink-500"
            interactive
            className="h-full"
          />
        </button>
      </section>

      {/* Daily Missions */}
      <DailyMissionPanel missions={dailyMissions} onClaim={claimMission} />

      {/* Activity Calendar */}
      <ActivityCalendar streaks={streaks} />

      {/* Weak-Key Recommendation + Recent Achievements + Recent Sessions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-4">
          <Card as="section" className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-pink-500" aria-hidden="true" />
              <h2 className="text-base font-bold">Weak-Key Focus</h2>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
              {adaptive.recommendations[0]?.text}
            </p>
            <button
              type="button"
              onClick={() => navigate('/weak-keys')}
              className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)' }}
            >
              Open Weak Keys
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </Card>

          <Card as="section" className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <h2 className="text-base font-bold">Recent Badges</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/achievements')}
                className="min-h-11 px-2 text-xs font-bold cursor-pointer"
                style={{ color: 'var(--kp-accent)' }}
              >
                View All
              </button>
            </div>
            {recentUnlocked.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                Complete your first test or lesson to unlock your first badge!
              </p>
            ) : (
              <ul className="space-y-2">
                {recentUnlocked.map((b) => (
                  <li
                    key={b.id}
                    className="rounded-xl border px-3 py-2 flex items-center justify-between text-xs"
                    style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                  >
                    <span className="font-bold">{b.name}</span>
                    <span style={{ color: 'var(--kp-accent)' }}>+{b.xp} XP</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="md:col-span-2">
          <RecentSessionsCard
            sessions={sessions}
            onStartPractice={() => navigate('/quick-test')}
          />
        </div>
      </div>
    </div>
  );
}
