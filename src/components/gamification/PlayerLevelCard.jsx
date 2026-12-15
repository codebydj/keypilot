import { Award } from 'lucide-react';
import { Card, Badge } from '../ui';
import { XPProgressBar } from './XPProgressBar';
import { RankEmblem } from './RankEmblem';

export function PlayerLevelCard({ levelInfo, equippedTitle }) {
  return (
    <Card className="p-4 sm:p-5 space-y-3 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <RankEmblem rank={levelInfo.rank} size={50} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm sm:text-base font-extrabold truncate">
                {levelInfo.rank.title}
              </span>
              <Badge color={levelInfo.rank.badgeColor}>Lv. {levelInfo.level}</Badge>
            </div>
            <div className="text-xs font-bold flex items-center gap-1 mt-1" style={{ color: 'var(--kp-accent)' }}>
              <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{equippedTitle?.name || 'Academy Cadet'}</span>
            </div>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
            Total XP
          </div>
          <div className="text-lg font-extrabold">{levelInfo.totalXp.toLocaleString()}</div>
        </div>
      </div>

      <XPProgressBar levelInfo={levelInfo} />
    </Card>
  );
}
