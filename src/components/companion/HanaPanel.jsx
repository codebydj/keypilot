import { memo, useState, useEffect, useCallback } from 'react';
import { MessageCircle, RefreshCw } from 'lucide-react';
import { CharacterDisplay } from './CharacterDisplay';
import { Card, Badge } from '../ui';
import {
  EXPRESSION_LABELS,
  resolveHanaSituation,
  pickDialogueLine,
} from '../../data/companion/dialogue';

export const HanaPanelCompact = memo(function HanaPanelCompact({
  expression = 'focused',
  message = 'Keep your eyes on the passage and stay smooth!',
}) {
  const label = EXPRESSION_LABELS[expression] || EXPRESSION_LABELS.focused;
  return (
    <Card className="px-3.5 py-2.5 flex items-center gap-3">
      <CharacterDisplay
        character="hana"
        expression={expression}
        size={64}
        variant="thumb"
        decorative
        framed={false}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold">Hana</span>
          <Badge>{label}</Badge>
        </div>
        <p className="text-xs truncate mt-0.5 font-medium" style={{ color: 'var(--kp-text-muted)' }}>
          {message}
        </p>
      </div>
    </Card>
  );
});

export function HanaPanel({
  companionMood,
  stats = {},
  variant = 'full',
}) {
  const expression = resolveHanaSituation({
    mood: companionMood?.mood,
    latestWpm: stats.latestWpm,
    avgAccuracy: stats.avgAccuracy,
  });

  const [speech, setSpeech] = useState(() =>
    companionMood?.message ||
    pickDialogueLine(expression, {
      latestWpm: stats.latestWpm || 0,
      bestWpm: stats.bestWpm || 0,
      avgAccuracy: stats.avgAccuracy || 0,
      streakDays: stats.streakDays || 0,
    })
  );

  // React to major mood/event updates from GamificationContext
  useEffect(() => {
    if (companionMood?.message) {
      setSpeech(companionMood.message);
    }
  }, [companionMood]);

  const handleNextLine = useCallback(() => {
    setSpeech((prev) =>
      pickDialogueLine(
        expression,
        {
          latestWpm: stats.latestWpm || 0,
          bestWpm: stats.bestWpm || 0,
          avgAccuracy: stats.avgAccuracy || 0,
          streakDays: stats.streakDays || 0,
        },
        prev
      )
    );
  }, [expression, stats.latestWpm, stats.bestWpm, stats.avgAccuracy, stats.streakDays]);

  if (variant === 'compact') {
    return <HanaPanelCompact expression={expression} message={speech} />;
  }

  const label = EXPRESSION_LABELS[expression] || EXPRESSION_LABELS.idle;

  return (
    <Card className="p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4">
      <div className="shrink-0 flex flex-col items-center">
        <CharacterDisplay
          character="hana"
          expression={expression}
          size={136}
          variant="main"
          alt={`Hana companion showing ${expression} expression`}
        />
      </div>

      <div className="min-w-0 flex-1 space-y-2.5 w-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold">Hana • Pilot Companion</span>
            <Badge>{label}</Badge>
          </div>
          <button
            type="button"
            onClick={handleNextLine}
            aria-label="Next companion message"
            className="min-h-9 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text-muted)',
            }}
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            Chat
          </button>
        </div>

        {/* Speech Bubble */}
        <div
          className="rounded-2xl border-2 px-4 py-3 relative"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border-strong)',
          }}
        >
          <div className="flex items-start gap-2">
            <MessageCircle
              className="w-4 h-4 shrink-0 mt-0.5"
              style={{ color: 'var(--kp-accent)' }}
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm font-semibold leading-relaxed" style={{ color: 'var(--kp-text)' }}>
              “{speech}”
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
