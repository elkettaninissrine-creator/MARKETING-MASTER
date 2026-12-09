import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Cpu,
  Download,
  FileText,
  Film,
  FolderPlus,
  ImagePlus,
  Laptop,
  Layers,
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
  FreeProviderId,
  generateFiveScripts,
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
  CampaignProject,
  FunnelStep,
  MediaVariant,
  ProductBrief,
  VideoExportQuality,
} from './types/campaign';
import { StepProductBrief } from './components/StepProductBrief';
import { StepApiIntegrations } from './components/StepApiIntegrations';
import { StepVideoScripts } from './components/StepVideoScripts';
import { N8nWorkflowStudio } from './components/N8nWorkflowStudio';
import { StepAutopilot } from './components/StepAutopilot';
import { ExportStatus, VideoStage, VideoStageHandle } from './components/VideoStage';
import { MediaManagerPanel } from './components/MediaManagerPanel';
import { StepPublishHub } from './components/StepPublishHub';
import { StepCopilotMaster } from './components/StepCopilotMaster';
import { AiActionChatbot } from './components/AiActionChatbot';
import { StepProEditor } from './components/StepProEditor';
import {
  AppDistributionModal,
  OfflineIndicator,
  PWAInstallButton,
} from './components/AppDistributionModal';

// Fresh storage key so the app opens 100% blank with zero pre-filled product campaigns
const STORAGE_KEY = 'adflow_master_blank_v2';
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
  { id: 'copilot', label: '1. Copilote' },
  { id: 'script', label: '2. Scripts' },
  { id: 'studio', label: '3. Éditeur' },
  { id: 'pro-editor', label: '4. Éditeur Pro' },
  { id: 'autopilot', label: '5. Workflows' },
  { id: 'publish', label: '6. Publier' },
  { id: 'api', label: '7. API & Dossiers' },
];

export default function App() {
  const stageRef = useRef<VideoStageHandle | null>(null);
  const quickVideoInputRef = useRef<HTMLInputElement | null>(null);
  const quickImagesInputRef = useRef<HTMLInputElement | null>(null);
  const quickAudioInputRef = useRef<HTMLInputElement | null>(null);
  const quickLogoInputRef = useRef<HTMLInputElement | null>(null);

  const [projects, setProjects] = useState<CampaignProject[]>(loadInitialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(() => projects[0]?.id || '');
  const [step, setStep] = useState<FunnelStep>('copilot');
  const [autopilotView, setAutopilotView] = useState<'canvas' | 'scheduler'>('canvas');
  const [editorDockTab, setEditorDockTab] = useState<
    'executive' | 'scripts' | 'workflows' | 'publish' | 'api'
  >('executive');
  const [executiveOpen, setExecutiveOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<FreeProviderId>('auto');
  const [inspectorTab, setInspectorTab] = useState<'style' | 'copy'>('style');
  const [pendingAutoExport, setPendingAutoExport] = useState(false);
  const [publishRefreshKey, setPublishRefreshKey] = useState(0);
  const [showDistributionModal, setShowDistributionModal] = useState(false);
  const [exportStatus, setExportStatus] = useState<ExportStatus>({
    exporting: false,
    progress: 0,
    lastUrl: null,
    ext: 'webm',
  });
  const [savingProjectDisk, setSavingProjectDisk] = useState(false);
  const [projectSaveNotice, setProjectSaveNotice] = useState<string | null>(null);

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
    if (pendingAutoExport && step === 'studio') {
      const timer = setTimeout(() => {
        stageRef.current?.startExport();
        setPendingAutoExport(false);
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [pendingAutoExport, step]);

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
        filenamePrefix: `${project.name || 'BOSS4LIFE'}-lot-${batchIndex + 1}`,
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
        filename: project.name || 'Projet BOSS4LIFE',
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
        'Campagne Publicitaire BOSS4LIFE';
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
        format: artifacts.format || p.format,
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
    if (autoExportVideo) {
      setPendingAutoExport(true);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0D0B0E]/94 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setStep('studio')}
            className="font-display text-lg lg:text-xl font-bold tracking-[0.03em] text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            BOSS4LIFE AD MASTER V3.5
          </button>

          {/* Zone 2: Concise single-line funnel links */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-5 text-xs lg:text-sm font-medium">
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
                    <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#E11D64]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleHeaderExport}
              disabled={exportStatus.exporting}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#C81757] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {exportStatus.exporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="tabular-nums">Export {exportStatus.progress}%</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Exporter la vidéo</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Project Switcher & Mobile Funnel Navigation */}
      <div className="border-b border-white/6 bg-[#120E11]">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <label htmlFor="project-switcher" className="text-xs text-[#9B8992] whitespace-nowrap">
              Projet :
            </label>
            <select
              id="project-switcher"
              value={project.id}
              onChange={(e) => {
                setActiveProjectId(e.target.value);
                setExportStatus({ exporting: false, progress: 0, lastUrl: null, ext: 'webm' });
              }}
              className="h-9 max-w-[260px] rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white focus:border-[#E11D64] focus:outline-none truncate"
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
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1418] px-3 text-xs font-medium text-[#E7C796] transition-colors hover:border-[#E7C796]/50 cursor-pointer whitespace-nowrap"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>Nouveau projet vierge</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveProjectToWorkspace()}
              disabled={savingProjectDisk}
              title="Enregistrer le projet complet dans studio-workspace/08_projets/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3 text-xs font-medium text-emerald-300 transition-colors hover:border-emerald-400 cursor-pointer whitespace-nowrap"
            >
              {savingProjectDisk ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              <span>Sauver (08_projets)</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteCurrentProject}
              title={projects.length > 1 ? 'Supprimer ce projet' : 'Réinitialiser ce projet à vide'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/8 px-2.5 text-xs text-[#9B8992] hover:text-rose-400 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{projects.length > 1 ? 'Supprimer' : 'Vider'}</span>
            </button>

            {projectSaveNotice && (
              <span className="text-[11px] font-mono text-emerald-400">{projectSaveNotice}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 md:hidden overflow-x-auto">
            {FUNNEL_STEPS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStep(item.id)}
                className={`h-8 rounded-md px-2.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  step === item.id ? 'bg-[#E11D64] text-white' : 'bg-[#1B1418] text-[#B7A6AF]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setExecutiveOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E11D64]/50 bg-[#E11D64]/15 px-3 text-xs font-semibold text-white transition-colors hover:bg-[#E11D64] cursor-pointer whitespace-nowrap"
            >
              <Bot className="h-3.5 w-3.5 text-[#E7C796]" />
              <span>Agent Copilote Exécutif</span>
            </button>

            <PWAInstallButton compact />

            <button
              type="button"
              onClick={() => setShowDistributionModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white transition-colors hover:border-[#E7C796]/60 hover:text-[#E7C796] cursor-pointer whitespace-nowrap"
            >
              <Laptop className="h-3.5 w-3.5 text-[#E7C796]" />
              <span>Web · EXE · APK</span>
            </button>

            <div className="hidden lg:flex items-center gap-2.5 text-xs text-[#9B8992] pl-1">
              <span className="tabular-nums">{project.variants.length} img</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#E7C796]">{project.format}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1360px] px-6 py-8 lg:py-10">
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
          <StepProEditor
            project={project}
            onGoToPublish={() => {
              setStep('publish');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {step === 'studio' && (
          <div>
            {/* Studio Header + Direct Add-Anything Media Toolbar */}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#E7C796] mb-1.5">
                  BOSS4LIFE AD MASTER V3.5 · Génération & Édition Vidéo Sans Limite (HD / 1080p / 4K · Usine en Lot)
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

            {/* 2-Column Studio Stage & Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7">
                <VideoStage
                  ref={stageRef}
                  project={project}
                  onToggleAudio={() =>
                    updateProject((p) => ({ ...p, includeAudio: !p.includeAudio }))
                  }
                  onExportStateChange={setExportStatus}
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
                              Exporter ({project.format} · {project.exportQuality || '1080p'} ·{' '}
                              {getTotalDuration(project.pacing, project.customDurationSec).toFixed(1)}s)
                            </span>
                          </>
                        )}
                      </button>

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
      </main>

      <footer className="border-t border-white/8 py-8 mt-8">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#8F7D86]">
          <span className="font-display text-base font-semibold tracking-wider text-white">
            BOSS4LIFE AD MASTER V3.5
          </span>
          <span>
            Vidéos Illimitées 4K · 6 Agents Spécialistes · 12 Dossiers Auto-Créés · 10 Réseaux · Web · EXE · APK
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
      <OfflineIndicator />
    </div>
  );
}
