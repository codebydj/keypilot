import { motion } from 'framer-motion';
import { RotateCcw, ArrowRight, BookOpen, Trophy } from 'lucide-react';
import { formatDuration } from '../../utils/typingMetrics';

export function LessonResults({
  lesson,
  result,
  previousBest,
  nextLesson,
  onRetry,
  onNextLesson,
  onBackToLessons,
}) {
  const stats = [
    { label: 'Final WPM', value: `${result.wpm}`, highlight: true },
    { label: 'Accuracy', value: `${result.accuracy}%` },
    { label: 'Correct Keystrokes', value: `${result.correctKeystrokes}` },
    { label: 'Incorrect Attempts', value: `${result.incorrectKeystrokes}` },
    { label: 'Completion Time', value: formatDuration(result.elapsedSeconds) },
    { label: 'CPM', value: `${result.cpm}` },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      aria-label="Lesson completion results"
      className="rounded-2xl border p-6 sm:p-7 space-y-6"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
            Lesson Completed
          </span>
          <h2 className="text-2xl font-extrabold mt-0.5">{lesson.title}</h2>
        </div>

        {previousBest && previousBest.bestWpm > 0 && (
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-accent)',
            }}
          >
            <Trophy className="w-4 h-4 text-pink-500" aria-hidden="true" />
            <span>
              Previous Best: {previousBest.bestWpm} WPM ({previousBest.bestAccuracy}%)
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

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border-strong)',
            color: 'var(--kp-text)',
          }}
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Retry Lesson
        </button>

        {nextLesson && (
          <button
            type="button"
            onClick={() => onNextLesson(nextLesson.id)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            Next Lesson: {nextLesson.title}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={onBackToLessons}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer"
          style={{
            backgroundColor: 'transparent',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          Return to Lessons
        </button>
      </div>
    </motion.section>
  );
}
