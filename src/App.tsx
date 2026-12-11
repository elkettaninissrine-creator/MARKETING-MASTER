import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  FileText,
  Film,
  FolderPlus,
  ImagePlus,
  Laptop,
  Layers,
  LayoutGrid,
  Loader2,
  Music,
  Save,
  Send,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Type,
  Upload,
  UserCheck,
  Workflow,
} from 'lucide-react';
import {
  AD_THEMES,
  createBlankProject,
  FORMAT_SPECS,
  generateScriptsForProduct,
  getTotalDuration,
} from './data/presets';
import {
  AutopilotJob,
  BatchVideoVariation,
  ChatClientDirectives,
  fetchBuilderConfigApi,
  FreeProviderId,
  generateAiImageApi,
  generateAiVideoApi,
  generateFiveScripts,
  observePersonalMlApi,
  saveProjectToWorkspaceApi,
  WorkflowRunRecord,
  WorkspaceFolderKey,
} from './services/studioApi';
import {
  AdFormat,
  AdLanguage,
  AdPacing,
  AdScriptCopy,
  AdThemeId,
  AppBuilderConfig,
  BusinessCategoryProfile,
  CampaignProject,
  FunnelStep,
  MediaVariant,
  ProductBrief,
  VideoExportQuality,
} from './types/campaign';
import { ExportStatus, RenderedMp4Info, VideoStage, VideoStageHandle } from './components/VideoStage';
import { MediaManagerPanel } from './components/MediaManagerPanel';
import { StepCopilotMaster } from './components/StepCopilotMaster';
import { AiActionChatbot } from './components/AiActionChatbot';
import { StepCategorySelection } from './components/StepCategorySelection';
import { SocialResolutionBar } from './components/SocialResolutionBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  AppDistributionModal,
  OfflineIndicator,
  PWAInstallButton,
} from './components/AppDistributionModal';
import { AiAutoDirectorModal } from './components/AiAutoDirectorModal';
import { VideoDirectorAgentPanel } from './components/VideoDirectorAgentPanel';

const StepProductBrief = lazy(() =>
  import('./components/StepProductBrief').then((m) => ({ default: m.StepProductBrief }))
);
const StepApiIntegrations = lazy(() =>
  import('./components/StepApiIntegrations').then((m) => ({ default: m.StepApiIntegrations }))
);
const StepVideoScripts = lazy(() =>
  import('./components/StepVideoScripts').then((m) => ({ default: m.StepVideoScripts }))
);
const N8nWorkflowStudio = lazy(() =>
  import('./components/N8nWorkflowStudio').then((m) => ({ default: m.N8nWorkflowStudio }))
);
const StepAutopilot = lazy(() =>
  import('./components/StepAutopilot').then((m) => ({ default: m.StepAutopilot }))
);
const StepPublishHub = lazy(() =>
  import('./components/StepPublishHub').then((m) => ({ default: m.StepPublishHub }))
);
const StepProEditor = lazy(() =>
  import('./components/StepProEditor').then((m) => ({ default: m.StepProEditor }))
);
const OfficeHubModule = lazy(() =>
  import('./components/OfficeHubModule').then((m) => ({ default: m.OfficeHubModule }))
);
const CRMModule = lazy(() =>
  import('./components/CRMModule').then((m) => ({ default: m.CRMModule }))
);
const StreamingRecordingStudio = lazy(() =>
  import('./components/StreamingRecordingStudio').then((m) => ({
    default: m.StreamingRecordingStudio,
  }))
);
const AgentsModule = lazy(() =>
  import('./components/AgentsModule').then((m) => ({ default: m.AgentsModule }))
);
const SkillsModule = lazy(() =>
  import('./components/SkillsModule').then((m) => ({ default: m.SkillsModule }))
);
const BackendAdminModule = lazy(() =>
  import('./components/BackendAdminModule').then((m) => ({ default: m.BackendAdminModule }))
);
const SettingsModule = lazy(() =>
  import('./components/SettingsModule').then((m) => ({ default: m.SettingsModule }))
);
const ReadMeBookModal = lazy(() =>
  import('./components/ReadMeBookModal').then((m) => ({ default: m.ReadMeBookModal }))
);
const VideoWorkflowStrip = lazy(() =>
  import('./components/VideoWorkflowStrip').then((m) => ({ default: m.VideoWorkflowStrip }))
);
const AppWorkflowsHub = lazy(() =>
  import('./components/AppWorkflowsHub').then((m) => ({ default: m.AppWorkflowsHub }))
);
const CustomBuilderModuleView = lazy(() =>
  import('./components/CustomBuilderModuleView').then((m) => ({
    default: m.CustomBuilderModuleView,
  }))
);
const AutomationModule = lazy(() =>
  import('./components/AutomationModule').then((m) => ({ default: m.AutomationModule }))
);
const PcAccessModule = lazy(() =>
  import('./components/PcAccessModule').then((m) => ({ default: m.PcAccessModule }))
);
const CallCenterModule = lazy(() =>
  import('./components/CallCenterModule').then((m) => ({ default: m.CallCenterModule }))
);
const WebsitesModule = lazy(() =>
  import('./components/WebsitesModule').then((m) => ({ default: m.WebsitesModule }))
);
const BusinessOsModule = lazy(() =>
  import('./components/BusinessOsModule').then((m) => ({ default: m.BusinessOsModule }))
);
const DevStudioModule = lazy(() =>
  import('./components/DevStudioModule').then((m) => ({ default: m.DevStudioModule }))
);
const HumanResourcesModule = lazy(() =>
  import('./components/HumanResourcesModule').then((m) => ({ default: m.HumanResourcesModule }))
);
const ClickUpCloneModule = lazy(() =>
  import('./components/ClickUpCloneModule').then((m) => ({ default: m.ClickUpCloneModule }))
);
const PersonalMlBrainModule = lazy(() =>
  import('./components/PersonalMlBrainModule').then((m) => ({ default: m.PersonalMlBrainModule }))
);
const AccountSyncModule = lazy(() =>
  import('./components/AccountSyncModule').then((m) => ({ default: m.AccountSyncModule }))
);
const GamingModule = lazy(() =>
  import('./components/GamingModule').then((m) => ({ default: m.GamingModule }))
);
const AndroidPhoneEmulatorModule = lazy(() =>
  import('./components/AndroidPhoneEmulatorModule').then((m) => ({
    default: m.AndroidPhoneEmulatorModule,
  }))
);
const FinanceTradingModule = lazy(() =>
  import('./components/FinanceTradingModule').then((m) => ({
    default: m.FinanceTradingModule,
  }))
);
const Studio3DModule = lazy(() =>
  import('./components/Studio3DModule').then((m) => ({
    default: m.Studio3DModule,
  }))
);
const PodEmpireModule = lazy(() =>
  import('./components/PodEmpireModule').then((m) => ({
    default: m.PodEmpireModule,
  }))
);
const PcOneClickInstallerModal = lazy(() =>
  import('./components/PcOneClickInstallerModal').then((m) => ({
    default: m.PcOneClickInstallerModal,
  }))
);
const MediaBuyingMarketIntelModule = lazy(() =>
  import('./components/MediaBuyingMarketIntelModule').then((m) => ({
    default: m.MediaBuyingMarketIntelModule,
  }))
);
const WaSenderGoogleMapsModule = lazy(() =>
  import('./components/WaSenderGoogleMapsModule').then((m) => ({
    default: m.WaSenderGoogleMapsModule,
  }))
);
const HeaderAccountLoginModal = lazy(() =>
  import('./components/HeaderAccountLoginModal').then((m) => ({
    default: m.HeaderAccountLoginModal,
  }))
);
import type { ActiveBusinessSession } from './components/HeaderAccountLoginModal';

// Fresh storage key so the app opens with category selection
const STORAGE_KEY = 'adflow_master_blank_v35';
const SWATCH_CYCLE = ['#E11D64', '#E7C796', '#2563EB', '#181417', '#9D6B3B', '#581629'];

function loadInitialProjects(): CampaignProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CampaignProject[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((proj) => ({
          ...proj,
          videoSrc: proj.videoSrc?.startsWith('blob:') ? null : proj.videoSrc,
          audioSrc: proj.audioSrc?.startsWith('blob:') ? null : proj.audioSrc,
          logoSrc: proj.logoSrc?.startsWith('blob:') ? null : proj.logoSrc,
          variants: (proj.variants || []).filter((v) => !v.src.startsWith('blob:')),
        }));
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return [createBlankProject(1)];
}

const FUNNEL_STEPS: { id: FunnelStep; label: string }[] = [
  { id: 'category', label: '0. Catégories' },
  { id: 'copilot', label: '1. Copilote' },
  { id: 'script', label: '2. Scripts' },
  { id: 'studio', label: '3. Éditeur' },
  { id: 'pro-editor', label: '4. Éditeur Pro' },
  { id: 'autopilot', label: '5. Workflows' },
  { id: 'publish', label: '6. Publier' },
  { id: 'api', label: '7. Intégrations Total' },
];

const SUITE_CATEGORIES: Array<{
  title: string;
  items: { id: FunnelStep | 'readme'; label: string }[];
}> = [
  {
    title: 'Croissance, Prospection & Finance',
    items: [
      { id: 'media-buying', label: 'Media Buying & Web Search' },
      { id: 'wa-sender-maps', label: 'WA Sender & Google Maps' },
      { id: 'finance-trading', label: 'Finance & Trading' },
      { id: 'crm', label: 'CRM Clients & Commandes' },
      { id: 'call-center', label: 'Call Center' },
      { id: 'websites', label: 'Sites Web & Landing' },
    ],
  },
  {
    title: 'Création, Streaming & 3D',
    items: [
      { id: 'studio-3d', label: 'Studio 3D & IA' },
      { id: 'pod', label: 'Print On Demand (POD Empire)' },
      { id: 'streaming', label: 'Studio Live & Record' },
      { id: 'gaming', label: 'Gaming & OBS Master' },
      { id: 'android-bridge', label: 'Android & Téléphone (PC ↔ Phone)' },
    ],
  },
  {
    title: 'Business, Équipe & Bureautique',
    items: [
      { id: 'office', label: 'Hub Bureautique (Word / Excel / PDF)' },
      { id: 'hr', label: 'Ressources Humaines' },
      { id: 'clickup', label: 'Gestion Projets (ClickUp)' },
      { id: 'business', label: 'Business OS' },
    ],
  },
  {
    title: 'Agents, Automation & Système',
    items: [
      { id: 'agents', label: 'Agents IA Autonomes' },
      { id: 'skills', label: 'Skills & Frameworks' },
      { id: 'ml-brain', label: 'Cerveau ML Personnel' },
      { id: 'automation', label: 'Automation & Cron' },
      { id: 'workflows-app', label: 'Workflows V3.5' },
      { id: 'pc-access', label: 'Pont PC Windows (8765)' },
      { id: 'dev-studio', label: 'Dev Studio' },
      { id: 'account', label: 'Compte & Sauvegarde' },
      { id: 'admin', label: 'Build, QA & Kit de Livraison' },
      { id: 'settings', label: 'Paramètres' },
      { id: 'readme', label: 'Livre-Manuel Complet' },
    ],
  },
];

const ALL_SUITE_NAV_ITEMS: { id: FunnelStep | 'readme'; label: string }[] = SUITE_CATEGORIES.flatMap(
  (c) => c.items
);

export default function App() {
  const stageRef = useRef<VideoStageHandle | null>(null);
  const suiteSliderRef = useRef<HTMLDivElement | null>(null);
  const quickVideoInputRef = useRef<HTMLInputElement | null>(null);
  const quickImagesInputRef = useRef<HTMLInputElement | null>(null);
  const quickAudioInputRef = useRef<HTMLInputElement | null>(null);
  const quickLogoInputRef = useRef<HTMLInputElement | null>(null);

  const slideSuiteBar = (dir: 'left' | 'right') => {
    const el = suiteSliderRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -380 : 380, behavior: 'smooth' });
  };

  const [projects, setProjects] = useState<CampaignProject[]>(loadInitialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(() => projects[0]?.id || '');
  const [step, setStep] = useState<FunnelStep>('category');
  const [autopilotView, setAutopilotView] = useState<'canvas' | 'scheduler'>('canvas');
  const [editorDockTab, setEditorDockTab] = useState<
    'executive' | 'scripts' | 'workflows' | 'publish' | 'api'
  >('workflows');
  const [executiveOpen, setExecutiveOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<FreeProviderId>('auto');
  const [inspectorTab, setInspectorTab] = useState<'style' | 'copy'>('style');
  const [pendingAutoExport, setPendingAutoExport] = useState(false);
  const [publishRefreshKey, setPublishRefreshKey] = useState(0);
  const [showDistributionModal, setShowDistributionModal] = useState(false);
  const [showPcInstallerModal, setShowPcInstallerModal] = useState(false);
  const [showAiAutoDirector, setShowAiAutoDirector] = useState(false);
  const [showReadMeBook, setShowReadMeBook] = useState(false);
  const [showAllModulesMenu, setShowAllModulesMenu] = useState(false);
  const [showStudioSafeZones, setShowStudioSafeZones] = useState(false);
  const [latestRenderedMp4, setLatestRenderedMp4] = useState<RenderedMp4Info | null>(null);
  const [builderConfig, setBuilderConfig] = useState<AppBuilderConfig | null>(null);
  const [activeCustomModuleId, setActiveCustomModuleId] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<ExportStatus>({
    exporting: false,
    progress: 0,
    lastUrl: null,
    ext: 'webm',
  });
  const [savingProjectDisk, setSavingProjectDisk] = useState(false);
  const [projectSaveNotice, setProjectSaveNotice] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [showHeaderLoginModal, setShowHeaderLoginModal] = useState(false);
  const [activeUserSession, setActiveUserSession] = useState<ActiveBusinessSession | null>(() => {
    try {
      const raw =
        localStorage.getItem('heydern_active_user_session') ||
        localStorage.getItem('boss4life_active_user_session');
      return raw ? (JSON.parse(raw) as ActiveBusinessSession) : null;
    } catch {
      return null;
    }
  });

  // Unlimited Batch Video Factory queue state
  const [batchCountInput, setBatchCountInput] = useState(3);
  const [generatingBatch, setGeneratingBatch] = useState(false);
  const [batchQueue, setBatchQueue] = useState<BatchVideoVariation[]>([]);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchIndex, setBatchIndex] = useState(0);
  const [batchCompletedCount, setBatchCompletedCount] = useState(0);
  const batchCancelRef = useRef(false);

  const project = projects.find((p) => p.id === activeProjectId) || projects[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore quota errors
    }
  }, [projects]);

  useEffect(() => {
    void fetchBuilderConfigApi()
      .then((res) => setBuilderConfig(res.config))
      .catch(() => {
        // Keep default branding if offline
      });
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Personal Adaptive Machine Learning Brain: passively learns from user module usage
  useEffect(() => {
    void observePersonalMlApi({
      module: step,
      action: `Navigation active vers ${step}`,
      detail: `${project.name || 'Projet'} · ${project.format} · ${project.language}`,
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    if (pendingAutoExport && step === 'studio') {
      const timer = setTimeout(() => {
        stageRef.current?.startExport();
        setPendingAutoExport(false);
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [pendingAutoExport, step]);

  // Global keyboard shortcuts (Ctrl+S save to 08_projets, Ctrl+E export video, Escape close modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSaveProjectToWorkspace();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        handleHeaderExport();
      } else if (e.key === 'Escape') {
        setShowReadMeBook(false);
        setShowDistributionModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, project]);

  // Sequential Unlimited Batch Video Export Runner
  useEffect(() => {
    if (!batchRunning || step !== 'studio') return;
    if (batchCancelRef.current || batchIndex >= batchQueue.length) {
      setBatchRunning(false);
      return;
    }

    const currentItem = batchQueue[batchIndex];
    if (!currentItem) {
      setBatchRunning(false);
      return;
    }

    // Apply this variation's script + format to the live project before rendering
    updateProject((p) => ({
      ...p,
      format: currentItem.format || p.format,
      script: {
        hookTitle: currentItem.hookTitle ?? p.script.hookTitle,
        hookSubtitle: currentItem.hookSubtitle ?? p.script.hookSubtitle,
        showcaseHeading: currentItem.showcaseHeading ?? p.script.showcaseHeading,
        showcaseSubheading: currentItem.showcaseSubheading ?? p.script.showcaseSubheading,
        benefitsHeading: currentItem.benefitsHeading ?? p.script.benefitsHeading,
        benefits:
          Array.isArray(currentItem.benefits) && currentItem.benefits.length === 4
            ? (currentItem.benefits as [string, string, string, string])
            : p.script.benefits,
        offerBadge: currentItem.offerBadge ?? p.script.offerBadge,
        ctaHeading: currentItem.ctaHeading ?? p.script.ctaHeading,
        ctaSubheading: currentItem.ctaSubheading ?? p.script.ctaSubheading,
        tagline: currentItem.tagline ?? p.script.tagline,
      },
    }));

    const timer = window.setTimeout(() => {
      if (batchCancelRef.current) {
        setBatchRunning(false);
        return;
      }
      void stageRef.current?.startExport({
        filenamePrefix: `${project.name || 'HIDERN-V1'}-lot-${batchIndex + 1}`,
        onComplete: () => {
          setBatchCompletedCount((c) => c + 1);
          setBatchIndex((i) => i + 1);
        },
      });
    }, 420);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchRunning, batchIndex, batchQueue, step]);

  const updateProject = (updater: (prev: CampaignProject) => CampaignProject) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...updater(p), updatedAt: Date.now() } : p))
    );
  };

  const handleChangeBrief = (patch: Partial<ProductBrief>) => {
    updateProject((p) => {
      const nextBrief = { ...p.brief, ...patch };
      const brandPart = nextBrief.brandName.trim();
      const prodPart = nextBrief.productName.trim();
      const nextName =
        brandPart || prodPart
          ? [brandPart, prodPart].filter(Boolean).join(' · ')
          : p.name;
      return { ...p, name: nextName, brief: nextBrief };
    });
  };

  const handleChangeScript = (patch: Partial<AdScriptCopy>) => {
    updateProject((p) => ({ ...p, script: { ...p.script, ...patch } }));
  };

  const handleChangeBenefit = (index: number, value: string) => {
    updateProject((p) => {
      const nextBenefits: [string, string, string, string] = [...p.script.benefits] as [
        string,
        string,
        string,
        string,
      ];
      nextBenefits[index] = value;
      return { ...p, script: { ...p.script, benefits: nextBenefits } };
    });
  };

  const handleChangeLanguage = (nextLang: AdLanguage) => {
    updateProject((p) => ({
      ...p,
      language: nextLang,
      script:
        p.brief.productName.trim() || p.brief.brandName.trim()
          ? generateScriptsForProduct(p.brief, nextLang)
          : p.script,
    }));
  };

  const handleRegenerateScript = (goToNext = false) => {
    updateProject((p) => ({
      ...p,
      script: generateScriptsForProduct(p.brief, p.language),
    }));
    if (goToNext) {
      setStep('studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCreateBlankProject = () => {
    const created = createBlankProject(projects.length + 1);
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    setExportStatus({ exporting: false, progress: 0, lastUrl: null, ext: 'webm' });
    setStep('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteCurrentProject = () => {
    if (projects.length <= 1) {
      const fresh = createBlankProject(1);
      setProjects([fresh]);
      setActiveProjectId(fresh.id);
      setExportStatus({ exporting: false, progress: 0, lastUrl: null, ext: 'webm' });
      return;
    }
    const remaining = projects.filter((p) => p.id !== project.id);
    setProjects(remaining);
    setActiveProjectId(remaining[0].id);
  };

  const handleHeaderExport = () => {
    if (step === 'studio') {
      stageRef.current?.startExport();
    } else {
      setStep('studio');
      setPendingAutoExport(true);
    }
  };

  const handleSaveProjectToWorkspace = async () => {
    setSavingProjectDisk(true);
    setProjectSaveNotice(null);
    try {
      const res = await saveProjectToWorkspaceApi({
        filename: project.name || 'Projet HIDERN V1',
        project,
      });
      setProjectSaveNotice(`Sauvegardé dans 08_projets/${res.file.name}`);
      window.setTimeout(() => setProjectSaveNotice(null), 4500);
    } catch (err) {
      setProjectSaveNotice(
        err instanceof Error ? err.message : 'Erreur sauvegarde projet.'
      );
    } finally {
      setSavingProjectDisk(false);
    }
  };

  const handleStartUnlimitedBatchFactory = async () => {
    const count = Math.max(1, Math.min(50, Math.round(batchCountInput) || 3));
    setGeneratingBatch(true);
    batchCancelRef.current = false;
    try {
      const topic =
        project.brief.productName.trim() ||
        project.name.trim() ||
        'Campagne Publicitaire HIDERN V1';
      const variations: BatchVideoVariation[] = [];
      let scriptsPool: AdScriptCopy[] = [];
      try {
        const aiRes = await generateFiveScripts({
          topic,
          brandName: project.brief.brandName,
          heroPrice: project.brief.heroPrice,
          heroOfferLabel: project.brief.heroOfferLabel,
          cityOrZone: project.brief.cityOrZone,
          contactValue: project.brief.contactValue,
          language: project.language,
          provider: selectedProvider,
          count: Math.min(25, count),
        });
        scriptsPool = aiRes.scripts.map((s) => ({
          hookTitle: s.hookTitle,
          hookSubtitle: s.hookSubtitle,
          showcaseHeading: s.showcaseHeading,
          showcaseSubheading: s.showcaseSubheading,
          benefitsHeading: s.benefitsHeading,
          benefits: s.benefits,
          offerBadge: s.offerBadge,
          ctaHeading: s.ctaHeading,
          ctaSubheading: s.ctaSubheading,
          tagline: s.tagline,
        }));
      } catch {
        // fallback to variations of active script
      }

      for (let i = 0; i < count; i++) {
        const base = scriptsPool[i % Math.max(1, scriptsPool.length)] || project.script;
        variations.push({
          id: `batch-${Date.now()}-${i + 1}`,
          angle: `Variation #${i + 1}`,
          format: project.format,
          hookTitle: scriptsPool[i]
            ? base.hookTitle
            : `${base.hookTitle || topic} · V${i + 1}`,
          hookSubtitle: base.hookSubtitle,
          showcaseHeading: base.showcaseHeading,
          showcaseSubheading: base.showcaseSubheading,
          benefitsHeading: base.benefitsHeading,
          benefits: base.benefits,
          offerBadge: base.offerBadge,
          ctaHeading: base.ctaHeading,
          ctaSubheading: base.ctaSubheading,
          tagline: base.tagline,
          voiceover: `${base.hookTitle}. ${base.hookSubtitle}. ${base.ctaHeading}`,
        });
      }

      setBatchQueue(variations);
      setBatchIndex(0);
      setBatchCompletedCount(0);
      setStep('studio');
      setBatchRunning(true);
    } finally {
      setGeneratingBatch(false);
    }
  };

  const handleQuickVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateProject((p) => ({ ...p, videoSrc: URL.createObjectURL(file) }));
    e.target.value = '';
  };

  const handleQuickImagesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added: MediaVariant[] = files.map((file, idx) => ({
      id: `var-${Date.now()}-${idx}`,
      label: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 26) || `Image ${idx + 1}`,
      sublabel: project.brief.keySpec || '',
      swatch: SWATCH_CYCLE[(project.variants.length + idx) % SWATCH_CYCLE.length],
      src: URL.createObjectURL(file),
      included: true,
    }));
    updateProject((p) => ({
      ...p,
      variants: [...p.variants, ...added],
      heroVariantId: p.heroVariantId || added[0]?.id || '',
    }));
    e.target.value = '';
  };

  const handleQuickAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateProject((p) => ({ ...p, audioSrc: URL.createObjectURL(file), includeAudio: true }));
    e.target.value = '';
  };

  const handleQuickLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateProject((p) => ({ ...p, logoSrc: URL.createObjectURL(file) }));
    e.target.value = '';
  };

  const handlePreviewVariant = (variant: MediaVariant) => {
    const activeList = project.variants.filter((v) => v.included || v.id === variant.id);
    const idx = Math.max(0, activeList.findIndex((v) => v.id === variant.id));
    if (!variant.included) {
      updateProject((p) => ({
        ...p,
        variants: p.variants.map((v) => (v.id === variant.id ? { ...v, included: true } : v)),
      }));
    }
    const start = project.pacing === 'fast' ? 4.5 : 6.2;
    const dur = project.pacing === 'fast' ? 4.2 : 5.6;
    const perItem = dur / Math.max(1, activeList.length);
    stageRef.current?.jumpToTime(start + idx * perItem + perItem * 0.35);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadAutopilotOutput = (job: AutopilotJob, autoExportVideo: boolean) => {
    const winning = job.lastOutput?.scripts?.[0];
    updateProject((p) => {
      const nextBrief: ProductBrief = {
        ...p.brief,
        productName: job.topic || p.brief.productName,
        brandName: job.brandName || p.brief.brandName,
        keySpec: job.keySpec || p.brief.keySpec,
        heroPrice: job.heroPrice || p.brief.heroPrice,
        heroOfferLabel: job.heroOfferLabel || p.brief.heroOfferLabel,
        secondaryPrice: job.secondaryPrice || p.brief.secondaryPrice,
        cityOrZone: job.cityOrZone || p.brief.cityOrZone,
        contactValue: job.contactValue || p.brief.contactValue,
      };
      const nextName =
        [nextBrief.brandName, nextBrief.productName].filter(Boolean).join(' · ') || job.name;
      return {
        ...p,
        name: nextName,
        language: job.language,
        brief: nextBrief,
        script: winning
          ? {
              hookTitle: winning.hookTitle,
              hookSubtitle: winning.hookSubtitle,
              showcaseHeading: winning.showcaseHeading,
              showcaseSubheading: winning.showcaseSubheading,
              benefitsHeading: winning.benefitsHeading,
              benefits: winning.benefits,
              offerBadge: winning.offerBadge,
              ctaHeading: winning.ctaHeading,
              ctaSubheading: winning.ctaSubheading,
              tagline: winning.tagline,
            }
          : p.script,
        audioSrc: job.lastOutput?.voiceoverAudioUrl || p.audioSrc,
        includeAudio: Boolean(job.lastOutput?.voiceoverAudioUrl) || p.includeAudio,
      };
    });
    setStep('studio');
    if (autoExportVideo) {
      setPendingAutoExport(true);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadWorkflowRunToEditor = (run: WorkflowRunRecord, autoExportVideo: boolean) => {
    const artifacts = run.finalArtifacts || {};
    const briefIn = artifacts.brief || {};
    const winning = artifacts.winningScript;
    const audioUrl = artifacts.audioFileUrl || artifacts.audioDataUrl;
    const topicSeed =
      briefIn.topic ||
      briefIn.productName ||
      winning?.hookTitle ||
      project.brief.productName ||
      run.workflowName ||
      'Spot vidéo moderne cinématique';
    const targetFormat = artifacts.format || project.format || '9:16';

    const needsVisualAutoFill =
      !artifacts.mediaVideoUrl &&
      (!artifacts.mediaImageUrls || artifacts.mediaImageUrls.length === 0) &&
      !project.videoSrc &&
      project.variants.length === 0;

    updateProject((p) => {
      const nextBrief: ProductBrief = {
        ...p.brief,
        productName: briefIn.topic || briefIn.productName || p.brief.productName,
        brandName: briefIn.brandName || p.brief.brandName,
        heroPrice: briefIn.heroPrice || p.brief.heroPrice,
        heroOfferLabel: briefIn.heroOfferLabel || p.brief.heroOfferLabel,
        cityOrZone: briefIn.cityOrZone || p.brief.cityOrZone,
        contactValue: briefIn.contactValue || p.brief.contactValue,
      };
      const nextName =
        [nextBrief.brandName, nextBrief.productName].filter(Boolean).join(' · ') ||
        run.workflowName ||
        p.name;
      return {
        ...p,
        name: nextName,
        format: targetFormat,
        language: artifacts.language || p.language,
        brief: nextBrief,
        script: winning
          ? {
              hookTitle: winning.hookTitle ?? p.script.hookTitle,
              hookSubtitle: winning.hookSubtitle ?? p.script.hookSubtitle,
              showcaseHeading: winning.showcaseHeading ?? p.script.showcaseHeading,
              showcaseSubheading: winning.showcaseSubheading ?? p.script.showcaseSubheading,
              benefitsHeading: winning.benefitsHeading ?? p.script.benefitsHeading,
              benefits:
                Array.isArray(winning.benefits) && winning.benefits.length === 4
                  ? (winning.benefits as [string, string, string, string])
                  : p.script.benefits,
              offerBadge: winning.offerBadge ?? p.script.offerBadge,
              ctaHeading: winning.ctaHeading ?? p.script.ctaHeading,
              ctaSubheading: winning.ctaSubheading ?? p.script.ctaSubheading,
              tagline: winning.tagline ?? p.script.tagline,
            }
          : p.script,
        audioSrc: audioUrl || p.audioSrc,
        includeAudio: Boolean(audioUrl) || p.includeAudio,
        videoSrc: artifacts.mediaVideoUrl || p.videoSrc,
        variants:
          artifacts.mediaImageUrls && artifacts.mediaImageUrls.length > 0
            ? [
                ...p.variants,
                ...artifacts.mediaImageUrls
                  .filter((u) => !p.variants.some((v) => v.src === u))
                  .map((u, idx) => ({
                    id: `wf-img-${Date.now()}-${idx}`,
                    label: decodeURIComponent(u.split('/').pop() || `Visuel ${idx + 1}`)
                      .replace(/\.[^/.]+$/, '')
                      .slice(0, 24),
                    sublabel: nextBrief.keySpec || '',
                    swatch: SWATCH_CYCLE[(p.variants.length + idx) % SWATCH_CYCLE.length],
                    src: u,
                    included: true,
                  })),
              ]
            : p.variants,
      };
    });

    setStep('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (needsVisualAutoFill) {
      setProjectSaveNotice('Génération automatique des visuels IA & flux vidéo pour le workflow...');
      const aspectRatio = targetFormat === '16:9' ? '16:9' : targetFormat === '1:1' ? '1:1' : '9:16';
      void Promise.all([
        generateAiVideoApi({
          prompt: topicSeed,
          durationSec: project.customDurationSec || 15,
          format: targetFormat,
          engine: 'auto',
        }).catch(() => null),
        generateAiImageApi({
          prompt: `Cinematic hero commercial visual of ${topicSeed}, dramatic studio lighting, ultra detailed 8k`,
          aspectRatio,
          engine: 'auto',
        }).catch(() => null),
        generateAiImageApi({
          prompt: `Dynamic close-up showcase of ${topicSeed} in action, vibrant lighting, high resolution 8k`,
          aspectRatio,
          engine: 'auto',
        }).catch(() => null),
      ]).then(([vidRes, img1, img2]) => {
        const autoVariants: MediaVariant[] = [img1, img2]
          .filter((x): x is NonNullable<typeof x> => Boolean(x?.imageUrl))
          .map((img, idx) => ({
            id: `wf-ai-${Date.now()}-${idx}`,
            label: idx === 0 ? 'Scène IA · Hook' : 'Scène IA · Action',
            sublabel: img.engine,
            swatch: SWATCH_CYCLE[idx % SWATCH_CYCLE.length],
            src: img.imageUrl,
            included: true,
            isHero: idx === 0,
          }));
        updateProject((p) => ({
          ...p,
          videoSrc: vidRes?.videoUrl || p.videoSrc,
          variants: autoVariants.length > 0 ? [...autoVariants, ...p.variants] : p.variants,
          heroVariantId: autoVariants[0]?.id || p.heroVariantId,
        }));
        setProjectSaveNotice('Visuels IA & vidéo chargés dans le lecteur HIDERN V1.');
        if (autoExportVideo) {
          setPendingAutoExport(true);
        }
      });
    } else if (autoExportVideo) {
      setPendingAutoExport(true);
    }
  };

  const handleUseWorkspaceFileInEditor = (
    folder: WorkspaceFolderKey,
    url: string,
    name: string
  ) => {
    if (folder === '02_videos' || folder === '06_exports') {
      updateProject((p) => ({ ...p, videoSrc: url }));
    } else if (folder === '05_audio' || folder === '09_voix_clones') {
      updateProject((p) => ({ ...p, audioSrc: url, includeAudio: true }));
    } else if (folder === '01_images') {
      const cleanLabel = name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 26);
      const variant: MediaVariant = {
        id: `ws-${Date.now()}`,
        label: cleanLabel || 'Image',
        sublabel: project.brief.keySpec || '',
        swatch: SWATCH_CYCLE[project.variants.length % SWATCH_CYCLE.length],
        src: url,
        included: true,
      };
      updateProject((p) => ({
        ...p,
        variants: [...p.variants, variant],
        heroVariantId: p.heroVariantId || variant.id,
      }));
    }
    setStep('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyChatDirectives = (directives: ChatClientDirectives) => {
    updateProject((p) => {
      const nextBrief: ProductBrief = directives.updateBrief
        ? { ...p.brief, ...directives.updateBrief }
        : p.brief;
      const nextName =
        directives.updateBrief &&
        (nextBrief.brandName.trim() || nextBrief.productName.trim())
          ? [nextBrief.brandName.trim(), nextBrief.productName.trim()]
              .filter(Boolean)
              .join(' · ')
          : p.name;

      const s = directives.applyScript;
      const nextScript: AdScriptCopy = s
        ? {
            hookTitle: s.hookTitle ?? p.script.hookTitle,
            hookSubtitle: s.hookSubtitle ?? p.script.hookSubtitle,
            showcaseHeading: s.showcaseHeading ?? p.script.showcaseHeading,
            showcaseSubheading: s.showcaseSubheading ?? p.script.showcaseSubheading,
            benefitsHeading: s.benefitsHeading ?? p.script.benefitsHeading,
            benefits:
              Array.isArray(s.benefits) && s.benefits.length === 4
                ? (s.benefits as [string, string, string, string])
                : p.script.benefits,
            offerBadge: s.offerBadge ?? p.script.offerBadge,
            ctaHeading: s.ctaHeading ?? p.script.ctaHeading,
            ctaSubheading: s.ctaSubheading ?? p.script.ctaSubheading,
            tagline: s.tagline ?? p.script.tagline,
          }
        : p.script;

      return {
        ...p,
        name: nextName,
        brief: nextBrief,
        script: nextScript,
        format: directives.setFormat || p.format,
        language: directives.setLanguage || p.language,
        pacing: directives.setCustomDurationSec ? 'custom' : p.pacing,
        customDurationSec: directives.setCustomDurationSec ?? p.customDurationSec,
        audioSrc: directives.applyAudioUrl || p.audioSrc,
        includeAudio: Boolean(directives.applyAudioUrl) || p.includeAudio,
        videoSrc: directives.applyVideoSrc || p.videoSrc,
      };
    });

    if (directives.refreshPublishSchedule) {
      setPublishRefreshKey((k) => k + 1);
    }
    if (directives.queueBatchVideos && directives.queueBatchVideos.length > 0) {
      batchCancelRef.current = false;
      setBatchQueue(directives.queueBatchVideos);
      setBatchIndex(0);
      setBatchCompletedCount(0);
      setStep('studio');
      setBatchRunning(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (directives.navigateTo) {
      setStep(directives.navigateTo);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (directives.triggerVideoExport) {
      setStep('studio');
      setPendingAutoExport(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0B0E] text-[#F6F1F3]">
      {/* Hidden Quick-Add File Inputs */}
      <input ref={quickVideoInputRef} type="file" accept="video/*" onChange={handleQuickVideoUpload} className="hidden" />
      <input ref={quickImagesInputRef} type="file" accept="image/*" multiple onChange={handleQuickImagesUpload} className="hidden" />
      <input ref={quickAudioInputRef} type="file" accept="audio/*" onChange={handleQuickAudioUpload} className="hidden" />
      <input ref={quickLogoInputRef} type="file" accept="image/*" onChange={handleQuickLogoUpload} className="hidden" />

      {/* Google Maps Platform Demo Key Quota Banner */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Optional Live Announcement Banner from Backend App Builder */}
      {builderConfig?.announcementBanner?.trim() && (
        <div
          className="px-4 py-1.5 text-center text-xs font-semibold text-white"
          style={{ backgroundColor: builderConfig.accentColor || '#E11D64' }}
        >
          {builderConfig.announcementBanner}
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract — Zero right-edge clipping */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0D0B0E]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 xl:gap-5 px-4 lg:px-6 py-3">
          {/* Zone 1: Brand logo emblem + wordmark */}
          <button
            type="button"
            onClick={() => setStep('studio')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <img
              src="/src/assets/images/hidern_v1_logo_1797012834306.jpg"
              alt="Logo HIDERN V1"
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-lg object-cover border border-[#E7C796]/40 shadow-md shadow-[#E11D64]/20 group-hover:border-[#E11D64] transition-colors shrink-0"
            />
            <span className="flex flex-col items-start">
              <span className="font-display text-base xl:text-lg font-bold tracking-[0.06em] text-white leading-none">
                {builderConfig?.appName || 'HIDERN V1'}
              </span>
              <span className="hidden xl:block text-[10px] font-medium tracking-wide text-[#E7C796] mt-0.5">
                AI Video, Streaming &amp; Business Studio
              </span>
            </span>
          </button>

          {/* Zone 2: Concise single-line funnel links */}
          <nav className="hidden md:flex items-center gap-2.5 lg:gap-3.5 xl:gap-4 text-xs font-medium min-w-0">
            {FUNNEL_STEPS.map((item) => {
              const active = step === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setStep(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-white' : 'text-[#A896A0] hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-[#E11D64]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Multi-User Account Login + Primary Video Export CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowHeaderLoginModal(true)}
              title="Se connecter à un compte utilisateur, sauvegarder ou reprendre son business en cours"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/50 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] transition-colors hover:bg-[#E7C796] hover:text-black whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="max-w-[140px] truncate">
                {activeUserSession ? activeUserSession.displayName : 'Comptes & Login'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleHeaderExport}
              disabled={exportStatus.exporting}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#C81757] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportStatus.exporting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span className="tabular-nums">{exportStatus.progress}%</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Exporter</span>
                  <span className="hidden xl:inline">la vidéo</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Unified Single-Line Workspace Toolbar & Mobile Funnel Navigation */}
      <div className="border-b border-white/6 bg-[#120E11]">
        <div className="mx-auto flex max-w-[1360px] flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 px-4 lg:px-6 py-2">
          <div className="flex items-center gap-2 min-w-0 overflow-x-auto no-scrollbar">
            <label htmlFor="project-switcher" className="text-[11px] text-[#9B8992] whitespace-nowrap shrink-0">
              Projet
            </label>
            <select
              id="project-switcher"
              value={project.id}
              onChange={(e) => {
                setActiveProjectId(e.target.value);
                setExportStatus({ exporting: false, progress: 0, lastUrl: null, ext: 'webm' });
              }}
              className="h-8 max-w-[175px] rounded-md border border-white/12 bg-[#0D0B0E] px-2.5 text-xs font-semibold text-white focus:border-[#E11D64] focus:outline-none truncate"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#140F12]">
                  {p.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleCreateBlankProject}
              title="Créer un nouveau projet vierge"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/10 bg-[#1B1418] px-2.5 text-xs font-medium text-[#E7C796] transition-colors hover:border-[#E7C796]/50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>Nouveau</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveProjectToWorkspace()}
              disabled={savingProjectDisk}
              title="Enregistrer le projet complet dans studio-workspace/08_projets/"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-950/25 px-2.5 text-xs font-medium text-emerald-300 transition-colors hover:border-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              {savingProjectDisk ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Sauver</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteCurrentProject}
              title={projects.length > 1 ? 'Supprimer ce projet' : 'Réinitialiser ce projet à vide'}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-white/8 px-2 text-xs text-[#9B8992] hover:text-rose-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{projects.length > 1 ? 'Supprimer' : 'Vider'}</span>
            </button>

            {projectSaveNotice && (
              <span className="text-[11px] font-mono text-emerald-400 truncate max-w-[180px]">{projectSaveNotice}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 md:hidden overflow-x-auto w-full pb-1">
            {FUNNEL_STEPS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStep(item.id)}
                className={`h-7 rounded-md px-2.5 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  step === item.id ? 'bg-[#E11D64] text-white' : 'bg-[#1B1418] text-[#B7A6AF]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setExecutiveOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E11D64]/45 bg-[#E11D64]/15 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#E11D64] cursor-pointer whitespace-nowrap"
            >
              <Bot className="h-3.5 w-3.5 text-[#E7C796]" />
              <span>Copilote IA</span>
            </button>

            <PWAInstallButton compact />

            <button
              type="button"
              onClick={() => setShowPcInstallerModal(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer whitespace-nowrap"
            >
              <Cpu className="h-3.5 w-3.5 text-emerald-300" />
              <span>Installer PC</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDistributionModal(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-[#1B1418] px-2.5 text-xs font-semibold text-white transition-colors hover:border-[#E7C796]/60 hover:text-[#E7C796] cursor-pointer whitespace-nowrap"
            >
              <Laptop className="h-3.5 w-3.5 text-[#E7C796]" />
              <span>Web · EXE · APK</span>
            </button>

            <button
              type="button"
              onClick={() => setShowReadMeBook(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E7C796]/45 bg-[#E7C796]/15 px-2.5 text-xs font-semibold text-[#E7C796] transition-colors hover:bg-[#E7C796]/25 cursor-pointer whitespace-nowrap shadow-sm"
              title="Documentation Complète, Manuel PDF, Fichier Word et Vidéo Démo 1080p"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#E7C796]" />
              <span className="hidden sm:inline">Documentation &amp; Vidéo</span>
              <span className="sm:hidden">Docs &amp; Vidéo</span>
              <span className="ml-0.5 rounded bg-[#E11D64] px-1.5 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
                PDF · DOCX · 1080p
              </span>
            </button>

            <div className="hidden lg:flex items-center gap-2 text-[11px] text-[#9B8992] pl-1 tabular-nums whitespace-nowrap">
              <span>{project.variants.length} img</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#E7C796] font-semibold">{project.format}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Optimized Horizontal Slide Suite Bar — All 25 modules in a smooth single-row slider */}
      <nav aria-label="Suite Extensions" className="relative border-b border-white/8 bg-[#0D0B0E] px-4 lg:px-6">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2.5 py-2 text-xs">
          <button
            type="button"
            aria-label="Défiler vers la gauche"
            onClick={() => slideSuiteBar('left')}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-[#140F12] text-[#C8B9C1] transition-colors hover:border-[#E11D64]/60 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <div
            ref={suiteSliderRef}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth min-w-0 flex-1 py-0.5"
          >
            {ALL_SUITE_NAV_ITEMS.filter(
              (item) => !(builderConfig?.hiddenTabs || []).includes(item.id)
            ).map((item) => {
              const isActive =
                item.id === 'readme' ? showReadMeBook : step === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.scrollIntoView({
                      behavior: 'smooth',
                      inline: 'center',
                      block: 'nearest',
                    });
                    setShowAllModulesMenu(false);
                    if (item.id === 'readme') {
                      setShowReadMeBook(true);
                    } else {
                      setStep(item.id as FunnelStep);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`relative rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#E11D64]/15 text-white border border-[#E11D64]/60'
                      : 'text-[#A896A0] hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            {(builderConfig?.customModules || []).map((mod) => {
              const isActive = step === 'custom-module' && activeCustomModuleId === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.scrollIntoView({
                      behavior: 'smooth',
                      inline: 'center',
                      block: 'nearest',
                    });
                    setShowAllModulesMenu(false);
                    setActiveCustomModuleId(mod.id);
                    setStep('custom-module');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#E7C796]/15 text-[#E7C796] border border-[#E7C796]/60'
                      : 'text-[#E7C796]/80 hover:text-[#E7C796] hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  + {mod.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Défiler vers la droite"
            onClick={() => slideSuiteBar('right')}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 bg-[#140F12] text-[#C8B9C1] transition-colors hover:border-[#E11D64]/60 hover:text-white cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-2 shrink-0 pl-1 border-l border-white/10">
            <button
              type="button"
              onClick={() => setShowAllModulesMenu((v) => !v)}
              className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                showAllModulesMenu
                  ? 'border-[#E11D64] bg-[#E11D64] text-white'
                  : 'border-[#E7C796]/40 bg-[#1B1418] text-[#E7C796] hover:bg-[#E7C796]/15'
              }`}
            >
              <LayoutGrid className="h-3 w-3" />
              <span className="hidden sm:inline">Vue Catégories (25)</span>
              <span className="sm:hidden">25</span>
              <ChevronDown className={`h-3 w-3 transition-transform ${showAllModulesMenu ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {showAllModulesMenu && (
          <div className="absolute left-0 right-0 top-full z-40 border-b border-white/12 bg-[#120E11]/98 backdrop-blur-lg shadow-2xl">
            <div className="mx-auto max-w-[1360px] px-4 lg:px-6 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {SUITE_CATEGORIES.map((cat) => (
                <div key={cat.title} className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E7C796] border-b border-white/8 pb-1.5">
                    {cat.title}
                  </p>
                  <div className="flex flex-col gap-1">
                    {cat.items
                      .filter((item) => item.id === 'admin' || !(builderConfig?.hiddenTabs || []).includes(item.id))
                      .map((item) => {
                        const active = item.id === 'readme' ? showReadMeBook : step === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setShowAllModulesMenu(false);
                              if (item.id === 'readme') {
                                setShowReadMeBook(true);
                              } else {
                                setStep(item.id as FunnelStep);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }
                            }}
                            className={`text-left rounded-md px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#E11D64] font-semibold text-white'
                                : 'text-[#C8B9C1] hover:bg-white/6 hover:text-white'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1360px] px-4 lg:px-6 pt-8 pb-24 lg:pt-10">
        <ErrorBoundary resetKey={step}>
          <Suspense
            fallback={
              <div className="flex flex-col items-center justify-center py-24 gap-3 text-xs text-[#A896A0]">
                <Loader2 className="h-6 w-6 animate-spin text-[#E11D64]" />
                <span>Chargement du module HIDERN V1...</span>
              </div>
            }
          >
        {step === 'category' && (
          <StepCategorySelection
            project={project}
            onSelectCategory={(profile: BusinessCategoryProfile) => {
              const nicheMap: Record<string, ProductBrief['niche']> = {
                beauty: 'beaute',
                model: 'mode',
                food: 'food',
                ecommerce: 'mode',
                streamer: 'tech',
                marketer: 'service',
                realestate: 'maison',
              };
              updateProject((p) => ({
                ...p,
                businessProfile: profile,
                format: profile.recommendedFormat || p.format,
                themeId: profile.recommendedTheme || p.themeId,
                brief: {
                  ...p.brief,
                  niche: nicheMap[profile.key] || 'service',
                  keySpec: profile.title,
                  keyPromise: profile.objective,
                },
                script: {
                  ...p.script,
                  hookTitle: profile.hookTemplates[0] || p.script.hookTitle,
                },
              }));
              setStep('copilot');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSkip={() => {
              setStep('copilot');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'copilot' && (
          <StepCopilotMaster
            project={project}
            selectedProvider={selectedProvider}
            publishRefreshKey={publishRefreshKey}
            onChangeProvider={setSelectedProvider}
            onApplyDirectives={handleApplyChatDirectives}
            onApplyAudioToEditor={(audioUrl) => {
              updateProject((p) => ({ ...p, audioSrc: audioUrl, includeAudio: true }));
              setStep('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={(target) => {
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'product' && (
          <StepProductBrief
            project={project}
            onChangeBrief={handleChangeBrief}
            onChangeLanguage={handleChangeLanguage}
            onRegenerateAndContinue={() => handleRegenerateScript(true)}
            onOpenApiStudio={() => {
              setStep('script');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'api' && (
          <StepApiIntegrations
            selectedProvider={selectedProvider}
            language={project.language}
            onChangeProvider={setSelectedProvider}
            onUseFileInEditor={handleUseWorkspaceFileInEditor}
          />
        )}

        {step === 'autopilot' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg border border-white/10 bg-[#140F12] p-1">
                <button
                  type="button"
                  onClick={() => setAutopilotView('canvas')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    autopilotView === 'canvas'
                      ? 'bg-[#E11D64] text-white'
                      : 'text-[#A896A0] hover:text-white'
                  }`}
                >
                  Studio Nodal (n8n) & Topic Queue
                </button>
                <button
                  type="button"
                  onClick={() => setAutopilotView('scheduler')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    autopilotView === 'scheduler'
                      ? 'bg-[#E11D64] text-white'
                      : 'text-[#A896A0] hover:text-white'
                  }`}
                >
                  Planificateur Calendrier
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep('api');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-xs font-medium text-[#E7C796] hover:underline cursor-pointer"
              >
                Voir les 12 dossiers générés (01_images → 12_imports_pc) →
              </button>
            </div>

            {autopilotView === 'canvas' ? (
              <N8nWorkflowStudio
                project={project}
                selectedProvider={selectedProvider}
                onLoadWorkflowRunToEditor={handleLoadWorkflowRunToEditor}
              />
            ) : (
              <StepAutopilot
                project={project}
                selectedProvider={selectedProvider}
                onChangeProvider={setSelectedProvider}
                onLoadAutopilotOutput={handleLoadAutopilotOutput}
              />
            )}
          </div>
        )}

        {step === 'script' && (
          <StepVideoScripts
            project={project}
            selectedProvider={selectedProvider}
            onChangeLanguage={handleChangeLanguage}
            onChangeScript={handleChangeScript}
            onChangeBenefit={handleChangeBenefit}
            onResetScriptFromBrief={() => handleRegenerateScript(false)}
            onApplyScriptToEditor={(nextScript, topicFallback) => {
              updateProject((p) => {
                const productName = p.brief.productName.trim() || (topicFallback || '').trim();
                const nextName =
                  p.brief.brandName.trim() || productName
                    ? [p.brief.brandName.trim(), productName].filter(Boolean).join(' · ')
                    : p.name;
                return {
                  ...p,
                  name: nextName,
                  brief: { ...p.brief, productName },
                  script: nextScript,
                };
              });
              setStep('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onApplyAudioToEditor={(audioDataUrl) => {
              updateProject((p) => ({ ...p, audioSrc: audioDataUrl, includeAudio: true }));
              setStep('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToEditor={() => {
              setStep('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onGoToBrief={() => {
              setStep('product');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'pro-editor' && (
          <div>
            <StepProEditor
              project={project}
              onChangeFormat={(fmt) => updateProject((p) => ({ ...p, format: fmt }))}
              onGoToPublish={() => {
                setStep('publish');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
            <VideoWorkflowStrip
              project={project}
              editorMode="pro-editor"
              selectedProvider={selectedProvider}
              hasExported={Boolean(exportStatus.lastUrl)}
              onNavigate={(target) => {
                setStep(target);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onTriggerExport={handleHeaderExport}
              onLoadWorkflowRunToEditor={handleLoadWorkflowRunToEditor}
            />
          </div>
        )}

        {step === 'studio' && (
          <div>
            {/* Studio Header + Direct Add-Anything Media Toolbar */}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#E7C796] mb-1.5">
                  HIDERN V1 — AI Video, Streaming &amp; Business Studio · Génération &amp; Édition Vidéo Sans Limite (HD / 1080p / 4K · Usine en Lot)
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-tight text-balance">
                  Studio de création & montage illimité
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep('pro-editor');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#C81757] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Film className="h-4 w-4" />
                  <span>Ouvrir Éditeur Pro (FilmCraft-Lite)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('publish');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E7C796]/45 bg-[#1A1317] px-4 text-xs sm:text-sm font-semibold text-[#E7C796] transition-colors hover:bg-[#E7C796]/10 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Publier partout</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Prominent Universal Add-Media Dock (+ Vidéo, + Images, + Audio, + Logo, + IA) */}
            <div className="mb-6 flex flex-wrap items-center gap-2.5 rounded-xl bg-[#140F12] border border-white/8 p-3.5">
              <span className="text-xs font-semibold text-[#A896A0] px-1 mr-1">
                Ajouter au montage :
              </span>

              <button
                type="button"
                onClick={() => setShowAiAutoDirector(true)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-[#E11D64] via-purple-600 to-[#E7C796] px-4 text-xs font-bold text-white transition-all hover:brightness-110 shadow-lg shadow-[#E11D64]/25 ring-1 ring-white/20 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4 text-[#E7C796] animate-pulse" />
                <span>🎬 Grand Réalisateur &amp; Scénariste IA (Tous Outils)</span>
              </button>

              <button
                type="button"
                onClick={() => quickVideoInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
              >
                <Film className="h-3.5 w-3.5" />
                <span>+ Vidéo</span>
              </button>

              <button
                type="button"
                onClick={() => quickImagesInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/14 bg-[#1D161A] px-3.5 text-xs font-semibold text-white transition-colors hover:border-[#E11D64]/60 cursor-pointer whitespace-nowrap"
              >
                <ImagePlus className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>+ Images</span>
              </button>

              <button
                type="button"
                onClick={() => quickAudioInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/14 bg-[#1D161A] px-3.5 text-xs font-semibold text-white transition-colors hover:border-[#E11D64]/60 cursor-pointer whitespace-nowrap"
              >
                <Music className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>+ Audio / Musique</span>
              </button>

              <button
                type="button"
                onClick={() => quickLogoInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/14 bg-[#1D161A] px-3.5 text-xs font-semibold text-white transition-colors hover:border-[#E11D64]/60 cursor-pointer whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>+ Logo</span>
              </button>

              <button
                type="button"
                onClick={() => setStep('script')}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E7C796]/40 bg-[#1A1417] px-3.5 text-xs font-semibold text-[#E7C796] transition-colors hover:bg-[#E7C796]/10 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>+ Scripts & Voix-off IA</span>
              </button>

              <button
                type="button"
                onClick={() => setStep('product')}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-[#1B1418] px-3.5 text-xs font-medium text-[#C8B9C1] transition-colors hover:text-white cursor-pointer whitespace-nowrap"
              >
                <span>Brief Produit</span>
              </button>
            </div>

            {/* AGENT SPÉCIALISTE EN GÉNÉRATION ET MONTAGE VIDÉO */}
            <VideoDirectorAgentPanel
              project={project}
              onUpdateProject={(patch) => updateProject((p) => ({ ...p, ...patch }))}
              onOpenProEditor={() => setStep('pro-editor')}
              onOpenFullDirectorModal={() => setShowAiAutoDirector(true)}
              onRenderedMp4Ready={setLatestRenderedMp4}
            />

            {/* Social Resolution & Safe Zones Bar (1-click platform sizing) */}
            <div className="mb-5">
              <SocialResolutionBar
                format={project.format}
                onChangeFormat={(fmt) => updateProject((p) => ({ ...p, format: fmt }))}
                showSafeZones={showStudioSafeZones}
                onToggleSafeZones={() => setShowStudioSafeZones((v) => !v)}
              />
            </div>

            {/* 2-Column Studio Stage & Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 relative">
                <VideoStage
                  ref={stageRef}
                  project={project}
                  onToggleAudio={() =>
                    updateProject((p) => ({ ...p, includeAudio: !p.includeAudio }))
                  }
                  onExportStateChange={setExportStatus}
                  onUpdateScript={(sc) => updateProject((p) => ({ ...p, script: sc }))}
                  showSafeZones={showStudioSafeZones}
                  onToggleSafeZones={() => setShowStudioSafeZones((v) => !v)}
                  latestRenderedMp4={latestRenderedMp4}
                  onSelectMp4={(mp4) => {
                    setLatestRenderedMp4(mp4);
                    updateProject((p) => ({ ...p, videoSrc: mp4.url }));
                  }}
                />
              </div>

              <aside className="lg:col-span-5 rounded-xl bg-[#140F12] border border-white/8 p-6">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0D0B0E] border border-white/6 mb-6">
                  <button
                    type="button"
                    onClick={() => setInspectorTab('style')}
                    className={`inline-flex items-center justify-center gap-2 rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      inspectorTab === 'style'
                        ? 'bg-[#251C21] text-white'
                        : 'text-[#A896A0] hover:text-white'
                    }`}
                  >
                    <Sliders className="h-3.5 w-3.5" />
                    <span>Format & Style</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('copy')}
                    className={`inline-flex items-center justify-center gap-2 rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      inspectorTab === 'copy'
                        ? 'bg-[#251C21] text-white'
                        : 'text-[#A896A0] hover:text-white'
                    }`}
                  >
                    <Type className="h-3.5 w-3.5" />
                    <span>Textes & Prix</span>
                  </button>
                </div>

                {inspectorTab === 'style' ? (
                  <div className="space-y-6">
                    <div>
                      <label className="block text-xs font-semibold text-white mb-2.5">
                        Format multi-plateformes
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(Object.keys(FORMAT_SPECS) as AdFormat[]).map((fmt) => {
                          const spec = FORMAT_SPECS[fmt];
                          const active = project.format === fmt;
                          return (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => updateProject((p) => ({ ...p, format: fmt }))}
                              className={`flex flex-col items-start rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                                  : 'border-white/8 bg-[#1B1418] text-[#B7A6AF] hover:border-white/20 hover:text-white'
                              }`}
                            >
                              <span className="text-sm font-bold tabular-nums">{spec.label}</span>
                              <span className="mt-0.5 text-[11px] text-[#A896A0] truncate w-full">
                                {spec.platforms}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-white/8 pt-5 space-y-3">
                      <label className="block text-xs font-semibold text-white">
                        Durée & rythme (Sans limite)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'fast', label: 'Rapide · 15,2s', sub: 'TikTok & Reels' },
                            { id: 'full', label: 'Complet · 20,2s', sub: 'Meta & YouTube' },
                            { id: 'extended', label: 'Long · 30,0s', sub: 'Pub détaillée' },
                            { id: 'custom', label: 'Illimité (Libre)', sub: 'Durée sur mesure' },
                          ] as { id: AdPacing; label: string; sub: string }[]
                        ).map((opt) => {
                          const active = project.pacing === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateProject((p) => ({
                                  ...p,
                                  pacing: opt.id,
                                  customDurationSec:
                                    opt.id === 'custom' ? p.customDurationSec || 45 : p.customDurationSec,
                                }))
                              }
                              className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                                  : 'border-white/8 bg-[#1B1418] text-[#B7A6AF] hover:border-white/20 hover:text-white'
                              }`}
                            >
                              <span className="text-xs font-semibold tabular-nums">{opt.label}</span>
                              <span className="mt-0.5 text-[10px] text-[#A896A0]">{opt.sub}</span>
                            </button>
                          );
                        })}
                      </div>

                      {project.pacing === 'custom' && (
                        <div className="flex items-center gap-2 rounded-lg border border-[#E7C796]/35 bg-[#0D0B0E] px-3 py-2">
                          <label htmlFor="custom-dur-sec" className="text-xs text-[#E7C796] whitespace-nowrap">
                            Durée (secondes) :
                          </label>
                          <input
                            id="custom-dur-sec"
                            type="number"
                            min={3}
                            step={1}
                            value={project.customDurationSec || 45}
                            onChange={(e) => {
                              const val = Math.max(3, Number(e.target.value) || 15);
                              updateProject((p) => ({ ...p, customDurationSec: val }));
                            }}
                            className="h-8 w-24 rounded-md border border-white/12 bg-[#140F12] px-2 text-xs font-bold text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                          />
                          <span className="text-[11px] text-[#9B8992]">Aucune limite max</span>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-white/8 pt-5">
                      <label className="block text-xs font-semibold text-white mb-2">
                        Qualité d’exportation vidéo
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: '720p', label: '720p HD', sub: 'Rapide' },
                            { id: '1080p', label: '1080p FHD', sub: 'Standard Pro' },
                            { id: '4k', label: '4K UHD', sub: 'Ultra Net' },
                          ] as { id: VideoExportQuality; label: string; sub: string }[]
                        ).map((q) => {
                          const active = (project.exportQuality || '1080p') === q.id;
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => updateProject((p) => ({ ...p, exportQuality: q.id }))}
                              className={`flex flex-col items-center rounded-lg border px-2 py-2 text-center transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                                  : 'border-white/8 bg-[#1B1418] text-[#B7A6AF] hover:border-white/20 hover:text-white'
                              }`}
                            >
                              <span className="text-xs font-bold">{q.label}</span>
                              <span className="text-[10px] text-[#A896A0]">{q.sub}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-white/8 pt-5">
                      <label className="block text-xs font-semibold text-white mb-2.5">
                        Direction artistique
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(Object.keys(AD_THEMES) as AdThemeId[]).map((id) => {
                          const t = AD_THEMES[id];
                          const active = project.themeId === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => updateProject((p) => ({ ...p, themeId: id }))}
                              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                                  : 'border-white/8 bg-[#1B1418] text-[#B7A6AF] hover:border-white/20 hover:text-white'
                              }`}
                            >
                              <span
                                className="h-4 w-4 shrink-0 rounded-full border border-white/25"
                                style={{
                                  background: `linear-gradient(135deg, ${t.bg} 40%, ${t.accent} 100%)`,
                                }}
                              />
                              <span className="text-xs font-medium truncate">{t.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-white/8 pt-5">
                      <label className="block text-xs font-semibold text-white mb-2.5">
                        Voix-Off &amp; Musique FFmpeg (Synchronisé)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="block text-[10px] text-[#A896A0] mb-1">Moteur Voix-Off</span>
                          <select
                            value={project.includeAudio ? project.voiceEngine || 'elevenlabs' : 'none'}
                            onChange={(e) => {
                              const val = e.target.value as 'elevenlabs' | 'aistudio' | 'none';
                              updateProject((p) =>
                                val === 'none'
                                  ? { ...p, includeAudio: false }
                                  : { ...p, includeAudio: true, voiceEngine: val }
                              );
                            }}
                            className="h-9 w-full rounded-lg border border-white/10 bg-[#1B1418] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                          >
                            <option value="elevenlabs">ElevenLabs (+ Fallback)</option>
                            <option value="aistudio">AI Studio TTS Gratuit</option>
                            <option value="none">Sans voix-off</option>
                          </select>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#A896A0] mb-1">Ambiance Musique</span>
                          <select
                            value={project.musicMode || 'luxury'}
                            onChange={(e) =>
                              updateProject((p) => ({
                                ...p,
                                musicMode: e.target.value as 'none' | 'luxury' | 'energetic' | 'ambient',
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-white/10 bg-[#1B1418] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                          >
                            <option value="luxury">Luxe Studio</option>
                            <option value="energetic">Énergique Ads</option>
                            <option value="ambient">Ambiance Douce</option>
                            <option value="none">Aucune musique</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-white/8 pt-5 space-y-3">
                      <button
                        type="button"
                        onClick={() => stageRef.current?.startExport()}
                        disabled={exportStatus.exporting || batchRunning}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
                      >
                        {exportStatus.exporting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="tabular-nums">
                              Export en cours ({exportStatus.progress}%)...
                            </span>
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4" />
                            <span>
                              Exporter la vidéo ({project.format} · {(project.exportQuality || '1080p').toUpperCase()} ·{' '}
                              {getTotalDuration(project.pacing, project.customDurationSec).toFixed(1)}s)
                            </span>
                          </>
                        )}
                      </button>

                      {latestRenderedMp4?.url && (
                        <a
                          href={latestRenderedMp4.url}
                          download={latestRenderedMp4.filename}
                          className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-4 text-xs font-bold text-emerald-300 transition-colors hover:bg-emerald-500/25"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>
                            Télécharger MP4 FFmpeg Vérifié ({latestRenderedMp4.filename}
                            {latestRenderedMp4.sizeBytes
                              ? ` · ${Math.round(latestRenderedMp4.sizeBytes / 1024)} Ko`
                              : ''}
                            )
                          </span>
                        </a>
                      )}

                      {/* Unlimited Batch Video Factory */}
                      <div className="rounded-lg border border-[#E7C796]/30 bg-[#0D0B0E] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Layers className="h-3.5 w-3.5 text-[#E7C796]" />
                            <span className="text-xs font-bold text-white">
                              Usine Vidéo en Lot (Illimité)
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-[#E7C796]">
                            Auto → 06_exports/
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={batchCountInput}
                            onChange={(e) => setBatchCountInput(Math.max(1, Number(e.target.value) || 1))}
                            aria-label="Nombre de vidéos à générer"
                            className="h-9 w-16 rounded-md border border-white/12 bg-[#140F12] px-2 text-center text-xs font-bold text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                          />
                          {!batchRunning ? (
                            <button
                              type="button"
                              onClick={() => void handleStartUnlimitedBatchFactory()}
                              disabled={generatingBatch || exportStatus.exporting}
                              className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 disabled:opacity-50 cursor-pointer"
                            >
                              {generatingBatch ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="h-3.5 w-3.5" />
                              )}
                              <span>Générer & Exporter {batchCountInput} vidéos</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                batchCancelRef.current = true;
                                setBatchRunning(false);
                              }}
                              className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                            >
                              <Square className="h-3 w-3" />
                              <span>
                                Arrêter ({batchCompletedCount}/{batchQueue.length})
                              </span>
                            </button>
                          )}
                        </div>

                        {(batchRunning || batchCompletedCount > 0) && (
                          <p className="text-[11px] text-emerald-400 tabular-nums">
                            {batchRunning
                              ? `Rendu automatique vidéo ${Math.min(batchIndex + 1, batchQueue.length)}/${batchQueue.length} en cours...`
                              : `${batchCompletedCount} vidéo(s) exportée(s) et archivée(s) dans 06_exports/ !`}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="quick-brand" className="block text-xs font-semibold text-white mb-1.5">
                          Marque
                        </label>
                        <input
                          id="quick-brand"
                          type="text"
                          value={project.brief.brandName}
                          onChange={(e) => handleChangeBrief({ brandName: e.target.value })}
                          placeholder="Votre marque"
                          className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white focus:border-[#E11D64] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="quick-hero-price" className="block text-xs font-semibold text-white mb-1.5">
                          Prix principal
                        </label>
                        <input
                          id="quick-hero-price"
                          type="text"
                          value={project.brief.heroPrice}
                          onChange={(e) => handleChangeBrief({ heroPrice: e.target.value })}
                          placeholder="Ex : 299 DH"
                          className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm font-semibold text-[#E7C796] tabular-nums focus:border-[#E11D64] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="quick-contact" className="block text-xs font-semibold text-white mb-1.5">
                        WhatsApp / Lien de commande
                      </label>
                      <input
                        id="quick-contact"
                        type="text"
                        value={project.brief.contactValue}
                        onChange={(e) => handleChangeBrief({ contactValue: e.target.value })}
                        placeholder="06 XX XX XX XX ou lien boutique"
                        className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="quick-hook" className="block text-xs font-semibold text-white mb-1.5">
                        Texte d’accroche (Scène 1)
                      </label>
                      <input
                        id="quick-hook"
                        type="text"
                        dir="auto"
                        value={project.script.hookTitle}
                        onChange={(e) => handleChangeScript({ hookTitle: e.target.value })}
                        placeholder="Votre accroche principale"
                        className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="quick-offer-lbl" className="block text-xs font-semibold text-white mb-1.5">
                        Détail offre principale
                      </label>
                      <input
                        id="quick-offer-lbl"
                        type="text"
                        dir="auto"
                        value={project.brief.heroOfferLabel}
                        onChange={(e) => handleChangeBrief({ heroOfferLabel: e.target.value })}
                        placeholder="Ex : Pack 2 pièces · Livraison offerte"
                        className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="quick-cta" className="block text-xs font-semibold text-white mb-1.5">
                        Appel à l’action final
                      </label>
                      <input
                        id="quick-cta"
                        type="text"
                        dir="auto"
                        value={project.script.ctaHeading}
                        onChange={(e) => handleChangeScript({ ctaHeading: e.target.value })}
                        placeholder="Ex : Commandez maintenant"
                        className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep('script')}
                      className="w-full h-10 rounded-lg border border-white/12 bg-[#1B1418] text-xs font-semibold text-[#E7C796] hover:border-[#E7C796]/50 cursor-pointer"
                    >
                      Ouvrir l’éditeur complet des 5 séquences
                    </button>
                  </div>
                )}
              </aside>
            </div>

            {/* Universal Media Library Panel */}
            <MediaManagerPanel
              project={project}
              onUploadVideo={(url) => updateProject((p) => ({ ...p, videoSrc: url }))}
              onUploadAudio={(url) =>
                updateProject((p) => ({ ...p, audioSrc: url, includeAudio: Boolean(url) || p.includeAudio }))
              }
              onUploadLogo={(url) => updateProject((p) => ({ ...p, logoSrc: url }))}
              onAddVariants={(added) =>
                updateProject((p) => ({
                  ...p,
                  variants: [...p.variants, ...added],
                  heroVariantId: p.heroVariantId || added[0]?.id || '',
                }))
              }
              onToggleVariant={(id) =>
                updateProject((p) => ({
                  ...p,
                  variants: p.variants.map((v) =>
                    v.id === id ? { ...v, included: !v.included } : v
                  ),
                }))
              }
              onRenameVariant={(id, label) =>
                updateProject((p) => ({
                  ...p,
                  variants: p.variants.map((v) => (v.id === id ? { ...v, label } : v)),
                }))
              }
              onRemoveVariant={(id) =>
                updateProject((p) => {
                  const next = p.variants.filter((v) => v.id !== id);
                  return {
                    ...p,
                    variants: next,
                    heroVariantId:
                      p.heroVariantId === id ? next[0]?.id || '' : p.heroVariantId,
                  };
                })
              }
              onSetHeroVariant={(id) => {
                updateProject((p) => ({ ...p, heroVariantId: id }));
                const benStart = project.pacing === 'fast' ? 9.0 : 12.1;
                stageRef.current?.jumpToTime(benStart);
              }}
              onPreviewVariant={handlePreviewVariant}
            />

            {/* Live Active Video Workflow Pipeline right beneath Video Editor */}
            <VideoWorkflowStrip
              project={project}
              editorMode="studio"
              selectedProvider={selectedProvider}
              hasExported={Boolean(exportStatus.lastUrl)}
              onNavigate={(target) => {
                setStep(target);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onTriggerExport={() => stageRef.current?.startExport()}
              onLoadWorkflowRunToEditor={handleLoadWorkflowRunToEditor}
            />

            {/* Embedded Full Master Suite Dock directly underneath the Video Editor */}
            <section className="mt-10 pt-8 border-t border-white/10 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[#E7C796] mb-1">
                    Suite Master Intégrée sous l’Éditeur · Tout piloter sans quitter le montage vidéo
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                    Poste de Commande Complet (Agent, Scripts, n8n, Publier, API & Réseaux)
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#140F12] border border-white/8 rounded-lg">
                  {(
                    [
                      { id: 'executive', label: 'Agent Copilote Exécutif', icon: Bot },
                      { id: 'scripts', label: 'Scripts & Clonage', icon: FileText },
                      { id: 'workflows', label: 'Workflows (n8n)', icon: Workflow },
                      { id: 'publish', label: 'Publier & Planificateur', icon: Send },
                      { id: 'api', label: 'API, Réseaux & Dossiers', icon: Cpu },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = editorDockTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setEditorDockTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#E11D64] text-white'
                            : 'text-[#B7A6AF] hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {editorDockTab === 'executive' && (
                <AiActionChatbot
                  variant="embedded"
                  project={project}
                  selectedProvider={selectedProvider}
                  onApplyDirectives={handleApplyChatDirectives}
                />
              )}

              {editorDockTab === 'scripts' && (
                <StepVideoScripts
                  project={project}
                  selectedProvider={selectedProvider}
                  onChangeLanguage={handleChangeLanguage}
                  onChangeScript={handleChangeScript}
                  onChangeBenefit={handleChangeBenefit}
                  onResetScriptFromBrief={() => handleRegenerateScript(false)}
                  onApplyScriptToEditor={(nextScript, topicFallback) => {
                    updateProject((p) => {
                      const productName = p.brief.productName.trim() || (topicFallback || '').trim();
                      const nextName =
                        p.brief.brandName.trim() || productName
                          ? [p.brief.brandName.trim(), productName].filter(Boolean).join(' · ')
                          : p.name;
                      return {
                        ...p,
                        name: nextName,
                        brief: { ...p.brief, productName },
                        script: nextScript,
                      };
                    });
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onApplyAudioToEditor={(audioDataUrl) => {
                    updateProject((p) => ({ ...p, audioSrc: audioDataUrl, includeAudio: true }));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onGoToEditor={() => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onGoToBrief={() => {
                    setStep('product');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {editorDockTab === 'workflows' && (
                <N8nWorkflowStudio
                  project={project}
                  selectedProvider={selectedProvider}
                  onLoadWorkflowRunToEditor={handleLoadWorkflowRunToEditor}
                />
              )}

              {editorDockTab === 'publish' && (
                <StepPublishHub
                  project={project}
                  selectedProvider={selectedProvider}
                  exportStatus={exportStatus}
                  publishRefreshKey={publishRefreshKey}
                  onJumpToStudioWithFormat={(fmt, autoExport) => {
                    updateProject((p) => ({ ...p, format: fmt }));
                    if (autoExport) setPendingAutoExport(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onBackToStudio={() => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {editorDockTab === 'api' && (
                <StepApiIntegrations
                  selectedProvider={selectedProvider}
                  language={project.language}
                  onChangeProvider={setSelectedProvider}
                  onUseFileInEditor={handleUseWorkspaceFileInEditor}
                />
              )}
            </section>
          </div>
        )}

        {step === 'publish' && (
          <StepPublishHub
            project={project}
            selectedProvider={selectedProvider}
            exportStatus={exportStatus}
            publishRefreshKey={publishRefreshKey}
            onJumpToStudioWithFormat={(fmt, autoExport) => {
              updateProject((p) => ({ ...p, format: fmt }));
              setStep('studio');
              if (autoExport) setPendingAutoExport(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToStudio={() => {
              setStep('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'office' && <OfficeHubModule project={project} />}

        {step === 'crm' && <CRMModule project={project} />}

        {step === 'streaming' && (
          <StreamingRecordingStudio
            onSendRecordingToEditor={(videoUrl, target) => {
              updateProject((p) => ({ ...p, videoSrc: videoUrl }));
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSendAudioToEditor={(audioUrl) => {
              updateProject((p) => ({ ...p, audioSrc: audioUrl, includeAudio: true }));
              setStep('studio');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={(target) => {
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'agents' && <AgentsModule project={project} />}

        {step === 'skills' && <SkillsModule />}

        {step === 'workflows-app' && (
          <AppWorkflowsHub
            project={project}
            selectedProvider={selectedProvider}
            onNavigate={(target) => {
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLoadWorkflowRunToEditor={handleLoadWorkflowRunToEditor}
          />
        )}

        {step === 'automation' && (
          <AutomationModule
            project={project}
            onNavigate={(target) => {
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'pc-access' && (
          <PcAccessModule onUseFileInEditor={handleUseWorkspaceFileInEditor} />
        )}

        {step === 'call-center' && <CallCenterModule project={project} />}

        {step === 'websites' && <WebsitesModule />}

        {step === 'business' && (
          <BusinessOsModule
            onActivateBusinessInApp={(biz) => {
              updateProject((p) => ({
                ...p,
                name: biz.name,
                brief: {
                  ...p.brief,
                  brandName: biz.name,
                  productName: biz.offer || p.brief.productName,
                  heroPrice: biz.pricing || p.brief.heroPrice,
                  targetAudience: biz.targetAudience || p.brief.targetAudience,
                  keySpec: biz.sector || p.brief.keySpec,
                  contactValue: biz.websiteUrl || p.brief.contactValue,
                },
              }));
            }}
          />
        )}

        {step === 'dev-studio' && (
          <DevStudioModule
            onBuilderConfigChange={setBuilderConfig}
            onOpenCustomModule={(moduleId) => {
              setActiveCustomModuleId(moduleId);
              setStep('custom-module');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenBackendAdmin={() => {
              setStep('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'admin' && (
          <BackendAdminModule
            builderConfig={builderConfig}
            onBuilderConfigChange={setBuilderConfig}
            onOpenCustomModule={(moduleId) => {
              setActiveCustomModuleId(moduleId);
              setStep('custom-module');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'custom-module' &&
          builderConfig &&
          (() => {
            const activeMod =
              builderConfig.customModules.find((m) => m.id === activeCustomModuleId) ||
              builderConfig.customModules[0];
            return activeMod ? (
              <CustomBuilderModuleView
                module={activeMod}
                builderConfig={builderConfig}
                project={project}
                selectedProvider={selectedProvider}
                onBuilderConfigChange={setBuilderConfig}
                onOpenBuilderAdmin={() => {
                  setStep('admin');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ) : (
              <div className="py-16 text-center text-xs text-[#A896A0]">
                Module introuvable. Ouvrez Backend Admin pour en créer un.
              </div>
            );
          })()}

        {step === 'settings' && (
          <SettingsModule
            project={project}
            onChangeLanguage={handleChangeLanguage}
            onNavigate={(target) => {
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRestoreProject={(restored) => {
              setProjects((prev) => [restored, ...prev.filter((p) => p.id !== restored.id)]);
              setActiveProjectId(restored.id);
            }}
          />
        )}

        {step === 'hr' && (
          <HumanResourcesModule
            onNavigate={(target) => {
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'clickup' && <ClickUpCloneModule />}

        {step === 'ml-brain' && (
          <PersonalMlBrainModule
            onNavigate={(target) => {
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'account' && <AccountSyncModule project={project} />}

        {step === 'gaming' && (
          <GamingModule
            project={project}
            onNavigate={(target) => {
              setStep(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'android-bridge' && (
          <AndroidPhoneEmulatorModule
            brief={project.brief}
            onOpenStep={(target) => {
              setStep(target as FunnelStep);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'finance-trading' && <FinanceTradingModule />}

        {step === 'studio-3d' && <Studio3DModule brief={project.brief} />}
        {step === 'pod' && <PodEmpireModule brief={project.brief} />}

        {step === 'media-buying' && (
          <MediaBuyingMarketIntelModule
            brief={project.brief}
            onStatus={(msg) => setProjectSaveNotice(msg)}
          />
        )}

        {step === 'wa-sender-maps' && (
          <WaSenderGoogleMapsModule
            brief={project.brief}
            onStatus={(msg) => setProjectSaveNotice(msg)}
          />
        )}
          </Suspense>
        </ErrorBoundary>
      </main>

      <footer className="border-t border-white/8 py-6 mt-8">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 lg:px-6 md:pr-56 text-xs text-[#8F7D86]">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/hidern_v1_logo_1797012834306.jpg"
              alt="Logo HIDERN V1"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg object-cover border border-[#E7C796]/35 shrink-0"
            />
            <div className="flex flex-col">
              <span className="font-display text-sm font-semibold tracking-wider text-white">
                {builderConfig?.appName || 'HIDERN V1'}
              </span>
              <span className="text-[11px] text-[#E7C796]">
                AI Video, Streaming &amp; Business Studio
              </span>
            </div>
          </div>
          <span className="leading-relaxed">
            {builderConfig?.tagline ||
              'Vidéos Illimitées 4K · Media Buying IA · WA Sender & Google Maps · Finance & Trading · Studio 3D · Web · EXE · APK'}
          </span>
        </div>
      </footer>

      <AiActionChatbot
        project={project}
        selectedProvider={selectedProvider}
        onApplyDirectives={handleApplyChatDirectives}
        externalOpen={executiveOpen}
        onExternalOpenChange={setExecutiveOpen}
      />

      <AppDistributionModal
        open={showDistributionModal}
        onClose={() => setShowDistributionModal(false)}
      />

      <AiAutoDirectorModal
        isOpen={showAiAutoDirector}
        onClose={() => setShowAiAutoDirector(false)}
        project={project}
        onApplyToProject={(updatedPatch, triggerExportNow, openProEditor) => {
          updateProject((prev) => ({
            ...prev,
            ...updatedPatch,
          }));
          if (triggerExportNow) {
            stageRef.current?.startExport();
          }
          if (openProEditor) {
            setStep('pro-editor');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
      />
      <Suspense fallback={null}>
        <HeaderAccountLoginModal
          open={showHeaderLoginModal}
          onClose={() => setShowHeaderLoginModal(false)}
          activeSession={activeUserSession}
          onSessionChanged={setActiveUserSession}
          projects={projects}
          activeProjectId={activeProjectId}
          currentStep={step}
          onRestoreWorkspace={({ projects: restoredProjects, activeProjectId: restoredActiveId, activeStep }) => {
            if (Array.isArray(restoredProjects) && restoredProjects.length > 0) {
              setProjects(restoredProjects);
              setActiveProjectId(restoredActiveId || restoredProjects[0].id);
            }
            if (activeStep) {
              setStep(activeStep);
            }
          }}
          onStatus={(msg) => setProjectSaveNotice(msg)}
        />
        <PcOneClickInstallerModal
          isOpen={showPcInstallerModal}
          onClose={() => setShowPcInstallerModal(false)}
        />
        <ReadMeBookModal
          open={showReadMeBook}
          onClose={() => setShowReadMeBook(false)}
        />
      </Suspense>
      <OfflineIndicator />
    </div>
  );
}
