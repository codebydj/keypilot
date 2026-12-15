import { Compass, Calendar } from 'lucide-react';
import { useDailyMissions } from '../hooks/useDailyMissions';
import { DailyMissionPanel } from '../components/gamification/DailyMissionPanel';

export function DailyMissionsPage() {
  const { missions, missionHistory, dateKey, claimMission } = useDailyMissions();

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
          <Compass className="w-7 h-7 text-pink-500" aria-hidden="true" />
          Daily Missions
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
          Three deterministic missions refresh each local calendar day ({dateKey}).
        </p>
      </div>

      <DailyMissionPanel missions={missions} onClaim={claimMission} />

      <section
        aria-label="Mission history"
        className="rounded-2xl border p-5 space-y-3"
        style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
      >
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-purple-500" aria-hidden="true" />
          <h2 className="text-base font-bold">Previous Days</h2>
        </div>
        {missionHistory.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            Previous daily mission logs will appear here after your first day rollover.
          </p>
        ) : (
          <ul className="space-y-2">
            {missionHistory.slice(0, 7).map((day) => (
              <li
                key={day.dateKey}
                className="rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
              >
                <span className="font-bold">{day.dateKey}</span>
                <span style={{ color: 'var(--kp-text-muted)' }}>
                  {day.missions.filter((m) => m.claimed).length} / {day.missions.length} claimed
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
