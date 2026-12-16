import { useState, useMemo } from 'react';
import { Award, Check, Lock, Sparkles, Trophy, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { useAchievements } from '../hooks/useAchievements';
import { TITLES, COMPANION_ITEMS, ITEM_CATEGORIES } from '../data/achievements/rewards';
import { RANKS } from '../data/achievements/ranks';
import { PlayerLevelCard } from '../components/gamification/PlayerLevelCard';
import { RankEmblem } from '../components/gamification/RankEmblem';
import { Art } from '../components/art/Art';
import {
  canShowSticker,
  COMPANION_ITEM_STICKER_IDS,
  resolveAvailableArt,
} from '../utils/artworkPolicy';
import { Card, PageHeader, Badge } from '../components/ui';

export function InventoryPage() {
  const { settings } = useApp();
  const showStickers = canShowSticker(settings?.artworkLevel || 'full');
  const {
    levelInfo,
    unlockedRewards,
    equippedTitle,
    equipTitle,
    equippedItem,
    equipItem,
    achievementContext,
  } = useGamificationContext();
  const { achievements } = useAchievements();

  const [itemCategory, setItemCategory] = useState('All');
  const [itemStatusFilter, setItemStatusFilter] = useState('all'); // 'all' | 'owned' | 'locked'

  const filteredItems = useMemo(() => {
    return COMPANION_ITEMS.filter((item) => {
      if (itemCategory !== 'All' && item.type !== itemCategory) return false;
      const owned = unlockedRewards.unlockedItems.includes(item.id);
      if (itemStatusFilter === 'owned' && !owned) return false;
      if (itemStatusFilter === 'locked' && owned) return false;
      return true;
    });
  }, [itemCategory, itemStatusFilter, unlockedRewards.unlockedItems]);

  const unlockedBadges = achievements.filter((a) => a.unlocked);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pilot Profile & Inventory"
        subtitle="Manage your earned titles, rank emblems, companion items, and unlocked badges."
        icon={Shield}
      />

      {/* Player Profile Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <PlayerLevelCard levelInfo={levelInfo} equippedTitle={equippedTitle} />
        </div>
        <Card className="p-5 grid grid-cols-2 gap-3 text-xs">
          <div>
            <div style={{ color: 'var(--kp-text-soft)' }}>Stages Passed</div>
            <div className="text-lg font-extrabold mt-0.5">{achievementContext.completedStages}</div>
          </div>
          <div>
            <div style={{ color: 'var(--kp-text-soft)' }}>Lessons Done</div>
            <div className="text-lg font-extrabold mt-0.5">{achievementContext.completedLessons}</div>
          </div>
          <div>
            <div style={{ color: 'var(--kp-text-soft)' }}>Best WPM</div>
            <div className="text-lg font-extrabold mt-0.5">{achievementContext.bestWpm || '—'}</div>
          </div>
          <div>
            <div style={{ color: 'var(--kp-text-soft)' }}>Best Accuracy</div>
            <div className="text-lg font-extrabold mt-0.5">
              {achievementContext.bestAccuracy ? `${achievementContext.bestAccuracy}%` : '—'}
            </div>
          </div>
        </Card>
      </div>

      {/* Rank Emblems Showcase */}
      <section aria-label="Rank emblems" className="space-y-3">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Shield className="w-4 h-4 text-purple-500" aria-hidden="true" />
          Academy Rank Emblems
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {RANKS.map((r) => {
            const unlocked = levelInfo.level >= r.level;
            const isCurrent = levelInfo.rank.tier === r.tier;
            return (
              <Card
                key={r.tier}
                className={`p-3.5 flex items-center gap-3 ${unlocked ? '' : 'opacity-65'}`}
                style={{
                  borderColor: isCurrent ? 'var(--kp-accent)' : undefined,
                }}
              >
                <RankEmblem rank={r} size={40} locked={!unlocked} />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{r.title}</div>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                    Lv. {r.level}+
                  </div>
                  {isCurrent && <Badge className="mt-1">Current</Badge>}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Earned Titles */}
      <section aria-label="Titles" className="space-y-3">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Award className="w-4 h-4 text-purple-500" aria-hidden="true" />
          Pilot Titles
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TITLES.map((t) => {
            const owned = unlockedRewards.unlockedTitles.includes(t.id);
            const isEquipped = equippedTitle.id === t.id;
            return (
              <div
                key={t.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                  owned ? '' : 'opacity-65'
                }`}
                style={{
                  backgroundColor: 'var(--kp-bg-elevated)',
                  borderColor: isEquipped ? 'var(--kp-accent)' : 'var(--kp-border)',
                }}
              >
                <div>
                  <div className="text-sm font-extrabold">{t.name}</div>
                  <p className="text-xs mt-1" style={{ color: 'var(--kp-text-muted)' }}>
                    {t.description}
                  </p>
                  <div className="text-[11px] mt-2 font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                    Condition: {t.unlockCondition}
                  </div>
                </div>

                {owned ? (
                  <button
                    type="button"
                    disabled={isEquipped}
                    onClick={() => equipTitle(t.id)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
                      isEquipped ? 'cursor-default' : 'cursor-pointer'
                    }`}
                    style={{
                      backgroundColor: isEquipped ? 'var(--kp-bg-subtle)' : 'var(--kp-accent)',
                      color: isEquipped ? 'var(--kp-accent)' : 'var(--kp-accent-contrast)',
                    }}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Equipped
                      </>
                    ) : (
                      'Equip Title'
                    )}
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Locked
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Companion Items & Collectibles */}
      <section aria-label="Companion items and collectibles" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-pink-500" aria-hidden="true" />
              Companion Items &amp; Collectibles ({unlockedRewards.unlockedItems.length}/{COMPANION_ITEMS.length})
            </h2>
            <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
              Equipped accessory: <strong style={{ color: 'var(--kp-text)' }}>{equippedItem?.name}</strong>
            </p>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl p-1 border" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }} role="group" aria-label="Collectible status filter">
            {[
              { id: 'all', label: 'All' },
              { id: 'owned', label: 'Earned' },
              { id: 'locked', label: 'Locked' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={itemStatusFilter === f.id}
                onClick={() => setItemStatusFilter(f.id)}
                className="min-h-9 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: itemStatusFilter === f.id ? 'var(--kp-bg-elevated)' : 'transparent',
                  color: itemStatusFilter === f.id ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Collectible category filter">
          {ITEM_CATEGORIES.map((cat) => {
            const active = itemCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setItemCategory(cat)}
                className="min-h-9 px-3 py-1 rounded-xl border text-xs font-bold cursor-pointer"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredItems.map((item) => {
            const owned = unlockedRewards.unlockedItems.includes(item.id);
            const isEquipped = equippedItem?.id === item.id;
            const itemArtId = resolveAvailableArt(
              `reward.${item.id}`,
              COMPANION_ITEM_STICKER_IDS[item.id]
            );
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${owned ? '' : 'opacity-75'}`}
                style={{
                  backgroundColor: 'var(--kp-bg-elevated)',
                  borderColor: isEquipped ? 'var(--kp-accent)' : 'var(--kp-border)',
                }}
              >
                <div className="flex items-start gap-3">
                  {showStickers && itemArtId && (
                    <Art
                      id={itemArtId}
                      decorative
                      style={{ height: 48, width: 48 }}
                      className="object-contain shrink-0 select-none"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold gap-2">
                      <span style={{ color: 'var(--kp-accent)' }}>{item.type}</span>
                      <span>{owned ? 'Owned' : 'Locked'}</span>
                    </div>
                    <div className="text-sm font-extrabold">{item.name}</div>
                    <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                      {item.description}
                    </p>
                    <div className="text-[11px] font-semibold pt-1" style={{ color: 'var(--kp-text-soft)' }}>
                      Requirement: {item.unlockCondition}
                    </div>
                  </div>
                </div>

                {owned ? (
                  <button
                    type="button"
                    disabled={isEquipped}
                    onClick={() => equipItem(item.id)}
                    className={`w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
                      isEquipped ? 'cursor-default' : 'cursor-pointer'
                    }`}
                    style={{
                      backgroundColor: isEquipped ? 'var(--kp-bg-subtle)' : 'var(--kp-accent)',
                      color: isEquipped ? 'var(--kp-accent)' : 'var(--kp-accent-contrast)',
                    }}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Equipped
                      </>
                    ) : (
                      'Equip Collectible'
                    )}
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Locked — keep progressing to unlock
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Unlocked Badges */}
      <section aria-label="Unlocked badges" className="space-y-3">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-400" aria-hidden="true" />
          Unlocked Badges ({unlockedBadges.length})
        </h2>
        {unlockedBadges.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            No badges unlocked yet. Complete tests, lessons, or stages to earn your first badge!
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {unlockedBadges.map((b) => (
              <span
                key={b.id}
                className="px-3 py-1.5 rounded-xl border text-xs font-bold"
                style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
              >
                {b.name} ({b.rarity})
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
