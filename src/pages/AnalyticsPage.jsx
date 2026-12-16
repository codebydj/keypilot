import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, RotateCcw, Trash2, Play, Code2 } from 'lucide-react';
import { PageHeader, Card, StatTile } from '../components/ui';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { useAdaptiveLearning } from '../hooks/useAdaptiveLearning';
import { computeWeeklyReview } from '../utils/features6E4';
import {
  ANALYTICS_RANGES,
  filterSessionsByRange,
  computeAnalyticsSummary,
  computeCodeMetricsSummary,
  buildTrendSeries,
  buildDailyDurationSeries,
} from '../utils/analyticsMetrics';
import { summarizeMistakes, buildMistakeReplayPassage } from '../utils/mistakeReplay';
import { computeDeviceBestSpeeds } from '../utils/typingMetrics';
import { AnalyticsCharts } from '../components/analytics/AnalyticsCharts';
import { WeeklyReviewCard } from '../components/analytics/WeeklyReviewCard';
import { GameAnalyticsSection } from '../components/analytics/GameAnalyticsSection';
import { BannerStrip } from '../components/art/BannerStrip';
import { CharacterDisplay } from '../components/companion/CharacterDisplay';
import { MangaBubble } from '../components/companion/MangaBubble';
import { pickMochiDialogue } from '../data/companion/dialogue';
import { ActivityCalendar } from '../components/gamification/ActivityCalendar';
import { SpeedProfilePanel } from '../components/adaptive/SpeedProfilePanel';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { TypingArea } from '../components/typing/TypingArea';

export function AnalyticsPage() {
  const navigate = useNavigate();
  const { sessions, lessonsProgress, stageProgress, adaptiveProgress, keyboardStats, timingStats } = useApp();
  const { streaks, mistakeHistory, clearMistakes, gameHistory } = useGamificationContext();
  const adaptive = useAdaptiveLearning();

  const [rangeId, setRangeId] = useState('30d');
  const [replayPassage, setReplayPassage] = useState('');

  const filteredSessions = useMemo(
    () => filterSessionsByRange(sessions, rangeId),
    [sessions, rangeId]
  );

  const stats = useMemo(
    () => computeAnalyticsSummary({ sessions: filteredSessions, lessonsProgress, stageProgress }),
    [filteredSessions, lessonsProgress, stageProgress]
  );

  const codeStats = useMemo(
    () => computeCodeMetricsSummary(filteredSessions),
    [filteredSessions]
  );

  const trendSeries = useMemo(() => buildTrendSeries(filteredSessions), [filteredSessions]);
  const dailySeries = useMemo(() => buildDailyDurationSeries(filteredSessions), [filteredSessions]);
  const weakKeysData = useMemo(
    () =>
      adaptive.lowestAccuracyKeys.slice(0, 10).map((k) => ({
        keyLabel: k.key.toUpperCase(),
        accuracy: k.accuracy,
      })),
    [adaptive.lowestAccuracyKeys]
  );

  const mistakeSummary = useMemo(() => summarizeMistakes(mistakeHistory), [mistakeHistory]);

  const weeklyReview = useMemo(
    () => computeWeeklyReview({ sessions, keyboardStats, adaptiveProgress }),
    [sessions, keyboardStats, adaptiveProgress]
  );

  const replayEngine = useTypingEngine({
    passageText: replayPassage,
    modeSeconds: 0,
  });

  const handleStartMistakeReplay = () => {
    const text = buildMistakeReplayPassage(mistakeHistory);
    if (text) setReplayPassage(text);
  };

  const deviceSpeeds = useMemo(() => computeDeviceBestSpeeds(sessions), [sessions]);

  const statCards = [
    { label: 'Avg WPM', value: stats.totalSessions ? stats.avgWpm : '—' },
    { label: 'Best WPM', value: stats.totalSessions ? stats.bestWpm : '—' },
    { label: 'Desktop Best', value: deviceSpeeds.desktopBestWpm ? `${deviceSpeeds.desktopBestWpm} WPM` : '—' },
    { label: 'Mobile Best', value: deviceSpeeds.mobileBestWpm ? `${deviceSpeeds.mobileBestWpm} WPM` : '—' },
    { label: 'Avg Accuracy', value: stats.totalSessions ? `${stats.avgAccuracy}%` : '—' },
    { label: 'Best Accuracy', value: stats.totalSessions ? `${stats.bestAccuracy}%` : '—' },
    { label: 'Avg CPM', value: stats.totalSessions ? stats.avgCpm : '—' },
    { label: 'Total Sessions', value: stats.totalSessions },
    { label: 'Practice Time', value: `${stats.totalPracticeMinutes}m` },
    { label: 'Lessons Done', value: stats.completedLessons },
    { label: 'Stages Passed', value: stats.completedStages },
    { label: 'Correct Chars', value: stats.totalCorrectChars.toLocaleString() },
    { label: 'Incorrect Attempts', value: stats.totalIncorrectAttempts.toLocaleString() },
  ];

  return (
    <div className="kp-density-stack">
      <BannerStrip bannerId="banner.aurora" heightClass="min-h-28 sm:min-h-32 py-4">
        <div className="w-full">
          <PageHeader
            title="Typing Analytics"
            subtitle="Real performance trends, activity consistency, and mistake replay from your local records."
            icon={BarChart3}
            actions={
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                role="group"
                aria-label="Date range filter"
              >
                {ANALYTICS_RANGES.map((r) => {
                  const active = rangeId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRangeId(r.id)}
                      aria-pressed={active}
                      className="min-h-9 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--kp-bg-elevated)' : 'transparent',
                        color: active ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                      }}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            }
          />
        </div>
      </BannerStrip>

      {/* Summary Cards First (5 cols on lg so all 10 fit in 2 compact rows above the fold) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {statCards.map((c) => (
          <StatTile key={c.label} label={c.label} value={c.value} />
        ))}
      </div>

      {/* Professor Mochi • Analytics Insights */}
      <Card className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3.5">
        <CharacterDisplay
          character="codex"
          expression={stats.totalSessions > 0 ? 'mochi-explain' : 'mochi-stand'}
          size={112}
          variant="main"
          animate="float"
          priority
          alt={stats.totalSessions > 0 ? 'Professor Mochi explaining analytics' : 'Professor Mochi standing ready'}
        />
        <div className="min-w-0 flex-1">
          <MangaBubble
            variant={stats.totalSessions > 0 ? 'teaching' : 'question'}
            tailPosition="left"
            speaker="Prof. Mochi • Analytics"
            badge={stats.totalSessions > 0 ? `${stats.avgAccuracy}% avg acc` : 'Telemetry Ready'}
            compact
          >
            {pickMochiDialogue({
              sessionsCount: stats.totalSessions,
              avgWpm: stats.avgWpm,
              avgAccuracy: stats.avgAccuracy,
              weakestKey: adaptive.weakKeys?.[0]?.key,
            })}
          </MangaBubble>
        </div>
      </Card>

      {/* Recharts Visuals Immediately Below Summary */}
      <AnalyticsCharts
        trendSeries={trendSeries}
        dailySeries={dailySeries}
        weakKeysData={weakKeysData}
      />

      {/* Weekly Review (On-demand anytime) */}
      <WeeklyReviewCard review={weeklyReview} />

      {/* Typing Games Analytics */}
      <GameAnalyticsSection gameHistory={gameHistory} onPlayGames={() => navigate('/games')} />

      {/* Programmer & Code Metrics */}
      <Card as="section" aria-label="Programmer code metrics" className="kp-density-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Code2 className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
            Programmer &amp; Code Metrics
          </h2>
          <button
            type="button"
            onClick={() => navigate('/programmer')}
            className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-accent)',
            }}
          >
            Open Programmer Mode
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatTile label="Code Sessions" value={codeStats.codeSessionsCount} />
          <StatTile
            label="Symbol Accuracy"
            value={codeStats.avgSymbolAccuracy !== null ? `${codeStats.avgSymbolAccuracy}%` : '—'}
          />
          <StatTile
            label="Bracket-Pair Accuracy"
            value={
              codeStats.avgBracketPairAccuracy !== null
                ? `${codeStats.avgBracketPairAccuracy}%`
                : '—'
            }
          />
          <StatTile label="Indent Errors" value={codeStats.totalIndentErrors} />
        </div>
      </Card>

      {/* Activity Calendar */}
      <ActivityCalendar streaks={streaks} />

      {/* Speed Profile & Keyboard Accuracy/Latency Heatmap */}
      <SpeedProfilePanel
        analysis={adaptive}
        keyboardStats={keyboardStats}
        timingStats={timingStats}
        defaultHeatmapType="accuracy"
        onDrillSlowBigrams={() => navigate('/weak-keys?drill=bigrams')}
        onDrillKey={() => navigate('/weak-keys?tab=speed')}
      />

      {/* Mistake Replay */}
      <section
        aria-label="Mistake replay"
        className="rounded-2xl border p-5 space-y-4"
        style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Mistake Replay</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
              Captured locally from your actual typing errors ({mistakeSummary.totalCaptured} mistakes logged).
            </p>
          </div>

          <div className="flex items-center gap-2">
            {mistakeSummary.totalCaptured > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleStartMistakeReplay}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Replay Difficult Words
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearMistakes();
                    setReplayPassage('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                  Clear
                </button>
              </>
            )}
          </div>
        </div>

        {mistakeSummary.totalCaptured === 0 ? (
          <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            No typing mistakes recorded yet. Errors made during Quick Tests or practice will appear here for targeted replay.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-bold mb-2" style={{ color: 'var(--kp-text-soft)' }}>
                Most Missed Characters
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mistakeSummary.topCharacters.map((c) => (
                  <span
                    key={c.char}
                    className="px-2.5 py-1 rounded-lg border text-xs font-mono-typing font-bold"
                    style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                  >
                    {c.char === ' ' ? 'Space' : c.char}: {c.count}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-bold mb-2" style={{ color: 'var(--kp-text-soft)' }}>
                Frequently Mistyped Words
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mistakeSummary.topWords.length > 0 ? (
                  mistakeSummary.topWords.map((w) => (
                    <span
                      key={w.word}
                      className="px-2.5 py-1 rounded-lg border text-xs font-mono-typing"
                      style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                    >
                      {w.word} ({w.count})
                    </span>
                  ))
                ) : (
                  <span className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                    Type full words to populate word-level mistake replay.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {replayPassage && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Mistake Replay Drill ({replayEngine.liveMetrics.wpm} WPM • {replayEngine.liveMetrics.accuracy}%)</span>
              <button
                type="button"
                onClick={() => replayEngine.reset()}
                className="inline-flex items-center gap-1 cursor-pointer"
                style={{ color: 'var(--kp-accent)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
            <TypingArea
              passage={{ id: 'mistake-replay', category: 'Mistake Replay', title: 'Targeted Words', text: replayPassage }}
              typedText={replayEngine.typedText}
              status={replayEngine.status}
              onKeyDown={replayEngine.handleKeyDown}
              onCharacterInput={replayEngine.processCharacter}
              onSequenceInput={replayEngine.processSequence}
              onBackspaceInput={replayEngine.processBackspace}
              onEnterInput={replayEngine.processEnter}
              onResume={replayEngine.resume}
            />
          </div>
        )}
      </section>
    </div>
  );
}
