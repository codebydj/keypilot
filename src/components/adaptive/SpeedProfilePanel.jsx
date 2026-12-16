import { useState } from 'react';
import { Gauge, Play, Zap, Keyboard } from 'lucide-react';
import { VirtualKeyboard } from '../keyboard/VirtualKeyboard';
import { KeyboardLegend } from '../keyboard/KeyboardLegend';
import { Card, Badge } from '../ui';

export function SpeedProfilePanel({
  analysis,
  keyboardStats = {},
  timingStats = {},
  onDrillSlowBigrams,
  onDrillTrigrams,
  onDrillKey,
  defaultHeatmapType = 'speed',
}) {
  const [heatmapType, setHeatmapType] = useState(defaultHeatmapType); // 'accuracy' | 'speed'
  const [selectedInfo, setSelectedInfo] = useState(null);

  const slowestKeys = analysis?.slowestKeys || [];
  const slowestBigrams = analysis?.slowestBigrams || [];
  const slowBigrams = analysis?.slowBigrams || [];
  const slowestTrigrams = analysis?.slowestTrigrams || [];
  const difficultTrigrams = analysis?.difficultTrigrams || [];
  const baselineKeyMs = analysis?.baselineKeyLatencyMs || 180;

  const handleSelectKey = (keyObj, stat, timingStat) => {
    if (keyObj.isSpecial) return;
    setSelectedInfo({ keyObj, stat, timingStat });
  };

  return (
    <section aria-label="Speed profile and timing heatmap" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
            <Gauge className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
            Speed Profile &amp; Keyboard Heatmap
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            Toggle between key accuracy and reaction speed (ms). Keys and transitions require 10+ attempts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-1 rounded-xl p-1 border"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
            role="group"
            aria-label="Heatmap overlay mode"
          >
            <button
              type="button"
              onClick={() => setHeatmapType('accuracy')}
              aria-pressed={heatmapType === 'accuracy'}
              className="min-h-10 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: heatmapType === 'accuracy' ? 'var(--kp-bg-elevated)' : 'transparent',
                color: heatmapType === 'accuracy' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
              }}
            >
              Accuracy
            </button>
            <button
              type="button"
              onClick={() => setHeatmapType('speed')}
              aria-pressed={heatmapType === 'speed'}
              className="min-h-10 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: heatmapType === 'speed' ? 'var(--kp-bg-elevated)' : 'transparent',
                color: heatmapType === 'speed' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
              }}
            >
              Speed (ms)
            </button>
          </div>

          {onDrillSlowBigrams && (
            <button
              type="button"
              onClick={() =>
                onDrillSlowBigrams(
                  slowBigrams.length > 0
                    ? slowBigrams.slice(0, 5).map((b) => b.bigram)
                    : slowestBigrams.slice(0, 5).map((b) => b.bigram)
                )
              }
              className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Drill my slow bigrams
            </button>
          )}
        </div>
      </div>

      <KeyboardLegend mode={heatmapType === 'speed' ? 'speed-heatmap' : 'heatmap'} />

      <VirtualKeyboard
        heatmapMode
        heatmapType={heatmapType}
        keyboardStats={keyboardStats}
        timingStats={timingStats}
        baselineLatencyMs={baselineKeyMs}
        selectedKeyId={selectedInfo?.keyObj?.id || null}
        onSelectKey={handleSelectKey}
      />

      {selectedInfo && (
        <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <div className="text-sm font-extrabold">
              Key &quot;{selectedInfo.keyObj.label}&quot;
            </div>
            <div style={{ color: 'var(--kp-text-muted)' }}>
              Accuracy:{' '}
              <strong>
                {selectedInfo.stat ? `${selectedInfo.stat.accuracy}% (${selectedInfo.stat.total} attempts)` : 'No data'}
              </strong>{' '}
              • Latency:{' '}
              <strong>
                {selectedInfo.timingStat?.attempts
                  ? `${selectedInfo.timingStat.avgLatencyMs} ms avg (P90 ${selectedInfo.timingStat.p90LatencyMs} ms)`
                  : 'No timing data'}
              </strong>
            </div>
          </div>
          {onDrillKey && (
            <button
              type="button"
              onClick={() =>
                onDrillKey({
                  key: selectedInfo.keyObj.key,
                  accuracy: selectedInfo.stat?.accuracy ?? 80,
                })
              }
              className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Train &quot;{selectedInfo.keyObj.label}&quot;
            </button>
          )}
        </Card>
      )}

      {/* Slowest Keys & Slowest Bigrams Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Keyboard className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              Slowest Keys (min. 10 attempts)
            </h3>
            {baselineKeyMs > 0 && (
              <span className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                Avg: {baselineKeyMs} ms
              </span>
            )}
          </div>

          {slowestKeys.length === 0 ? (
            <p className="text-xs py-4" style={{ color: 'var(--kp-text-muted)' }}>
              Complete a few sessions so keys reach 10 timed keystrokes for speed profiling.
            </p>
          ) : (
            <div className="space-y-2">
              {slowestKeys.map((k) => (
                <div
                  key={k.key}
                  className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg border flex items-center justify-center font-mono-typing font-extrabold shrink-0"
                      style={{
                        backgroundColor: 'var(--kp-bg-elevated)',
                        borderColor: 'var(--kp-border)',
                        color: 'var(--kp-accent)',
                      }}
                    >
                      {k.key.toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold flex flex-wrap items-center gap-1.5">
                        <span>{k.avgLatencyMs} ms avg</span>
                        {k.isSlowKey && <Badge color="var(--kp-warn)">Slow</Badge>}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
                        P90: {k.p90LatencyMs} ms • Acc: {k.accuracy}% ({k.timingAttempts} hits)
                      </div>
                    </div>
                  </div>
                  {onDrillKey && (
                    <button
                      type="button"
                      onClick={() => onDrillKey(k)}
                      className="min-h-10 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer shrink-0"
                      style={{
                        backgroundColor: 'var(--kp-bg-elevated)',
                        borderColor: 'var(--kp-border)',
                        color: 'var(--kp-accent)',
                      }}
                    >
                      Drill
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Zap className="w-4 h-4" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
              Slowest Bigram Transitions
            </h3>
            {analysis?.baselineBigramLatencyMs > 0 && (
              <span className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                Avg: {analysis.baselineBigramLatencyMs} ms
              </span>
            )}
          </div>

          {slowestBigrams.length === 0 ? (
            <p className="text-xs py-4" style={{ color: 'var(--kp-text-muted)' }}>
              Type more passages so consecutive key pairs reach 10+ transitions.
            </p>
          ) : (
            <div className="space-y-2">
              {slowestBigrams.map((bg) => (
                <div
                  key={bg.bigram}
                  className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="px-2.5 py-1 rounded-lg border font-mono-typing font-extrabold shrink-0"
                      style={{
                        backgroundColor: 'var(--kp-bg-elevated)',
                        borderColor: 'var(--kp-border)',
                        color: 'var(--kp-accent)',
                      }}
                    >
                      {bg.display}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold flex flex-wrap items-center gap-1.5">
                        <span>{bg.avgLatencyMs} ms</span>
                        {bg.slowerPct > 0 && (
                          <span className="text-[11px] font-bold" style={{ color: 'var(--kp-warn)' }}>
                            +{bg.slowerPct}% vs avg
                          </span>
                        )}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
                        {bg.attempts} transitions • {bg.errors} errors
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Difficult Trigrams */}
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Zap className="w-4 h-4" style={{ color: 'var(--kp-warn)' }} aria-hidden="true" />
            Difficult 3-Key Clusters (Trigrams, min. 10 attempts)
          </h3>
          {onDrillTrigrams && (difficultTrigrams.length > 0 || slowestTrigrams.length > 0) && (
            <button
              type="button"
              onClick={() =>
                onDrillTrigrams(
                  (difficultTrigrams.length > 0 ? difficultTrigrams : slowestTrigrams)
                    .slice(0, 4)
                    .map((t) => t.trigram)
                )
              }
              className="min-h-10 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              Drill Trigrams
            </button>
          )}
        </div>

        {slowestTrigrams.length === 0 ? (
          <p className="text-xs py-2" style={{ color: 'var(--kp-text-muted)' }}>
            Keep typing lessons or passages to collect 10+ samples per 3-key sequence.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {slowestTrigrams.slice(0, 6).map((tg) => (
              <div
                key={tg.trigram}
                className="rounded-xl border px-3 py-2 flex items-center justify-between gap-2 text-xs"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
              >
                <span className="font-mono-typing font-extrabold" style={{ color: 'var(--kp-accent)' }}>
                  {tg.display}
                </span>
                <div className="text-right text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
                  <div>{tg.errorRate}% err • {tg.avgLatencyMs} ms</div>
                  <div style={{ color: 'var(--kp-text-soft)' }}>{tg.attempts} tries</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
