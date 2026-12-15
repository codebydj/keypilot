import { Keyboard, Hash, Sparkles, ArrowUp, ArrowDown, Layers } from 'lucide-react';

const CATEGORY_ICONS = {
  'home-row': Keyboard,
  'top-row': ArrowUp,
  'bottom-row': ArrowDown,
  'number-row': Hash,
  symbols: Sparkles,
  'mixed-practice': Layers,
};

export function CategoryCard({ category, completedCount, totalCount, isSelected, onSelect }) {
  const Icon = CATEGORY_ICONS[category.id] || Keyboard;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(category.id)}
      aria-pressed={isSelected}
      className={`text-left rounded-2xl border p-5 transition-all cursor-pointer bg-gradient-to-br ${category.accent}`}
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: isSelected ? 'var(--kp-accent)' : 'var(--kp-border)',
        boxShadow: isSelected ? '0 0 0 2px var(--kp-accent), var(--kp-shadow)' : 'var(--kp-shadow)',
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className="p-2.5 rounded-xl border"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-accent)',
          }}
        >
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
        <span
          className="text-xs font-bold px-2.5 py-0.5 rounded-full border"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          {completedCount} / {totalCount}
        </span>
      </div>

      <h3 className="text-base font-extrabold mt-3">{category.title}</h3>
      <p className="text-xs font-mono-typing mt-1 truncate" style={{ color: 'var(--kp-accent)' }}>
        {category.keysPreview}
      </p>
      <p className="text-xs mt-1.5 line-clamp-2" style={{ color: 'var(--kp-text-muted)' }}>
        {category.description}
      </p>

      <div className="mt-4 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span style={{ color: 'var(--kp-text-soft)' }}>Progress</span>
          <span style={{ color: 'var(--kp-accent)' }}>{pct}%</span>
        </div>
        <progress
          className="kp-progress"
          value={pct}
          max={100}
          aria-label={`${category.title} completion progress`}
        />
      </div>
    </button>
  );
}
