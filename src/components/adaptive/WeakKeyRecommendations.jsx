import { Sparkles, ArrowRight } from 'lucide-react';

export function WeakKeyRecommendations({ recommendations, onAction }) {
  return (
    <section
      aria-label="Personalized recommendations"
      className="rounded-2xl border p-5 space-y-3"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-pink-500" aria-hidden="true" />
        <h2 className="text-base font-bold">Personalized Recommendations</h2>
      </div>

      <ul className="space-y-2.5">
        {recommendations.map((rec) => (
          <li
            key={rec.id}
            className="rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
            }}
          >
            <span className="text-xs sm:text-sm font-medium">{rec.text}</span>
            <button
              type="button"
              onClick={() => onAction(rec)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              {rec.actionType === 'quick-test' ? 'Start Quick Test' : 'Train Now'}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
