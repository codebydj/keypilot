import { useState, useCallback, useRef, useEffect, useMemo, startTransition } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import {
  ALL_LESSONS,
  getLessonById,
  getCategoryById,
  getLessonsByCategory,
  getNextLesson,
  isLessonUnlocked,
} from '../data/lessons';
import { buildResultPayload, predictNewBadgesInMemory } from '../utils/resultBuilder';
import { saveLastResult } from '../utils/storage';
import {
  scheduleDeferredTask,
  flushAllDeferredPersistenceSync,
} from '../utils/deferredPersistence';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { soundManager } from '../utils/soundManager';
import { PracticeLayout } from '../components/layout/PracticeLayout';
import { TypingArea } from '../components/typing/TypingArea';
import { VirtualKeyboard } from '../components/keyboard/VirtualKeyboard';
import { HanaPanelCompact } from '../components/companion/HanaPanel';
import { CharacterDisplay } from '../components/companion/CharacterDisplay';
import { pickContextualDialogue } from '../data/companion/dialogue';
import { formatDuration } from '../utils/typingMetrics';

export function LessonDetailPage() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const {
    settings,
    sessions,
    lessonsProgress,
    stageProgress,
    stageAttempts,
    keyboardStats,
    recordLessonCompletion,
    recordKeyAttempt,
  } = useApp();
  const {
    soundSettings,
    profile,
    streaks,
    achievementsState,
    recordMistake,
    recordActivityOutcome,
  } = useGamificationContext();

  const lesson = getLessonById(lessonId);
  const category = lesson ? getCategoryById(lesson.categoryId) : null;
  const nextLesson = lesson ? getNextLesson(lesson.id) : null;
  const lessonIdx = lesson ? ALL_LESSONS.findIndex((l) => l.id === lesson.id) : -1;
  const prevLesson = lessonIdx > 0 ? ALL_LESSONS[lessonIdx - 1] : null;
  const unlocked = lesson ? isLessonUnlocked(lesson, lessonsProgress) : false;

  const submittedRunRef = useRef(false);
  const navigatingToResultRef = useRef(false);
  const sessionMistakesRef = useRef([]);

  useEffect(() => {
    submittedRunRef.current = false;
    navigatingToResultRef.current = false;
    sessionMistakesRef.current = [];
    return () => {
      if (!navigatingToResultRef.current) {
        flushAllDeferredPersistenceSync();
      }
    };
  }, [lessonId]);

  const handleKeyAttempt = useCallback(
    ({ expectedChar, typedChar, isCorrect, position, word }) => {
      recordKeyAttempt(expectedChar, isCorrect);
      soundManager.playKey(isCorrect, soundSettings);
      if (!isCorrect && lesson) {
        const mistake = {
          expected: expectedChar,
          typed: typedChar,
          position,
          word,
          sourceId: lesson.id,
          timestamp: new Date().toISOString(),
        };
        if (sessionMistakesRef.current.length < 30) {
          sessionMistakesRef.current.push(mistake);
        }
        recordMistake(mistake);
      }
    },
    [recordKeyAttempt, soundSettings, recordMistake, lesson]
  );

  const handleComplete = useCallback(
    (result) => {
      if (!lesson || submittedRunRef.current) return;
      submittedRunRef.current = true;

      const prevRecord = lessonsProgress[lesson.id] || {};
      const prevBestWpm = prevRecord.bestWpm || 0;
      const isPersonalBest = prevBestWpm > 0 && result.wpm > prevBestWpm;
      const sessionId = `lesson_${lesson.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const noBackspace = !result.usedBackspace;
      const typedSecret = result.typedSecretCallsign;

      const predictedLessonsProgress = {
        ...lessonsProgress,
        [lesson.id]: {
          ...prevRecord,
          completed: true,
          bestWpm: Math.max(prevBestWpm, result.wpm || 0),
          bestAccuracy: Math.max(prevRecord.bestAccuracy || 0, result.accuracy || 0),
        },
      };

      const nextFlags = { ...(profile.flags || {}) };
      if (isPersonalBest) nextFlags.beatPersonalBestCount = (nextFlags.beatPersonalBestCount || 0) + 1;
      if (noBackspace) nextFlags.hasNoBackspaceSession = true;
      if (typedSecret) nextFlags.typedSecretCallsign = true;

      const newBadges = predictNewBadgesInMemory({
        sessions,
        newSession: {
          id: sessionId,
          type: 'lesson',
          lessonId: lesson.id,
          timestamp: new Date().toISOString(),
          wpm: result.wpm,
          accuracy: result.accuracy,
          totalKeystrokes: result.totalKeystrokes,
          incorrectKeystrokes: result.incorrectKeystrokes,
          durationSeconds: Math.round(result.elapsedSeconds),
        },
        lessonsProgress: predictedLessonsProgress,
        stageProgress,
        stageAttempts,
        keyboardStats,
        longestStreak: streaks.longestStreak,
        flags: nextFlags,
        unlockedAchievements: achievementsState?.unlocked || {},
      });

      const payload = buildResultPayload({
        context: 'lesson',
        sessionId,
        sourceId: lesson.id,
        badgeLabel: `${category?.title || lesson.categoryId} • Level ${lesson.level}`,
        title: lesson.title,
        subtitle: lesson.objective,
        metrics: result,
        explicitPassed: true,
        previousWpm: prevBestWpm || null,
        previousAccuracy: prevRecord.bestAccuracy || null,
        deltaLabel: prevBestWpm ? `vs best ${prevBestWpm}` : '',
        isPersonalBest,
        xpType: 'lesson',
        xpId: lesson.id,
        xpProfile: profile,
        newBadges,
        timingSummary: result.timingSummary,
        sessionMistakes: sessionMistakesRef.current,
        primaryAction: nextLesson
          ? {
              label: `Next Lesson`,
              to: `/lessons/${nextLesson.id}`,
              disabled: false,
            }
          : null,
        retryAction: {
          label: 'Retry Lesson',
          to: `/lessons/${lesson.id}`,
          replace: true,
        },
        backAction: {
          label: 'Back to Lessons',
          to: '/lessons',
        },
      });

      saveLastResult(payload);

      scheduleDeferredTask(sessionId, (isSyncFlush) => {
        const persistWork = () => {
          recordLessonCompletion(lesson, result);
          recordActivityOutcome({
            type: 'lesson',
            id: lesson.id,
            sessionId,
            passed: true,
            improved: isPersonalBest,
            noBackspace,
            typedSecret,
          });
        };
        if (isSyncFlush) {
          persistWork();
        } else {
          startTransition(persistWork);
        }
      });

      navigatingToResultRef.current = true;
      navigate(`/lessons/${lesson.id}/result`, { state: payload, replace: true });
    },
    [
      lesson,
      category,
      nextLesson,
      lessonsProgress,
      sessions,
      stageProgress,
      stageAttempts,
      keyboardStats,
      streaks.longestStreak,
      profile,
      achievementsState,
      recordLessonCompletion,
      recordActivityOutcome,
      navigate,
    ]
  );

  const engine = useTypingEngine({
    passageText: lesson && unlocked ? lesson.text : '',
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
    stopOnError: Boolean(settings.stopOnError),
  });

  const categoryLessons = useMemo(
    () => (lesson ? getLessonsByCategory(lesson.categoryId) : []),
    [lesson]
  );

  const pickerItems = useMemo(
    () =>
      categoryLessons.map((l) => ({
        id: l.id,
        label: `Level ${l.level}`,
        sublabel: l.title,
        unlocked: isLessonUnlocked(l, lessonsProgress),
        completed: Boolean(lessonsProgress[l.id]?.completed),
        active: l.id === lesson?.id,
        onSelect: () => navigate(`/lessons/${l.id}`),
      })),
    [categoryLessons, lessonsProgress, lesson?.id, navigate]
  );

  if (!lesson) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4" style={{ backgroundColor: 'var(--kp-bg-base)' }}>
        <div
          className="rounded-2xl border p-8 text-center max-w-lg w-full space-y-4"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <h1 className="text-xl font-extrabold">Lesson Not Found</h1>
          <button
            type="button"
            onClick={() => navigate('/lessons')}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Lessons
          </button>
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-4" style={{ backgroundColor: 'var(--kp-bg-base)' }}>
        <div
          className="rounded-2xl border p-8 text-center max-w-lg w-full space-y-4"
          style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
        >
          <CharacterDisplay
            character="hana"
            expression="worried"
            size={128}
            variant="main"
            priority
            framed={false}
            className="mx-auto"
          />
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent-pink)' }}>
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Locked Lesson</span>
          </div>
          <h1 className="text-xl font-extrabold">{lesson.title} is Locked</h1>
          <p className="text-sm" style={{ color: 'var(--kp-text-muted)' }}>
            Complete the previous lesson in {category?.title || 'this category'} first to unlock it.{' '}
            {pickContextualDialogue('locked_stage', { stageNumber: lesson.level || 1 })}
          </p>
          <button
            type="button"
            onClick={() => navigate('/lessons')}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Lessons
          </button>
        </div>
      </div>
    );
  }

  const remainingChars = Math.max(0, lesson.text.length - engine.typedText.length);
  const progressPct = lesson.text.length
    ? Math.round((engine.typedText.length / lesson.text.length) * 100)
    : 0;
  const nextChar = lesson.text[engine.typedText.length] || null;

  const handleRestart = () => {
    flushAllDeferredPersistenceSync();
    submittedRunRef.current = false;
    sessionMistakesRef.current = [];
    engine.reset();
  };

  const statsRow = (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: 'Live WPM', value: engine.liveMetrics.wpm },
          { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
          { label: 'Remaining', value: remainingChars },
          { label: 'Elapsed', value: formatDuration(engine.elapsedSeconds) },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border px-3 py-1.5 flex items-center justify-between"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <span className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              {metric.label}
            </span>
            <span className="text-base sm:text-lg font-extrabold font-mono-typing">{metric.value}</span>
          </div>
        ))}
      </div>
      <progress
        className="kp-progress"
        value={progressPct}
        max={100}
        aria-valuenow={progressPct}
        aria-label="Lesson exercise progress"
      />
    </div>
  );

  const bottomDock = (
    <div className="space-y-1.5">
      <VirtualKeyboard
        nextChar={nextChar}
        upcomingChar={lesson.text[engine.typedText.length + 1] || null}
        showFingerColors={settings.showFingerHints}
        respectDisplaySetting
        compact
        showMergedFingerGuide
      />
      <div className="hidden lg:block">
        <HanaPanelCompact
          expression={engine.status === 'running' ? 'focused' : 'idle'}
          message={
            engine.status === 'running'
              ? 'Keep your wrists relaxed and return lightly to F and J.'
              : lesson.objective
          }
        />
      </div>
    </div>
  );

  return (
    <PracticeLayout
      title={lesson.title}
      badgeLabel={`${category?.title || lesson.categoryId} • Lvl ${lesson.level}`}
      timerText={formatDuration(engine.elapsedSeconds)}
      progressPct={progressPct}
      accuracyPct={engine.liveMetrics.accuracy}
      status={engine.status}
      onExit={() => navigate('/lessons')}
      onPause={engine.pause}
      onResume={engine.resume}
      onRestart={handleRestart}
      prevTarget={
        prevLesson
          ? {
              label: prevLesson.title,
              unlocked: isLessonUnlocked(prevLesson, lessonsProgress),
              onSelect: () => navigate(`/lessons/${prevLesson.id}`),
            }
          : null
      }
      nextTarget={
        nextLesson
          ? {
              label: nextLesson.title,
              unlocked: isLessonUnlocked(nextLesson, lessonsProgress),
              reason: `Complete ${lesson.title} to unlock`,
              onSelect: () => navigate(`/lessons/${nextLesson.id}`),
            }
          : null
      }
      pickerLabel={category?.title || 'Lessons'}
      pickerItems={pickerItems}
      statsRow={statsRow}
      bottomDock={bottomDock}
    >
      <TypingArea
        compact
        passage={{
          id: lesson.id,
          category: category?.title || 'Lesson',
          title: lesson.title,
          text: lesson.text,
        }}
        typedText={engine.typedText}
        status={engine.status}
        onKeyDown={engine.handleKeyDown}
        onCharacterInput={engine.processCharacter}
        onSequenceInput={engine.processSequence}
        onBackspaceInput={engine.processBackspace}
        onEnterInput={engine.processEnter}
        onResume={engine.resume}
      />
    </PracticeLayout>
  );
}
