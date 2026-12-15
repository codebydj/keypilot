import { useState, useMemo } from 'react';
import { Trophy, Search } from 'lucide-react';
import { useAchievements } from '../hooks/useAchievements';
import { ACHIEVEMENT_CATEGORIES, RARITY_CONFIG } from '../data/achievements/badges';
import { AchievementCard } from '../components/gamification/AchievementCard';
import { Modal, PageHeader } from '../components/ui';

export function AchievementsPage() {
  const { achievements, unlockedCount, totalCount } = useAchievements();
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedBadge, setSelectedBadge] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return achievements.filter((b) => {
      if (category !== 'All' && b.category !== category) return false;
      if (!q) return true;
      if (b.hidden && !b.unlocked) return 'secret'.includes(q);
      return (
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [achievements, category, search]);

  const isSecretLocked = selectedBadge && selectedBadge.hidden && !selectedBadge.unlocked;
  const badgeRarity = selectedBadge
    ? RARITY_CONFIG[selectedBadge.rarity] || RARITY_CONFIG.Common
    : RARITY_CONFIG.Common;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Achievements & Secret Challenges"
        subtitle={`${unlockedCount} of ${totalCount} badges unlocked • Earn XP by hitting real milestones.`}
        icon={Trophy}
        iconClassName="text-amber-400"
        actions={
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-55"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search badges..."
              aria-label="Search badges"
              className="w-full min-h-11 rounded-xl border pl-9 pr-3 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            />
          </div>
        }
      />

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {ACHIEVEMENT_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={active}
              className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-elevated)',
                borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text-muted)',
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((badge) => (
          <AchievementCard key={badge.id} badge={badge} onSelect={setSelectedBadge} />
        ))}
      </div>

      {/* Detail Modal using shared Modal primitive */}
      <Modal
        isOpen={Boolean(selectedBadge)}
        onClose={() => setSelectedBadge(null)}
        title={
          selectedBadge
            ? isSecretLocked
              ? '??? Secret Challenge'
              : selectedBadge.name
            : ''
        }
        badge={
          selectedBadge && (
            <span
              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-block"
              style={{ backgroundColor: badgeRarity.bg, color: badgeRarity.color }}
            >
              {isSecretLocked ? 'Secret' : selectedBadge.rarity}
            </span>
          )
        }
      >
        {selectedBadge && (
          <>
            <p className="text-sm" style={{ color: 'var(--kp-text-muted)' }}>
              {isSecretLocked
                ? selectedBadge.clue || 'Complete this hidden feat to reveal its full details.'
                : selectedBadge.description}
            </p>

            <div
              className="text-xs flex items-center justify-between pt-2 border-t"
              style={{ borderColor: 'var(--kp-border)' }}
            >
              <span className="font-bold" style={{ color: 'var(--kp-accent)' }}>
                Reward: {isSecretLocked ? '??? XP' : `+${selectedBadge.xp} XP`}
              </span>
              <span style={{ color: 'var(--kp-text-soft)' }}>
                {selectedBadge.unlocked
                  ? `Unlocked ${new Date(selectedBadge.unlockedAt).toLocaleDateString()}`
                  : 'Locked'}
              </span>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
