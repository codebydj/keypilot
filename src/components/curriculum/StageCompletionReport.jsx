import { useState, useEffect, useRef } from 'react';
import {
  Star,
  Clock,
  Gauge,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Target,
  FastForward,
} from 'lucide-react';
import { formatDuration } from '../../utils/typingMetrics';
import { AnimeMascot } from '../common/AnimeMascot';
import { Card, Badge } from '../ui';

export function StageCompletionReport({
  stageTitle,
  stageNumber,
  metrics,
  evaluation,
  xpPreview = null,
  isPersonalBest = false,
  requiredAccuracy,
  recommendedWpm,
  hasNextStage,
  onNextStage,
  onRetry,
  onBackToCurriculum,
  onPracticeWeakKeys,
}) {
  const { passed, metAccuracy, metSpeed, stars, score, message } = evaluation;
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const resultsRef = useRef(null);
  const dialogueTextRef = useRef(null);
  const timerRef = useRef(null);

  const hanaExpression = !passed
    ? 'worried'
    : stars >= 4
    ? 'celebrate'
    : stars >= 2
    ? 'cheer'
    : 'idle';

  const vnDialogue = passed
    ? `${message} You clocked ${metrics.wpm} WPM at ${metrics.accuracy}% accuracy on Stage ${stageNumber}.`
    : `${message} You reached ${metrics.wpm} WPM and ${metrics.accuracy}% accuracy—let’s tune up and conquer Stage ${stageNumber}!`;

  const [isDialogueDone, setIsDialogueDone] = useState(() => Boolean(prefersReducedMotion));

  const finishDialogue = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (dialogueTextRef.current) {
      dialogueTextRef.current.textContent = `“${vnDialogue}”`;
    }
    setIsDialogueDone(true);
  };

  useEffect(() => {
    if (prefersReducedMotion) {
      if (dialogueTextRef.current) {
        dialogueTextRef.current.textContent = `“${vnDialogue}”`;
      }
      setIsDialogueDone(true);
      return undefined;
    }

    setIsDialogueDone(false);
    let idx = 0;
    const step = Math.max(6, Math.ceil(vnDialogue.length / 12)); // ~540ms reveal with minimal reflows
    if (dialogueTextRef.current) {
      dialogueTextRef.current.textContent = '“';
    }
    timerRef.current = setInterval(() => {
      idx = Math.min(vnDialogue.length, idx + step);
      if (dialogueTextRef.current) {
        dialogueTextRef.current.textContent = `“${vnDialogue.slice(0, idx)}${idx >= vnDialogue.length ? '”' : ''}`;
      }
      if (idx >= vnDialogue.length) {
        clearInterval(timerRef.current);
        timerRef.current = null;
        setIsDialogueDone(true);
      }
    }, 45);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [vnDialogue, prefersReducedMotion]);

  const skipToResults = () => {
    finishDialogue();
    resultsRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Enter' && !isDialogueDone) {
        e.preventDefault();
        finishDialogue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDialogueDone]);

  return (
    <section
      aria-label="Stage completion report"
      className={`${prefersReducedMotion ? '' : 'kp-enter-up '}space-y-5 max-w-3xl mx-auto`}
    >
      {/* Visual-Novel Dialogue Scene */}
      <Card className="p-4 sm:p-6 space-y-3" style={{ background: 'var(--kp-hero-gradient)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Hana • Flight Instructor</Badge>
            {stageNumber && (
              <span className="text-xs font-extrabold" style={{ color: 'var(--kp-text-muted)' }}>
                Stage {stageNumber}: {stageTitle}
              </span>
            )}
            {xpPreview?.xpAmount > 0 && (
              <Badge color="var(--kp-success)">+{xpPreview.xpAmount} XP</Badge>
            )}
            {isPersonalBest && (
              <Badge color="var(--kp-accent-pink)">New Best</Badge>
            )}
          </div>
          {!isDialogueDone && (
            <button
              type="button"
              onClick={skipToResults}
              className="min-h-9 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border-strong)',
                color: 'var(--kp-accent)',
              }}
            >
              <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
              Skip to Results
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4">
          <div className="shrink-0">
            <AnimeMascot size={92} expression={hanaExpression} />
          </div>

          <button
            type="button"
            onClick={finishDialogue}
            className="w-full text-left rounded-2xl border-2 p-4 cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border-strong)',
            }}
            aria-label={isDialogueDone ? 'Dialogue complete' : 'Click or press Enter to reveal dialogue'}
          >
            <p className="text-sm sm:text-base font-bold leading-relaxed min-h-[3.25rem]">
              <span ref={dialogueTextRef}>“{prefersReducedMotion ? `${vnDialogue}”` : ''}</span>
              {!isDialogueDone && (
                <span className="inline-block w-1.5 h-4 ml-1 align-middle kp-caret" aria-hidden="true" />
              )}
            </p>
            <div className="text-[11px] font-semibold mt-1.5" style={{ color: 'var(--kp-text-soft)' }}>
              {isDialogueDone ? 'Flight debrief complete' : 'Click, tap, or press Enter to skip text'}
            </div>
          </button>
        </div>
      </Card>

      {/* Score & Performance Results Card */}
      <Card ref={resultsRef} className="p-6 sm:p-7 space-y-6 text-center">
        {/* 5 Animated Stars (CSS transform & opacity only) */}
        <div className="flex items-center justify-center gap-2" aria-label={`Earned ${stars} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => {
            const earned = n <= stars;
            return (
              <div
                key={n}
                className={prefersReducedMotion ? '' : 'kp-star-pop'}
                style={prefersReducedMotion ? undefined : { animationDelay: `${n * 55}ms` }}
              >
                <Star
                  className={`w-9 h-9 sm:w-11 sm:h-11 ${
                    earned ? 'text-amber-400 fill-amber-400' : 'opacity-20'
                  }`}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>

        {/* Prominent Score */}
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--kp-text-soft)' }}>
            Score
          </div>
          <div className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">
            {score.toLocaleString()}
          </div>
        </div>

        {/* Three Highlight Performance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <div
            className="rounded-2xl border p-4 space-y-1"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              <span>Duration</span>
              <Clock className="w-4 h-4 text-blue-500" aria-hidden="true" />
            </div>
            <div className="text-2xl font-extrabold font-mono-typing">
              {formatDuration(metrics.elapsedSeconds)}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
              Completed run time
            </div>
          </div>

          <div
            className="rounded-2xl border p-4 space-y-1"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              <span>Speed</span>
              <Gauge className="w-4 h-4 text-purple-500" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold font-mono-typing">{metrics.wpm} WPM</span>
              {metSpeed && <CheckCircle2 className="w-4 h-4 text-emerald-500" aria-label="Speed target met" />}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
              Target: {recommendedWpm} WPM
            </div>
          </div>

          <div
            className="rounded-2xl border p-4 space-y-1"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
              <span>Accuracy</span>
              <CheckCircle2
                className={`w-4 h-4 ${metAccuracy ? 'text-emerald-500' : 'text-rose-500'}`}
                aria-hidden="true"
              />
            </div>
            <div className="text-2xl font-extrabold font-mono-typing">{metrics.accuracy}%</div>
            <div className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
              Required: {requiredAccuracy}%
            </div>
          </div>
        </div>

        {/* Additional Details */}
        <div
          className="rounded-2xl border p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-left"
          style={{ borderColor: 'var(--kp-border)' }}
        >
          <div>
            <span style={{ color: 'var(--kp-text-soft)' }}>Correct Keystrokes</span>
            <div className="font-extrabold text-sm mt-0.5">{metrics.correctKeystrokes}</div>
          </div>
          <div>
            <span style={{ color: 'var(--kp-text-soft)' }}>Incorrect Attempts</span>
            <div className="font-extrabold text-sm mt-0.5 text-rose-500">{metrics.incorrectKeystrokes}</div>
          </div>
          <div>
            <span style={{ color: 'var(--kp-text-soft)' }}>Error Percentage</span>
            <div className="font-extrabold text-sm mt-0.5">{metrics.errorPercentage}%</div>
          </div>
          <div>
            <span style={{ color: 'var(--kp-text-soft)' }}>Star Rating</span>
            <div className="font-extrabold text-sm mt-0.5">{stars} / 5 Stars</div>
          </div>
        </div>

        {/* Navigation Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {hasNextStage && (
            <button
              type="button"
              disabled={!passed}
              onClick={onNextStage}
              title={passed ? 'Proceed to next stage' : `Pass with ${requiredAccuracy}% accuracy to unlock`}
              className={`min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                passed ? 'cursor-pointer hover:scale-[1.02]' : 'opacity-45 cursor-not-allowed'
              }`}
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              Next Stage
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border-strong)',
              color: 'var(--kp-text)',
            }}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Retry Stage
          </button>

          <button
            type="button"
            onClick={onBackToCurriculum}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer"
            style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            Back to Curriculum
          </button>

          {onPracticeWeakKeys && (
            <button
              type="button"
              onClick={onPracticeWeakKeys}
              className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer"
              style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-accent)' }}
            >
              <Target className="w-4 h-4" aria-hidden="true" />
              Practice Weak Keys
            </button>
          )}
        </div>
      </Card>
    </section>
  );
}
