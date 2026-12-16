import { useState, useMemo } from 'react';
import { Calendar, Sparkles, CheckCircle2, History } from 'lucide-react';
import {
  MONTHLY_CATEGORIES,
  getBadgesForMonth,
  getMonthTheme,
} from '../../data/achievements/monthlyBadgeDefinitions';
import { getSeasonForMonth, parseMonthKey } from '../../utils/gamification/monthlyBadgeEngine';
import { RARITY_CONFIG } from '../../data/achievements/badges';
import { Card, Badge } from '../ui';
import { MonthlyBadgeEmblem } from './MonthlyBadgeEmblem';

const TIER_FILTERS = ['All', 'Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];

export function MonthlyBadgesSection({ monthlyStatus, monthlyBadgesState }) {
  const [category, setCategory] = useState('All');
  const [rarityFilter, setRarityFilter] = useState('All');
  const [selectedHistoryKey, setSelectedHistoryKey] = useState(null);

  const historyKeys = useMemo(() => {
    const keys = Object.keys(monthlyBadgesState?.earnedByMonth || {})
      .filter((k) => k !== monthlyStatus?.monthKey)
      .sort()
      .reverse();
    return keys;
  }, [monthlyBadgesState, monthlyStatus?.monthKey]);

  const activeBadges = useMemo(() => {
    const list = monthlyStatus?.badges || [];
    return list.filter((b) => {
      if (category !== 'All' && b.category !== category) return false;
      if (rarityFilter !== 'All' && b.rarity !== rarityFilter) return false;
      return true;
    });
  }, [monthlyStatus?.badges, category, rarityFilter]);

  const viewingHistory = Boolean(selectedHistoryKey);
  const historyMeta = viewingHistory ? parseMonthKey(selectedHistoryKey) : null;
  const historyTheme = viewingHistory ? getMonthTheme(historyMeta.month) : null;
  const historyEarnedMap = viewingHistory
    ? monthlyBadgesState?.earnedByMonth?.[selectedHistoryKey] || {}
    : {};
  const historyBadges = viewingHistory
    ? getBadgesForMonth(historyMeta.month)
        .map((b) => ({
          ...b,
          unlocked: Boolean(historyEarnedMap[b.id]),
          unlockedAt: historyEarnedMap[b.id]?.unlockedAt || null,
          progressPct: historyEarnedMap[b.id] ? 100 : 0,
          currentValue: historyEarnedMap[b.id] ? b.target : 0,
        }))
        .filter((b) => {
          if (category !== 'All' && b.category !== category) return false;
          if (rarityFilter !== 'All' && b.rarity !== rarityFilter) return false;
          return true;
        })
    : [];

  const displayBadges = viewingHistory ? historyBadges : activeBadges;
  const earnedCount = viewingHistory
    ? historyBadges.filter((b) => b.unlocked).length
    : monthlyStatus?.earnedCount || 0;
  const totalCount = viewingHistory ? historyBadges.length : monthlyStatus?.totalCount || 10;
  const pct = totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Monthly Overview Banner */}
      <Card
        as="section"
        aria-label="Monthly badge collection overview"
        className="p-5 space-y-3"
        style={{ borderColor: monthlyStatus?.monthTheme?.accentVar || 'var(--kp-accent)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MonthlyBadgeEmblem
              shape={viewingHistory ? historyTheme.shape : monthlyStatus?.monthTheme?.shape}
              accentVar={viewingHistory ? historyTheme.accentVar : monthlyStatus?.monthTheme?.accentVar}
              unlocked
              size={50}
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-extrabold">
                  {viewingHistory
                    ? `${historyTheme.name} ${historyMeta.year} • ${historyTheme.themeTitle}`
                    : `${monthlyStatus?.monthTheme?.name} ${monthlyStatus?.year} • ${monthlyStatus?.monthTheme?.themeTitle}`}
                </h2>
                <Badge color="var(--kp-accent)">
                  <Sparkles className="w-3 h-3 mr-1" aria-hidden="true" />
                  {earnedCount} / {totalCount} Earned
                </Badge>
                <Badge>
                  {viewingHistory
                    ? `${getSeasonForMonth(historyMeta.month)} Season`
                    : `${monthlyStatus?.season || getSeasonForMonth(monthlyStatus?.month)} Season`}
                </Badge>
                {typeof monthlyStatus?.lifetimeEarnedCount === 'number' && (
                  <span className="text-[11px] font-bold" style={{ color: 'var(--kp-text-muted)' }}>
                    Lifetime: {monthlyStatus.lifetimeEarnedCount} / 120
                  </span>
                )}
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
                {viewingHistory
                  ? 'Archived monthly badge collection — earned badges are preserved permanently.'
                  : `${Math.max(0, totalCount - earnedCount)} challenges remaining this month. Resets automatically next month.`}
              </p>
            </div>
          </div>

          {historyKeys.length > 0 && (
            <label className="inline-flex items-center gap-2 text-xs font-bold">
              <History className="w-3.5 h-3.5" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              <select
                aria-label="Inspect monthly badge history"
                value={selectedHistoryKey || ''}
                onChange={(e) => setSelectedHistoryKey(e.target.value || null)}
                className="min-h-10 rounded-xl border px-2.5 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text)',
                }}
              >
                <option value="">Current Month ({monthlyStatus?.monthKey})</option>
                {historyKeys.map((k) => (
                  <option key={k} value={k}>
                    Archive: {k}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span style={{ color: 'var(--kp-text-muted)' }}>Monthly Collection Progress</span>
            <span style={{ color: 'var(--kp-accent)' }}>{pct}%</span>
          </div>
          <div
            className="h-2.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--kp-bg-subtle)' }}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Monthly badge progress"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct}%`, backgroundColor: 'var(--kp-accent)' }}
            />
          </div>
        </div>
      </Card>

      {/* Category & Difficulty Tier Filters */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Monthly badge category filter">
          {MONTHLY_CATEGORIES.map((cat) => {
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

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Monthly badge rarity filter">
          {TIER_FILTERS.map((tier) => {
            const active = rarityFilter === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setRarityFilter(tier)}
                aria-pressed={active}
                className="min-h-9 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--kp-bg-elevated)' : 'var(--kp-bg-subtle)',
                  borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                  color: active ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                }}
              >
                {tier === 'All' ? 'All Tiers' : tier}
              </button>
            );
          })}
        </div>
      </div>

      {/* Monthly Badge Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {displayBadges.map((b) => {
          const isMystery = b.hidden && !b.unlocked;
          const rarity = RARITY_CONFIG[b.rarity] || RARITY_CONFIG.Common;
          return (
            <Card
              key={b.id}
              className={`p-4 flex flex-col justify-between gap-3 ${
                b.unlocked ? '' : 'opacity-80'
              }`}
              style={{
                borderColor: b.unlocked ? rarity.color : 'var(--kp-border)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <MonthlyBadgeEmblem
                    shape={b.shape}
                    accentVar={b.accentVar}
                    unlocked={b.unlocked}
                    hidden={b.hidden}
                    size={44}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-sm font-extrabold leading-snug">
                      {isMystery ? '??? Mystery Challenge' : b.name}
                    </h3>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                      {isMystery
                        ? b.clue || 'Complete a hidden monthly feat to reveal this badge.'
                        : b.description}
                    </p>
                  </div>
                </div>
                <span
                  className="text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0"
                  style={{ backgroundColor: rarity.bg, color: rarity.color }}
                >
                  {isMystery ? 'Mystery' : b.rarity}
                </span>
              </div>

              <div className="space-y-1.5 pt-1 border-t" style={{ borderColor: 'var(--kp-border)' }}>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span style={{ color: 'var(--kp-accent)' }}>+{b.xp} XP</span>
                  {b.unlocked ? (
                    <span className="inline-flex items-center gap-1" style={{ color: 'var(--kp-success)' }}>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Earned {b.unlockedAt ? new Date(b.unlockedAt).toLocaleDateString() : ''}
                    </span>
                  ) : (
                    <span style={{ color: 'var(--kp-text-soft)' }}>
                      {isMystery ? 'Hidden progress' : `${b.currentValue} / ${b.target}`}
                    </span>
                  )}
                </div>

                {!isMystery && (
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--kp-bg-subtle)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${b.progressPct}%`,
                        backgroundColor: b.unlocked ? 'var(--kp-success)' : 'var(--kp-accent)',
                      }}
                    />
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
