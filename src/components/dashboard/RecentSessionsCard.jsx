import { Clock, Zap } from 'lucide-react';
import { formatDuration } from '../../utils/typingMetrics';
import { CharacterDisplay } from '../companion/CharacterDisplay';
import { pickPipDialogue } from '../../data/companion/dialogue';

export function RecentSessionsCard({ sessions, onStartPractice }) {
  return (
    <section
      aria-label="Recent practice sessions"
      className="rounded-2xl border p-5 space-y-4"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold">Recent Practice Sessions</h2>
        <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
          {sessions.length} total
        </span>
      </div>

      {sessions.length === 0 ? (
        <div className="py-5 text-center space-y-3">
          <CharacterDisplay
            character="spot"
            expression="empty-sessions"
            size={104}
            framed={false}
            className="mx-auto"
          />
          <p className="text-sm font-semibold">No practice sessions recorded yet</p>
          <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--kp-text-muted)' }}>
            {pickPipDialogue('empty_sessions')}
          </p>
          <button
            type="button"
            onClick={onStartPractice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            Take First Test
          </button>
        </div>
      ) : (
        <ul className="divide-y" style={{ borderColor: 'var(--kp-border)' }}>
          {sessions.slice(0, 5).map((session) => (
            <li
              key={session.id}
              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              style={{ borderColor: 'var(--kp-border)' }}
            >
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">
                  {session.passageTitle || 'Quick Test'}
                </div>
                <div className="text-xs flex items-center gap-2 mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
                  <span>Mode: {session.mode || '30s'}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {formatDuration(session.durationSeconds || 0)}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-extrabold" style={{ color: 'var(--kp-accent)' }}>
                  {session.wpm} WPM
                </div>
                <div className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                  {session.accuracy}% acc
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
