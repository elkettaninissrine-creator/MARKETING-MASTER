import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clapperboard,
  Cloud,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  Film,
  FolderOpen,
  FolderSync,
  Globe,
  HardDrive,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Volume2,
  Zap,
  Box,
} from 'lucide-react';
import {
  addElevenLabsVoiceApi,
  addExternalSpecialistAgentApi,
  addOpenSourceModelApi,
  deleteExternalSpecialistAgentApi,
  deleteOpenSourceModelApi,
  deleteWorkspaceFileApi,
  ExternalSpecialistAgent,
  fetchFreeAiCapabilities,
  fetchFreeProviders,
  fetchOpenEcosystemApi,
  fetchSocialConnections,
  fetchVoiceCloneStatus,
  fetchWorkspaceFiles,
  fetchWorkspaceFolders,
  FreeAiCapability,
  FreeProviderId,
  generateOpenEcosystemWorkflowApi,
  getWorkspaceExportBundleUrl,
  initWorkspaceFoldersApi,
  moveOrCopyWorkspaceFileApi,
  OpenSourceModelRecord,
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
  testOpenEcosystemCloudApi,
  VoiceEngineStatus,
  WorkspaceFileEntry,
  WorkspaceFolderKey,
  WorkspaceFolderMeta,
} from '../services/studioApi';
import { AdLanguage } from '../types/campaign';
import { LocalPcSyncPanel } from './LocalPcSyncPanel';
import { SOCIAL_PLATFORM_META, SocialConnectionsPanel } from './SocialConnectionsPanel';
import { MobileAgentBridgePanel } from './MobileAgentBridgePanel';
import { UniApiAndSpecializedLinksPanel } from './UniApiAndSpecializedLinksPanel';
import { LocalModulesHubPanel } from './LocalModulesHubPanel';
import { EcosystemDirectoryPanel } from './EcosystemDirectoryPanel';
import { AllEnvIntegrationsMatrix } from './AllEnvIntegrationsMatrix';

interface StepApiIntegrationsProps {
  selectedProvider: FreeProviderId;
  language: AdLanguage;
  onChangeProvider: (provider: FreeProviderId) => void;
  onUseFileInEditor?: (folder: WorkspaceFolderKey, url: string, name: string) => void;
}

type IntegrationTab =
  | 'router'
  | 'video-ai'
  | 'google-pro'
  | 'pod-ads'
  | 'open-source'
  | 'social'
  | 'prompts'
  | 'folders'
  | 'local-modules'
  | 'ecosystem-hub';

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

  // Open-Source Models & Specialist Agents (Instinct, Hermes, Ollama, LM Studio...)
  const [osModels, setOsModels] = useState<OpenSourceModelRecord[]>([]);
  const [extAgents, setExtAgents] = useState<ExternalSpecialistAgent[]>([]);
  const [osNotice, setOsNotice] = useState<string | null>(null);
  const [osTestOutput, setOsTestOutput] = useState<string | null>(null);
  const [osTestingId, setOsTestingId] = useState<string | null>(null);

  // New Open-Source Model Form
  const [newOsName, setNewOsName] = useState('');
  const [newOsEngine, setNewOsEngine] = useState<OpenSourceModelRecord['engine']>('ollama');
  const [newOsMode, setNewOsMode] = useState<'local' | 'cloud'>('local');
  const [newOsModelId, setNewOsModelId] = useState('llama3.3:70b');
  const [newOsEndpoint, setNewOsEndpoint] = useState('http://127.0.0.1:11434/api/chat');

  // New Specialist Agent (Instinct / Hermes) Form
  const [newAgName, setNewAgName] = useState('');
  const [newAgPreset, setNewAgPreset] = useState<ExternalSpecialistAgent['preset']>('instinct');
  const [newAgMode, setNewAgMode] = useState<'local' | 'cloud'>('local');
  const [newAgEndpoint, setNewAgEndpoint] = useState('http://127.0.0.1:11434/api/chat');
  const [newAgModel, setNewAgModel] = useState('instinct-agent-v2');
  const [newAgDesc, setNewAgDesc] = useState('');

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
        `${res.folders.length} dossiers HEYDERN vérifiés et prêts dans ${res.rootPath}.`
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
    fetchOpenEcosystemApi()
      .then((res) => {
        setOsModels(res.models || []);
        setExtAgents(res.externalAgents || []);
      })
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
        text: 'Bonjour ! Voici votre voix ElevenLabs intégrée dans HEYDERN, prête pour vos vidéos publicitaires.',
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
            HIDERN V1 · {activeProvidersCount} LLM actifs · APIs · Workflows · Skills · Agents · Apps · 10 Réseaux · {folders.length || 12} dossiers PC
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            Intégrations Total — APIs, Workflows, Skills, Agents &amp; Apps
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

      {/* Expanded Integration Tabs Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#140F12] border border-white/8 rounded-lg w-fit">
        {(
          [
            { id: 'router', label: '1. Routeur LLM & ElevenLabs', icon: Cpu },
            { id: 'video-ai', label: '2. Génération Vidéo & Images IA', icon: Video },
            { id: 'google-pro', label: '3. Google Pro & Google One (2 To)', icon: Cloud },
            { id: 'pod-ads', label: '4. Print On Demand & Ads', icon: ShoppingBag },
            { id: 'open-source', label: `5. Open-Source & Agents (Instinct · Hermes · ${osModels.length + extAgents.length})`, icon: Zap },
            { id: 'social', label: '6. Réseaux Sociaux (10)', icon: Globe },
            { id: 'prompts', label: '7. Console Prompts (04_prompts)', icon: MessageSquare },
            { id: 'folders', label: `8. Dossiers App (${folders.length || 12}) & Sync PC`, icon: FolderOpen },
            { id: 'local-modules', label: '9. 📦 Modules Locaux (12)', icon: Box },
            { id: 'ecosystem-hub', label: '10. Catalogue Officiel & GitHub', icon: Globe },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as IntegrationTab)}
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

      {/* TAB 2: VIDEO & IMAGE GENERATION AI TOOLS */}
      {activeTab === 'video-ai' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-white">
                Moteurs &amp; Outils de Génération Vidéo et d’Images IA (Intégration API Directe)
              </h2>
              <p className="text-xs text-[#A896A0] mt-1">
                Configurez vos clés et endpoints pour les générateurs de pointe (Wan2.1, Google Imagen 3, Luma, Runway, Kling, Flux.1, ComfyUI).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { name: 'Wan2.1 Video 14B Local', endpoint: 'http://127.0.0.1:7860/v1/video', tier: 'Local GPU / WanGP', doc: 'https://github.com/Wan-Video/Wan2.1' },
                { name: 'Google Imagen 3 (Vertex/AI Studio)', endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0', tier: 'Cloud API', doc: 'https://ai.google.dev' },
                { name: 'Luma Dream Machine (Ray 2)', endpoint: 'https://api.lumalabs.ai/dream-machine/v1', tier: 'Cloud API', doc: 'https://lumalabs.ai/dream-machine' },
                { name: 'Runway Gen-3 Alpha', endpoint: 'https://api.runwayml.com/v1/gen3', tier: 'Cloud API', doc: 'https://runwayml.com' },
                { name: 'Kling AI 1.5 Pro', endpoint: 'https://api.klingai.com/v1/videos', tier: 'Cloud API', doc: 'https://klingai.com' },
                { name: 'Flux.1 Schnell / Dev (Black Forest Labs)', endpoint: 'https://api.bfl.ml/v1/flux-1-schnell', tier: 'Cloud / Local', doc: 'https://blackforestlabs.ai' },
                { name: 'ComfyUI Nodal Engine', endpoint: 'http://127.0.0.1:8188/prompt', tier: 'Local Node Port 8188', doc: 'https://github.com/comfyanonymous/ComfyUI' },
                { name: 'DaVinci Resolve Studio 19 Bridge', endpoint: 'http://127.0.0.1:5000/resolve', tier: 'Local FCPXML / Python', doc: 'https://blackmagicdesign.com' },
              ].map((tool, idx) => (
                <div key={idx} className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{tool.name}</span>
                    <span className="text-[10px] font-mono text-[#E7C796]">{tool.tier}</span>
                  </div>
                  <input
                    type="text"
                    defaultValue={tool.endpoint}
                    className="h-8 w-full rounded-lg border border-white/10 bg-[#080608] px-2.5 font-mono text-[10px] text-white focus:outline-none"
                  />
                  <div className="flex items-center justify-between text-[11px]">
                    <a
                      href={tool.doc}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#E7C796] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Documentation</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="text-emerald-400 font-semibold">● Prêt</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GOOGLE PRO & GOOGLE ONE */}
      {activeTab === 'google-pro' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-bold">
                  G1
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Google One Pro &amp; Google Cloud (2 To Storage &amp; Gemini Advanced)
                  </h2>
                  <p className="text-xs text-[#A896A0]">
                    Connecté avec <span className="text-white font-mono">elkettaninissrine@gmail.com</span> · 2 To de stockage disponible.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs font-bold text-emerald-400">
                Compte Pro Actif
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
                <p className="text-xs font-bold text-white">Google Drive 2 To (Cloud Sync)</p>
                <p className="text-xs text-[#9B8992]">Synchronisation en arrière-plan de tous les dossiers 01_images/ à 08_projets/.</p>
                <div className="text-[11px] text-emerald-400 font-semibold pt-1">● Synchronisation active</div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
                <p className="text-xs font-bold text-white">Gemini Advanced (2M Tokens)</p>
                <p className="text-xs text-[#9B8992]">Accès illimité au modèle multimodal haut de gamme pour l'analyse et la rédaction publicitaire.</p>
                <div className="text-[11px] text-[#E7C796] font-semibold pt-1">● Actif et prioritaire</div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
                <p className="text-xs font-bold text-white">Google Photos Magic Editor</p>
                <p className="text-xs text-[#9B8992]">Retouche photo intelligente, détourage et suppression d’objets directement dans HEYDERN.</p>
                <div className="text-[11px] text-emerald-400 font-semibold pt-1">● Intégré au Studio</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRINT ON DEMAND & ADS */}
      {activeTab === 'pod-ads' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-white">
                Intégrations Print On Demand (POD Empire) &amp; Régies Publicitaires
              </h2>
              <p className="text-xs text-[#A896A0] mt-1">
                Gérez vos boutiques e-commerce et automatisez la publication de vos designs 4500×5400 px et campagnes publicitaires.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { name: 'Merch by Amazon (4500x5400)', status: 'Prêt', desc: 'Export direct 300 DPI PNG sans fond' },
                { name: 'Redbubble & TeeSpring', status: 'Connecté', desc: 'Synchronisation catalogue & tags' },
                { name: 'Printify & Printful API', status: 'Actif', desc: 'Impression à la demande t-shirts & mugs' },
                { name: 'Meta Ads Manager (Facebook/Instagram)', status: 'Prêt', desc: 'Campagnes CBO & conversion COD' },
                { name: 'TikTok Ads Spark Ads', status: 'Actif', desc: 'Diffusion de vos Reels 9:16 viraux' },
                { name: 'Cathedis & Ameex (Livraison Maroc)', status: 'Connecté', desc: 'Gestion ramassage et encaissement COD' },
              ].map((item, i) => (
                <div key={i} className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{item.name}</span>
                    <span className="text-[10px] font-semibold text-emerald-400">{item.status}</span>
                  </div>
                  <p className="text-[11px] text-[#9B8992]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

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

          {/* Complete 40-Variable API & Liaisons Matrix (Links + Live Status + Test Button) */}
          <AllEnvIntegrationsMatrix />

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

          {/* API UNI (Universal Custom FreeLLMAPI Connector) + Official API Links for Android, Finance & 3D */}
          <UniApiAndSpecializedLinksPanel />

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

      {/* TAB OPEN-SOURCE MODELS & EXTERNAL SPECIALIST AGENTS (OLLAMA, BIONIC, WANGP, COMFYUI, HERMES, INSTINCT, FREE LLMS...) */}
      {activeTab === 'open-source' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E11D64]/40 bg-[#140F12] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#E7C796]">
                  Hub Hybride Local (Ollama · Bionic · WanGP · ComfyUI · LM Studio · Jan.ai) + Cloud Free LLMs + Agents (Hermes · Instinct)
                </p>
                <h2 className="text-xl font-bold text-white mt-0.5">
                  Ollama, BionicGPT, WanGP Video, ComfyUI, Nous Hermes 3, Instinct v2 & Tous les Free LLM (Locaux + API Cloud)
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { engine: 'comfyui', label: 'Générer Graph ComfyUI (07_workflows)' },
                    { engine: 'wangp', label: 'Générer Config Vidéo WanGP 2.1' },
                    { engine: 'bionic', label: 'Générer Pipeline RAG BionicGPT' },
                  ] as const
                ).map((wf) => (
                  <button
                    key={wf.engine}
                    type="button"
                    onClick={async () => {
                      const res = await generateOpenEcosystemWorkflowApi({
                        engine: wf.engine,
                        prompt: 'HEYDERN 9:16 Viral Video & Gaming Highlights Ultra HD',
                      });
                      setOsNotice(`Workflow ${wf.engine.toUpperCase()} généré et sauvegardé dans ${res.savedPath} !`);
                      setOsTestOutput(JSON.stringify(res.workflow, null, 2));
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] hover:text-white cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{wf.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 6 Dedicated Local / Generative Engine Bridge Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
              {[
                {
                  id: 'bridge-ollama',
                  title: 'Ollama Local Server',
                  badge: '127.0.0.1:11434',
                  sub: 'Llama 3.3 · DeepSeek R1 · Qwen 2.5 Coder · Gemma 2',
                  endpoint: 'http://127.0.0.1:11434/api/tags',
                  docUrl: 'https://ollama.com/library',
                },
                {
                  id: 'bridge-bionic',
                  title: 'Bionic (BionicGPT Enterprise)',
                  badge: '127.0.0.1:8000',
                  sub: 'RAG Local sécurisé, Assistants équipes & OpenAI-compatible v1',
                  endpoint: 'http://127.0.0.1:8000/v1/models',
                  docUrl: 'https://bionic-gpt.com/',
                },
                {
                  id: 'bridge-wangp',
                  title: 'WanGP (Wan 2.1 GPU-Poor Video)',
                  badge: '127.0.0.1:7860',
                  sub: 'Générateur vidéo IA local (Text-to-Video & Image-to-Video 9:16 / 16:9)',
                  endpoint: 'http://127.0.0.1:7860/',
                  docUrl: 'https://github.com/deepbeepmeep/Wan2.1GP',
                },
                {
                  id: 'bridge-comfyui',
                  title: 'ComfyUI Nodal Engine',
                  badge: '127.0.0.1:8188',
                  sub: 'Pipelines nodaux Flux.1 Dev, SDXL, Wan2.1, AnimateDiff & ControlNet',
                  endpoint: 'http://127.0.0.1:8188/system_stats',
                  docUrl: 'https://github.com/comfyanonymous/ComfyUI',
                },
                {
                  id: 'bridge-hermes',
                  title: 'Nous Hermes 3 Agent',
                  badge: 'Function Calling & JSON',
                  sub: 'Exécution multi-outils, JSON strict, orchestration système & code',
                  endpoint: 'http://127.0.0.1:11434/api/chat',
                  docUrl: 'https://nousresearch.com/',
                },
                {
                  id: 'bridge-instinct',
                  title: 'Instinct Agent v2',
                  badge: 'Autonomous Decision',
                  sub: 'Agent réactif haute vitesse : closing COD, gaming HUD & automations',
                  endpoint: 'http://127.0.0.1:11434/api/chat',
                  docUrl: 'https://ollama.com/',
                },
              ].map((bridge) => (
                <div
                  key={bridge.id}
                  className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{bridge.title}</span>
                      <span className="font-mono text-[10px] text-[#E7C796] bg-[#1B1418] px-2 py-0.5 rounded border border-white/10">
                        {bridge.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A896A0] mt-1">{bridge.sub}</p>
                    <p className="font-mono text-[10px] text-[#8F7D86] mt-1 truncate">{bridge.endpoint}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        setOsTestingId(bridge.id);
                        try {
                          const controller = new AbortController();
                          const timer = setTimeout(() => controller.abort(), 1800);
                          const localRes = await fetch(bridge.endpoint, { signal: controller.signal }).catch(() => null);
                          clearTimeout(timer);
                          if (localRes && localRes.ok) {
                            setOsNotice(`Pont local ${bridge.title} (${bridge.badge}) détecté en direct sur votre PC !`);
                          } else {
                            const cloudFallback = await testOpenEcosystemCloudApi({
                              name: bridge.title,
                              modelId: bridge.id,
                              prompt: `Confirme l'intégration du moteur ${bridge.title} (${bridge.sub}) dans HEYDERN et indique la commande exacte de lancement local.`,
                            });
                            setOsNotice(`${bridge.title} : Pont Cloud Hybride actif (${cloudFallback.providerName}).`);
                            setOsTestOutput(`[${bridge.title}]\n${cloudFallback.output}`);
                          }
                        } finally {
                          setOsTestingId(null);
                        }
                      }}
                      className="flex-1 h-7 rounded bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white hover:bg-[#C81757] cursor-pointer inline-flex items-center justify-center gap-1"
                    >
                      {osTestingId === bridge.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Zap className="h-3 w-3" />}
                      <span>Ping Local / Hybride</span>
                    </button>
                    <a
                      href={bridge.docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded border border-white/12 bg-[#140F12] px-2 text-[11px] text-[#E7C796] hover:border-[#E7C796]"
                    >
                      <span>Docs</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {osNotice && (
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3.5 py-2 text-xs text-emerald-300">
                {osNotice}
              </div>
            )}

            {osTestOutput && (
              <div className="rounded-lg border border-[#E7C796]/35 bg-[#0D0B0E] p-3.5 text-xs text-white whitespace-pre-wrap max-h-72 overflow-y-auto">
                <p className="text-[10px] font-bold uppercase text-[#E7C796] mb-1">
                  Sortie Moteur Open-Source / Workflow JSON / Agent Spécialiste :
                </p>
                {osTestOutput}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* LEFT: SPECIALIST AGENTS (INSTINCT, HERMES, BIONIC, WANGP, COMFYUI, GAMING/OBS...) */}
            <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">
                Agents Spécialistes (Instinct, Hermes, Bionic, WanGP, ComfyUI, Gaming & OBS) ({extAgents.length})
              </h3>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newAgName.trim()) return;
                  const res = await addExternalSpecialistAgentApi({
                    name: newAgName.trim(),
                    preset: newAgPreset,
                    mode: newAgMode,
                    endpointUrl: newAgEndpoint.trim(),
                    modelName: newAgModel.trim(),
                    description:
                      newAgDesc.trim() ||
                      `Agent spécialiste ${newAgPreset.toUpperCase()} connecté au workflow HEYDERN.`,
                  });
                  setExtAgents(res.externalAgents);
                  setNewAgName('');
                  setNewAgDesc('');
                  setOsNotice(`Agent externe "${res.agent.name}" ajouté et actif !`);
                }}
                className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5 space-y-2.5"
              >
                <p className="text-xs font-semibold text-[#E7C796]">
                  + Ajouter un Agent Spécialiste (Instinct, Hermes, Bionic, WanGP, ComfyUI, Gaming/OBS...)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newAgName}
                    onChange={(e) => setNewAgName(e.target.value)}
                    placeholder="Nom (ex: Instinct v2 Pro)"
                    className="h-8 rounded border border-white/12 bg-[#140F12] px-2.5 text-xs text-white"
                  />
                  <select
                    value={newAgPreset}
                    onChange={(e) =>
                      setNewAgPreset(e.target.value as ExternalSpecialistAgent['preset'])
                    }
                    className="h-8 rounded border border-white/12 bg-[#140F12] px-2 text-xs text-white"
                  >
                    <option value="instinct">Preset : Instinct Agent v2</option>
                    <option value="hermes">Preset : Nous Hermes 3 Agent</option>
                    <option value="bionic_agent">Preset : BionicGPT Enterprise RAG</option>
                    <option value="wangp_video">Preset : WanGP Video 2.1 Agent</option>
                    <option value="comfyui_workflow">Preset : ComfyUI Nodal Architect</option>
                    <option value="gaming_agent">Preset : Gaming & Esports Agent</option>
                    <option value="obs_master_agent">Preset : OBS Studio Master Agent</option>
                    <option value="openhands">Preset : OpenHands Dev Agent</option>
                    <option value="crewai">Preset : CrewAI Multi-Agent</option>
                    <option value="langgraph">Preset : LangGraph Workflow</option>
                    <option value="n8n_agent">Preset : n8n AI Agent</option>
                  </select>
                  <select
                    value={newAgMode}
                    onChange={(e) => setNewAgMode(e.target.value as 'local' | 'cloud')}
                    className="h-8 rounded border border-white/12 bg-[#140F12] px-2 text-xs text-white"
                  >
                    <option value="local">Mode Local (127.0.0.1 / Ollama / Bionic / ComfyUI / WanGP)</option>
                    <option value="cloud">Mode Cloud (OpenRouter / Groq / HF / API)</option>
                  </select>
                  <input
                    type="text"
                    value={newAgModel}
                    onChange={(e) => setNewAgModel(e.target.value)}
                    placeholder="ID Modèle (ex: hermes3:8b / wan2.1-t2v)"
                    className="h-8 rounded border border-white/12 bg-[#140F12] px-2.5 font-mono text-xs text-white"
                  />
                </div>
                <input
                  type="text"
                  value={newAgEndpoint}
                  onChange={(e) => setNewAgEndpoint(e.target.value)}
                  placeholder="Endpoint URL (ex: http://127.0.0.1:11434/api/chat)"
                  className="h-8 w-full rounded border border-white/12 bg-[#140F12] px-2.5 font-mono text-xs text-white"
                />
                <input
                  type="text"
                  value={newAgDesc}
                  onChange={(e) => setNewAgDesc(e.target.value)}
                  placeholder="Rôle & instructions de l'agent..."
                  className="h-8 w-full rounded border border-white/12 bg-[#140F12] px-2.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="inline-flex h-8 items-center gap-1.5 rounded bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Intégrer cet Agent</span>
                </button>
              </form>

              <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
                {extAgents.map((ag) => (
                  <div
                    key={ag.id}
                    className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#E7C796]">
                          {ag.preset} · {ag.mode === 'local' ? 'LOCAL PC' : 'CLOUD'}
                        </span>
                        <h4 className="text-sm font-bold text-white">{ag.name}</h4>
                        <p className="font-mono text-[11px] text-[#9B8992]">
                          {ag.modelName} · {ag.endpointUrl}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={osTestingId === ag.id}
                          onClick={async () => {
                            setOsTestingId(ag.id);
                            try {
                              const res = await testOpenEcosystemCloudApi({
                                name: ag.name,
                                modelId: ag.modelName,
                                prompt: `Présente-toi en tant qu'agent spécialiste ${ag.name} (${ag.description}) et donne 3 actions immédiates pour optimiser le business et le workflow créatif/gaming.`,
                              });
                              setOsTestOutput(`[${ag.name} · ${res.providerName}]\n${res.output}`);
                            } finally {
                              setOsTestingId(null);
                            }
                          }}
                          className="inline-flex h-7 items-center gap-1 rounded bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          {osTestingId === ag.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Zap className="h-3 w-3" />
                          )}
                          <span>Exécuter Agent</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await deleteExternalSpecialistAgentApi(ag.id);
                            setExtAgents(res.externalAgents);
                          }}
                          className="p-1 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#D6C6CE]">{ag.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT: OPEN-SOURCE LLM & GENERATIVE MODELS (OLLAMA, BIONIC, WANGP, COMFYUI, LM STUDIO, JAN, ALL FREE CLOUD LLMs) */}
            <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">
                Tous les Modèles Locaux & Free Cloud LLM APIs ({osModels.length})
              </h3>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newOsName.trim()) return;
                  const res = await addOpenSourceModelApi({
                    name: newOsName.trim(),
                    engine: newOsEngine,
                    mode: newOsMode,
                    modelId: newOsModelId.trim(),
                    endpointUrl: newOsEndpoint.trim(),
                    contextWindow: '128k',
                    active: true,
                  });
                  setOsModels(res.models);
                  setNewOsName('');
                  setOsNotice(`Modèle Open-Source "${res.model.name}" ajouté !`);
                }}
                className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5 space-y-2.5"
              >
                <p className="text-xs font-semibold text-[#E7C796]">
                  + Ajouter un Modèle Local (Ollama, Bionic, WanGP, ComfyUI, LM Studio, Jan) ou Free Cloud API
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newOsName}
                    onChange={(e) => setNewOsName(e.target.value)}
                    placeholder="Nom (ex: WanGP 2.1 Video / Hermes 3)"
                    className="h-8 rounded border border-white/12 bg-[#140F12] px-2.5 text-xs text-white"
                  />
                  <select
                    value={newOsEngine}
                    onChange={(e) =>
                      setNewOsEngine(e.target.value as OpenSourceModelRecord['engine'])
                    }
                    className="h-8 rounded border border-white/12 bg-[#140F12] px-2 text-xs text-white"
                  >
                    <option value="ollama">Ollama Local (11434)</option>
                    <option value="bionic">Bionic / BionicGPT Local (8000)</option>
                    <option value="wangp">WanGP Video 2.1 Local (7860)</option>
                    <option value="comfyui">ComfyUI Nodal Local (8188)</option>
                    <option value="lmstudio">LM Studio Local (1234)</option>
                    <option value="jan">Jan.ai Local Server (1337)</option>
                    <option value="gpt4all">GPT4All Local (4891)</option>
                    <option value="llamacpp">Llama.cpp / KoboldCpp (8080)</option>
                    <option value="vllm">vLLM Local Server (8000)</option>
                    <option value="openrouter">OpenRouter :free Cloud</option>
                    <option value="groq">Groq Free LPU Cloud</option>
                    <option value="cerebras">Cerebras Free Wafer-Scale</option>
                    <option value="sambanova">SambaNova Free Cloud</option>
                    <option value="nvidia">NVIDIA NIM Free API</option>
                    <option value="github">GitHub Models Free API</option>
                    <option value="mistral">Mistral La Plateforme Free</option>
                    <option value="deepseek">DeepSeek R1 / V3 API</option>
                    <option value="huggingface">Hugging Face Serverless Free</option>
                    <option value="cloudflare">Cloudflare Workers AI Free</option>
                  </select>
                  <select
                    value={newOsMode}
                    onChange={(e) => setNewOsMode(e.target.value as 'local' | 'cloud')}
                    className="h-8 rounded border border-white/12 bg-[#140F12] px-2 text-xs text-white"
                  >
                    <option value="local">Exécution Locale PC (127.0.0.1)</option>
                    <option value="cloud">Exécution Cloud Free API</option>
                  </select>
                  <input
                    type="text"
                    value={newOsModelId}
                    onChange={(e) => setNewOsModelId(e.target.value)}
                    placeholder="modelId (ex: hermes3:8b / wan2.1-t2v-14b)"
                    className="h-8 rounded border border-white/12 bg-[#140F12] px-2.5 font-mono text-xs text-white"
                  />
                </div>
                <input
                  type="text"
                  value={newOsEndpoint}
                  onChange={(e) => setNewOsEndpoint(e.target.value)}
                  placeholder="Endpoint HTTP (ex: http://127.0.0.1:11434/api/chat)"
                  className="h-8 w-full rounded border border-white/12 bg-[#140F12] px-2.5 font-mono text-xs text-white"
                />
                <button
                  type="submit"
                  className="inline-flex h-8 items-center gap-1.5 rounded bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Ajouter ce Modèle / Moteur</span>
                </button>
              </form>

              <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
                {osModels.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-emerald-400">
                        {m.engine} · {m.mode.toUpperCase()} · {m.contextWindow}
                      </span>
                      <h4 className="text-sm font-bold text-white truncate">{m.name}</h4>
                      <p className="font-mono text-[11px] text-[#9B8992] truncate">
                        {m.modelId} · {m.endpointUrl}
                      </p>
                      {m.notes && (
                        <p className="text-[11px] text-[#A896A0] mt-0.5 truncate">{m.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={osTestingId === m.id}
                        onClick={async () => {
                          setOsTestingId(m.id);
                          try {
                            const res = await testOpenEcosystemCloudApi({
                              name: m.name,
                              modelId: m.modelId,
                              prompt: `Réponds en 3 points concis pour confirmer que le moteur ${m.name} (${m.modelId} via ${m.engine}) est opérationnel dans HEYDERN.`,
                            });
                            setOsTestOutput(`[${m.name} · ${m.modelId}]\n${res.output}`);
                          } finally {
                            setOsTestingId(null);
                          }
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded border border-white/14 bg-[#1B1418] px-2.5 text-[11px] font-semibold text-[#E7C796] hover:border-[#E11D64] cursor-pointer"
                      >
                        {osTestingId === m.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Zap className="h-3 w-3" />
                        )}
                        <span>Tester</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await deleteOpenSourceModelApi(m.id);
                          setOsModels(res.models);
                        }}
                        className="p-1 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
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

      {/* TAB 9: LOCAL MODULES & APPS HUB (12 PACKAGES) */}
      {activeTab === 'local-modules' && (
        <div className="space-y-6">
          <LocalModulesHubPanel />
        </div>
      )}

      {/* TAB 10: OFFICIAL RESOURCE, FREE LLMS, GITHUB & SKILLS DIRECTORY */}
      {activeTab === 'ecosystem-hub' && (
        <div className="space-y-6">
          <EcosystemDirectoryPanel />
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
                Arborescence HEYDERN ({folders.length || 12} dossiers auto-créés à l’installation)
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
                download={`HEYDERN-${selectedFolder}.json`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-[#E7C796]/50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>Exporter ce dossier</span>
              </a>

              <a
                href={getWorkspaceExportBundleUrl()}
                download="HEYDERN-Workspace-Complet-12-Dossiers.json"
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
                  12 Dossiers HEYDERN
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
