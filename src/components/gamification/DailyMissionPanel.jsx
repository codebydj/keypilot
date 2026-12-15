import { Compass } from 'lucide-react';
import { Card } from '../ui/Card';
import { DailyMissionCard } from './DailyMissionCard';

export function DailyMissionPanel({ missions, onClaim }) {
  return (
    <Card as="section" aria-label="Daily missions" className="p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-pink-500" aria-hidden="true" />
          <h2 className="text-base font-bold">Daily Missions</h2>
        </div>
        <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
          {missions.filter((m) => m.completed).length} / {missions.length} complete
        </span>
      </div>

      <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 -mx-1 px-1 md:grid md:grid-cols-3 md:gap-3 md:overflow-visible md:pb-0 md:mx-0 md:px-0">
        {missions.map((m) => (
          <div
            key={m.id}
            className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-start shrink-0"
          >
            <DailyMissionCard mission={m} onClaim={onClaim} />
          </div>
        ))}
      </div>
    </Card>
  );
}
