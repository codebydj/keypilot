import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Star,
  Clock,
  Gauge,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Target,
  TrendingUp,
  TrendingDown,
  Award,
  Sparkles,
  FastForward,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { getLastResult } from '../utils/storage';
import { flushAllDeferredPersistenceSync } from '../utils/deferredPersistence';
import { formatDuration, computeDeviceBestSpeeds, detectDevicePlatform } from '../utils/typingMetrics';
import { reconcileAnimalRankState } from '../utils/animalRank';
import { soundManager } from '../utils/soundManager';
import { buildMistakeReplayPassage, summarizeMistakes, normalizeAllowedKeysSet } from '../utils/mistakeReplay';
import { ALL_STAGES, getStageById } from '../data/curriculum';
import { getLearnedKeysSet } from '../utils/masteryRecommendations';
import { useMotion } from '../hooks/useMotion';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { BadgeEmblemSvg } from '../components/gamification/BadgeEmblemSvg';
import { CharacterDisplay } from '../components/companion/CharacterDisplay';
import { MangaBubble } from '../components/companion/MangaBubble';
import { Art } from '../components/art/Art';
import { canShowSticker } from '../utils/artworkPolicy';
import { BreakReminderBanner } from '../components/common/BreakReminderBanner';
import { AnimalRankCard } from '../components/animal/AnimalRankCard';
import { AnimalRankUpModal } from '../components/animal/AnimalRankUpModal';
import { TypingArea } from '../components/typing/TypingArea';
import { Card, Badge, Modal } from '../components/ui';

function DeltaBadge({ value, unit = '', positiveIsGood = true, label = '' }) {
  if (typeof value !== 'number' || Number.isNaN(value) || value === 0) return null;
  const positive = value > 0;
  const good = positiveIsGood ? positive : !positive;
  const Icon = positive ? TrendingUp : TrendingDown;
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[11px] font-extrabold px-1.5 py-0.5 rounded-md"
      style={{
        backgroundColor: good ? 'rgba(16, 185, 129, 0.12)' : 'rgba(244, 63, 94, 0.12)',
        color: good ? 'var(--kp-success)' : 'var(--kp-danger)',
      }}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {positive ? '▲ +' : '▼ '}
      {value}
      {unit}
      {label ? ` ${label}` : ''}
    </span>
  );
}

export function ResultPage({ routeContext }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { stageId, lessonId } = useParams();
  const { settings, sessions, stageProgress, stageUnlocks, animalRankState, acknowledgeAnimalRankUpgrade } = useApp();
  const { soundSettings } = useGamificationContext();
  const motionCtrl = useMotion();
  const badgeUnlockAnimEnabled =
    motionCtrl.effectiveLevel === 'full' && !motionCtrl.prefersReducedMotion;

  const statePayload =
    location.state && typeof location.state === 'object' && location.state.context
      ? location.state
      : null;

  const storedPayload = useMemo(() => getLastResult(), []);

  const payload = useMemo(() => {
    const candidate = statePayload || storedPayload;
    if (!candidate || candidate.context !== routeContext) return null;
    if (routeContext === 'stage' && stageId && candidate.sourceId !== stageId) {
      return null;
    }
    if (routeContext === 'lesson' && lessonId && candidate.sourceId !== lessonId) {
      return null;
    }
    return candidate;
  }, [statePayload, storedPayload, routeContext, stageId, lessonId]);

  const [mistakesOpen, setMistakesOpen] = useState(false);
  const [rankUpOpen, setRankUpOpen] = useState(false);
  const rankUpShownRef = useRef(false);
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  const isStoryMode = Boolean(settings.storyMode);
  const dialogueTextRef = useRef(null);
  const timerRef = useRef(null);
  const [isDialogueDone, setIsDialogueDone] = useState(
    () => !isStoryMode || Boolean(prefersReducedMotion)
  );

  const storyDialogue = payload
    ? `${payload.reaction?.lines?.[0] || ''} ${payload.reaction?.lines?.[1] || ''}`.trim()
    : '';

  const finishDialogue = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (dialogueTextRef.current && storyDialogue) {
      dialogueTextRef.current.textContent = `“${storyDialogue}”`;
    }
    setIsDialogueDone(true);
  }, [storyDialogue]);

  useEffect(() => {
    if (!payload) return undefined;
    if (!isStoryMode || prefersReducedMotion) {
      if (dialogueTextRef.current && storyDialogue) {
        dialogueTextRef.current.textContent = `“${storyDialogue}”`;
      }
      setIsDialogueDone(true);
      return undefined;
    }

    setIsDialogueDone(false);
    let idx = 0;
    const step = Math.max(8, Math.ceil(storyDialogue.length / 18)); // <= ~800ms total reveal
    if (dialogueTextRef.current) {
      dialogueTextRef.current.textContent = '“';
    }
    timerRef.current = setInterval(() => {
      idx = Math.min(storyDialogue.length, idx + step);
      if (dialogueTextRef.current) {
        dialogueTextRef.current.textContent = `“${storyDialogue.slice(0, idx)}${
          idx >= storyDialogue.length ? '”' : ''
        }`;
      }
      if (idx >= storyDialogue.length) {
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
  }, [payload, isStoryMode, storyDialogue, prefersReducedMotion]);

  // Ensure any deferred persistence flushes synchronously if user navigates via browser Back
  useEffect(() => {
    return () => {
      flushAllDeferredPersistenceSync();
    };
  }, []);

  // Learned keys scope for "Practice my mistakes" (strictly learned keys when stage/curriculum active)
  const learnedKeysForSession = useMemo(() => {
    if (!payload) return null;
    if (routeContext === 'stage' && payload.sourceId) {
      const stage = getStageById(payload.sourceId);
      if (stage?.learnedKeys?.length) return stage.learnedKeys;
    }
    if (routeContext === 'stage' || routeContext === 'lesson') {
      const learned = getLearnedKeysSet({ stages: ALL_STAGES, stageProgress, stageUnlocks });
      return learned ? Array.from(learned) : null;
    }
    return null;
  }, [payload, routeContext, stageProgress, stageUnlocks]);

  const learnedKeySet = useMemo(
    () => normalizeAllowedKeysSet(learnedKeysForSession),
    [learnedKeysForSession]
  );

  // Mistake replay passage filtered strictly to learned keys
  const mistakeStats = useMemo(
    () => summarizeMistakes(payload?.sessionMistakes || [], { allowedKeys: learnedKeysForSession }),
    [payload?.sessionMistakes, learnedKeysForSession]
  );
  const replayText = useMemo(() => {
    const built = buildMistakeReplayPassage(payload?.sessionMistakes || [], {
      allowedKeys: learnedKeysForSession,
    });
    if (built) return built;
    if (payload?.topMistakes?.length) {
      const filteredTargets = payload.topMistakes.filter((m) => {
        if (!learnedKeySet) return true;
        return String(m.target || '')
          .split('')
          .every((ch) => ch === ' ' || learnedKeySet.has(ch) || learnedKeySet.has(ch.toLowerCase()));
      });
      if (filteredTargets.length > 0) {
        const hasSpace = !learnedKeySet || learnedKeySet.has(' ');
        return filteredTargets
          .map((m) => (hasSpace ? `${m.target} ${m.target}${m.target}` : `${m.target}${m.target}`))
          .join(hasSpace ? ' ' : '');
      }
    }
    return '';
  }, [payload?.sessionMistakes, payload?.topMistakes, learnedKeysForSession, learnedKeySet]);

  const replayEngine = useTypingEngine({
    passageText: mistakesOpen ? replayText : '',
    modeSeconds: 0,
  });

  const navigateWithFlush = useCallback(
    (to, options) => {
      flushAllDeferredPersistenceSync();
      navigate(to, options);
    },
    [navigate]
  );

  const handlePrimary = useCallback(() => {
    const primary = payload?.navigation?.primary;
    if (!primary || primary.disabled || !primary.to) return;
    navigateWithFlush(primary.to, { state: primary.state || null, replace: true });
  }, [payload, navigateWithFlush]);

  const handleRetry = useCallback(() => {
    const retry = payload?.navigation?.retry;
    if (!retry?.to) return;
    navigateWithFlush(retry.to, {
      state: retry.state || { retryToken: Date.now() },
      replace: true,
    });
  }, [payload, navigateWithFlush]);

  const handleBack = useCallback(() => {
    const back = payload?.navigation?.back;
    navigateWithFlush(back?.to || '/');
  }, [payload, navigateWithFlush]);

  const handleDrillMistakes = useCallback(() => {
    if (!payload?.topMistakes?.length) return;
    const keys = [];
    const bigrams = [];
    for (const item of payload.topMistakes) {
      if (item.kind === 'bigram') {
        const chars = String(item.target || '').split('');
        if (!learnedKeySet || chars.every((c) => learnedKeySet.has(c) || learnedKeySet.has(c.toLowerCase()))) {
          bigrams.push(item.target);
          for (const ch of chars) {
            if (!keys.includes(ch)) keys.push(ch);
          }
        }
      } else if (item.target) {
        const ch = item.target;
        if ((!learnedKeySet || learnedKeySet.has(ch) || learnedKeySet.has(ch.toLowerCase())) && !keys.includes(ch)) {
          keys.push(ch);
        }
      }
    }
    const fallbackLearned = learnedKeysForSession?.filter((k) => k !== ' ' && k !== '\t').slice(0, 4) || ['f', 'j'];
    navigateWithFlush('/weak-keys', {
      state: {
        autoDrill: {
          targetKeys: keys.length ? keys : fallbackLearned,
          targetBigrams: bigrams.length ? bigrams : null,
          title: `Drill Mistyped ${bigrams.length ? 'Transitions' : 'Keys'}`,
          initialAccuracy: 72,
        },
      },
    });
  }, [payload, learnedKeySet, learnedKeysForSession, navigateWithFlush]);

  const effectiveSessions = useMemo(() => {
    if (!payload?.sessionId) return sessions;
    if (sessions.some((s) => s?.id === payload.sessionId)) return sessions;
    return [
      {
        id: payload.sessionId,
        deviceType: detectDevicePlatform(),
        wpm: payload.metrics?.wpm || 0,
        accuracy: payload.metrics?.accuracy || 0,
        durationSeconds: Math.max(1, Math.round(payload.metrics?.elapsedSeconds || 0)),
      },
      ...sessions,
    ];
  }, [sessions, payload]);

  const animalReconcile = useMemo(
    () => reconcileAnimalRankState(effectiveSessions, animalRankState),
    [effectiveSessions, animalRankState]
  );

  const deviceBestSpeeds = useMemo(
    () => computeDeviceBestSpeeds(effectiveSessions),
    [effectiveSessions]
  );

  useEffect(() => {
    if (!payload || rankUpShownRef.current) return;
    if (animalReconcile.upgraded && animalReconcile.current?.rank) {
      rankUpShownRef.current = true;
      setRankUpOpen(true);
      if (settings?.animalRankSound !== false) {
        soundManager.playReward(soundSettings);
      }
      acknowledgeAnimalRankUpgrade();
    }
  }, [payload, animalReconcile, settings?.animalRankSound, soundSettings, acknowledgeAnimalRankUpgrade]);

  // Keyboard shortcuts: Enter -> primary (or finish story text); R -> Try Again
  useEffect(() => {
    if (!payload || mistakesOpen) return undefined;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        if (isStoryMode && !isDialogueDone) {
          finishDialogue();
          return;
        }
        handlePrimary();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRetry();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payload, mistakesOpen, isStoryMode, isDialogueDone, finishDialogue, handlePrimary, handleRetry]);

  if (!payload) {
    const fallbackTarget =
      routeContext === 'stage'
        ? stageId
          ? `/academy/${stageId}`
          : '/lessons'
        : routeContext === 'lesson'
        ? lessonId
          ? `/lessons/${lessonId}`
          : '/lessons'
        : routeContext === 'quick-test'
        ? '/quick-test'
        : '/';
    return <Navigate to={fallbackTarget} replace />;
  }

  const {
    title,
    subtitle,
    badgeLabel,
    headline,
    passed,
    stars,
    score,
    isPersonalBest,
    metrics,
    deltas,
    requirements,
    xp,
    newBadges,
    topMistakes,
    reaction,
    extraStats,
    exerciseResults,
    recommendationText,
    navigation,
  } = payload;
  const showTopBackButton = routeContext === 'lesson' || routeContext === 'play';

  const failedExerciseIndex = Array.isArray(exerciseResults)
    ? exerciseResults.findIndex((ex) => ex && ex.passed === false)
    : -1;

  const showStickers = canShowSticker(settings?.artworkLevel || 'full');
  const celebrationSticker = !passed
    ? 'sticker.sweat'
    : xp?.leveledUp
    ? 'sticker.sparkle'
    : isPersonalBest || stars >= 5
    ? 'sticker.trophy'
    : stars >= 3
    ? 'sticker.stars'
    : 'sticker.thumbsup';

  const resultBubbleVariant = !passed
    ? 'warning'
    : reaction?.expression === 'surprised'
    ? 'surprise'
    : isPersonalBest || stars >= 4
    ? 'celebration'
    : 'motivation';

  return (
    <div
      className="min-h-dvh flex items-center justify-center px-3 sm:px-6 py-3 sm:py-4"
      style={{ background: 'var(--kp-hero-gradient), var(--kp-bg)' }}
    >
      <div className="w-full max-w-5xl space-y-3">
        <BreakReminderBanner />
        <Card level="hero" className="p-4 sm:p-5">
          {showTopBackButton && (
            <button
              type="button"
              onClick={handleBack}
              className="min-h-11 inline-flex items-center gap-2 px-3.5 py-2 mb-3 rounded-xl border text-sm font-bold cursor-pointer transition-colors hover:bg-[var(--kp-bg-subtle)]"
              style={{
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text-muted)',
              }}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>{navigation?.back?.label || (routeContext === 'lesson' ? 'Back to Lessons' : 'Back')}</span>
            </button>
          )}
          <div className="flex flex-col md:flex-row gap-4 sm:gap-5 items-stretch">
            {/* Main Results Column */}
            <div className="flex-1 min-w-0 space-y-3">
              {/* Header Row: Context Badge + Headline + 5 Stars + Score */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {badgeLabel && <Badge>{badgeLabel}</Badge>}
                    {xp?.amount > 0 && <Badge color="var(--kp-success)">+{xp.amount} XP</Badge>}
                    {xp?.leveledUp && (
                      <Badge color="var(--kp-accent)">Level {xp.levelAfter}!</Badge>
                    )}
                    {isPersonalBest && (
                      <span className={prefersReducedMotion ? 'inline-block' : 'inline-block kp-star-pop'}>
                        <Badge color="var(--kp-accent-pink)">New Personal Best!</Badge>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {passed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" aria-hidden="true" />
                    )}
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
                      {headline}
                    </h1>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--kp-text-muted)' }}>
                    {title}
                    {subtitle ? ` — ${subtitle}` : ''}
                  </p>
                </div>

                {/* Stars & Score */}
                <div className="flex items-center gap-3.5 shrink-0">
                  <div className="flex items-center gap-1" aria-label={`${stars} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => {
                      const earned = n <= stars;
                      return (
                        <div
                          key={n}
                          className={prefersReducedMotion ? '' : 'kp-star-pop'}
                          style={prefersReducedMotion ? undefined : { animationDelay: `${n * 55}ms` }}
                        >
                          <Star
                            className={`w-5 h-5 sm:w-6 sm:h-6 ${
                              earned ? 'text-amber-400 fill-amber-400' : 'opacity-20'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-right">
                    <div
                      className="text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: 'var(--kp-text-soft)' }}
                    >
                      Score
                    </div>
                    <div className="text-2xl sm:text-3xl font-extrabold font-mono-typing bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">
                      {Number(score || 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3 Primary Performance Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="kp-glass-subtle rounded-2xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                    <span>Speed</span>
                    <Gauge className="w-4 h-4 text-purple-500" aria-hidden="true" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-extrabold font-mono-typing">{metrics.wpm} WPM</span>
                    <DeltaBadge value={deltas?.wpmDelta} label={deltas?.referenceLabel} />
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
                    {requirements?.recommendedWpm
                      ? `Target: ${requirements.recommendedWpm} WPM`
                      : `${metrics.cpm} CPM`}
                  </div>
                </div>

                <div className="kp-glass-subtle rounded-2xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                    <span>Accuracy</span>
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        requirements ? (requirements.metAccuracy ? 'text-emerald-500' : 'text-rose-500') : 'text-emerald-500'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-extrabold font-mono-typing">{metrics.accuracy}%</span>
                    <DeltaBadge value={deltas?.accuracyDelta} unit="%" label={deltas?.referenceLabel} />
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
                    {requirements?.requiredAccuracy
                      ? `Required: ${requirements.requiredAccuracy}%`
                      : `${metrics.correctKeystrokes} ok • ${metrics.incorrectKeystrokes} err`}
                  </div>
                </div>

                <div className="kp-glass-subtle rounded-2xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-soft)' }}>
                    <span>Time</span>
                    <Clock className="w-4 h-4 text-blue-500" aria-hidden="true" />
                  </div>
                  <div className="text-2xl font-extrabold font-mono-typing">
                    {formatDuration(metrics.elapsedSeconds)}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
                    {extraStats?.label || `${metrics.correctKeystrokes} ok • ${metrics.incorrectKeystrokes} err • ${metrics.totalKeystrokes} keys`}
                  </div>
                </div>
              </div>

              {Array.isArray(exerciseResults) && exerciseResults.length > 0 && (
                <div className="kp-glass-subtle rounded-xl p-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                    <span style={{ color: 'var(--kp-text-soft)' }}>
                      Exercise-by-Exercise Breakdown ({exerciseResults.length} steps)
                    </span>
                    {recommendationText && (
                      <span style={{ color: 'var(--kp-accent)' }}>{recommendationText}</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {exerciseResults.map((ex, idx) => (
                      <div
                        key={ex.id || idx}
                        className="rounded-lg border px-2 py-1 text-[11px] flex items-center justify-between gap-1"
                        style={{
                          backgroundColor: 'var(--kp-bg-elevated)',
                          borderColor: ex.passed === false ? 'var(--kp-danger)' : 'var(--kp-border)',
                        }}
                      >
                        <span className="font-bold truncate">
                          {idx + 1}. {ex.label}
                        </span>
                        <span
                          className="font-mono-typing font-extrabold shrink-0"
                          style={{ color: ex.passed === false ? 'var(--kp-danger)' : 'var(--kp-success)' }}
                        >
                          {ex.accuracy}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Badges + Mistyped Keys/Bigrams Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="kp-glass-subtle rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 min-h-[48px]">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    {newBadges?.length > 0 ? (
                      <>
                        {newBadges.slice(0, 3).map((b) => (
                          <span
                            key={b.id}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-xl border text-xs font-extrabold"
                            style={{
                              backgroundColor: 'var(--kp-bg-elevated)',
                              borderColor: 'var(--kp-accent)',
                              color: 'var(--kp-accent)',
                            }}
                          >
                            <BadgeEmblemSvg
                              badge={{ ...b, unlocked: true }}
                              size={22}
                              unlockAnimate={badgeUnlockAnimEnabled}
                            />
                            <span>{b.name} (+{b.xp} XP)</span>
                          </span>
                        ))}
                        {newBadges.length > 3 && (
                          <Badge>+{newBadges.length - 3} more</Badge>
                        )}
                      </>
                    ) : (
                      <>
                        <Award className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />
                        <span className="text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                          {xp?.reason ? `${xp.reason} (+${xp.amount} XP)` : `Error rate: ${metrics.errorPercentage}%`}
                        </span>
                      </>
                    )}
                  </div>
                  <span className="text-[11px] font-mono-typing font-bold shrink-0" style={{ color: 'var(--kp-text-soft)' }}>
                    Desktop {deviceBestSpeeds.desktopBestWpm || '—'} • Mobile {deviceBestSpeeds.mobileBestWpm || '—'} WPM
                  </span>
                </div>

                <div className="kp-glass-subtle rounded-xl px-3.5 py-2 flex items-center justify-between gap-2 min-h-[48px]">
                  {topMistakes?.length > 0 ? (
                    <>
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span className="text-[11px] font-bold shrink-0" style={{ color: 'var(--kp-text-soft)' }}>
                          Needs focus:
                        </span>
                        {topMistakes.map((m) => (
                          <span
                            key={`${m.kind}_${m.target}`}
                            className="px-2 py-0.5 rounded-lg border text-xs font-mono-typing font-bold"
                            style={{
                              backgroundColor: 'var(--kp-typing-incorrect-bg)',
                              borderColor: 'var(--kp-danger)',
                              color: 'var(--kp-typing-incorrect)',
                            }}
                          >
                            {m.display} ({m.errors})
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleDrillMistakes}
                        className="min-h-9 shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--kp-accent)',
                          color: 'var(--kp-accent-contrast)',
                        }}
                      >
                        <Target className="w-3.5 h-3.5" aria-hidden="true" />
                        Drill these
                      </button>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--kp-success)' }}>
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Zero mistyped keys this run!
                    </div>
                  )}
                </div>
              </div>

              {/* Animal Speed Rank Progress */}
              <AnimalRankCard
                status={animalReconcile.current}
                historyState={animalReconcile.state}
                previousRank={animalReconcile.previousRank}
                achievedWpm={metrics?.wpm}
                variant="compact"
              />

              {/* Disabled Primary Reason (if gated) */}
              {navigation?.primary?.disabled && navigation.primary.disabledReason && (
                <div
                  className="kp-glass-subtle rounded-xl px-3 py-2 flex items-center gap-2 text-xs font-bold"
                  style={{ color: 'var(--kp-text-muted)' }}
                >
                  <Lock className="w-3.5 h-3.5 shrink-0 text-rose-500" aria-hidden="true" />
                  <span>{navigation.primary.disabledReason}</span>
                </div>
              )}
            </div>

            {/* Right Celebratory Hana Column (150-210px Hana Showcase) */}
            <div className="w-full md:w-52 lg:w-60 kp-glass-subtle rounded-2xl p-3.5 flex md:flex-col items-center justify-between md:justify-center gap-3 text-left md:text-center shrink-0 relative">
              {showStickers && celebrationSticker && (
                <Art
                  id={celebrationSticker}
                  decorative
                  style={{ height: 48, width: 48 }}
                  className="hidden md:block absolute top-2.5 right-2.5 object-contain select-none"
                />
              )}
              <CharacterDisplay
                character="hana"
                expression={reaction?.expression || 'cheer'}
                size={180}
                variant="main"
                animate={passed ? 'celebrate' : 'float'}
                priority
                framed={false}
                className="!h-[118px] md:!h-[180px]"
                imgClassName="!h-full !w-auto"
              />
              {isStoryMode ? (
                <button
                  type="button"
                  onClick={finishDialogue}
                  className="flex-1 md:flex-initial text-left md:text-center cursor-pointer min-w-0 space-y-1"
                  aria-label={isDialogueDone ? 'Story dialogue complete' : 'Tap to skip dialogue reveal'}
                >
                  <div className="flex items-center md:justify-center gap-2">
                    <Badge>Hana</Badge>
                    {!isDialogueDone && (
                      <span className="text-[11px] font-bold inline-flex items-center gap-1" style={{ color: 'var(--kp-accent)' }}>
                        <FastForward className="w-3 h-3" aria-hidden="true" />
                        Skip
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold leading-snug">
                    <span ref={dialogueTextRef}>
                      “{prefersReducedMotion ? storyDialogue : ''}”
                    </span>
                  </p>
                </button>
              ) : (
                <div className="flex-1 md:flex-initial min-w-0 w-full">
                  <MangaBubble
                    variant={resultBubbleVariant}
                    tailPosition="top"
                    speaker="Hana"
                    compact
                  >
                    {reaction?.lines?.join(' ')}
                  </MangaBubble>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 mt-3 border-t" style={{ borderColor: 'var(--kp-border)' }}>
            <div className="flex flex-wrap items-center gap-2">
              {navigation?.primary && (
                <button
                  type="button"
                  disabled={navigation.primary.disabled}
                  onClick={handlePrimary}
                  title={
                    navigation.primary.disabled
                      ? navigation.primary.disabledReason || 'Stage not passed yet'
                      : `${navigation.primary.label} (Enter)`
                  }
                  className={`min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-extrabold transition-transform ${
                    navigation.primary.disabled
                      ? 'opacity-45 cursor-not-allowed'
                      : 'cursor-pointer hover:scale-[1.02]'
                  }`}
                  style={{
                    backgroundColor: 'var(--kp-accent)',
                    color: 'var(--kp-accent-contrast)',
                  }}
                >
                  <span>{navigation.primary.label}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              {navigation?.retry && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 text-sm font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border-strong)',
                    color: 'var(--kp-text)',
                  }}
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{navigation.retry.label}</span>
                  <kbd
                    className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded border"
                    style={{ borderColor: 'var(--kp-border)' }}
                  >
                    R
                  </kbd>
                </button>
              )}

              {routeContext === 'stage' && failedExerciseIndex !== -1 && navigation?.retry?.to && (
                <button
                  type="button"
                  onClick={() => {
                    flushAllDeferredPersistenceSync();
                    navigate(navigation.retry.to, {
                      replace: true,
                      state: {
                        retryExerciseIdx: failedExerciseIndex,
                        prevExerciseResults: exerciseResults,
                      },
                    });
                  }}
                  className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--kp-typing-incorrect-bg)',
                    borderColor: 'var(--kp-danger)',
                    color: 'var(--kp-danger)',
                  }}
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry Failed Ex {failedExerciseIndex + 1}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="practice-my-mistakes-btn"
                onClick={() => {
                  replayEngine.reset();
                  setMistakesOpen(true);
                }}
                className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-accent)',
                }}
              >
                <Target className="w-3.5 h-3.5" aria-hidden="true" />
                Practice My Mistakes
              </button>

              {!showTopBackButton && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text-muted)',
                  }}
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  {navigation?.back?.label || 'Back'}
                </button>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Practice My Mistakes Modal (learned keys only) */}
      <Modal
        isOpen={mistakesOpen}
        onClose={() => setMistakesOpen(false)}
        title="Practice My Mistakes"
        badge={learnedKeysForSession ? <Badge>Learned Keys Only</Badge> : null}
        maxWidth="max-w-2xl"
      >
        {replayText ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {mistakeStats.topCharacters.map((c) => (
                <span
                  key={c.char}
                  className="px-2.5 py-1 rounded-lg border text-xs font-mono-typing font-bold"
                  style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                >
                  {c.char === ' ' ? 'Space' : c.char}: {c.count}
                </span>
              ))}
              {mistakeStats.topWords.slice(0, 6).map((w) => (
                <span
                  key={w.word}
                  className="px-2.5 py-1 rounded-lg border text-xs font-mono-typing"
                  style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                >
                  {w.word} ({w.count})
                </span>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs font-bold">
              <span>
                Quick Mistake Replay ({replayEngine.liveMetrics.wpm} WPM •{' '}
                {replayEngine.liveMetrics.accuracy}%)
              </span>
              <button
                type="button"
                onClick={() => replayEngine.reset()}
                className="inline-flex items-center gap-1 cursor-pointer"
                style={{ color: 'var(--kp-accent)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>

            <TypingArea
              passage={{
                id: 'result-mistake-replay',
                category: 'Mistake Replay',
                title: 'Practice Your Slips',
                text: replayText,
              }}
              typedText={replayEngine.typedText}
              status={replayEngine.status}
              onKeyDown={replayEngine.handleKeyDown}
              onCharacterInput={replayEngine.processCharacter}
              onSequenceInput={replayEngine.processSequence}
              onBackspaceInput={replayEngine.processBackspace}
              onEnterInput={replayEngine.processEnter}
              onResume={replayEngine.resume}
            />
          </div>
        ) : (
          <div className="py-4 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" aria-hidden="true" />
            <p className="text-sm font-bold">Clean Run — Zero Mistakes Captured!</p>
            <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
              Every character in this session was accurate. Try the next challenge or check Analytics for historical mistake replay.
            </p>
          </div>
        )}
      </Modal>
      <AnimalRankUpModal
        isOpen={rankUpOpen}
        previousRank={animalReconcile.previousRank}
        newRank={animalReconcile.current?.rank}
        qualifyingWpm={animalReconcile.current?.qualifyingWpm || 0}
        animationsEnabled={settings?.animalRankAnimations !== false}
        onClose={() => setRankUpOpen(false)}
      />
    </div>
  );
}
