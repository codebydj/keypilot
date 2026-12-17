import { useState, useMemo, useEffect } from 'react';
import { ChevronDown, CheckCircle2, Lock } from 'lucide-react';
import { CURRICULUM_SECTIONS, getStagesBySection, isStageUnlocked } from '../../data/curriculum';
import { getBannerIdForChapter } from '../../data/art/artManifest';
import { computeSectionProgress } from '../../utils/curriculumMetrics';
import {
  groupStagesForChapterPath,
  resolveStageDifficultyTier,
} from '../../utils/lessonPresentation';
import { BannerStrip } from '../art/BannerStrip';
import { DifficultyBadge } from './DifficultyBadge';
import { StagePathRow } from './StagePathRow';

/**
 * 12 Chapters Accordion: only the active/selected chapter is open at a time.
 * Inside an open chapter, renders responsive stage cards grouped by key pair
 * (Learn -> Review -> Practice) and unit checkpoints.
 */
export function CurriculumSection({
  stageProgress,
  stageUnlocks,
  recommendedStageId = null,
  currentSectionId = null,
  openSectionOverride = null,
  onInspectStage,
}) {
  const defaultSectionId = currentSectionId || CURRICULUM_SECTIONS[0].id;
  const [openSectionId, setOpenSectionId] = useState(defaultSectionId);

  useEffect(() => {
    if (openSectionOverride?.id) {
      setOpenSectionId(openSectionOverride.id);
    }
  }, [openSectionOverride]);

  const toggleChapter = (sectionId) => {
    setOpenSectionId((prev) => (prev === sectionId ? null : sectionId));
  };

  const stagesBySection = useMemo(() => {
    const map = {};
    for (const sec of CURRICULUM_SECTIONS) {
      map[sec.id] = getStagesBySection(sec.id);
    }
    return map;
  }, []);

  return (
    <section aria-label="Academy chapters" className="space-y-2.5" data-testid="chapters-accordion">
      {CURRICULUM_SECTIONS.map((sec, idx) => {
        const stages = stagesBySection[sec.id] || [];
        const prog = computeSectionProgress(stages, stageProgress);
        const sectionUnlocked = stages[0]
          ? isStageUnlocked(stages[0], stageProgress, stageUnlocks)
          : true;
        const isCurrent = sec.id === defaultSectionId;
        const isDone = prog.total > 0 && prog.completed >= prog.total;
        const isOpen = openSectionId === sec.id;
        const tier = resolveStageDifficultyTier({
          difficulty: sec.difficulty,
          stageNumber: sec.startStage,
        });
        const bannerId = getBannerIdForChapter(idx + 1);
        const pathGroups = isOpen ? groupStagesForChapterPath(stages) : [];

        return (
          <div
            key={sec.id}
            data-chapter-id={sec.id}
            data-chapter-open={isOpen ? 'true' : 'false'}
            className="kp-glass-panel rounded-2xl border overflow-hidden transition-all duration-200"
            style={{
              borderColor: isOpen
                ? 'var(--kp-accent)'
                : isCurrent
                ? 'var(--kp-border-strong)'
                : 'var(--kp-border)',
              boxShadow: isOpen
                ? 'var(--kp-glass-shadow), 0 0 0 1px color-mix(in srgb, var(--kp-accent) 22%, transparent)'
                : undefined,
            }}
          >
            {/* Chapter Accordion Header */}
            <BannerStrip
              bannerId={bannerId}
              mode="header"
              heightClass="min-h-16 py-0"
              className="kp-chapter-banner rounded-none border-0"
            >
              <button
                type="button"
                onClick={() => toggleChapter(sec.id)}
                aria-expanded={isOpen}
                className={`w-full min-h-16 px-1 sm:px-2 lg:px-3 py-3.5 text-left flex flex-wrap items-center justify-between gap-3 cursor-pointer ${
                  !sectionUnlocked ? 'opacity-75' : ''
                }`}
                style={{
                  backgroundColor: isOpen
                    ? 'color-mix(in srgb, var(--kp-accent) 8%, transparent)'
                    : 'transparent',
                }}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className="w-7 h-7 rounded-full border text-xs font-extrabold inline-flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isDone
                        ? 'var(--kp-success)'
                        : isCurrent
                        ? 'var(--kp-accent)'
                        : 'var(--kp-bg-subtle)',
                      borderColor: isDone
                        ? 'var(--kp-success)'
                        : isCurrent
                        ? 'var(--kp-accent)'
                        : 'var(--kp-border)',
                      color:
                        isDone || isCurrent
                          ? 'var(--kp-accent-contrast)'
                          : 'var(--kp-text-muted)',
                    }}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    ) : !sectionUnlocked ? (
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      idx + 1
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm sm:text-base font-extrabold truncate">
                        {sec.title}
                      </span>
                      <span className="text-[11px] font-mono-typing" style={{ color: 'var(--kp-text-soft)' }}>
                        {sec.rangeLabel}
                      </span>
                      {isCurrent && (
                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: 'var(--kp-accent)',
                            color: 'var(--kp-accent-contrast)',
                          }}
                        >
                          Current
                        </span>
                      )}
                      {isDone && (
                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: 'var(--kp-bg-elevated)',
                            color: 'var(--kp-success)',
                          }}
                        >
                          Done
                        </span>
                      )}
                    </div>
                    <p className="text-xs truncate" style={{ color: 'var(--kp-text-muted)' }}>
                      {sec.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden sm:block">
                    <DifficultyBadge tier={tier} />
                  </div>
                  <div className="w-24 space-y-1">
                    <div className="flex justify-between text-[11px] font-bold font-mono-typing" style={{ color: 'var(--kp-text-muted)' }}>
                      <span>{prog.completed}/{prog.total}</span>
                      <span>{prog.pct}%</span>
                    </div>
                    <progress
                      className="kp-progress"
                      value={prog.pct}
                      max={100}
                      aria-label={`${sec.title} progress`}
                    />
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--kp-text-muted)' }}
                    aria-hidden="true"
                  />
                </div>
              </button>
            </BannerStrip>

            {/* Open Chapter: Vertical Path Grouped by Key Pair (Learn -> Review -> Practice) */}
            {isOpen && (
              <div
                className="p-4 sm:p-5 lg:p-6 border-t space-y-5"
                style={{ borderColor: 'var(--kp-border)' }}
              >
                {pathGroups.map((group) => (
                  <div key={group.id} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-extrabold uppercase tracking-wider"
                          style={{ color: 'var(--kp-accent)' }}
                        >
                          {group.title}
                        </span>
                        {group.rangeLabel && (
                          <span className="text-[11px] font-mono-typing" style={{ color: 'var(--kp-text-soft)' }}>
                            {group.rangeLabel}
                          </span>
                        )}
                      </div>
                      {group.keys?.length > 0 && (
                        <div className="flex items-center gap-1">
                          {group.keys.map((k) => (
                            <kbd
                              key={k}
                              className="px-1.5 py-0.5 rounded border text-[10px] font-mono-typing font-bold"
                              style={{
                                backgroundColor: 'var(--kp-bg-subtle)',
                                borderColor: 'var(--kp-border)',
                                color: 'var(--kp-text)',
                              }}
                            >
                              {k}
                            </kbd>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {group.stages.map((stage) => (
                        <StagePathRow
                          key={stage.id}
                          variant="card"
                          stage={stage}
                          progress={stageProgress[stage.id]}
                          unlocked={isStageUnlocked(stage, stageProgress, stageUnlocks)}
                          isCurrent={recommendedStageId === stage.id}
                          onInspect={onInspectStage}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
