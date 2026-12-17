import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Crosshair, Code2, Target, BookOpen, ArrowRight } from 'lucide-react';
import {
  LESSON_CATEGORIES,
  ALL_LESSONS,
  isLessonUnlocked,
} from '../data/lessons';
import { ALL_STAGES, isStageUnlocked } from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { useCurriculumProgress } from '../hooks/useCurriculumProgress';
import { useMotion } from '../hooks/useMotion';
import { computeMasteryRecommendation } from '../utils/masteryRecommendations';
import { LessonCard } from '../components/lessons/LessonCard';
import { CurriculumSection } from '../components/curriculum/CurriculumSection';
import { AcademyHero } from '../components/curriculum/AcademyHero';
import { StagePathRow } from '../components/curriculum/StagePathRow';
import { StagePreviewModal } from '../components/curriculum/StagePreviewModal';

export function LessonsPage() {
  const navigate = useNavigate();
  const {
    sessions,
    keyboardStats,
    adaptiveProgress,
    timingStats,
    revisionSchedule,
    lessonsProgress,
  } = useApp();
  const curriculum = useCurriculumProgress();
  const motion = useMotion();

  const recommendation = useMemo(
    () =>
      computeMasteryRecommendation({
        stages: ALL_STAGES,
        stageProgress: curriculum.stageProgress,
        stageAttempts: curriculum.stageAttempts,
        stageUnlocks: curriculum.stageUnlocks,
        isUnlockedFn: (s) =>
          isStageUnlocked(s, curriculum.stageProgress, curriculum.stageUnlocks),
        sessions,
        keyboardStats,
        timingStats,
        adaptiveProgress,
        revisionSchedule,
      }),
    [
      curriculum.stageProgress,
      curriculum.stageAttempts,
      curriculum.stageUnlocks,
      sessions,
      keyboardStats,
      timingStats,
      adaptiveProgress,
      revisionSchedule,
    ]
  );

  const currentStage = recommendation.stage || ALL_STAGES[0];
  const currentSectionId = currentStage?.sectionId || 'intro-home-row';

  const [searchQuery, setSearchQuery] = useState('');
  const [openSectionOverride, setOpenSectionOverride] = useState(null);
  const [previewStage, setPreviewStage] = useState(null);
  const [showClassicTrack, setShowClassicTrack] = useState(false);
  const [classicCategoryId, setClassicCategoryId] = useState(LESSON_CATEGORIES[0].id);
  const jumpPendingRef = useRef(false);

  const matchingStages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const numMatch = q.match(/^(?:stage\s*#?|#)?(\d{1,3})$/i);
    if (numMatch) {
      const targetNum = Number(numMatch[1]);
      return ALL_STAGES.filter(
        (s) => s.stageNumber === targetNum || String(s.stageNumber).startsWith(String(targetNum))
      ).slice(0, 12);
    }
    return ALL_STAGES.filter((s) => {
      const keyHaystack = Array.isArray(s.newKeys) ? s.newKeys.join(' ') : '';
      return `${s.stageNumber} ${s.title} ${s.sectionTitle} ${keyHaystack}`
        .toLowerCase()
        .includes(q);
    }).slice(0, 12);
  }, [searchQuery]);

  const handleJumpToCurrent = () => {
    setSearchQuery('');
    jumpPendingRef.current = true;
    setOpenSectionOverride({ id: currentSectionId, nonce: Date.now() });
  };

  useEffect(() => {
    if (!jumpPendingRef.current || !currentStage) return undefined;
    jumpPendingRef.current = false;
    const raf = requestAnimationFrame(() => {
      const el = document.querySelector(`[data-stage-id="${currentStage.id}"]`);
      if (el) {
        el.scrollIntoView({
          behavior: motion.effectiveLevel === 'off' ? 'auto' : 'smooth',
          block: 'center',
        });
        el.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [openSectionOverride, currentStage, motion.effectiveLevel]);

  const activeClassicCategory =
    LESSON_CATEGORIES.find((c) => c.id === classicCategoryId) || LESSON_CATEGORIES[0];

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* Top: One Continue Stage X Card */}
      <AcademyHero
        stats={curriculum.stats}
        recommendation={recommendation}
        onStartStage={(stageId) => navigate(`/academy/${stageId}`)}
      />

      {/* Search + Jump to Current */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-55"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matchingStages.length > 0) {
                setPreviewStage(matchingStages[0]);
              }
            }}
            placeholder="Search stage #, title, key (e.g. 25, F, Tab)..."
            aria-label="Search stages"
            className="w-full min-h-11 rounded-xl border pl-9 pr-3 py-2 text-xs sm:text-sm font-semibold"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          />
        </div>

        <button
          type="button"
          data-testid="jump-to-current-btn"
          onClick={handleJumpToCurrent}
          className="min-h-11 px-4 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border-strong)',
            color: 'var(--kp-accent)',
          }}
        >
          <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Jump to current</span>
        </button>
      </div>

      {/* Live Search Matches */}
      {searchQuery.trim() && (
        <section
          aria-label="Search results"
          className="rounded-2xl border p-3.5 space-y-2.5"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
          }}
        >
          <div className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
            Matching Stages ({matchingStages.length})
          </div>
          {matchingStages.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
              No stages matched “{searchQuery}”.
            </p>
          ) : (
            <div className="space-y-2">
              {matchingStages.map((st) => (
                <StagePathRow
                  key={st.id}
                  stage={st}
                  progress={curriculum.stageProgress[st.id]}
                  unlocked={isStageUnlocked(
                    st,
                    curriculum.stageProgress,
                    curriculum.stageUnlocks
                  )}
                  isCurrent={currentStage?.id === st.id}
                  onInspect={setPreviewStage}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* 12-Chapter Accordion (only current chapter open by default) */}
      <CurriculumSection
        stageProgress={curriculum.stageProgress}
        stageUnlocks={curriculum.stageUnlocks}
        recommendedStageId={currentStage?.id || null}
        currentSectionId={currentSectionId}
        openSectionOverride={openSectionOverride}
        onInspectStage={setPreviewStage}
      />

      {/* Compact Secondary Practice Tracks (no duplicate stats/mascots) */}
      <section
        aria-label="Special practice tracks"
        className="rounded-2xl border p-3.5 sm:p-4 space-y-3"
        style={{
          backgroundColor: 'var(--kp-bg-elevated)',
          borderColor: 'var(--kp-border)',
        }}
      >
        <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
          Special Practice
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/programmer')}
            className="min-h-11 rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
            }}
          >
            <span className="inline-flex items-center gap-2 text-xs font-extrabold">
              <Code2 className="w-4 h-4 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              Programmer Mode
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kp-text-soft)' }} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/weak-keys')}
            className="min-h-11 rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
            }}
          >
            <span className="inline-flex items-center gap-2 text-xs font-extrabold">
              <Target className="w-4 h-4 shrink-0" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
              Weak-Key Practice
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kp-text-soft)' }} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setShowClassicTrack((v) => !v)}
            aria-expanded={showClassicTrack}
            className="min-h-11 rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: showClassicTrack ? 'var(--kp-accent)' : 'var(--kp-border)',
            }}
          >
            <span className="inline-flex items-center gap-2 text-xs font-extrabold">
              <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              Classic {ALL_LESSONS.length} Lessons
            </span>
            <span className="text-[11px] font-bold" style={{ color: 'var(--kp-accent)' }}>
              {showClassicTrack ? 'Hide' : 'Show'}
            </span>
          </button>
        </div>

        {showClassicTrack && (
          <div className="pt-2 space-y-3 border-t" style={{ borderColor: 'var(--kp-border)' }}>
            <div className="flex flex-wrap gap-1.5">
              {LESSON_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setClassicCategoryId(cat.id)}
                  className="min-h-9 px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor:
                      cat.id === activeClassicCategory.id
                        ? 'var(--kp-accent)'
                        : 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color:
                      cat.id === activeClassicCategory.id
                        ? 'var(--kp-accent-contrast)'
                        : 'var(--kp-text-muted)',
                  }}
                >
                  {cat.title}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeClassicCategory.lessons.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  progress={lessonsProgress[lesson.id]}
                  unlocked={isLessonUnlocked(lesson, lessonsProgress)}
                  onStart={(id) => navigate(`/lessons/${id}`)}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Stage Details Modal (opened when tapping any row or search match) */}
      <StagePreviewModal
        stage={previewStage}
        progress={previewStage ? curriculum.stageProgress[previewStage.id] : null}
        unlocked={
          previewStage
            ? isStageUnlocked(
                previewStage,
                curriculum.stageProgress,
                curriculum.stageUnlocks
              )
            : true
        }
        isOpen={Boolean(previewStage)}
        onClose={() => setPreviewStage(null)}
        onStart={(stageId) => {
          setPreviewStage(null);
          navigate(`/academy/${stageId}`);
        }}
      />
    </div>
  );
}
