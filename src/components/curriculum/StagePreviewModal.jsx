import { Play, Star, Target, Gauge, Award, Lock } from 'lucide-react';
import { Modal, Badge } from '../ui';
import {
  describeStageUnlock,
  formatStageKeysPreview,
  getStageXpReward,
  resolveStageDifficultyTier,
} from '../../utils/lessonPresentation';
import { DifficultyBadge } from './DifficultyBadge';

export function StagePreviewModal({
  stage,
  progress,
  unlocked = true,
  isOpen,
  onClose,
  onStart,
}) {
  if (!stage) return null;
  const difficultyTier = resolveStageDifficultyTier(stage);
  const xpReward = getStageXpReward(stage);
  const targetKeys = formatStageKeysPreview(stage, 10);
  const unlockText = describeStageUnlock(stage);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Stage ${stage.stageNumber}: ${stage.title}`}
    >
      <div className="space-y-5">
        <div
          className="rounded-2xl border p-4 space-y-3"
          style={{
            background: 'var(--kp-hero-gradient)',
            borderColor: 'var(--kp-border-strong)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold" style={{ color: 'var(--kp-text-muted)' }}>
              {stage.sectionTitle}
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <DifficultyBadge tier={difficultyTier} />
              <Badge color="var(--kp-accent)">+{xpReward} XP</Badge>
              {progress?.completed && progress?.legacyCompleted && !progress?.masteredInV2 && (
                <Badge color="var(--kp-text-muted)">Updated, replay optional</Badge>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base font-semibold leading-relaxed" style={{ color: 'var(--kp-text)' }}>
            {stage.objective}
          </p>
        </div>

        {!unlocked && (
          <div
            className="rounded-xl border px-3 py-2.5 flex items-center gap-2 text-xs font-bold"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border-strong)',
              color: 'var(--kp-text-muted)',
            }}
          >
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Locked — {unlockText}</span>
          </div>
        )}

        {targetKeys.length > 0 && (
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <h3 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
                Keys in Focus
              </h3>
              {Array.isArray(stage.previousKeys) && stage.previousKeys.length > 0 && (
                <span className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                  {stage.previousKeys.length} already learned
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {targetKeys.slice(0, 10).map((k) => (
                <span
                  key={k}
                  className="px-2 py-0.5 rounded-md border text-xs font-mono-typing font-bold"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                >
                  {k}
                </span>
              ))}
            </div>
          </section>
        )}

        {Array.isArray(stage.exercises) && stage.exercises.length > 0 && (
          <section className="rounded-2xl border p-3.5 space-y-3" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
                Course outline
              </h3>
              <span className="text-[11px] font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
                {stage.exercises.length} exercises · about {stage.estimatedMinutes || 2} min
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {stage.exercises.map((ex, idx) => (
                <div
                  key={ex.id}
                  className="rounded-xl border px-2.5 py-2 text-xs flex items-center justify-between gap-2"
                  style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
                >
                  <span className="font-bold truncate">{idx + 1}. {ex.label}</span>
                  <span className="text-[11px] font-mono-typing shrink-0" style={{ color: 'var(--kp-text-muted)' }}>
                    {ex.charCount}c
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border p-2.5 text-center" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[10px] font-bold uppercase flex items-center justify-center gap-1" style={{ color: 'var(--kp-text-soft)' }}>
              <Gauge className="w-3 h-3" aria-hidden="true" />
              Speed Goal
            </div>
            <div className="text-sm font-extrabold mt-0.5">
              {stage.recommendedWpm > 0 ? `${stage.recommendedWpm} WPM` : 'Accuracy'}
            </div>
          </div>
          <div className="rounded-xl border p-2.5 text-center" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[10px] font-bold uppercase flex items-center justify-center gap-1" style={{ color: 'var(--kp-text-soft)' }}>
              <Target className="w-3 h-3" aria-hidden="true" />
              Accuracy
            </div>
            <div className="text-sm font-extrabold mt-0.5">{stage.requiredAccuracy}%</div>
          </div>
          <div className="rounded-xl border p-2.5 text-center" style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}>
            <div className="text-[10px] font-bold uppercase flex items-center justify-center gap-1" style={{ color: 'var(--kp-text-soft)' }}>
              <Award className="w-3 h-3" aria-hidden="true" />
              Best
            </div>
            <div className="text-sm font-extrabold mt-0.5 flex items-center justify-center gap-1">
              {progress?.bestWpm ? `${progress.bestWpm} WPM` : '—'}
              {progress?.stars > 0 && <Star className="w-3 h-3 text-amber-400 fill-amber-400" aria-hidden="true" />}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t pt-4" style={{ borderColor: 'var(--kp-border)' }}>
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
          >
            Close
          </button>
          <button
            type="button"
            disabled={!unlocked}
            onClick={() => unlocked && onStart(stage.id)}
            className={`min-h-11 inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-extrabold ${
              unlocked ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
            }`}
            style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
          >
            {unlocked ? (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{progress?.completed ? 'Replay Stage' : 'Start Stage'}</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{unlockText}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}
