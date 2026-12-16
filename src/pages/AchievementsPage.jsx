import { useState, useMemo } from 'react';
import { Trophy, Search, Calendar, Sparkles, CheckCircle2, Lock, RotateCcw, Eye } from 'lucide-react';
import { useAchievements } from '../hooks/useAchievements';
import { useGamificationContext } from '../context/GamificationContext';
import { RARITY_CONFIG } from '../data/achievements/badges';
import {
  BADGE_CATEGORY_TABS,
  EIGHT_SAMPLE_BADGES,
  buildBadgeCatalogEntries,
  getAlmostThereBadges,
} from '../utils/gamification/badgePresentation';
import { AchievementCard } from '../components/gamification/AchievementCard';
import { BadgeEmblemSvg } from '../components/gamification/BadgeEmblemSvg';
import { MonthlyBadgesSection } from '../components/gamification/MonthlyBadgesSection';
import { BannerStrip } from '../components/art/BannerStrip';
import { Modal, PageHeader, Card } from '../components/ui';

const RARITY_FILTERS = ['All', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

export function AchievementsPage() {
  const { achievements, unlockedCount, totalCount, achievementContext } = useAchievements();
  const { monthlyStatus, monthlyBadgesState } = useGamificationContext();

  const [viewTab, setViewTab] = useState('achievements'); // 'achievements' | 'monthly'
  const [categoryTab, setCategoryTab] = useState('All');
  const [rarityFilter, setRarityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [showSampleGuide, setShowSampleGuide] = useState(false);

  const completionPct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;
  const totalAchievementXp = useMemo(
    () => achievements.filter((a) => a.unlocked).reduce((sum, a) => sum + (a.xp || 0), 0),
    [achievements]
  );

  // 1. Recently earned individual badges
  const recentlyEarned = useMemo(
    () =>
      achievements
        .filter((a) => a.unlocked)
        .sort((a, b) => new Date(b.unlockedAt || 0) - new Date(a.unlockedAt || 0))
        .slice(0, 6),
    [achievements]
  );

  // Grouped series + standalone catalog (preserving all existing IDs)
  const catalogEntries = useMemo(
    () => buildBadgeCatalogEntries(achievements, achievementContext),
    [achievements, achievementContext]
  );

  // 2. Almost there (top 3 closest non-secret badges with live progress)
  const almostThere = useMemo(
    () => getAlmostThereBadges(catalogEntries, 3),
    [catalogEntries]
  );

  const tabCounts = useMemo(() => {
    const counts = { All: catalogEntries.length };
    for (const tab of BADGE_CATEGORY_TABS) {
      if (tab !== 'All') counts[tab] = 0;
    }
    for (const entry of catalogEntries) {
      counts[entry.categoryTab] = (counts[entry.categoryTab] || 0) + 1;
    }
    return counts;
  }, [catalogEntries]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogEntries.filter((entry) => {
      if (categoryTab !== 'All' && entry.categoryTab !== categoryTab) return false;
      const targetBadge = entry.isSeries ? entry.activeBadge : entry;
      if (rarityFilter !== 'All' && targetBadge.rarity !== rarityFilter) return false;
      if (!q) return true;
      if (entry.hidden && !entry.unlocked) return 'secret'.includes(q);
      const lvlText = entry.isSeries ? entry.levels.map((l) => l.name).join(' ') : '';
      return `${entry.name} ${targetBadge.description || ''} ${entry.categoryTab} ${lvlText}`
        .toLowerCase()
        .includes(q);
    });
  }, [catalogEntries, categoryTab, rarityFilter, search]);

  const hasActiveFilters = categoryTab !== 'All' || rarityFilter !== 'All' || search.trim() !== '';

  const resetFilters = () => {
    setCategoryTab('All');
    setRarityFilter('All');
    setSearch('');
  };

  const modalTargetBadge = selectedEntry?.isSeries ? selectedEntry.activeBadge : selectedEntry;
  const isSecretLocked = Boolean(modalTargetBadge?.hidden && !modalTargetBadge?.unlocked);
  const modalRarity = modalTargetBadge
    ? RARITY_CONFIG[modalTargetBadge.rarity] || RARITY_CONFIG.Common
    : RARITY_CONFIG.Common;

  return (
    <div className="space-y-6">
      <BannerStrip bannerId="banner.stars" heightClass="min-h-28 sm:min-h-32 py-4">
        <div className="w-full">
          <PageHeader
            title="Achievements & Monthly Badges"
            subtitle={`${unlockedCount} of ${totalCount} badges (${completionPct}%) • ${totalAchievementXp.toLocaleString()} XP`}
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
                  <span>Badges ({totalCount})</span>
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
        <div className="space-y-6">
          {/* 1. Recently Earned */}
          <section aria-label="Recently earned badges" data-badge-section="recent" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-extrabold inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Recently Earned ({recentlyEarned.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowSampleGuide((v) => !v)}
                aria-expanded={showSampleGuide}
                className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-accent)',
                }}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showSampleGuide ? 'Hide 8 SVG Samples' : '8 SVG Badge Guide'}</span>
              </button>
            </div>

            {showSampleGuide && (
              <Card data-testid="svg-badge-samples" className="p-4 space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
                  8 Sample SVG Emblems by Category, Rarity &amp; Lock State
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                  {EIGHT_SAMPLE_BADGES.map((sample) => (
                    <div
                      key={sample.id}
                      className="rounded-xl border p-2.5 flex flex-col items-center text-center gap-1.5"
                      style={{
                        backgroundColor: 'var(--kp-bg-subtle)',
                        borderColor: 'var(--kp-border)',
                      }}
                    >
                      <BadgeEmblemSvg badge={sample} size={46} />
                      <div className="text-[11px] font-extrabold leading-tight">{sample.name}</div>
                      <div className="text-[10px]" style={{ color: 'var(--kp-text-soft)' }}>
                        {sample.hidden ? 'Secret' : sample.unlocked ? sample.rarity : sample.progress?.text}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {recentlyEarned.length === 0 ? (
              <Card className="p-4 text-xs sm:text-sm" style={{ color: 'var(--kp-text-muted)' }}>
                Complete your first lesson or test to unlock your first SVG badge!
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {recentlyEarned.map((badge) => (
                  <AchievementCard
                    key={badge.id}
                    badge={{ ...badge, isSeries: false, progress: null }}
                    onSelect={setSelectedEntry}
                    showProgress={false}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 2. Almost There (Top 3 closest locked badges) */}
          {almostThere.length > 0 && (
            <section aria-label="Almost there" data-badge-section="almost-there" className="space-y-3">
              <h2 className="text-sm sm:text-base font-extrabold inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
                Almost There (3)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {almostThere.map((entry) => (
                  <AchievementCard
                    key={`almost-${entry.id}`}
                    badge={entry}
                    onSelect={setSelectedEntry}
                  />
                ))}
              </div>
            </section>
          )}

          {/* 3. Category Tabs + Search + Rarity Filter + Grouped Catalog */}
          <section aria-label="Badge categories" data-badge-section="categories" className="space-y-4">
            <Card className="p-3 sm:p-4 space-y-3">
              {/* Category Tabs */}
              <div
                className="kp-scroll-thin flex items-center gap-1.5 overflow-x-auto pb-1"
                role="tablist"
                aria-label="Achievement categories"
              >
                {BADGE_CATEGORY_TABS.map((tab) => {
                  const active = categoryTab === tab;
                  const count = tabCounts[tab] || 0;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCategoryTab(tab)}
                      className="min-h-9 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-extrabold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-elevated)',
                        borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                        color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text-muted)',
                      }}
                    >
                      <span>{tab}</span>
                      <span
                        className="text-[10px] px-1.5 rounded-full"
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

              {/* Search & Rarity Filter */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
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
                        className="min-h-8 shrink-0 whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors"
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

                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative flex-1 sm:w-60 min-w-[10rem]">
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
            </Card>

            {filteredEntries.length === 0 ? (
              <Card className="p-6 text-center space-y-2">
                <p className="text-sm font-bold">No badges matched the selected filters.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-10 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                  style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset Filters
                </button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredEntries.map((entry) => (
                  <AchievementCard
                    key={entry.id}
                    badge={entry}
                    onSelect={setSelectedEntry}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Detail Modal (supports grouped series levels + single badges + locked secret state) */}
      <Modal
        isOpen={Boolean(selectedEntry)}
        onClose={() => setSelectedEntry(null)}
        title={
          selectedEntry
            ? isSecretLocked
              ? '??? Secret Challenge'
              : selectedEntry.name
            : ''
        }
        badge={
          modalTargetBadge && (
            <span
              className="text-[11px] font-bold px-2.5 py-0.5 rounded-full inline-block"
              style={{
                backgroundColor: isSecretLocked ? 'var(--kp-bg-subtle)' : modalRarity.bg,
                color: isSecretLocked ? 'var(--kp-text-soft)' : modalRarity.color,
              }}
            >
              {isSecretLocked ? 'Secret' : modalTargetBadge.rarity}
            </span>
          )
        }
      >
        {selectedEntry && modalTargetBadge && (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <BadgeEmblemSvg badge={modalTargetBadge} size={56} />
              <p className="text-sm leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                {isSecretLocked
                  ? modalTargetBadge.clue || 'Complete this hidden feat to reveal its full details.'
                  : selectedEntry.isSeries
                  ? `Complete sequential tiers (${selectedEntry.unlockedLevels}/${selectedEntry.totalLevels} earned). Next target: ${modalTargetBadge.description}`
                  : modalTargetBadge.description}
              </p>
            </div>

            {selectedEntry.isSeries && Array.isArray(selectedEntry.levels) && (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {selectedEntry.levels.map((lvl) => {
                  const lr = RARITY_CONFIG[lvl.rarity] || RARITY_CONFIG.Common;
                  return (
                    <div
                      key={lvl.id}
                      className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      style={{
                        backgroundColor: lvl.unlocked ? lr.bg : 'var(--kp-bg-subtle)',
                        borderColor: lvl.unlocked ? lr.color : 'var(--kp-border)',
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold truncate">
                          Lv {lvl.levelNumber}: {lvl.name} ({lvl.stepLabel})
                        </div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--kp-text-muted)' }}>
                          {lvl.description}
                        </div>
                      </div>
                      <span
                        className="font-bold shrink-0 inline-flex items-center gap-1"
                        style={{ color: lvl.unlocked ? lr.color : 'var(--kp-text-soft)' }}
                      >
                        {lvl.unlocked ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            +{lvl.xp}
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            {lvl.progress?.text}
                          </>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between text-xs font-bold pt-2 border-t" style={{ borderColor: 'var(--kp-border)' }}>
              <span style={{ color: 'var(--kp-accent)' }}>
                {isSecretLocked ? '??? XP' : `+${modalTargetBadge.xp} XP`}
              </span>
              {modalTargetBadge.unlocked && modalTargetBadge.unlockedAt && (
                <span style={{ color: 'var(--kp-text-soft)' }}>
                  Unlocked {new Date(modalTargetBadge.unlockedAt).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
