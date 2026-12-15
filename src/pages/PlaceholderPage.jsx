import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';

export function PlaceholderPage({ title, phase, description }) {
  const navigate = useNavigate();

  return (
    <div
      className="rounded-2xl border p-8 text-center max-w-xl mx-auto mt-8 space-y-4"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-border)',
        boxShadow: 'var(--kp-shadow)',
      }}
    >
      <div
        className="w-12 h-12 rounded-2xl border mx-auto flex items-center justify-center"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
          color: 'var(--kp-accent)',
        }}
      >
        <Layers className="w-6 h-6" aria-hidden="true" />
      </div>
      <span
        className="inline-block text-xs font-bold px-3 py-1 rounded-full border"
        style={{
          backgroundColor: 'var(--kp-bg-subtle)',
          borderColor: 'var(--kp-border)',
          color: 'var(--kp-accent)',
        }}
      >
        Scheduled for {phase}
      </span>
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      <p className="text-sm leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
        {description}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Dashboard
        </button>
        <button
          type="button"
          onClick={() => navigate('/quick-test')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border-strong)',
            color: 'var(--kp-text)',
          }}
        >
          Go to Quick Test
        </button>
      </div>
    </div>
  );
}
