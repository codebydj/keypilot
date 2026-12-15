import { useState, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Lock, Unlock, CheckCircle2, Map, LayoutGrid } from 'lucide-react';
import { CURRICULUM_SECTIONS, getStagesBySection, isStageUnlocked } from '../../data/curriculum';
import { getBannerIdForChapter } from '../../data/art/artManifest';
import { computeSectionProgress } from '../../utils/curriculumMetrics';
import { resolveStageDifficultyTier } from '../../utils/lessonPresentation';
import { pickContextualDialogue } from '../../data/companion/dialogue';
import { BannerStrip } from '../art/BannerStrip';
import { HanaCompanion } from '../companion/HanaCompanion';
import { PipCompanion } from '../companion/PipCompanion';
import { AcademyStageCard } from './AcademyStageCard';
import { DifficultyBadge } from './DifficultyBadge';
import { StagePreviewModal } from './StagePreviewModal';

const STAGES_PER_PAGE = 20;

export function CurriculumSection({
  stageProgress,
  stageUnlocks,
  recommendedStageId = null,
  currentSectionId = null,
  onOpenStage,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedSectionId, setSelectedSectionId] = useState(
    currentSectionId || CURRICULUM_SECTIONS[0].id
  );
  const [page, setPage] = useState(0);
  const [chapterLayout, setChapterLayout] = useState('map'); // 'map' | 'grid'
  const [previewStage, setPreviewStage] = useState(null);

  const activeSection =
    CURRICULUM_SECTIONS.find((s) => s.id === selectedSectionId) || CURRICULUM_SECTIONS[0];

  const activeSectionIdx = CURRICULUM_SECTIONS.findIndex((s) => s.id === activeSection.id);
  const sectionStages = useMemo(
    () => getStagesBySection(activeSection.id),
    [activeSection.id]
  );
  const activeSectionProgress = computeSectionProgress(sectionStages, stageProgress);
  const activeSectionUnlocked = sectionStages[0]
    ? isStageUnlocked(sectionStages[0], stageProgress, stageUnlocks)
    : true;
  const activeChapterCompleted =
    activeSectionProgress.total > 0 && activeSectionProgress.completed >= activeSectionProgress.total;

  const totalPages = Math.max(1, Math.ceil(sectionStages.length / STAGES_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleStages = sectionStages.slice(
    safePage * STAGES_PER_PAGE,
    (safePage + 1) * STAGES_PER_PAGE
  );

  const handleSelectSection = (id) => {
    setSelectedSectionId(id);
    setPage(0);
  };

  return (
    <div className="space-y-6">
      {/* 12 Curriculum Chapters Header + Map / Grid Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold">Academy Chapters (1–12)</h2>
          <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            Follow the 12-chapter path or pick any unlocked chapter to practice.
          </p>
        </div>
        <div
          className="inline-flex items-center gap-1 rounded-xl p-1 border"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          role="group"
          aria-label="Chapter view layout"
        >
          <button
            type="button"
            onClick={() => setChapterLayout('map')}
            aria-pressed={chapterLayout === 'map'}
            className="min-h-9 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: chapterLayout === 'map' ? 'var(--kp-bg-elevated)' : 'transparent',
              color: chapterLayout === 'map' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
            }}
          >
            <Map className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Chapter Map</span>
          </button>
          <button
            type="button"
            onClick={() => setChapterLayout('grid')}
            aria-pressed={chapterLayout === 'grid'}
            className="min-h-9 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: chapterLayout === 'grid' ? 'var(--kp-bg-elevated)' : 'transparent',
              color: chapterLayout === 'grid' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
            }}
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Compact Grid</span>
          </button>
        </div>
      </div>

      {/* 12 Curriculum Sections Selector (Chapter Map or Compact Grid) */}
      <div
        className={
          chapterLayout === 'map'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5'
            : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3'
        }
      >
        {CURRICULUM_SECTIONS.map((sec, idx) => {
          const stages = getStagesBySection(sec.id);
          const prog = computeSectionProgress(stages, stageProgress);
          const sectionUnlocked = stages[0]
            ? isStageUnlocked(stages[0], stageProgress, stageUnlocks)
            : true;
          const isSelected = sec.id === activeSection.id;
          const isCurrent = sec.id === currentSectionId;
          const isChapterDone = prog.total > 0 && prog.completed >= prog.total;
          const bannerId = getBannerIdForChapter(idx + 1);
          const tier = resolveStageDifficultyTier({
            difficulty: sec.difficulty,
            stageNumber: sec.startStage,
          });

          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => handleSelectSection(sec.id)}
              aria-pressed={isSelected}
              className={`text-left p-3.5 transition-all cursor-pointer space-y-2.5 relative overflow-hidden ${
                isCurrent || isSelected ? 'kp-glass-hero' : 'kp-glass-panel'
              } ${sectionUnlocked ? '' : 'opacity-80'}`}
            >
              <BannerStrip bannerId={bannerId} mode="chapter" quiet={!sectionUnlocked} heightClass="h-24">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold w-full">
                  <span
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full backdrop-blur-sm border"
                    style={{
                      backgroundColor: 'var(--kp-glass-bg-strong)',
                      borderColor: 'var(--kp-glass-border)',
                      color: 'var(--kp-accent)',
                    }}
                  >
                    <span
                      className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-extrabold border"
                      style={{
                        backgroundColor: isChapterDone
                          ? 'var(--kp-success)'
                          : isCurrent
                          ? 'var(--kp-accent)'
                          : 'var(--kp-bg-subtle)',
                        borderColor: 'var(--kp-border)',
                        color: isChapterDone || isCurrent ? 'var(--kp-accent-contrast)' : 'var(--kp-accent)',
                      }}
                    >
                      {isChapterDone ? <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> : idx + 1}
                    </span>
                    <span>{sec.rangeLabel}</span>
                  </span>
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full backdrop-blur-sm border"
                    style={{
                      backgroundColor: 'var(--kp-glass-bg-strong)',
                      borderColor: 'var(--kp-glass-border)',
                      color: 'var(--kp-text-soft)',
                    }}
                  >
                    {sectionUnlocked ? (
                      <Unlock className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3 h-3" aria-hidden="true" />
                    )}
                    <DifficultyBadge tier={tier} />
                  </span>
                </div>
              </BannerStrip>

              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-extrabold leading-snug">{sec.title}</div>
                {isCurrent && (
                  <span
                    className="text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-accent)' }}
                  >
                    Current
                  </span>
                )}
              </div>

              {chapterLayout === 'map' && (
                <p className="text-xs line-clamp-1" style={{ color: 'var(--kp-text-muted)' }}>
                  {sec.description}
                </p>
              )}

              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[11px] font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                  <span>
                    {prog.completed} / {prog.total}
                  </span>
                  <span>{prog.pct}%</span>
                </div>
                <progress
                  className="kp-progress"
                  value={prog.pct}
                  max={100}
                  aria-label={`${sec.title} progress`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Section Stages with Pagination */}
      <div className="space-y-4">
        {activeChapterCompleted && (
          <HanaCompanion
            expression="celebrate"
            size={96}
            variant="main"
            title="Chapter Mastered"
            badgeText="Complete"
            message={pickContextualDialogue('chapter_complete', {
              sectionTitle: activeSection.title,
              stageNumber: activeSection.startStage,
            })}
            framed={false}
          />
        )}
        {!activeSectionUnlocked && (
          <PipCompanion
            expression="thinking"
            size={84}
            variant="main"
            title="Pip • Unlock Info"
            badgeText="Chapter Locked"
            message={pickContextualDialogue('locked_stage', {
              previousLabel: `Chapter ${Math.max(1, activeSectionIdx)}`,
            })}
          />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">
              {activeSection.title} ({activeSection.rangeLabel})
            </h2>
            <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
              {activeSection.description}
            </p>
          </div>

          {totalPages > 1 && (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded-lg border disabled:opacity-40 cursor-pointer"
                style={{ borderColor: 'var(--kp-border)', backgroundColor: 'var(--kp-bg-elevated)' }}
                aria-label="Previous stages page"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-xs font-bold" style={{ color: 'var(--kp-text-muted)' }}>
                Page {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="p-1.5 rounded-lg border disabled:opacity-40 cursor-pointer"
                style={{ borderColor: 'var(--kp-border)', backgroundColor: 'var(--kp-bg-elevated)' }}
                aria-label="Next stages page"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <motion.div
          key={`${activeSection.id}_${safePage}`}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {visibleStages.map((stage) => (
            <AcademyStageCard
              key={stage.id}
              stage={stage}
              progress={stageProgress[stage.id]}
              unlocked={isStageUnlocked(stage, stageProgress, stageUnlocks)}
              isRecommended={recommendedStageId === stage.id}
              onOpen={onOpenStage}
              onPreview={setPreviewStage}
            />
          ))}
        </motion.div>
      </div>

      <StagePreviewModal
        stage={previewStage}
        progress={previewStage ? stageProgress[previewStage.id] : null}
        isOpen={Boolean(previewStage)}
        onClose={() => setPreviewStage(null)}
        onStart={(stageId) => {
          setPreviewStage(null);
          onOpenStage(stageId);
        }}
      />
    </div>
  );
}
