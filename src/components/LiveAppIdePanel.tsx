import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  FileCode2,
  FilePlus2,
  FolderTree,
  Loader2,
  Play,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import { runGitHubCopilotAssistApi } from '../services/studioApi';

interface IdeFileItem {
  path: string;
  size: number;
  dir: string;
}

const QUICK_SCAFFOLDS = [
  {
    label: '+ Composant React',
    path: 'src/components/NouveauModuleHidern.tsx',
    content: `import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

export function NouveauModuleHidern() {
  const [count, setCount] = useState(0);
  return (
    <div className="rounded-2xl border border-[#E7C796]/30 bg-[#140F12] p-6 space-y-4">
      <div className="flex items-center gap-2 text-[#E7C796] text-xs font-bold uppercase">
        <Sparkles className="h-4 w-4" />
        <span>HIDERN V1 · Module Custom</span>
      </div>
      <h2 className="font-display text-2xl font-semibold text-white">
        Nouveau Module HIDERN V1
      </h2>
      <button
        type="button"
        onClick={() => setCount((c) => c + 1)}
        className="h-9 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
      >
        Actions exécutées : {count}
      </button>
    </div>
  );
}
`,
  },
  {
    label: '+ Service Backend TS',
    path: 'server/nouveauServiceHidern.ts',
    content: `export interface CustomServiceResult {
  ok: boolean;
  message: string;
  timestamp: string;
}

export function runCustomHidernTask(input: string): CustomServiceResult {
  return {
    ok: true,
    message: \`Tâche HIDERN V1 traitée : \${input.trim() || 'OK'}\`,
    timestamp: new Date().toISOString(),
  };
}
`,
  },
  {
    label: '+ Skill Agent (.md)',
    path: 'studio-workspace/04_prompts/SKILL_CUSTOM_HIDERN.md',
    content: `# SKILL: Expert Croissance & Vidéo HIDERN V1

## Trigger Keywords
viral, hook, reel, vente, offre, script, campagne

## System Instructions
1. Commence toujours par une accroche choc de moins de 3 secondes.
2. Donne des étapes concrètes, chiffrées et immédiatement applicables.
3. Adapte le ton au marché cible (FR, Darija marocaine ou EN).
`,
  },
];

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```[a-zA-Z0-9_-]*\n([\s\S]*?)```$/);
  return match ? match[1] : raw;
}

export function LiveAppIdePanel({ onStatus }: { onStatus?: (msg: string) => void }) {
  const [files, setFiles] = useState<IdeFileItem[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [fileSearch, setFileSearch] = useState('');
  const [dirFilter, setDirFilter] = useState<'all' | 'src' | 'server' | 'studio-workspace'>('all');

  const [activePath, setActivePath] = useState('src/components/StepApiIntegrations.tsx');
  const [codeContent, setCodeContent] = useState('');
  const [loadingCode, setLoadingCode] = useState(false);
  const [savingCode, setSavingCode] = useState(false);

  const [newFilePath, setNewFilePath] = useState('');
  const [aiEditPrompt, setAiEditPrompt] = useState('');
  const [aiEditing, setAiEditing] = useState(false);

  const [checkingBuild, setCheckingBuild] = useState(false);
  const [buildResult, setBuildResult] = useState<{
    ok: boolean;
    latencyMs: number;
    output: string;
  } | null>(null);
  const [ideNotice, setIdeNotice] = useState<string | null>(null);
  const [ideError, setIdeError] = useState<string | null>(null);

  const loadFiles = async () => {
    setLoadingFiles(true);
    try {
      const res = await fetch('/api/dev/ide/files');
      if (res.ok) {
        const data = (await res.json()) as { files?: IdeFileItem[] };
        setFiles(Array.isArray(data.files) ? data.files : []);
      }
    } finally {
      setLoadingFiles(false);
    }
  };

  const openFile = async (relPath: string) => {
    setLoadingCode(true);
    setIdeError(null);
    setActivePath(relPath);
    try {
      const res = await fetch(`/api/dev/ide/read?path=${encodeURIComponent(relPath)}`);
      const data = (await res.json()) as { content?: string; error?: string };
      if (!res.ok) {
        setIdeError(data.error || 'Impossible de lire ce fichier.');
        return;
      }
      setCodeContent(data.content || '');
    } catch {
      setIdeError('Erreur lecture fichier.');
    } finally {
      setLoadingCode(false);
    }
  };

  useEffect(() => {
    void loadFiles();
  }, []);

  const handleSaveFile = async (targetPath = activePath, targetContent = codeContent) => {
    if (!targetPath.trim()) return;
    setSavingCode(true);
    setIdeError(null);
    setIdeNotice(null);
    try {
      const res = await fetch('/api/dev/ide/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: targetPath.trim(), content: targetContent }),
      });
      const data = (await res.json()) as { ok?: boolean; path?: string; error?: string };
      if (!res.ok || !data.ok) {
        setIdeError(data.error || 'Erreur écriture fichier.');
        return;
      }
      const msg = `Fichier enregistré directement dans le projet : ${data.path || targetPath}`;
      setIdeNotice(msg);
      onStatus?.(msg);
      await loadFiles();
    } catch {
      setIdeError('Erreur réseau lors de la sauvegarde.');
    } finally {
      setSavingCode(false);
    }
  };

  const handleAiRewriteFile = async () => {
    if (!aiEditPrompt.trim()) return;
    setAiEditing(true);
    setIdeError(null);
    setIdeNotice(null);
    try {
      const res = await runGitHubCopilotAssistApi({
        mode: 'general-code',
        prompt: `Tu développes directement le fichier "${activePath}" de l'application HIDERN V1 (React 19 + TypeScript + Tailwind + Express). Retourne UNIQUEMENT le code complet mis à jour du fichier sans explications autour. Demande : ${aiEditPrompt.trim()}`,
        contextCode: codeContent.slice(0, 12000),
      });
      const cleaned = stripCodeFences(res.suggestion || '');
      if (cleaned.trim()) {
        setCodeContent(cleaned);
        setIdeNotice(
          `Code généré par ${res.providerName} (${res.latencyMs}ms). Relisez puis cliquez sur "Enregistrer dans le Projet" !`
        );
      }
    } catch (err) {
      setIdeError(err instanceof Error ? err.message : 'Erreur génération IA.');
    } finally {
      setAiEditing(false);
    }
  };

  const handleCheckTypeScript = async () => {
    setCheckingBuild(true);
    setIdeError(null);
    try {
      const res = await fetch('/api/dev/ide/check-build', { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; latencyMs?: number; output?: string };
      setBuildResult({
        ok: Boolean(data.ok),
        latencyMs: data.latencyMs || 0,
        output: data.output || (data.ok ? '0 erreur TypeScript !' : 'Erreurs détectées.'),
      });
    } catch {
      setBuildResult({ ok: false, latencyMs: 0, output: 'Impossible de lancer tsc --noEmit.' });
    } finally {
      setCheckingBuild(false);
    }
  };

  const filteredFiles = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    return files.filter((f) => {
      if (dirFilter !== 'all' && !f.path.startsWith(`${dirFilter}/`)) return false;
      if (!q) return true;
      return f.path.toLowerCase().includes(q);
    });
  }, [files, fileSearch, dirFilter]);

  return (
    <section className="rounded-2xl border border-[#E11D64]/40 bg-[#140F12] p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/8 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Terminal className="h-4 w-4 text-[#E7C796]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E7C796]">
              IDE Full-Stack Intégré · Développement Direct de HIDERN V1
            </span>
          </div>
          <h3 className="font-display text-lg font-bold text-white">
            Éditeur de Code Live, Création de Fichiers &amp; Vérification TypeScript (1-Clic)
          </h3>
          <p className="text-xs text-[#A896A0] mt-0.5">
            Ouvrez n’importe quel fichier réel de votre app (<code className="text-[#E7C796]">src/</code>, <code className="text-[#E7C796]">server/</code>, <code className="text-[#E7C796]">studio-workspace/</code>), modifiez-le manuellement ou avec l’IA, enregistrez sur le disque et vérifiez <code className="text-white">tsc --noEmit</code> sans quitter HIDERN V1.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadFiles()}
            disabled={loadingFiles}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
            <span>Actualiser ({files.length})</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCheckTypeScript()}
            disabled={checkingBuild}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/30 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-900/40 cursor-pointer disabled:opacity-50"
          >
            {checkingBuild ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>Vérifier TypeScript (tsc)</span>
          </button>
        </div>
      </div>

      {/* Quick Scaffolds */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold text-[#9B8992]">Création rapide 1-Clic :</span>
        {QUICK_SCAFFOLDS.map((sc) => (
          <button
            key={sc.path}
            type="button"
            onClick={() => {
              setActivePath(sc.path);
              setCodeContent(sc.content);
              setIdeNotice(`Modèle chargé dans l’éditeur (${sc.path}) — cliquez sur Enregistrer pour créer le fichier.`);
            }}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E7C796]/30 bg-[#0D0B0E] px-2.5 text-[11px] font-semibold text-[#E7C796] hover:border-[#E11D64] hover:text-white cursor-pointer"
          >
            <FilePlus2 className="h-3 w-3" />
            <span>{sc.label}</span>
          </button>
        ))}

        <div className="ml-auto flex items-center gap-1.5">
          <input
            type="text"
            value={newFilePath}
            onChange={(e) => setNewFilePath(e.target.value)}
            placeholder="src/components/MonFichier.tsx"
            className="h-7 w-52 rounded-md border border-white/12 bg-[#0D0B0E] px-2.5 font-mono text-[11px] text-white focus:border-[#E11D64] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (!newFilePath.trim()) return;
              setActivePath(newFilePath.trim());
              setCodeContent(`// Nouveau fichier HIDERN V1 : ${newFilePath.trim()}\n`);
              setNewFilePath('');
            }}
            className="h-7 rounded-md bg-[#1F151A] border border-white/15 px-2.5 text-[11px] font-semibold text-white hover:border-[#E11D64] cursor-pointer"
          >
            + Nouveau
          </button>
        </div>
      </div>

      {ideNotice && (
        <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3 py-2 text-xs text-emerald-300">
          {ideNotice}
        </div>
      )}
      {ideError && (
        <div className="rounded-lg border border-rose-500/35 bg-rose-950/25 px-3 py-2 text-xs text-rose-300">
          {ideError}
        </div>
      )}

      {/* Split Pane: File Tree (left) + Live Editor & AI Rewrite (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left File Explorer */}
        <div className="lg:col-span-4 rounded-xl border border-white/10 bg-[#0D0B0E] p-3 flex flex-col gap-2.5 h-[460px]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <FolderTree className="h-3.5 w-3.5 text-[#E7C796]" />
            <span>Fichiers du Projet ({filteredFiles.length})</span>
          </div>

          <div className="flex flex-wrap gap-1">
            {(['all', 'src', 'server', 'studio-workspace'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDirFilter(d)}
                className={`rounded px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                  dirFilter === d
                    ? 'bg-[#E11D64] text-white'
                    : 'bg-[#171216] text-[#A896A0] hover:text-white'
                }`}
              >
                {d === 'all' ? 'Tous' : d}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#8F7D86]" />
            <input
              type="text"
              value={fileSearch}
              onChange={(e) => setFileSearch(e.target.value)}
              placeholder="Chercher un fichier..."
              className="h-7 w-full rounded-md border border-white/10 bg-[#140F12] pl-7 pr-2 text-[11px] text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {filteredFiles.map((f) => {
              const isSelected = f.path === activePath;
              return (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => void openFile(f.path)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left font-mono text-[11px] transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#E11D64]/20 border border-[#E11D64]/50 text-white'
                      : 'text-[#C8B9C1] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <FileCode2 className="h-3 w-3 text-[#E7C796] shrink-0" />
                    <span className="truncate">{f.path}</span>
                  </span>
                  <span className="text-[9px] text-[#8F7D86] shrink-0">
                    {(f.size / 1024).toFixed(1)}K
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Live Editor + AI Modifier */}
        <div className="lg:col-span-8 rounded-xl border border-white/10 bg-[#0D0B0E] p-3.5 flex flex-col gap-3 h-[460px]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Code2 className="h-4 w-4 text-[#E11D64] shrink-0" />
              <input
                type="text"
                value={activePath}
                onChange={(e) => setActivePath(e.target.value)}
                className="h-7 flex-1 min-w-[180px] rounded border border-white/10 bg-[#140F12] px-2 font-mono text-[11px] text-[#E7C796] focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={savingCode || !activePath.trim()}
              onClick={() => void handleSaveFile()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {savingCode ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Enregistrer dans le Projet</span>
            </button>
          </div>

          {/* AI Pair-Programming Bar for Active File */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiEditPrompt}
              onChange={(e) => setAiEditPrompt(e.target.value)}
              placeholder="Demandez à l’IA de coder / modifier ce fichier (ex: ajoute un bouton export CSV et un graphique)..."
              className="h-8 flex-1 rounded-lg border border-[#E7C796]/30 bg-[#140F12] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
            <button
              type="button"
              disabled={aiEditing || !aiEditPrompt.trim()}
              onClick={() => void handleAiRewriteFile()}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E7C796]/50 bg-[#1F151A] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E11D64] hover:text-white hover:border-[#E11D64] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {aiEditing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>Modifier / Coder par IA</span>
            </button>
          </div>

          {/* Monospace Editor */}
          {loadingCode ? (
            <div className="flex-1 flex items-center justify-center text-xs text-[#9B8992] gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#E11D64]" />
              <span>Chargement de {activePath}...</span>
            </div>
          ) : (
            <textarea
              spellCheck={false}
              value={codeContent}
              onChange={(e) => setCodeContent(e.target.value)}
              placeholder="Cliquez sur un fichier à gauche pour l’éditer, ou créez un nouveau module avec l’IA..."
              className="flex-1 w-full resize-none rounded-lg border border-white/8 bg-[#080608] p-3 font-mono text-[11px] leading-relaxed text-[#E9E0E5] focus:border-[#E11D64] focus:outline-none"
            />
          )}
        </div>
      </div>

      {/* Live TypeScript Build Check Output */}
      {buildResult && (
        <div
          className={`rounded-xl border p-3.5 space-y-1.5 ${
            buildResult.ok
              ? 'border-emerald-500/40 bg-emerald-950/20'
              : 'border-rose-500/40 bg-rose-950/20'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              {buildResult.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-400" />
              )}
              <span className={buildResult.ok ? 'text-emerald-300' : 'text-rose-300'}>
                {buildResult.ok
                  ? `Compilation TypeScript réussie (0 erreur · ${buildResult.latencyMs} ms)`
                  : `Erreurs TypeScript détectées (${buildResult.latencyMs} ms)`}
              </span>
            </span>
          </div>
          <pre className="max-h-40 overflow-auto font-mono text-[10px] text-[#E5DCE1] whitespace-pre-wrap">
            {buildResult.output}
          </pre>
        </div>
      )}
    </section>
  );
}
