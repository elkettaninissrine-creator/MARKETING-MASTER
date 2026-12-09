import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  FolderSync,
  Globe,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  addElevenLabsVoiceApi,
  deleteWorkspaceFileApi,
  fetchFreeAiCapabilities,
  fetchFreeProviders,
  fetchSocialConnections,
  fetchVoiceCloneStatus,
  fetchWorkspaceFiles,
  fetchWorkspaceFolders,
  FreeAiCapability,
  FreeProviderId,
  getWorkspaceExportBundleUrl,
  initWorkspaceFoldersApi,
  moveOrCopyWorkspaceFileApi,
  ProviderInfo,
  PublishPlatformId,
  readWorkspaceFileContent,
  RouterMeta,
  runFreeLlmPrompt,
  saveWorkspaceFile,
  SocialAccountConfig,
  synthesizeVoiceApi,
  testAiCapabilityApi,
  testElevenLabsApi,
  testFreeProvider,
  VoiceEngineStatus,
  WorkspaceFileEntry,
  WorkspaceFolderKey,
  WorkspaceFolderMeta,
} from '../services/studioApi';
import { AdLanguage } from '../types/campaign';
import { LocalPcSyncPanel } from './LocalPcSyncPanel';
import { SOCIAL_PLATFORM_META, SocialConnectionsPanel } from './SocialConnectionsPanel';
import { MobileAgentBridgePanel } from './MobileAgentBridgePanel';

interface StepApiIntegrationsProps {
  selectedProvider: FreeProviderId;
  language: AdLanguage;
  onChangeProvider: (provider: FreeProviderId) => void;
  onUseFileInEditor?: (folder: WorkspaceFolderKey, url: string, name: string) => void;
}

type IntegrationTab = 'router' | 'social' | 'prompts' | 'folders';

const QUICK_PROMPTS = [
  {
    label: '10 Hooks TikTok / Reels',
    prompt:
      'Écris 10 accroches (hooks 0-3s) irrésistibles pour une vidéo publicitaire TikTok/Reels qui stoppe le scroll.',
  },
  {
    label: 'Annonce Darija Pro',
    prompt:
      'Rédige une annonce publicitaire professionnelle en Darija marocaine (écriture arabe naturelle) avec offre spéciale et CTA WhatsApp.',
  },
  {
    label: '3 Idées de Reels produit',
    prompt:
      'Propose 3 concepts de vidéos courtes de 15 secondes faciles à filmer au smartphone pour convertir un produit physique.',
  },
  {
    label: 'Structure Offre & Prix',
    prompt:
      'Crée une structure d’offre irrésistible (pack 1 pièce vs pack 2 pièces + bonus + urgence) pour maximiser le panier moyen.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export function StepApiIntegrations({
  selectedProvider,
  language,
  onChangeProvider,
  onUseFileInEditor,
}: StepApiIntegrationsProps) {
  const fileUploadRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<IntegrationTab>('router');
  const [focusedSocialPlatform, setFocusedSocialPlatform] = useState<PublishPlatformId | null>(null);
  const [socialAccounts, setSocialAccounts] = useState<SocialAccountConfig[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [capabilities, setCapabilities] = useState<FreeAiCapability[]>([]);
  const [voiceEngines, setVoiceEngines] = useState<{
    aistudio: VoiceEngineStatus;
    elevenlabs: VoiceEngineStatus;
  } | null>(null);

  // Per-row LLM test states
  const [testingRowId, setTestingRowId] = useState<string | null>(null);
  const [rowTestResults, setRowTestResults] = useState<
    Record<string, { ok: boolean; text: string }>
  >({});

  // Per-row App AI Option test states
  const [testingCapId, setTestingCapId] = useState<string | null>(null);
  const [capTestResults, setCapTestResults] = useState<
    Record<string, { ok: boolean; text: string }>
  >({});

  // Global router test state
  const [testingRouter, setTestingRouter] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string; meta?: string } | null>(
    null
  );

  // ElevenLabs Integration & Chosen Voice state
  const [elVoiceUrlInput, setElVoiceUrlInput] = useState(
    'https://elevenlabs.io/voices/ukQHnED2bxj4q088aPco'
  );
  const [elVoiceNameInput, setElVoiceNameInput] = useState('');
  const [addingElVoice, setAddingElVoice] = useState(false);
  const [testingEl, setTestingEl] = useState(false);
  const [elTestFeedback, setElTestFeedback] = useState<{
    ok: boolean;
    message: string;
    previewUrl?: string;
  } | null>(null);
  const [elSavedVoices, setElSavedVoices] = useState<
    Array<{ id: string; name: string; voiceId: string; url: string }>
  >([]);
  const [synthesizingElDemo, setSynthesizingElDemo] = useState(false);
  const [elDemoAudioUrl, setElDemoAudioUrl] = useState<string | null>(null);

  // Prompts Console state (auto-saves to 04_prompts)
  const [promptInput, setPromptInput] = useState('');
  const [runningPrompt, setRunningPrompt] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);
  const [promptOutput, setPromptOutput] = useState('');
  const [promptMeta, setPromptMeta] = useState<RouterMeta | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  // Structured Workspace Subfolders state (12 auto-created folders: 01_images -> 12_imports_pc)
  const [folders, setFolders] = useState<WorkspaceFolderMeta[]>([]);
  const [workspaceRootPath, setWorkspaceRootPath] = useState<string>('studio-workspace');
  const [selectedFolder, setSelectedFolder] = useState<WorkspaceFolderKey>('01_images');
  const [files, setFiles] = useState<WorkspaceFileEntry[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [initializingFolders, setInitializingFolders] = useState(false);
  const [dragOverFolder, setDragOverFolder] = useState(false);
  const [previewText, setPreviewText] = useState<{ name: string; content: string } | null>(null);
  const [folderError, setFolderError] = useState<string | null>(null);
  const [folderNotice, setFolderNotice] = useState<string | null>(null);

  const refreshFoldersAndFiles = async (targetFolder: WorkspaceFolderKey) => {
    setLoadingFiles(true);
    setFolderError(null);
    try {
      const [fRes, listRes] = await Promise.all([
        fetchWorkspaceFolders(),
        fetchWorkspaceFiles(targetFolder),
      ]);
      setFolders(fRes.folders);
      if (fRes.rootPath) setWorkspaceRootPath(fRes.rootPath);
      setFiles(listRes.files);
    } catch (err) {
      setFolderError(err instanceof Error ? err.message : 'Erreur lecture des dossiers.');
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleInitAllFolders = async () => {
    setInitializingFolders(true);
    setFolderError(null);
    setFolderNotice(null);
    try {
      const res = await initWorkspaceFoldersApi();
      setFolders(res.folders);
      setWorkspaceRootPath(res.rootPath);
      setFolderNotice(
        `${res.folders.length} dossiers BOSS4LIFE AD MASTER V3.5 vérifiés et prêts dans ${res.rootPath}.`
      );
      await refreshFoldersAndFiles(selectedFolder);
    } catch (err) {
      setFolderError(err instanceof Error ? err.message : 'Erreur initialisation dossiers.');
    } finally {
      setInitializingFolders(false);
    }
  };

  const uploadFileListToSelectedFolder = async (picked: File[]) => {
    if (picked.length === 0) return;
    setUploading(true);
    setFolderError(null);
    setFolderNotice(null);
    try {
      for (const file of picked) {
        const isTextFile =
          file.type.startsWith('text/') ||
          /\.(txt|md|json|csv|srt|vtt)$/i.test(file.name);
        if (isTextFile) {
          const text = await file.text();
          await saveWorkspaceFile({
            folder: selectedFolder,
            filename: file.name,
            content: text,
          });
        } else {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Lecture fichier impossible'));
            reader.readAsDataURL(file);
          });
          await saveWorkspaceFile({
            folder: selectedFolder,
            filename: file.name,
            base64,
          });
        }
      }
      setFolderNotice(`${picked.length} fichier(s) importé(s) dans ${selectedFolder}/ !`);
      await refreshFoldersAndFiles(selectedFolder);
    } catch (err) {
      setFolderError(err instanceof Error ? err.message : 'Erreur lors de l’import.');
    } finally {
      setUploading(false);
    }
  };

  const handleMoveOrCopyFile = async (
    entry: WorkspaceFileEntry,
    toFolder: WorkspaceFolderKey,
    mode: 'move' | 'copy'
  ) => {
    if (!toFolder || toFolder === entry.folder) return;
    setFolderError(null);
    setFolderNotice(null);
    try {
      await moveOrCopyWorkspaceFileApi({
        sourceFolder: entry.folder,
        targetFolder: toFolder,
        filename: entry.name,
        mode,
      });
      setFolderNotice(
        `Fichier « ${entry.name} » ${mode === 'move' ? 'déplacé' : 'copié'} vers ${toFolder}/.`
      );
      await refreshFoldersAndFiles(selectedFolder);
    } catch (err) {
      setFolderError(err instanceof Error ? err.message : 'Erreur déplacement/copie.');
    }
  };

  const refreshElevenLabsVoices = async () => {
    try {
      const st = await fetchVoiceCloneStatus();
      setVoiceEngines(st.engines);
      const list = st.localVoices
        .filter((v) => v.engine === 'elevenlabs' && v.elevenLabsVoiceId)
        .map((v) => ({
          id: v.id,
          name: v.name,
          voiceId: v.elevenLabsVoiceId!,
          url: v.elevenLabsVoiceUrl || `https://elevenlabs.io/voices/${v.elevenLabsVoiceId}`,
        }));
      setElSavedVoices(list);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchFreeProviders()
      .then((res) => setProviders(res.providers))
      .catch(() => {});
    fetchFreeAiCapabilities()
      .then((res) => {
        setCapabilities(res.capabilities);
        setVoiceEngines(res.voiceEngines);
      })
      .catch(() => {});
    fetchSocialConnections()
      .then((res) => setSocialAccounts(res.connections))
      .catch(() => {});
    void refreshElevenLabsVoices();
    void refreshFoldersAndFiles(selectedFolder);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (activeTab === 'folders') {
      setPreviewText(null);
      void refreshFoldersAndFiles(selectedFolder);
    }
  }, [activeTab, selectedFolder]);

  const handleTestRouter = async () => {
    setTestingRouter(true);
    setTestResult(null);
    try {
      const res = await testFreeProvider(selectedProvider, false);
      setTestResult({
        ok: true,
        message: res.reply,
        meta: `${res.providerName} (${res.model}) · ${res.latencyMs} ms`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Erreur de connexion.',
      });
    } finally {
      setTestingRouter(false);
    }
  };

  const handleTestSingleProvider = async (providerId: Exclude<FreeProviderId, 'auto'>) => {
    setTestingRowId(providerId);
    try {
      const res = await testFreeProvider(providerId, true);
      setRowTestResults((prev) => ({
        ...prev,
        [providerId]: { ok: true, text: `OK · ${res.latencyMs} ms` },
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur';
      setRowTestResults((prev) => ({
        ...prev,
        [providerId]: { ok: false, text: msg.slice(0, 60) },
      }));
    } finally {
      setTestingRowId(null);
    }
  };

  const handleTestCapability = async (capId: string) => {
    setTestingCapId(capId);
    try {
      const res = await testAiCapabilityApi(capId);
      setCapTestResults((prev) => ({
        ...prev,
        [capId]: {
          ok: res.ok,
          text: res.ok ? `OK · ${res.latencyMs} ms` : res.message.slice(0, 72),
        },
      }));
    } catch (err) {
      setCapTestResults((prev) => ({
        ...prev,
        [capId]: {
          ok: false,
          text: err instanceof Error ? err.message.slice(0, 72) : 'Erreur test',
        },
      }));
    } finally {
      setTestingCapId(null);
    }
  };

  const handleTestElevenLabs = async (voiceIdOrUrl?: string) => {
    setTestingEl(true);
    setElTestFeedback(null);
    try {
      const res = await testElevenLabsApi(voiceIdOrUrl || elVoiceUrlInput);
      setElTestFeedback({
        ok: res.ok,
        message: `${res.message} (${res.latencyMs} ms)`,
        previewUrl: res.previewUrl,
      });
    } catch (err) {
      setElTestFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'Échec du test ElevenLabs.',
      });
    } finally {
      setTestingEl(false);
    }
  };

  const handleAddElevenLabsVoice = async () => {
    if (!elVoiceUrlInput.trim()) return;
    setAddingElVoice(true);
    setElTestFeedback(null);
    try {
      const res = await addElevenLabsVoiceApi({
        urlOrId: elVoiceUrlInput.trim(),
        name: elVoiceNameInput.trim() || undefined,
      });
      setElVoiceNameInput('');
      await refreshElevenLabsVoices();
      setElTestFeedback({
        ok: true,
        message: `Voix ElevenLabs « ${res.voice.name} » (${res.voice.elevenLabsVoiceId}) ajoutée et prête !`,
      });
    } catch (err) {
      setElTestFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'Impossible d’ajouter cette voix.',
      });
    } finally {
      setAddingElVoice(false);
    }
  };

  const handleGenerateElTestAudio = async (voiceId: string) => {
    setSynthesizingElDemo(true);
    setElDemoAudioUrl(null);
    setElTestFeedback(null);
    try {
      const res = await synthesizeVoiceApi({
        text: 'Bonjour ! Voici votre voix ElevenLabs intégrée dans BOSS4LIFE AD MASTER V3.5, prête pour vos vidéos publicitaires.',
        engine: 'elevenlabs',
        elevenLabsVoiceId: voiceId,
      });
      setElDemoAudioUrl(res.audioDataUrl);
      setElTestFeedback({
        ok: true,
        message: `Audio généré avec ${res.voiceLabel} et archivé dans 05_audio/ !`,
      });
    } catch (err) {
      setElTestFeedback({
        ok: false,
        message: err instanceof Error ? err.message : 'Erreur synthèse ElevenLabs.',
      });
    } finally {
      setSynthesizingElDemo(false);
    }
  };

  const handleRunPrompt = async (override?: string) => {
    const query = (override ?? promptInput).trim();
    if (!query) {
      setPromptError('Saisissez un prompt à envoyer au moteur Free LLM.');
      return;
    }
    if (override) setPromptInput(override);
    setRunningPrompt(true);
    setPromptError(null);
    setCopiedPrompt(false);
    try {
      const res = await runFreeLlmPrompt({
        prompt: query,
        provider: selectedProvider,
        language,
      });
      setPromptOutput(res.text);
      setPromptMeta(res.meta);
      void fetchWorkspaceFolders().then((r) => setFolders(r.folders));
    } catch (err) {
      setPromptError(err instanceof Error ? err.message : 'Erreur de génération.');
    } finally {
      setRunningPrompt(false);
    }
  };

  const handleUploadToFolder = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;
    await uploadFileListToSelectedFolder(picked);
    e.target.value = '';
  };

  const handlePreviewFile = async (entry: WorkspaceFileEntry) => {
    if (!entry.isText) return;
    try {
      const { content } = await readWorkspaceFileContent(entry.folder, entry.name);
      setPreviewText({ name: entry.name, content });
    } catch {
      // ignore
    }
  };

  const handleDeleteFile = async (entry: WorkspaceFileEntry) => {
    try {
      await deleteWorkspaceFileApi(entry.folder, entry.name);
      if (previewText?.name === entry.name) setPreviewText(null);
      await refreshFoldersAndFiles(selectedFolder);
    } catch (err) {
      setFolderError(err instanceof Error ? err.message : 'Erreur suppression.');
    }
  };

  const activeProvidersCount = providers.filter((p) => p.configured).length;
  const activeFolderMeta = folders.find((f) => f.key === selectedFolder);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1.5">
            BOSS4LIFE AD MASTER V3.5 · {activeProvidersCount} LLM actifs · 10 Réseaux · {folders.length || 12} dossiers auto-créés
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            API Free LLM, ElevenLabs, 10 Réseaux & 12 Dossiers PC
          </h1>
        </div>

        {/* Dedicated Provider Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="api-router-select" className="text-xs text-[#A896A0] whitespace-nowrap">
            Moteur par défaut :
          </label>
          <select
            id="api-router-select"
            value={selectedProvider}
            onChange={(e) => onChangeProvider(e.target.value as FreeProviderId)}
            className="h-10 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs font-semibold text-white focus:border-[#E11D64] focus:outline-none"
          >
            <option value="auto" className="bg-[#140F12]">Auto Multi-LLM Fallback (15 moteurs)</option>
            <option value="gemini" className="bg-[#140F12]">Google AI Studio Free · Flash</option>
            <option value="gemini-pro" className="bg-[#140F12]">Google AI Studio · Pro Stratégie</option>
            <option value="gemini-lite" className="bg-[#140F12]">Google AI Studio Free · Lite</option>
            <option value="gemini-25" className="bg-[#140F12]">Google AI Studio Free · 3.5 Flash Lite</option>
            <option value="groq" className="bg-[#140F12]">Groq Free (llama-3.1-8b)</option>
            <option value="openrouter" className="bg-[#140F12]">OpenRouter :free</option>
            <option value="github" className="bg-[#140F12]">GitHub Models Free (openai/gpt-4o-mini)</option>
            <option value="huggingface" className="bg-[#140F12]">Hugging Face Free</option>
            <option value="mistral" className="bg-[#140F12]">Mistral Free</option>
            <option value="nvidia" className="bg-[#140F12]">NVIDIA NIM Free</option>
            <option value="cohere" className="bg-[#140F12]">Cohere Free</option>
            <option value="sambanova" className="bg-[#140F12]">SambaNova Free</option>
            <option value="deepseek" className="bg-[#140F12]">DeepSeek API</option>
            <option value="together" className="bg-[#140F12]">Together AI Free</option>
            <option value="ollama" className="bg-[#140F12]">Ollama Local</option>
          </select>

          <button
            type="button"
            onClick={handleTestRouter}
            disabled={testingRouter}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {testingRouter ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            <span>Tester le Routeur</span>
          </button>
        </div>
      </div>

      {testResult && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
            testResult.ok
              ? 'border-[#E7C796]/40 bg-[#1A1512] text-white'
              : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
          }`}
        >
          <span>{testResult.message}</span>
          {testResult.meta && (
            <span className="font-mono text-[11px] text-[#E7C796] tabular-nums">{testResult.meta}</span>
          )}
        </div>
      )}

      {/* Prominent Social Network API Buttons Bar */}
      <div className="rounded-xl bg-[#140F12] border border-white/8 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-white">
              Boutons Réseaux Sociaux · Connexion API & Publication Directe
            </p>
            <p className="text-[11px] text-[#9B8992]">
              Cliquez sur un réseau pour configurer son API / Webhook ou ouvrir son portail développeur :
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#E7C796] tabular-nums">
            {socialAccounts.filter((a) => a.connected).length}/10 connecté(s)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {(Object.keys(SOCIAL_PLATFORM_META) as PublishPlatformId[]).map((platform) => {
            const meta = SOCIAL_PLATFORM_META[platform];
            const acc = socialAccounts.find((a) => a.platform === platform);
            const isConnected = Boolean(acc?.connected);
            const isActiveTarget = activeTab === 'social' && focusedSocialPlatform === platform;
            return (
              <div
                key={platform}
                className={`rounded-lg border p-2.5 flex flex-col justify-between gap-2 transition-colors ${
                  isActiveTarget
                    ? 'border-[#E11D64] bg-[#E11D64]/15'
                    : isConnected
                    ? 'border-emerald-500/35 bg-[#0D0B0E]'
                    : 'border-white/10 bg-[#0D0B0E]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-white truncate">{meta.shortLabel}</span>
                  <span
                    className={`text-[10px] font-semibold shrink-0 ${
                      isConnected ? 'text-emerald-400' : 'text-[#8F7D86]'
                    }`}
                  >
                    {isConnected ? 'Actif' : 'API'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedSocialPlatform(platform);
                      setActiveTab('social');
                    }}
                    className="flex-1 h-8 rounded-md bg-[#E11D64] px-2 text-[11px] font-semibold text-white hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
                  >
                    {isConnected ? 'Gérer' : 'Connecter'}
                  </button>
                  <a
                    href={meta.apiPortalUrl}
                    target="_blank"
                    rel="noreferrer"
                    title={`Ouvrir ${meta.apiPortalLabel}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/12 bg-[#1B1418] text-[#E7C796] hover:border-[#E7C796]/60 shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clean 4-Tab Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#140F12] border border-white/8 rounded-lg w-fit">
        {(
          [
            { id: 'router', label: '1. Routeur LLM & ElevenLabs', icon: Cpu },
            { id: 'social', label: '2. Réseaux Sociaux (10)', icon: Globe },
            { id: 'prompts', label: '3. Console Prompts (04_prompts)', icon: MessageSquare },
            { id: 'folders', label: `4. Dossiers App (${folders.length || 12}) & Sync PC`, icon: FolderOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'bg-[#E11D64] text-white' : 'text-[#B7A6AF] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PURE API ROUTER CONFIGURATION WITH API LINKS + PER-ROW TEST + ELEVENLABS */}
      {activeTab === 'router' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-5">
            <div className="border-b border-white/8 pb-4">
              <h2 className="text-base font-semibold text-white">
                Fournisseurs Free LLM configurés côté serveur (Liens API & Test individuel en direct)
              </h2>
              <p className="text-xs text-[#A896A0] mt-1">
                Cliquez sur <strong>Lien API</strong> pour ouvrir la console de clés du fournisseur (à ajouter dans <strong>Settings &gt; Secrets</strong>) puis cliquez sur <strong>Tester</strong> sur n’importe quelle ligne pour vérifier sa réponse en temps réel.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/8 text-[#9B8992]">
                    <th className="py-2.5 pr-3 font-medium">Fournisseur</th>
                    <th className="py-2.5 px-3 font-medium">Modèle</th>
                    <th className="py-2.5 px-3 font-medium">Variable Secrets</th>
                    <th className="py-2.5 px-3 font-medium">Lien API</th>
                    <th className="py-2.5 px-3 font-medium">Statut</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Test Live</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {providers.map((p) => {
                    const rowRes = rowTestResults[p.id];
                    const isRowTesting = testingRowId === p.id;
                    return (
                      <tr key={p.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-white">{p.name}</p>
                          <p className="text-[11px] text-[#8F7D86]">{p.tier}</p>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-[#D6C6CE]">{p.model}</td>
                        <td className="py-3 px-3 font-mono text-[11px] text-[#A896A0]">{p.envVar}</td>
                        <td className="py-3 px-3">
                          <div className="flex flex-col gap-0.5">
                            <a
                              href={p.apiDocsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#E7C796] hover:underline whitespace-nowrap"
                            >
                              <span>Ouvrir Console API</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                            <span className="font-mono text-[10px] text-[#8F7D86] truncate max-w-[200px]">
                              {p.apiBaseUrl}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-semibold whitespace-nowrap">
                          {p.configured ? (
                            <span className="text-emerald-400">Actif</span>
                          ) : (
                            <span className="text-[#8F7D86]">Optionnel</span>
                          )}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <div className="inline-flex flex-col items-end gap-1">
                            <button
                              type="button"
                              onClick={() => void handleTestSingleProvider(p.id)}
                              disabled={isRowTesting}
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/14 bg-[#1B1418] px-3 text-[11px] font-semibold text-white hover:border-[#E11D64] hover:bg-[#E11D64]/15 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              {isRowTesting ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Zap className="h-3 w-3 text-[#E7C796]" />
                              )}
                              <span>Tester</span>
                            </button>
                            {rowRes && (
                              <span
                                className={`text-[10px] font-mono max-w-[180px] truncate ${
                                  rowRes.ok ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                                title={rowRes.text}
                              >
                                {rowRes.text}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dedicated ElevenLabs & Google AI Studio Voice Integration Card */}
          <div className="rounded-xl bg-[#140F12] border border-[#E11D64]/35 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/8 pb-4">
              <div>
                <p className="text-xs font-medium text-[#E7C796] mb-1">
                  Intégration ElevenLabs & Voix Choisie · eleven_multilingual_v2
                </p>
                <h2 className="text-base font-semibold text-white">
                  ElevenLabs Voice API — Voix pré-intégrée : ukQHnED2bxj4q088aPco
                </h2>
                <p className="text-xs text-[#A896A0] mt-1">
                  Votre voix choisie est déjà enregistrée par défaut. Ajoutez <code className="text-white font-mono">ELEVENLABS_API_KEY</code> dans <strong>Settings &gt; Secrets</strong> pour générer des voix-off MP3 avec ElevenLabs, ou utilisez Google AI Studio gratuitement.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://elevenlabs.io/app/settings/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-medium text-[#E7C796] hover:border-[#E7C796]/60 whitespace-nowrap"
                >
                  <span>Lien API ElevenLabs</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => void handleTestElevenLabs()}
                  disabled={testingEl}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {testingEl ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
                  <span>Tester ElevenLabs</span>
                </button>
              </div>
            </div>

            {/* Engine Status Cards (AI Studio + ElevenLabs) */}
            {voiceEngines && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {[voiceEngines.elevenlabs, voiceEngines.aistudio].map((eng) => (
                  <div
                    key={eng.id}
                    className="rounded-lg border border-white/8 bg-[#0D0B0E] p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-white">{eng.name}</p>
                      <p className="text-[11px] font-mono text-[#E7C796] mt-0.5">
                        {eng.envVar} · {eng.apiBaseUrl}
                      </p>
                      <p className="text-[11px] text-[#A896A0] mt-1">{eng.tier}</p>
                    </div>
                    <span
                      className={`font-semibold shrink-0 ${
                        eng.configured ? 'text-emerald-400' : 'text-[#8F7D86]'
                      }`}
                    >
                      {eng.configured ? 'Actif' : 'Secrets requis'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Add / Manage Chosen ElevenLabs Voices */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-6">
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Lien ou ID de voix ElevenLabs (ex: https://elevenlabs.io/voices/ukQHnED2bxj4q088aPco)
                </label>
                <input
                  type="text"
                  value={elVoiceUrlInput}
                  onChange={(e) => setElVoiceUrlInput(e.target.value)}
                  placeholder="https://elevenlabs.io/voices/..."
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div className="lg:col-span-3">
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Nom personnalisé
                </label>
                <input
                  type="text"
                  value={elVoiceNameInput}
                  onChange={(e) => setElVoiceNameInput(e.target.value)}
                  placeholder="Ex : Voix Pub Maroc"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div className="lg:col-span-3">
                <button
                  type="button"
                  onClick={() => void handleAddElevenLabsVoice()}
                  disabled={addingElVoice || !elVoiceUrlInput.trim()}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 disabled:opacity-50 cursor-pointer"
                >
                  {addingElVoice ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>Ajouter cette voix</span>
                </button>
              </div>
            </div>

            {elSavedVoices.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#E7C796]">
                  Vos voix ElevenLabs enregistrées ({elSavedVoices.length})
                </p>
                <div className="divide-y divide-white/6 rounded-lg border border-white/8 bg-[#0D0B0E]">
                  {elSavedVoices.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white">{v.name}</p>
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-[#E7C796] hover:underline"
                        >
                          <span>{v.url}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleTestElevenLabs(v.voiceId)}
                          disabled={testingEl}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-white/12 bg-[#1B1418] px-2.5 text-[11px] text-white hover:border-[#E7C796]/50 cursor-pointer"
                        >
                          <Zap className="h-3 w-3 text-[#E7C796]" />
                          <span>Tester ID</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleGenerateElTestAudio(v.voiceId)}
                          disabled={synthesizingElDemo}
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
                        >
                          {synthesizingElDemo ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Volume2 className="h-3 w-3" />
                          )}
                          <span>Tester Audio</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {elTestFeedback && (
              <div
                className={`rounded-lg border px-4 py-3 text-xs space-y-2 ${
                  elTestFeedback.ok
                    ? 'border-emerald-500/35 bg-emerald-950/20 text-emerald-300'
                    : 'border-rose-500/35 bg-rose-950/25 text-rose-200'
                }`}
              >
                <p>{elTestFeedback.message}</p>
                {elTestFeedback.previewUrl && (
                  <audio controls src={elTestFeedback.previewUrl} className="h-9 w-full" />
                )}
              </div>
            )}

            {elDemoAudioUrl && (
              <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3">
                <p className="text-[11px] font-semibold text-[#E7C796] mb-1.5">
                  Aperçu audio ElevenLabs généré :
                </p>
                <audio controls src={elDemoAudioUrl} className="h-9 w-full" />
              </div>
            )}
          </div>

          {/* All App AI Options API Matrix (Scripts, Copilot, Voice, STT, Vision, Images, Stock Video) */}
          {capabilities.length > 0 && (
            <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
              <div className="border-b border-white/8 pb-4">
                <h3 className="text-base font-semibold text-white">
                  Toutes les API des Options IA de l’App ({capabilities.filter((c) => c.active).length}/{capabilities.length} actives)
                </h3>
                <p className="text-xs text-[#A896A0] mt-1">
                  Chaque fonctionnalité IA de l’application (Scripts, Copilote, Voix-Off, Clonage Vocal, Sous-titres .SRT, Vision Produit, Images IA, Stock Vidéos/Photos HD) avec son Lien API et son bouton Tester en direct.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/8 text-[#9B8992]">
                      <th className="py-2.5 pr-3 font-medium">Option IA & Rôle</th>
                      <th className="py-2.5 px-3 font-medium">Modèle / Moteur</th>
                      <th className="py-2.5 px-3 font-medium">Variable Secrets</th>
                      <th className="py-2.5 px-3 font-medium">Lien API</th>
                      <th className="py-2.5 px-3 font-medium">Statut</th>
                      <th className="py-2.5 pl-3 font-medium text-right">Test Live</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {capabilities.map((cap) => {
                      const cRes = capTestResults[cap.id];
                      const isTesting = testingCapId === cap.id;
                      return (
                        <tr key={cap.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-white">{cap.name}</p>
                            <p className="text-[11px] text-[#E7C796]">{cap.category} · {cap.tier}</p>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-[#D6C6CE]">
                            {cap.model}
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] text-[#A896A0]">
                            {cap.envVar}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-col gap-0.5">
                              <a
                                href={cap.apiDocsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#E7C796] hover:underline whitespace-nowrap"
                              >
                                <span>Ouvrir API</span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                              <span className="font-mono text-[10px] text-[#8F7D86] truncate max-w-[200px]">
                                {cap.apiBaseUrl}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-semibold whitespace-nowrap">
                            <span className={cap.active ? 'text-emerald-400' : 'text-[#8F7D86]'}>
                              {cap.active ? 'Actif' : 'Optionnel'}
                            </span>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex flex-col items-end gap-1">
                              <button
                                type="button"
                                onClick={() => void handleTestCapability(cap.id)}
                                disabled={isTesting}
                                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/14 bg-[#1B1418] px-3 text-[11px] font-semibold text-white hover:border-[#E11D64] hover:bg-[#E11D64]/15 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                              >
                                {isTesting ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Zap className="h-3 w-3 text-[#E7C796]" />
                                )}
                                <span>Tester</span>
                              </button>
                              {cRes && (
                                <span
                                  className={`text-[10px] font-mono max-w-[190px] truncate ${
                                    cRes.ok ? 'text-emerald-400' : 'text-rose-400'
                                  }`}
                                  title={cRes.text}
                                >
                                  {cRes.text}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {/* Additive Mobile Voice & Text Agent Bridge (Telegram, WhatsApp & ElevenLabs Voice) */}
          <MobileAgentBridgePanel />
        </div>
      )}

      {/* TAB 2: SOCIAL NETWORKS CONNECTIONS (ALL 6 PLATFORMS) */}
      {activeTab === 'social' && (
        <SocialConnectionsPanel
          focusPlatform={focusedSocialPlatform}
          onConnectionsLoaded={setSocialAccounts}
        />
      )}

      {/* TAB 3: DIRECT PROMPTS CONSOLE (SAVES TO 04_prompts) */}
      {activeTab === 'prompts' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#9B8992] mr-1">Modèles rapides :</span>
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleRunPrompt(item.prompt)}
                  disabled={runningPrompt}
                  className="h-8 rounded-md border border-white/10 bg-[#1B1418] px-3 text-xs font-medium text-[#E7C796] hover:border-[#E11D64]/60 hover:text-white cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="api-prompt-box" className="block text-xs font-semibold text-white mb-1.5">
                Prompt Libre Free LLM (archivé automatiquement dans <code className="text-[#E7C796]">studio-workspace/04_prompts/</code>)
              </label>
              <textarea
                id="api-prompt-box"
                rows={4}
                dir="auto"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Saisissez n’importe quel prompt marketing, traduction Darija, idée produit ou prompt visuel..."
                className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {promptMeta ? (
                <span className="text-xs text-[#A896A0] tabular-nums">
                  Sauvegardé dans <strong className="text-white">04_prompts</strong> · {promptMeta.providerName} ({promptMeta.latencyMs} ms)
                </span>
              ) : (
                <span className="text-xs text-[#9B8992]">
                  Toutes les réponses sont archivées dans le sous-dossier 4. Prompts.
                </span>
              )}

              <button
                type="button"
                onClick={() => handleRunPrompt()}
                disabled={runningPrompt}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
              >
                {runningPrompt ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                <span>Exécuter & Sauvegarder</span>
              </button>
            </div>

            {promptError && <p className="text-xs text-rose-400">{promptError}</p>}
          </div>

          {promptOutput && (
            <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-white/8 pb-3">
                <span className="text-xs font-semibold text-[#E7C796]">Résultat sauvegardé</span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(promptOutput);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 1800);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-[#1B1418] px-3 text-xs text-white cursor-pointer"
                >
                  {copiedPrompt ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedPrompt ? 'Copié' : 'Copier'}</span>
                </button>
              </div>
              <div dir="auto" className="whitespace-pre-wrap text-sm leading-relaxed text-[#F0E8EC] font-arabic">
                {promptOutput}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: 12 AUTO-CREATED APP SUBFOLDERS + EASY IMPORT/EXPORT + PC SYNC */}
      {activeTab === 'folders' && (
        <div className="space-y-6">
          <LocalPcSyncPanel
            onImportedFile={(folder, url, name) => {
              if (
                onUseFileInEditor &&
                (folder === '01_images' ||
                  folder === '02_videos' ||
                  folder === '05_audio' ||
                  folder === '06_exports' ||
                  folder === '09_voix_clones')
              ) {
                onUseFileInEditor(folder, url, name);
              }
            }}
            onSyncComplete={() => void refreshFoldersAndFiles(selectedFolder)}
          />

          {/* Top Quick Workspace Actions Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#140F12] px-4 py-3 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-white">
                Arborescence BOSS4LIFE AD MASTER V3.5 ({folders.length || 12} dossiers auto-créés à l’installation)
              </p>
              <p className="text-[11px] font-mono text-[#9B8992] truncate">
                Racine disque : {workspaceRootPath}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleInitAllFolders()}
                disabled={initializingFolders}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer whitespace-nowrap"
              >
                {initializingFolders ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>Vérifier / Recréer les 12 dossiers</span>
              </button>

              <a
                href={getWorkspaceExportBundleUrl(selectedFolder)}
                download={`BOSS4LIFE-${selectedFolder}.json`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-[#E7C796]/50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>Exporter ce dossier</span>
              </a>

              <a
                href={getWorkspaceExportBundleUrl()}
                download="BOSS4LIFE-Workspace-Complet-12-Dossiers.json"
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] whitespace-nowrap"
              >
                <FolderSync className="h-3.5 w-3.5" />
                <span>Exporter tout le Workspace</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <input
              ref={fileUploadRef}
              type="file"
              multiple
              onChange={handleUploadToFolder}
              className="hidden"
            />

            {/* 12-Folder Tree (Left) */}
            <div className="lg:col-span-4 rounded-xl bg-[#140F12] border border-white/8 p-4 space-y-1.5">
              <div className="flex items-center justify-between px-2 pb-2 border-b border-white/8">
                <p className="text-xs font-semibold text-[#E7C796]">
                  12 Dossiers BOSS4LIFE
                </p>
                <span className="text-[11px] font-mono text-[#9B8992] tabular-nums">
                  {folders.reduce((s, f) => s + f.fileCount, 0)} fichiers
                </span>
              </div>
              {folders.map((folder) => {
                const active = selectedFolder === folder.key;
                return (
                  <button
                    key={folder.key}
                    type="button"
                    onClick={() => setSelectedFolder(folder.key)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E11D64]/18 border border-[#E11D64] text-white'
                        : 'border border-transparent hover:bg-white/[0.03] text-[#C7B6BF]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <FolderOpen className={`h-4 w-4 shrink-0 ${active ? 'text-[#E11D64]' : 'text-[#E7C796]'}`} />
                        <span className="truncate">{folder.label}</span>
                      </div>
                      <p className="text-[10px] text-[#9B8992] font-mono mt-0.5 truncate">
                        {folder.key}/ {folder.totalBytes ? `· ${formatBytes(folder.totalBytes)}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-[#E7C796] shrink-0 pl-2">
                      {folder.fileCount}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Folder Files View + Drag & Drop Import Zone (Right) */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverFolder(true);
              }}
              onDragLeave={() => setDragOverFolder(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverFolder(false);
                const dropped = Array.from(e.dataTransfer.files || []);
                if (dropped.length > 0) {
                  void uploadFileListToSelectedFolder(dropped);
                }
              }}
              className={`lg:col-span-8 rounded-xl bg-[#140F12] border p-6 space-y-4 transition-colors ${
                dragOverFolder ? 'border-[#E11D64] bg-[#E11D64]/10' : 'border-white/8'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    {activeFolderMeta?.label || selectedFolder}
                  </h2>
                  <p className="text-xs text-[#A896A0] mt-0.5">
                    {activeFolderMeta?.description} · <code className="text-[#E7C796]">{selectedFolder}/</code>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => fileUploadRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  <span>Importer des fichiers (ou Glisser-Déposer)</span>
                </button>
              </div>

              {folderNotice && (
                <p className="text-xs text-emerald-400">{folderNotice}</p>
              )}
              {folderError && <p className="text-xs text-rose-400">{folderError}</p>}

              {loadingFiles ? (
                <p className="text-xs text-[#9B8992] py-8 text-center">Lecture du dossier...</p>
              ) : files.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/15 py-10 px-4 text-center space-y-2">
                  <FolderOpen className="h-7 w-7 text-[#8F7D86] mx-auto" />
                  <p className="text-xs font-semibold text-white">
                    Ce dossier est prêt — Glissez-déposez vos fichiers ici
                  </p>
                  <p className="text-xs text-[#9B8992]">
                    Ou cliquez sur « Importer des fichiers », connectez votre dossier PC ci-dessus, ou lancez une génération (Vidéos, Voix, Scripts, Workflows, Projets).
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/6">
                  {files.map((file) => (
                    <div
                      key={file.name}
                      className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="h-4 w-4 text-[#E7C796] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-mono font-medium text-white truncate max-w-[260px] sm:max-w-[340px]">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-[#9B8992] tabular-nums">
                            {formatBytes(file.sizeBytes)} · {new Date(file.updatedAt).toLocaleString('fr-FR')}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {file.isText && (
                          <button
                            type="button"
                            onClick={() => handlePreviewFile(file)}
                            className="h-8 rounded-md border border-white/12 bg-[#1B1418] px-2.5 text-xs text-[#E7C796] hover:border-[#E7C796]/50 cursor-pointer"
                          >
                            Lire
                          </button>
                        )}

                        {onUseFileInEditor &&
                          (file.folder === '01_images' ||
                            file.folder === '02_videos' ||
                            file.folder === '05_audio' ||
                            file.folder === '06_exports' ||
                            file.folder === '09_voix_clones') && (
                            <button
                              type="button"
                              onClick={() => onUseFileInEditor(file.folder, file.url, file.name)}
                              className="h-8 rounded-md bg-[#E11D64] px-2.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                            >
                              Éditeur
                            </button>
                          )}

                        <select
                          aria-label={`Déplacer ${file.name} vers un dossier`}
                          defaultValue=""
                          onChange={(e) => {
                            const val = e.target.value as WorkspaceFolderKey;
                            if (val) {
                              void handleMoveOrCopyFile(file, val, 'move');
                              e.target.value = '';
                            }
                          }}
                          className="h-8 rounded-md border border-white/12 bg-[#0D0B0E] px-2 text-[11px] text-[#D6C6CE] focus:border-[#E11D64] focus:outline-none"
                        >
                          <option value="" className="bg-[#140F12]">
                            Déplacer →
                          </option>
                          {folders
                            .filter((f) => f.key !== file.folder)
                            .map((f) => (
                              <option key={f.key} value={f.key} className="bg-[#140F12]">
                                {f.key}
                              </option>
                            ))}
                        </select>

                        <a
                          href={file.url}
                          download={file.name}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/12 bg-[#1B1418] text-white hover:border-[#E7C796]/50"
                          title="Télécharger"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleDeleteFile(file)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#9B8992] hover:text-rose-400 cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {previewText && (
                <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#E7C796]">{previewText.name}</span>
                    <button
                      type="button"
                      onClick={() => setPreviewText(null)}
                      className="text-[#9B8992] hover:text-white cursor-pointer"
                    >
                      Fermer
                    </button>
                  </div>
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-[#E6DCE0]">
                    {previewText.content}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
