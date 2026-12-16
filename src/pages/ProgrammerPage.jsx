import { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Code2, Terminal, Play, Sparkles, Braces } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SYMBOL_DRILLS, PROGRAMMER_SNIPPETS } from '../data/programmer/programmerContent';
import { getSymbolComboGuide } from '../data/keyboard/fingerMapping';
import { PageHeader, Card, Badge, StatTile } from '../components/ui';
import { PassageRunner } from '../components/passages/PassageRunner';
import { PipCompanion } from '../components/companion/PipCompanion';
import { BannerStrip } from '../components/art/BannerStrip';
import { resolveAvailableBanner } from '../utils/artworkPolicy';

const LEVEL_FILTERS = [
  { id: 'all', label: 'All Levels' },
  { id: '1', label: 'Level 1: Single' },
  { id: '2', label: 'Level 2: Pairs & Ops' },
  { id: '3', label: 'Level 3: Context' },
];

const LANG_FILTERS = [
  { id: 'all', label: 'All Languages' },
  { id: 'cpp', label: 'C++' },
  { id: 'js', label: 'JavaScript' },
  { id: 'py', label: 'Python' },
];

const DIFF_FILTERS = [
  { id: 'all', label: 'All Tiers' },
  { id: 'Beginner', label: 'Beginner' },
  { id: 'Intermediate', label: 'Intermediate' },
  { id: 'Advanced', label: 'Advanced' },
];

export function ProgrammerPage() {
  const { sessions } = useApp();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('drills'); // 'drills' | 'snippets'
  const [levelFilter, setLevelFilter] = useState('all');
  const [langFilter, setLangFilter] = useState('all');
  const [diffFilter, setDiffFilter] = useState('all');
  const [runningPassage, setRunningPassage] = useState(null);

  useEffect(() => {
    const st = location.state;
    if (!st || typeof st !== 'object') return;
    const allItems = [...SYMBOL_DRILLS, ...PROGRAMMER_SNIPPETS];
    if (st.autoPassageId) {
      const found = allItems.find((p) => p.id === st.autoPassageId);
      if (found) setRunningPassage(found);
    } else if (st.autoRandomFromId) {
      const pool = allItems.filter((p) => p.id !== st.autoRandomFromId);
      const next = pool.length ? pool[Math.floor(Math.random() * pool.length)] : allItems[0];
      if (next) setRunningPassage(next);
    }
  }, [location.state]);

  const statsByPassageId = useMemo(() => {
    const map = {};
    for (const s of sessions) {
      if (!s?.passageId) continue;
      const cur = map[s.passageId] || { runs: 0, bestWpm: 0, bestAcc: 0 };
      map[s.passageId] = {
        runs: cur.runs + 1,
        bestWpm: Math.max(cur.bestWpm, s.wpm || 0),
        bestAcc: Math.max(cur.bestAcc, s.accuracy || 0),
      };
    }
    return map;
  }, [sessions]);

  const codeOverview = useMemo(() => {
    const codeSessions = sessions.filter((s) => s?.isCode || s?.codeMetrics || s?.type === 'programmer');
    const withSym = codeSessions.filter((s) => s.codeMetrics?.symbolAccuracy !== null && s.codeMetrics?.symbolAccuracy !== undefined);
    const withBracket = codeSessions.filter(
      (s) => s.codeMetrics?.bracketPairAccuracy !== null && s.codeMetrics?.bracketPairAccuracy !== undefined
    );
    const avgSymbolAcc = withSym.length
      ? Math.round((withSym.reduce((sum, s) => sum + s.codeMetrics.symbolAccuracy, 0) / withSym.length) * 10) / 10
      : null;
    const avgBracketAcc = withBracket.length
      ? Math.round((withBracket.reduce((sum, s) => sum + s.codeMetrics.bracketPairAccuracy, 0) / withBracket.length) * 10) / 10
      : null;
    const totalIndentErrors = codeSessions.reduce((sum, s) => sum + (s.codeMetrics?.indentErrors || 0), 0);
    return {
      totalRuns: codeSessions.length,
      avgSymbolAcc,
      avgBracketAcc,
      totalIndentErrors,
    };
  }, [sessions]);

  const filteredDrills = useMemo(
    () =>
      SYMBOL_DRILLS.filter((d) =>
        levelFilter === 'all' ? true : String(d.level) === levelFilter
      ),
    [levelFilter]
  );

  const filteredSnippets = useMemo(
    () =>
      PROGRAMMER_SNIPPETS.filter((s) => {
        if (langFilter !== 'all' && s.language !== langFilter) return false;
        if (diffFilter !== 'all' && s.difficulty !== diffFilter) return false;
        return true;
      }),
    [langFilter, diffFilter]
  );

  if (runningPassage) {
    return (
      <PassageRunner
        passage={runningPassage}
        isLibraryPassage={false}
        onBack={() => setRunningPassage(null)}
        backLabel="Back to Programmer Mode"
        backTo="/programmer"
        sessionType="programmer"
        sessionMode="Programmer"
        symbolHintsBanner={Boolean(runningPassage.targetSymbols?.length)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <BannerStrip
        bannerId={resolveAvailableBanner('banner.programmer', 'banner.night')}
        heightClass="min-h-24 py-3"
      >
        <PageHeader
          title="Programmer Mode"
          subtitle="Master programming symbols, Shift combos, matched brackets, and real C++, JS, and Python code."
          icon={Code2}
        />
      </BannerStrip>

      {/* Real Code Metrics Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label="Code Sessions" value={codeOverview.totalRuns} icon={Terminal} />
        <StatTile
          label="Symbol Accuracy"
          value={codeOverview.avgSymbolAcc !== null ? `${codeOverview.avgSymbolAcc}%` : '—'}
          icon={Braces}
        />
        <StatTile
          label="Bracket-Pair Accuracy"
          value={codeOverview.avgBracketAcc !== null ? `${codeOverview.avgBracketAcc}%` : '—'}
          icon={Code2}
        />
        <StatTile
          label="Indent Errors"
          value={codeOverview.totalIndentErrors}
          sub="Across code sessions"
        />
      </div>

      <PipCompanion
        expression="alert"
        title="Pip • Code Tip"
        badgeText="Brackets & Tab"
        message="Use Tab to indent code blocks cleanly and watch your opposite pinky for Shift combos like {}, [] and =>."
        size={104}
        variant="main"
      />

      {/* Mode Tabs */}
      <div
        className="inline-flex flex-wrap items-center gap-1 rounded-xl p-1 border"
        style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        role="tablist"
        aria-label="Programmer mode sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'drills'}
          onClick={() => setActiveTab('drills')}
          className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: activeTab === 'drills' ? 'var(--kp-bg-elevated)' : 'transparent',
            color: activeTab === 'drills' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
          }}
        >
          <Braces className="w-3.5 h-3.5" aria-hidden="true" />
          Symbol Drills ({SYMBOL_DRILLS.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'snippets'}
          onClick={() => setActiveTab('snippets')}
          className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: activeTab === 'snippets' ? 'var(--kp-bg-elevated)' : 'transparent',
            color: activeTab === 'snippets' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Code Snippets ({PROGRAMMER_SNIPPETS.length})
        </button>
      </div>

      {activeTab === 'drills' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Symbol drill level filter">
            {LEVEL_FILTERS.map((f) => {
              const active = levelFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLevelFilter(f.id)}
                  aria-pressed={active}
                  className="min-h-11 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-elevated)',
                    borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                    color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text-muted)',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDrills.map((drill) => {
              const stat = statsByPassageId[drill.id];
              return (
                <Card key={drill.id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <Badge color="var(--kp-accent)">{drill.levelLabel}</Badge>
                      <Badge color="var(--kp-text-muted)">{drill.difficulty}</Badge>
                    </div>

                    <h2 className="text-base font-extrabold">{drill.title}</h2>
                    <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
                      {drill.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {drill.targetSymbols.map((sym) => {
                        const guide = getSymbolComboGuide(sym);
                        return (
                          <span
                            key={sym}
                            title={guide?.instruction || sym}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-mono-typing"
                            style={{
                              backgroundColor: 'var(--kp-bg-subtle)',
                              borderColor: 'var(--kp-border)',
                            }}
                          >
                            <strong style={{ color: 'var(--kp-accent)' }}>{sym}</strong>
                            {guide && (
                              <span className="font-sans text-[10px]" style={{ color: 'var(--kp-text-soft)' }}>
                                {guide.fingerLabel}
                                {guide.requiresShift ? ' + Shift' : ''}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>

                    <pre
                      className="text-xs font-mono-typing rounded-xl border p-2.5 overflow-x-auto whitespace-pre-wrap"
                      style={{
                        backgroundColor: 'var(--kp-bg-subtle)',
                        borderColor: 'var(--kp-border)',
                        color: 'var(--kp-text)',
                      }}
                    >
                      {drill.text}
                    </pre>
                  </div>

                  <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--kp-border)' }}>
                    <span className="text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
                      {stat ? `${stat.runs} runs • Best ${stat.bestWpm} WPM` : 'Not practiced yet'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRunningPassage(drill)}
                      className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--kp-accent)',
                        color: 'var(--kp-accent-contrast)',
                      }}
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      Start Drill
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Language filter">
              {LANG_FILTERS.map((f) => {
                const active = langFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLangFilter(f.id)}
                    aria-pressed={active}
                    className="min-h-11 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--kp-accent)' : 'var(--kp-bg-elevated)',
                      borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                      color: active ? 'var(--kp-accent-contrast)' : 'var(--kp-text-muted)',
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Difficulty filter">
              {DIFF_FILTERS.map((f) => {
                const active = diffFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDiffFilter(f.id)}
                    aria-pressed={active}
                    className="min-h-11 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--kp-bg-elevated)' : 'var(--kp-bg-subtle)',
                      borderColor: active ? 'var(--kp-accent)' : 'var(--kp-border)',
                      color: active ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSnippets.map((snippet) => {
              const stat = statsByPassageId[snippet.id];
              return (
                <Card key={snippet.id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge color="var(--kp-accent)">{snippet.language.toUpperCase()}</Badge>
                      <Badge color="var(--kp-text-muted)">{snippet.difficulty}</Badge>
                    </div>
                    <h2 className="text-base font-extrabold">{snippet.title}</h2>
                    <pre
                      className="text-xs font-mono-typing rounded-xl border p-2.5 overflow-x-auto whitespace-pre"
                      style={{
                        backgroundColor: 'var(--kp-bg-subtle)',
                        borderColor: 'var(--kp-border)',
                        color: 'var(--kp-text)',
                      }}
                    >
                      {snippet.text}
                    </pre>
                  </div>

                  <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--kp-border)' }}>
                    <span className="text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
                      {stat ? `${stat.runs} runs • Best ${stat.bestWpm} WPM` : `${snippet.text.length} chars`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRunningPassage(snippet)}
                      className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--kp-accent)',
                        color: 'var(--kp-accent-contrast)',
                      }}
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      Practice Code
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
