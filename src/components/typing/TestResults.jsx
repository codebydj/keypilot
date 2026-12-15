import { motion } from 'framer-motion';
import { RotateCcw, Shuffle, LayoutDashboard, TrendingUp, TrendingDown } from 'lucide-react';
import { formatDuration } from '../../utils/typingMetrics';

export function TestResults({
  result,
  previousAvgWpm,
  onRetry,
  onNewTest,
  onDashboard,
}) {
  const hasPrevious = typeof previousAvgWpm === 'number' && previousAvgWpm > 0;
  const wpmDelta = hasPrevious ? result.wpm - previousAvgWpm : null;

  const stats = [
    { label: 'Final WPM', value: `${result.wpm}`, highlight: true },
    { label: 'Accuracy', value: `${result.accuracy}%` },
    { label: 'Correct Chars', value: `${result.correctChars}` },
    { label: 'Incorrect Attempts', value: `${result.incorrectKeystrokes}` },
    { label: 'Time Taken', value: formatDuration(result.elapsedSeconds) },
    { label: 'CPM', value: `${result.cpm}` },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      aria-label="Test results"
      className="rounded-2xl border p-6 sm:p-7 space-y-6"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: 'var(--kp-accent)' }}
          >
            Session Complete
          </span>
          <h2 className="text-2xl font-extrabold mt-0.5">Great Flight!</h2>
        </div>

        {wpmDelta !== null && (
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: wpmDelta >= 0 ? 'var(--kp-success)' : 'var(--kp-danger)',
            }}
          >
            {wpmDelta >= 0 ? (
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <TrendingDown className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {wpmDelta >= 0 ? `+${wpmDelta}` : wpmDelta} WPM vs previous avg ({previousAvgWpm})
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
            }}
          >
            <div className="text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              {item.label}
            </div>
            <div
              className="text-2xl font-extrabold mt-1"
              style={{ color: item.highlight ? 'var(--kp-accent)' : 'var(--kp-text)' }}
            >
              {item.value}
            </div>
          </div>
        ))}
      </div>

      <div className="text-xs flex flex-wrap gap-4" style={{ color: 'var(--kp-text-muted)' }}>
        <span>Total keystrokes: {result.totalKeystrokes}</span>
        <span>Correct keystrokes: {result.correctKeystrokes}</span>
        <span>Error rate: {result.errorPercentage}%</span>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Retry Passage
        </button>

        <button
          type="button"
          onClick={onNewTest}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border-strong)',
            color: 'var(--kp-text)',
          }}
        >
          <Shuffle className="w-4 h-4" aria-hidden="true" />
          New Test
        </button>

        <button
          type="button"
          onClick={onDashboard}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer"
          style={{
            backgroundColor: 'transparent',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
          Return to Dashboard
        </button>
      </div>
    </motion.section>
  );
}
