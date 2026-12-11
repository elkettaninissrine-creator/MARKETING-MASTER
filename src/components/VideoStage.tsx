import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  Film,
  FolderOpen,
  Frame,
  Layers,
  Loader2,
  Pause,
  PenTool,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FORMAT_SPECS, getRenderDimensions, getSceneSegments, getTotalDuration } from '../data/presets';
import { renderAdFrame } from '../lib/videoRenderer';
import { fetchWorkspaceFiles, saveWorkspaceFile, WorkspaceFileEntry } from '../services/studioApi';
import { AdFormat, CampaignProject } from '../types/campaign';

export interface VideoStageHandle {
  startExport: (opts?: { silentDownload?: boolean; filenamePrefix?: string; onComplete?: (url: string) => void }) => void;
  jumpToTime: (seconds: number) => void;
  capturePng: () => void;
}

export interface RenderedMp4Info {
  url: string;
  filename: string;
  sizeBytes?: number;
  durationSec?: number;
  width?: number;
  height?: number;
  engine?: string;
  hasAudio?: boolean;
  outputFolder?: '02_videos' | '06_exports';
}

export interface ExportStatus {
  exporting: boolean;
  progress: number;
  lastUrl: string | null;
  ext: string;
  sizeMb?: string;
  format?: AdFormat;
  error?: string;
}

interface VideoStageProps {
  project: CampaignProject;
  onToggleAudio: () => void;
  onExportStateChange: (state: ExportStatus) => void;
  onUpdateScript?: (script: CampaignProject['script']) => void;
  showSafeZones?: boolean;
  onToggleSafeZones?: () => void;
  latestRenderedMp4?: RenderedMp4Info | null;
  onSelectMp4?: (mp4: RenderedMp4Info) => void;
}

function formatSeconds(sec: number, maxDur: number): string {
  const clamped = Math.max(0, Math.min(maxDur, sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

const VideoStageInner = React.forwardRef<VideoStageHandle, VideoStageProps>(
  (
    {
      project,
      onToggleAudio,
      onExportStateChange,
      onUpdateScript,
      showSafeZones: controlledSafeZones,
      onToggleSafeZones,
      latestRenderedMp4,
      onSelectMp4,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const mp4PlayerRef = useRef<HTMLVideoElement | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const imagesRef = useRef<Record<string, HTMLImageElement>>({});
    const logoImgRef = useRef<HTMLImageElement | null>(null);

    // Audio graph refs for capturing real soundtrack into exported video
    const audioCtxRef = useRef<AudioContext | null>(null);
    const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
    const videoGainRef = useRef<GainNode | null>(null);
    const customAudioGainRef = useRef<GainNode | null>(null);
    const connectedVideoElRef = useRef<HTMLVideoElement | null>(null);
    const connectedAudioElRef = useRef<HTMLAudioElement | null>(null);

    const [isPlaying, setIsPlaying] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [internalSafeZones, setInternalSafeZones] = useState(false);
    const [showTextEditor, setShowTextEditor] = useState(false);
    const [viewMode, setViewMode] = useState<'canvas' | 'mp4'>('canvas');
    const [mp4Duration, setMp4Duration] = useState<number>(0);
    const [mp4Error, setMp4Error] = useState<string | null>(null);

    // 06_exports/ inline drawer state
    const [showExportsDrawer, setShowExportsDrawer] = useState(false);
    const [exportsFiles, setExportsFiles] = useState<WorkspaceFileEntry[]>([]);
    const [loadingExports, setLoadingExports] = useState(false);

    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [exportError, setExportError] = useState<string | null>(null);
    const [lastExport, setLastExport] = useState<{
      url: string;
      ext: string;
      sizeMb: string;
      format: AdFormat;
    } | null>(null);

    const showSafeZones =
      typeof controlledSafeZones === 'boolean' ? controlledSafeZones : internalSafeZones;
    const toggleSafeZones = useCallback(() => {
      if (onToggleSafeZones) onToggleSafeZones();
      else setInternalSafeZones((v) => !v);
    }, [onToggleSafeZones]);

    const activeMp4Url = latestRenderedMp4?.url || project.videoSrc || null;
    const activeMp4BaseUrl = activeMp4Url ? activeMp4Url.split('?')[0] : null;
    const activeMp4Filename =
      latestRenderedMp4?.filename ||
      (activeMp4BaseUrl ? activeMp4BaseUrl.split('/').pop() || 'hidern-video.mp4' : 'hidern-video.mp4');

    const timeRef = useRef(0);
    const isPlayingRef = useRef(true);
    const isExportingRef = useRef(false);
    const showSafeZonesRef = useRef(false);
    const viewModeRef = useRef<'canvas' | 'mp4'>('canvas');
    const lastFrameTsRef = useRef<number | null>(null);
    const lastUiSyncTsRef = useRef<number>(0);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const recordedChunksRef = useRef<Blob[]>([]);
    const exportCallbackRef = useRef<((url: string) => void) | null>(null);
    const exportSilentRef = useRef(false);
    const exportPrefixRef = useRef<string>('');

    showSafeZonesRef.current = showSafeZones;
    viewModeRef.current = viewMode;

    const latestProjectRef = useRef(project);
    latestProjectRef.current = project;

    const totalDuration = useMemo(
      () => getTotalDuration(project.pacing, project.customDurationSec),
      [project.pacing, project.customDurationSec]
    );
    const segments = useMemo(
      () => getSceneSegments(project.pacing, project.customDurationSec),
      [project.pacing, project.customDurationSec]
    );
    const effectiveDisplayDuration =
      viewMode === 'mp4' && mp4Duration > 0.2 ? mp4Duration : totalDuration;

    const loadExportsFolder = useCallback(async () => {
      setLoadingExports(true);
      try {
        const res = await fetchWorkspaceFiles('06_exports');
        const mp4s = (res.files || [])
          .filter((f) => /\.(mp4|webm|mov)$/i.test(f.name) && f.sizeBytes > 0)
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        setExportsFiles(mp4s);
      } catch {
        setExportsFiles([]);
      } finally {
        setLoadingExports(false);
      }
    }, []);

    // Auto-switch to real HTML5 MP4 player & refresh 06_exports/ whenever a fresh FFmpeg/ffprobe-verified MP4 completes
    useEffect(() => {
      if (latestRenderedMp4?.url) {
        setMp4Error(null);
        setViewMode('mp4');
        timeRef.current = 0;
        setCurrentTime(0);
        setIsPlaying(true);
        isPlayingRef.current = true;
        void loadExportsFolder();
        requestAnimationFrame(() => {
          const el = mp4PlayerRef.current;
          if (el) {
            el.load();
            el.play().catch(() => {
              // autoplay may be gated if unmuted; mute and retry seamlessly
              el.muted = true;
              el.play().catch(() => {});
            });
          }
        });
      }
    }, [latestRenderedMp4?.url, loadExportsFolder]);

    // Sync HTML5 MP4 player muted state & play/pause when active
    useEffect(() => {
      const mp4El = mp4PlayerRef.current;
      if (!mp4El || viewMode !== 'mp4' || !activeMp4Url) return;
      mp4El.muted = !project.includeAudio;
    }, [project.includeAudio, viewMode, activeMp4Url]);

    useEffect(() => {
      void loadExportsFolder();
    }, [loadExportsFolder]);

    useEffect(() => {
      if (showExportsDrawer) {
        void loadExportsFolder();
      }
    }, [showExportsDrawer, loadExportsFolder]);

    // Preload all variant images whenever variants change
    useEffect(() => {
      project.variants.forEach((variant) => {
        const existing = imagesRef.current[variant.id];
        if (existing && existing.src === variant.src) return;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          imagesRef.current[variant.id] = img;
        };
        img.src = variant.src;
      });
    }, [project.variants]);

    // Preload optional brand logo
    useEffect(() => {
      if (!project.logoSrc) {
        logoImgRef.current = null;
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        logoImgRef.current = img;
      };
      img.src = project.logoSrc;
    }, [project.logoSrc]);

    // Sync mute / gain whenever includeAudio or audioSrc changes
    useEffect(() => {
      const vid = videoRef.current;
      const aud = audioRef.current;
      const hasCustomAudio = Boolean(project.audioSrc);

      if (videoGainRef.current) {
        videoGainRef.current.gain.value = project.includeAudio && !hasCustomAudio ? 1 : 0;
      }
      if (customAudioGainRef.current) {
        customAudioGainRef.current.gain.value = project.includeAudio && hasCustomAudio ? 1 : 0;
      }

      if (vid && !connectedVideoElRef.current) {
        vid.muted = !project.includeAudio || hasCustomAudio;
      }
      if (aud && !connectedAudioElRef.current) {
        aud.muted = !project.includeAudio;
      }
    }, [project.includeAudio, project.audioSrc]);

    const syncMediaElements = (targetTime: number, playing: boolean) => {
      const p = latestProjectRef.current;
      const segs = getSceneSegments(p.pacing, p.customDurationSec);
      const scene1End = segs[0].end;
      const isScene1 = targetTime < scene1End;

      const vid = videoRef.current;
      if (vid && p.videoSrc) {
        const vidDur = vid.duration && Number.isFinite(vid.duration) ? vid.duration : 10;
        const rate = isScene1 ? Math.min(1.65, Math.max(1.0, vidDur / Math.max(3.5, scene1End))) : 1.0;
        if (Math.abs(vid.playbackRate - rate) > 0.05) {
          vid.playbackRate = rate;
        }
        const desiredVidTime = isScene1
          ? Math.min(vidDur - 0.12, targetTime * rate)
          : targetTime % vidDur;

        if (Math.abs(vid.currentTime - desiredVidTime) > 0.6) {
          try {
            vid.currentTime = desiredVidTime;
          } catch {
            // ignore before metadata
          }
        }
        if (playing) {
          if (vid.paused) {
            vid.play().catch(() => {
              vid.muted = true;
              vid.play().catch(() => {});
            });
          }
        } else if (!vid.paused) {
          vid.pause();
        }
      }

      const aud = audioRef.current;
      if (aud && p.audioSrc) {
        const audDur = aud.duration && Number.isFinite(aud.duration) ? aud.duration : 30;
        const desiredAudTime = targetTime % audDur;
        if (Math.abs(aud.currentTime - desiredAudTime) > 0.6) {
          try {
            aud.currentTime = desiredAudTime;
          } catch {
            // ignore
          }
        }
        if (playing) {
          if (aud.paused) {
            aud.play().catch(() => {});
          }
        } else if (!aud.paused) {
          aud.pause();
        }
      }
    };

    // Main 60fps requestAnimationFrame Canvas loop (throttled React state sync for zero lag)
    useEffect(() => {
      let rafId = 0;

      const tick = (now: number) => {
        if (lastFrameTsRef.current === null) {
          lastFrameTsRef.current = now;
        }
        const dt = Math.min(0.08, (now - lastFrameTsRef.current) / 1000);
        lastFrameTsRef.current = now;

        // Skip hidden canvas work when playing real HTML5 MP4 video and not exporting
        if (viewModeRef.current === 'mp4' && !isExportingRef.current) {
          rafId = requestAnimationFrame(tick);
          return;
        }

        const p = latestProjectRef.current;
        const dur = getTotalDuration(p.pacing, p.customDurationSec);

        if (isPlayingRef.current || isExportingRef.current) {
          timeRef.current += dt;
          if (timeRef.current >= dur) {
            if (isExportingRef.current) {
              timeRef.current = dur;
              finishExportRecording();
            } else {
              timeRef.current = 0;
              syncMediaElements(0, true);
            }
          }

          // Throttle React UI re-renders to ~11Hz (every 90ms) while keeping Canvas at 60fps
          if (now - lastUiSyncTsRef.current >= 90 || timeRef.current === 0 || isExportingRef.current) {
            lastUiSyncTsRef.current = now;
            setCurrentTime(timeRef.current);
          }

          if (isExportingRef.current) {
            const pct = Math.min(99, Math.round((timeRef.current / dur) * 100));
            setExportProgress(pct);
            onExportStateChange({
              exporting: true,
              progress: pct,
              lastUrl: lastExport?.url ?? null,
              ext: lastExport?.ext ?? 'webm',
            });
          }
        }

        const canvas = canvasRef.current;
        if (canvas) {
          const { width, height } = getRenderDimensions(p.format, p.exportQuality || '1080p');
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const heroVariant =
              p.variants.find((v) => v.id === p.heroVariantId) ||
              p.variants.find((v) => v.included) ||
              p.variants[0] ||
              null;

            renderAdFrame(ctx, {
              time: timeRef.current,
              format: p.format,
              pacing: p.pacing,
              customDurationSec: p.customDurationSec,
              exportQuality: p.exportQuality || '1080p',
              themeId: p.themeId,
              brief: p.brief,
              script: p.script,
              variants: p.variants,
              heroVariant,
              videoEl: p.videoSrc ? videoRef.current : null,
              logoImg: logoImgRef.current,
              images: imagesRef.current,
              // Never draw safe-zone guides into exported recordings
              showSafeZones: showSafeZonesRef.current && !isExportingRef.current,
            });
          }
        }

        rafId = requestAnimationFrame(tick);
      };

      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const ensureAudioCaptureStream = (): MediaStream | null => {
      const p = latestProjectRef.current;
      if (!p.includeAudio) return null;
      const vid = videoRef.current;
      const aud = audioRef.current;
      if (!p.audioSrc && !p.videoSrc) return null;

      try {
        if (!audioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
          audioDestRef.current = audioCtxRef.current.createMediaStreamDestination();
        }
        const ctx = audioCtxRef.current;
        const dest = audioDestRef.current;
        if (!dest) return null;

        if (vid && p.videoSrc && connectedVideoElRef.current !== vid) {
          const src = ctx.createMediaElementSource(vid);
          const gain = ctx.createGain();
          src.connect(gain);
          gain.connect(ctx.destination);
          gain.connect(dest);
          videoGainRef.current = gain;
          connectedVideoElRef.current = vid;
        }

        if (aud && p.audioSrc && connectedAudioElRef.current !== aud) {
          const src = ctx.createMediaElementSource(aud);
          const gain = ctx.createGain();
          src.connect(gain);
          gain.connect(ctx.destination);
          gain.connect(dest);
          customAudioGainRef.current = gain;
          connectedAudioElRef.current = aud;
        }

        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        if (videoGainRef.current) {
          videoGainRef.current.gain.value = p.audioSrc ? 0 : 1;
        }
        if (customAudioGainRef.current) {
          customAudioGainRef.current.gain.value = p.audioSrc ? 1 : 0;
        }
        if (vid) vid.muted = false;
        if (aud) aud.muted = false;

        return dest.stream;
      } catch {
        return null;
      }
    };

    const finishExportRecording = () => {
      if (!isExportingRef.current) return;
      isExportingRef.current = false;
      setIsExporting(false);
      isPlayingRef.current = false;
      setIsPlaying(false);
      syncMediaElements(
        getTotalDuration(latestProjectRef.current.pacing, latestProjectRef.current.customDurationSec),
        false
      );

      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }
    };

    const startExport = (opts?: {
      silentDownload?: boolean;
      filenamePrefix?: string;
      onComplete?: (url: string) => void;
    }) => {
      if (isExportingRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas || typeof MediaRecorder === 'undefined') {
        setExportError("Votre navigateur ne prend pas en charge l'export vidéo direct.");
        return;
      }

      exportCallbackRef.current = opts?.onComplete || null;
      exportSilentRef.current = Boolean(opts?.silentDownload);
      exportPrefixRef.current = opts?.filenamePrefix || '';

      setExportError(null);
      recordedChunksRef.current = [];

      const candidateTypes = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      const mimeType = candidateTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const quality = latestProjectRef.current.exportQuality || '1080p';
      const bitrate = quality === '4k' ? 14_000_000 : quality === '1080p' ? 9_500_000 : 6_500_000;

      try {
        const videoStream = canvas.captureStream(30);
        const audioStream = ensureAudioCaptureStream();
        const combinedTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
        if (audioStream) {
          combinedTracks.push(...audioStream.getAudioTracks());
        }
        const combinedStream = new MediaStream(combinedTracks);

        const recorder = new MediaRecorder(
          combinedStream,
          mimeType
            ? { mimeType, videoBitsPerSecond: bitrate }
            : { videoBitsPerSecond: bitrate }
        );

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, {
            type: mimeType || 'video/webm',
          });
          if (!blob || blob.size < 1024) {
            setExportProgress(0);
            onExportStateChange({
              exporting: false,
              progress: 0,
              lastUrl: null,
              ext,
              error: 'Export annulé : fichier vidéo vide (0 octet). Utilisez le moteur FFmpeg MP4 dans l’Agent Réalisateur ci-dessus.',
            });
            exportCallbackRef.current = null;
            return;
          }
          const url = URL.createObjectURL(blob);
          const sizeMb = (blob.size / (1024 * 1024)).toFixed(1);
          const p = latestProjectRef.current;
          const slug =
            (exportPrefixRef.current || p.brief.brandName || p.brief.productName || 'heydern-pub')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '') || 'heydern-pub';
          const fileName = `${slug}-${p.format.replace(':', 'x')}-${Date.now()}.${ext}`;

          setLastExport({ url, ext, sizeMb, format: p.format });
          setExportProgress(100);
          onExportStateChange({
            exporting: false,
            progress: 100,
            lastUrl: url,
            ext,
            sizeMb,
            format: p.format,
          });

          // Automatically archive exported video into 06_exports/ workspace folder
          const reader = new FileReader();
          reader.onload = async () => {
            try {
              const b64 = String(reader.result || '');
              await saveWorkspaceFile({ folder: '06_exports', filename: fileName, base64: b64 });
            } catch {
              // ignore archive errors for oversized local-only blobs
            }
          };
          reader.readAsDataURL(blob);

          if (!exportSilentRef.current) {
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }

          const cb = exportCallbackRef.current;
          exportCallbackRef.current = null;
          if (cb) cb(url);
        };

        recorderRef.current = recorder;

        timeRef.current = 0;
        setCurrentTime(0);
        lastFrameTsRef.current = performance.now();
        isExportingRef.current = true;
        setIsExporting(true);
        setExportProgress(0);
        isPlayingRef.current = true;
        setIsPlaying(true);

        onExportStateChange({ exporting: true, progress: 0, lastUrl: lastExport?.url ?? null, ext });
        syncMediaElements(0, true);
        recorder.start(250);
      } catch {
        setExportError("Impossible de démarrer l'export vidéo. Essayez de couper le son ou d'utiliser Chrome.");
        isExportingRef.current = false;
        setIsExporting(false);
        exportCallbackRef.current = null;
      }
    };

    const capturePng = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // Render one clean frame without safe zones before snapshot
      const p = latestProjectRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const heroVariant =
          p.variants.find((v) => v.id === p.heroVariantId) ||
          p.variants.find((v) => v.included) ||
          p.variants[0] ||
          null;
        renderAdFrame(ctx, {
          time: timeRef.current,
          format: p.format,
          pacing: p.pacing,
          customDurationSec: p.customDurationSec,
          exportQuality: p.exportQuality || '1080p',
          themeId: p.themeId,
          brief: p.brief,
          script: p.script,
          variants: p.variants,
          heroVariant,
          videoEl: p.videoSrc ? videoRef.current : null,
          logoImg: logoImgRef.current,
          images: imagesRef.current,
          showSafeZones: false,
        });
      }
      const slug =
        (p.brief.brandName || p.brief.productName || 'heydern-visuel')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'heydern-visuel';
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const fileName = `${slug}-visuel-${p.format.replace(':', 'x')}-${Date.now()}.png`;
      void saveWorkspaceFile({ folder: '01_images', filename: fileName, base64: dataUrl }).catch(() => {});
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    const jumpToTime = useCallback((sec: number) => {
      if (isExportingRef.current) return;
      const dur = getTotalDuration(
        latestProjectRef.current.pacing,
        latestProjectRef.current.customDurationSec
      );
      const clamped = Math.max(0, Math.min(dur - 0.05, sec));
      timeRef.current = clamped;
      setCurrentTime(clamped);

      if (viewModeRef.current === 'mp4' && mp4PlayerRef.current) {
        const vidDur =
          Number.isFinite(mp4PlayerRef.current.duration) && mp4PlayerRef.current.duration > 0.2
            ? mp4PlayerRef.current.duration
            : dur;
        const mapped = dur > 0 ? (clamped / dur) * vidDur : clamped;
        try {
          mp4PlayerRef.current.currentTime = Math.max(0, Math.min(vidDur - 0.05, mapped));
        } catch {
          // ignore seek error before metadata
        }
        return;
      }

      syncMediaElements(clamped, isPlayingRef.current);
    }, []);

    useImperativeHandle(ref, () => ({
      startExport: (opts) => {
        if (viewModeRef.current === 'mp4') {
          setViewMode('canvas');
          viewModeRef.current = 'canvas';
          if (mp4PlayerRef.current) mp4PlayerRef.current.pause();
        }
        startExport(opts);
      },
      jumpToTime,
      capturePng,
    }));

    const handleTogglePlay = useCallback(() => {
      if (isExportingRef.current) return;
      if (viewModeRef.current === 'mp4' && mp4PlayerRef.current) {
        const el = mp4PlayerRef.current;
        if (el.paused) {
          el.muted = !latestProjectRef.current.includeAudio;
          el.play().then(() => {
            setIsPlaying(true);
            isPlayingRef.current = true;
          }).catch(() => {});
        } else {
          el.pause();
          setIsPlaying(false);
          isPlayingRef.current = false;
        }
        return;
      }

      const dur = getTotalDuration(
        latestProjectRef.current.pacing,
        latestProjectRef.current.customDurationSec
      );
      const next = !isPlayingRef.current;
      if (next && timeRef.current >= dur - 0.1) {
        timeRef.current = 0;
        setCurrentTime(0);
      }
      isPlayingRef.current = next;
      setIsPlaying(next);
      lastFrameTsRef.current = performance.now();
      syncMediaElements(timeRef.current, next);
    }, []);

    const handleRestart = useCallback(() => {
      if (isExportingRef.current) return;
      timeRef.current = 0;
      setCurrentTime(0);
      isPlayingRef.current = true;
      setIsPlaying(true);

      if (viewModeRef.current === 'mp4' && mp4PlayerRef.current) {
        const el = mp4PlayerRef.current;
        try {
          el.currentTime = 0;
          el.muted = !latestProjectRef.current.includeAudio;
          void el.play().catch(() => {});
        } catch {
          // ignore
        }
        return;
      }

      lastFrameTsRef.current = performance.now();
      syncMediaElements(0, true);
    }, []);

    const timelineCurrentSec =
      viewMode === 'mp4' && mp4Duration > 0.2
        ? (currentTime / mp4Duration) * totalDuration
        : currentTime;

    const activeSceneIndex = segments.findIndex(
      (s, i) => timelineCurrentSec >= s.start && (timelineCurrentSec < s.end || i === segments.length - 1)
    );

    const spec = FORMAT_SPECS[project.format];

    return (
      <div className="flex flex-col gap-5">
        {/* Hidden Video & Custom Audio Sources for Canvas Compositing */}
        <video
          ref={videoRef}
          src={project.videoSrc || undefined}
          playsInline
          loop
          muted={!project.includeAudio || Boolean(project.audioSrc) || viewMode === 'mp4'}
          crossOrigin="anonymous"
          preload="auto"
          onCanPlay={() => {
            if (isPlayingRef.current && viewModeRef.current === 'canvas') {
              syncMediaElements(timeRef.current, true);
            }
          }}
          className="hidden"
        />
        <audio
          ref={audioRef}
          src={project.audioSrc || undefined}
          loop
          muted={!project.includeAudio || viewMode === 'mp4'}
          crossOrigin="anonymous"
          preload="auto"
          className="hidden"
        />

        {/* Preview Stage (Real HTML5 MP4 Player + Studio Canvas Preview) */}
        <div className="relative flex flex-col items-center justify-center rounded-xl bg-[#140F12] border border-white/8 px-4 py-5 sm:px-8 sm:py-6 min-h-[460px] lg:min-h-[560px]">
          {/* Mode Switcher + Verified MP4 Actions Header */}
          <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
            <div className="flex items-center gap-1.5 rounded-lg bg-[#0D0B0E] p-1 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setViewMode('canvas');
                  if (mp4PlayerRef.current) mp4PlayerRef.current.pause();
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  viewMode === 'canvas'
                    ? 'bg-[#E11D64] text-white'
                    : 'text-[#B7A6AF] hover:text-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Aperçu Canvas Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!activeMp4Url) return;
                  setMp4Error(null);
                  setViewMode('mp4');
                }}
                disabled={!activeMp4Url}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  viewMode === 'mp4'
                    ? 'bg-emerald-600 text-white'
                    : 'text-[#B7A6AF] hover:text-white'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Lecteur MP4 Réel
                {activeMp4Url && (
                  <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-300" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {latestRenderedMp4?.sizeBytes && latestRenderedMp4.sizeBytes > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 tabular-nums">
                  <CheckCircle2 className="h-3 w-3" />
                  MP4 Vérifié · {latestRenderedMp4.width || spec.width}×{latestRenderedMp4.height || spec.height} ·{' '}
                  {(latestRenderedMp4.durationSec || totalDuration).toFixed(1)}s ·{' '}
                  {Math.round(latestRenderedMp4.sizeBytes / 1024)} Ko
                </span>
              )}

              {activeMp4Url && (
                <a
                  href={activeMp4Url}
                  download={activeMp4Filename}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Télécharger MP4
                </a>
              )}

              <button
                type="button"
                onClick={() => setShowExportsDrawer((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  showExportsDrawer
                    ? 'border-[#E7C796]/60 bg-[#E7C796]/15 text-[#E7C796]'
                    : 'border-white/10 bg-[#1D161A] text-[#D8CCD2] hover:border-white/25 hover:text-white'
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                06_exports/ ({exportsFiles.length})
              </button>
            </div>
          </div>

          {/* Inline 06_exports/ Browser Drawer */}
          {showExportsDrawer && (
            <div className="mb-4 w-full rounded-xl border border-[#E7C796]/30 bg-[#0D0B0E] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-[#E7C796]" />
                  <p className="text-xs font-semibold text-white">
                    Dossier <span className="font-mono text-[#E7C796]">studio-workspace/06_exports/</span>
                  </p>
                  <span className="text-[10px] text-[#9B8992]">({exportsFiles.length} vidéo(s))</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void loadExportsFolder()}
                    disabled={loadingExports}
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#1D161A] px-2 py-1 text-[10px] text-[#D8CCD2] hover:text-white cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingExports ? 'animate-spin' : ''}`} />
                    Actualiser
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExportsDrawer(false)}
                    className="text-[#9B8992] hover:text-white cursor-pointer p-1"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {loadingExports ? (
                <p className="text-xs text-[#9B8992] py-2 flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Lecture de 06_exports/...
                </p>
              ) : exportsFiles.length === 0 ? (
                <p className="text-xs text-[#9B8992] py-2">
                  Aucun fichier MP4 dans 06_exports/ pour le moment. Lancez « Lot 3 MP4 » ou « Auto-Montage (1-Clic) » ci-dessus.
                </p>
              ) : (
                <div className="max-h-44 overflow-y-auto divide-y divide-white/5 rounded-lg border border-white/8 bg-[#140F12]">
                  {exportsFiles.slice(0, 12).map((file) => {
                    const isSelected = activeMp4BaseUrl === file.url;
                    const cacheBustedUrl = `${file.url}?t=${Date.now()}`;
                    return (
                      <div
                        key={file.name}
                        className={`flex items-center justify-between gap-2 px-3 py-2 text-[11px] ${
                          isSelected ? 'bg-emerald-500/10' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono font-medium text-white">{file.name}</p>
                          <p className="text-[10px] text-[#9B8992] tabular-nums">
                            {Math.round(file.sizeBytes / 1024)} Ko · {new Date(file.updatedAt).toLocaleString('fr-FR')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectMp4?.({
                                url: cacheBustedUrl,
                                filename: file.name,
                                sizeBytes: file.sizeBytes,
                                outputFolder: '06_exports',
                              });
                              setViewMode('mp4');
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600/80 hover:bg-emerald-500 px-2.5 py-1 text-[10px] font-semibold text-white cursor-pointer"
                          >
                            <Play className="h-3 w-3" /> Lire
                          </button>
                          <a
                            href={file.url}
                            download={file.name}
                            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 px-2 py-1 text-[10px] font-semibold text-white"
                          >
                            <Download className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Main Aspect-Ratio Preview Viewport */}
          <div
            className={`relative w-full overflow-hidden rounded-lg bg-black shadow-2xl shadow-black/70 ring-1 ring-white/10 ${spec.maxPreviewClass} ${spec.aspectClass}`}
          >
            {/* Studio Canvas Preview */}
            <canvas
              ref={canvasRef}
              width={spec.width}
              height={spec.height}
              onClick={handleTogglePlay}
              className={`block h-full w-full cursor-pointer object-contain ${
                viewMode === 'mp4' && activeMp4Url ? 'hidden' : ''
              }`}
              aria-label={`Aperçu vidéo publicitaire ${project.brief.brandName}`}
            />

            {/* Real HTML5 MP4 Player */}
            {viewMode === 'mp4' && activeMp4Url && (
              <div className="relative h-full w-full bg-black">
                <video
                  ref={mp4PlayerRef}
                  key={activeMp4Url}
                  src={activeMp4Url}
                  playsInline
                  autoPlay
                  loop
                  muted={!project.includeAudio}
                  onClick={handleTogglePlay}
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (Number.isFinite(dur) && dur > 0) setMp4Duration(dur);
                    setMp4Error(null);
                  }}
                  onTimeUpdate={(e) => {
                    const t = e.currentTarget.currentTime;
                    timeRef.current = t;
                    const now = performance.now();
                    if (now - lastUiSyncTsRef.current >= 90) {
                      lastUiSyncTsRef.current = now;
                      setCurrentTime(t);
                    }
                  }}
                  onPlay={() => {
                    setIsPlaying(true);
                    isPlayingRef.current = true;
                  }}
                  onPause={() => {
                    setIsPlaying(false);
                    isPlayingRef.current = false;
                  }}
                  onError={() => {
                    setMp4Error('Impossible de lire ce fichier MP4 dans le navigateur. Bascule vers l’aperçu Studio.');
                  }}
                  className="block h-full w-full cursor-pointer object-contain bg-black"
                />

                {mp4Error && (
                  <div className="absolute inset-x-3 bottom-3 rounded-lg border border-rose-500/40 bg-[#0D0B0E]/92 px-3 py-2 text-[11px] text-rose-200">
                    {mp4Error}
                  </div>
                )}

                {/* Safe-Zone Guide Overlay on Real MP4 Player */}
                {showSafeZones && (
                  <div className="pointer-events-none absolute inset-0 z-10">
                    <div
                      className="absolute border border-dashed border-white/55"
                      style={
                        project.format === '9:16'
                          ? { top: '11%', bottom: '18%', left: '5%', right: '14%' }
                          : { inset: '6%' }
                      }
                    />
                    {project.format === '9:16' && (
                      <div className="absolute right-0 top-[42%] h-[38%] w-[14%] bg-[#E11D64]/20 border-l border-[#E11D64]/45" />
                    )}
                    <span className="absolute top-[12%] left-[7%] rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/85">
                      Zone sûre {project.format}
                    </span>
                  </div>
                )}
              </div>
            )}

            {isExporting && (
              <div className="absolute inset-x-4 bottom-4 rounded-lg bg-[#0D0B0E]/94 border border-[#E11D64]/50 px-4 py-3 backdrop-blur-sm">
                <div className="flex items-center justify-between text-xs font-medium text-white mb-2">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D64]" />
                    Exportation vidéo ({project.format} · {(project.exportQuality || '1080p').toUpperCase()})...
                  </span>
                  <span className="tabular-nums text-[#E7C796]">{exportProgress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-[#E11D64] to-[#E7C796] transition-all duration-150"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Interactive Timeline Scrubber Bar */}
          <div className="mt-4 w-full flex items-center gap-3">
            <span className="font-mono text-[11px] text-[#C7B6BF] tabular-nums w-12">
              {formatSeconds(currentTime, effectiveDisplayDuration)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, effectiveDisplayDuration)}
              step={0.1}
              value={Math.min(effectiveDisplayDuration, currentTime)}
              disabled={isExporting}
              onChange={(e) => {
                const target = Number(e.target.value);
                if (viewMode === 'mp4' && mp4PlayerRef.current) {
                  try {
                    mp4PlayerRef.current.currentTime = target;
                  } catch {
                    // ignore
                  }
                  timeRef.current = target;
                  setCurrentTime(target);
                } else {
                  jumpToTime(target);
                }
              }}
              aria-label="Position de lecture vidéo"
              className="flex-1 accent-[#E11D64] cursor-pointer h-1.5"
            />
            <span className="font-mono text-[11px] text-[#9B8992] tabular-nums w-12 text-right">
              {formatSeconds(effectiveDisplayDuration, effectiveDisplayDuration)}
            </span>
          </div>

          {/* Stage Controls Bar */}
          <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={isExporting}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#C81757] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{isPlaying ? 'Pause' : 'Lire'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                disabled={isExporting}
                aria-label="Recommencer la vidéo"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1D161A] text-[#E6DCE0] transition-colors hover:border-white/25 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onToggleAudio}
                disabled={isExporting}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-[#1D161A] px-3 text-xs font-medium text-[#E6DCE0] transition-colors hover:border-white/25 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {project.includeAudio ? (
                  <Volume2 className="h-4 w-4 text-[#E7C796]" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#9B8992]" />
                )}
                <span>{project.includeAudio ? 'Son' : 'Muet'}</span>
              </button>

              <button
                type="button"
                onClick={toggleSafeZones}
                disabled={isExporting}
                title="Afficher les zones sûres TikTok / Reels / Shorts (invisible à l’export)"
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showSafeZones
                    ? 'border-[#E7C796]/60 bg-[#E7C796]/15 text-[#E7C796]'
                    : 'border-white/10 bg-[#1D161A] text-[#C7B6BF] hover:border-white/25 hover:text-white'
                }`}
              >
                <Frame className="h-3.5 w-3.5" />
                <span>Zones sûres</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTextEditor((v) => !v)}
                disabled={isExporting}
                title="Modifier les textes affichés sur la vidéo en direct"
                className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showTextEditor
                    ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                    : 'border-white/10 bg-[#1D161A] text-[#C7B6BF] hover:border-white/25 hover:text-white'
                }`}
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>Éditer les textes</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-[#C7B6BF] tabular-nums">
                {project.format} · {(project.exportQuality || '1080p').toUpperCase()} · {totalDuration}s
              </span>

              <button
                type="button"
                onClick={capturePng}
                disabled={isExporting}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#1D161A] px-3.5 text-xs font-medium text-white transition-colors hover:border-[#E7C796]/60 hover:text-[#E7C796] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Image PNG</span>
              </button>
            </div>
          </div>

          {showTextEditor && (
            <div className="mt-4 w-full rounded-xl border border-[#E11D64]/40 bg-[#1A1217] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-white flex items-center gap-2">
                  <PenTool className="h-3.5 w-3.5 text-[#E7C796]" />
                  Modification en direct des textes de la vidéo
                </p>
                <button
                  type="button"
                  onClick={() => setShowTextEditor(false)}
                  className="text-[#9B8992] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#C7B6BF] mb-1">Badge d'Offre (Haut)</label>
                  <input
                    type="text"
                    value={project.script.offerBadge}
                    onChange={(e) =>
                      onUpdateScript?.({ ...project.script, offerBadge: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#120D10] px-3 py-1.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#C7B6BF] mb-1">Titre Accroche Principal (Hook)</label>
                  <input
                    type="text"
                    value={project.script.hookTitle}
                    onChange={(e) =>
                      onUpdateScript?.({ ...project.script, hookTitle: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#120D10] px-3 py-1.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#C7B6BF] mb-1">Sous-titre / Description</label>
                  <input
                    type="text"
                    value={project.script.hookSubtitle}
                    onChange={(e) =>
                      onUpdateScript?.({ ...project.script, hookSubtitle: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#120D10] px-3 py-1.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#C7B6BF] mb-1">Bouton d'Appel à l'Action (CTA)</label>
                  <input
                    type="text"
                    value={project.script.ctaHeading}
                    onChange={(e) =>
                      onUpdateScript?.({ ...project.script, ctaHeading: e.target.value })
                    }
                    className="w-full rounded-lg border border-white/15 bg-[#120D10] px-3 py-1.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Interactive 5-Scene Timeline */}
        <div className="rounded-xl bg-[#140F12] border border-white/8 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A896A0] mb-3">
            <span className="font-medium text-[#F6F1F3]">Timeline des 5 séquences</span>
            <span className="tabular-nums">
              {spec.label} · {getRenderDimensions(project.format, project.exportQuality || '1080p').width}×{getRenderDimensions(project.format, project.exportQuality || '1080p').height}px ({(project.exportQuality || '1080p').toUpperCase()}) · {totalDuration.toFixed(1)}s
            </span>
          </div>

          <div
            role="slider"
            tabIndex={0}
            aria-label="Position dans la vidéo"
            aria-valuemin={0}
            aria-valuemax={totalDuration}
            aria-valuenow={Number(currentTime.toFixed(1))}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = (e.clientX - rect.left) / rect.width;
              jumpToTime(ratio * totalDuration);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') jumpToTime(currentTime + 1);
              if (e.key === 'ArrowLeft') jumpToTime(currentTime - 1);
            }}
            className="relative h-2.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/10 mb-3.5"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#E11D64] to-[#E7C796]"
              style={{ width: `${Math.min(100, (currentTime / totalDuration) * 100)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {segments.map((scene, idx) => {
              const active = idx === activeSceneIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  disabled={isExporting}
                  onClick={() => jumpToTime(scene.start + 0.15)}
                  className={`flex flex-col items-start rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E11D64]/20 border border-[#E11D64]/60 text-white'
                      : 'bg-[#1B1418] border border-white/6 text-[#B7A6AF] hover:border-white/15 hover:text-white'
                  }`}
                >
                  <span className="text-[11px] font-semibold truncate w-full">{scene.title}</span>
                  <span className="text-[10px] font-mono text-[#96838D] tabular-nums mt-0.5">
                    {scene.start.toFixed(1)}s – {scene.end.toFixed(1)}s
                  </span>
                </button>
              );
            })}
          </div>

          {exportError && <p className="mt-3 text-xs text-rose-400">{exportError}</p>}

          {lastExport && !isExporting && (
            <div className="mt-4 border-t border-white/8 pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <video
                  src={lastExport.url}
                  controls
                  playsInline
                  className="h-20 w-16 shrink-0 rounded-md bg-black object-cover ring-1 ring-white/15"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">
                    Vidéo prête pour publication
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#B7A6AF] tabular-nums">
                    Format {lastExport.format} · {lastExport.ext.toUpperCase()} · {lastExport.sizeMb} Mo
                  </p>
                </div>
              </div>

              <a
                href={lastExport.url}
                download={`${project.brief.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'video'}-pub-${lastExport.format.replace(':', 'x')}.${lastExport.ext}`}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#C81757] whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                <span>Télécharger ({lastExport.ext.toUpperCase()})</span>
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }
);

VideoStageInner.displayName = 'VideoStage';

export const VideoStage = React.memo(VideoStageInner);

