import { Compass, ArrowRight } from 'lucide-react';
import { Card } from '../ui';
import { useApp } from '../../context/AppContext';
import { canShowSticker } from '../../utils/artworkPolicy';
import { Art } from '../art/Art';
import { DailyMissionCard } from '../gamification/DailyMissionCard';

export function DashboardMissions({ missions = [], onClaim, onViewAll }) {
  const { settings } = useApp();
  const showStickers = canShowSticker(settings?.artworkLevel || 'full');
  const visible = missions.slice(0, 3);
  const completedCount = missions.filter((m) => m.completed).length;

  return (
    <Card as="section" aria-label="Daily missions" className="p-4 space-y-3 h-full flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {showStickers && (
            <Art
              id={completedCount >= missions.length && missions.length > 0 ? 'sticker.trophy' : 'sticker.thumbsup'}
              decorative
              style={{ height: 42, width: 42 }}
              className="object-contain shrink-0 select-none"
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 shrink-0" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-extrabold">Daily Missions</h2>
              <span className="text-[11px] font-bold" style={{ color: 'var(--kp-text-soft)' }}>
                {completedCount}/{missions.length}
              </span>
            </div>
            <p className="text-[11px] truncate mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
              {completedCount >= missions.length && missions.length > 0
                ? 'Hana: All missions complete today — great consistency!'
                : 'Hana: Complete missions below to earn bonus XP today.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="min-h-10 inline-flex items-center gap-1 px-2 text-xs font-bold cursor-pointer"
          style={{ color: 'var(--kp-accent)' }}
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-2">
        {visible.map((mission) => (
          <DailyMissionCard key={mission.id} mission={mission} onClaim={onClaim} compact />
        ))}
      </div>
    </Card>
  );
}
