import { useState, useMemo, useEffect } from 'react';
import { ChevronDown, CheckCircle2, Lock } from 'lucide-react';
import { CURRICULUM_SECTIONS, getStagesBySection, isStageUnlocked } from '../../data/curriculum';
import { computeSectionProgress } from '../../utils/curriculumMetrics';
import {
  groupStagesForChapterPath,
  resolveStageDifficultyTier,
} from '../../utils/lessonPresentation';
import { DifficultyBadge } from './DifficultyBadge';
import { StagePathRow } from './StagePathRow';

/**
 * 12 Chapters Accordion: only the active/selected chapter is open at a time.
 * Inside an open chapter, renders a vertical learning path grouped by key pair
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
        const pathGroups = isOpen ? groupStagesForChapterPath(stages) : [];

        return (
          <div
            key={sec.id}
            data-chapter-id={sec.id}
            data-chapter-open={isOpen ? 'true' : 'false'}
            className="rounded-2xl border overflow-hidden transition-colors"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: isOpen
                ? 'var(--kp-accent)'
                : isCurrent
                ? 'var(--kp-border-strong)'
                : 'var(--kp-border)',
              boxShadow: isOpen ? 'var(--kp-shadow)' : undefined,
            }}
          >
            {/* Chapter Accordion Header */}
            <button
              type="button"
              onClick={() => toggleChapter(sec.id)}
              aria-expanded={isOpen}
              className={`w-full min-h-14 px-4 py-3 text-left flex flex-wrap items-center justify-between gap-3 cursor-pointer ${
                !sectionUnlocked ? 'opacity-75' : ''
              }`}
              style={{
                backgroundColor: isOpen ? 'var(--kp-bg-subtle)' : 'transparent',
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

            {/* Open Chapter: Vertical Path Grouped by Key Pair (Learn -> Review -> Practice) */}
            {isOpen && (
              <div
                className="p-3 sm:p-4 border-t space-y-4"
                style={{ borderColor: 'var(--kp-border)' }}
              >
                {pathGroups.map((group) => (
                  <div key={group.id} className="space-y-2">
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

                    <div
                      className="pl-3 sm:pl-4 ml-1.5 border-l-2 space-y-2"
                      style={{ borderColor: 'var(--kp-border-strong)' }}
                    >
                      {group.stages.map((stage) => (
                        <StagePathRow
                          key={stage.id}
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
