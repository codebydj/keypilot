import { History } from 'lucide-react';
import { APP_VERSION, VERSION_HISTORY } from '../../data/versionHistory';
import { Card, Badge } from '../ui';

export function VersionHistoryCard() {
  return (
    <Card as="section" className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
          <h2 className="text-sm font-bold">App Version &amp; Release History</h2>
        </div>
        <Badge color="var(--kp-accent)">v{APP_VERSION}</Badge>
      </div>

      <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
        Current build <strong>KeyPilot v{APP_VERSION}</strong> • {VERSION_HISTORY.length} recorded milestones. Scroll to view full changelog.
      </p>

      <div
        role="region"
        aria-label="KeyPilot version history"
        tabIndex={0}
        className="h-64 overflow-y-auto rounded-xl border p-3 sm:p-4 space-y-3 focus:outline-none focus:ring-2"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
          '--tw-ring-color': 'var(--kp-accent)',
        }}
      >
        {VERSION_HISTORY.map((entry, idx) => (
          <article
            key={entry.version}
            className="rounded-xl border p-3 space-y-2"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: idx === 0 ? 'var(--kp-accent)' : 'var(--kp-border)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold font-mono-typing" style={{ color: 'var(--kp-text)' }}>
                  v{entry.version}
                </span>
                <Badge color={idx === 0 ? 'var(--kp-success)' : 'var(--kp-accent)'}>
                  {entry.tag}
                </Badge>
              </div>
              <time
                dateTime={entry.date}
                className="text-[11px] font-semibold"
                style={{ color: 'var(--kp-text-soft)' }}
              >
                {entry.date}
              </time>
            </div>

            <h3 className="text-xs font-bold" style={{ color: 'var(--kp-text)' }}>
              {entry.title}
            </h3>

            <ul
              className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed"
              style={{ color: 'var(--kp-text-muted)' }}
            >
              {entry.changes.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </Card>
  );
}
