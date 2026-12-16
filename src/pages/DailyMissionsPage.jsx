import { Compass, Calendar } from 'lucide-react';
import { useDailyMissions } from '../hooks/useDailyMissions';
import { useApp } from '../context/AppContext';
import { DailyMissionPanel } from '../components/gamification/DailyMissionPanel';
import { HanaCompanion } from '../components/companion/HanaCompanion';
import { Art } from '../components/art/Art';
import { canShowSticker } from '../utils/artworkPolicy';
import { pickMangaBubble } from '../data/companion/dialogue';
import { Card } from '../components/ui';

export function DailyMissionsPage() {
  const { settings } = useApp();
  const { missions, missionHistory, dateKey, claimMission } = useDailyMissions();
  const showStickers = canShowSticker(settings?.artworkLevel || 'full');
  const completedCount = missions.filter((m) => m.completed).length;
  const allComplete = missions.length > 0 && completedCount >= missions.length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <Compass className="w-7 h-7 text-pink-500" aria-hidden="true" />
            Daily Missions
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            Three deterministic missions refresh each local calendar day ({dateKey}).
          </p>
        </div>
        {showStickers && (
          <Art
            id={allComplete ? 'sticker.trophy' : completedCount > 0 ? 'sticker.thumbsup' : 'sticker.heart'}
            decorative
            style={{ height: 52, width: 52 }}
            className="object-contain shrink-0 select-none"
          />
        )}
      </div>

      <HanaCompanion
        expression={allComplete ? 'celebrate' : completedCount > 0 ? 'cheer' : 'idle'}
        bubbleVariant={allComplete ? 'celebration' : 'motivation'}
        size={104}
        variant="main"
        animate={allComplete ? 'celebrate' : 'float'}
        title="Hana • Mission Briefing"
        badgeText={`${completedCount}/${missions.length} Clear`}
        message={pickMangaBubble({
          situation: 'daily_mission',
          context: { remainingMissions: Math.max(0, missions.length - completedCount), dateKey },
        })}
      />

      <DailyMissionPanel missions={missions} onClaim={claimMission} />

      <Card as="section" aria-label="Mission history" className="p-5 space-y-3">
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
      </Card>
    </div>
  );
}
