import { Trophy, Gauge, CheckCircle2, Clock } from 'lucide-react';
import { StatTile } from '../ui';

export function DashboardStats({ summary }) {
  const hasSessions = summary.totalSessions > 0;
  const desktopBest = summary.desktopBestWpm || 0;
  const mobileBest = summary.mobileBestWpm || 0;
  const speedSub = hasSessions
    ? `Desktop ${desktopBest || '—'} • Mobile ${mobileBest || '—'}`
    : 'Top speed';

  return (
    <section
      aria-label="Performance statistics"
      className="grid grid-cols-2 lg:grid-cols-4 gap-3"
    >
      <StatTile
        label="Best WPM"
        value={hasSessions ? `${summary.bestWpm}` : '—'}
        sub={speedSub}
        icon={Trophy}
        accent="text-amber-500"
      />
      <StatTile
        label="Average WPM"
        value={hasSessions ? `${summary.avgWpm}` : '—'}
        sub="Words per minute"
        icon={Gauge}
        accent="text-purple-500"
      />
      <StatTile
        label="Accuracy"
        value={hasSessions ? `${summary.avgAccuracy}%` : '—'}
        sub="Overall accuracy"
        icon={CheckCircle2}
        accent="text-blue-500"
      />
      <StatTile
        label="Practice Time"
        value={hasSessions ? `${summary.totalPracticeMinutes} min` : '0 min'}
        sub={`${summary.todayMinutes} min today`}
        icon={Clock}
        accent="text-emerald-500"
      />
    </section>
  );
}
