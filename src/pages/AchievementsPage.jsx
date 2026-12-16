import { useState, useMemo } from 'react';
import { Trophy, Search, Calendar, Sparkles, Lock, CheckCircle2, RotateCcw } from 'lucide-react';
import { useAchievements } from '../hooks/useAchievements';
import { useGamificationContext } from '../context/GamificationContext';
import { ACHIEVEMENT_CATEGORIES, RARITY_CONFIG } from '../data/achievements/badges';
import { AchievementCard } from '../components/gamification/AchievementCard';
import { MonthlyBadgesSection } from '../components/gamification/MonthlyBadgesSection';
import { BannerStrip } from '../components/art/BannerStrip';
import { Art } from '../components/art/Art';
import { HanaCompanion } from '../components/companion/HanaCompanion';
import { pickMangaBubble } from '../data/companion/dialogue';
import { useApp } from '../context/AppContext';
import { canShowSticker } from '../utils/artworkPolicy';
import { Modal, PageHeader, Card } from '../components/ui';

const RARITY_FILTERS = ['All', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

export function AchievementsPage() {
  const { settings } = useApp();
  const showStickers = canShowSticker(settings?.artworkLevel || 'full');
  const { achievements, unlockedCount, totalCount } = useAchievements();
  const { monthlyStatus, monthlyBadgesState } = useGamificationContext();

  const [viewTab, setViewTab] = useState('achievements'); // 'achievements' | 'monthly'
  const [category, setCategory] = useState('All');
  const [rarityFilter, setRarityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedBadge, setSelectedBadge] = useState(null);

  const completionPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;
  const totalAchievementXp = useMemo(
    () => achievements.filter((a) => a.unlocked).reduce((sum, a) => sum + (a.xp || 0), 0),
    [achievements]
  );

  const recentUnlocks = useMemo(
    () =>
      achievements
        .filter((a) => a.unlocked)
        .sort((a, b) => new Date(b.unlockedAt || 0) - new Date(a.unlockedAt || 0))
        .slice(0, 4),
    [achievements]
  );

  const categoryCounts = useMemo(() => {
    const counts = { All: achievements.length };
    for (const cat of ACHIEVEMENT_CATEGORIES) {
      if (cat !== 'All') counts[cat] = 0;
    }
    for (const b of achievements) {
      if (b.category) counts[b.category] = (counts[b.category] || 0) + 1;
    }
    return counts;
  }, [achievements]);

  const hasActiveFilters = category !== 'All' || rarityFilter !== 'All' || search.trim() !== '';

  const resetFilters = () => {
    setCategory('All');
    setRarityFilter('All');
    setSearch('');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return achievements.filter((b) => {
      if (category !== 'All' && b.category !== category) return false;
      if (rarityFilter !== 'All' && b.rarity !== rarityFilter) return false;
      if (!q) return true;
      if (b.hidden && !b.unlocked) return 'secret'.includes(q);
      return (
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [achievements, category, rarityFilter, search]);

  const unlockedList = filtered.filter((b) => b.unlocked);
  const lockedVisibleList = filtered.filter((b) => !b.unlocked && !b.hidden);
  const lockedSecretList = filtered.filter((b) => !b.unlocked && b.hidden);

  const isSecretLocked = selectedBadge && selectedBadge.hidden && !selectedBadge.unlocked;
  const badgeRarity = selectedBadge
    ? RARITY_CONFIG[selectedBadge.rarity] || RARITY_CONFIG.Common
    : RARITY_CONFIG.Common;

  return (
    <div className="space-y-6">
      <BannerStrip bannerId="banner.stars" heightClass="min-h-28 sm:min-h-32 py-4">
        <div className="w-full">
          <PageHeader
            title="Achievements & Monthly Badges"
            subtitle={`${unlockedCount} of ${totalCount} achievements (${completionPct}%) • ${totalAchievementXp.toLocaleString()} XP earned from badges`}
            icon={Trophy}
            iconClassName="text-amber-400"
            actions={
              <div
                className="inline-flex items-center gap-1 rounded-xl p-1 border"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                role="tablist"
                aria-label="Badge collection views"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewTab === 'achievements'}
                  onClick={() => setViewTab('achievements')}
                  className="min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer"
                  style={{
                    backgroundColor: viewTab === 'achievements' ? 'var(--kp-bg-elevated)' : 'transparent',
                    color: viewTab === 'achievements' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                  }}
                >
                  <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Achievements ({totalCount})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewTab === 'monthly'}
                  onClick={() => setViewTab('monthly')}
                  className="min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer"
                  style={{
                    backgroundColor: viewTab === 'monthly' ? 'var(--kp-bg-elevated)' : 'transparent',
                    color: viewTab === 'monthly' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                  }}
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Monthly ({monthlyStatus?.earnedCount || 0}/{monthlyStatus?.totalCount || 10})
                  </span>
                </button>
              </div>
            }
          />
        </div>
      </BannerStrip>

      {viewTab === 'monthly' ? (
        <MonthlyBadgesSection
          monthlyStatus={monthlyStatus}
          monthlyBadgesState={monthlyBadgesState}
        />
      ) : (
        <div className="space-y-5">
          {/* Summary + Recent Unlocks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-5 p-4 flex items-center gap-3.5">
              {showStickers && (
                <Art
                  id="sticker.trophy"
                  decorative
                  style={{ height: 56, width: 56 }}
                  className="object-contain shrink-0 select-none"
                />
              )}
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span style={{ color: 'var(--kp-text-muted)' }}>Overall Completion</span>
                  <span style={{ color: 'var(--kp-accent)' }}>
                    {unlockedCount} / {totalCount} ({completionPct}%)
                  </span>
                </div>
                <div
                  className="h-2.5 w-full rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--kp-bg-subtle)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${completionPct}%`, backgroundColor: 'var(--kp-accent)' }}
                  />
                </div>
                <div className="text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                  Total Achievement XP Earned: <strong style={{ color: 'var(--kp-text)' }}>{totalAchievementXp.toLocaleString()} XP</strong>
                </div>
              </div>
            </Card>

            <Card className="lg:col-span-7 p-4 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
                  Recent Unlocks
                </div>
                {unlockedCount > 0 && (
                  <span className="text-[11px] font-bold" style={{ color: 'var(--kp-accent)' }}>
                    {pickMangaBubble({ situation: 'achievement', context: { totalSessions: unlockedCount } })}
                  </span>
                )}
              </div>
              {recentUnlocks.length === 0 ? (
                <HanaCompanion
                  layout="inline"
                  expression="cheer"
                  size={72}
                  variant="main"
                  animate="float"
                  title="Hana • Trophies"
                  badgeText="Ready!"
                  message={pickMangaBubble({ situation: 'idle' })}
                />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {recentUnlocks.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBadge(b)}
                      className="rounded-xl border px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--kp-bg-subtle)',
                        borderColor: 'var(--kp-border)',
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                      <span>{b.name}</span>
                      <span style={{ color: 'var(--kp-accent)' }}>+{b.xp}</span>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* Compact Rarity, Category & Search Filters */}
          <Card className="p-3 sm:p-3.5 space-y-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              {/* Rarity Segmented Control (single row on desktop, horizontal scroll on tight mobile) */}
              <div
                className="kp-scroll-thin flex items-center gap-1 overflow-x-auto pb-0.5 rounded-xl p-1 border"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                role="group"
                aria-label="Difficulty filter"
              >
                {RARITY_FILTERS.map((r) => {
                  const active = rarityFilter === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRarityFilter(r)}
                      aria-pressed={active}
                      className="min-h-9 shrink-0 whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--kp-accent)' : 'transparent',
                        color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text-muted)',
                      }}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>

              {/* Search + Category Dropdown + Reset */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Achievement category"
                  className="min-h-10 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer flex-1 sm:flex-initial sm:w-52"
                  style={{
                    backgroundColor: 'var(--kp-bg-elevated)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                >
                  {ACHIEVEMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'All' ? `All Categories (${categoryCounts.All || 0})` : `${cat} (${categoryCounts[cat] || 0})`}
                    </option>
                  ))}
                </select>

                <div className="relative flex-1 sm:w-52 min-w-[10rem]">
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
                    className="w-full min-h-10 rounded-xl border pl-9 pr-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--kp-bg-elevated)',
                      borderColor: 'var(--kp-border)',
                      color: 'var(--kp-text)',
                    }}
                  />
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="min-h-10 shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--kp-bg-subtle)',
                      borderColor: 'var(--kp-border-strong)',
                      color: 'var(--kp-accent)',
                    }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Single-row Horizontally Scrollable Category Chips */}
            <div className="kp-scroll-thin flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Achievement categories">
              {ACHIEVEMENT_CATEGORIES.map((cat) => {
                const active = category === cat;
                const count = categoryCounts[cat] || 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    aria-pressed={active}
                    className="min-h-8 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-elevated)',
                      borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                      color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text-muted)',
                    }}
                  >
                    <span>{cat}</span>
                    <span
                      className="text-[10px] px-1.5 py-0.2 rounded-full font-extrabold"
                      style={{
                        backgroundColor: active ? 'var(--kp-bg-elevated)' : 'var(--kp-bg-subtle)',
                        color: active ? 'var(--kp-accent)' : 'var(--kp-text-soft)',
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          {filtered.length === 0 && (
            <Card className="p-6 text-center space-y-2">
              <p className="text-sm font-bold">No achievements match the selected filters.</p>
              <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                Try clearing the search query or resetting category and rarity filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-10 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset to All
              </button>
            </Card>
          )}

          {/* Unlocked Section */}
          {unlockedList.length > 0 && (
            <section className="space-y-3" aria-label="Unlocked achievements">
              <h2 className="text-sm font-extrabold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Unlocked ({unlockedList.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {unlockedList.map((badge) => (
                  <AchievementCard key={badge.id} badge={badge} onSelect={setSelectedBadge} />
                ))}
              </div>
            </section>
          )}

          {/* Locked Section */}
          {lockedVisibleList.length > 0 && (
            <section className="space-y-3" aria-label="Locked achievements">
              <h2 className="text-sm font-extrabold inline-flex items-center gap-1.5" style={{ color: 'var(--kp-text-muted)' }}>
                <Lock className="w-4 h-4" aria-hidden="true" />
                Locked ({lockedVisibleList.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {lockedVisibleList.map((badge) => (
                  <AchievementCard key={badge.id} badge={badge} onSelect={setSelectedBadge} />
                ))}
              </div>
            </section>
          )}

          {/* Hidden / Secret Section */}
          {lockedSecretList.length > 0 && (
            <section className="space-y-3" aria-label="Secret challenges">
              <h2 className="text-sm font-extrabold inline-flex items-center gap-1.5" style={{ color: 'var(--kp-accent)' }}>
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Hidden Challenges ({lockedSecretList.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {lockedSecretList.map((badge) => (
                  <AchievementCard key={badge.id} badge={badge} onSelect={setSelectedBadge} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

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
          <div className="space-y-3">
            <p className="text-sm" style={{ color: 'var(--kp-text-muted)' }}>
              {isSecretLocked
                ? selectedBadge.clue || 'Complete this hidden feat to reveal its full details.'
                : selectedBadge.description}
            </p>
            <div className="flex items-center justify-between text-xs font-bold pt-2 border-t" style={{ borderColor: 'var(--kp-border)' }}>
              <span style={{ color: 'var(--kp-accent)' }}>
                {isSecretLocked ? '??? XP' : `+${selectedBadge.xp} XP`}
              </span>
              {selectedBadge.unlocked && selectedBadge.unlockedAt && (
                <span style={{ color: 'var(--kp-text-soft)' }}>
                  Unlocked {new Date(selectedBadge.unlockedAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
