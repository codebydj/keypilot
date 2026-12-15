import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Download,
  Upload,
  Undo2,
  ShieldCheck,
  AlertTriangle,
  Database,
  CheckCircle2,
  HardDrive,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { useGamificationContext } from '../../context/GamificationContext';
import { getStorageSummaryAsync } from '../../utils/storage';
import {
  buildBackupPayloadAsync,
  validateBackupPayload,
  computeBackupPreviewAsync,
  importBackupAsync,
  undoLastImportAsync,
  hasUndoSnapshot,
} from '../../utils/backupRestore';
import { pluralize } from '../../utils/format';
import { Card, Badge, Modal } from '../ui';

function formatKb(bytes) {
  return `${Math.round((Number(bytes) || 0) / 1024)} KB`;
}

export function triggerJsonDownload(payload, filename) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupDataCard() {
  const { sessions, settings, updateSettings, refreshFromStorageAsync } = useApp();
  const { refreshThemeFromStorage } = useTheme();
  const { refreshGamificationFromStorage } = useGamificationContext();

  const fileInputRef = useRef(null);
  const [storageSummary, setStorageSummary] = useState({
    localStorageBytes: 0,
    idbBytes: 0,
    totalBytes: 0,
    idbAvailable: true,
    sessionsInIdb: false,
    passagesInIdb: false,
  });

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null); // { type: 'success' | 'error', text }
  const [canUndo, setCanUndo] = useState(() => hasUndoSnapshot());

  // Import preview modal state
  const [pendingBackup, setPendingBackup] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [importMode, setImportMode] = useState('merge');

  const refreshStorageStats = useCallback(async () => {
    const info = await getStorageSummaryAsync();
    setStorageSummary(info);
  }, []);

  useEffect(() => {
    setCanUndo(hasUndoSnapshot());
    void refreshStorageStats();
  }, [sessions, settings, refreshStorageStats]);

  const refreshAllContexts = async () => {
    await refreshFromStorageAsync();
    refreshGamificationFromStorage();
    refreshThemeFromStorage();
    await refreshStorageStats();
    setCanUndo(hasUndoSnapshot());
  };

  const handleExport = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const { payload, filename } = await buildBackupPayloadAsync();
      triggerJsonDownload(payload, filename);
      updateSettings({ lastBackupAt: payload.exportedAt });
      setStatusMsg({
        type: 'success',
        text: `Exported backup (${filename}) covering all keypilot_* keys and IndexedDB data.`,
      });
    } catch {
      setStatusMsg({
        type: 'error',
        text: 'Could not generate backup export.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setStatusMsg(null);
    setBusy(true);
    try {
      const text = await file.text();
      const validation = validateBackupPayload(text);
      if (!validation.valid) {
        setStatusMsg({ type: 'error', text: validation.error });
        return;
      }
      const preview = await computeBackupPreviewAsync(validation.backup);
      setPendingBackup(validation.backup);
      setPreviewData(preview);
      setImportMode('merge');
    } catch {
      setStatusMsg({
        type: 'error',
        text: 'Failed to read the selected backup file.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingBackup) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await importBackupAsync(pendingBackup, importMode);
      if (!res.ok) {
        setStatusMsg({ type: 'error', text: res.error });
        return;
      }
      setPendingBackup(null);
      setPreviewData(null);
      await refreshAllContexts();
      setStatusMsg({
        type: 'success',
        text: `Backup imported (${res.mode === 'merge' ? 'Merged' : 'Replaced'}): ${pluralize(
          res.sessionsCount,
          'session'
        )}, ${pluralize(res.passagesCount, 'passage')}. Safety snapshot saved.`,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUndoImport = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await undoLastImportAsync();
      if (!res.ok) {
        setStatusMsg({ type: 'error', text: res.error });
        return;
      }
      await refreshAllContexts();
      setStatusMsg({
        type: 'success',
        text: 'Restored pre-import safety snapshot cleanly.',
      });
    } finally {
      setBusy(false);
    }
  };

  const resultingPreview =
    previewData && (importMode === 'merge' ? previewData.merged : previewData.incoming);

  return (
    <Card as="section" className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--kp-accent)' }} aria-hidden="true" />
            <h2 className="text-sm font-bold">Backup &amp; Data</h2>
          </div>
          <p className="text-xs" style={{ color: 'var(--kp-text-muted)' }}>
            Export or restore all local settings, themes, sessions, passages, achievements, and IndexedDB collections.
          </p>
        </div>
        <Badge color={storageSummary.idbAvailable ? 'var(--kp-success)' : 'var(--kp-warn)'}>
          {storageSummary.idbAvailable ? 'IndexedDB Active' : 'LocalStorage Fallback'}
        </Badge>
      </div>

      {/* Storage Overview */}
      <div
        className="rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
            <HardDrive className="w-3.5 h-3.5" aria-hidden="true" />
            LocalStorage: <strong style={{ color: 'var(--kp-text)' }}>{formatKb(storageSummary.localStorageBytes)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            IndexedDB: <strong style={{ color: 'var(--kp-text)' }}>{formatKb(storageSummary.idbBytes)}</strong>
          </span>
        </div>
        <span style={{ color: 'var(--kp-text-soft)' }}>
          {settings.lastBackupAt
            ? `Last backup: ${new Date(settings.lastBackupAt).toLocaleDateString()}`
            : 'No backup exported yet'}
        </span>
      </div>

      {/* Reminder toggle */}
      <label className="flex items-center justify-between min-h-11 cursor-pointer gap-3">
        <div>
          <span className="text-sm font-medium block">Remind me to back up every 14 days</span>
          <span className="text-xs" style={{ color: 'var(--kp-text-soft)' }}>
            Shows a dismissible reminder banner when your latest backup is over two weeks old.
          </span>
        </div>
        <input
          type="checkbox"
          checked={settings.backupReminderEnabled !== false}
          onChange={(e) => updateSettings({ backupReminderEnabled: e.target.checked })}
          className="w-5 h-5 shrink-0"
        />
      </label>

      {/* Export & Import Controls */}
      <div className="flex flex-wrap gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleExport}
          disabled={busy}
          className="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export Backup (.json)
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          aria-label="Choose KeyPilot backup JSON file"
          className="sr-only"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          className="min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-60"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border-strong)',
            color: 'var(--kp-text)',
          }}
        >
          <Upload className="w-4 h-4" aria-hidden="true" />
          Import Backup (.json)
        </button>
      </div>

      {/* One-Tap Undo Import */}
      {canUndo && (
        <div
          className="rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-accent)',
          }}
        >
          <p className="text-xs font-semibold" style={{ color: 'var(--kp-text)' }}>
            Automatic pre-import safety backup is ready (kept until reload).
          </p>
          <button
            type="button"
            onClick={handleUndoImport}
            disabled={busy}
            className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer border"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border-strong)',
              color: 'var(--kp-accent)',
            }}
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            Undo Last Import
          </button>
        </div>
      )}

      {/* Status / Error Message */}
      {statusMsg && (
        <div
          role={statusMsg.type === 'error' ? 'alert' : 'status'}
          className="rounded-xl border p-3 flex items-start gap-2 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: statusMsg.type === 'error' ? 'var(--kp-danger)' : 'var(--kp-success)',
            color: statusMsg.type === 'error' ? 'var(--kp-danger)' : 'var(--kp-success)',
          }}
        >
          {statusMsg.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Import Preview Modal */}
      <Modal
        isOpen={Boolean(pendingBackup && previewData)}
        onClose={() => {
          setPendingBackup(null);
          setPreviewData(null);
        }}
        title="Preview Backup Import"
        maxWidth="max-w-xl"
      >
        {pendingBackup && previewData && resultingPreview && (
          <div className="space-y-4">
            <div
              className="rounded-xl border p-3 text-xs space-y-1"
              style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
            >
              <div className="flex flex-wrap justify-between gap-2">
                <span>
                  Backup Format: <strong>v{previewData.incoming.exportVersion}</strong> •{' '}
                  {previewData.incoming.totalKeys} keys
                </span>
                {previewData.incoming.exportedAt && (
                  <span style={{ color: 'var(--kp-text-soft)' }}>
                    Exported {new Date(previewData.incoming.exportedAt).toLocaleString()}
                  </span>
                )}
              </div>
              {previewData.incoming.hasIdbData && (
                <p style={{ color: 'var(--kp-accent)' }} className="font-semibold">
                  Includes IndexedDB large-collection data.
                </p>
              )}
            </div>

            {/* Mode Selector */}
            <div className="space-y-2" role="radiogroup" aria-label="Import mode">
              <span className="text-xs font-bold block" style={{ color: 'var(--kp-text-muted)' }}>
                Choose Import Mode
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  role="radio"
                  aria-checked={importMode === 'merge'}
                  onClick={() => setImportMode('merge')}
                  className="min-h-11 text-left rounded-xl border p-3 cursor-pointer space-y-1"
                  style={{
                    backgroundColor:
                      importMode === 'merge' ? 'var(--kp-bg-elevated)' : 'var(--kp-bg-subtle)',
                    borderColor:
                      importMode === 'merge' ? 'var(--kp-accent)' : 'var(--kp-border)',
                  }}
                >
                  <div className="text-xs font-extrabold flex items-center justify-between">
                    <span>Merge (Recommended)</span>
                    {importMode === 'merge' && <Badge>Selected</Badge>}
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
                    Keeps higher XP/level/progress and unions sessions, passages, and history by ID with no duplicates.
                  </p>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={importMode === 'replace'}
                  onClick={() => setImportMode('replace')}
                  className="min-h-11 text-left rounded-xl border p-3 cursor-pointer space-y-1"
                  style={{
                    backgroundColor:
                      importMode === 'replace' ? 'var(--kp-bg-elevated)' : 'var(--kp-bg-subtle)',
                    borderColor:
                      importMode === 'replace' ? 'var(--kp-danger)' : 'var(--kp-border)',
                  }}
                >
                  <div className="text-xs font-extrabold flex items-center justify-between">
                    <span>Replace All Data</span>
                    {importMode === 'replace' && <Badge color="var(--kp-danger)">Selected</Badge>}
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--kp-text-muted)' }}>
                    Overwrites all current local keys and IndexedDB data with the incoming backup.
                  </p>
                </button>
              </div>
            </div>

            {/* Changes Comparison Table */}
            <div
              className="rounded-xl border overflow-x-auto"
              style={{ borderColor: 'var(--kp-border)' }}
            >
              <table className="w-full text-xs">
                <thead style={{ backgroundColor: 'var(--kp-bg-subtle)', color: 'var(--kp-text-muted)' }}>
                  <tr>
                    <th className="text-left px-3 py-2 font-bold">Metric</th>
                    <th className="text-right px-3 py-2 font-bold">Current</th>
                    <th className="text-right px-3 py-2 font-bold">Backup</th>
                    <th className="text-right px-3 py-2 font-bold" style={{ color: 'var(--kp-accent)' }}>
                      After
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--kp-border)' }}>
                  {[
                    { label: 'Sessions', key: 'sessions' },
                    { label: 'Custom Passages', key: 'passages' },
                    { label: 'Total XP', key: 'xp' },
                    { label: 'Player Level', key: 'level' },
                    { label: 'Completed Stages', key: 'completedStages' },
                    { label: 'Completed Lessons', key: 'completedLessons' },
                    { label: 'Achievements', key: 'unlockedAchievements' },
                  ].map((row) => (
                    <tr key={row.key}>
                      <td className="px-3 py-2 font-semibold">{row.label}</td>
                      <td className="px-3 py-2 text-right font-mono-typing">
                        {previewData.current[row.key]}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-typing">
                        {previewData.incoming[row.key]}
                      </td>
                      <td
                        className="px-3 py-2 text-right font-mono-typing font-bold"
                        style={{ color: 'var(--kp-accent)' }}
                      >
                        {resultingPreview[row.key]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-[11px]" style={{ color: 'var(--kp-text-soft)' }}>
              An automatic safety backup of your current browser data will be captured before applying changes so you can undo anytime before reloading.
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingBackup(null);
                  setPreviewData(null);
                }}
                className="min-h-11 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={busy}
                className="min-h-11 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: importMode === 'replace' ? 'var(--kp-danger)' : 'var(--kp-accent)',
                  color: 'var(--kp-accent-contrast)',
                }}
              >
                {importMode === 'replace' ? 'Replace Data Now' : 'Merge & Import'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
