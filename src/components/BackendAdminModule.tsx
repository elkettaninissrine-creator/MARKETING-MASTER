import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Code2,
  Cpu,
  Eye,
  EyeOff,
  FileCode2,
  HardDrive,
  Layers,
  Loader2,
  PackageCheck,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Server,
  Sparkles,
  Terminal,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import {
  addBuilderModuleApi,
  aiGenerateBuilderAssetApi,
  BackendSystemStats,
  BuilderFileEntry,
  createAdminSkillApi,
  deleteBuilderModuleApi,
  fetchBuilderConfigApi,
  fetchSystemStats,
  listBuilderFilesApi,
  readBuilderFileApi,
  saveBuilderConfigApi,
  writeBuilderFileApi,
} from '../services/studioApi';
import { AppBuilderConfig, CustomAppModule } from '../types/campaign';
import { E2eDiagnosticQaPanel } from './E2eDiagnosticQaPanel';
import { DaVinciResolvePanel } from './DaVinciResolvePanel';
import { ReleaseDeliveryKitPanel } from './ReleaseDeliveryKitPanel';

interface BackendAdminModuleProps {
  builderConfig?: AppBuilderConfig | null;
  onBuilderConfigChange?: (config: AppBuilderConfig) => void;
  onOpenCustomModule?: (moduleId: string) => void;
}

type AdminTab = 'system' | 'branding' | 'modules' | 'files' | 'build-qa';

const SUITE_TAB_TOGGLES = [
  { id: 'office', label: 'Hub Bureautique' },
  { id: 'crm', label: 'CRM' },
  { id: 'call-center', label: 'Call Center' },
  { id: 'automation', label: 'Automation' },
  { id: 'streaming', label: 'Studio Live & Record' },
  { id: 'agents', label: 'Agents' },
  { id: 'skills', label: 'Skills' },
  { id: 'workflows-app', label: 'Workflows V3.5' },
  { id: 'pc-access', label: 'PC Access' },
  { id: 'websites', label: 'Sites Web' },
  { id: 'business', label: 'Business' },
  { id: 'dev-studio', label: 'Dev' },
  { id: 'settings', label: 'Paramètres' },
  { id: 'readme', label: 'Livre-Manuel' },
];

function formatBytes(bytes = 0): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export function BackendAdminModule({
  builderConfig: externalConfig,
  onBuilderConfigChange,
  onOpenCustomModule,
}: BackendAdminModuleProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('system');
  const [stats, setStats] = useState<BackendSystemStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Builder Config state
  const [config, setConfig] = useState<AppBuilderConfig | null>(externalConfig || null);
  const [savingConfig, setSavingConfig] = useState(false);

  // Add Custom Module form
  const [modLabel, setModLabel] = useState('');
  const [modKind, setModKind] = useState<CustomAppModule['kind']>('ai-tool');
  const [modDesc, setModDesc] = useState('');
  const [modPrompt, setModPrompt] = useState('');
  const [modUrl, setModUrl] = useState('');
  const [addingMod, setAddingMod] = useState(false);

  // AI App Builder prompt
  const [aiBuilderPrompt, setAiBuilderPrompt] = useState('');
  const [aiBuilderTarget, setAiBuilderTarget] = useState<'module' | 'skill'>('module');
  const [aiBuilding, setAiBuilding] = useState(false);

  // Files Inspector & Workspace Editor
  const [files, setFiles] = useState<BuilderFileEntry[]>([]);
  const [fileFilter, setFileFilter] = useState<'all' | 'workspace' | 'source'>('all');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState('');
  const [fileWritable, setFileWritable] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [savingFile, setSavingFile] = useState(false);

  useEffect(() => {
    if (externalConfig) setConfig(externalConfig);
  }, [externalConfig]);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sysData, cfgData] = await Promise.all([
        fetchSystemStats(),
        fetchBuilderConfigApi(),
      ]);
      setStats(sysData);
      setConfig(cfgData.config);
      onBuilderConfigChange?.(cfgData.config);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur récupération données backend.');
    } finally {
      setLoading(false);
    }
  };

  const loadFilesList = async () => {
    try {
      const res = await listBuilderFilesApi();
      setFiles(res.files);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur listage fichiers.');
    }
  };

  useEffect(() => {
    void loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === 'files' && files.length === 0) {
      void loadFilesList();
    }
  }, [activeTab, files.length]);

  const filteredFiles = useMemo(() => {
    if (fileFilter === 'all') return files;
    return files.filter((f) => f.area === fileFilter);
  }, [files, fileFilter]);

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSavingConfig(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saveBuilderConfigApi({
        appName: config.appName,
        tagline: config.tagline,
        accentColor: config.accentColor,
        goldColor: config.goldColor,
        announcementBanner: config.announcementBanner,
        hiddenTabs: config.hiddenTabs,
      });
      setConfig(res.config);
      onBuilderConfigChange?.(res.config);
      setNotice('Modifications appliquées en direct sur l’application et sauvegardées sur disque.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur sauvegarde branding.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleHiddenTab = (tabId: string) => {
    if (!config) return;
    const isHidden = config.hiddenTabs.includes(tabId);
    const nextHidden = isHidden
      ? config.hiddenTabs.filter((t) => t !== tabId)
      : [...config.hiddenTabs, tabId];
    setConfig({ ...config, hiddenTabs: nextHidden });
  };

  const handleAddCustomModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modLabel.trim()) return;
    setAddingMod(true);
    setError(null);
    setNotice(null);
    try {
      const res = await addBuilderModuleApi({
        label: modLabel.trim(),
        kind: modKind,
        description: modDesc.trim(),
        systemPrompt: modKind === 'ai-tool' ? modPrompt.trim() : undefined,
        url: modKind === 'embed' ? modUrl.trim() : undefined,
        items:
          modKind === 'checklist'
            ? [
                { id: 'c1', text: 'Étape 1 : Préparer les médias et le brief', done: false },
                { id: 'c2', text: 'Étape 2 : Valider le rendu & exporter', done: false },
              ]
            : undefined,
        content: modKind === 'notes' ? `# ${modLabel.trim()}\n\nAjoutez vos notes ici.` : undefined,
      });
      setConfig(res.config);
      onBuilderConfigChange?.(res.config);
      setModLabel('');
      setModDesc('');
      setModPrompt('');
      setModUrl('');
      setNotice(`Module "${res.module.label}" ajouté instantanément dans la barre de navigation !`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur ajout module.');
    } finally {
      setAddingMod(false);
    }
  };

  const handleDeleteCustomModule = async (id: string) => {
    setError(null);
    try {
      const res = await deleteBuilderModuleApi(id);
      setConfig(res.config);
      onBuilderConfigChange?.(res.config);
      setNotice('Module personnalisé supprimé.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression module.');
    }
  };

  const handleAiBuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiBuilderPrompt.trim()) return;
    setAiBuilding(true);
    setError(null);
    setNotice(null);
    try {
      const gen = await aiGenerateBuilderAssetApi({
        prompt: aiBuilderPrompt.trim(),
        target: aiBuilderTarget,
      });
      // Extract JSON block safely from model output
      const jsonMatch = gen.raw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Réponse IA non structurée en JSON. Reformulez votre besoin.');
      }
      const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;

      if (aiBuilderTarget === 'module') {
        const res = await addBuilderModuleApi({
          label: String(parsed.label || 'Module IA').slice(0, 48),
          kind:
            parsed.kind === 'checklist' || parsed.kind === 'notes' || parsed.kind === 'embed'
              ? parsed.kind
              : 'ai-tool',
          description: String(parsed.description || aiBuilderPrompt.trim()),
          systemPrompt: typeof parsed.systemPrompt === 'string' ? parsed.systemPrompt : undefined,
          items: Array.isArray(parsed.items)
            ? (parsed.items as Array<{ id?: string; text?: string; done?: boolean }>).map((it, idx) => ({
                id: it.id || `ai-${Date.now()}-${idx}`,
                text: String(it.text || it),
                done: Boolean(it.done),
              }))
            : undefined,
          content: typeof parsed.content === 'string' ? parsed.content : undefined,
        });
        setConfig(res.config);
        onBuilderConfigChange?.(res.config);
        setNotice(
          `App Builder IA (${gen.providerName}) a créé et ajouté le module "${res.module.label}" en direct !`
        );
      } else {
        const res = await createAdminSkillApi({
          name: String(parsed.name || 'Skill IA').slice(0, 80),
          category: String(parsed.category || 'Custom'),
          description: String(parsed.description || ''),
          promptSnippet: String(parsed.promptSnippet || ''),
          active: true,
        });
        setNotice(
          `App Builder IA (${gen.providerName}) a créé le Skill "${res.skill.name}" dans ${res.skill.category} !`
        );
      }
      setAiBuilderPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur génération IA Builder.');
    } finally {
      setAiBuilding(false);
    }
  };

  const handleOpenFile = async (relPath: string) => {
    setLoadingFile(true);
    setError(null);
    setNotice(null);
    try {
      const res = await readBuilderFileApi(relPath);
      setSelectedFile(res.relPath);
      setFileContent(res.content);
      setFileWritable(res.writable);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de lire ce fichier.');
    } finally {
      setLoadingFile(false);
    }
  };

  const handleSaveFile = async () => {
    if (!selectedFile || !fileWritable) return;
    setSavingFile(true);
    setError(null);
    setNotice(null);
    try {
      const res = await writeBuilderFileApi(selectedFile, fileContent);
      setNotice(`Fichier ${res.relPath} sauvegardé (${formatBytes(res.sizeBytes)}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur sauvegarde fichier.');
    } finally {
      setSavingFile(false);
    }
  };

  const rssMb = stats?.memoryUsage?.rss ? Math.round(stats.memoryUsage.rss / (1024 * 1024)) : 0;
  const heapUsedMb = stats?.memoryUsage?.heapUsed ? Math.round(stats.memoryUsage.heapUsed / (1024 * 1024)) : 0;

  return (
    <div className="space-y-6 max-w-[1340px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Backend Express/Node & App Builder Studio — Modifier l’App, Ajouter des Modules & Superviser en Temps Réel
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Backend Admin & App Builder Studio
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Supervisez le serveur réel, modifiez le branding et la navigation de l’application en direct, créez de nouveaux modules/outils IA avec le Builder, et éditez les fichiers du workspace en sécurité.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadStats()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs text-white hover:border-[#E7C796]/50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[#E7C796] ${loading ? 'animate-spin' : ''}`} />
          <span>Actualiser les sondes</span>
        </button>
      </div>

      {/* 4 Builder & Admin Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#140F12] p-1.5">
        {(
          [
            { id: 'system', label: '1. Supervision Système', icon: Server },
            { id: 'branding', label: '2. Modifier l’App (Branding & Onglets)', icon: Palette },
            { id: 'modules', label: '3. Ajouter un Module / Builder IA', icon: Wrench },
            { id: 'files', label: '4. Fichiers Workspace & Code', icon: Code2 },
            { id: 'build-qa', label: '5. Build, QA & Kit de Livraison', icon: PackageCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active ? 'bg-[#E11D64] text-white' : 'text-[#A896A0] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* TAB 1: REAL SYSTEM MONITORING (ALL EXISTING METRICS PRESERVED) */}
      {activeTab === 'system' &&
        (loading && !stats ? (
          <p className="text-xs text-[#9B8992] py-12 text-center">Interrogation du serveur backend...</p>
        ) : stats ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                    <Server className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">{stats.app}</h3>
                    <p className="text-[11px] text-[#9B8992]">
                      v{stats.version} • Node {stats.nodeVersion || '20'} ({stats.platform || 'linux'})
                    </p>
                  </div>
                </div>
                <div className="text-xs text-[#D6C6CE] pt-2 border-t border-white/8 space-y-1">
                  <p>
                    Uptime :{' '}
                    <strong className="text-emerald-400">
                      {Math.floor(stats.uptimeSec / 60)} min {stats.uptimeSec % 60}s
                    </strong>
                  </p>
                  <p>
                    RAM RSS / Heap :{' '}
                    <strong className="text-white">
                      {rssMb} Mo / {heapUsedMb} Mo
                    </strong>
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D64]/20 text-[#E11D64]">
                    <Activity className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">FFmpeg & FFprobe</h3>
                    <p className="text-[11px] text-[#9B8992]">Détection binaire système</p>
                  </div>
                </div>
                <div className="text-xs text-[#D6C6CE] pt-2 border-t border-white/8 space-y-1">
                  <p className="flex items-center gap-1.5">
                    {stats.ffmpegAvailable ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">
                      FFmpeg : {stats.ffmpegAvailable ? stats.ffmpegVersion || 'Installé' : 'Non détecté'}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    {stats.ffprobeAvailable ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">
                      FFprobe : {stats.ffprobeAvailable ? 'Opérationnel' : 'Non détecté'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
                    <HardDrive className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">12 Dossiers Workspace</h3>
                    <p className="text-[11px] text-[#9B8992]">Stockage fichiers & exports</p>
                  </div>
                </div>
                <div className="text-xs text-[#D6C6CE] pt-2 border-t border-white/8 space-y-1">
                  <p>
                    Fichiers : <strong className="text-white">{stats.workspaceTotalFiles ?? 0}</strong> (
                    {formatBytes(stats.workspaceTotalBytes)})
                  </p>
                  <p className="font-mono text-[10px] text-[#9B8992] truncate">{stats.activeWorkspace}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-400">
                    <Cpu className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">IA & Modules V3.5</h3>
                    <p className="text-[11px] text-[#9B8992]">Routeur LLM, Agents & Skills</p>
                  </div>
                </div>
                <div className="text-xs text-[#D6C6CE] pt-2 border-t border-white/8 space-y-1">
                  <p>
                    LLM configurés :{' '}
                    <strong className="text-[#E7C796]">
                      {stats.configuredLlmProviders ?? 0} / {stats.totalLlmProviders ?? 15}
                    </strong>
                  </p>
                  <p className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1">
                      <Bot className="h-3 w-3 text-[#E11D64]" /> {stats.agentsCount ?? 0} agents
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-[#E7C796]" /> {stats.skillsCount ?? 0} skills
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3 text-emerald-400" /> {stats.crmLeadsCount ?? 0} leads
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-[#E7C796]" />
                  <h3 className="text-sm font-bold text-white">Journal d’Événements Serveur (Temps Réel)</h3>
                </div>
                <span className="text-[11px] text-[#9B8992]">
                  {stats.recentLogs?.length || 0} événements récents
                </span>
              </div>

              <div className="rounded-xl border border-white/8 bg-[#080608] p-3 max-h-72 overflow-y-auto font-mono text-[11px] space-y-1.5">
                {!stats.recentLogs || stats.recentLogs.length === 0 ? (
                  <p className="text-[#8F7D86] italic">Aucun événement journalisé pour le moment.</p>
                ) : (
                  stats.recentLogs.map((log, i) => (
                    <div key={`${log.ts}-${i}`} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-[#8F7D86] shrink-0">
                        {new Date(log.ts).toLocaleTimeString()}
                      </span>
                      <span
                        className={`shrink-0 uppercase font-bold ${
                          log.level === 'error'
                            ? 'text-rose-400'
                            : log.level === 'warn'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                        }`}
                      >
                        [{log.scope}]
                      </span>
                      <span className="text-[#E5DCE1] break-words">{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : null)}

      {/* TAB 2: LIVE APP BRANDING & NAVIGATION BUILDER */}
      {activeTab === 'branding' && config && (
        <form
          onSubmit={handleSaveBranding}
          className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-white mb-1.5">
                Nom de l’Application (En-tête & Pied de page)
              </label>
              <input
                type="text"
                value={config.appName}
                onChange={(e) => setConfig({ ...config, appName: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1.5">
                Bannière d’annonce en haut de l’App (optionnel)
              </label>
              <input
                type="text"
                value={config.announcementBanner}
                onChange={(e) => setConfig({ ...config, announcementBanner: e.target.value })}
                placeholder="Ex : Campagne Ramadan active · Export 4K activé"
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-white mb-1.5">
                Signature / Tagline pied de page
              </label>
              <input
                type="text"
                value={config.tagline}
                onChange={(e) => setConfig({ ...config, tagline: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">Couleur Accent</label>
                <input
                  type="color"
                  value={config.accentColor || '#E11D64'}
                  onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                  className="h-10 w-16 rounded-lg border border-white/15 bg-[#0D0B0E] p-1 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">Couleur Or / Champagne</label>
                <input
                  type="color"
                  value={config.goldColor || '#E7C796'}
                  onChange={(e) => setConfig({ ...config, goldColor: e.target.value })}
                  className="h-10 w-16 rounded-lg border border-white/15 bg-[#0D0B0E] p-1 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-5 space-y-3">
            <p className="text-xs font-bold text-white">
              Visibilité des Onglets de la Barre Suite (Afficher / Masquer en direct)
            </p>
            <div className="flex flex-wrap gap-2">
              {SUITE_TAB_TOGGLES.map((tab) => {
                const hidden = config.hiddenTabs.includes(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleToggleHiddenTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      hidden
                        ? 'border-white/10 bg-[#0D0B0E] text-[#8F7D86] line-through'
                        : 'border-emerald-500/35 bg-emerald-950/20 text-emerald-300'
                    }`}
                  >
                    {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
          >
            {savingConfig ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Appliquer & Enregistrer sur le Serveur</span>
          </button>
        </form>
      )}

      {/* TAB 3: ADD LIVE MODULES + AI APP BUILDER */}
      {activeTab === 'modules' && (
        <div className="space-y-6">
          {/* AI Builder Prompt Generator */}
          <form
            onSubmit={handleAiBuild}
            className="rounded-2xl border border-[#E7C796]/35 bg-[#140F12] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#E7C796]" />
                <h3 className="text-sm font-bold text-white">
                  App Builder IA — Générer & Ajouter une Nouvelle Fonctionnalité en 1 Clic
                </h3>
              </div>
              <div className="inline-flex rounded-lg border border-white/10 bg-[#0D0B0E] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAiBuilderTarget('module')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    aiBuilderTarget === 'module' ? 'bg-[#E11D64] text-white' : 'text-[#A896A0]'
                  }`}
                >
                  Nouveau Module App
                </button>
                <button
                  type="button"
                  onClick={() => setAiBuilderTarget('skill')}
                  className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                    aiBuilderTarget === 'skill' ? 'bg-[#E11D64] text-white' : 'text-[#A896A0]'
                  }`}
                >
                  Nouveau Skill IA
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiBuilderPrompt}
                onChange={(e) => setAiBuilderPrompt(e.target.value)}
                placeholder="Ex : Ajoute un générateur de contrats sponsors pour influenceurs avec tarifs et livrables"
                className="flex-1 h-10 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <button
                type="submit"
                disabled={aiBuilding || !aiBuilderPrompt.trim()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {aiBuilding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>Générer & Installer dans l’App</span>
              </button>
            </div>
          </form>

          {/* Manual Module Creation Form */}
          <form
            onSubmit={handleAddCustomModule}
            className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4"
          >
            <p className="text-xs font-bold text-white flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#E11D64]" />
              Ajouter Manuellement un Module dans la Barre Suite
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Nom de l’onglet</label>
                <input
                  type="text"
                  required
                  value={modLabel}
                  onChange={(e) => setModLabel(e.target.value)}
                  placeholder="Ex : Calculateur ROI Ads"
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Type de Module</label>
                <select
                  value={modKind}
                  onChange={(e) => setModKind(e.target.value as CustomAppModule['kind'])}
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="ai-tool">Outil IA Interactif (Routeur LLM)</option>
                  <option value="checklist">Checklist Opérationnelle</option>
                  <option value="notes">Bloc-Notes & SOP</option>
                  <option value="embed">Outil Web Intégré (URL https://)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Description</label>
                <input
                  type="text"
                  value={modDesc}
                  onChange={(e) => setModDesc(e.target.value)}
                  placeholder="Rôle de ce module dans l’application"
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>

            {modKind === 'ai-tool' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                  Prompt Système de l’Outil IA
                </label>
                <textarea
                  rows={2}
                  value={modPrompt}
                  onChange={(e) => setModPrompt(e.target.value)}
                  placeholder="Ex : Tu es un expert média buyer qui calcule le CPA cible, le budget test et 3 angles créatifs."
                  className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            )}

            {modKind === 'embed' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                  URL de l’outil (https://)
                </label>
                <input
                  type="url"
                  required
                  value={modUrl}
                  onChange={(e) => setModUrl(e.target.value)}
                  placeholder="https://lookerstudio.google.com/..."
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={addingMod}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {addingMod ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              <span>Ajouter ce Module à l’App</span>
            </button>
          </form>

          {/* List Installed Custom Modules */}
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3">
            <h3 className="text-xs font-bold text-white">
              Modules Personnalisés Installés ({config?.customModules?.length || 0})
            </h3>
            {!config?.customModules || config.customModules.length === 0 ? (
              <p className="text-xs text-[#9B8992]">
                Aucun module personnalisé ajouté pour le moment. Utilisez le Builder IA ou le formulaire ci-dessus pour en installer un en direct.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {config.customModules.map((mod) => (
                  <div
                    key={mod.id}
                    className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white truncate">{mod.label}</span>
                        <span className="rounded bg-[#E7C796]/15 px-2 py-0.5 text-[10px] font-mono text-[#E7C796]">
                          {mod.kind}
                        </span>
                      </div>
                      {mod.description && (
                        <p className="text-xs text-[#A896A0] mt-1 line-clamp-2">{mod.description}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                      <button
                        type="button"
                        onClick={() => onOpenCustomModule?.(mod.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#E7C796] hover:underline cursor-pointer"
                      >
                        <span>Ouvrir le module</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCustomModule(mod.id)}
                        className="text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                        title="Supprimer ce module"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: WORKSPACE FILE EDITOR & SOURCE CODE INSPECTOR */}
      {activeTab === 'files' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#140F12] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <FileCode2 className="h-4 w-4 text-[#E7C796]" />
                Explorateur ({filteredFiles.length})
              </span>
              <button
                type="button"
                onClick={() => void loadFilesList()}
                className="text-[11px] text-[#E7C796] hover:underline cursor-pointer"
              >
                Actualiser
              </button>
            </div>

            <div className="flex gap-1 text-[11px]">
              {(
                [
                  { id: 'all', label: 'Tous' },
                  { id: 'workspace', label: 'Workspace (Éditable)' },
                  { id: 'source', label: 'Code App (Lecture)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFileFilter(f.id)}
                  className={`rounded-md px-2 py-1 font-semibold cursor-pointer ${
                    fileFilter === f.id ? 'bg-[#E11D64] text-white' : 'bg-[#0D0B0E] text-[#A896A0]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="max-h-[460px] overflow-y-auto space-y-1 pr-1">
              {filteredFiles.map((f) => (
                <button
                  key={f.relPath}
                  type="button"
                  onClick={() => void handleOpenFile(f.relPath)}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[11px] font-mono cursor-pointer transition-colors ${
                    selectedFile === f.relPath
                      ? 'bg-[#E11D64]/20 border border-[#E11D64]/50 text-white'
                      : 'bg-[#0D0B0E] border border-transparent text-[#D6C6CE] hover:border-white/15'
                  }`}
                >
                  <span className="truncate">{f.relPath}</span>
                  <span className="text-[10px] text-[#8F7D86] shrink-0">
                    {f.writable ? 'RW' : 'RO'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#140F12] p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-white truncate">
                  {selectedFile || 'Sélectionnez un fichier à gauche'}
                </p>
                <p className="text-[11px] text-[#9B8992]">
                  {selectedFile
                    ? fileWritable
                      ? 'Fichier Workspace modifiable en direct (sauvegarde sécurisée dans studio-workspace/).'
                      : 'Inspection lecture seule du code source applicatif (protection anti-casse active).'
                    : 'Modifiez les JSON/scripts/workflows du workspace ou inspectez les composants React.'}
                </p>
              </div>
              {selectedFile && fileWritable && (
                <button
                  type="button"
                  disabled={savingFile}
                  onClick={() => void handleSaveFile()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
                >
                  {savingFile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  <span>Sauvegarder</span>
                </button>
              )}
            </div>

            {loadingFile ? (
              <div className="flex-1 flex items-center justify-center py-20 text-xs text-[#A896A0]">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Chargement...
              </div>
            ) : (
              <textarea
                rows={20}
                value={fileContent}
                readOnly={!fileWritable}
                onChange={(e) => setFileContent(e.target.value)}
                placeholder="Le contenu du fichier apparaîtra ici..."
                className="flex-1 w-full rounded-xl border border-white/10 bg-[#080608] p-3 font-mono text-[11px] text-[#E5DCE1] leading-relaxed focus:border-[#E11D64] focus:outline-none"
              />
            )}
          </div>
        </div>
      )}

      {/* TAB 5: BUILD, QA & KIT DE LIVRAISON (3 PLATEFORMES + PDF / WORD / GOOGLE DOCS / VIDÉO DÉMO) */}
      <ReleaseDeliveryKitPanel />

      {/* Senior E2E Diagnostic & QA Suite + DaVinci Resolve 19 Bridge */}
      <E2eDiagnosticQaPanel />
      <DaVinciResolvePanel />
    </div>
  );
}
