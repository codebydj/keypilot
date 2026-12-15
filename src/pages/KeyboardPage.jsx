import { useState } from 'react';
import { Keyboard, Flame } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { KeyboardPracticePanel } from '../components/keyboard/KeyboardPracticePanel';
import { KeyboardHeatmap } from '../components/keyboard/KeyboardHeatmap';

export function KeyboardPage() {
  const { isFocusMode } = useApp();
  const [activeTab, setActiveTab] = useState('practice'); // 'practice' | 'heatmap'

  return (
    <div className={isFocusMode ? '' : 'space-y-6 max-w-5xl mx-auto'}>
      {!isFocusMode && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Interactive Keyboard
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
              Learn touch-typing finger placement, practice specific rows, and inspect your accuracy heatmap.
            </p>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-xl p-1 border"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
            }}
            role="tablist"
            aria-label="Keyboard views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'practice'}
              onClick={() => setActiveTab('practice')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              style={{
                backgroundColor: activeTab === 'practice' ? 'var(--kp-bg-elevated)' : 'transparent',
                color: activeTab === 'practice' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
              }}
            >
              <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
              Interactive Practice
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'heatmap'}
              onClick={() => setActiveTab('heatmap')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              style={{
                backgroundColor: activeTab === 'heatmap' ? 'var(--kp-bg-elevated)' : 'transparent',
                color: activeTab === 'heatmap' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
              }}
            >
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              Accuracy Heatmap
            </button>
          </div>
        </div>
      )}

      {activeTab === 'practice' ? <KeyboardPracticePanel /> : <KeyboardHeatmap />}
    </div>
  );
}
