import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Sparkles, ArrowRight, Filter, Award, Search, Lock, Code2, Target } from 'lucide-react';
import {
  LESSON_CATEGORIES,
  ALL_LESSONS,
  DIFFICULTY_LEVELS,
  isLessonUnlocked,
} from '../data/lessons';
import { ALL_STAGES, isStageUnlocked } from '../data/curriculum';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { useCurriculumProgress } from '../hooks/useCurriculumProgress';
import { useAdaptiveLearning } from '../hooks/useAdaptiveLearning';
import { computeMasteryRecommendation } from '../utils/masteryRecommendations';
import { CategoryCard } from '../components/lessons/CategoryCard';
import { LessonCard } from '../components/lessons/LessonCard';
import { CurriculumSection } from '../components/curriculum/CurriculumSection';
import { AcademyHero } from '../components/curriculum/AcademyHero';
import { SceneBackdrop } from '../components/art/SceneBackdrop';
import { CharacterDisplay } from '../components/companion/CharacterDisplay';
import { MangaBubble } from '../components/companion/MangaBubble';
import { pickYukiDialogue } from '../data/companion/dialogue';

export function LessonsPage() {
  const navigate = useNavigate();
  const {
    lessonsProgress,
    summary,
    animalRankStatus,
    sessions,
    keyboardStats,
    adaptiveProgress,
    timingStats,
    revisionSchedule,
  } = useApp();
  const { levelInfo } = useGamificationContext();
  const curriculum = useCurriculumProgress();
  const adaptive = useAdaptiveLearning();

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

  const [viewMode, setViewMode] = useState('academy'); // 'academy' | 'classic'
  const [selectedCategoryId, setSelectedCategoryId] = useState('home-row');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [jumpQuery, setJumpQuery] = useState('');

  const matchingStages = useMemo(() => {
    const q = jumpQuery.trim().toLowerCase();
    if (!q) return [];
    const numMatch = q.match(/^(?:stage\s*#?|s)?(\d{1,3})$/i);
    if (numMatch) {
      const targetNum = Number(numMatch[1]);
      return ALL_STAGES.filter(
        (s) => s.stageNumber === targetNum || String(s.stageNumber).startsWith(String(targetNum))
      ).slice(0, 8);
    }
    return ALL_STAGES.filter((s) =>
      `${s.stageNumber} ${s.title} ${s.sectionTitle}`.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [jumpQuery]);

  const completedTotal = useMemo(
    () => ALL_LESSONS.filter((l) => lessonsProgress[l.id]?.completed).length,
    [lessonsProgress]
  );

  const overallPct = ALL_LESSONS.length
    ? Math.round((completedTotal / ALL_LESSONS.length) * 100)
    : 0;

  const recommendedLesson = useMemo(() => {
    return (
      ALL_LESSONS.find(
        (lesson) =>
          !lessonsProgress[lesson.id]?.completed &&
          isLessonUnlocked(lesson, lessonsProgress)
      ) || ALL_LESSONS[0]
    );
  }, [lessonsProgress]);

  const activeCategory =
    LESSON_CATEGORIES.find((c) => c.id === selectedCategoryId) || LESSON_CATEGORIES[0];

  const filteredLessons = useMemo(() => {
    const q = jumpQuery.trim().toLowerCase();
    const baseList = q ? ALL_LESSONS : activeCategory.lessons;
    return baseList.filter((lesson) => {
      if (difficultyFilter !== 'ALL' && lesson.difficulty !== difficultyFilter) return false;
      if (!q) return true;
      return `${lesson.title} ${lesson.categoryId} level ${lesson.level}`.toLowerCase().includes(q);
    });
  }, [activeCategory, difficultyFilter, jumpQuery]);

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher over faint Theme Scene */}
      <div
        className="kp-glass-raised relative overflow-hidden rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3"
      >
        <SceneBackdrop opacity={0.64} />
        <div className="relative z-10">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Typing Academy &amp; Lessons
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            {ALL_STAGES.length}-stage progressive academy plus 36 classic row-by-row lessons.
          </p>
        </div>

        <div
          className="relative z-10 inline-flex items-center gap-1 rounded-xl p-1 border"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
          }}
          role="tablist"
          aria-label="Curriculum mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'academy'}
            onClick={() => setViewMode('academy')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            style={{
              backgroundColor: viewMode === 'academy' ? 'var(--kp-bg-elevated)' : 'transparent',
              color: viewMode === 'academy' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
            }}
          >
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            {ALL_STAGES.length}-Stage Academy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'classic'}
            onClick={() => setViewMode('classic')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            style={{
              backgroundColor: viewMode === 'classic' ? 'var(--kp-bg-elevated)' : 'transparent',
              color: viewMode === 'classic' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
            }}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Classic 36 Lessons
          </button>
        </div>
      </div>

      {/* Stage / Lesson Quick Search & Jump */}
      <div className="space-y-2">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-55" aria-hidden="true" />
          <input
            type="search"
            value={jumpQuery}
            onChange={(e) => setJumpQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && viewMode === 'academy' && matchingStages.length > 0) {
                const firstUnlocked = matchingStages.find((s) =>
                  isStageUnlocked(s, curriculum.stageProgress, curriculum.stageUnlocks)
                );
                if (firstUnlocked) navigate(`/academy/${firstUnlocked.id}`);
              }
            }}
            placeholder={
              viewMode === 'academy'
                ? 'Jump to stage # or name (e.g. “25” or “Top Row”)...'
                : 'Filter lessons by title, row, or level...'
            }
            aria-label="Search stages or lessons"
            className="w-full min-h-10 rounded-xl border pl-9 pr-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          />
        </div>

        {viewMode === 'academy' && jumpQuery.trim() && (
          <div
            className="rounded-2xl border p-3 space-y-2"
            style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
          >
            <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
              Stage Search Results ({matchingStages.length})
            </div>
            {matchingStages.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                No stages matched “{jumpQuery}”.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {matchingStages.map((st) => {
                  const unlocked = isStageUnlocked(
                    st,
                    curriculum.stageProgress,
                    curriculum.stageUnlocks
                  );
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => navigate(`/academy/${st.id}`)}
                      className={`min-h-11 rounded-xl border px-3 py-2 text-left flex items-center justify-between gap-2 text-xs font-bold ${
                        unlocked ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                      }`}
                      style={{
                        backgroundColor: 'var(--kp-bg-subtle)',
                        borderColor: unlocked ? 'var(--kp-border-strong)' : 'var(--kp-border)',
                      }}
                    >
                      <span className="truncate">
                        #{st.stageNumber}: {st.title}
                      </span>
                      {unlocked ? (
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {viewMode === 'academy' ? (
        <div className="space-y-6">
          <AcademyHero
            stats={curriculum.stats}
            streakDays={summary.streakDays}
            levelInfo={levelInfo}
            animalStatus={animalRankStatus?.current}
            recommendation={recommendation}
            stageProgress={curriculum.stageProgress}
            onStartStage={(stageId) => navigate(`/academy/${stageId}`)}
          />

          <CurriculumSection
            stageProgress={curriculum.stageProgress}
            stageUnlocks={curriculum.stageUnlocks}
            recommendedStageId={recommendation.stage?.id || null}
            currentSectionId={recommendation.stage?.sectionId || null}
            onOpenStage={(stageId) => navigate(`/academy/${stageId}`)}
          />
        </div>
      ) : (
        /* Classic Phase 2 36 Lessons View */
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <section
              className="lg:col-span-2 rounded-2xl border p-6 space-y-4"
              style={{
                background: 'var(--kp-hero-gradient)',
                borderColor: 'var(--kp-border)',
                boxShadow: 'var(--kp-shadow)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border"
                  style={{
                    backgroundColor: 'var(--kp-bg-elevated)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-accent)',
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Classic Curriculum Progress
                </span>
                <span className="text-xs font-extrabold">
                  {completedTotal} of {ALL_LESSONS.length} lessons completed ({overallPct}%)
                </span>
              </div>

              <h2 className="text-xl font-extrabold leading-snug">
                Master one row at a time with guided, progressive drills.
              </h2>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <CharacterDisplay
                  character="codex"
                  expression={completedTotal > 0 ? 'yuki-explain' : 'yuki-stand'}
                  size={104}
                  variant="main"
                  animate="float"
                  priority
                  alt={completedTotal > 0 ? 'Yuki the Archivist explaining Classic lessons' : 'Yuki the Archivist'}
                />
                <div className="min-w-0 flex-1">
                  <MangaBubble
                    variant="teaching"
                    tailPosition="left"
                    speaker="Yuki • Archivist"
                    badge="Row-by-Row Track"
                    compact
                  >
                    {pickYukiDialogue({
                      completedLessons: completedTotal,
                      totalLessons: ALL_LESSONS.length,
                    })}
                  </MangaBubble>
                </div>
              </div>

              <progress
                className="kp-progress"
                value={overallPct}
                max={100}
                aria-label="Overall classic curriculum completion"
              />
            </section>

            <section
              aria-label="Continue learning"
              className="rounded-2xl border p-6 flex flex-col justify-between gap-4"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border)',
                boxShadow: 'var(--kp-shadow)',
              }}
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Continue Learning</span>
                </div>
                <h3 className="text-lg font-extrabold">{recommendedLesson.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                  {recommendedLesson.objective}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/lessons/${recommendedLesson.id}`)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
                style={{
                  backgroundColor: 'var(--kp-accent)',
                  color: 'var(--kp-accent-contrast)',
                }}
              >
                Start Lesson
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </section>
          </div>

          <section aria-label="Lesson categories" className="space-y-3">
            <h2 className="text-base font-bold">Keyboard Categories</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {LESSON_CATEGORIES.map((category) => {
                const doneCount = category.lessons.filter(
                  (l) => lessonsProgress[l.id]?.completed
                ).length;
                return (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    completedCount={doneCount}
                    totalCount={category.lessons.length}
                    isSelected={category.id === selectedCategoryId}
                    onSelect={setSelectedCategoryId}
                  />
                );
              })}
            </div>
          </section>

          <section aria-label="Category lessons" className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">{activeCategory.title} Lessons</h2>
                <p className="text-xs font-mono-typing" style={{ color: 'var(--kp-text-muted)' }}>
                  Keys: {activeCategory.keysPreview}
                </p>
              </div>

              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                }}
                role="group"
                aria-label="Difficulty filter"
              >
                <span className="px-2 text-xs font-semibold inline-flex items-center gap-1" style={{ color: 'var(--kp-text-soft)' }}>
                  <Filter className="w-3 h-3" aria-hidden="true" />
                </span>
                {DIFFICULTY_LEVELS.map((level) => {
                  const isActive = difficultyFilter === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setDifficultyFilter(level)}
                      aria-pressed={isActive}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
                      style={{
                        backgroundColor: isActive ? 'var(--kp-bg-elevated)' : 'transparent',
                        color: isActive ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                      }}
                    >
                      {level === 'ALL' ? 'All' : level.charAt(0) + level.slice(1).toLowerCase()}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLessons.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  progress={lessonsProgress[lesson.id]}
                  unlocked={isLessonUnlocked(lesson, lessonsProgress)}
                  onStart={(id) => navigate(`/lessons/${id}`)}
                />
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Special Practice Section (Optional tracks outside the main Academy path) */}
      <section
        aria-label="Special practice tracks"
        className="rounded-2xl border p-4 sm:p-5 space-y-3"
        style={{
          backgroundColor: 'var(--kp-bg-elevated)',
          borderColor: 'var(--kp-border-strong)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold">Special Practice</h2>
            <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
              Optional focused tracks — not required to progress through the main Academy.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            className="rounded-xl border p-4 flex flex-col justify-between gap-3"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border-strong)',
            }}
          >
            <div className="flex items-start gap-3">
              <span
                className="p-2 rounded-xl border shrink-0"
                style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
              >
                <Code2 className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <div className="text-sm font-extrabold">Programmer Mode</div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                  Code syntax, brackets, operators, and indentation drills across real snippets.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['C++', 'JavaScript', 'Python', 'Symbols'].map((lang) => (
                    <span
                      key={lang}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                      style={{
                        backgroundColor: 'var(--kp-bg-elevated)',
                        borderColor: 'var(--kp-border)',
                        color: 'var(--kp-text-muted)',
                      }}
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/programmer')}
              className="min-h-10 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              <span>Start Practice</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="rounded-xl border p-4 flex flex-col justify-between gap-3"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border-strong)',
            }}
          >
            <div className="flex items-start gap-3">
              <span
                className="p-2 rounded-xl border shrink-0"
                style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
              >
                <Target className="w-4 h-4" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
              </span>
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-extrabold">Adaptive Weak-Key Practice</span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                    style={{
                      backgroundColor: 'var(--kp-bg-elevated)',
                      borderColor: 'var(--kp-border)',
                      color: adaptive.weakKeys.length > 0 ? 'var(--kp-accent-pink)' : 'var(--kp-text-soft)',
                    }}
                  >
                    {adaptive.weakKeys.length > 0
                      ? `${adaptive.weakKeys.length} keys need practice`
                      : 'Analyzing'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                  {adaptive.weakKeys.length > 0
                    ? `Recommended drill targets: ${adaptive.weakKeys.slice(0, 4).map((k) => k.key.toUpperCase()).join(', ')}`
                    : adaptive.recommendations[0]?.text || 'Practice more stages to detect weak keys automatically.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/weak-keys')}
              className="min-h-10 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border-strong)',
                color: 'var(--kp-text)',
              }}
            >
              <span>Start Drill</span>
              <ArrowRight className="w-3.5 h-3.5" style={{ color: 'var(--kp-accent-pink)' }} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
