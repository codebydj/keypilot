import { useState } from 'react';
import { Trash2, Info } from 'lucide-react';
import { useKeyboardStats } from '../../hooks/useKeyboardStats';
import { VirtualKeyboard } from './VirtualKeyboard';
import { KeyboardLegend } from './KeyboardLegend';

const ROW_FILTERS = [
  { id: 'all', label: 'All Keys' },
  { id: 'home', label: 'Home Row' },
  { id: 'top', label: 'Top Row' },
  { id: 'bottom', label: 'Bottom Row' },
  { id: 'number', label: 'Number Row' },
  { id: 'symbols', label: 'Symbols' },
];

export function KeyboardHeatmap() {
  const [rowFilter, setRowFilter] = useState('all');
  const [selectedKeyInfo, setSelectedKeyInfo] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const { keyboardStats, filteredEntries, totals, resetKeyboardStats } =
    useKeyboardStats(rowFilter);

  const handleSelectKey = (keyObj, stat) => {
    if (keyObj.isSpecial) return;
    setSelectedKeyInfo({ keyObj, stat });
  };

  const handleConfirmReset = () => {
    resetKeyboardStats();
    setSelectedKeyInfo(null);
    setConfirmReset(false);
  };

  return (
    <div className="space-y-5">
      {/* Summary & Reset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
          <span>
            Keys tracked: <strong style={{ color: 'var(--kp-text)' }}>{totals.practicedKeysCount}</strong>
          </span>
          <span>
            Total attempts: <strong style={{ color: 'var(--kp-text)' }}>{totals.totalAttempts}</strong>
          </span>
          <span>
            Overall accuracy:{' '}
            <strong style={{ color: 'var(--kp-accent)' }}>
              {totals.totalAttempts > 0 ? `${totals.overallAccuracy}%` : '—'}
            </strong>
          </span>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
            Reset Keyboard Stats
          </button>
        ) : (
          <div className="inline-flex items-center gap-2">
            <span className="text-xs font-semibold text-rose-500">Clear key stats only?</span>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-3 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer"
              style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>

      {/* Row Filter */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
        }}
        role="group"
        aria-label="Heatmap row filter"
      >
        {ROW_FILTERS.map((f) => {
          const active = rowFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setRowFilter(f.id)}
              aria-pressed={active}
              className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--kp-bg-elevated)' : 'transparent',
                color: active ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <KeyboardLegend mode="heatmap" />

      <VirtualKeyboard
        heatmapMode
        keyboardStats={keyboardStats}
        selectedKeyId={selectedKeyInfo?.keyObj?.id || null}
        onSelectKey={handleSelectKey}
      />

      {/* Selected Key Details or Empty State */}
      {selectedKeyInfo ? (
        <div
          className="rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl border flex items-center justify-center font-mono-typing text-lg font-extrabold"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border-strong)',
                color: 'var(--kp-accent)',
              }}
            >
              {selectedKeyInfo.keyObj.label}
            </div>
            <div>
              <div className="text-sm font-extrabold">
                Key "{selectedKeyInfo.keyObj.label}" Statistics
              </div>
              <div className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                {selectedKeyInfo.stat?.lastPracticedAt
                  ? `Last practiced: ${new Date(selectedKeyInfo.stat.lastPracticedAt).toLocaleString()}`
                  : 'No recorded attempts yet'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <div>
              <div style={{ color: 'var(--kp-text-soft)' }}>Attempts</div>
              <div className="text-base font-extrabold">{selectedKeyInfo.stat?.total || 0}</div>
            </div>
            <div>
              <div style={{ color: 'var(--kp-text-soft)' }}>Correct</div>
              <div className="text-base font-extrabold text-emerald-500">
                {selectedKeyInfo.stat?.correct || 0}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--kp-text-soft)' }}>Incorrect</div>
              <div className="text-base font-extrabold text-rose-500">
                {selectedKeyInfo.stat?.incorrect || 0}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--kp-text-soft)' }}>Accuracy</div>
              <div className="text-base font-extrabold" style={{ color: 'var(--kp-accent)' }}>
                {selectedKeyInfo.stat ? `${selectedKeyInfo.stat.accuracy}%` : '—'}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="rounded-2xl border p-4 flex items-center gap-2.5 text-xs"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <Info className="w-4 h-4 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
          <span>
            {totals.totalAttempts === 0
              ? 'Complete a Quick Test, Lesson, or Keyboard Practice drill to populate your accuracy heatmap. Click any key to inspect its stats.'
              : 'Click any key on the keyboard above to inspect its total attempts, errors, and accuracy.'}
          </span>
        </div>
      )}

      {/* Filtered Key Breakdown Table (only when data exists) */}
      {filteredEntries.length > 0 && (
        <div
          className="rounded-2xl border p-4 space-y-2"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
          }}
        >
          <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
            Lowest Accuracy Keys in Filter
          </h3>
          <div className="flex flex-wrap gap-2">
            {[...filteredEntries]
              .sort((a, b) => a.accuracy - b.accuracy || b.incorrect - a.incorrect)
              .slice(0, 10)
              .map((entry) => (
                <div
                  key={entry.key}
                  className="px-3 py-1.5 rounded-xl border text-xs font-mono-typing flex items-center gap-2"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                  }}
                >
                  <span className="font-extrabold">
                    {entry.key === ' ' ? 'Space' : entry.key}
                  </span>
                  <span style={{ color: 'var(--kp-accent)' }}>{entry.accuracy}%</span>
                  <span className="opacity-65">({entry.incorrect} err)</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
