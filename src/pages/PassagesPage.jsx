import { useState, useMemo, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  FileText,
  Plus,
  Search,
  Star,
  Play,
  Pencil,
  Copy,
  Trash2,
  HardDrive,
  AlertTriangle,
  Library,
  Sparkles,
  Database,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getCustomPassages,
  getCustomPassagesAsync,
  upsertCustomPassageAsync,
  saveCustomPassagesListAsync,
  deleteCustomPassageAsync,
  recordCustomPassageRunAsync,
  estimateLocalStorageBytes,
  getStorageSummaryAsync,
} from '../utils/storage';
import { ALL_STARTER_PASSAGES } from '../data/starterPassages';
import { Card, PageHeader, Badge, Modal } from '../components/ui';
import { CharacterDisplay } from '../components/companion/CharacterDisplay';
import { pickPipDialogue } from '../data/companion/dialogue';
import { PassageFormModal } from '../components/passages/PassageFormModal';
import { PassageRunner } from '../components/passages/PassageRunner';

const STORAGE_WARN_BYTES = 3.8 * 1024 * 1024; // ~4 MB threshold

export function PassagesPage() {
  const { summary } = useApp();
  const location = useLocation();

  const [passages, setPassages] = useState(() => getCustomPassages());
  const [storageSummary, setStorageSummary] = useState(() => ({
    localStorageBytes: estimateLocalStorageBytes(),
    idbBytes: 0,
    idbAvailable: true,
    passagesInIdb: false,
  }));
  const [activeTab, setActiveTab] = useState('library'); // 'library' | 'starters'
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'prose' | 'code' | 'notes' | 'quotes' | 'favorites'
  const [starterFilter, setStarterFilter] = useState('all'); // 'all' | 'prose' | 'cpp' | 'js' | 'py'
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'bestWpm' | 'mostPracticed'

  const [formOpen, setFormOpen] = useState(false);
  const [editingPassage, setEditingPassage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [runningState, setRunningState] = useState(null); // { passage, isLibrary }

  useEffect(() => {
    const st = location.state;
    if (!st || typeof st !== 'object') return;
    const pool = [...passages, ...ALL_STARTER_PASSAGES];
    if (st.autoPassageId) {
      const target = pool.find((p) => p.id === st.autoPassageId);
      if (target) {
        setRunningState({
          passage: target,
          isLibrary: passages.some((p) => p.id === target.id),
        });
      }
    } else if (st.autoRandomFromId) {
      const candidates = pool.filter((p) => p.id !== st.autoRandomFromId);
      const next = candidates.length
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : pool[0];
      if (next) {
        setRunningState({
          passage: next,
          isLibrary: passages.some((p) => p.id === next.id),
        });
      }
    }
  }, [location.state]);

  const refreshPassages = useCallback(async (nextList) => {
    setPassages(nextList);
    const info = await getStorageSummaryAsync();
    setStorageSummary(info);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getCustomPassagesAsync(), getStorageSummaryAsync()]).then(([list, info]) => {
      if (!active) return;
      setPassages(list);
      setStorageSummary(info);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSavePassage = async (entry) => {
    const next = await upsertCustomPassageAsync(entry);
    await refreshPassages(next);
  };

  const handleSaveManyPassages = async (entries) => {
    const existing = await getCustomPassagesAsync();
    const next = await saveCustomPassagesListAsync([...entries, ...existing]);
    await refreshPassages(next);
  };

  const handleToggleFavorite = async (passage) => {
    const next = await upsertCustomPassageAsync({ ...passage, favorite: !passage.favorite });
    await refreshPassages(next);
  };

  const handleDuplicate = async (passage) => {
    const copy = {
      ...passage,
      id: `custom_${Date.now()}`,
      title: `${passage.title} (Copy)`,
      timesTyped: 0,
      bestWpm: 0,
      bestAccuracy: 0,
      createdAt: new Date().toISOString(),
    };
    const next = await upsertCustomPassageAsync(copy);
    await refreshPassages(next);
  };

  const handleCopyStarter = async (starter) => {
    const copy = {
      ...starter,
      id: `custom_${Date.now()}`,
      timesTyped: 0,
      bestWpm: 0,
      bestAccuracy: 0,
      favorite: false,
      createdAt: new Date().toISOString(),
    };
    const next = await upsertCustomPassageAsync(copy);
    await refreshPassages(next);
    setActiveTab('library');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const next = await deleteCustomPassageAsync(deleteTarget.id);
    await refreshPassages(next);
    setDeleteTarget(null);
  };

  const handleRecordRun = async (id, metrics) => {
    const next = await recordCustomPassageRunAsync(id, metrics);
    await refreshPassages(next);
  };

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = passages.filter((p) => {
      if (typeFilter === 'favorites' && !p.favorite) return false;
      if (typeFilter !== 'all' && typeFilter !== 'favorites' && p.type !== typeFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.text.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'bestWpm') return (b.bestWpm || 0) - (a.bestWpm || 0);
      if (sortBy === 'mostPracticed') return (b.timesTyped || 0) - (a.timesTyped || 0);
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    });
  }, [passages, search, typeFilter, sortBy]);

  const filteredStarters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_STARTER_PASSAGES.filter((s) => {
      if (starterFilter === 'prose' && s.type === 'code') return false;
      if (['cpp', 'js', 'py'].includes(starterFilter) && s.language !== starterFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.text.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [search, starterFilter]);

  if (runningState) {
    return (
      <PassageRunner
        passage={runningState.passage}
        isLibraryPassage={runningState.isLibrary}
        onRecordRun={handleRecordRun}
        onBack={() => setRunningState(null)}
        backTo="/passages"
      />
    );
  }

  const localKb = Math.round((storageSummary.localStorageBytes || 0) / 1024);
  const localMb = ((storageSummary.localStorageBytes || 0) / (1024 * 1024)).toFixed(2);
  const idbKb = Math.round((storageSummary.idbBytes || 0) / 1024);
  const nearQuota = (storageSummary.localStorageBytes || 0) >= STORAGE_WARN_BYTES;

  return (
    <div className="kp-density-stack">
      <PageHeader
        title="Custom Passages"
        subtitle="Paste your own prose, study notes, or code snippets—or copy from CS starter packs."
        icon={FileText}
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingPassage(null);
              setFormOpen(true);
            }}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Passage
          </button>
        }
      />

      {/* Compact Storage indicator */}
      <Card className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
            <HardDrive className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
            LocalStorage: <strong style={{ color: 'var(--kp-text)' }}>{localKb} KB ({localMb} MB)</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
            <Database className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
            IndexedDB:{' '}
            <strong style={{ color: 'var(--kp-text)' }}>
              {storageSummary.idbAvailable ? `${idbKb} KB` : 'Unavailable (Fallback)'}
            </strong>
          </span>
        </div>
        {nearQuota ? (
          <span className="inline-flex items-center gap-1.5 font-bold" style={{ color: 'var(--kp-warn)' }}>
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            Approaching ~4 MB LocalStorage threshold.
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Badge color={storageSummary.passagesInIdb ? 'var(--kp-success)' : 'var(--kp-accent)'}>
              {storageSummary.passagesInIdb
                ? 'Passages in IndexedDB'
                : storageSummary.idbAvailable
                  ? 'Auto-IDB >15 passages or >48 KB'
                  : 'LocalStorage Fallback'}
            </Badge>
          </div>
        )}
      </Card>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 rounded-xl p-1 border"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
          role="tablist"
          aria-label="Passages view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'library'}
            onClick={() => setActiveTab('library')}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: activeTab === 'library' ? 'var(--kp-bg-elevated)' : 'transparent',
              color: activeTab === 'library' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
            }}
          >
            <Library className="w-3.5 h-3.5" aria-hidden="true" />
            My Library ({passages.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'starters'}
            onClick={() => setActiveTab('starters')}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: activeTab === 'starters' ? 'var(--kp-bg-elevated)' : 'transparent',
              color: activeTab === 'starters' ? 'var(--kp-accent)' : 'var(--kp-text-muted)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Starter Packs ({ALL_STARTER_PASSAGES.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-55" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, text, or tag..."
            aria-label="Search passages"
            className="w-full min-h-11 rounded-xl border pl-9 pr-3 py-2 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          />
        </div>
      </div>

      {activeTab === 'library' ? (
        <div className="space-y-4">
          {/* Library Filters & Sort */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All' },
                { id: 'prose', label: 'Prose' },
                { id: 'code', label: 'Code' },
                { id: 'notes', label: 'Notes' },
                { id: 'quotes', label: 'Quotes' },
                { id: 'favorites', label: 'Favorites' },
              ].map((f) => {
                const active = typeFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTypeFilter(f.id)}
                    aria-pressed={active}
                    className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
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

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort passages"
              className="min-h-10 rounded-xl border px-3 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            >
              <option value="recent">Sort: Recent</option>
              <option value="bestWpm">Sort: Best WPM</option>
              <option value="mostPracticed">Sort: Most Practiced</option>
            </select>
          </div>

          {filteredLibrary.length === 0 ? (
            <Card className="p-8 text-center space-y-3">
              <CharacterDisplay
                character={passages.length === 0 ? 'spot' : 'pip'}
                expression={passages.length === 0 ? 'empty-passages' : 'thinking'}
                size={passages.length === 0 ? 112 : 64}
                variant={passages.length === 0 ? 'auto' : 'thumb'}
                framed={false}
                className="mx-auto"
              />
              <p className="text-sm font-extrabold">
                {passages.length === 0 ? 'Your custom passage library is empty' : 'No passages match your filter'}
              </p>
              <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--kp-text-muted)' }}>
                {passages.length === 0
                  ? pickPipDialogue('empty_passages')
                  : 'Try clearing the search query or switching type and difficulty filters.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingPassage(null);
                    setFormOpen(true);
                  }}
                  className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Create Passage
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('starters')}
                  className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text)' }}
                >
                  Browse Starter Packs
                </button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLibrary.map((p) => (
                <Card key={p.id} className="p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge>{p.type}</Badge>
                        {p.language && <Badge>{p.language.toUpperCase()}</Badge>}
                        <Badge color="var(--kp-text-muted)">{p.difficulty}</Badge>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(p)}
                        aria-label={p.favorite ? 'Remove favorite' : 'Mark favorite'}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${p.favorite ? '' : 'opacity-45'}`}
                          style={p.favorite ? { color: 'var(--kp-warn)', fill: 'var(--kp-warn)' } : undefined}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <h2 className="text-base font-extrabold leading-snug">{p.title}</h2>
                    <p className="text-xs font-mono-typing line-clamp-3 opacity-80" style={{ color: 'var(--kp-text-muted)' }}>
                      {p.text}
                    </p>

                    {p.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {p.tags.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                            style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-2.5 border-t space-y-2" style={{ borderColor: 'var(--kp-border)' }}>
                    <div className="text-[11px] flex justify-between" style={{ color: 'var(--kp-text-soft)' }}>
                      <span>{p.text.length} chars • {p.timesTyped} runs</span>
                      <span>{p.bestWpm > 0 ? `Best ${p.bestWpm} WPM` : 'Not typed yet'}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRunningState({ passage: p, isLibrary: true })}
                        className="flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        Practice
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPassage(p);
                          setFormOpen(true);
                        }}
                        aria-label={`Edit ${p.title}`}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border cursor-pointer"
                        style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(p)}
                        aria-label={`Duplicate ${p.title}`}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border cursor-pointer"
                        style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
                      >
                        <Copy className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Delete ${p.title}`}
                        className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border cursor-pointer"
                        style={{
                          backgroundColor: 'var(--kp-bg-subtle)',
                          borderColor: 'var(--kp-border)',
                          color: 'var(--kp-danger)',
                        }}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Starter Packs */
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Starters' },
              { id: 'prose', label: 'Prose & Notes' },
              { id: 'cpp', label: 'C++' },
              { id: 'js', label: 'JavaScript' },
              { id: 'py', label: 'Python' },
            ].map((f) => {
              const active = starterFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStarterFilter(f.id)}
                  aria-pressed={active}
                  className="min-h-10 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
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
            {filteredStarters.map((s) => (
              <Card key={s.id} className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge>{s.type}</Badge>
                    {s.language && <Badge>{s.language.toUpperCase()}</Badge>}
                    <Badge color="var(--kp-text-muted)">{s.difficulty}</Badge>
                  </div>
                  <h2 className="text-base font-extrabold">{s.title}</h2>
                  <p className="text-xs font-mono-typing whitespace-pre-wrap line-clamp-4 opacity-80" style={{ color: 'var(--kp-text-muted)' }}>
                    {s.text}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: 'var(--kp-border)' }}>
                  <button
                    type="button"
                    onClick={() => setRunningState({ passage: s, isLibrary: false })}
                    className="flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: 'var(--kp-accent)', color: 'var(--kp-accent-contrast)' }}
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    Practice
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyStarter(s)}
                    className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)', color: 'var(--kp-text)' }}
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy to Library
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <PassageFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        initialPassage={editingPassage}
        avgWpm={summary.avgWpm}
        onSave={handleSavePassage}
        onSaveMany={handleSaveManyPassages}
      />

      {/* Delete Confirm Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Passage?"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-sm" style={{ color: 'var(--kp-text-muted)' }}>
              Are you sure you want to delete <strong>{deleteTarget.title}</strong> from your local library?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-11 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--kp-danger)', color: 'var(--kp-accent-contrast)' }}
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
