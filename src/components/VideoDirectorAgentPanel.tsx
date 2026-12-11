import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Download,
  Film,
  ImagePlus,
  Layers,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  Sparkles,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import { AD_THEMES, getTotalDuration } from '../data/presets';
import {
  fetchVideoPipelineHealthApi,
  fetchWorkspaceFiles,
  generateAiImageApi,
  generateAiVideoApi,
  generateAiVideoBatchApi,
  generateAiVoiceover,
  generateMultimodalStoryboardApi,
  GenerateAiVideoResponse,
  saveWorkspaceFile,
  VideoPipelineHealthResponse,
  WorkspaceFileEntry,
} from '../services/studioApi';
import { AdFormat, AdThemeId, CampaignProject, MediaVariant, VideoExportQuality } from '../types/campaign';
import { RenderedMp4Info } from './VideoStage';

interface VideoDirectorAgentPanelProps {
  project: CampaignProject;
  onUpdateProject: (patch: Partial<CampaignProject>) => void;
  onOpenProEditor?: () => void;
  onOpenFullDirectorModal?: () => void;
  onRenderedMp4Ready?: (mp4: RenderedMp4Info) => void;
}

const SWATCH_CYCLE = ['#E11D64', '#E7C796', '#2563EB', '#181417', '#9D6B3B', '#581629'];

const VIDEO_ENGINES = [
  { id: 'auto', label: 'Auto (ComfyUI 8188 → Pexels → Médias Locaux → FFmpeg)', tier: 'Cascade Garantie MP4' },
  { id: 'comfyui', label: 'ComfyUI Local (http://127.0.0.1:8188)', tier: 'Local GPU + Fallback' },
  { id: 'pexels', label: 'Pexels HD Stock Video (Téléchargement MP4 Réel)', tier: 'B-Roll HD + FFmpeg' },
  { id: 'local', label: 'Médias Locaux (E:\\MARKETING-MASTER\\modules\\video-ai-repos)', tier: 'Fichiers Disque + FFmpeg' },
  { id: 'ffmpeg', label: 'FFmpeg Studio Motion Direct (100% Local)', tier: 'Garanti Non-Vide' },
  { id: 'veo2', label: 'Veo 2 / Cascade Cinématique FFmpeg', tier: 'Cinématique' },
  { id: 'seedance', label: 'Seedance / Cascade Mouvement FFmpeg', tier: 'Fluide' },
];

const IMAGE_ENGINES = [
  { id: 'auto', label: 'Auto (Google Imagen 3 + Pollinations Flux.1)', tier: 'Gratuit / Sans Clé' },
  { id: 'flux', label: 'Pollinations Flux.1 (Instantané Sans Clé)', tier: 'Photoréaliste 8K' },
  { id: 'imagen', label: 'Google Imagen 3 (Vertex/AI Studio)', tier: 'Photorealistic Studio' },
];

const LLM_AGENT_BRAINS = [
  { id: 'hermes', label: 'Routeur Multi-LLM Auto (Anti-429 · Gemini / Groq / OpenRouter)', spec: 'Fallback Intelligent' },
  { id: 'gemini', label: 'Google Gemini Flash (Scripts & Storyboards)', spec: 'Multimodal' },
  { id: 'deepseek', label: 'DeepSeek / Qwen Local (Ollama)', spec: 'Précision Timeline' },
];

const VIRAL_PROMPT_PRESETS = [
  {
    title: 'Spot Commercial Photoréaliste (9:16)',
    prompt:
      'Spot publicitaire cinématique 9:16 avec hook visuel percutant, travelling fluide, éclairage studio sophistiqué et appel à l’action direct.',
  },
  {
    title: 'UGC & Témoignage Authentique',
    prompt:
      'Vidéo style UGC immersive, ton naturel et chaleureux, gros plan produit, rythme rapide et conversion directe.',
  },
  {
    title: 'Démo Produit Tech / SaaS (16:9)',
    prompt:
      'Présentation produit high-tech minimaliste, écrans épurés, zoom dynamique sur les fonctionnalités clés et finition premium.',
  },
  {
    title: 'Storytelling & Luxe (4:5)',
    prompt:
      'Récit cinématique haut de gamme, ambiance dorée et obsidienne, plans rapprochés élégants et narration captivante.',
  },
];

type PipelineStageKey = 'script' | 'media' | 'voice' | 'ffmpeg' | 'ffprobe';
type StageStatus = 'idle' | 'active' | 'done' | 'error';

const PIPELINE_STAGE_LABELS: Array<{ key: PipelineStageKey; label: string }> = [
  { key: 'script', label: '1. Script LLM' },
  { key: 'media', label: '2. Clips / ComfyUI / Pexels' },
  { key: 'voice', label: '3. Voix ElevenLabs' },
  { key: 'ffmpeg', label: '4. Assemblage FFmpeg' },
  { key: 'ffprobe', label: '5. Vérif ffprobe (>0o)' },
];

const INITIAL_STAGES: Record<PipelineStageKey, StageStatus> = {
  script: 'idle',
  media: 'idle',
  voice: 'idle',
  ffmpeg: 'idle',
  ffprobe: 'idle',
};

function isValidLocalOrHttpsAsset(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:video/')) return true;
  if (trimmed.startsWith('/studio-workspace/') || trimmed.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:') {
      const host = parsed.hostname.toLowerCase();
      return host === '127.0.0.1' || host === 'localhost';
    }
    return false;
  } catch {
    return false;
  }
}

function durationToPacingPatch(sec: number): Pick<CampaignProject, 'pacing' | 'customDurationSec'> {
  const clamped = Math.max(3, Math.min(120, Number(sec) || 16));
  if (Math.abs(clamped - 15.2) < 0.05) return { pacing: 'fast', customDurationSec: 15.2 };
  if (Math.abs(clamped - 20.2) < 0.05) return { pacing: 'full', customDurationSec: 20.2 };
  if (Math.abs(clamped - 30) < 0.05) return { pacing: 'extended', customDurationSec: 30 };
  return { pacing: 'custom', customDurationSec: Math.round(clamped) };
}

function VideoDirectorAgentPanelInner({
  project,
  onUpdateProject,
  onOpenProEditor,
  onOpenFullDirectorModal,
  onRenderedMp4Ready,
}: VideoDirectorAgentPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [userPrompt, setUserPrompt] = useState(
    project.brief.productName
      ? `Monte une vidéo publicitaire virale pour ${project.brief.productName} avec travelling dynamique, visuels haute résolution et voix-off captivante`
      : 'Monte une vidéo publicitaire virale 9:16 avec zoom dynamique, visuels studio haute résolution et voix-off captivante'
  );

  const [selectedLlm, setSelectedLlm] = useState('hermes');
  const [selectedVideoEngine, setSelectedVideoEngine] = useState('auto');
  const [selectedImageEngine, setSelectedImageEngine] = useState('auto');
  const [inputMode, setInputMode] = useState<'idea' | 'image' | 'video'>('idea');

  // SINGLE SOURCE OF TRUTH: derived directly from CampaignProject (bidirectionally synced with right panel!)
  const targetFormat: AdFormat = project.format || '9:16';
  const targetQuality: VideoExportQuality = (project.exportQuality || '1080p') as VideoExportQuality;
  const targetDuration: number = useMemo(
    () => getTotalDuration(project.pacing, project.customDurationSec),
    [project.pacing, project.customDurationSec]
  );
  const voiceMode: 'elevenlabs' | 'aistudio' | 'none' = project.includeAudio
    ? project.voiceEngine || 'elevenlabs'
    : 'none';
  const musicMode: 'none' | 'luxury' | 'energetic' | 'ambient' = project.musicMode || 'luxury';
  const artDirection: AdThemeId = project.themeId || 'noir-rose';

  // Source asset selection for Image -> Video and Video -> Remix modes
  const [selectedSourceImageUrl, setSelectedSourceImageUrl] = useState<string>('');
  const [selectedSourceVideoUrl, setSelectedSourceVideoUrl] = useState<string>('');
  const [workspaceVideos, setWorkspaceVideos] = useState<WorkspaceFileEntry[]>([]);
  const [uploadingSource, setUploadingSource] = useState(false);

  const imageUploadInputRef = useRef<HTMLInputElement | null>(null);
  const cameraUploadInputRef = useRef<HTMLInputElement | null>(null);
  const videoUploadInputRef = useRef<HTMLInputElement | null>(null);

  const activeSourceImageUrl = useMemo(() => {
    if (selectedSourceImageUrl && isValidLocalOrHttpsAsset(selectedSourceImageUrl)) {
      return selectedSourceImageUrl;
    }
    const hero = project.variants.find((v) => v.id === project.heroVariantId) || project.variants.find((v) => v.included) || project.variants[0];
    return hero?.src || '';
  }, [selectedSourceImageUrl, project.variants, project.heroVariantId]);

  const activeSourceVideoUrl = useMemo(() => {
    if (selectedSourceVideoUrl && isValidLocalOrHttpsAsset(selectedSourceVideoUrl)) {
      return selectedSourceVideoUrl;
    }
    return project.videoSrc || workspaceVideos[0]?.url || '';
  }, [selectedSourceVideoUrl, project.videoSrc, workspaceVideos]);

  const [pipelineHealth, setPipelineHealth] = useState<VideoPipelineHealthResponse | null>(null);
  const [lastVerifiedExport, setLastVerifiedExport] = useState<GenerateAiVideoResponse | null>(null);
  const [batchExports, setBatchExports] = useState<GenerateAiVideoResponse[]>([]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [activeAction, setActiveAction] = useState<'auto' | 'video' | 'batch' | 'photos' | 'voice' | null>(null);
  const [activeStepText, setActiveStepText] = useState<string | null>(null);
  const [pipelineStages, setPipelineStages] = useState<Record<PipelineStageKey, StageStatus>>(INITIAL_STAGES);
  const [logs, setLogs] = useState<Array<{ id: string; time: string; text: string; ok?: boolean }>>([
    {
      id: 'init-1',
      time: '00:00',
      text: 'Pipeline Vidéo Réel FFmpeg + ffprobe prêt (ComfyUI 8188 → Pexels → Médias Locaux → ElevenLabs → MP4 vérifié).',
      ok: true,
    },
  ]);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const recognitionRef = useRef<any>(null);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await fetchVideoPipelineHealthApi();
      setPipelineHealth(h);
    } catch {
      // ignore initial offline
    }
  }, []);

  const refreshWorkspaceVideos = useCallback(async () => {
    try {
      const [vids, exps] = await Promise.all([
        fetchWorkspaceFiles('02_videos').catch(() => ({ files: [] as WorkspaceFileEntry[] })),
        fetchWorkspaceFiles('06_exports').catch(() => ({ files: [] as WorkspaceFileEntry[] })),
      ]);
      const combined = [...(exps.files || []), ...(vids.files || [])]
        .filter((f) => /\.(mp4|webm|mov|mkv)$/i.test(f.name) && f.sizeBytes > 0)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 12);
      setWorkspaceVideos(combined);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    void refreshWorkspaceVideos();
  }, [refreshHealth, refreshWorkspaceVideos]);

  useEffect(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = project.language === 'darija' ? 'ar-MA' : 'fr-FR';

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setUserPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
        setIsListeningVoice(false);
      };

      rec.onerror = () => setIsListeningVoice(false);
      rec.onend = () => setIsListeningVoice(false);
      recognitionRef.current = rec;
    }
  }, [project.language]);

  const toggleVoiceDictation = useCallback(() => {
    if (!recognitionRef.current) {
      setFeedback({
        kind: 'error',
        text: 'Reconnaissance vocale non disponible. Utilisez le champ texte.',
      });
      return;
    }
    if (isListeningVoice) {
      recognitionRef.current.stop();
      setIsListeningVoice(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListeningVoice(true);
      } catch {
        setIsListeningVoice(false);
      }
    }
  }, [isListeningVoice]);

  const addLog = useCallback((text: string, ok: boolean = true) => {
    const now = new Date();
    const time = `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setLogs((prev) => [...prev.slice(-18), { id: `log-${Date.now()}-${Math.random()}`, time, text, ok }]);
  }, []);

  const appendCacheBuster = useCallback((url: string) => {
    if (!url || url.startsWith('data:') || url.startsWith('blob:')) return url;
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}t=${Date.now()}`;
  }, []);

  const notifyVerifiedMp4 = useCallback(
    (res: GenerateAiVideoResponse) => {
      if (!res.ok || !res.verification || res.verification.sizeBytes < 10240 || res.verification.durationSec <= 0) {
        return;
      }
      onRenderedMp4Ready?.({
        url: appendCacheBuster(res.videoUrl),
        filename: res.filename,
        sizeBytes: res.verification.sizeBytes,
        durationSec: res.verification.durationSec,
        width: res.verification.width,
        height: res.verification.height,
        engine: res.engine,
        hasAudio: res.verification.hasAudio,
        outputFolder: res.outputFolder,
      });
    },
    [onRenderedMp4Ready, appendCacheBuster]
  );

  const logPipelineTrace = useCallback(
    (res: GenerateAiVideoResponse) => {
      for (const entry of res.fallbackTrace || []) {
        addLog(`[${entry.branch.toUpperCase()}] ${entry.detail}`, entry.status !== 'error');
      }
      if (res.verification) {
        const v = res.verification;
        const extras = [
          res.scenesAssembled ? `${res.scenesAssembled} scènes` : null,
          res.transitionsApplied ? `${res.transitionsApplied} xfade` : null,
          res.captions?.applied ? `${res.captions.count} sous-titres safe-zone` : null,
        ]
          .filter(Boolean)
          .join(' · ');
        addLog(
          `✅ MP4 VÉRIFIÉ (ffprobe) : ${res.filename} · ${v.width}x${v.height} · ${v.durationSec}s · ${Math.round(
            v.sizeBytes / 1024
          )} Ko · ${v.videoCodec}/${v.audioCodec || 'sans-audio'}${extras ? ` · ${extras}` : ''}`,
          true
        );
      }
    },
    [addLog]
  );

  // Upload handlers for Image -> Video & Video -> Remix modes
  const handleUploadSourceImage = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setUploadingSource(true);
      setFeedback(null);
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Lecture du fichier image impossible.'));
          reader.readAsDataURL(file);
        });
        let finalUrl = dataUrl;
        try {
          const safeName = `img_source_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          const saved = await saveWorkspaceFile({ folder: '01_images', filename: safeName, base64: dataUrl });
          if (saved?.file?.url) finalUrl = saved.file.url;
        } catch {
          // keep dataUrl fallback
        }
        const newVariant: MediaVariant = {
          id: `var-upload-${Date.now()}`,
          label: file.name.replace(/\.[^.]+$/, '').slice(0, 26) || 'Image Source',
          sublabel: 'Image → Vidéo',
          swatch: SWATCH_CYCLE[project.variants.length % SWATCH_CYCLE.length],
          src: finalUrl,
          included: true,
          isHero: true,
        };
        setSelectedSourceImageUrl(finalUrl);
        onUpdateProject({
          variants: [newVariant, ...project.variants],
          heroVariantId: newVariant.id,
        });
        addLog(`Image source importée (${file.name}) et prête pour Image → Vidéo.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur import image.';
        addLog(`Erreur import image : ${msg}`, false);
        setFeedback({ kind: 'error', text: msg });
      } finally {
        setUploadingSource(false);
      }
    },
    [project.variants, onUpdateProject, addLog]
  );

  const handleUploadSourceVideo = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      if (file.size > 40 * 1024 * 1024) {
        setFeedback({
          kind: 'error',
          text: 'Vidéo trop lourde (> 40 Mo) pour upload direct navigateur. Copiez-la dans studio-workspace/02_videos/.',
        });
        return;
      }
      setUploadingSource(true);
      setFeedback(null);
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Lecture de la vidéo source impossible.'));
          reader.readAsDataURL(file);
        });
        const safeName = `remix_src_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const saved = await saveWorkspaceFile({ folder: '02_videos', filename: safeName, base64: dataUrl });
        const finalUrl = saved?.file?.url || dataUrl;
        setSelectedSourceVideoUrl(finalUrl);
        onUpdateProject({ videoSrc: finalUrl });
        addLog(`Vidéo source importée → ${safeName} (${Math.round(file.size / 1024)} Ko) prête pour Remix.`);
        void refreshWorkspaceVideos();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur import vidéo.';
        addLog(`Erreur import vidéo : ${msg}`, false);
        setFeedback({ kind: 'error', text: msg });
      } finally {
        setUploadingSource(false);
      }
    },
    [onUpdateProject, addLog, refreshWorkspaceVideos]
  );

  // --- ACTION 1: FULL AUTOMATIC MULTIMODAL MONTAGE GENERATION (ALL 3 MODES -> REAL FFPROBE-VERIFIED MP4) ---
  const handleFullAutoMontage = async () => {
    setIsProcessing(true);
    setActiveAction('auto');
    setFeedback(null);
    setPipelineStages({ script: 'active', media: 'idle', voice: 'idle', ffmpeg: 'idle', ffprobe: 'idle' });
    try {
      const cleanPrompt = userPrompt.trim() || project.brief.productName || 'Spot vidéo cinématique moderne';
      const aspectRatio = targetFormat === '16:9' ? '16:9' : targetFormat === '1:1' ? '1:1' : '9:16';

      addLog(`[${inputMode.toUpperCase()} · ${targetFormat} · ${targetQuality} · ${targetDuration}s] 1/5 Storyboard 5 scènes LLM (${selectedLlm})...`);
      setActiveStepText('1/5 Script LLM & Découpage en 5 scènes...');

      const storyboard = await generateMultimodalStoryboardApi({
        prompt: cleanPrompt,
        format: targetFormat,
        language: project.language || 'fr',
        inputMode,
        productName: project.brief.productName,
        brandName: project.brief.brandName,
      });
      addLog(`Storyboard 5 scènes prêt via ${storyboard.provider} · B-Roll : « ${storyboard.stockQuery} »`);
      setPipelineStages({ script: 'done', media: 'active', voice: voiceMode !== 'none' ? 'active' : 'done', ffmpeg: 'active', ffprobe: 'idle' });

      const scriptText = [
        storyboard.script.hookTitle,
        storyboard.script.hookSubtitle,
        storyboard.script.benefits.slice(0, 2).join('. '),
        project.brief.heroPrice ? `Offre disponible à ${project.brief.heroPrice}.` : '',
        storyboard.script.ctaHeading,
      ]
        .filter(Boolean)
        .join('. ');

      setActiveStepText(
        `2-4/5 Clips (${selectedVideoEngine.toUpperCase()}) + Voix (${voiceMode}) + Assemblage FFmpeg (${targetFormat} · ${targetQuality} · ${targetDuration}s)...`
      );

      const variantSources = project.variants
        .filter((v) => v.included && v.src && isValidLocalOrHttpsAsset(v.src))
        .map((v) => v.src)
        .slice(0, 5);

      const videoRes = await generateAiVideoApi({
        prompt: cleanPrompt,
        inputMode,
        stockQuery: storyboard.stockQuery,
        durationSec: targetDuration,
        format: targetFormat,
        exportQuality: targetQuality,
        engine: selectedVideoEngine,
        voiceoverEnabled: voiceMode !== 'none',
        voiceEngine: voiceMode === 'aistudio' ? 'aistudio' : 'elevenlabs',
        voiceText: scriptText,
        musicMode,
        artDirection,
        sourceImageUrl: inputMode === 'image' && activeSourceImageUrl ? activeSourceImageUrl : undefined,
        sourceVideoUrl: inputMode === 'video' && activeSourceVideoUrl ? activeSourceVideoUrl : undefined,
        sceneSources: inputMode === 'image' && variantSources.length > 0 ? variantSources : undefined,
        script: storyboard.script,
        captionsEnabled: true,
        outputFolder: '06_exports',
        filenamePrefix: 'hidern_automontage',
      });

      setPipelineStages({ script: 'done', media: 'done', voice: 'done', ffmpeg: 'done', ffprobe: 'active' });
      if (!videoRes.ok || !videoRes.verification || videoRes.verification.sizeBytes < 10240 || videoRes.verification.durationSec <= 0) {
        setPipelineStages((prev) => ({ ...prev, ffprobe: 'error' }));
        throw new Error('Échec intégrité ffprobe : le MP4 assemblé est vide (< 10 Ko) ou invalide.');
      }

      setPipelineStages({ script: 'done', media: 'done', voice: 'done', ffmpeg: 'done', ffprobe: 'done' });
      logPipelineTrace(videoRes);
      setLastVerifiedExport(videoRes);
      notifyVerifiedMp4(videoRes);

      setActiveStepText('5/5 Génération des 4 visuels scènes complémentaires...');
      const visualPrompts = storyboard.sceneVisualPrompts.slice(0, 4);
      const generatedImgs = await Promise.all(
        visualPrompts.map((vp) => generateAiImageApi({ prompt: vp, aspectRatio, engine: selectedImageEngine }))
      );

      const sceneLabels = ['Scène 1 · Hook', 'Scène 2 · Visuel', 'Scène 3 · Preuve', 'Scène 4 · Finale'];
      const newVariants: MediaVariant[] = generatedImgs.map((img, idx) => ({
        id: `var-ai-${Date.now()}-${idx}`,
        label: sceneLabels[idx] || `Scène ${idx + 1}`,
        sublabel: img.engine,
        swatch: SWATCH_CYCLE[idx % SWATCH_CYCLE.length],
        src: img.imageUrl,
        included: true,
        isHero: idx === 0,
      }));

      const finalVariants =
        inputMode === 'image' && project.variants.length > 0
          ? [...project.variants, ...newVariants.slice(0, 2)]
          : [...newVariants, ...project.variants.slice(0, 2)];

      onUpdateProject({
        name: project.name === 'Projet vierge' || !project.name ? storyboard.title : project.name,
        format: targetFormat,
        exportQuality: targetQuality,
        ...durationToPacingPatch(targetDuration),
        brief: {
          ...project.brief,
          productName: project.brief.productName || storyboard.title,
        },
        script: storyboard.script,
        videoSrc: appendCacheBuster(videoRes.videoUrl),
        audioSrc: videoRes.voiceover?.audioUrl || project.audioSrc,
        includeAudio: voiceMode !== 'none' || musicMode !== 'none',
        variants: finalVariants,
        heroVariantId: finalVariants[0]?.id || undefined,
      });

      void refreshWorkspaceVideos();
      void refreshHealth();

      setFeedback({
        kind: 'success',
        text: `MP4 réel vérifié (${videoRes.scenesAssembled || 5} scènes · ${videoRes.verification.width}x${videoRes.verification.height} · ${videoRes.verification.durationSec}s · ${Math.round(
          videoRes.verification.sizeBytes / 1024
        )} Ko) assemblé via ${videoRes.engine} et chargé dans le Lecteur MP4 Réel !`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la génération automatique.';
      addLog(`Erreur : ${msg}`, false);
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveAction(null);
      setActiveStepText(null);
    }
  };

  // --- ACTION 2: DIRECT REAL VIDEO GENERATION (5 SCENES + XFADE + SAFE-ZONE CAPTIONS) ---
  const handleGenerateVideoOnly = async () => {
    setIsProcessing(true);
    setActiveAction('video');
    setFeedback(null);
    setPipelineStages({ script: 'done', media: 'active', voice: voiceMode !== 'none' ? 'active' : 'done', ffmpeg: 'active', ffprobe: 'idle' });
    try {
      const cleanPrompt = userPrompt.trim() || project.brief.productName || 'Spot vidéo studio haute conversion';
      addLog(
        `Génération MP4 5 scènes [${inputMode.toUpperCase()} · ${selectedVideoEngine.toUpperCase()} · ${targetFormat} ${targetQuality} · ${targetDuration}s · ${artDirection}]...`
      );
      setActiveStepText(`Assemblage FFmpeg 5 Scènes + Transitions + Sous-titres (${targetFormat} · ${targetQuality} · ${targetDuration}s)...`);

      const variantSources = project.variants
        .filter((v) => v.included && v.src && isValidLocalOrHttpsAsset(v.src))
        .map((v) => v.src)
        .slice(0, 5);

      const voiceScript = [
        project.script.hookTitle || cleanPrompt,
        project.script.hookSubtitle,
        project.script.benefits.filter(Boolean).slice(0, 2).join('. '),
        project.brief.heroPrice ? `Disponible à ${project.brief.heroPrice}.` : '',
        project.script.ctaHeading,
      ]
        .filter(Boolean)
        .join('. ');

      const res = await generateAiVideoApi({
        prompt: cleanPrompt,
        inputMode,
        durationSec: targetDuration,
        format: targetFormat,
        exportQuality: targetQuality,
        engine: selectedVideoEngine,
        voiceoverEnabled: voiceMode !== 'none',
        voiceEngine: voiceMode === 'aistudio' ? 'aistudio' : 'elevenlabs',
        voiceText: voiceMode !== 'none' ? voiceScript : undefined,
        musicMode,
        artDirection,
        sourceImageUrl: inputMode === 'image' && activeSourceImageUrl ? activeSourceImageUrl : undefined,
        sourceVideoUrl: inputMode === 'video' && activeSourceVideoUrl ? activeSourceVideoUrl : undefined,
        sceneSources: inputMode === 'image' && variantSources.length > 0 ? variantSources : undefined,
        script: project.script,
        captionsEnabled: true,
        outputFolder: '06_exports',
        filenamePrefix: `hidern_${inputMode}`,
      });

      setPipelineStages({ script: 'done', media: 'done', voice: 'done', ffmpeg: 'done', ffprobe: 'active' });
      if (!res.ok || !res.verification || res.verification.sizeBytes < 10240 || res.verification.durationSec <= 0) {
        setPipelineStages((prev) => ({ ...prev, ffprobe: 'error' }));
        throw new Error('Fichier MP4 vide (< 10 Ko) ou invalide rejeté par le garde-fou ffprobe.');
      }

      setPipelineStages({ script: 'done', media: 'done', voice: 'done', ffmpeg: 'done', ffprobe: 'done' });
      logPipelineTrace(res);
      setLastVerifiedExport(res);
      notifyVerifiedMp4(res);

      onUpdateProject({
        format: targetFormat,
        exportQuality: targetQuality,
        videoSrc: appendCacheBuster(res.videoUrl),
        audioSrc: res.voiceover?.audioUrl || project.audioSrc,
        includeAudio: voiceMode !== 'none' || musicMode !== 'none',
      });

      void refreshWorkspaceVideos();
      void refreshHealth();

      setFeedback({
        kind: 'success',
        text: `MP4 réel validé (${res.filename} · ${res.scenesAssembled || 5} scènes · ${res.verification.width}x${res.verification.height} · ${res.verification.durationSec}s · ${Math.round(
          res.verification.sizeBytes / 1024
        )} Ko) via ${res.engine} !`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur génération vidéo.';
      addLog(`Erreur : ${msg}`, false);
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveAction(null);
      setActiveStepText(null);
    }
  };

  // --- ACTION 3: ONE-CLICK BATCH EXPORT OF 3 DISTINCT HOOK VARIATIONS -> studio-workspace/06_exports/ ---
  const handleGenerateBatch3Mp4 = async () => {
    setIsProcessing(true);
    setActiveAction('batch');
    setFeedback(null);
    setBatchExports([]);
    setPipelineStages({ script: 'done', media: 'active', voice: voiceMode !== 'none' ? 'active' : 'done', ffmpeg: 'active', ffprobe: 'idle' });
    try {
      const basePrompt = userPrompt.trim() || project.brief.productName || 'Campagne vidéo studio haute conversion';
      const productLabel = project.brief.productName?.trim() || basePrompt.slice(0, 38);
      const priceText = project.brief.heroPrice?.trim();
      const baseBenefits = project.script.benefits.filter(Boolean);
      const b1 = baseBenefits[0] || 'Résultat professionnel immédiat';
      const b2 = baseBenefits[1] || 'Qualité studio vérifiée';

      const variantSources = project.variants
        .filter((v) => v.included && v.src && isValidLocalOrHttpsAsset(v.src))
        .map((v) => v.src)
        .slice(0, 5);

      addLog(`Usine Lot 3 Hooks FFmpeg (${targetFormat} · ${targetQuality} · ${targetDuration}s) : 3 MP4 distincts vérifiés → studio-workspace/06_exports/...`);
      setActiveStepText(`Usine 3 Variations de Hooks MP4 (${targetFormat} · ${targetQuality} · ${targetDuration}s) — FFmpeg + ffprobe...`);

      const hookVariations = [
        {
          label: 'Variation 1 · Hook Choc Stop-Scroll',
          prefix: 'lot1_hook_choc',
          seedOffset: 0,
          script: {
            hookTitle: `STOP ! Arrêtez de perdre du temps`,
            hookSubtitle: `Découvrez ${productLabel} dès aujourd’hui`,
            showcaseHeading: project.script.showcaseHeading || productLabel,
            showcaseSubheading: project.script.showcaseSubheading || 'Qualité studio haute précision',
            benefitsHeading: 'Pourquoi ça change tout',
            benefits: [b1, b2],
            offerBadge: priceText ? `Offre Spéciale · ${priceText}` : project.script.offerBadge || 'Édition Limitée',
            ctaHeading: project.script.ctaHeading || 'Testez maintenant',
            ctaSubheading: project.script.ctaSubheading || 'Lien direct en bio',
            tagline: project.script.tagline || project.brief.brandName,
          },
          voiceText: `Stop ! Vous cherchez encore la meilleure solution pour ${productLabel} ? ${b1}. ${b2}. ${
            priceText ? `Disponible à ${priceText}. ` : ''
          }${project.script.ctaHeading || 'Passez à l’action maintenant !'}`,
        },
        {
          label: 'Variation 2 · Hook Démo & Transformation',
          prefix: 'lot2_hook_demo',
          seedOffset: 5,
          script: {
            hookTitle: `Regardez la différence en 3 secondes`,
            hookSubtitle: `${productLabel} en action réelle`,
            showcaseHeading: 'Démonstration Avant / Après',
            showcaseSubheading: b1,
            benefitsHeading: 'Bénéfices prouvés',
            benefits: [b2, 'Rapide, simple et fiable'],
            offerBadge: 'Démo Officielle',
            ctaHeading: 'Essayez-le aujourd’hui',
            ctaSubheading: priceText ? `À partir de ${priceText}` : 'Satisfaction garantie',
            tagline: project.brief.brandName || productLabel,
          },
          voiceText: `Regardez la différence en 3 secondes avec ${productLabel}. ${b1}, avec ${b2}. ${
            priceText ? `Profitez du tarif à ${priceText}. ` : ''
          }Cliquez pour découvrir la démonstration complète.`,
        },
        {
          label: 'Variation 3 · Hook Preuve Sociale & Urgence',
          prefix: 'lot3_hook_urgence',
          seedOffset: 10,
          script: {
            hookTitle: `Pourquoi tout le monde choisit ${productLabel.slice(0, 22)}`,
            hookSubtitle: 'Déjà adopté · Stock limité',
            showcaseHeading: 'Validé par nos clients',
            showcaseSubheading: `${b1} · ${b2}`,
            benefitsHeading: 'Offre à durée limitée',
            benefits: [priceText ? `Tarif exclusif : ${priceText}` : 'Offre exclusive en cours', 'Livraison & accès immédiat'],
            offerBadge: 'DERNIÈRES PLACES',
            ctaHeading: project.script.ctaHeading || 'Réservez votre offre',
            ctaSubheading: 'Avant la fin de la promotion',
            tagline: project.brief.brandName || 'Offre Officielle',
          },
          voiceText: `Pourquoi tout le monde s’arrache ${productLabel} en ce moment ? ${b1} et ${b2}. ${
            priceText ? `L’offre est à ${priceText} pour une durée limitée. ` : 'Stock très limité. '
          }Réservez votre accès dès maintenant.`,
        },
      ];

      const batchRes = await generateAiVideoBatchApi(
        hookVariations.map((v) => ({
          prompt: `${basePrompt} — ${v.label}`,
          inputMode,
          format: targetFormat,
          exportQuality: targetQuality,
          durationSec: targetDuration,
          engine: selectedVideoEngine,
          voiceoverEnabled: voiceMode !== 'none',
          voiceEngine: voiceMode === 'aistudio' ? 'aistudio' : 'elevenlabs',
          voiceText: voiceMode !== 'none' ? v.voiceText : undefined,
          musicMode,
          artDirection,
          sourceImageUrl: inputMode === 'image' && activeSourceImageUrl ? activeSourceImageUrl : undefined,
          sourceVideoUrl: inputMode === 'video' && activeSourceVideoUrl ? activeSourceVideoUrl : undefined,
          sceneSources: inputMode === 'image' && variantSources.length > 0 ? variantSources : undefined,
          script: v.script,
          captionsEnabled: true,
          hookVariationLabel: v.label,
          clipSeedOffset: v.seedOffset,
          filenamePrefix: v.prefix,
        }))
      );

      setPipelineStages({ script: 'done', media: 'done', voice: 'done', ffmpeg: 'done', ffprobe: 'active' });

      const okItems: GenerateAiVideoResponse[] = [];
      for (const item of batchRes.results) {
        if (item.ok && item.result.verification && item.result.verification.sizeBytes >= 10240 && item.result.verification.durationSec > 0) {
          okItems.push(item.result);
          const v = item.result.verification;
          addLog(
            `✅ Lot #${item.index} (${item.result.hookVariationLabel || 'Hook'}) validé → 06_exports/${item.result.filename} (${item.result.scenesAssembled || 5} scènes · ${v.width}x${v.height} · ${v.durationSec}s · ${Math.round(
              v.sizeBytes / 1024
            )} Ko)`,
            true
          );
        } else {
          addLog(
            `❌ Lot #${item.index} rejeté : ${item.ok ? 'Vérification ffprobe incomplète (< 10 Ko)' : item.error}`,
            false
          );
        }
      }

      setBatchExports(okItems);
      if (okItems.length > 0) {
        setPipelineStages({ script: 'done', media: 'done', voice: 'done', ffmpeg: 'done', ffprobe: 'done' });
        setLastVerifiedExport(okItems[0]);
        notifyVerifiedMp4(okItems[0]);
        onUpdateProject({
          videoSrc: appendCacheBuster(okItems[0].videoUrl),
          format: targetFormat,
          exportQuality: targetQuality,
        });
        void refreshWorkspaceVideos();
        void refreshHealth();
      } else {
        setPipelineStages((prev) => ({ ...prev, ffprobe: 'error' }));
      }

      setFeedback({
        kind: okItems.length === batchRes.totalRequested && batchRes.failedCount === 0 ? 'success' : 'error',
        text: `Usine 3 Variations de Hooks terminée : ${okItems.length}/${batchRes.totalRequested} MP4 réels validés par ffprobe (> 10 Ko) et sauvegardés dans studio-workspace/06_exports/.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur usine 3 vidéos.';
      addLog(`Erreur Lot : ${msg}`, false);
      setPipelineStages((prev) => ({ ...prev, ffprobe: 'error' }));
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveAction(null);
      setActiveStepText(null);
    }
  };

  // --- ACTION 4: GENERATE VOICEOVER & SUBTITLES ---
  const handleGenerateVoiceoverOnly = async () => {
    setIsProcessing(true);
    setActiveAction('voice');
    setFeedback(null);
    setPipelineStages({ script: 'done', media: 'idle', voice: 'active', ffmpeg: 'idle', ffprobe: 'idle' });
    try {
      addLog(`Génération de la voix-off publicitaire (${voiceMode === 'aistudio' ? 'AI Studio TTS' : 'ElevenLabs + Fallback'})...`);
      setActiveStepText('Synthèse vocale en cours...');

      const scriptText = [
        project.script.hookTitle || `Découvrez ${project.brief.productName || 'notre offre'}`,
        project.script.hookSubtitle || 'La solution conçue pour performer.',
        ...project.script.benefits.filter(Boolean),
        project.brief.heroPrice ? `Disponible à ${project.brief.heroPrice}.` : '',
        project.script.ctaHeading || 'Passez à l’action maintenant !',
      ]
        .filter(Boolean)
        .join('. ');

      const res = await generateAiVoiceover({
        text: scriptText,
        voiceName: 'Kore',
      });

      onUpdateProject({
        audioSrc: res.audioDataUrl,
        includeAudio: true,
      });

      setPipelineStages({ script: 'done', media: 'idle', voice: 'done', ffmpeg: 'idle', ffprobe: 'idle' });
      addLog(`Piste audio voix-off synthétisée (${res.model}) et connectée à la timeline.`);
      setFeedback({
        kind: 'success',
        text: 'Voix-off synthétisée et intégrée à la timeline !',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur synthèse vocale.';
      setPipelineStages((prev) => ({ ...prev, voice: 'error' }));
      addLog(`Erreur : ${msg}`, false);
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveAction(null);
      setActiveStepText(null);
    }
  };

  // --- ACTION 5: GENERATE 4 UNIVERSAL VISUAL SCENES ---
  const handleGeneratePhotosOnly = async () => {
    setIsProcessing(true);
    setActiveAction('photos');
    setFeedback(null);
    setPipelineStages({ script: 'done', media: 'active', voice: 'idle', ffmpeg: 'idle', ffprobe: 'idle' });
    try {
      const subject = userPrompt.trim() || project.brief.productName || 'cinematic product showcase';
      const aspectRatio = targetFormat === '16:9' ? '16:9' : targetFormat === '1:1' ? '1:1' : '9:16';
      addLog(`Génération de 4 scènes visuelles (${aspectRatio}) via [${selectedImageEngine.toUpperCase()}]...`);
      setActiveStepText('Création des 4 visuels IA...');

      const prompts = [
        `Hero establishing commercial shot of ${subject}, dramatic dark studio lighting, crimson and gold rim light, ultra sharp 8k`,
        `Macro close-up detail shot of ${subject}, crisp texture, shallow depth of field, cinematic studio photography`,
        `Authentic lifestyle real-world scene showcasing ${subject} in action, natural lighting, editorial photography`,
        `Prestige finale wide composition of ${subject}, glowing bokeh particles, luxury commercial grade 8k`,
      ];

      const results = await Promise.all(
        prompts.map((p) => generateAiImageApi({ prompt: p, aspectRatio, engine: selectedImageEngine }))
      );

      const created: MediaVariant[] = results.map((r, i) => ({
        id: `var-ai-pack-${Date.now()}-${i}`,
        label: `Scène IA #${i + 1}`,
        sublabel: r.engine,
        swatch: SWATCH_CYCLE[i % SWATCH_CYCLE.length],
        src: r.imageUrl,
        included: true,
        isHero: i === 0,
      }));

      setSelectedSourceImageUrl(created[0].src);
      onUpdateProject({
        variants: [...created, ...project.variants],
        heroVariantId: created[0].id,
      });

      setPipelineStages({ script: 'done', media: 'done', voice: 'idle', ffmpeg: 'idle', ffprobe: 'idle' });
      addLog(`4 scènes visuelles IA ajoutées à la médiathèque et synchronisées.`);
      setFeedback({
        kind: 'success',
        text: '4 visuels IA générés et intégrés à votre projet !',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur génération photos.';
      setPipelineStages((prev) => ({ ...prev, media: 'error' }));
      addLog(`Erreur : ${msg}`, false);
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveAction(null);
      setActiveStepText(null);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E11D64]/35 bg-[#140F12] p-5 shadow-2xl relative overflow-hidden mb-6 transition-all">
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full bg-gradient-to-bl from-[#E11D64]/20 to-transparent blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#E11D64] to-[#E7C796] p-0.5 flex items-center justify-center shadow-lg shadow-[#E11D64]/30">
            <div className="w-full h-full bg-[#140F12] rounded-[10px] flex items-center justify-center">
              <Bot className="h-5 w-5 text-[#E7C796]" />
            </div>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">
                Agent Spécialiste en Génération &amp; Montage Vidéo (Pipeline MP4 Vérifié)
              </h2>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                FFMPEG + FFPROBE ACTIF
              </span>
            </div>
            <p className="text-xs text-[#C8B9C1]">
              Idée/Texte · Image → Vidéo · Vidéo → Remix · Usine Lot 3x MP4 · ComfyUI 8188 → Pexels → Médias Locaux → ElevenLabs → FFmpeg.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshHealth()}
            title="Actualiser l'état des moteurs vidéo"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-[11px] font-semibold text-[#C8B9C1] hover:text-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Diagnostic</span>
          </button>

          {onOpenFullDirectorModal && (
            <button
              type="button"
              onClick={onOpenFullDirectorModal}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1A1317] px-3 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Scénario &amp; Découpage</span>
            </button>
          )}

          {onOpenProEditor && (
            <button
              type="button"
              onClick={onOpenProEditor}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-[11px] font-semibold text-white hover:border-[#E11D64] cursor-pointer whitespace-nowrap"
            >
              <Clapperboard className="h-3.5 w-3.5 text-[#E11D64]" />
              <span>Ouvrir Éditeur Pro</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Déplier' : 'Replier'}
            className="h-8 w-8 rounded-lg border border-white/10 bg-[#0D0B0E] flex items-center justify-center text-[#9B8992] hover:text-white cursor-pointer"
          >
            {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="pt-4 space-y-4">
          {/* Live Pipeline Engine Health Strip */}
          {pipelineHealth && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#0D0B0E] px-3 py-2 text-[11px]">
              <span className="font-bold text-[#E7C796] mr-1">État Réel :</span>
              <span
                className={`rounded px-2 py-0.5 font-semibold border ${
                  pipelineHealth.ffmpeg.available
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                }`}
              >
                FFmpeg/ffprobe : {pipelineHealth.ffmpeg.available ? 'OK' : 'Absent'}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-semibold border ${
                  pipelineHealth.comfyui.online
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                }`}
              >
                ComfyUI 8188 : {pipelineHealth.comfyui.online ? 'En ligne' : 'Hors ligne (Fallback Auto)'}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-semibold border ${
                  pipelineHealth.pexels.configured
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                }`}
              >
                Pexels : {pipelineHealth.pexels.configured ? 'Clé Serveur OK' : 'Clé requise'}
              </span>
              <span
                className={`rounded px-2 py-0.5 font-semibold border ${
                  pipelineHealth.elevenlabs.configured
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                }`}
              >
                ElevenLabs : {pipelineHealth.elevenlabs.configured ? 'Clé Serveur OK' : 'Fallback TTS'}
              </span>
              <span className="rounded px-2 py-0.5 font-semibold border border-white/10 bg-[#140F12] text-[#C8B9C1]">
                Médias Locaux : {pipelineHealth.localMedia.totalVideos} vidéo(s) · {pipelineHealth.localMedia.totalImages} image(s)
              </span>
            </div>
          )}

          {/* Engine Selectors Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#E7C796] mb-1">
                Cerveau / Routeur LLM
              </label>
              <select
                value={selectedLlm}
                onChange={(e) => setSelectedLlm(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {LLM_AGENT_BRAINS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#E7C796] mb-1">
                Moteur Source Vidéo (Fallback Auto)
              </label>
              <select
                value={selectedVideoEngine}
                onChange={(e) => setSelectedVideoEngine(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {VIDEO_ENGINES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#E7C796] mb-1">
                Moteur Packshots &amp; Scènes IA
              </label>
              <select
                value={selectedImageEngine}
                onChange={(e) => setSelectedImageEngine(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {IMAGE_ENGINES.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Unified Single-Source-of-Truth Output Settings (Synced 100% with Right Inspector & Export Button) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 rounded-xl border border-white/8 bg-[#0D0B0E] p-3">
            <div>
              <label className="block text-[10px] font-semibold text-[#C8B9C1] mb-1">Format Vidéo</label>
              <select
                value={targetFormat}
                disabled={isProcessing}
                onChange={(e) => onUpdateProject({ format: e.target.value as AdFormat })}
                className="h-8 w-full rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none disabled:opacity-50"
              >
                <option value="9:16">9:16 (TikTok / Reels)</option>
                <option value="4:5">4:5 (Feed IG / FB)</option>
                <option value="1:1">1:1 (Carré)</option>
                <option value="16:9">16:9 (YouTube)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#C8B9C1] mb-1">Résolution</label>
              <select
                value={targetQuality}
                disabled={isProcessing}
                onChange={(e) => onUpdateProject({ exportQuality: e.target.value as VideoExportQuality })}
                className="h-8 w-full rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none disabled:opacity-50"
              >
                <option value="720p">720p HD (Rapide)</option>
                <option value="1080p">1080p Full HD</option>
                <option value="4k">4K Ultra HD</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#C8B9C1] mb-1">Durée (sec)</label>
              <input
                type="number"
                min={3}
                max={45}
                disabled={isProcessing}
                value={targetDuration}
                onChange={(e) => {
                  const sec = Math.max(3, Math.min(45, Number(e.target.value) || 8));
                  onUpdateProject(durationToPacingPatch(sec));
                }}
                className="h-8 w-full rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white tabular-nums focus:border-[#E11D64] focus:outline-none disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#C8B9C1] mb-1">Voix-Off</label>
              <select
                value={voiceMode}
                disabled={isProcessing}
                onChange={(e) => {
                  const val = e.target.value as 'elevenlabs' | 'aistudio' | 'none';
                  if (val === 'none') {
                    onUpdateProject({ includeAudio: false });
                  } else {
                    onUpdateProject({ includeAudio: true, voiceEngine: val });
                  }
                }}
                className="h-8 w-full rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none disabled:opacity-50"
              >
                <option value="elevenlabs">ElevenLabs (+ Fallback)</option>
                <option value="aistudio">AI Studio TTS Gratuit</option>
                <option value="none">Sans voix-off</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#C8B9C1] mb-1">Musique FFmpeg</label>
              <select
                value={musicMode}
                disabled={isProcessing}
                onChange={(e) =>
                  onUpdateProject({
                    musicMode: e.target.value as 'none' | 'luxury' | 'energetic' | 'ambient',
                  })
                }
                className="h-8 w-full rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none disabled:opacity-50"
              >
                <option value="luxury">Luxe Studio</option>
                <option value="energetic">Énergique Ads</option>
                <option value="ambient">Ambiance Douce</option>
                <option value="none">Aucune musique</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#C8B9C1] mb-1">Direction Artistique</label>
              <select
                value={artDirection}
                disabled={isProcessing}
                onChange={(e) => onUpdateProject({ themeId: e.target.value as AdThemeId })}
                className="h-8 w-full rounded-lg border border-white/12 bg-[#140F12] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none disabled:opacity-50"
              >
                {Object.values(AD_THEMES).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Multimodal Input Mode Selector */}
          <div className="space-y-2.5 rounded-xl border border-white/8 bg-[#0D0B0E] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[#E7C796] mr-1">Mode d’entrée :</span>
                {[
                  { id: 'idea' as const, label: 'Idée / Texte → Vidéo' },
                  { id: 'image' as const, label: `Image → Vidéo (${project.variants.length})` },
                  {
                    id: 'video' as const,
                    label: activeSourceVideoUrl ? 'Vidéo → Remix (Source Active)' : 'Vidéo → Remix',
                  },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => setInputMode(m.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      inputMode === m.id
                        ? 'bg-[#E11D64] text-white'
                        : 'border border-white/10 bg-[#140F12] text-[#A896A0] hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <span className="text-[10px] font-mono text-emerald-400/90">
                Garde-fou actif : size &gt; 0 octet + validation ffprobe obligatoire
              </span>
            </div>

            {/* MODE IMAGE -> VIDÉO : Upload / Caméra / Sélection d'image source */}
            {inputMode === 'image' && (
              <div className="rounded-lg border border-[#E7C796]/25 bg-[#140F12] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-white">
                    Image source à animer (FFmpeg Ken Burns Motion · {targetFormat} {targetQuality})
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={imageUploadInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadSourceImage(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={cameraUploadInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadSourceImage(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingSource || isProcessing}
                      onClick={() => imageUploadInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-2.5 py-1.5 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingSource ? 'Import...' : 'Importer photo PC'}
                    </button>
                    <button
                      type="button"
                      disabled={uploadingSource || isProcessing}
                      onClick={() => cameraUploadInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0D0B0E] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:border-[#E11D64] cursor-pointer disabled:opacity-50"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#E11D64]" />
                      Caméra
                    </button>
                  </div>
                </div>

                {project.variants.length > 0 ? (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {project.variants.map((v) => {
                      const active = activeSourceImageUrl === v.src;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedSourceImageUrl(v.src)}
                          className={`group relative shrink-0 w-20 rounded-lg overflow-hidden border-2 transition-all cursor-pointer text-left ${
                            active
                              ? 'border-[#E11D64] ring-2 ring-[#E11D64]/35'
                              : 'border-white/10 hover:border-white/30'
                          }`}
                        >
                          <img src={v.src} alt={v.label} className="h-14 w-full object-cover bg-black" />
                          <div className="bg-[#0D0B0E] px-1.5 py-1">
                            <p className="truncate text-[9px] font-semibold text-white">{v.label}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9B8992]">
                    Importez une image produit ou cliquez sur « 4 Packshots IA » ci-dessous pour générer une image source.
                  </p>
                )}
              </div>
            )}

            {/* MODE VIDÉO -> REMIX : Upload / Sélection vidéo source */}
            {inputMode === 'video' && (
              <div className="rounded-lg border border-[#E11D64]/30 bg-[#140F12] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-white">
                    Vidéo source à remixer (recadrage {targetFormat} · {targetQuality} · {targetDuration}s + Voix/Musique)
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      ref={videoUploadInputRef}
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadSourceVideo(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingSource || isProcessing}
                      onClick={() => videoUploadInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E11D64]/45 bg-[#1B1418] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#E11D64]/20 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#E11D64]" />
                      {uploadingSource ? 'Import...' : 'Importer vidéo MP4'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {project.videoSrc && (
                    <button
                      type="button"
                      onClick={() => setSelectedSourceVideoUrl(project.videoSrc || '')}
                      className={`rounded-md border px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${
                        activeSourceVideoUrl === project.videoSrc
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/10 bg-[#0D0B0E] text-[#C8B9C1] hover:text-white'
                      }`}
                    >
                      Vidéo active du projet ({project.videoSrc.split('/').pop()})
                    </button>
                  )}
                  {workspaceVideos.slice(0, 6).map((vf) => (
                    <button
                      key={`${vf.folder}-${vf.name}`}
                      type="button"
                      onClick={() => setSelectedSourceVideoUrl(vf.url)}
                      className={`rounded-md border px-2.5 py-1 text-[10px] font-mono cursor-pointer ${
                        activeSourceVideoUrl === vf.url
                          ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                          : 'border-white/10 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                      }`}
                    >
                      {vf.folder}/{vf.name} ({Math.round(vf.sizeBytes / 1024)} Ko)
                    </button>
                  ))}
                  {!project.videoSrc && workspaceVideos.length === 0 && (
                    <p className="text-[11px] text-[#9B8992]">
                      Aucune vidéo locale chargée : importez un MP4 ou lancez d’abord « Générer Vidéo IA MP4 » (fallback automatique actif).
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick Preset Buttons */}
          <div>
            <p className="text-[11px] font-semibold text-[#C8B9C1] mb-1.5 flex items-center gap-1.5">
              <Lightbulb className="h-3 w-3 text-[#E7C796]" />
              <span>Modèles de Prompts Réalisateur :</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {VIRAL_PROMPT_PRESETS.map((pst, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setUserPrompt(pst.prompt)}
                  className="rounded-lg border border-white/8 bg-[#0D0B0E] px-2.5 py-1 text-[11px] text-[#A896A0] hover:border-[#E11D64]/60 hover:text-white cursor-pointer transition-colors"
                >
                  {pst.title}
                </button>
              ))}
            </div>
          </div>

          {/* Natural Language Prompt Bar */}
          <div className="relative">
            <textarea
              rows={2}
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Décrivez votre idée, scène ou script marketing..."
              className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3 pr-12 text-xs text-white focus:border-[#E11D64] focus:outline-none leading-relaxed"
            />
            <button
              type="button"
              onClick={toggleVoiceDictation}
              title={isListeningVoice ? 'Arrêter la dictée' : 'Dicter à la voix'}
              className={`absolute right-3 top-3 h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer transition-all ${
                isListeningVoice
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-white/5 text-[#A896A0] hover:text-white'
              }`}
            >
              {isListeningVoice ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          </div>

          {/* Action Buttons Matrix (5 Actions — Clean Disable + Accurate Spinner per Action) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleFullAutoMontage()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D64] via-[#BE185D] to-[#E7C796] px-3 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/30 hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {isProcessing && activeAction === 'auto' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              <span>Auto-Montage (1-Clic)</span>
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleGenerateVideoOnly()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#1A1417] px-3 text-xs font-semibold text-[#F59E0B] hover:bg-[#F59E0B]/10 disabled:opacity-50 cursor-pointer"
            >
              {isProcessing && activeAction === 'video' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Film className="h-4 w-4" />
              )}
              <span>Générer Vidéo IA MP4</span>
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleGenerateBatch3Mp4()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 disabled:opacity-50 cursor-pointer"
            >
              {isProcessing && activeAction === 'batch' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Layers className="h-4 w-4" />
              )}
              <span>Lot 3 MP4 → 06_exports/</span>
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleGeneratePhotosOnly()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-[#161118] px-3 text-xs font-semibold text-purple-300 hover:bg-purple-500/10 disabled:opacity-50 cursor-pointer"
            >
              {isProcessing && activeAction === 'photos' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              <span>4 Packshots IA</span>
            </button>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleGenerateVoiceoverOnly()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-[#0E1512] px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50 cursor-pointer"
            >
              {isProcessing && activeAction === 'voice' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
              <span>Voix-Off IA</span>
            </button>
          </div>

          {/* 5-Stage Real Pipeline Stepper */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {PIPELINE_STAGE_LABELS.map((stage) => {
              const st = pipelineStages[stage.key];
              return (
                <div
                  key={stage.key}
                  className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold flex items-center gap-1.5 transition-colors ${
                    st === 'done'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : st === 'active'
                      ? 'border-[#E7C796]/60 bg-[#E7C796]/12 text-[#E7C796]'
                      : st === 'error'
                      ? 'border-rose-500/45 bg-rose-500/12 text-rose-300'
                      : 'border-white/8 bg-[#0D0B0E] text-[#8F7D86]'
                  }`}
                >
                  {st === 'active' ? (
                    <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                  ) : st === 'done' ? (
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" />
                  )}
                  <span className="truncate">{stage.label}</span>
                </div>
              );
            })}
          </div>

          {/* Last Verified MP4 Download & Play Card */}
          {lastVerifiedExport?.verification && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-emerald-200 space-y-0.5">
                <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Vidéo MP4 réelle vérifiée sur disque ({lastVerifiedExport.filename})</span>
                </div>
                <div className="font-mono text-[11px] text-emerald-100/90">
                  {lastVerifiedExport.verification.width}x{lastVerifiedExport.verification.height} ·{' '}
                  {lastVerifiedExport.verification.durationSec}s ·{' '}
                  {Math.round(lastVerifiedExport.verification.sizeBytes / 1024)} Ko ·{' '}
                  {lastVerifiedExport.verification.videoCodec}/{lastVerifiedExport.verification.audioCodec || 'no-audio'}
                  {lastVerifiedExport.scenesAssembled ? ` · ${lastVerifiedExport.scenesAssembled} scènes` : ''}
                  {lastVerifiedExport.captions?.applied ? ` · ${lastVerifiedExport.captions.count} sous-titres` : ''} · Source :{' '}
                  {lastVerifiedExport.sourceBranch}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => notifyVerifiedMp4(lastVerifiedExport)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Lire dans le lecteur</span>
                </button>
                <a
                  href={lastVerifiedExport.videoUrl}
                  download={lastVerifiedExport.filename}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/25 border border-emerald-500/50 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/35"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Télécharger MP4</span>
                </a>
              </div>
            </div>
          )}

          {/* Batch 3x Verified MP4 List */}
          {batchExports.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {batchExports.map((b, i) => (
                <div
                  key={b.filename}
                  className="rounded-lg border border-[#E7C796]/30 bg-[#0D0B0E] p-2.5 text-[11px] flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => notifyVerifiedMp4(b)}
                    className="min-w-0 text-left hover:text-[#E7C796] cursor-pointer"
                  >
                    <div className="font-bold text-white truncate">
                      {b.hookVariationLabel || `Lot #${i + 1}`}
                    </div>
                    <div className="font-mono text-[10px] text-[#B9A7B0] truncate">{b.filename}</div>
                    <div className="font-mono text-[10px] text-[#E7C796]">
                      {b.verification
                        ? `${b.verification.width}x${b.verification.height} · ${b.verification.durationSec}s · ${Math.round(
                            b.verification.sizeBytes / 1024
                          )} Ko${b.scenesAssembled ? ` · ${b.scenesAssembled} scènes` : ''}`
                        : 'MP4 Vérifié'}
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => notifyVerifiedMp4(b)}
                      title="Lire ce lot dans le Lecteur MP4 Réel"
                      className="rounded-md bg-[#E11D64]/20 border border-[#E11D64]/45 p-1.5 text-white hover:bg-[#E11D64] cursor-pointer"
                    >
                      <Play className="h-3 w-3" />
                    </button>
                    <a
                      href={b.videoUrl}
                      download={b.filename}
                      title="Télécharger ce MP4"
                      className="rounded-md bg-emerald-500/15 border border-emerald-500/40 p-1.5 text-emerald-300 hover:bg-emerald-500/30"
                    >
                      <Download className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Feedback banner */}
          {feedback && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-2 ${
                feedback.kind === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-950/20 text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-[10px] underline hover:opacity-80 cursor-pointer"
              >
                Fermer
              </button>
            </div>
          )}

          {/* Live Progress Bar */}
          {activeStepText && (
            <div className="rounded-xl border border-[#E7C796]/30 bg-[#161214] p-3 flex items-center gap-3">
              <Loader2 className="h-4 w-4 text-[#E7C796] animate-spin shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-white">{activeStepText}</span>
                  <span className="text-[#E7C796] font-mono">Exécution FFmpeg réelle</span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#E11D64] to-[#E7C796] animate-pulse w-3/4 rounded-full" />
                </div>
              </div>
            </div>
          )}

          {/* Execution Trace Console */}
          <div className="rounded-xl border border-white/8 bg-[#0A080A] p-3 space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center justify-between text-[10px] text-[#8F7D86] border-b border-white/6 pb-1">
              <span>CONSOLE PIPELINE VIDÉO RÉEL · HIDERN V1</span>
              <span>
                {targetFormat} · {targetQuality.toUpperCase()} · {targetDuration}s · {artDirection} · FFPROBE GATE
              </span>
            </div>
            <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
              {logs.map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <span className="text-[#8F7D86] shrink-0">[{log.time}]</span>
                  <span className={log.ok === false ? 'text-rose-400' : 'text-[#D6C6CE]'}>{log.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const VideoDirectorAgentPanel = React.memo(VideoDirectorAgentPanelInner);

