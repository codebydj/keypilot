import { useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Target } from 'lucide-react';
import { getLessonById, getCategoryById, getNextLesson } from '../data/lessons';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { soundManager } from '../utils/soundManager';
import { TypingArea } from '../components/typing/TypingArea';
import { LessonResults } from '../components/lessons/LessonResults';
import { VirtualKeyboard } from '../components/keyboard/VirtualKeyboard';
import { FingerGuide } from '../components/keyboard/FingerGuide';
import { HanaPanelCompact } from '../components/companion/HanaPanel';
import { formatDuration } from '../utils/typingMetrics';

export function LessonDetailPage() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const { settings, lessonsProgress, recordLessonCompletion, recordKeyAttempt } = useApp();
  const { soundSettings, recordMistake, recordActivityOutcome } = useGamificationContext();

  const lesson = getLessonById(lessonId);
  const category = lesson ? getCategoryById(lesson.categoryId) : null;
  const nextLesson = lesson ? getNextLesson(lesson.id) : null;

  const [lastResult, setLastResult] = useState(null);
  const [lastAttempt, setLastAttempt] = useState(null);
  const previousBestRef = useRef(lesson ? lessonsProgress[lesson.id] || null : null);

  const handleKeyAttempt = useCallback(
    ({ expectedChar, typedChar, isCorrect, position, word }) => {
      recordKeyAttempt(expectedChar, isCorrect);
      setLastAttempt({ expectedChar, isCorrect, ts: Date.now() });
      soundManager.playKey(isCorrect, soundSettings);
      if (!isCorrect && lesson) {
        recordMistake({
          expected: expectedChar,
          typed: typedChar,
          position,
          word,
          sourceId: lesson.id,
          timestamp: new Date().toISOString(),
        });
      }
    },
    [recordKeyAttempt, soundSettings, recordMistake, lesson]
  );

  const handleComplete = useCallback(
    (result) => {
      if (!lesson) return;
      const prevBest = lessonsProgress[lesson.id]?.bestWpm || 0;
      previousBestRef.current = lessonsProgress[lesson.id] || null;
      setLastResult(result);
      recordLessonCompletion(lesson, result);
      recordActivityOutcome({
        type: 'lesson',
        id: lesson.id,
        passed: true,
        improved: prevBest > 0 && result.wpm > prevBest,
        noBackspace: !result.usedBackspace,
        typedSecret: result.typedSecretCallsign,
      });
    },
    [lesson, lessonsProgress, recordLessonCompletion, recordActivityOutcome]
  );

  const engine = useTypingEngine({
    passageText: lesson ? lesson.text : '',
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
  });

  if (!lesson) {
    return (
      <div
        className="rounded-2xl border p-8 text-center max-w-lg mx-auto mt-8 space-y-4"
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
    );
  }

  const remainingChars = Math.max(0, lesson.text.length - engine.typedText.length);
  const progressPct = lesson.text.length
    ? Math.round((engine.typedText.length / lesson.text.length) * 100)
    : 0;
  const nextChar = lesson.text[engine.typedText.length] || null;

  const handleRetry = () => {
    setLastResult(null);
    setLastAttempt(null);
    engine.reset();
  };

  const handleNextLesson = (nextId) => {
    setLastResult(null);
    setLastAttempt(null);
    navigate(`/lessons/${nextId}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('/lessons')}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          All Lessons
        </button>

        <div className="flex items-center gap-2 text-xs font-bold">
          <span
            className="px-2.5 py-1 rounded-full border"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-accent)',
            }}
          >
            {category?.title || lesson.categoryId} • Level {lesson.level}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restart
          </button>
        </div>
      </div>

      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{lesson.title}</h1>
          <p className="text-xs flex items-center gap-1.5 mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            <Target className="w-3.5 h-3.5 text-pink-500 shrink-0" aria-hidden="true" />
            <span>{lesson.objective}</span>
          </p>
        </div>
      </div>

      {/* Stats Row + Progress Bar */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Live WPM', value: engine.liveMetrics.wpm },
            { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
            { label: 'Remaining', value: remainingChars },
            { label: 'Elapsed', value: formatDuration(engine.elapsedSeconds) },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border px-3.5 py-2.5"
              style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
                {metric.label}
              </div>
              <div className="text-lg sm:text-xl font-extrabold font-mono-typing">{metric.value}</div>
            </div>
          ))}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
            <span>Exercise Progress</span>
            <span>{progressPct}%</span>
          </div>
          <progress
            className="kp-progress"
            value={progressPct}
            max={100}
            aria-valuenow={progressPct}
            aria-label="Lesson exercise progress"
          />
        </div>
      </div>

      {/* Typing Area -> Virtual Keyboard -> Finger Guidance */}
      {engine.status === 'completed' && lastResult ? (
        <LessonResults
          lesson={lesson}
          result={lastResult}
          previousBest={previousBestRef.current}
          nextLesson={nextLesson}
          onRetry={handleRetry}
          onNextLesson={handleNextLesson}
          onBackToLessons={() => navigate('/lessons')}
        />
      ) : (
        <div className="space-y-3">
          <TypingArea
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
            onBackspaceInput={engine.processBackspace}
            onResume={engine.resume}
          />
          <VirtualKeyboard
            nextChar={nextChar}
            lastAttempt={lastAttempt}
            showFingerColors={settings.showFingerHints}
            respectDisplaySetting
          />
          <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} />
          <HanaPanelCompact
            expression={engine.status === 'running' ? 'focused' : 'idle'}
            message={
              engine.status === 'running'
                ? 'Keep your wrists relaxed and return lightly to F and J.'
                : `Lesson focus: ${lesson.title}`
            }
          />
        </div>
      )}
    </div>
  );
}
