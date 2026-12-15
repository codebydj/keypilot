import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CURRICULUM_SECTIONS, getStagesBySection, isStageUnlocked } from '../../data/curriculum';
import { computeSectionProgress } from '../../utils/curriculumMetrics';
import { StageCard } from './StageCard';

const STAGES_PER_PAGE = 20;

export function CurriculumSection({ stageProgress, stageUnlocks, onOpenStage }) {
  const [selectedSectionId, setSelectedSectionId] = useState(CURRICULUM_SECTIONS[0].id);
  const [page, setPage] = useState(0);

  const activeSection =
    CURRICULUM_SECTIONS.find((s) => s.id === selectedSectionId) || CURRICULUM_SECTIONS[0];

  const sectionStages = useMemo(
    () => getStagesBySection(activeSection.id),
    [activeSection.id]
  );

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
      {/* 12 Curriculum Sections Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {CURRICULUM_SECTIONS.map((sec) => {
          const stages = getStagesBySection(sec.id);
          const prog = computeSectionProgress(stages, stageProgress);
          const isSelected = sec.id === activeSection.id;

          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => handleSelectSection(sec.id)}
              aria-pressed={isSelected}
              className="text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-2"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: isSelected ? 'var(--kp-accent)' : 'var(--kp-border)',
                boxShadow: isSelected ? '0 0 0 2px var(--kp-accent)' : 'var(--kp-shadow)',
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                <span style={{ color: 'var(--kp-accent)' }}>{sec.rangeLabel}</span>
                <span style={{ color: 'var(--kp-text-soft)' }}>{sec.difficulty}</span>
              </div>
              <div className="text-sm font-extrabold leading-snug">{sec.title}</div>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {visibleStages.map((stage) => (
            <StageCard
              key={stage.id}
              stage={stage}
              progress={stageProgress[stage.id]}
              unlocked={isStageUnlocked(stage, stageProgress, stageUnlocks)}
              onOpen={onOpenStage}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
