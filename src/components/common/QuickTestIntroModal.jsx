import { Zap, ArrowRight } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { CharacterDisplay } from '../companion/CharacterDisplay';

export function QuickTestIntroModal({ isOpen, onStartQuickTest, onDismiss }) {
  return (
    <Modal isOpen={isOpen} onClose={onDismiss} title="Discover Your Typing Speed!">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex items-end gap-1.5 shrink-0">
            <CharacterDisplay
              character="hana"
              expression="cheer"
              size={124}
              variant="main"
              framed={false}
            />
            <CharacterDisplay
              character="pip"
              expression="wave"
              size={80}
              variant="main"
              decorative
              framed={false}
            />
          </div>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--kp-text-muted)' }}>
            Take a short typing test to discover your current WPM and accuracy before starting your learning journey.
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-11 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text-muted)',
            }}
          >
            Maybe Later
          </button>
          <button
            type="button"
            onClick={onStartQuickTest}
            className="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Zap className="w-4 h-4" aria-hidden="true" />
            <span>Start Quick Test</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
