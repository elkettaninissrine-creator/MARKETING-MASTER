import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clapperboard,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  FolderSync,
  ImagePlus,
  Layers,
  Link2,
  Loader2,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Scissors,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AdFormat, CampaignProject, VideoExportQuality } from '../types/campaign';
import {
  fetchWorkspaceFiles,
  saveProjectToWorkspaceApi,
  saveWorkspaceFile,
  WorkspaceFileEntry,
} from '../services/studioApi';
import { SocialResolutionBar } from './SocialResolutionBar';
import { DaVinciResolvePanel } from './DaVinciResolvePanel';

interface StepProEditorProps {
  project: CampaignProject;
  onChangeFormat?: (format: AdFormat) => void;
  onGoToPublish?: () => void;
}

type TrackId = 'V2' | 'V1' | 'T1' | 'A1';
type ClipKind = 'video' | 'image' | 'text' | 'audio';
type TransitionKind = 'none' | 'fade' | 'zoom' | 'slide' | 'glitch' | 'zoom-blur' | 'whip-pan' | 'flash';
type LutPresetId = 'neutral' | 'cinema' | 'noir-gold' | 'vivid' | 'vintage' | 'cyberpunk';
type EasingCurve = 'linear' | 'ease-in-out' | 'spring';
type MotionOverlayPreset = 'none' | 'lower-third' | 'streamer-hud' | 'marketer-ticker' | 'model-editorial';

interface MediaBinItem {
  id: string;
  name: string;
  kind: 'video' | 'image' | 'audio';
  src: string;
  duration: number;
  sourceLabel: string;
}

interface TimelineClip {
  id: string;
  track: TrackId;
  kind: ClipKind;
  name: string;
  src?: string;
  start: number;
  duration: number;
  trimIn: number;
  speed: number;
  opacity: number;
  scale: number;
  volume: number;
  transition: TransitionKind;
  // After Effects Keyframes & Motion VFX
  posX?: number;
  posY?: number;
  endPosX?: number;
  endPosY?: number;
  endScale?: number;
  rotation?: number;
  endRotation?: number;
  easing?: EasingCurve;
  motionBlur?: number;
  vignette?: number;
  filmGrain?: number;
  stabilize?: boolean;
  aiBgRemove?: boolean;
  aiAutoReframe?: boolean;
  wordTimeSubtitles?: boolean;
  // Text-specific
  textContent?: string;
  subText?: string;
  fontSize?: number;
  textY?: 'top' | 'center' | 'bottom';
  textColor?: string;
  scrimBg?: boolean;
  // Color grading (per clip)
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  lut: LutPresetId;
}

interface ColorGradePreset {
  id: LutPresetId;
  label: string;
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  tint?: string;
}

const LUT_PRESETS: ColorGradePreset[] = [
  { id: 'neutral', label: 'Neutre (Rec.709)', brightness: 100, contrast: 100, saturation: 100, warmth: 0 },
  { id: 'cinema', label: 'Cinéma Teal & Orange', brightness: 98, contrast: 118, saturation: 112, warmth: 14, tint: 'rgba(14, 116, 144, 0.14)' },
  { id: 'noir-gold', label: 'Noir & Or Luxe', brightness: 95, contrast: 126, saturation: 82, warmth: 24, tint: 'rgba(231, 199, 150, 0.12)' },
  { id: 'vivid', label: 'Vivid Reels / TikTok', brightness: 106, contrast: 114, saturation: 132, warmth: 8 },
  { id: 'vintage', label: 'Pellicule 35mm', brightness: 102, contrast: 92, saturation: 84, warmth: 32, tint: 'rgba(180, 83, 9, 0.12)' },
  { id: 'cyberpunk', label: 'Cyberpunk Streamer', brightness: 104, contrast: 128, saturation: 145, warmth: 0, tint: 'rgba(124, 58, 237, 0.16)' },
];

function applyEasing(p: number, curve: EasingCurve = 'ease-in-out'): number {
  const clamped = Math.max(0, Math.min(1, p));
  if (curve === 'linear') return clamped;
  if (curve === 'spring') {
    return 1 - Math.exp(-6 * clamped) * Math.cos(clamped * Math.PI * 3.5);
  }
  return clamped < 0.5 ? 2 * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
}

const CANVAS_SIZES: Record<AdFormat, { w: number; h: number; label: string }> = {
  '9:16': { w: 540, h: 960, label: '9:16 Vertical' },
  '16:9': { w: 960, h: 540, label: '16:9 Cinéma' },
  '1:1': { w: 720, h: 720, label: '1:1 Carré' },
  '4:5': { w: 640, h: 800, label: '4:5 Feed' },
};

const TITLE_PRESETS = [
  {
    name: 'Hook Viral (0-3s)',
    textContent: 'STOP ! REGARDEZ ÇA',
    subText: 'Offre limitée aujourd’hui',
    fontSize: 48,
    textY: 'center' as const,
    textColor: '#FFFFFF',
    scrimBg: true,
    duration: 3.5,
  },
  {
    name: 'Bandeau Prix & Promo',
    textContent: '-50 % · LIVRAISON GRATUITE',
    subText: 'Paiement à la livraison',
    fontSize: 40,
    textY: 'bottom' as const,
    textColor: '#E7C796',
    scrimBg: true,
    duration: 4.0,
  },
  {
    name: 'Sous-titre Cinéma',
    textContent: 'Qualité studio professionnelle',
    subText: '',
    fontSize: 34,
    textY: 'bottom' as const,
    textColor: '#F8FAFC',
    scrimBg: true,
    duration: 3.5,
  },
  {
    name: 'Call-To-Action Final',
    textContent: 'COMMANDEZ MAINTENANT',
    subText: 'Cliquez sur le lien en bio',
    fontSize: 44,
    textY: 'center' as const,
    textColor: '#FFFFFF',
    scrimBg: true,
    duration: 4.0,
  },
];

function formatTimecode(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe % 1) * 30);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

export function StepProEditor({ project, onChangeFormat, onGoToPublish }: StepProEditorProps) {
  const [editorMode, setEditorMode] = useState<'integrated' | 'local-bridge'>('integrated');
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [motionOverlay, setMotionOverlay] = useState<MotionOverlayPreset>('none');
  const [exportingAss, setExportingAss] = useState(false);

  // Local E:\FilmCraft-Lite Bridge state
  const [localAppUrl, setLocalAppUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('adflow_filmcraft_local_url') || 'http://localhost:5173';
    } catch {
      return 'http://localhost:5173';
    }
  });
  const [embedActiveUrl, setEmbedActiveUrl] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [localFolderFiles, setLocalFolderFiles] = useState<
    Array<{ name: string; path: string; kind: 'video' | 'image' | 'audio' | 'code'; url?: string }>
  >([]);
  const localFolderInputRef = useRef<HTMLInputElement | null>(null);

  // NLE Studio State
  const [format, setFormat] = useState<AdFormat>(project.format || '9:16');
  const [exportQuality, setExportQuality] = useState<VideoExportQuality>('1080p');
  const [savingTimeline, setSavingTimeline] = useState(false);
  const [mediaBin, setMediaBin] = useState<MediaBinItem[]>([]);
  const [workspaceAssets, setWorkspaceAssets] = useState<WorkspaceFileEntry[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [binTab, setBinTab] = useState<'media' | 'workspace' | 'titles'>('media');

  const [clips, setClips] = useState<TimelineClip[]>(() => [
    {
      id: 't-intro-1',
      track: 'T1',
      kind: 'text',
      name: 'Titre Hook',
      start: 0.4,
      duration: 3.6,
      trimIn: 0,
      speed: 1,
      opacity: 100,
      scale: 100,
      volume: 100,
      transition: 'fade',
      textContent: project.script.hookTitle || project.brief.productName || 'HEYDERN PRO STUDIO',
      subText: project.script.hookSubtitle || project.brief.brandName || 'Montage multi-pistes sans limite',
      fontSize: 44,
      textY: 'center',
      textColor: '#FFFFFF',
      scrimBg: true,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      warmth: 0,
      lut: 'neutral',
    },
  ]);

  const [selectedClipId, setSelectedClipId] = useState<string | null>('t-intro-1');
  const [inspectorTab, setInspectorTab] = useState<'clip' | 'color' | 'text' | 'ae-ai'>('clip');
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [pxPerSec, setPxPerSec] = useState(56);
  const [mutedTracks, setMutedTracks] = useState<Record<TrackId, boolean>>({
    V2: false,
    V1: false,
    T1: false,
    A1: false,
  });

  // Export state
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [lastExportUrl, setLastExportUrl] = useState<string | null>(null);

  // Refs for canvas rendering & media element caches
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const timelineScrollRef = useRef<HTMLDivElement | null>(null);

  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoCacheRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const audioCacheRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  const totalDuration = useMemo(() => {
    const maxEnd = clips.reduce((acc, c) => Math.max(acc, c.start + c.duration), 0);
    return Math.max(12, Math.ceil(maxEnd + 2));
  }, [clips]);

  const selectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) || null,
    [clips, selectedClipId]
  );

  // Load workspace assets (01_images, 02_videos, 05_audio)
  const loadWorkspaceAssets = useCallback(async () => {
    setLoadingWorkspace(true);
    try {
      const [imgs, vids, auds] = await Promise.all([
        fetchWorkspaceFiles('01_images'),
        fetchWorkspaceFiles('02_videos'),
        fetchWorkspaceFiles('05_audio'),
      ]);
      setWorkspaceAssets([...vids.files, ...imgs.files, ...auds.files]);
    } catch {
      // ignore fetch errors
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceAssets();
  }, [loadWorkspaceAssets]);

  // Cache media elements cleanly
  const ensureImageLoaded = useCallback((src: string) => {
    if (!src) return null;
    const existing = imageCacheRef.current.get(src);
    if (existing) return existing;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    imageCacheRef.current.set(src, img);
    return img;
  }, []);

  const ensureVideoLoaded = useCallback((src: string) => {
    if (!src) return null;
    const existing = videoCacheRef.current.get(src);
    if (existing) return existing;
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';
    vid.src = src;
    videoCacheRef.current.set(src, vid);
    return vid;
  }, []);

  const ensureAudioLoaded = useCallback((src: string) => {
    if (!src) return null;
    const existing = audioCacheRef.current.get(src);
    if (existing) return existing;
    const aud = document.createElement('audio');
    aud.crossOrigin = 'anonymous';
    aud.preload = 'auto';
    aud.src = src;
    audioCacheRef.current.set(src, aud);
    return aud;
  }, []);

  // Preload media referenced by clips
  useEffect(() => {
    for (const c of clips) {
      if (!c.src) continue;
      if (c.kind === 'image') ensureImageLoaded(c.src);
      else if (c.kind === 'video') ensureVideoLoaded(c.src);
      else if (c.kind === 'audio') ensureAudioLoaded(c.src);
    }
  }, [clips, ensureImageLoaded, ensureVideoLoaded, ensureAudioLoaded]);

  // Import current AdFlow campaign into the Pro Timeline
  const handleImportFromAdFlowProject = () => {
    const newBin: MediaBinItem[] = [];
    const newClips: TimelineClip[] = [];
    let cursorV1 = 0;

    if (project.videoSrc) {
      newBin.push({
        id: `bin-proj-vid-${Date.now()}`,
        name: 'Vidéo Scène HEYDERN',
        kind: 'video',
        src: project.videoSrc,
        duration: 6,
        sourceLabel: 'Projet HEYDERN',
      });
      newClips.push({
        id: `clip-v1-vid-${Date.now()}`,
        track: 'V1',
        kind: 'video',
        name: 'Vidéo Principale',
        src: project.videoSrc,
        start: cursorV1,
        duration: 6,
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 80,
        transition: 'fade',
        brightness: 100,
        contrast: 100,
        saturation: 100,
        warmth: 0,
        lut: 'neutral',
      });
      cursorV1 += 6;
    }

    const activeVariants = project.variants.filter((v) => v.included);
    activeVariants.forEach((v, idx) => {
      newBin.push({
        id: `bin-proj-img-${v.id}`,
        name: v.label || `Image ${idx + 1}`,
        kind: 'image',
        src: v.src,
        duration: 3.5,
        sourceLabel: 'Projet HEYDERN',
      });
      newClips.push({
        id: `clip-v1-img-${Date.now()}-${idx}`,
        track: 'V1',
        kind: 'image',
        name: v.label || `Plan ${idx + 1}`,
        src: v.src,
        start: cursorV1,
        duration: 3.5,
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 100,
        transition: 'zoom',
        brightness: 100,
        contrast: 105,
        saturation: 108,
        warmth: 4,
        lut: 'vivid',
      });
      cursorV1 += 3.5;
    });

    if (project.audioSrc) {
      newBin.push({
        id: `bin-proj-aud-${Date.now()}`,
        name: 'Voix-off / Audio HEYDERN',
        kind: 'audio',
        src: project.audioSrc,
        duration: Math.max(10, cursorV1 || 10),
        sourceLabel: 'Projet HEYDERN',
      });
      newClips.push({
        id: `clip-a1-aud-${Date.now()}`,
        track: 'A1',
        kind: 'audio',
        name: 'Voix-off Projet',
        src: project.audioSrc,
        start: 0,
        duration: Math.max(10, cursorV1 || 10),
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 100,
        transition: 'none',
        brightness: 100,
        contrast: 100,
        saturation: 100,
        warmth: 0,
        lut: 'neutral',
      });
    }

    // Add Hook & CTA titles from project script
    const hookText = project.script.hookTitle || project.brief.productName;
    if (hookText) {
      newClips.push({
        id: `clip-t1-hook-${Date.now()}`,
        track: 'T1',
        kind: 'text',
        name: 'Hook Script',
        start: 0.3,
        duration: 3.5,
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 100,
        transition: 'fade',
        textContent: hookText,
        subText: project.script.hookSubtitle || project.brief.heroPrice || '',
        fontSize: 44,
        textY: 'center',
        textColor: '#FFFFFF',
        scrimBg: true,
        brightness: 100,
        contrast: 100,
        saturation: 100,
        warmth: 0,
        lut: 'neutral',
      });
    }

    if (project.script.ctaHeading || project.brief.heroPrice) {
      newClips.push({
        id: `clip-t1-cta-${Date.now()}`,
        track: 'T1',
        kind: 'text',
        name: 'CTA & Prix',
        start: Math.max(4.2, (cursorV1 || 8) - 3.5),
        duration: 3.5,
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 100,
        transition: 'slide',
        textContent: project.script.ctaHeading || project.brief.heroPrice,
        subText: project.brief.contactValue || project.script.ctaSubheading || '',
        fontSize: 42,
        textY: 'bottom',
        textColor: '#E7C796',
        scrimBg: true,
        brightness: 100,
        contrast: 100,
        saturation: 100,
        warmth: 0,
        lut: 'neutral',
      });
    }

    if (newBin.length > 0) {
      setMediaBin((prev) => [...newBin, ...prev]);
    }
    if (newClips.length > 0) {
      setClips(newClips);
      setSelectedClipId(newClips[0].id);
      setCurrentTime(0);
      setExportMessage(`Projet HEYDERN importé : ${newClips.length} clip(s) placés sur la timeline.`);
    } else {
      setExportMessage('Ajoutez des vidéos/images via + Vidéo / + Images ou depuis 3. Éditeur.');
    }
  };

  // Upload local PC files into Media Bin & optionally straight to timeline
  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'video' | 'image' | 'audio'
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach((file) => {
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 26);
      const defaultDur = kind === 'image' ? 4 : 6;

      const item: MediaBinItem = {
        id: `bin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName || 'Média',
        kind,
        src: url,
        duration: defaultDur,
        sourceLabel: 'PC Local',
      };

      if (kind === 'video') {
        const probe = document.createElement('video');
        probe.src = url;
        probe.onloadedmetadata = () => {
          const d = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 6;
          setMediaBin((prev) => prev.map((b) => (b.id === item.id ? { ...b, duration: Number(d.toFixed(1)) } : b)));
        };
      } else if (kind === 'audio') {
        const probe = document.createElement('audio');
        probe.src = url;
        probe.onloadedmetadata = () => {
          const d = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 8;
          setMediaBin((prev) => prev.map((b) => (b.id === item.id ? { ...b, duration: Number(d.toFixed(1)) } : b)));
        };
      }

      setMediaBin((prev) => [item, ...prev]);
      addMediaToTimeline(item, kind === 'audio' ? 'A1' : 'V1');
    });

    e.target.value = '';
  };

  const addMediaToTimeline = (item: MediaBinItem, targetTrack: TrackId) => {
    setClips((prev) => {
      const sameTrack = prev.filter((c) => c.track === targetTrack);
      const nextStart = sameTrack.reduce((m, c) => Math.max(m, c.start + c.duration), 0);
      const clip: TimelineClip = {
        id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        track: targetTrack,
        kind: item.kind,
        name: item.name,
        src: item.src,
        start: Number(nextStart.toFixed(2)),
        duration: item.duration,
        trimIn: 0,
        speed: 1,
        opacity: targetTrack === 'V2' ? 88 : 100,
        scale: targetTrack === 'V2' ? 46 : 100,
        volume: 100,
        transition: 'fade',
        brightness: 100,
        contrast: 100,
        saturation: 100,
        warmth: 0,
        lut: 'neutral',
      };
      setSelectedClipId(clip.id);
      return [...prev, clip];
    });
  };

  const addTitlePresetToTimeline = (preset: (typeof TITLE_PRESETS)[number]) => {
    setClips((prev) => {
      const sameTrack = prev.filter((c) => c.track === 'T1');
      const nextStart = sameTrack.reduce((m, c) => Math.max(m, c.start + c.duration), 0);
      const clip: TimelineClip = {
        id: `clip-txt-${Date.now()}`,
        track: 'T1',
        kind: 'text',
        name: preset.name,
        start: Number(Math.max(currentTime, nextStart > 0 ? nextStart + 0.2 : 0.2).toFixed(2)),
        duration: preset.duration,
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 100,
        transition: 'fade',
        textContent: preset.textContent,
        subText: preset.subText,
        fontSize: preset.fontSize,
        textY: preset.textY,
        textColor: preset.textColor,
        scrimBg: preset.scrimBg,
        brightness: 100,
        contrast: 100,
        saturation: 100,
        warmth: 0,
        lut: 'neutral',
      };
      setSelectedClipId(clip.id);
      setInspectorTab('text');
      return [...prev, clip];
    });
  };

  const updateSelectedClip = (patch: Partial<TimelineClip>) => {
    if (!selectedClipId) return;
    setClips((prev) => prev.map((c) => (c.id === selectedClipId ? { ...c, ...patch } : c)));
  };

  const handleApplyLut = (lut: ColorGradePreset) => {
    updateSelectedClip({
      lut: lut.id,
      brightness: lut.brightness,
      contrast: lut.contrast,
      saturation: lut.saturation,
      warmth: lut.warmth,
    });
  };

  // Razor split selected clip (or clip under playhead)
  const handleSplitAtPlayhead = () => {
    const target =
      (selectedClip &&
        currentTime > selectedClip.start + 0.25 &&
        currentTime < selectedClip.start + selectedClip.duration - 0.25 &&
        selectedClip) ||
      clips.find(
        (c) => currentTime > c.start + 0.25 && currentTime < c.start + c.duration - 0.25
      );
    if (!target) {
      setExportMessage('Placez la tête de lecture à l’intérieur d’un clip pour couper (Rasoir).');
      return;
    }
    const leftDur = Number((currentTime - target.start).toFixed(2));
    const rightDur = Number((target.duration - leftDur).toFixed(2));
    const rightClip: TimelineClip = {
      ...target,
      id: `clip-${Date.now()}-split`,
      name: `${target.name} (2)`,
      start: Number(currentTime.toFixed(2)),
      duration: rightDur,
      trimIn: Number((target.trimIn + leftDur * target.speed).toFixed(2)),
    };
    setClips((prev) =>
      prev.flatMap((c) => (c.id === target.id ? [{ ...c, duration: leftDur }, rightClip] : [c]))
    );
    setSelectedClipId(rightClip.id);
  };

  const handleDuplicateSelected = () => {
    if (!selectedClip) return;
    const copy: TimelineClip = {
      ...selectedClip,
      id: `clip-${Date.now()}-dup`,
      name: `${selectedClip.name} copie`,
      start: Number((selectedClip.start + selectedClip.duration + 0.15).toFixed(2)),
    };
    setClips((prev) => [...prev, copy]);
    setSelectedClipId(copy.id);
  };

  const handleDeleteSelected = () => {
    if (!selectedClipId) return;
    setClips((prev) => prev.filter((c) => c.id !== selectedClipId));
    setSelectedClipId(null);
  };

  // Render a single frame at `t` onto the NLE canvas
  const renderFrame = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const baseSize = CANVAS_SIZES[format];
      const qMul = exportQuality === '4k' ? 2 : exportQuality === '1080p' ? 1.5 : 1;
      const w = Math.round((baseSize.w * qMul) / 2) * 2;
      const h = Math.round((baseSize.h * qMul) / 2) * 2;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      // Studio matte backdrop
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0E0A0E');
      grad.addColorStop(1, '#1A1118');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const drawVisualClip = (clip: TimelineClip, isOverlay: boolean) => {
        const localT = t - clip.start;
        if (localT < 0 || localT > clip.duration) return;

        // Keyframe interpolation (0 -> 1) with easing curve
        const normT = Math.max(0, Math.min(1, localT / Math.max(0.05, clip.duration)));
        const eased = applyEasing(normT, clip.easing || 'ease-in-out');
        const kfPosX = (clip.posX ?? 0) + ((clip.endPosX ?? clip.posX ?? 0) - (clip.posX ?? 0)) * eased;
        const kfPosY = (clip.posY ?? 0) + ((clip.endPosY ?? clip.posY ?? 0) - (clip.posY ?? 0)) * eased;
        const kfScale = clip.scale + ((clip.endScale ?? clip.scale) - clip.scale) * eased;
        const kfRotation = ((clip.rotation ?? 0) + ((clip.endRotation ?? clip.rotation ?? 0) - (clip.rotation ?? 0)) * eased) * (Math.PI / 180);

        // Transition progress
        const fadeLen = Math.min(0.55, clip.duration / 3);
        let alpha = clip.opacity / 100;
        let transScale = 1;
        let offsetX = (kfPosX / 100) * w;
        let offsetY = (kfPosY / 100) * h;
        let flashOverlay = 0;
        let blurPx = clip.motionBlur ? Math.min(12, clip.motionBlur * 0.12) : 0;

        if (clip.transition === 'fade') {
          if (localT < fadeLen) alpha *= localT / fadeLen;
          else if (localT > clip.duration - fadeLen) alpha *= (clip.duration - localT) / fadeLen;
        } else if (clip.transition === 'zoom') {
          transScale = 1 + (localT / Math.max(0.1, clip.duration)) * 0.12;
          if (localT < fadeLen) alpha *= localT / fadeLen;
        } else if (clip.transition === 'slide' && localT < fadeLen) {
          const p = 1 - localT / fadeLen;
          offsetX += p * w * 0.28;
          alpha *= 1 - p * 0.4;
        } else if (clip.transition === 'zoom-blur' && localT < fadeLen) {
          const p = 1 - localT / fadeLen;
          transScale *= 1 + p * 0.45;
          blurPx += p * 10;
        } else if (clip.transition === 'whip-pan' && localT < fadeLen) {
          const p = 1 - localT / fadeLen;
          offsetX += p * p * w * 0.9;
          blurPx += p * 14;
        } else if (clip.transition === 'flash' && localT < fadeLen) {
          flashOverlay = 1 - localT / fadeLen;
        } else if (clip.transition === 'glitch' && localT < fadeLen) {
          offsetX += Math.sin(localT * 95) * w * 0.04;
        }

        // Auto-reframe slight zoom boost + stabilization crop
        const reframeBoost = clip.aiAutoReframe ? 1.14 : 1;
        const stabBoost = clip.stabilize ? 1.06 : 1;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        const bgRemoveFilter = clip.aiBgRemove ? 'contrast(135%) saturate(120%)' : '';
        const blurFilter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : '';
        ctx.filter = `brightness(${clip.brightness}%) contrast(${clip.contrast}%) saturate(${clip.saturation}%) sepia(${clip.warmth}%) ${bgRemoveFilter} ${blurFilter}`.trim();

        const boxScale = (kfScale / 100) * transScale * reframeBoost * stabBoost;

        const drawMediaSource = (
          el: HTMLImageElement | HTMLVideoElement,
          naturalW: number,
          naturalH: number
        ) => {
          if (!naturalW || !naturalH) return;
          ctx.save();
          if (isOverlay) {
            const targetW = w * Math.min(1, boxScale);
            const targetH = (targetW / naturalW) * naturalH;
            const cx = w - targetW / 2 - 24 + offsetX;
            const cy = 24 + targetH / 2 + offsetY;
            ctx.translate(cx, cy);
            ctx.rotate(kfRotation);
            ctx.drawImage(el, -targetW / 2, -targetH / 2, targetW, targetH);
            ctx.strokeStyle = 'rgba(255,255,255,0.25)';
            ctx.lineWidth = 2;
            ctx.strokeRect(-targetW / 2, -targetH / 2, targetW, targetH);
          } else {
            const coverScale = Math.max(w / naturalW, h / naturalH) * boxScale;
            const drawW = naturalW * coverScale;
            const drawH = naturalH * coverScale;
            ctx.translate(w / 2 + offsetX, h / 2 + offsetY);
            ctx.rotate(kfRotation);
            ctx.drawImage(el, -drawW / 2, -drawH / 2, drawW, drawH);

            // Glitch RGB chromatic slices
            if (clip.transition === 'glitch' && localT < fadeLen) {
              ctx.globalAlpha = 0.4;
              ctx.globalCompositeOperation = 'screen';
              ctx.drawImage(el, -drawW / 2 + 12, -drawH / 2, drawW, drawH);
              ctx.drawImage(el, -drawW / 2 - 12, -drawH / 2, drawW, drawH);
              ctx.globalCompositeOperation = 'source-over';
            }
          }
          ctx.restore();
        };

        if (clip.kind === 'image' && clip.src) {
          const img = ensureImageLoaded(clip.src);
          if (img && img.complete && img.naturalWidth > 0) {
            drawMediaSource(img, img.naturalWidth, img.naturalHeight);
          }
        } else if (clip.kind === 'video' && clip.src) {
          const vid = ensureVideoLoaded(clip.src);
          if (vid && vid.readyState >= 2) {
            const desiredTime = clip.trimIn + localT * clip.speed;
            if (Math.abs(vid.currentTime - desiredTime) > 0.25) {
              try {
                vid.currentTime = desiredTime % Math.max(0.1, vid.duration || 10);
              } catch {
                // ignore seek error while buffering
              }
            }
            drawMediaSource(vid, vid.videoWidth, vid.videoHeight);
          }
        }

        // LUT subtle color tint
        const lutObj = LUT_PRESETS.find((l) => l.id === clip.lut);
        if (lutObj?.tint && !isOverlay) {
          ctx.filter = 'none';
          ctx.fillStyle = lutObj.tint;
          ctx.fillRect(0, 0, w, h);
        }

        // Vignette VFX
        if ((clip.vignette ?? 0) > 0 && !isOverlay) {
          ctx.filter = 'none';
          const vRad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
          vRad.addColorStop(0, 'rgba(0,0,0,0)');
          vRad.addColorStop(1, `rgba(0,0,0,${Math.min(0.88, (clip.vignette || 0) / 100)})`);
          ctx.fillStyle = vRad;
          ctx.fillRect(0, 0, w, h);
        }

        // Film Grain VFX
        if ((clip.filmGrain ?? 0) > 0 && !isOverlay) {
          ctx.filter = 'none';
          const grainCount = Math.round(((clip.filmGrain || 0) / 100) * 160);
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          for (let g = 0; g < grainCount; g += 1) {
            const gx = ((Math.sin(t * 73 + g * 12.9898) * 43758.5453) % 1 + 1) % 1;
            const gy = ((Math.cos(t * 41 + g * 78.233) * 19283.1234) % 1 + 1) % 1;
            ctx.fillRect(gx * w, gy * h, 2, 2);
          }
        }

        // Flash Transition overlay
        if (flashOverlay > 0.02 && !isOverlay) {
          ctx.filter = 'none';
          ctx.fillStyle = `rgba(255, 255, 255, ${(flashOverlay * 0.85).toFixed(2)})`;
          ctx.fillRect(0, 0, w, h);
        }

        ctx.restore();
      };

      // Draw V1 then V2
      if (!mutedTracks.V1) {
        const activeV1 = clips.find(
          (c) => c.track === 'V1' && t >= c.start && t <= c.start + c.duration
        );
        if (activeV1) {
          drawVisualClip(activeV1, false);
        } else {
          // Clean guide grid when V1 is empty at this playhead time
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.05)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(w / 2, 0);
          ctx.lineTo(w / 2, h);
          ctx.moveTo(0, h / 2);
          ctx.lineTo(w, h / 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.38)';
          ctx.font = '600 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Piste V1 vide à ce timecode — Importez une vidéo ou photo', w / 2, h / 2 - 12);
          ctx.restore();
        }
      }

      if (!mutedTracks.V2) {
        const activeV2 = clips.find(
          (c) => c.track === 'V2' && t >= c.start && t <= c.start + c.duration
        );
        if (activeV2) drawVisualClip(activeV2, true);
      }

      // Draw T1 Titles
      if (!mutedTracks.T1) {
        const activeTexts = clips.filter(
          (c) => c.track === 'T1' && t >= c.start && t <= c.start + c.duration
        );
        for (const tc of activeTexts) {
          const localT = t - tc.start;
          const fadeLen = 0.25;
          let alpha = tc.opacity / 100;
          if (tc.transition === 'fade') {
            if (localT < fadeLen) alpha *= localT / fadeLen;
            else if (localT > tc.duration - fadeLen) alpha *= (tc.duration - localT) / fadeLen;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          const fontSize = Math.round((tc.fontSize || 42) * (w / 640));
          const yAnchor =
            tc.textY === 'top' ? h * 0.18 : tc.textY === 'bottom' ? h * 0.8 : h * 0.5;

          const mainText = tc.textContent || tc.name;
          const subText = tc.subText || '';

          if (tc.scrimBg) {
            const boxH = subText ? fontSize * 2.55 : fontSize * 1.65;
            const boxW = Math.min(w - 48, Math.max(w * 0.68, mainText.length * fontSize * 0.62));
            ctx.fillStyle = 'rgba(10, 8, 12, 0.72)';
            ctx.beginPath();
            ctx.roundRect((w - boxW) / 2, yAnchor - boxH / 2, boxW, boxH, 14);
            ctx.fill();
            ctx.strokeStyle = 'rgba(225, 29, 100, 0.65)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `700 ${fontSize}px sans-serif`;

          if (tc.wordTimeSubtitles) {
            const words = mainText.split(/\s+/).filter(Boolean);
            const activeWordIdx = Math.min(
              words.length - 1,
              Math.floor((localT / Math.max(0.2, tc.duration)) * words.length)
            );
            const lineY = subText ? yAnchor - fontSize * 0.34 : yAnchor;
            const spacing = fontSize * 0.28;
            const widths = words.map((word) => ctx.measureText(word).width);
            const totalW = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, words.length - 1);
            let cursorX = (w - Math.min(w - 64, totalW)) / 2;
            ctx.textAlign = 'left';
            words.forEach((word, idx) => {
              const activeWord = idx === activeWordIdx;
              if (activeWord) {
                ctx.fillStyle = '#E11D64';
                ctx.beginPath();
                ctx.roundRect(cursorX - 6, lineY - fontSize * 0.62, widths[idx] + 12, fontSize * 1.22, 8);
                ctx.fill();
              }
              ctx.fillStyle = activeWord ? '#FFFFFF' : tc.textColor || '#E7C796';
              ctx.fillText(word, cursorX, lineY);
              cursorX += widths[idx] + spacing;
            });
            ctx.textAlign = 'center';
          } else {
            ctx.fillStyle = tc.textColor || '#FFFFFF';
            ctx.fillText(mainText, w / 2, subText ? yAnchor - fontSize * 0.34 : yAnchor, w - 64);
          }

          if (subText) {
            ctx.fillStyle = '#E7C796';
            ctx.font = `500 ${Math.round(fontSize * 0.52)}px sans-serif`;
            ctx.fillText(subText, w / 2, yAnchor + fontSize * 0.55, w - 64);
          }

          ctx.restore();
        }
      }

      // Motion Graphics Overlays (Hyperframes / After Effects HUD)
      if (motionOverlay !== 'none') {
        ctx.save();
        if (motionOverlay === 'lower-third') {
          const slideIn = Math.min(1, t / 0.8);
          const barW = w * 0.72 * slideIn;
          ctx.fillStyle = 'rgba(13, 11, 14, 0.84)';
          ctx.fillRect(24, h - 120, barW, 64);
          ctx.fillStyle = '#E11D64';
          ctx.fillRect(24, h - 120, 6, 64);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${Math.round(w * 0.036)}px sans-serif`;
          ctx.fillText(project.brief.brandName || 'HEYDERN STUDIO', 44, h - 92);
          ctx.fillStyle = '#E7C796';
          ctx.font = `500 ${Math.round(w * 0.025)}px sans-serif`;
          ctx.fillText(project.businessProfile?.title || project.brief.productName || 'Production Pro V3.5', 44, h - 68);
        } else if (motionOverlay === 'streamer-hud') {
          ctx.fillStyle = 'rgba(225, 29, 100, 0.9)';
          ctx.beginPath();
          ctx.roundRect(24, 24, 116, 34, 8);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 14px sans-serif';
          ctx.fillText('● LIVE CLIP', 40, 46);
          ctx.strokeStyle = 'rgba(37, 99, 235, 0.8)';
          ctx.lineWidth = 4;
          ctx.strokeRect(10, 10, w - 20, h - 20);
        } else if (motionOverlay === 'marketer-ticker') {
          ctx.fillStyle = 'rgba(225, 29, 100, 0.92)';
          ctx.fillRect(0, h - 54, w, 54);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `700 ${Math.round(w * 0.03)}px sans-serif`;
          const tickerText = `${project.brief.heroPrice || 'OFFRE FLASH'} · ${project.brief.heroOfferLabel || 'LIVRAISON RAPIDE'} · ${project.brief.contactValue || 'COMMANDEZ MAINTENANT'}   ★   `;
          const offset = (t * 90) % Math.max(200, w);
          ctx.fillText(tickerText + tickerText, -offset, h - 22);
        } else if (motionOverlay === 'model-editorial') {
          ctx.strokeStyle = 'rgba(231, 199, 150, 0.72)';
          ctx.lineWidth = 2;
          ctx.strokeRect(22, 22, w - 44, h - 44);
          ctx.fillStyle = '#E7C796';
          ctx.font = `600 ${Math.round(w * 0.026)}px serif`;
          ctx.textAlign = 'center';
          ctx.fillText((project.brief.brandName || 'EDITORIAL COLLECTION').toUpperCase(), w / 2, 52);
        }
        ctx.restore();
      }

      // Safe Zones Guide Overlay (Preview only, hidden during export)
      if (showSafeZones && !exporting) {
        ctx.save();
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.5;
        if (format === '9:16') {
          const topMargin = h * 0.12;
          const bottomMargin = h * 0.2;
          const rightMargin = w * 0.16;
          ctx.strokeRect(16, topMargin, w - rightMargin - 16, h - topMargin - bottomMargin);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.85)';
          ctx.font = '600 11px monospace';
          ctx.fillText('SAFE ZONE TIKTOK / REELS / SHORTS', 24, topMargin + 16);
        } else {
          ctx.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.85)';
          ctx.font = '600 11px monospace';
          ctx.fillText(`SAFE ZONE ${format}`, w * 0.06 + 8, h * 0.06 + 16);
        }
        ctx.restore();
      }
    },
    [clips, ensureImageLoaded, ensureVideoLoaded, exportQuality, exporting, format, motionOverlay, mutedTracks, project.brief.brandName, project.brief.contactValue, project.brief.heroOfferLabel, project.brief.heroPrice, project.brief.productName, project.businessProfile?.title, showSafeZones]
  );

  // Sync audio elements during playback
  useEffect(() => {
    if (!isPlaying) {
      audioCacheRef.current.forEach((a) => {
        if (!a.paused) a.pause();
      });
      videoCacheRef.current.forEach((v) => {
        if (!v.paused) v.pause();
      });
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }

        // Sync active audio clips
        if (!mutedTracks.A1) {
          for (const c of clips) {
            if (c.track !== 'A1' || !c.src) continue;
            const aud = ensureAudioLoaded(c.src);
            if (!aud) continue;
            if (next >= c.start && next < c.start + c.duration) {
              aud.volume = Math.max(0, Math.min(1, c.volume / 100));
              const targetT = c.trimIn + (next - c.start) * c.speed;
              if (aud.paused) {
                try {
                  aud.currentTime = targetT;
                } catch {
                  // ignore
                }
                void aud.play().catch(() => {});
              }
            } else if (!aud.paused) {
              aud.pause();
            }
          }
        }

        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration, clips, mutedTracks.A1, ensureAudioLoaded]);

  // Repaint canvas on any state/time change
  useEffect(() => {
    renderFrame(currentTime);
  }, [currentTime, renderFrame]);

  // Auto-assemble all workspace videos, images & audio into an unlimited timeline in 1 click
  const handleAutoAssembleWorkspace = () => {
    const newClips: TimelineClip[] = [];
    let cursorV1 = 0;

    const videos = workspaceAssets.filter((a) => a.folder === '02_videos');
    const images = workspaceAssets.filter((a) => a.folder === '01_images');
    const audios = workspaceAssets.filter((a) => a.folder === '05_audio');

    videos.forEach((v, idx) => {
      newClips.push({
        id: `auto-v1-vid-${Date.now()}-${idx}`,
        track: 'V1',
        kind: 'video',
        name: v.name.replace(/\.[^/.]+$/, '').slice(0, 24),
        src: v.url,
        start: cursorV1,
        duration: 5,
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 85,
        transition: 'fade',
        brightness: 100,
        contrast: 105,
        saturation: 110,
        warmth: 4,
        lut: 'cinema',
      });
      cursorV1 += 5;
    });

    images.forEach((im, idx) => {
      newClips.push({
        id: `auto-v1-img-${Date.now()}-${idx}`,
        track: 'V1',
        kind: 'image',
        name: im.name.replace(/\.[^/.]+$/, '').slice(0, 24),
        src: im.url,
        start: cursorV1,
        duration: 3.5,
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 100,
        transition: 'zoom',
        brightness: 100,
        contrast: 106,
        saturation: 112,
        warmth: 5,
        lut: 'vivid',
      });
      cursorV1 += 3.5;
    });

    if (audios[0]) {
      newClips.push({
        id: `auto-a1-${Date.now()}`,
        track: 'A1',
        kind: 'audio',
        name: audios[0].name.replace(/\.[^/.]+$/, '').slice(0, 24),
        src: audios[0].url,
        start: 0,
        duration: Math.max(12, cursorV1 || 15),
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 100,
        transition: 'none',
        brightness: 100,
        contrast: 100,
        saturation: 100,
        warmth: 0,
        lut: 'neutral',
      });
    }

    if (project.script.hookTitle || project.brief.productName) {
      newClips.push({
        id: `auto-t1-hook-${Date.now()}`,
        track: 'T1',
        kind: 'text',
        name: 'Hook Auto',
        start: 0.3,
        duration: 3.8,
        trimIn: 0,
        speed: 1,
        opacity: 100,
        scale: 100,
        volume: 100,
        transition: 'fade',
        textContent: project.script.hookTitle || project.brief.productName,
        subText: project.brief.heroPrice || project.brief.brandName || '',
        fontSize: 44,
        textY: 'center',
        textColor: '#FFFFFF',
        scrimBg: true,
        brightness: 100,
        contrast: 100,
        saturation: 100,
        warmth: 0,
        lut: 'neutral',
      });
    }

    if (newClips.length === 0) {
      setExportMessage('Aucun média détecté dans 01_images / 02_videos / 05_audio. Importez vos fichiers ou cliquez + Vidéo / + Images.');
      return;
    }

    setClips(newClips);
    setSelectedClipId(newClips[0].id);
    setCurrentTime(0);
    setExportMessage(`Auto-Montage Illimité : ${newClips.length} clip(s) assemblés depuis vos dossiers HEYDERN !`);
  };

  // Save complete Pro Timeline Project into 08_projets/
  const handleSaveProTimeline = async () => {
    setSavingTimeline(true);
    try {
      const res = await saveProjectToWorkspaceApi({
        project: {
          type: 'heydern_pro_timeline',
          name: project.name || 'Montage Pro HEYDERN',
          format,
          exportQuality,
          totalDuration,
          clips,
        },
        filename: `pro_timeline_${Date.now()}.heydern.json`,
      });
      setExportMessage(`Timeline Pro sauvegardée dans 08_projets/${res.file.name} !`);
    } catch (err) {
      setExportMessage(err instanceof Error ? err.message : 'Erreur sauvegarde timeline.');
    } finally {
      setSavingTimeline(false);
    }
  };

  // Unlimited HD/1080p/4K WebM/MP4 Video Export + auto-save to 06_exports/ & 02_videos/
  const handleExportProVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || exporting) return;

    setIsPlaying(false);
    setExporting(true);
    setExportProgress(0);
    setExportMessage(`Rendu HEYDERN Pro (${exportQuality.toUpperCase()} · sans limite) en cours...`);

    try {
      const stream = canvas.captureStream(30);
      const candidateTypes = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp9',
        'video/webm',
      ];
      const mimeType = candidateTypes.find((t) => MediaRecorder.isTypeSupported(t)) || 'video/webm';
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const bitrate = exportQuality === '4k' ? 14_000_000 : exportQuality === '1080p' ? 9_000_000 : 5_500_000;
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitrate });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const exportEnd = Math.max(
        3,
        clips.reduce((acc, c) => Math.max(acc, c.start + c.duration), 5)
      );

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start();
      const fps = 30;
      const totalFrames = Math.ceil(exportEnd * fps);

      for (let i = 0; i <= totalFrames; i++) {
        const t = i / fps;
        renderFrame(t);
        setCurrentTime(t);
        setExportProgress(Math.round((i / totalFrames) * 100));
        await new Promise((r) => setTimeout(r, 1000 / fps));
      }

      recorder.stop();
      const blob = await donePromise;
      const url = URL.createObjectURL(blob);
      setLastExportUrl(url);

      // Trigger direct browser download
      const a = document.createElement('a');
      const fileName = `heydern_pro_${format.replace(':', 'x')}_${exportQuality}_${Date.now()}.${ext}`;
      a.href = url;
      a.download = fileName;
      a.click();

      // Archive to 06_exports/ AND 02_videos/ cleanly (up to 100MB per file)
      if (blob.size < 100 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const b64 = String(reader.result || '');
            await saveWorkspaceFile({ folder: '06_exports', filename: fileName, base64: b64 });
            await saveWorkspaceFile({ folder: '02_videos', filename: fileName, base64: b64 });
          } catch {
            // ignore workspace archive error
          }
        };
        reader.readAsDataURL(blob);
      }

      setExportMessage(
        `Export ${exportQuality.toUpperCase()} terminé : ${fileName} (téléchargé + archivé dans 06_exports/ & 02_videos/)`
      );
    } catch (err) {
      setExportMessage(
        err instanceof Error ? err.message : 'Erreur lors du rendu vidéo Pro.'
      );
    } finally {
      setExporting(false);
    }
  };

  // Dragging clips on the timeline
  const startClipDrag = (
    e: React.MouseEvent,
    clip: TimelineClip,
    mode: 'move' | 'trim-right'
  ) => {
    e.stopPropagation();
    setSelectedClipId(clip.id);
    if (clip.kind === 'text') setInspectorTab('text');

    const originX = e.clientX;
    const origStart = clip.start;
    const origDur = clip.duration;

    const onMove = (me: MouseEvent) => {
      const dx = me.clientX - originX;
      const dt = dx / pxPerSec;
      setClips((prev) =>
        prev.map((c) => {
          if (c.id !== clip.id) return c;
          if (mode === 'move') {
            return { ...c, start: Math.max(0, Number((origStart + dt).toFixed(2))) };
          }
          return { ...c, duration: Math.max(0.5, Number((origDur + dt).toFixed(2))) };
        })
      );
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Local E:\FilmCraft-Lite folder picker handler (UNLIMITED files)
  const handlePickLocalFilmCraftFolder = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length === 0) return;
    const mapped = picked.map((f) => {
      const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
      const isVid = f.type.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/i.test(f.name);
      const isImg = f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(f.name);
      const isAud = f.type.startsWith('audio/') || /\.(mp3|wav|m4a|ogg)$/i.test(f.name);
      const kind: 'video' | 'image' | 'audio' | 'code' = isVid
        ? 'video'
        : isImg
        ? 'image'
        : isAud
        ? 'audio'
        : 'code';
      return {
        name: f.name,
        path: rel,
        kind,
        url: kind !== 'code' ? URL.createObjectURL(f) : undefined,
      };
    });
    setLocalFolderFiles(mapped);

    // Automatically push ALL discovered videos/images/audio into the integrated Media Bin (no limit)
    const mediaFound: MediaBinItem[] = mapped
      .filter((m): m is typeof m & { kind: 'video' | 'image' | 'audio'; url: string } => m.kind !== 'code' && Boolean(m.url))
      .map((m, idx) => ({
        id: `fc-local-${Date.now()}-${idx}`,
        name: m.name.replace(/\.[^/.]+$/, '').slice(0, 26),
        kind: m.kind,
        src: m.url,
        duration: m.kind === 'image' ? 4 : 6,
        sourceLabel: 'E:\\FilmCraft-Lite',
      }));
    if (mediaFound.length > 0) {
      setMediaBin((prev) => [...mediaFound, ...prev]);
    }
    e.target.value = '';
  };

  const handleConnectLocalUrl = () => {
    const clean = localAppUrl.trim();
    if (!clean) return;
    try {
      localStorage.setItem('adflow_filmcraft_local_url', clean);
    } catch {
      // ignore
    }
    setEmbedActiveUrl(clean);
  };

  const localLaunchCmd = 'cd /d E:\\FilmCraft-Lite && npm run dev -- --port 5173';
  const folderInputAttrs = {
    webkitdirectory: '',
    directory: '',
  } as unknown as React.InputHTMLAttributes<HTMLInputElement>;

  const TRACKS: { id: TrackId; label: string; color: string; hint: string }[] = [
    { id: 'T1', label: 'T1 · Titres', color: '#E7C796', hint: 'Titres & sous-titres' },
    { id: 'V2', label: 'V2 · Overlay', color: '#A855F7', hint: 'PiP / B-Roll' },
    { id: 'V1', label: 'V1 · Vidéo', color: '#E11D64', hint: 'Piste principale' },
    { id: 'A1', label: 'A1 · Audio', color: '#10B981', hint: 'Voix-off / Musique' },
  ];

  return (
    <div className="space-y-5">
      {/* Hidden file inputs */}
      <input ref={videoInputRef} type="file" accept="video/*" multiple onChange={(e) => handleFileUpload(e, 'video')} className="hidden" />
      <input ref={imageInputRef} type="file" accept="image/*" multiple onChange={(e) => handleFileUpload(e, 'image')} className="hidden" />
      <input ref={audioInputRef} type="file" accept="audio/*" multiple onChange={(e) => handleFileUpload(e, 'audio')} className="hidden" />
      <input
        ref={localFolderInputRef}
        type="file"
        multiple
        onChange={handlePickLocalFilmCraftFolder}
        className="hidden"
        {...folderInputAttrs}
      />

      {/* Pro Editor Header & Mode Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            HEYDERN · Éditeur Pro Multi-Pistes Illimité (Durée, Clips & Export 720p/1080p/4K)
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            Éditeur Pro — Montage Sans Limite
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-white/10 bg-[#140F12] p-1">
            <button
              type="button"
              onClick={() => setEditorMode('integrated')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                editorMode === 'integrated'
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#A896A0] hover:text-white'
              }`}
            >
              <Clapperboard className="h-3.5 w-3.5" />
              <span>FilmCraft-Lite Intégré</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorMode('local-bridge')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                editorMode === 'local-bridge'
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#A896A0] hover:text-white'
              }`}
            >
              <FolderSync className="h-3.5 w-3.5" />
              <span>Mon Dossier E:\FilmCraft-Lite</span>
            </button>
          </div>

          {onGoToPublish && (
            <button
              type="button"
              onClick={onGoToPublish}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E7C796]/45 bg-[#1A1317] px-4 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer whitespace-nowrap"
            >
              <span>Publier</span>
            </button>
          )}
        </div>
      </div>

      {/* Blackmagic Design DaVinci Resolve Studio 19 Integration (Cut, Edit, Color, Fusion, Fairlight, Deliver) */}
      <DaVinciResolvePanel
        projectName={project.brief.productName || project.name || 'HEYDERN_Campaign'}
        onApplyColorGradeToEditor={(grade: { brightness: number; contrast: number; saturation: number; warmth: number }) => {
          if (selectedClipId) {
            updateSelectedClip({
              brightness: Math.max(50, Math.min(160, grade.brightness)),
              contrast: Math.max(50, Math.min(160, grade.contrast)),
              saturation: Math.max(40, Math.min(180, grade.saturation)),
              warmth: Math.max(-50, Math.min(50, grade.warmth)),
            });
          }
        }}
      />

      {/* MODE 2: LOCAL E:\FilmCraft-Lite BRIDGE */}
      {editorMode === 'local-bridge' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    1. Connecter l’application locale E:\FilmCraft-Lite en direct
                  </h2>
                  <p className="text-xs text-[#A896A0] mt-1">
                    Votre navigateur cloud ne peut pas lire directement votre disque <span className="font-mono text-[#E7C796]">E:\FilmCraft-Lite</span> pour des raisons de sécurité. Lancez votre serveur local FilmCraft-Lite puis affichez-le ici en plein écran :
                  </p>
                </div>
                <Link2 className="h-5 w-5 text-[#E7C796] shrink-0" />
              </div>

              <div className="rounded-lg bg-[#0D0B0E] border border-white/8 p-3.5 flex items-center justify-between gap-3">
                <code className="text-xs font-mono text-[#E7C796] truncate">{localLaunchCmd}</code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(localLaunchCmd);
                    setCopiedCmd(true);
                    setTimeout(() => setCopiedCmd(false), 1800);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {copiedCmd ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedCmd ? 'Copié' : 'Copier'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="url"
                  value={localAppUrl}
                  onChange={(e) => setLocalAppUrl(e.target.value)}
                  placeholder="http://localhost:5173"
                  className="h-10 flex-1 min-w-[220px] rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-mono text-white focus:border-[#E11D64] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleConnectLocalUrl}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Charger dans l’Éditeur Pro</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9B8992]">
                <span>Ports rapides :</span>
                {['http://localhost:5173', 'http://localhost:3001', 'http://localhost:8080', 'http://127.0.0.1:4173'].map(
                  (presetUrl) => (
                    <button
                      key={presetUrl}
                      type="button"
                      onClick={() => {
                        setLocalAppUrl(presetUrl);
                        setEmbedActiveUrl(presetUrl);
                      }}
                      className="rounded-md border border-white/10 bg-[#1B1418] px-2.5 py-1 font-mono text-[#D6C6CE] hover:border-[#E7C796]/60 hover:text-white cursor-pointer"
                    >
                      {presetUrl.replace('http://', '')}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  2. Importer le dossier E:\FilmCraft-Lite depuis votre PC
                </h2>
                <p className="text-xs text-[#A896A0] mt-1">
                  Sélectionnez votre dossier <span className="font-mono text-[#E7C796]">E:\FilmCraft-Lite</span> : tous les médias (vidéos, images, sons) seront chargés automatiquement dans l’Éditeur Pro intégré.
                </p>
              </div>

              <button
                type="button"
                onClick={() => localFolderInputRef.current?.click()}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E7C796]/50 bg-[#1B1418] px-4 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
              >
                <FolderOpen className="h-4 w-4" />
                <span>Sélectionner le dossier E:\FilmCraft-Lite</span>
              </button>

              {localFolderFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-400 font-semibold tabular-nums">
                      {localFolderFiles.length} fichier(s) détecté(s)
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditorMode('integrated')}
                      className="text-[#E7C796] hover:underline font-semibold cursor-pointer"
                    >
                      Ouvrir dans FilmCraft Intégré →
                    </button>
                  </div>
                  <div className="max-h-36 overflow-y-auto rounded-lg border border-white/8 bg-[#0D0B0E] divide-y divide-white/5 text-[11px]">
                    {localFolderFiles.slice(0, 25).map((f, i) => (
                      <div key={i} className="flex items-center justify-between px-3 py-1.5 gap-2">
                        <span className="truncate text-[#D6C6CE] font-mono">{f.path}</span>
                        <span className="text-[#9B8992] uppercase shrink-0">{f.kind}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {embedActiveUrl ? (
            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0A080B]">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#140F12] border-b border-white/8 text-xs">
                <span className="font-mono text-[#E7C796] truncate">
                  FilmCraft-Lite Local · {embedActiveUrl}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEmbedActiveUrl(embedActiveUrl + (embedActiveUrl.includes('?') ? '&' : '?') + 'r=' + Date.now())}
                    className="inline-flex h-7 items-center gap-1 rounded border border-white/12 px-2.5 text-[11px] text-white hover:border-[#E11D64] cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Actualiser</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmbedActiveUrl(null)}
                    className="inline-flex h-7 items-center rounded border border-white/12 px-2.5 text-[11px] text-[#A896A0] hover:text-white cursor-pointer"
                  >
                    Fermer
                  </button>
                </div>
              </div>
              <iframe
                src={embedActiveUrl}
                title="FilmCraft-Lite Local"
                className="w-full h-[720px] bg-black"
                allow="camera; microphone; fullscreen; clipboard-read; clipboard-write"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-white/8 bg-[#140F12] p-8 text-center space-y-3">
              <Clapperboard className="h-8 w-8 text-[#E7C796] mx-auto" />
              <p className="text-sm font-semibold text-white">
                Prêt à charger votre serveur local FilmCraft-Lite ou à monter directement ici
              </p>
              <p className="text-xs text-[#A896A0] max-w-xl mx-auto">
                Cliquez sur <strong>Charger dans l’Éditeur Pro</strong> une fois votre serveur local démarré, ou basculez sur <strong>FilmCraft-Lite Intégré</strong> pour monter immédiatement en multi-pistes dans HEYDERN.
              </p>
              <button
                type="button"
                onClick={() => setEditorMode('integrated')}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Utiliser FilmCraft-Lite Intégré maintenant</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 1: INTEGRATED FILMCRAFT-LITE PRO NLE STUDIO */}
      {editorMode === 'integrated' && (
        <div className="space-y-4">
          {/* Top Action Ribbon */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#140F12] border border-white/8 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
              >
                <Film className="h-3.5 w-3.5" />
                <span>+ Vidéo</span>
              </button>
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-[#E11D64]/60 cursor-pointer whitespace-nowrap"
              >
                <ImagePlus className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>+ Images</span>
              </button>
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-[#E11D64]/60 cursor-pointer whitespace-nowrap"
              >
                <Music className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>+ Audio</span>
              </button>
              <button
                type="button"
                onClick={handleImportFromAdFlowProject}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1D161A] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Importer Projet</span>
              </button>
              <button
                type="button"
                onClick={handleAutoAssembleWorkspace}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E11D64]/45 bg-[#E11D64]/15 px-3 text-xs font-semibold text-white hover:bg-[#E11D64]/30 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>Auto-Montage Dossiers</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSaveProTimeline()}
                disabled={savingTimeline}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-[#D6C6CE] hover:border-[#E7C796]/60 hover:text-white cursor-pointer whitespace-nowrap"
              >
                {savingTimeline ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderOpen className="h-3.5 w-3.5 text-[#E7C796]" />}
                <span>Sauver (08_projets)</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Format Switcher */}
              <div className="inline-flex rounded-lg border border-white/10 bg-[#0D0B0E] p-0.5">
                {(Object.keys(CANVAS_SIZES) as AdFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                      format === fmt ? 'bg-[#251C21] text-white' : 'text-[#9B8992] hover:text-white'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>

              {/* Resolution Switcher (720p / 1080p / 4K) */}
              <div className="inline-flex rounded-lg border border-white/10 bg-[#0D0B0E] p-0.5">
                {(['720p', '1080p', '4k'] as VideoExportQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setExportQuality(q)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase transition-colors cursor-pointer ${
                      exportQuality === q ? 'bg-[#E11D64] text-white' : 'text-[#9B8992] hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void handleExportProVideo()}
                disabled={exporting}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {exporting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span className="tabular-nums">Rendu {exportProgress}%</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    <span>Exporter Pro ({exportQuality.toUpperCase()})</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Social Media Resolution Bar + Safe Zones Toggle */}
          <SocialResolutionBar
            format={format}
            onChangeFormat={(fmt) => {
              setFormat(fmt);
              onChangeFormat?.(fmt);
            }}
            showSafeZones={showSafeZones}
            onToggleSafeZones={() => setShowSafeZones((s) => !s)}
            title="Résolution Réseaux Sociaux (Éditeur Pro) :"
          />

          {exportMessage && (
            <div className="rounded-lg border border-[#E7C796]/35 bg-[#181316] px-4 py-2.5 text-xs text-white flex flex-wrap items-center justify-between gap-2">
              <span>{exportMessage}</span>
              {lastExportUrl && (
                <a
                  href={lastExportUrl}
                  download={`filmcraft_pro_${format.replace(':', 'x')}.webm`}
                  className="text-[#E7C796] font-semibold hover:underline"
                >
                  Re-télécharger le fichier exporté
                </a>
              )}
            </div>
          )}

          {/* 3-Column Pro NLE Upper Workspace: Media Bin | Program Monitor | Pro Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* LEFT: MEDIA BIN & TITLES (3 cols) */}
            <section className="lg:col-span-3 rounded-xl bg-[#140F12] border border-white/8 p-4 flex flex-col max-h-[540px]">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0D0B0E] border border-white/6 mb-3">
                {(
                  [
                    { id: 'media', label: 'Médias' },
                    { id: 'workspace', label: 'Dossiers' },
                    { id: 'titles', label: 'Titres' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBinTab(t.id)}
                    className={`rounded-md py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                      binTab === t.id ? 'bg-[#251C21] text-white' : 'text-[#9B8992] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {binTab === 'media' && (
                  <>
                    {mediaBin.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-white/12 bg-[#0D0B0E] p-5 text-center space-y-2.5">
                        <Layers className="h-6 w-6 text-[#9B8992] mx-auto" />
                        <p className="text-xs text-[#A896A0]">
                          Médiathèque vide. Importez des vidéos, images ou sons depuis votre PC ou depuis le projet HEYDERN.
                        </p>
                        <button
                          type="button"
                          onClick={() => videoInputRef.current?.click()}
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#E11D64] px-3 text-[11px] font-semibold text-white cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Ajouter une vidéo</span>
                        </button>
                      </div>
                    ) : (
                      mediaBin.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-lg border border-white/8 bg-[#0D0B0E] p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white truncate">{item.name}</span>
                            <span className="text-[10px] font-mono text-[#E7C796] tabular-nums shrink-0">
                              {item.kind.toUpperCase()} · {item.duration}s
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {item.kind === 'audio' ? (
                              <button
                                type="button"
                                onClick={() => addMediaToTimeline(item, 'A1')}
                                className="rounded bg-emerald-600/20 border border-emerald-500/40 px-2 py-1 text-[10px] font-semibold text-emerald-300 hover:bg-emerald-600/35 cursor-pointer"
                              >
                                + Piste A1
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => addMediaToTimeline(item, 'V1')}
                                  className="rounded bg-[#E11D64]/20 border border-[#E11D64]/45 px-2 py-1 text-[10px] font-semibold text-white hover:bg-[#E11D64] cursor-pointer"
                                >
                                  + Piste V1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => addMediaToTimeline(item, 'V2')}
                                  className="rounded bg-purple-600/20 border border-purple-500/40 px-2 py-1 text-[10px] font-semibold text-purple-200 hover:bg-purple-600/40 cursor-pointer"
                                >
                                  + Overlay V2
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </>
                )}

                {binTab === 'workspace' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#9B8992]">
                      <span>Dossiers 01_images · 02_videos · 05_audio</span>
                      <button
                        type="button"
                        onClick={() => void loadWorkspaceAssets()}
                        className="text-[#E7C796] hover:underline cursor-pointer"
                      >
                        Actualiser
                      </button>
                    </div>
                    {loadingWorkspace ? (
                      <p className="text-xs text-[#9B8992] py-4 text-center">Chargement...</p>
                    ) : workspaceAssets.length === 0 ? (
                      <p className="text-xs text-[#9B8992] py-4 text-center">
                        Aucun média enregistré dans les sous-dossiers pour l’instant.
                      </p>
                    ) : (
                      workspaceAssets.map((f) => {
                        const kind: 'video' | 'image' | 'audio' =
                          f.folder === '02_videos'
                            ? 'video'
                            : f.folder === '05_audio'
                            ? 'audio'
                            : 'image';
                        const binObj: MediaBinItem = {
                          id: `ws-${f.folder}-${f.name}`,
                          name: f.name.replace(/\.[^/.]+$/, '').slice(0, 24),
                          kind,
                          src: f.url,
                          duration: kind === 'image' ? 4 : 6,
                          sourceLabel: f.folder,
                        };
                        return (
                          <div
                            key={`${f.folder}/${f.name}`}
                            className="rounded-lg border border-white/8 bg-[#0D0B0E] p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-white truncate">{f.name}</p>
                              <p className="text-[10px] font-mono text-[#9B8992]">{f.folder}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                addMediaToTimeline(binObj, kind === 'audio' ? 'A1' : 'V1')
                              }
                              className="rounded bg-[#E11D64] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#C81757] shrink-0 cursor-pointer"
                            >
                              + Timeline
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {binTab === 'titles' && (
                  <div className="space-y-2">
                    {TITLE_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => addTitlePresetToTimeline(preset)}
                        className="w-full text-left rounded-lg border border-white/8 bg-[#0D0B0E] p-3 hover:border-[#E7C796]/60 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{preset.name}</span>
                          <span className="text-[10px] font-mono text-[#E7C796] tabular-nums">
                            {preset.duration}s
                          </span>
                        </div>
                        <p className="text-[11px] text-[#A896A0] truncate mt-1">
                          {preset.textContent}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* CENTER: PROGRAM MONITOR & TRANSPORT (5 cols) */}
            <section className="lg:col-span-5 rounded-xl bg-[#140F12] border border-white/8 p-4 flex flex-col items-center justify-between gap-3">
              <div className="w-full flex items-center justify-between text-xs text-[#A896A0]">
                <span className="font-semibold text-white">
                  Moniteur Programme · {CANVAS_SIZES[format].label}
                </span>
                <span className="font-mono text-[#E7C796] tabular-nums">
                  {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
                </span>
              </div>

              <div className="w-full flex-1 flex items-center justify-center rounded-lg bg-[#080609] border border-white/8 p-3 min-h-[360px]">
                <canvas
                  ref={canvasRef}
                  className="max-h-[380px] max-w-full rounded-md shadow-lg bg-black"
                  style={{
                    aspectRatio: `${CANVAS_SIZES[format].w} / ${CANVAS_SIZES[format].h}`,
                  }}
                />
              </div>

              {/* Transport Controls */}
              <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentTime(0);
                    }}
                    title="Début"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0D0B0E] text-white hover:border-[#E11D64] cursor-pointer"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    <span>{isPlaying ? 'Pause' : 'Lecture'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentTime((t) => Math.min(totalDuration, Number((t + 1).toFixed(2))))}
                    title="+1 seconde"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0D0B0E] text-white hover:border-[#E11D64] cursor-pointer"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSplitAtPlayhead}
                    title="Couper le clip sous la tête de lecture (Rasoir)"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796]/60 cursor-pointer"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    <span>Couper</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateSelected}
                    disabled={!selectedClip}
                    title="Dupliquer le clip sélectionné"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#1B1418] text-white hover:border-white/30 disabled:opacity-40 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    disabled={!selectedClip}
                    title="Supprimer le clip sélectionné"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#1B1418] text-rose-300 hover:border-rose-500/60 disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* RIGHT: PRO INSPECTOR (4 cols) */}
            <aside className="lg:col-span-4 rounded-xl bg-[#140F12] border border-white/8 p-4 flex flex-col max-h-[540px]">
              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#0D0B0E] border border-white/6 mb-4">
                {(
                  [
                    { id: 'clip', label: 'Clip', icon: Sliders },
                    { id: 'ae-ai', label: 'AE & IA', icon: Sparkles },
                    { id: 'color', label: 'LUT', icon: Palette },
                    { id: 'text', label: 'Titre', icon: Type },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInspectorTab(tab.id)}
                      className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                        inspectorTab === tab.id
                          ? 'bg-[#251C21] text-white'
                          : 'text-[#9B8992] hover:text-white'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {!selectedClip ? (
                <div className="flex-1 flex items-center justify-center text-center text-xs text-[#9B8992] px-4">
                  Cliquez sur un clip dans la timeline ci-dessous pour ajuster sa durée, ses LUT cinéma, sa transition ou son texte.
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
                  <div className="flex items-center justify-between border-b border-white/8 pb-2.5">
                    <span className="font-semibold text-white truncate">{selectedClip.name}</span>
                    <span className="font-mono text-[11px] text-[#E7C796] shrink-0">
                      Piste {selectedClip.track}
                    </span>
                  </div>

                  {inspectorTab === 'clip' && (
                    <div className="space-y-3.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-[#B7A6AF] mb-1">Début (s)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={selectedClip.start}
                            onChange={(e) =>
                              updateSelectedClip({ start: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#B7A6AF] mb-1">Durée (s)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0.5"
                            value={selectedClip.duration}
                            onChange={(e) =>
                              updateSelectedClip({
                                duration: Math.max(0.5, Number(e.target.value) || 1),
                              })
                            }
                            className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] text-[#B7A6AF] mb-1">
                          <span>Échelle (Zoom)</span>
                          <span className="font-mono tabular-nums text-white">{selectedClip.scale}%</span>
                        </div>
                        <input
                          type="range"
                          min={25}
                          max={200}
                          value={selectedClip.scale}
                          onChange={(e) => updateSelectedClip({ scale: Number(e.target.value) })}
                          className="w-full accent-[#E11D64]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] text-[#B7A6AF] mb-1">
                          <span>Opacité</span>
                          <span className="font-mono tabular-nums text-white">{selectedClip.opacity}%</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={selectedClip.opacity}
                          onChange={(e) => updateSelectedClip({ opacity: Number(e.target.value) })}
                          className="w-full accent-[#E11D64]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] text-[#B7A6AF] mb-1">
                          <span>Vitesse</span>
                          <span className="font-mono tabular-nums text-white">{selectedClip.speed}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.5}
                          max={2}
                          step={0.1}
                          value={selectedClip.speed}
                          onChange={(e) => updateSelectedClip({ speed: Number(e.target.value) })}
                          className="w-full accent-[#E11D64]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#B7A6AF] mb-1.5">Transition Cinématique (After Effects)</label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {(
                            [
                              { id: 'none', label: 'Cut' },
                              { id: 'fade', label: 'Fondu' },
                              { id: 'zoom', label: 'Zoom' },
                              { id: 'slide', label: 'Slide' },
                              { id: 'glitch', label: 'Glitch' },
                              { id: 'zoom-blur', label: 'Zoom Blur' },
                              { id: 'whip-pan', label: 'Whip Pan' },
                              { id: 'flash', label: 'Flash' },
                            ] as const
                          ).map((tr) => (
                            <button
                              key={tr.id}
                              type="button"
                              onClick={() => updateSelectedClip({ transition: tr.id })}
                              className={`h-8 rounded-md border text-[10px] font-semibold cursor-pointer ${
                                selectedClip.transition === tr.id
                                  ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                                  : 'border-white/10 bg-[#0D0B0E] text-[#A896A0]'
                              }`}
                            >
                              {tr.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {inspectorTab === 'ae-ai' && (
                    <div className="space-y-4">
                      <div className="rounded-lg border border-[#E11D64]/35 bg-[#0D0B0E] p-3 space-y-2.5">
                        <p className="text-[11px] font-bold text-[#E7C796] uppercase tracking-wider">
                          Keyframes & Courbes d’Animation
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: 'linear', label: 'Linear' },
                              { id: 'ease-in-out', label: 'Ease In/Out' },
                              { id: 'spring', label: 'Spring' },
                            ] as const
                          ).map((curve) => (
                            <button
                              key={curve.id}
                              type="button"
                              onClick={() => updateSelectedClip({ easing: curve.id })}
                              className={`h-7 rounded border text-[10px] font-semibold cursor-pointer ${
                                (selectedClip.easing || 'ease-in-out') === curve.id
                                  ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                                  : 'border-white/10 bg-[#140F12] text-[#A896A0]'
                              }`}
                            >
                              {curve.label}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] text-[#A896A0] mb-0.5">Pos X Début → Fin (%)</label>
                            <div className="flex gap-1">
                              <input
                                type="number"
                                min={-60}
                                max={60}
                                value={selectedClip.posX ?? 0}
                                onChange={(e) => updateSelectedClip({ posX: Number(e.target.value) || 0 })}
                                className="h-7 w-full rounded border border-white/10 bg-[#140F12] px-1.5 text-[11px] text-white"
                              />
                              <input
                                type="number"
                                min={-60}
                                max={60}
                                value={selectedClip.endPosX ?? selectedClip.posX ?? 0}
                                onChange={(e) => updateSelectedClip({ endPosX: Number(e.target.value) || 0 })}
                                className="h-7 w-full rounded border border-white/10 bg-[#140F12] px-1.5 text-[11px] text-white"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-[10px] text-[#A896A0] mb-0.5">Zoom Fin (%) / Rot (°)</label>
                            <div className="flex gap-1">
                              <input
                                type="number"
                                min={30}
                                max={220}
                                value={selectedClip.endScale ?? selectedClip.scale}
                                onChange={(e) => updateSelectedClip({ endScale: Number(e.target.value) || 100 })}
                                className="h-7 w-full rounded border border-white/10 bg-[#140F12] px-1.5 text-[11px] text-white"
                              />
                              <input
                                type="number"
                                min={-180}
                                max={180}
                                value={selectedClip.endRotation ?? 0}
                                onChange={(e) => updateSelectedClip({ endRotation: Number(e.target.value) || 0 })}
                                className="h-7 w-full rounded border border-white/10 bg-[#140F12] px-1.5 text-[11px] text-white"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 space-y-2.5">
                        <p className="text-[11px] font-bold text-[#E7C796] uppercase tracking-wider">
                          VFX Cinéma & Speed Ramp
                        </p>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#B7A6AF]">
                            <span>Flou de mouvement (Motion Blur)</span>
                            <span className="font-mono text-white">{selectedClip.motionBlur ?? 0}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={selectedClip.motionBlur ?? 0}
                            onChange={(e) => updateSelectedClip({ motionBlur: Number(e.target.value) })}
                            className="w-full accent-[#E11D64]"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#B7A6AF]">
                            <span>Vignette Cinématique</span>
                            <span className="font-mono text-white">{selectedClip.vignette ?? 0}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={90}
                            value={selectedClip.vignette ?? 0}
                            onChange={(e) => updateSelectedClip({ vignette: Number(e.target.value) })}
                            className="w-full accent-[#E11D64]"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#B7A6AF]">
                            <span>Grain Pellicule 35mm</span>
                            <span className="font-mono text-white">{selectedClip.filmGrain ?? 0}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={selectedClip.filmGrain ?? 0}
                            onChange={(e) => updateSelectedClip({ filmGrain: Number(e.target.value) })}
                            className="w-full accent-[#E11D64]"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[10px] text-[#B7A6AF]">
                            <span>Speed Ramp (0.25x – 4x)</span>
                            <span className="font-mono text-white">{selectedClip.speed}x</span>
                          </div>
                          <input
                            type="range"
                            min={0.25}
                            max={4}
                            step={0.25}
                            value={selectedClip.speed}
                            onChange={(e) => updateSelectedClip({ speed: Number(e.target.value) })}
                            className="w-full accent-[#E11D64]"
                          />
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 space-y-2">
                        <p className="text-[11px] font-bold text-[#E7C796] uppercase tracking-wider">
                          Options IA Studio & Motion Graphics
                        </p>
                        <label className="flex items-center justify-between text-[11px] text-[#D6C6CE] cursor-pointer">
                          <span>Suppression Arrière-Plan IA (Chroma/Luma)</span>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedClip.aiBgRemove)}
                            onChange={(e) => updateSelectedClip({ aiBgRemove: e.target.checked })}
                            className="accent-[#E11D64]"
                          />
                        </label>
                        <label className="flex items-center justify-between text-[11px] text-[#D6C6CE] cursor-pointer">
                          <span>Auto-Reframe Intelligent 9:16</span>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedClip.aiAutoReframe)}
                            onChange={(e) => updateSelectedClip({ aiAutoReframe: e.target.checked })}
                            className="accent-[#E11D64]"
                          />
                        </label>
                        <label className="flex items-center justify-between text-[11px] text-[#D6C6CE] cursor-pointer">
                          <span>Stabilisation Optique</span>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedClip.stabilize)}
                            onChange={(e) => updateSelectedClip({ stabilize: e.target.checked })}
                            className="accent-[#E11D64]"
                          />
                        </label>
                        <label className="flex items-center justify-between text-[11px] text-[#D6C6CE] cursor-pointer">
                          <span>Sous-titres Dynamiques Word-Time (Karaoké)</span>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedClip.wordTimeSubtitles)}
                            onChange={(e) => updateSelectedClip({ wordTimeSubtitles: e.target.checked })}
                            className="accent-[#E11D64]"
                          />
                        </label>

                        <div className="pt-1.5">
                          <label className="block text-[10px] text-[#A896A0] mb-1">Overlay Motion Graphics (Remotion / HUD)</label>
                          <select
                            value={motionOverlay}
                            onChange={(e) => setMotionOverlay(e.target.value as MotionOverlayPreset)}
                            className="h-8 w-full rounded border border-white/12 bg-[#140F12] px-2 text-[11px] text-white"
                          >
                            <option value="none">Aucun overlay global</option>
                            <option value="lower-third">Lower-Third Marque Animé</option>
                            <option value="streamer-hud">HUD Streamer / Gamer (● LIVE CLIP)</option>
                            <option value="marketer-ticker">Bandeau Ticker Promo Marketer</option>
                            <option value="model-editorial">Cadre Editorial Luxe (Model)</option>
                          </select>
                        </div>

                        <button
                          type="button"
                          disabled={exportingAss}
                          onClick={async () => {
                            setExportingAss(true);
                            try {
                              const textClips = clips.filter((c) => c.kind === 'text');
                              const fmtAssTime = (sec: number) => {
                                const hVal = Math.floor(sec / 3600);
                                const mVal = Math.floor((sec % 3600) / 60);
                                const sVal = (sec % 60).toFixed(2).padStart(5, '0');
                                return `${hVal}:${String(mVal).padStart(2, '0')}:${sVal}`;
                              };
                              const events = textClips
                                .map(
                                  (tc) =>
                                    `Dialogue: 0,${fmtAssTime(tc.start)},${fmtAssTime(tc.start + tc.duration)},Default,,0,0,0,,{\\b1}${tc.textContent || tc.name}`
                                )
                                .join('\n');
                              const assContent = `[Script Info]\nTitle: ${project.name}\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Plus Jakarta Sans,58,&H00FFFFFF,&H00641DE1,&H00000000,&H80000000,-1,0,1,3,1,2,30,30,120,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n${events || 'Dialogue: 0,0:00:00.00,0:00:04.00,Default,,0,0,0,,HEYDERN Studio'}`;
                              await saveWorkspaceFile({
                                folder: '03_scripts',
                                filename: `subtitles_wordtime_${Date.now()}.ass`,
                                content: assContent,
                              });
                              setExportMessage('Fichier sous-titres Word-Time (.ASS) généré et enregistré dans 03_scripts/ !');
                            } catch (err) {
                              setExportMessage(err instanceof Error ? err.message : 'Erreur export .ASS');
                            } finally {
                              setExportingAss(false);
                            }
                          }}
                          className="mt-1 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{exportingAss ? 'Export .ASS...' : 'Exporter Sous-Titres Dynamiques (.ASS)'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {inspectorTab === 'color' && (
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-[11px] text-[#B7A6AF] mb-1.5">
                          Préréglages LUT Cinéma
                        </label>
                        <div className="grid grid-cols-1 gap-1.5">
                          {LUT_PRESETS.map((lut) => (
                            <button
                              key={lut.id}
                              type="button"
                              onClick={() => handleApplyLut(lut)}
                              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left cursor-pointer ${
                                selectedClip.lut === lut.id
                                  ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                                  : 'border-white/8 bg-[#0D0B0E] text-[#B7A6AF] hover:text-white'
                              }`}
                            >
                              <span className="font-medium">{lut.label}</span>
                              {selectedClip.lut === lut.id && (
                                <Check className="h-3.5 w-3.5 text-[#E7C796]" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      {(
                        [
                          { key: 'brightness', label: 'Luminosité', min: 50, max: 160 },
                          { key: 'contrast', label: 'Contraste', min: 60, max: 170 },
                          { key: 'saturation', label: 'Saturation', min: 0, max: 180 },
                          { key: 'warmth', label: 'Chaleur / Film', min: 0, max: 60 },
                        ] as const
                      ).map((slider) => (
                        <div key={slider.key}>
                          <div className="flex justify-between text-[11px] text-[#B7A6AF] mb-1">
                            <span>{slider.label}</span>
                            <span className="font-mono tabular-nums text-white">
                              {selectedClip[slider.key]}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={slider.min}
                            max={slider.max}
                            value={selectedClip[slider.key]}
                            onChange={(e) =>
                              updateSelectedClip({ [slider.key]: Number(e.target.value) })
                            }
                            className="w-full accent-[#E11D64]"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {inspectorTab === 'text' && (
                    <div className="space-y-3">
                      {selectedClip.kind !== 'text' ? (
                        <div className="space-y-2.5 text-center py-4">
                          <p className="text-[#A896A0]">
                            Sélectionnez un clip sur la piste <strong>T1 · Titres</strong> ou ajoutez un nouveau titre :
                          </p>
                          <button
                            type="button"
                            onClick={() => addTitlePresetToTimeline(TITLE_PRESETS[0])}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Ajouter un Titre sur T1</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <label className="block text-[11px] text-[#B7A6AF] mb-1">Texte principal</label>
                            <input
                              type="text"
                              value={selectedClip.textContent || ''}
                              onChange={(e) => updateSelectedClip({ textContent: e.target.value })}
                              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white focus:border-[#E11D64] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#B7A6AF] mb-1">Sous-titre</label>
                            <input
                              type="text"
                              value={selectedClip.subText || ''}
                              onChange={(e) => updateSelectedClip({ subText: e.target.value })}
                              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white focus:border-[#E11D64] focus:outline-none"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px] text-[#B7A6AF] mb-1">
                              <span>Taille police</span>
                              <span className="font-mono tabular-nums text-white">
                                {selectedClip.fontSize || 42}px
                              </span>
                            </div>
                            <input
                              type="range"
                              min={22}
                              max={72}
                              value={selectedClip.fontSize || 42}
                              onChange={(e) =>
                                updateSelectedClip({ fontSize: Number(e.target.value) })
                              }
                              className="w-full accent-[#E11D64]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#B7A6AF] mb-1">Position verticale</label>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  { id: 'top', label: 'Haut' },
                                  { id: 'center', label: 'Centre' },
                                  { id: 'bottom', label: 'Bas' },
                                ] as const
                              ).map((pos) => (
                                <button
                                  key={pos.id}
                                  type="button"
                                  onClick={() => updateSelectedClip({ textY: pos.id })}
                                  className={`h-8 rounded-md border text-[11px] font-semibold cursor-pointer ${
                                    selectedClip.textY === pos.id
                                      ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                                      : 'border-white/10 bg-[#0D0B0E] text-[#A896A0]'
                                  }`}
                                >
                                  {pos.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <label className="flex items-center gap-2 text-xs text-[#D6C6CE] cursor-pointer pt-1">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedClip.scrimBg)}
                              onChange={(e) => updateSelectedClip({ scrimBg: e.target.checked })}
                              className="accent-[#E11D64]"
                            />
                            <span>Bandeau de contraste (Scrim sombre)</span>
                          </label>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>

          {/* BOTTOM: INTERACTIVE MULTI-TRACK NLE TIMELINE */}
          <section className="rounded-xl bg-[#140F12] border border-white/8 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/8 bg-[#100C0F]">
              <div className="flex items-center gap-3 text-xs">
                <span className="font-semibold text-white">Timeline Multi-Pistes</span>
                <span className="text-[#9B8992] tabular-nums">
                  {clips.length} clip(s) · Glissez un clip pour déplacer ou tirez son bord droit pour ajuster sa durée
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPxPerSec((z) => Math.max(28, z - 12))}
                  title="Dézoomer timeline"
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#1B1418] text-white hover:border-[#E11D64] cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-mono text-[#A896A0] tabular-nums w-14 text-center">
                  {pxPerSec}px/s
                </span>
                <button
                  type="button"
                  onClick={() => setPxPerSec((z) => Math.min(120, z + 12))}
                  title="Zoomer timeline"
                  className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/10 bg-[#1B1418] text-white hover:border-[#E11D64] cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex">
              {/* Track headers */}
              <div className="w-36 shrink-0 border-r border-white/8 bg-[#100C0F]">
                <div className="h-8 border-b border-white/8 px-3 flex items-center text-[10px] font-mono text-[#9B8992]">
                  TIMECODE
                </div>
                {TRACKS.map((tr) => {
                  const isMuted = mutedTracks[tr.id];
                  return (
                    <div
                      key={tr.id}
                      className="h-14 border-b border-white/6 px-3 flex items-center justify-between gap-1"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{tr.label}</p>
                        <p className="text-[10px] text-[#8F7D86] truncate">{tr.hint}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setMutedTracks((prev) => ({ ...prev, [tr.id]: !prev[tr.id] }))
                        }
                        title={isMuted ? 'Réactiver cette piste' : 'Masquer / couper cette piste'}
                        className={`p-1 rounded cursor-pointer ${
                          isMuted ? 'text-rose-400' : 'text-[#9B8992] hover:text-white'
                        }`}
                      >
                        {tr.id === 'A1' ? (
                          isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />
                        ) : isMuted ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Scrollable tracks area */}
              <div ref={timelineScrollRef} className="flex-1 overflow-x-auto relative bg-[#0B090C]">
                <div style={{ width: `${Math.max(820, totalDuration * pxPerSec)}px` }} className="relative">
                  {/* Ruler (clickable scrubbing) */}
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      setCurrentTime(Math.max(0, Math.min(totalDuration, Number((x / pxPerSec).toFixed(2)))));
                    }}
                    className="h-8 border-b border-white/8 relative cursor-pointer select-none bg-[#120D11]"
                  >
                    {Array.from({ length: totalDuration + 1 }).map((_, sec) => (
                      <div
                        key={sec}
                        style={{ left: `${sec * pxPerSec}px` }}
                        className="absolute top-0 bottom-0 border-l border-white/10 pl-1 text-[10px] font-mono text-[#8F7D86] tabular-nums"
                      >
                        {sec}s
                      </div>
                    ))}
                  </div>

                  {/* Tracks */}
                  {TRACKS.map((tr) => {
                    const trackClips = clips.filter((c) => c.track === tr.id);
                    return (
                      <div
                        key={tr.id}
                        className="h-14 border-b border-white/6 relative"
                      >
                        {trackClips.map((clip) => {
                          const isSelected = clip.id === selectedClipId;
                          return (
                            <div
                              key={clip.id}
                              onMouseDown={(e) => startClipDrag(e, clip, 'move')}
                              style={{
                                left: `${clip.start * pxPerSec}px`,
                                width: `${Math.max(32, clip.duration * pxPerSec)}px`,
                                borderColor: isSelected ? '#FFFFFF' : tr.color,
                                backgroundColor: isSelected
                                  ? `${tr.color}40`
                                  : `${tr.color}22`,
                              }}
                              className="absolute top-1.5 bottom-1.5 rounded-md border px-2 flex items-center justify-between select-none cursor-grab active:cursor-grabbing overflow-hidden"
                            >
                              <span className="text-[11px] font-semibold text-white truncate pr-2">
                                {clip.name}
                              </span>
                              <span className="text-[10px] font-mono text-white/80 tabular-nums shrink-0">
                                {clip.duration.toFixed(1)}s
                              </span>
                              {/* Right trim handle */}
                              <div
                                onMouseDown={(e) => startClipDrag(e, clip, 'trim-right')}
                                title="Glisser pour modifier la durée"
                                className="absolute right-0 top-0 bottom-0 w-2 bg-white/30 hover:bg-white cursor-ew-resize"
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}

                  {/* Playhead vertical line */}
                  <div
                    style={{ left: `${currentTime * pxPerSec}px` }}
                    className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#E11D64] z-20"
                  >
                    <div className="w-3 h-3 -ml-[5px] bg-[#E11D64] rotate-45 -mt-1.5" />
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
