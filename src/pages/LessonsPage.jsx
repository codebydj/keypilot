import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Sparkles, ArrowRight, Filter, Star, Award } from 'lucide-react';
import {
  LESSON_CATEGORIES,
  ALL_LESSONS,
  DIFFICULTY_LEVELS,
  isLessonUnlocked,
} from '../data/lessons';
import { useApp } from '../context/AppContext';
import { useCurriculumProgress } from '../hooks/useCurriculumProgress';
import { CategoryCard } from '../components/lessons/CategoryCard';
import { LessonCard } from '../components/lessons/LessonCard';
import { CurriculumSection } from '../components/curriculum/CurriculumSection';

export function LessonsPage() {
  const navigate = useNavigate();
  const { lessonsProgress, summary } = useApp();
  const curriculum = useCurriculumProgress();

  const [viewMode, setViewMode] = useState('academy'); // 'academy' | 'classic'
  const [selectedCategoryId, setSelectedCategoryId] = useState('home-row');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');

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
    return activeCategory.lessons.filter(
      (lesson) => difficultyFilter === 'ALL' || lesson.difficulty === difficultyFilter
    );
  }, [activeCategory, difficultyFilter]);

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Typing Academy & Lessons
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            600-stage progressive academy plus 36 classic row-by-row lessons.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl p-1 border"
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
            600-Stage Academy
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

      {viewMode === 'academy' ? (
        <div className="space-y-6">
          {/* Academy Overview + Continue Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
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
                  KeyPilot Academy Progress
                </span>
                <span className="text-xs font-extrabold">
                  {curriculum.stats.completedStages} / {curriculum.stats.totalStages} stages (
                  {curriculum.stats.completionPct}%)
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="rounded-xl p-3 border" style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>Stars Earned</div>
                  <div className="text-lg font-extrabold flex items-center gap-1 mt-0.5">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" aria-hidden="true" />
                    {curriculum.stats.totalStars}
                  </div>
                </div>
                <div className="rounded-xl p-3 border" style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>Best WPM</div>
                  <div className="text-lg font-extrabold mt-0.5">
                    {curriculum.stats.bestWpm > 0 ? `${curriculum.stats.bestWpm}` : '—'}
                  </div>
                </div>
                <div className="rounded-xl p-3 border" style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>Avg Best Acc</div>
                  <div className="text-lg font-extrabold mt-0.5">
                    {curriculum.stats.avgBestAccuracy > 0 ? `${curriculum.stats.avgBestAccuracy}%` : '—'}
                  </div>
                </div>
                <div className="rounded-xl p-3 border" style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}>
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-soft)' }}>Streak</div>
                  <div className="text-lg font-extrabold mt-0.5">{summary.streakDays}d</div>
                </div>
              </div>

              <progress
                className="kp-progress"
                value={curriculum.stats.completionPct}
                max={100}
                aria-label="Overall academy completion"
              />
            </motion.section>

            {/* Current Stage Card */}
            <section
              aria-label="Current stage"
              className="rounded-2xl border p-6 flex flex-col justify-between gap-4"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border)',
                boxShadow: 'var(--kp-shadow)',
              }}
            >
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--kp-accent)' }}>
                  Current Stage • #{curriculum.currentStage.stageNumber}
                </div>
                <h2 className="text-lg font-extrabold">{curriculum.currentStage.title}</h2>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
                  {curriculum.currentStage.objective}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/academy/${curriculum.currentStage.id}`)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer transition-transform hover:scale-[1.01]"
                style={{
                  backgroundColor: 'var(--kp-accent)',
                  color: 'var(--kp-accent-contrast)',
                }}
              >
                Play Stage {curriculum.currentStage.stageNumber}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </section>
          </div>

          <CurriculumSection
            stageProgress={curriculum.stageProgress}
            stageUnlocks={curriculum.stageUnlocks}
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
    </div>
  );
}
