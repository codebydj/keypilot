import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Download, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getCustomPassagesAsync } from '../../utils/storage';
import { buildBackupPayloadAsync, shouldShowBackupReminder } from '../../utils/backupRestore';
import { triggerJsonDownload } from '../settings/BackupDataCard';

export function BackupReminderBanner() {
  const navigate = useNavigate();
  const { settings, sessions, updateSettings } = useApp();
  const [passages, setPassages] = useState([]);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    getCustomPassagesAsync().then((list) => {
      if (active) setPassages(list);
    });
    return () => {
      active = false;
    };
  }, [sessions.length]);

  const show = shouldShowBackupReminder(settings, sessions, passages);
  if (!show) return null;

  const handleQuickExport = async () => {
    setExporting(true);
    try {
      const { payload, filename } = await buildBackupPayloadAsync();
      triggerJsonDownload(payload, filename);
      updateSettings({ lastBackupAt: payload.exportedAt });
    } finally {
      setExporting(false);
    }
  };

  const handleDismiss = () => {
    updateSettings({ backupReminderDismissedAt: new Date().toISOString() });
  };

  return (
    <div
      role="region"
      aria-label="Backup reminder"
      className="mb-4 rounded-2xl border p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3"
      style={{
        backgroundColor: 'var(--kp-bg-elevated)',
        borderColor: 'var(--kp-warn)',
      }}
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <ShieldAlert
          className="w-5 h-5 shrink-0 mt-0.5 sm:mt-0"
          style={{ color: 'var(--kp-warn)' }}
          aria-hidden="true"
        />
        <p className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--kp-text)' }}>
          It&apos;s been 14+ days since your last backup. Export a JSON copy to keep your progress safe.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 ml-auto">
        <button
          type="button"
          onClick={handleQuickExport}
          disabled={exporting}
          className="min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
          style={{
            backgroundColor: 'var(--kp-accent)',
            color: 'var(--kp-accent-contrast)',
          }}
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Export Now
        </button>
        <button
          type="button"
          onClick={() => navigate('/settings')}
          className="min-h-11 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text)',
          }}
        >
          Backup Settings
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss backup reminder for 14 days"
          className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-subtle)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Later</span>
        </button>
      </div>
    </div>
  );
}
