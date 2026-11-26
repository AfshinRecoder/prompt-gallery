import React, {useRef, useState} from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FolderArchive,
  FolderInput,
  FolderOutput,
  HardDrive,
  Languages,
  Lock,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {GUEST_USER_ID, Language, StorageStats, ThemeMode, UserProfile} from '../types/prompt';
import {
  clearAllDatabaseByAdmin,
  requestPersistentStorage,
  resetAllPromptCopyCounts,
} from '../db/promptDb';
import {
  exportDatabaseArchive,
  exportFolderBackupDirect,
  exportFolderBackupZip,
  importDatabaseArchive,
  importFromBackupFolder,
  importFromBackupZip,
  supportsDirectoryExport,
} from '../db/backup';
import {Translations} from '../i18n';

interface BackupStoragePanelProps {
  stats: StorageStats;
  activeUser: UserProfile | null;
  users: UserProfile[];
  t: Translations;
  theme: ThemeMode;
  lang: Language;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeLang: (lang: Language) => void;
  onRefresh: () => Promise<void>;
  onBackupRestored?: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export const BackupStoragePanel: React.FC<BackupStoragePanelProps> = ({
  stats,
  activeUser,
  users,
  t,
  theme,
  lang,
  onChangeTheme,
  onChangeLang,
  onRefresh,
  onBackupRestored,
}) => {
  const isAdmin = activeUser?.role === 'admin';
  const ownerId = activeUser ? activeUser.id : GUEST_USER_ID;
  const canFullReplace = isAdmin || users.length === 0;

  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [statusBanner, setStatusBanner] = useState<{type: 'ok' | 'err'; text: string} | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>(
    canFullReplace ? 'replace' : 'merge',
  );
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmResetCounters, setConfirmResetCounters] = useState(false);

  const effectiveImportMode: 'merge' | 'replace' = canFullReplace ? importMode : 'merge';

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const handleRequestPersist = async () => {
    const ok = await requestPersistentStorage();
    await onRefresh();
    setStatusBanner({
      type: ok ? 'ok' : 'err',
      text: ok ? t.persistEnabledMsg : t.persistWarnMsg,
    });
  };

  const handleDirectFolderBackup = async () => {
    setStatusBanner(null);
    setBusyMessage('...');
    setProgress(5);
    try {
      const result = await exportFolderBackupDirect({ownerId, isAdmin}, (pct, msg) => {
        setProgress(pct);
        setBusyMessage(msg);
      });
      setStatusBanner({
        type: 'ok',
        text: t.folderBackupSuccess(result.folderCount, result.fileCount),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setBusyMessage(null);
        return;
      }
      if (err instanceof Error && err.message === 'DIRECT_FOLDER_UNSUPPORTED') {
        await handleZipFolderBackup();
        return;
      }
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error',
      });
    } finally {
      setBusyMessage(null);
      setProgress(0);
    }
  };

  const handleZipFolderBackup = async () => {
    setStatusBanner(null);
    setBusyMessage('...');
    setProgress(5);
    try {
      const result = await exportFolderBackupZip({ownerId, isAdmin}, (pct, msg) => {
        setProgress(pct);
        setBusyMessage(msg);
      });
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setStatusBanner({
        type: 'ok',
        text: t.zipBackupSuccess(result.promptCount, result.imageCount),
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error',
      });
    } finally {
      setBusyMessage(null);
      setProgress(0);
    }
  };

  const handleExportJsonArchive = async () => {
    setStatusBanner(null);
    setBusyMessage('...');
    setProgress(5);
    try {
      const result = await exportDatabaseArchive({ownerId, isAdmin}, (pct, msg) => {
        setProgress(pct);
        setBusyMessage(msg);
      });
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setStatusBanner({
        type: 'ok',
        text: t.zipBackupSuccess(result.promptCount, result.imageCount),
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error',
      });
    } finally {
      setBusyMessage(null);
      setProgress(0);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStatusBanner(null);
    setBusyMessage('...');
    setProgress(5);
    try {
      const isZip =
        file.name.toLowerCase().endsWith('.zip') || file.type.includes('zip');
      const result = isZip
        ? await importFromBackupZip(
            file,
            effectiveImportMode,
            (pct, msg) => {
              setProgress(pct);
              setBusyMessage(msg);
            },
            canFullReplace,
          )
        : await importDatabaseArchive(
            file,
            effectiveImportMode,
            (pct, msg) => {
              setProgress(pct);
              setBusyMessage(msg);
            },
            canFullReplace,
          );
      await (onBackupRestored ? onBackupRestored() : onRefresh());
      setStatusBanner({
        type: 'ok',
        text:
          t.restoreSuccess(result.importedPrompts, result.importedImages) +
          (result.importedUsers > 0 ? t.restoreUsersNotice(result.importedUsers) : ''),
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error',
      });
    } finally {
      setBusyMessage(null);
      setProgress(0);
    }
  };

  const handleImportFolder = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setStatusBanner(null);
    setBusyMessage('...');
    setProgress(10);
    try {
      const result = await importFromBackupFolder(
        files,
        effectiveImportMode,
        (pct, msg) => {
          setProgress(pct);
          setBusyMessage(msg);
        },
        canFullReplace,
      );
      await (onBackupRestored ? onBackupRestored() : onRefresh());
      setStatusBanner({
        type: 'ok',
        text:
          t.restoreSuccess(result.importedPrompts, result.importedImages) +
          (result.importedUsers > 0 ? t.restoreUsersNotice(result.importedUsers) : ''),
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error',
      });
    } finally {
      e.target.value = '';
      setBusyMessage(null);
      setProgress(0);
    }
  };

  const handleResetCounters = async () => {
    if (!activeUser || !isAdmin) return;
    try {
      const count = await resetAllPromptCopyCounts(activeUser.id);
      setConfirmResetCounters(false);
      await onRefresh();
      setStatusBanner({
        type: 'ok',
        text: t.resetCountersSuccess(count),
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error',
      });
    }
  };

  const handleClearAll = async () => {
    if (!activeUser || !isAdmin) return;
    try {
      await clearAllDatabaseByAdmin(activeUser.id);
      setConfirmClear(false);
      await onRefresh();
      setStatusBanner({
        type: 'ok',
        text: t.clearSuccess,
      });
    } catch (err) {
      setStatusBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error',
      });
    }
  };

  return (
    <section className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t.storageTitle}</h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.storageSubtitle}</p>
      </div>

      {/* Appearance & Language Settings */}
      <div className="nova-glass rounded-2xl p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.settingsAppearanceTitle}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            {t.settingsAppearanceDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Theme Mode Selector */}
          <div className="nova-inset rounded-xl p-3.5">
            <span className="mb-2.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {t.settingsThemeLabel}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  theme === 'light' ? 'nova-btn-primary' : 'nova-btn-ghost'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>{t.lightMode}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  theme === 'dark' ? 'nova-btn-primary' : 'nova-btn-ghost'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>{t.darkMode}</span>
              </button>
            </div>
          </div>

          {/* Language Selector */}
          <div className="nova-inset rounded-xl p-3.5">
            <span className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <Languages className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span>{t.settingsLanguageLabel}</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeLang('fa')}
                className={`inline-flex items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  lang === 'fa' ? 'nova-btn-primary' : 'nova-btn-ghost'
                }`}
              >
                <span>{t.langPersian}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`inline-flex items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  lang === 'en' ? 'nova-btn-primary' : 'nova-btn-ghost'
                }`}
              >
                <span>{t.langEnglish}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium backdrop-blur-md ${
            statusBanner.type === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-300'
              : 'border-red-500/35 bg-red-500/12 text-red-700 dark:border-red-400/30 dark:text-red-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusBanner.text}</span>
        </div>
      )}

      {busyMessage && (
        <div className="space-y-2 rounded-xl border border-sky-400/35 bg-sky-500/12 p-4 backdrop-blur-md">
          <div className="flex items-center justify-between text-xs font-medium text-sky-800 dark:text-sky-200">
            <span>{busyMessage}</span>
            <span className="font-mono tabular-nums">{progress}%</span>
          </div>
          <div className="nova-inset h-1.5 overflow-hidden rounded-full">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-200"
              style={{width: `${progress}%`}}
            />
          </div>
        </div>
      )}

      {/* Storage Stats Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="nova-glass rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">{t.statPrompts}</span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {stats.promptCount}
          </div>
        </div>
        <div className="nova-glass rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">{t.statVariations}</span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {stats.variationCount}
          </div>
        </div>
        <div className="nova-glass rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">{t.statImages}</span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
            {stats.imageCount}
          </div>
        </div>
        <div className="nova-glass rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">{t.statSize}</span>
          <div
            dir="ltr"
            className="mt-1.5 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums"
          >
            {formatBytes(stats.totalImageBytes)}
          </div>
        </div>
      </div>

      {/* Persistent Storage & Quota */}
      <div className="nova-glass flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15 text-sky-600 dark:text-sky-300">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.windowsStorageStatus}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                · {stats.isPersisted ? t.persistedLabel : t.normalStorageLabel}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.browserQuotaBytes > 0
                ? t.quotaEstimate(formatBytes(stats.browserQuotaBytes))
                : t.quotaFallback}
            </p>
          </div>
        </div>

        {!stats.isPersisted && (
          <button
            type="button"
            onClick={handleRequestPersist}
            className="nova-btn-ghost inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4 text-sky-500 dark:text-sky-400" />
            <span>{t.lockPersistent}</span>
          </button>
        )}
      </div>

      {/* Export / Import Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Folder Backup Card */}
        <div className="nova-glass flex flex-col justify-between rounded-2xl p-6">
          <div>
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100">
              <FolderOutput className="h-5 w-5 text-sky-500 dark:text-sky-400" />
              <h3 className="text-base font-semibold">{t.folderBackupTitle}</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {t.folderBackupDesc}
            </p>

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-400/35 bg-sky-500/10 px-3 py-2 text-[11px] font-medium text-sky-800 dark:border-sky-400/25 dark:bg-sky-500/12 dark:text-sky-200">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
              <span>
                {isAdmin
                  ? t.backupScopeAdminNote
                  : t.backupScopePersonalNote(activeUser ? activeUser.name : t.guestUserName)}
              </span>
            </div>

            <div
              dir="ltr"
              className="nova-inset mt-3 rounded-xl p-3 font-mono text-[11px] leading-relaxed text-slate-700 dark:text-slate-300"
            >
              <div>PromptVault-Backup/</div>
              <div className="pl-3">├── 001 - Prompt Name/</div>
              <div className="pl-7">├── prompt.txt</div>
              <div className="pl-7">└── images/ (1.jpg, 2.png, ...)</div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={Boolean(busyMessage)}
              onClick={handleZipFolderBackup}
              className="nova-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
            >
              <FolderArchive className="h-4 w-4" />
              <span>{t.btnZipFolderBackup}</span>
            </button>

            {supportsDirectoryExport() && (
              <button
                type="button"
                disabled={Boolean(busyMessage)}
                onClick={handleDirectFolderBackup}
                className="nova-btn-ghost inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium transition-all disabled:opacity-50 cursor-pointer"
              >
                <FolderOutput className="h-4 w-4" />
                <span>{t.btnDirectFolderBackup}</span>
              </button>
            )}

            <button
              type="button"
              disabled={Boolean(busyMessage)}
              onClick={handleExportJsonArchive}
              className="nova-btn-ghost inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-all disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.btnDownloadJsonBackup}</span>
            </button>
          </div>
        </div>

        {/* Restore Card (.zip / .json / Folder) */}
        <div className="nova-glass flex flex-col justify-between rounded-2xl p-6">
          <div>
            <div className="flex items-center gap-2.5 text-slate-900 dark:text-slate-100">
              <Database className="h-5 w-5 text-sky-500 dark:text-sky-400" />
              <h3 className="text-base font-semibold">{t.restoreTitle}</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {t.restoreDesc}
            </p>

            <div className="mt-4 space-y-2">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
                <label
                  className={`flex items-center gap-2 ${
                    canFullReplace ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="importMode"
                    disabled={!canFullReplace}
                    checked={effectiveImportMode === 'replace'}
                    onChange={() => canFullReplace && setImportMode('replace')}
                    className="accent-sky-500"
                  />
                  <span>{t.replaceMode}</span>
                  {!canFullReplace && <Lock className="h-3 w-3 text-slate-500" />}
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="importMode"
                    checked={effectiveImportMode === 'merge'}
                    onChange={() => setImportMode('merge')}
                    className="accent-sky-500"
                  />
                  <span>{t.mergeMode}</span>
                </label>
              </div>
              {!canFullReplace && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.replaceModeAdminOnly}
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,.json,.promptvault.json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              disabled={Boolean(busyMessage)}
              onClick={() => fileInputRef.current?.click()}
              className="nova-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>{t.btnSelectZipOrJsonBackup}</span>
            </button>

            <input
              ref={(el) => {
                folderInputRef.current = el;
                if (el) {
                  el.setAttribute('webkitdirectory', '');
                  el.setAttribute('directory', '');
                }
              }}
              type="file"
              multiple
              className="hidden"
              onChange={handleImportFolder}
            />
            <button
              type="button"
              disabled={Boolean(busyMessage)}
              onClick={() => folderInputRef.current?.click()}
              className="nova-btn-ghost inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium transition-all disabled:opacity-50 cursor-pointer"
            >
              <FolderInput className="h-4 w-4" />
              <span>{t.btnSelectBackupFolder}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Reset Prompt Copy Counters (Admin Only) */}
      <div className="nova-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.resetCountersTitle}
            </h3>
            {!isAdmin && (
              <span className="nova-inset inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                <Lock className="h-3 w-3" />
                <span>{t.adminOnlyLockBadge}</span>
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            {t.resetCountersDesc}
          </p>
          {!isAdmin && (
            <p className="mt-1 text-[11px] font-medium text-sky-700 dark:text-sky-300">
              {t.adminOnlyFeatureHint}
            </p>
          )}
        </div>

        {!isAdmin ? (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="nova-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium opacity-60 cursor-not-allowed"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{t.btnResetCounters}</span>
          </button>
        ) : confirmResetCounters ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetCounters(false)}
              className="nova-btn-ghost rounded-xl px-3 py-2 text-xs cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleResetCounters}
              className="nova-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              {t.confirmResetCounters}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmResetCounters(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/12 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-sky-200 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.btnResetCounters}</span>
          </button>
        )}
      </div>

      {/* Danger Zone (Admin Only) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-500/25 bg-red-500/[0.06] p-5 backdrop-blur-md">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-red-700 dark:text-red-300">
              {t.dangerTitle}
            </h3>
            {!isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-md border border-red-500/25 bg-red-500/10 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:text-red-300">
                <Lock className="h-3 w-3" />
                <span>{t.adminOnlyLockBadge}</span>
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{t.dangerDesc}</p>
          {!isAdmin && (
            <p className="mt-1 text-[11px] font-medium text-red-700/85 dark:text-red-300/90">
              {t.adminOnlyFeatureHint}
            </p>
          )}
        </div>

        {!isAdmin ? (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-700/70 opacity-70 cursor-not-allowed dark:text-red-300/70"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{t.btnClearAll}</span>
          </button>
        ) : confirmClear ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="nova-btn-ghost rounded-xl px-3 py-2 text-xs cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
            >
              {t.confirmClearAll}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/35 px-4 py-2 text-xs font-medium text-red-700 hover:bg-red-500/15 dark:text-red-300 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.btnClearAll}</span>
          </button>
        )}
      </div>
    </section>
  );
};
