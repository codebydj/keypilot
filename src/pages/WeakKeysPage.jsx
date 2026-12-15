import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Target, CheckCircle2, AlertTriangle, Activity, Play, Gauge } from 'lucide-react';
import { useAdaptiveLearning } from '../hooks/useAdaptiveLearning';
import { useApp } from '../context/AppContext';
import { VirtualKeyboard } from '../components/keyboard/VirtualKeyboard';
import { KeyboardLegend } from '../components/keyboard/KeyboardLegend';
import { WeakKeyCard } from '../components/adaptive/WeakKeyCard';
import { WeakKeyRecommendations } from '../components/adaptive/WeakKeyRecommendations';
import { AdaptivePractice } from '../components/adaptive/AdaptivePractice';
import { SpeedProfilePanel } from '../components/adaptive/SpeedProfilePanel';
import { PipCompanion } from '../components/companion/PipCompanion';
import { pickPipDialogue } from '../data/companion/dialogue';
import { getKeysForFinger, FINGER_PRACTICE_OPTIONS } from '../data/keyboard/keyboardExercises';

export function WeakKeysPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { keyboardStats, timingStats } = useApp();
  const analysis = useAdaptiveLearning();

  const [activeTab, setActiveTab] = useState('accuracy'); // 'accuracy' | 'speed'
  const [selectedKeyInfo, setSelectedKeyInfo] = useState(null);
  const [activeDrill, setActiveDrill] = useState(null);
  const [pipTipIdx, setPipTipIdx] = useState(0);

  const startSlowBigramDrill = (bigrams = null) => {
    const list =
      Array.isArray(bigrams) && bigrams.length > 0
        ? bigrams
        : analysis.slowBigrams.length > 0
          ? analysis.slowBigrams.slice(0, 5).map((b) => b.bigram)
          : analysis.slowestBigrams.slice(0, 5).map((b) => b.bigram);
    const clean = list.length > 0 ? list : ['th', 'qu', 'st', 're'];
    setActiveDrill({
      targetKeys: Array.from(new Set(clean.flatMap((b) => b.split('')))),
      targetBigrams: clean,
      title: 'Slow Bigram Transition Drill',
      initialAccuracy: 78,
    });
  };

  useEffect(() => {
    if (location.state?.autoDrill) {
      setActiveDrill(location.state.autoDrill);
      return;
    }
    if (searchParams.get('drill') === 'bigrams') {
      startSlowBigramDrill();
      setSearchParams({}, { replace: true });
    }
    if (searchParams.get('tab') === 'speed') {
      setActiveTab('speed');
      setSearchParams({}, { replace: true });
    }
  }, [location.state, searchParams, setSearchParams]);

  if (activeDrill) {
    return (
      <AdaptivePractice
        targetKeys={activeDrill.targetKeys}
        targetBigrams={activeDrill.targetBigrams}
        drillTitle={activeDrill.title}
        initialAccuracy={activeDrill.initialAccuracy}
        difficultyLevelOverride={activeDrill.difficultyLevel || null}
        onBack={() => setActiveDrill(null)}
        onPickAnotherKey={() => setActiveDrill(null)}
      />
    );
  }

  const startKeyDrill = (keyInfo) => {
    setActiveDrill({
      targetKeys: [keyInfo.key],
      title: `Weak-Key Focus: "${keyInfo.key.toUpperCase()}"`,
      initialAccuracy: keyInfo.accuracy,
    });
  };

  const startMultiWeakDrill = () => {
    const keys =
      analysis.weakKeys.length > 0
        ? analysis.weakKeys.slice(0, 4).map((k) => k.key)
        : analysis.lowestAccuracyKeys.slice(0, 4).map((k) => k.key);
    setActiveDrill({
      targetKeys: keys.length > 0 ? keys : ['q', 'w', 'e', 'r'],
      title: 'Mixed Weak-Key Drill',
      initialAccuracy: keys.length > 0 ? analysis.weakKeys[0]?.accuracy || 75 : 75,
    });
  };

  const handleRecommendationAction = (rec) => {
    if (rec.actionType === 'quick-test') {
      navigate('/quick-test');
      return;
    }
    if (rec.actionType === 'train-bigram') {
      startSlowBigramDrill(rec.targetBigrams);
      return;
    }
    const keys = rec.targetKeys && rec.targetKeys.length > 0 ? rec.targetKeys : ['a', 's', 'd', 'f'];
    setActiveDrill({
      targetKeys: keys,
      title: `Recommended Drill: ${keys.map((k) => k.toUpperCase()).join(' ')}`,
      initialAccuracy: 75,
    });
  };

  const handleSelectHeatmapKey = (keyObj, stat) => {
    if (keyObj.isSpecial) return;
    setSelectedKeyInfo({ keyObj, stat });
  };

  const overviewCards = [
    {
      label: 'Overall Key Accuracy',
      value: analysis.totalAttempts > 0 ? `${analysis.overallAccuracy}%` : '—',
      icon: CheckCircle2,
      color: 'text-emerald-500',
    },
    {
      label: 'Total Key Attempts',
      value: analysis.totalAttempts.toLocaleString(),
      icon: Activity,
      color: 'text-blue-500',
    },
    {
      label: 'Total Incorrect',
      value: analysis.totalIncorrect.toLocaleString(),
      icon: AlertTriangle,
      color: 'text-rose-500',
    },
    {
      label: 'Weak Keys (<85%)',
      value: analysis.weakKeys.length,
      icon: Target,
      color: 'text-orange-500',
    },
    {
      label: 'Mastered Keys (95%+)',
      value: analysis.masteredKeys.length,
      icon: CheckCircle2,
      color: 'text-purple-500',
    },
  ];

  return (
    <div className="kp-density-stack max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="kp-page-title text-2xl sm:text-3xl font-extrabold tracking-tight">
            Weak Keys &amp; Adaptive Training
          </h1>
          <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--kp-text-muted)' }}>
            Detects keys below 85% accuracy or slow transitions and builds focused drills.
          </p>
        </div>

        <button
          type="button"
          onClick={startMultiWeakDrill}
          className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          Train Weakest Keys
        </button>
      </div>

      {/* Overall Performance */}
      <section aria-label="Overall keyboard performance" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {overviewCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl border kp-density-stat"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border)',
                boxShadow: 'var(--kp-shadow)',
              }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold uppercase truncate" style={{ color: 'var(--kp-text-soft)' }}>
                  {c.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${c.color}`} aria-hidden="true" />
              </div>
              <div className="text-xl font-extrabold mt-1">{c.value}</div>
            </div>
          );
        })}
      </section>

      {/* View Switcher: Accuracy & Weak Keys vs Speed Profile */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
        style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        role="tablist"
        aria-label="Weak keys view"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'accuracy'}
          onClick={() => setActiveTab('accuracy')}
          className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: activeTab === 'accuracy' ? 'var(--kp-bg-elevated)' : 'transparent',
            color: activeTab === 'accuracy' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
          }}
        >
          <Target className="w-3.5 h-3.5" aria-hidden="true" />
          Accuracy &amp; Weak Keys
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'speed'}
          onClick={() => setActiveTab('speed')}
          className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: activeTab === 'speed' ? 'var(--kp-bg-elevated)' : 'transparent',
            color: activeTab === 'speed' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
          }}
        >
          <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
          Speed Profile ({analysis.slowestBigrams.length} transitions)
        </button>
      </div>

      {activeTab === 'speed' ? (
        <SpeedProfilePanel
          analysis={analysis}
          keyboardStats={keyboardStats}
          timingStats={timingStats}
          onDrillSlowBigrams={(bgs) => startSlowBigramDrill(bgs)}
          onDrillKey={(k) => startKeyDrill(k)}
          defaultHeatmapType="speed"
        />
      ) : (
        <>
          <PipCompanion
            expression={
              analysis.qualified.length === 0
                ? 'thinking'
                : analysis.weakKeys.length > 0
                  ? 'alert'
                  : 'happy'
            }
            title="Pip • Weak-Key Tutor"
            badgeText={
              analysis.qualified.length === 0
                ? 'Calibrating'
                : analysis.weakKeys.length > 0
                  ? 'Focus Tip'
                  : 'Looking Good!'
            }
            message={pickPipDialogue(
              'weak_keys',
              {
                weakestKey: analysis.weakestKey?.key,
                weakestAcc: analysis.weakestKey?.accuracy,
                slowBigram: analysis.slowestBigrams?.[0]?.bigram,
                totalSessions: analysis.qualified.length,
              },
              pipTipIdx
            )}
            size={56}
            variant="thumb"
            onNextTip={() => setPipTipIdx((prev) => prev + 1)}
          />

          {/* Personalized Recommendations */}
          <WeakKeyRecommendations
            recommendations={analysis.recommendations}
            onAction={handleRecommendationAction}
          />

          {/* Interactive Heatmap & Click Inspection */}
          <section aria-label="Weak key keyboard heatmap" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Weak-Key Heatmap</h2>
          <KeyboardLegend mode="heatmap" />
        </div>

        <VirtualKeyboard
          heatmapMode
          compact
          keyboardStats={keyboardStats}
          selectedKeyId={selectedKeyInfo?.keyObj?.id || null}
          onSelectKey={handleSelectHeatmapKey}
        />

        {selectedKeyInfo && (
          <div
            className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
            }}
          >
            <div className="space-y-0.5">
              <div className="text-sm font-extrabold">
                Key "{selectedKeyInfo.keyObj.label}" —{' '}
                {selectedKeyInfo.stat ? `${selectedKeyInfo.stat.accuracy}% accuracy` : 'No data yet'}
              </div>
              <div className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                {selectedKeyInfo.stat
                  ? `Attempts: ${selectedKeyInfo.stat.total} • Correct: ${selectedKeyInfo.stat.correct} • Incorrect: ${selectedKeyInfo.stat.incorrect} • Last practiced: ${new Date(
                      selectedKeyInfo.stat.lastPracticedAt
                    ).toLocaleDateString()}`
                  : 'Practice this key to collect accuracy data.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setActiveDrill({
                  targetKeys: [selectedKeyInfo.keyObj.key],
                  title: `Targeted Drill: "${selectedKeyInfo.keyObj.label}"`,
                  initialAccuracy: selectedKeyInfo.stat?.accuracy ?? 75,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Train "{selectedKeyInfo.keyObj.label}"
            </button>
          </div>
        )}
      </section>

      {/* Weak Keys Grid */}
      <section aria-label="Detected weak keys" className="space-y-3">
        <h2 className="text-base font-bold">
          Detected Weak Keys ({analysis.weakKeys.length})
        </h2>
        {analysis.weakKeys.length === 0 ? (
          <div
            className="rounded-2xl border p-6 text-center text-xs sm:text-sm"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text-muted)',
            }}
          >
            {analysis.qualified.length === 0
              ? 'No keys have reached the 10-attempt minimum threshold yet. Complete a Quick Test or Academy Stage to start weak-key detection.'
              : 'Great work! None of your qualified keys are currently below 85% accuracy.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {analysis.weakKeys.map((wk) => (
              <WeakKeyCard key={wk.key} keyInfo={wk} onPractice={startKeyDrill} />
            ))}
          </div>
        )}
      </section>

      {/* Finger & Hand Focused Drills */}
      <section
        aria-label="Finger and hand drills"
        className="rounded-2xl border p-5 space-y-3"
        style={{
          backgroundColor: 'var(--kp-bg-elevated)',
          borderColor: 'var(--kp-border)',
        }}
      >
        <h2 className="text-sm font-bold">Practice by Hand or Finger</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setActiveDrill({
                targetKeys: ['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g', 'z', 'x', 'c', 'v', 'b'],
                title: 'Left-Hand Adaptive Drill',
                initialAccuracy: 80,
              })
            }
            className="px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            Left Hand
          </button>
          <button
            type="button"
            onClick={() =>
              setActiveDrill({
                targetKeys: ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', ';', 'n', 'm'],
                title: 'Right-Hand Adaptive Drill',
                initialAccuracy: 80,
              })
            }
            className="px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          >
            Right Hand
          </button>
          {FINGER_PRACTICE_OPTIONS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() =>
                setActiveDrill({
                  targetKeys: getKeysForFinger(f.id),
                  title: `${f.label} Finger Drill`,
                  initialAccuracy: 78,
                })
              }
              className="px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>
        </>
      )}
    </div>
  );
}
