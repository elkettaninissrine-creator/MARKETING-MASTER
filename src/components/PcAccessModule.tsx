import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  File,
  FilePlus2,
  FileText,
  Film,
  FolderOpen,
  HardDrive,
  Image,
  Loader2,
  Music,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  fetchWorkspaceFiles,
  fetchWorkspaceFolders,
  saveWorkspaceFile,
  WorkspaceFileEntry,
  WorkspaceFolderKey,
  WorkspaceFolderMeta,
} from '../services/studioApi';

interface PcAccessModuleProps {
  onUseFileInEditor: (folder: WorkspaceFolderKey, url: string, name: string) => void;
}

interface LocalPcFileEntry {
  id: string;
  name: string;
  relPath: string;
  size: number;
  type: string;
  file: File;
  handle?: FileSystemFileHandle;
  parentHandle?: FileSystemDirectoryHandle;
}

interface FsWindow extends Window {
  showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
}

const IMPORT_TARGETS: Array<{ key: WorkspaceFolderKey; label: string }> = [
  { key: '12_imports_pc', label: '12_imports_pc (Imports PC)' },
  { key: '01_images', label: '01_images (Images & Visuels)' },
  { key: '02_videos', label: '02_videos (Vidéos Brutes)' },
  { key: '05_audio', label: '05_audio (Musiques & Voix)' },
  { key: '03_scripts', label: '03_scripts (Scripts & Docs)' },
  { key: '07_workflows', label: '07_workflows (JSON n8n)' },
  { key: '08_projets', label: '08_projets (Projets)' },
];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      resolve(res.includes(',') ? res.split(',')[1] : res);
    };
    reader.onerror = () => reject(new Error('Impossible de lire le fichier local.'));
    reader.readAsDataURL(file);
  });
}

export function PcAccessModule({ onUseFileInEditor }: PcAccessModuleProps) {
  const fallbackDirInputRef = useRef<HTMLInputElement | null>(null);
  const fallbackFilesInputRef = useRef<HTMLInputElement | null>(null);

  const [dirHandle, setDirHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [pcFolderName, setPcFolderName] = useState<string>('');
  const [pcFiles, setPcFiles] = useState<LocalPcFileEntry[]>([]);
  const [pcSearch, setPcSearch] = useState('');
  const [importTarget, setImportTarget] = useState<WorkspaceFolderKey>('12_imports_pc');
  const [importingId, setImportingId] = useState<string | null>(null);

  // Local text file preview/editor
  const [selectedPcFile, setSelectedPcFile] = useState<LocalPcFileEntry | null>(null);
  const [previewText, setPreviewText] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [newPcFileName, setNewPcFileName] = useState('');
  const [creatingLocal, setCreatingLocal] = useState(false);

  // App Workspace (Export -> PC)
  const [wsFolders, setWsFolders] = useState<WorkspaceFolderMeta[]>([]);
  const [selectedWsFolder, setSelectedWsFolder] = useState<WorkspaceFolderKey>('06_exports');
  const [wsFiles, setWsFiles] = useState<WorkspaceFileEntry[]>([]);
  const [exportingName, setExportingName] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Full PC Access Mode: Web File System vs Local PC Companion Agent (Disk + Keyboard + Mouse)
  const [pcMode, setPcMode] = useState<'web-fs' | 'companion'>('web-fs');
  const [companionUrl, setCompanionUrl] = useState('http://127.0.0.1:4789');
  const [companionToken, setCompanionToken] = useState('BOSS4LIFE-LOCAL-PC-TOKEN');
  const [companionStatus, setCompanionStatus] = useState<{
    connected: boolean;
    platform?: string;
    homedir?: string;
    inputControlEnabled?: boolean;
    actionLog?: Array<{ at: string; type: string; detail: string }>;
  }>({ connected: false });
  const [companionTesting, setCompanionTesting] = useState(false);
  const [companionBrowsePath, setCompanionBrowsePath] = useState('C:\\');
  const [companionDirEntries, setCompanionDirEntries] = useState<
    Array<{ name: string; isDir: boolean; path: string }>
  >([]);
  const [companionTargetRoot, setCompanionTargetRoot] = useState('C:\\HEYDERN-Workspace');
  const [macroTypeText, setMacroTypeText] = useState('Bonjour depuis HEYDERN Auto-Pilot !');
  const [macroHotkey, setMacroHotkey] = useState('CTRL+S');
  const [macroMouseX, setMacroMouseX] = useState(640);
  const [macroMouseY, setMacroMouseY] = useState(420);

  const probeCompanion = async () => {
    setCompanionTesting(true);
    setError(null);
    try {
      const res = await fetch(`${companionUrl}/status`, {
        headers: { 'x-boss4life-token': companionToken },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setCompanionStatus({
        connected: true,
        platform: data.platform,
        homedir: data.homedir,
        inputControlEnabled: data.inputControlEnabled,
        actionLog: data.actionLog || [],
      });
      if (data.homedir && companionBrowsePath === 'C:\\') {
        setCompanionBrowsePath(data.homedir);
      }
      setNotice(
        `Agent Compagnon PC connecté (${data.platform} · ${data.homedir}) — Accès Disque, Clavier & Souris opérationnel.`
      );
    } catch {
      setCompanionStatus({ connected: false });
      setError(
        "Agent Compagnon PC non détecté sur 127.0.0.1:4789. Téléchargez le script ci-dessous et lancez `node heydern-pc-companion.cjs` sur votre PC."
      );
    } finally {
      setCompanionTesting(false);
    }
  };

  const handleCompanionListDir = async (targetPath?: string) => {
    const p = targetPath ?? companionBrowsePath;
    setError(null);
    try {
      const res = await fetch(`${companionUrl}/fs/list`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-boss4life-token': companionToken,
        },
        body: JSON.stringify({ dirPath: p }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur lecture disque PC.');
      setCompanionBrowsePath(data.dirPath);
      setCompanionDirEntries(data.entries || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion Agent Compagnon requise.');
    }
  };

  const handleCompanionSync12Folders = async () => {
    setError(null);
    try {
      const res = await fetch(`${companionUrl}/fs/sync-folders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-boss4life-token': companionToken,
        },
        body: JSON.stringify({ rootDir: companionTargetRoot }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur placement 12 dossiers.');
      setNotice(
        `Les 12 dossiers HEYDERN ont été créés et placés sur votre PC dans : ${data.rootDir}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Agent Compagnon PC non connecté.');
    }
  };

  const handleCompanionInputAction = async (payload: {
    action: 'type_text' | 'hotkey' | 'mouse_move' | 'mouse_click';
    text?: string;
    key?: string;
    x?: number;
    y?: number;
  }) => {
    setError(null);
    try {
      const res = await fetch(`${companionUrl}/input/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-boss4life-token': companionToken,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur commande Clavier/Souris.');
      setNotice(`Action OS exécutée sur votre PC : ${payload.action}`);
      void probeCompanion();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Agent Compagnon PC requis pour piloter Clavier/Souris.');
    }
  };

  const handleCompanionKillSwitch = async () => {
    try {
      await fetch(`${companionUrl}/kill`, {
        method: 'POST',
        headers: { 'x-boss4life-token': companionToken },
      });
      setNotice('ARRÊT D’URGENCE ACTIVÉ : Contrôle Clavier & Souris désactivé immédiatement.');
      void probeCompanion();
    } catch {
      setError('Impossible de joindre l’Agent Compagnon.');
    }
  };

  const loadWorkspaceData = async (folder: WorkspaceFolderKey) => {
    try {
      const [fRes, filesRes] = await Promise.all([
        fetchWorkspaceFolders(),
        fetchWorkspaceFiles(folder),
      ]);
      setWsFolders(fRes.folders);
      setWsFiles(filesRes.files);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadWorkspaceData(selectedWsFolder);
  }, [selectedWsFolder]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const readDirectoryHandle = async (rootHandle: FileSystemDirectoryHandle) => {
    const collected: LocalPcFileEntry[] = [];
    const walk = async (handle: FileSystemDirectoryHandle, prefix: string, depth: number) => {
      if (depth > 2 || collected.length >= 200) return;
      const iter = (handle as unknown as { values: () => AsyncIterable<FileSystemHandle> }).values();
      for await (const entry of iter) {
        if (collected.length >= 200) break;
        if (entry.kind === 'file') {
          const fh = entry as FileSystemFileHandle;
          const file = await fh.getFile();
          collected.push({
            id: `${prefix}${entry.name}-${file.lastModified}`,
            name: entry.name,
            relPath: `${prefix}${entry.name}`,
            size: file.size,
            type: file.type,
            file,
            handle: fh,
            parentHandle: handle,
          });
        } else if (entry.kind === 'directory' && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          await walk(entry as FileSystemDirectoryHandle, `${prefix}${entry.name}/`, depth + 1);
        }
      }
    };
    await walk(rootHandle, '', 0);
    setPcFiles(collected);
  };

  const handleMountPcFolder = async () => {
    setError(null);
    setNotice(null);
    const fsWin = window as FsWindow;
    if (typeof fsWin.showDirectoryPicker === 'function') {
      try {
        const handle = await fsWin.showDirectoryPicker({ mode: 'readwrite' });
        setDirHandle(handle);
        setPcFolderName(handle.name);
        await readDirectoryHandle(handle);
        setNotice(
          `Dossier PC "${handle.name}" connecté en lecture/écriture directe (Import, Export & Gestion de fichiers actifs).`
        );
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        // Cross-origin iframe or SecurityError: seamlessly fall back to folder picker input
      }
    }
    fallbackDirInputRef.current?.click();
  };

  const handleFallbackFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files || []);
    if (list.length === 0) return;
    const mapped: LocalPcFileEntry[] = list.slice(0, 200).map((f, idx) => {
      const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      return {
        id: `pc-${Date.now()}-${idx}`,
        name: f.name,
        relPath: rel,
        size: f.size,
        type: f.type,
        file: f,
      };
    });
    setDirHandle(null);
    const firstRoot = mapped[0]?.relPath.includes('/') ? mapped[0].relPath.split('/')[0] : 'Fichiers PC';
    setPcFolderName(firstRoot);
    setPcFiles(mapped);
    setNotice(`${mapped.length} fichier(s) chargés depuis votre PC ("${firstRoot}").`);
    e.target.value = '';
  };

  const handleSelectPcFile = async (entry: LocalPcFileEntry) => {
    setSelectedPcFile(entry);
    setPreviewText('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    const isText =
      entry.type.startsWith('text/') ||
      /\.(json|md|txt|csv|srt|ass|js|ts|tsx|html|css)$/i.test(entry.name);
    if (isText && entry.size < 350_000) {
      setPreviewText(await entry.file.text());
    } else if (
      entry.type.startsWith('image/') ||
      entry.type.startsWith('video/') ||
      entry.type.startsWith('audio/')
    ) {
      setPreviewUrl(URL.createObjectURL(entry.file));
    }
  };

  const handleSaveEditedPcFile = async () => {
    if (!selectedPcFile?.handle) return;
    try {
      const writable = await selectedPcFile.handle.createWritable();
      await writable.write(previewText);
      await writable.close();
      setNotice(`Fichier PC "${selectedPcFile.name}" modifié et enregistré sur votre disque !`);
      if (dirHandle) await readDirectoryHandle(dirHandle);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur écriture sur le fichier PC.');
    }
  };

  const handleCreateNewPcFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirHandle || !newPcFileName.trim()) return;
    setCreatingLocal(true);
    setError(null);
    try {
      const cleanName = newPcFileName.trim().replace(/[\\/]/g, '_');
      const fh = await dirHandle.getFileHandle(cleanName, { create: true });
      const writable = await fh.createWritable();
      await writable.write(`// Créé depuis HEYDERN PC Access le ${new Date().toLocaleString()}\n`);
      await writable.close();
      setNewPcFileName('');
      await readDirectoryHandle(dirHandle);
      setNotice(`Fichier "${cleanName}" créé directement dans votre dossier PC "${pcFolderName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de créer ce fichier sur le PC.');
    } finally {
      setCreatingLocal(false);
    }
  };

  const handleDeletePcFile = async (entry: LocalPcFileEntry) => {
    if (!entry.parentHandle) return;
    try {
      await entry.parentHandle.removeEntry(entry.name);
      if (selectedPcFile?.id === entry.id) setSelectedPcFile(null);
      if (dirHandle) await readDirectoryHandle(dirHandle);
      setNotice(`Fichier "${entry.name}" supprimé de votre dossier PC.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suppression impossible sur ce fichier.');
    }
  };

  const handleImportToWorkspace = async (entry: LocalPcFileEntry, openInEditor = false) => {
    setImportingId(entry.id);
    setError(null);
    setNotice(null);
    try {
      let targetFolder: WorkspaceFolderKey = importTarget;
      if (openInEditor) {
        if (entry.type.startsWith('image/')) targetFolder = '01_images';
        else if (entry.type.startsWith('video/')) targetFolder = '02_videos';
        else if (entry.type.startsWith('audio/')) targetFolder = '05_audio';
      }
      const isText = /\.(json|txt|md|csv|srt|ass)$/i.test(entry.name);
      const saved = isText
        ? await saveWorkspaceFile({
            folder: targetFolder,
            filename: entry.name,
            content: await entry.file.text(),
          })
        : await saveWorkspaceFile({
            folder: targetFolder,
            filename: entry.name,
            base64: await fileToBase64(entry.file),
          });
      setNotice(`"${entry.name}" importé dans ${targetFolder}/${saved.file.name} !`);
      await loadWorkspaceData(selectedWsFolder);
      if (openInEditor) {
        onUseFileInEditor(targetFolder, saved.file.url, saved.file.name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur import fichier PC.');
    } finally {
      setImportingId(null);
    }
  };

  const handleExportWorkspaceFileToPc = async (file: WorkspaceFileEntry) => {
    setExportingName(file.name);
    setError(null);
    setNotice(null);
    try {
      const resp = await fetch(file.url);
      if (!resp.ok) throw new Error('Téléchargement serveur impossible.');
      const blob = await resp.blob();

      if (dirHandle) {
        // Direct write into user's mounted PC folder!
        const fh = await dirHandle.getFileHandle(file.name, { create: true });
        const writable = await fh.createWritable();
        await writable.write(blob);
        await writable.close();
        await readDirectoryHandle(dirHandle);
        setNotice(`"${file.name}" exporté directement dans votre dossier PC "${pcFolderName}" !`);
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setNotice(`"${file.name}" téléchargé vers votre PC.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur export vers PC.');
    } finally {
      setExportingName(null);
    }
  };

  const filteredPcFiles = pcFiles.filter(
    (f) => !pcSearch.trim() || f.relPath.toLowerCase().includes(pcSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto">
      {/* Hidden Fallback Inputs (webkitdirectory + multi-file) */}
      <input
        ref={fallbackDirInputRef}
        type="file"
        multiple
        webkitdirectory=""
        onChange={handleFallbackFilesSelected}
        className="hidden"
      />
      <input
        ref={fallbackFilesInputRef}
        type="file"
        multiple
        onChange={handleFallbackFilesSelected}
        className="hidden"
      />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Accès Direct Disque Local PC · Explorateur, Import, Export & Gestion de Fichiers en Direct
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            PC Access — Vos Dossiers & Fichiers Locaux
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Connectez un dossier de votre ordinateur pour parcourir, éditer, créer ou supprimer des fichiers, importer vos médias dans l’app et exporter vos rendus directement sur votre PC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleMountPcFolder()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
          >
            <FolderOpen className="h-4 w-4" />
            <span>{pcFolderName ? `Changer Dossier PC (${pcFolderName})` : 'Connecter un Dossier de mon PC'}</span>
          </button>

          <button
            type="button"
            onClick={() => fallbackFilesInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796]/50 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Sélectionner Fichiers PC</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* Mode Switcher: Web File System vs Full PC Companion Agent (Disk + Keyboard + Mouse) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#140F12] p-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setPcMode('web-fs')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              pcMode === 'web-fs'
                ? 'bg-[#E11D64] text-white'
                : 'bg-[#0D0B0E] text-[#A896A0] hover:text-white'
            }`}
          >
            1. Explorateur Dossiers Web File System & 12 Dossiers
          </button>
          <button
            type="button"
            onClick={() => setPcMode('companion')}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              pcMode === 'companion'
                ? 'bg-[#E11D64] text-white'
                : 'bg-[#0D0B0E] text-[#A896A0] hover:text-white'
            }`}
          >
            2. Agent Compagnon PC Local (Contrôle Total Disque, Clavier, Souris & Placement 12 Dossiers)
          </button>
        </div>

        <a
          href={`/api/pc-companion/script?token=${encodeURIComponent(companionToken)}`}
          download="heydern-pc-companion.cjs"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Télécharger Agent Compagnon PC (.cjs)</span>
        </a>
      </div>

      {pcMode === 'companion' && (
        <div className="space-y-5 rounded-2xl border border-[#E11D64]/40 bg-[#140F12] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E7C796]">
                Pont Local 127.0.0.1:4789 · Accès Total PC + Clavier + Souris + Placement des 12 Dossiers
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-white">
                Console de Pilotage PC Complet & Périphériques (Clavier / Souris)
              </h2>
              <p className="text-xs text-[#A896A0] mt-0.5">
                1) Téléchargez <code className="text-[#E7C796]">heydern-pc-companion.cjs</code> · 2) Exécutez{' '}
                <code className="text-emerald-400">node heydern-pc-companion.cjs</code> sur votre PC · 3) Cliquez sur Connecter ci-dessous.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={companionTesting}
                onClick={() => void probeCompanion()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
              >
                {companionTesting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                <span>
                  {companionStatus.connected ? ' Connecté (Actualiser)' : 'Connecter 127.0.0.1:4789'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleCompanionKillSwitch()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 text-xs font-bold text-white hover:bg-rose-600 cursor-pointer"
              >
                <span>ARRÊT D’URGENCE (Kill Switch Clavier/Souris)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Column 1: Auto-Place 12 Folders on PC */}
            <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
                1. Placer les 12 Dossiers sur mon PC
              </h3>
              <p className="text-[11px] text-[#9B8992]">
                Crée automatiquement toute l’arborescence <code className="text-white">01_images</code> →{' '}
                <code className="text-white">12_imports_pc</code> à l’emplacement exact de votre choix sur votre disque dur PC.
              </p>
              <input
                type="text"
                value={companionTargetRoot}
                onChange={(e) => setCompanionTargetRoot(e.target.value)}
                placeholder="C:\HEYDERN-Workspace"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 font-mono text-xs text-white"
              />
              <button
                type="button"
                onClick={() => void handleCompanionSync12Folders()}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Créer & Placer les 12 Dossiers sur PC</span>
              </button>
            </div>

            {/* Column 2: Keyboard & Mouse Automation */}
            <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
                2. Pilotage Clavier & Souris OS
              </h3>
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={macroTypeText}
                    onChange={(e) => setMacroTypeText(e.target.value)}
                    placeholder="Texte à taper au clavier..."
                    className="h-8 flex-1 rounded-lg border border-white/12 bg-[#140F12] px-2.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void handleCompanionInputAction({ action: 'type_text', text: macroTypeText })
                    }
                    className="rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    Taper Clavier
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <select
                    value={macroHotkey}
                    onChange={(e) => setMacroHotkey(e.target.value)}
                    className="h-8 flex-1 rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white"
                  >
                    <option value="CTRL+S">Raccourci : CTRL+S (Sauvegarder)</option>
                    <option value="CTRL+C">Raccourci : CTRL+C (Copier)</option>
                    <option value="CTRL+V">Raccourci : CTRL+V (Coller)</option>
                    <option value="ALT+TAB">Raccourci : ALT+TAB (Changer fenêtre)</option>
                    <option value="ENTER">Touche : ENTRÉE</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCompanionInputAction({ action: 'hotkey', key: macroHotkey })
                    }
                    className="rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] cursor-pointer whitespace-nowrap"
                  >
                    Envoyer
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <input
                    type="number"
                    value={macroMouseX}
                    onChange={(e) => setMacroMouseX(Number(e.target.value) || 0)}
                    placeholder="X"
                    className="h-8 rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white tabular-nums"
                  />
                  <input
                    type="number"
                    value={macroMouseY}
                    onChange={(e) => setMacroMouseY(Number(e.target.value) || 0)}
                    placeholder="Y"
                    className="h-8 rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void handleCompanionInputAction({
                        action: 'mouse_click',
                        x: macroMouseX,
                        y: macroMouseY,
                      })
                    }
                    className="rounded-lg bg-emerald-600 px-2 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    Clic Souris
                  </button>
                </div>
              </div>
            </div>

            {/* Column 3: Full PC Disk Browser */}
            <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
                3. Explorateur Disque Total (C:\, D:\, /home)
              </h3>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={companionBrowsePath}
                  onChange={(e) => setCompanionBrowsePath(e.target.value)}
                  className="h-8 flex-1 rounded-lg border border-white/12 bg-[#140F12] px-2.5 font-mono text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => void handleCompanionListDir()}
                  className="rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white cursor-pointer"
                >
                  Lister
                </button>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 text-xs">
                {companionDirEntries.map((ent) => (
                  <button
                    key={ent.path}
                    type="button"
                    onClick={() => {
                      if (ent.isDir) void handleCompanionListDir(ent.path);
                    }}
                    className="flex w-full items-center justify-between rounded bg-[#140F12] px-2.5 py-1 text-left font-mono text-[11px] text-[#E5DCE1] hover:bg-white/10 cursor-pointer"
                  >
                    <span className="truncate">
                      {ent.isDir ? '📁 ' : '📄 '}
                      {ent.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dual Pane: Left = PC Local Files | Right = App 12 Workspace Folders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT PANE: LOCAL PC EXPLORER */}
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-[#E11D64]" />
              <h2 className="text-sm font-bold text-white">
                Mon PC : {pcFolderName || 'Aucun dossier monté'} ({filteredPcFiles.length})
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={importTarget}
                onChange={(e) => setImportTarget(e.target.value as WorkspaceFolderKey)}
                className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-[11px] text-[#E7C796]"
                title="Dossier cible d'import dans l'application"
              >
                {IMPORT_TARGETS.map((t) => (
                  <option key={t.key} value={t.key}>
                    Importer vers : {t.label}
                  </option>
                ))}
              </select>
              {dirHandle && (
                <button
                  type="button"
                  onClick={() => void readDirectoryHandle(dirHandle)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0D0B0E] text-[#E7C796] cursor-pointer"
                  title="Actualiser dossier PC"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Search + Create File on PC when RW handle is active */}
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={pcSearch}
              onChange={(e) => setPcSearch(e.target.value)}
              placeholder="Filtrer mes fichiers PC..."
              className="flex-1 min-w-[160px] h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
            {dirHandle && (
              <form onSubmit={handleCreateNewPcFile} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newPcFileName}
                  onChange={(e) => setNewPcFileName(e.target.value)}
                  placeholder="nouveau-script.txt"
                  className="h-9 w-40 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E7C796] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={creatingLocal || !newPcFileName.trim()}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] cursor-pointer"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>Créer sur PC</span>
                </button>
              </form>
            )}
          </div>

          {filteredPcFiles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 bg-[#0D0B0E] py-12 px-4 text-center space-y-3">
              <FolderOpen className="h-8 w-8 text-[#E7C796] mx-auto opacity-80" />
              <p className="text-xs text-[#A896A0]">
                Cliquez sur <strong>« Connecter un Dossier de mon PC »</strong> pour autoriser l’accès direct à vos dossiers locaux (lecture, écriture, import vers l’app et export direct vers votre PC).
              </p>
            </div>
          ) : (
            <div className="max-h-[340px] overflow-y-auto space-y-1.5 pr-1">
              {filteredPcFiles.map((entry) => {
                const isImg = entry.type.startsWith('image/');
                const isVid = entry.type.startsWith('video/');
                const isAud = entry.type.startsWith('audio/');
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      selectedPcFile?.id === entry.id
                        ? 'border-[#E11D64]/60 bg-[#E11D64]/10'
                        : 'border-white/8 bg-[#0D0B0E]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleSelectPcFile(entry)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {isImg ? (
                        <Image className="h-4 w-4 text-[#E7C796] shrink-0" />
                      ) : isVid ? (
                        <Film className="h-4 w-4 text-[#E11D64] shrink-0" />
                      ) : isAud ? (
                        <Music className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <FileText className="h-4 w-4 text-[#A896A0] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-white font-medium truncate">{entry.relPath}</p>
                        <p className="text-[10px] text-[#8F7D86]">{formatSize(entry.size)}</p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={importingId === entry.id}
                        onClick={() => void handleImportToWorkspace(entry, false)}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[#1B1418] border border-white/10 px-2 text-[10px] font-semibold text-white hover:border-[#E11D64] cursor-pointer"
                      >
                        {importingId === entry.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Upload className="h-3 w-3 text-[#E7C796]" />
                        )}
                        <span>Importer</span>
                      </button>

                      {(isImg || isVid || isAud) && (
                        <button
                          type="button"
                          disabled={importingId === entry.id}
                          onClick={() => void handleImportToWorkspace(entry, true)}
                          className="inline-flex h-7 items-center gap-1 rounded-md bg-[#E11D64] px-2 text-[10px] font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                        >
                          <span>→ Éditeur</span>
                        </button>
                      )}

                      {entry.parentHandle && (
                        <button
                          type="button"
                          onClick={() => void handleDeletePcFile(entry)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                          title="Supprimer du PC"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Selected PC File Preview & Direct Disk Editor */}
          {selectedPcFile && (
            <div className="rounded-xl border border-white/10 bg-[#080608] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-[#E7C796] truncate">{selectedPcFile.relPath}</span>
                {selectedPcFile.handle && previewText !== '' && (
                  <button
                    type="button"
                    onClick={() => void handleSaveEditedPcFile()}
                    className="inline-flex h-7 items-center gap-1 rounded-md bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <Save className="h-3 w-3" />
                    <span>Enregistrer sur mon PC</span>
                  </button>
                )}
              </div>

              {previewUrl && selectedPcFile.type.startsWith('image/') && (
                <img src={previewUrl} alt={selectedPcFile.name} className="max-h-56 rounded-lg object-contain mx-auto" />
              )}
              {previewUrl && selectedPcFile.type.startsWith('video/') && (
                <video src={previewUrl} controls className="max-h-56 w-full rounded-lg" />
              )}
              {previewUrl && selectedPcFile.type.startsWith('audio/') && (
                <audio src={previewUrl} controls className="w-full" />
              )}
              {!previewUrl && (
                <textarea
                  rows={8}
                  value={previewText}
                  readOnly={!selectedPcFile.handle}
                  onChange={(e) => setPreviewText(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#0D0B0E] p-2.5 font-mono text-[11px] text-[#E5DCE1] focus:border-[#E11D64] focus:outline-none"
                />
              )}
            </div>
          )}
        </div>

        {/* RIGHT PANE: EXPORT FROM APP 12 FOLDERS -> PC */}
        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4 text-[#E7C796]" />
              <h2 className="text-sm font-bold text-white">Exporter de l’App → Mon PC</h2>
            </div>
            <span className="text-[10px] font-mono text-emerald-400">
              {dirHandle ? `Écriture directe → ${pcFolderName}/` : 'Téléchargement PC'}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {wsFolders.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setSelectedWsFolder(f.key)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  selectedWsFolder === f.key
                    ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                    : 'border-white/10 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                }`}
              >
                {f.key} ({f.fileCount})
              </button>
            ))}
          </div>

          <div className="max-h-[460px] overflow-y-auto space-y-1.5 pr-1">
            {wsFiles.length === 0 ? (
              <p className="text-xs text-[#9B8992] py-8 text-center">
                Aucun fichier dans {selectedWsFolder}.
              </p>
            ) : (
              wsFiles.map((wf) => (
                <div
                  key={wf.name}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#0D0B0E] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <File className="h-3.5 w-3.5 text-[#E7C796] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-white font-medium truncate">{wf.name}</p>
                      <p className="text-[10px] text-[#8F7D86]">{formatSize(wf.sizeBytes)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={exportingName === wf.name}
                    onClick={() => void handleExportWorkspaceFileToPc(wf)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E7C796]/40 bg-[#1B1418] px-2.5 text-[10px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer shrink-0"
                  >
                    {exportingName === wf.name ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                    <span>Exporter PC</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
