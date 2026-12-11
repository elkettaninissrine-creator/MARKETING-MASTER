import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FolderPlus,
  FolderSync,
  HardDrive,
  Loader2,
  Power,
  RefreshCw,
} from 'lucide-react';
import {
  fetchWorkspaceFiles,
  fetchWorkspaceFolders,
  saveWorkspaceFile,
  WorkspaceFolderKey,
} from '../services/studioApi';

interface LocalPcSyncPanelProps {
  onImportedFile?: (folder: WorkspaceFolderKey, url: string, name: string) => void;
  onSyncComplete?: () => void;
  compact?: boolean;
}

interface WritableStreamLike {
  write: (data: Blob | string | ArrayBuffer) => Promise<void>;
  close: () => Promise<void>;
}

interface FileSystemHandleLike {
  kind: 'file' | 'directory';
  name: string;
  getFile?: () => Promise<File>;
  createWritable?: () => Promise<WritableStreamLike>;
  entries?: () => AsyncIterable<[string, FileSystemHandleLike]>;
  getDirectoryHandle?: (
    name: string,
    opts?: { create?: boolean }
  ) => Promise<DirectoryHandleLike>;
  getFileHandle?: (name: string, opts?: { create?: boolean }) => Promise<FileSystemHandleLike>;
}

interface DirectoryHandleLike extends FileSystemHandleLike {
  entries: () => AsyncIterable<[string, FileSystemHandleLike]>;
  getDirectoryHandle: (
    name: string,
    opts?: { create?: boolean }
  ) => Promise<DirectoryHandleLike>;
  getFileHandle: (name: string, opts?: { create?: boolean }) => Promise<FileSystemHandleLike>;
}

const ALL_12_FOLDER_KEYS: WorkspaceFolderKey[] = [
  '01_images',
  '02_videos',
  '03_scripts',
  '04_prompts',
  '05_audio',
  '06_exports',
  '07_workflows',
  '08_projets',
  '09_voix_clones',
  '10_campagnes',
  '11_templates',
  '12_imports_pc',
];

const TEXT_FOLDERS = new Set<WorkspaceFolderKey>([
  '03_scripts',
  '04_prompts',
  '07_workflows',
  '08_projets',
  '10_campagnes',
  '11_templates',
]);

function classifyFileToFolder(file: File, parentHint = ''): WorkspaceFolderKey {
  const hint = parentHint.toLowerCase();
  const explicitMatch = ALL_12_FOLDER_KEYS.find((k) => hint.includes(k));
  if (explicitMatch) return explicitMatch;

  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  if (name.endsWith('.heydern.json') || name.endsWith('.boss4life.json') || /projet|project/i.test(name)) {
    return '08_projets';
  }
  if (/workflow|n8n/i.test(name) && name.endsWith('.json')) {
    return '07_workflows';
  }
  if (/template|modele|preset/i.test(name)) {
    return '11_templates';
  }
  if (/campagne|campaign|social|plan/i.test(name) && /\.(json|txt|md|csv)$/i.test(name)) {
    return '10_campagnes';
  }
  if (/clone|voix_clone|elevenlabs/i.test(name) && (type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac)$/i.test(name))) {
    return '09_voix_clones';
  }
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(name)) {
    return '01_images';
  }
  if (type.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi)$/i.test(name)) {
    return /export|render|final/i.test(name) ? '06_exports' : '02_videos';
  }
  if (type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(name)) {
    return '05_audio';
  }
  if (/prompt/i.test(name)) {
    return '04_prompts';
  }
  if (/\.(srt|vtt|txt|md|csv)$/i.test(name) || /script/i.test(name)) {
    return '03_scripts';
  }
  if (name.endsWith('.json')) {
    return '08_projets';
  }
  return '12_imports_pc';
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Lecture impossible : ${file.name}`));
    reader.readAsDataURL(file);
  });
}

async function collectFilesFromDirectory(
  dir: DirectoryHandleLike,
  depth = 0,
  parentHint = ''
): Promise<Array<{ file: File; hint: string }>> {
  if (depth > 3) return [];
  const results: Array<{ file: File; hint: string }> = [];
  for await (const [, handle] of dir.entries()) {
    if (handle.kind === 'file' && handle.getFile) {
      try {
        results.push({ file: await handle.getFile(), hint: parentHint });
      } catch {
        // skip unreadable system files
      }
    } else if (handle.kind === 'directory' && handle.entries && !handle.name.startsWith('.')) {
      const nextHint = `${parentHint}/${handle.name}`;
      const nested = await collectFilesFromDirectory(
        handle as DirectoryHandleLike,
        depth + 1,
        nextHint
      );
      results.push(...nested);
    }
  }
  return results;
}

export function LocalPcSyncPanel({
  onImportedFile,
  onSyncComplete,
  compact = false,
}: LocalPcSyncPanelProps) {
  const fallbackFolderInputRef = useRef<HTMLInputElement | null>(null);
  const dirHandleRef = useRef<DirectoryHandleLike | null>(null);
  const importedFingerprintsRef = useRef<Set<string>>(new Set());

  const [folderName, setFolderName] = useState<string>('');
  const [autoWatch, setAutoWatch] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [exportingToPc, setExportingToPc] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const [lastScanAt, setLastScanAt] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recentImports, setRecentImports] = useState<
    Array<{ folder: WorkspaceFolderKey; name: string }>
  >([]);

  const importFileBatch = async (items: Array<{ file: File; hint: string }>) => {
    const eligible = items.filter(({ file: f }) => {
      if (f.name.startsWith('.') || f.name === 'README_HEYDERN_DOSSIERS.txt' || f.name === 'README_BOSS4LIFE_DOSSIERS.txt') return false;
      if (f.size === 0 || f.size > 120 * 1024 * 1024) return false;
      const key = `${f.name}:${f.size}:${f.lastModified}`;
      return !importedFingerprintsRef.current.has(key);
    });

    if (eligible.length === 0) {
      setLastScanAt(new Date().toLocaleTimeString('fr-FR'));
      return 0;
    }

    setSyncing(true);
    setErrorMessage(null);
    let newlyImported = 0;

    try {
      for (const { file, hint } of eligible) {
        const folder = classifyFileToFolder(file, hint);
        const fp = `${file.name}:${file.size}:${file.lastModified}`;

        try {
          const isText =
            TEXT_FOLDERS.has(folder) &&
            (file.type.startsWith('text/') ||
              /\.(txt|md|json|csv|srt|vtt)$/i.test(file.name));
          let savedUrl = '';
          if (isText) {
            const text = await file.text();
            const res = await saveWorkspaceFile({
              folder,
              filename: file.name,
              content: text,
            });
            savedUrl = res.file.url;
          } else {
            const base64 = await fileToBase64(file);
            const res = await saveWorkspaceFile({
              folder,
              filename: file.name,
              base64,
            });
            savedUrl = res.file.url;
          }

          importedFingerprintsRef.current.add(fp);
          newlyImported += 1;
          setRecentImports((prev) => [{ folder, name: file.name }, ...prev].slice(0, 10));
          if (savedUrl && onImportedFile) {
            onImportedFile(folder, savedUrl, file.name);
          }
        } catch {
          // continue importing remaining files
        }
      }

      if (newlyImported > 0) {
        setImportedCount((c) => c + newlyImported);
        setStatusMessage(
          `${newlyImported} fichier(s) importé(s) sans limite depuis votre PC et classé(s) dans les 12 dossiers HEYDERN !`
        );
        onSyncComplete?.();
      }
      setLastScanAt(new Date().toLocaleTimeString('fr-FR'));
      return newlyImported;
    } finally {
      setSyncing(false);
    }
  };

  const scanConnectedDirectory = async () => {
    const dir = dirHandleRef.current;
    if (!dir) return;
    try {
      const files = await collectFilesFromDirectory(dir);
      await importFileBatch(files);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Impossible de relire le dossier PC connecté.'
      );
    }
  };

  // Automatic background folder polling every 5 seconds when connected via showDirectoryPicker
  useEffect(() => {
    if (!autoWatch || !dirHandleRef.current) return;
    const timer = window.setInterval(() => {
      if (!syncing && !exportingToPc && dirHandleRef.current) {
        void scanConnectedDirectory();
      }
    }, 5000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoWatch, folderName, syncing, exportingToPc]);

  const handleCreate12FoldersOnPc = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    const win = window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
    };

    if (typeof win.showDirectoryPicker !== 'function') {
      setErrorMessage(
        'Votre navigateur bloque la création directe sur disque (mode iframe/Safari). Ouvrez HEYDERN en fenêtre native ou installez le .EXE pour créer automatiquement les 12 dossiers dans Documents/HEYDERN_Studio/.'
      );
      return;
    }

    setSyncing(true);
    try {
      const parentHandle = await win.showDirectoryPicker({ mode: 'readwrite' });
      const rootHandle = await parentHandle.getDirectoryHandle('HEYDERN_Studio', {
        create: true,
      });

      for (const folderKey of ALL_12_FOLDER_KEYS) {
        await rootHandle.getDirectoryHandle(folderKey, { create: true });
      }

      try {
        const readmeHandle = await rootHandle.getFileHandle('README_HEYDERN_DOSSIERS.txt', {
          create: true,
        });
        if (readmeHandle.createWritable) {
          const writable = await readmeHandle.createWritable();
          await writable.write(
            [
              'HEYDERN — AI Video, Streaming & Business Studio · Arborescence Locale PC (12 Dossiers)',
              '=====================================================================================',
              ...ALL_12_FOLDER_KEYS.map((k) => `- ${k}/`),
              '',
              'Déposez vos médias dans ces dossiers : HEYDERN les importe automatiquement.',
            ].join('\n')
          );
          await writable.close();
        }
      } catch {
        // non-fatal
      }

      dirHandleRef.current = rootHandle;
      setFolderName(`${parentHandle.name}/HEYDERN_Studio`);
      setAutoWatch(true);
      setStatusMessage(
        `Les 12 dossiers HEYDERN_Studio (01_images → 12_imports_pc) ont été créés sur votre PC et connectés en Auto-Sync !`
      );
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return;
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Impossible de créer les 12 dossiers dans cet emplacement (essayez en fenêtre hors iframe).'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleExportWorkspaceToPc = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    const win = window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
    };

    let targetRoot = dirHandleRef.current;
    if (!targetRoot) {
      if (typeof win.showDirectoryPicker !== 'function') {
        setErrorMessage(
          'Utilisez le bouton « Exporter tout le Workspace » ci-dessous pour télécharger vos 12 dossiers sur ce navigateur.'
        );
        return;
      }
      try {
        const picked = await win.showDirectoryPicker({ mode: 'readwrite' });
        targetRoot = await picked.getDirectoryHandle('HEYDERN_Studio', { create: true });
        dirHandleRef.current = targetRoot;
        setFolderName(`${picked.name}/HEYDERN_Studio`);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setErrorMessage('Accès écriture PC refusé par le navigateur.');
        return;
      }
    }

    setExportingToPc(true);
    let exportedCount = 0;

    try {
      const { folders } = await fetchWorkspaceFolders();
      for (const meta of folders) {
        const subDir = await targetRoot.getDirectoryHandle(meta.key, { create: true });
        if (meta.fileCount === 0) continue;
        const { files } = await fetchWorkspaceFiles(meta.key);
        for (const f of files) {
          try {
            const resp = await fetch(f.url);
            if (!resp.ok) continue;
            const blob = await resp.blob();
            const fileHandle = await subDir.getFileHandle(f.name, { create: true });
            if (fileHandle.createWritable) {
              const writable = await fileHandle.createWritable();
              await writable.write(blob);
              await writable.close();
              exportedCount += 1;
            }
          } catch {
            // skip individual write failure
          }
        }
      }
      setStatusMessage(
        `Export App → PC terminé : ${exportedCount} fichier(s) copié(s) dans vos 12 dossiers locaux PC !`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Échec de la synchronisation App → PC.'
      );
    } finally {
      setExportingToPc(false);
    }
  };

  const handleConnectPcFolder = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    const win = window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
    };

    if (typeof win.showDirectoryPicker === 'function') {
      try {
        const handle = await win.showDirectoryPicker({ mode: 'readwrite' });
        dirHandleRef.current = handle;
        setFolderName(handle.name);
        setAutoWatch(true);
        const files = await collectFilesFromDirectory(handle);
        const count = await importFileBatch(files);
        if (count === 0) {
          setStatusMessage(
            `Dossier PC « ${handle.name} » connecté en Auto-Sync (scan toutes les 5s). Déposez vos médias, voix, scripts ou workflows dedans !`
          );
        }
        return;
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'AbortError') return;
      }
    }

    // Graceful fallback: native browser folder picker (works everywhere, including iframes)
    fallbackFolderInputRef.current?.click();
  };

  const handleFallbackFolderChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;
    const firstPath = (picked[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
    const rootName = firstPath.split('/')[0] || 'Dossier PC';
    setFolderName(rootName);
    const wrapped = picked.map((f) => ({
      file: f,
      hint: (f as File & { webkitRelativePath?: string }).webkitRelativePath || '',
    }));
    await importFileBatch(wrapped);
    e.target.value = '';
  };

  return (
    <div
      className={`rounded-xl border border-[#E7C796]/30 bg-[#140F12] ${
        compact ? 'p-4' : 'p-5'
      } space-y-3`}
    >
      <input
        ref={fallbackFolderInputRef}
        type="file"
        multiple
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        onChange={handleFallbackFolderChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <HardDrive className="h-4 w-4 text-[#E7C796] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white">
              HEYDERN Sync PC Bi-Directionnelle & 12 Dossiers Auto-Créés
            </h3>
            <p className="text-xs text-[#A896A0] mt-0.5">
              Créez directement les 12 dossiers (<code className="text-[#E7C796]">01_images</code> → <code className="text-[#E7C796]">12_imports_pc</code>) sur votre PC, importez sans limite par simple dépôt et exportez vos rendus App → PC en 1 clic.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCreate12FoldersOnPc()}
            disabled={syncing || exportingToPc}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {syncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FolderPlus className="h-3.5 w-3.5" />
            )}
            <span>Créer les 12 dossiers sur mon PC</span>
          </button>

          <button
            type="button"
            onClick={() => void handleConnectPcFolder()}
            disabled={syncing || exportingToPc}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <FolderSync className="h-3.5 w-3.5" />
            <span>{folderName ? `Changer (${folderName})` : 'Importer un dossier PC'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportWorkspaceToPc()}
            disabled={syncing || exportingToPc}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-[#E11D64] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {exportingToPc ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5 text-[#E7C796]" />
            )}
            <span>Exporter App → PC</span>
          </button>

          {dirHandleRef.current && (
            <>
              <button
                type="button"
                onClick={() => void scanConnectedDirectory()}
                disabled={syncing}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs text-white hover:border-[#E7C796]/50 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-[#E7C796] ${syncing ? 'animate-spin' : ''}`} />
                <span>Scanner</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoWatch((w) => !w)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  autoWatch
                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                    : 'border-white/12 bg-[#1B1418] text-[#A896A0]'
                }`}
              >
                <Power className="h-3.5 w-3.5" />
                <span>Auto-Sync : {autoWatch ? 'ON (5s)' : 'OFF'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {(folderName || importedCount > 0 || lastScanAt) && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-[#B7A6AF] border-t border-white/8 pt-2.5 tabular-nums">
          {folderName && (
            <span>
              Dossier PC lié : <strong className="text-white">{folderName}</strong>
            </span>
          )}
          <span>
            Fichiers auto-importés : <strong className="text-[#E7C796]">{importedCount}</strong>
          </span>
          {lastScanAt && (
            <span>
              Dernier scan : <strong className="text-white">{lastScanAt}</strong>
            </span>
          )}
        </div>
      )}

      {statusMessage && (
        <p className="flex items-center gap-1.5 text-xs text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{statusMessage}</span>
        </p>
      )}
      {errorMessage && <p className="text-xs text-rose-400">{errorMessage}</p>}

      {recentImports.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {recentImports.map((item, idx) => (
            <span
              key={`${item.name}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/8 bg-[#0D0B0E] px-2 py-1 text-[10px] text-[#D6C6CE] font-mono"
            >
              <span className="text-[#E7C796]">{item.folder}/</span>
              <span className="truncate max-w-[150px]">{item.name}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
