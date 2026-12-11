import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Frame,
  Loader2,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FORMAT_SPECS, getRenderDimensions, getSceneSegments, getTotalDuration } from '../data/presets';
import { renderAdFrame } from '../lib/videoRenderer';
import { saveWorkspaceFile } from '../services/studioApi';
import { AdFormat, CampaignProject } from '../types/campaign';

export interface VideoStageHandle {
  startExport: (opts?: { silentDownload?: boolean; filenamePrefix?: string; onComplete?: (url: string) => void }) => void;
  jumpToTime: (seconds: number) => void;
  capturePng: () => void;
}

export interface ExportStatus {
  exporting: boolean;
  progress: number;
  lastUrl: string | null;
  ext: string;
  sizeMb?: string;
  format?: AdFormat;
}

interface VideoStageProps {
  project: CampaignProject;
  onToggleAudio: () => void;
  onExportStateChange: (state: ExportStatus) => void;
  onUpdateScript?: (script: CampaignProject['script']) => void;
}

function formatSeconds(sec: number, maxDur: number): string {
  const clamped = Math.max(0, Math.min(maxDur, sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export const VideoStage = React.forwardRef<VideoStageHandle, VideoStageProps>(
  ({ project, onToggleAudio, onExportStateChange, onUpdateScript }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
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
    const [showSafeZones, setShowSafeZones] = useState(false);
    const [showTextEditor, setShowTextEditor] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);
    const [exportError, setExportError] = useState<string | null>(null);
    const [lastExport, setLastExport] = useState<{
      url: string;
      ext: string;
      sizeMb: string;
      format: AdFormat;
    } | null>(null);

    const timeRef = useRef(0);
    const isPlayingRef = useRef(true);
    const isExportingRef = useRef(false);
    const showSafeZonesRef = useRef(false);
    const lastFrameTsRef = useRef<number | null>(null);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const recordedChunksRef = useRef<Blob[]>([]);
    const exportCallbackRef = useRef<((url: string) => void) | null>(null);
    const exportSilentRef = useRef(false);
    const exportPrefixRef = useRef<string>('');

    showSafeZonesRef.current = showSafeZones;

    const latestProjectRef = useRef(project);
    latestProjectRef.current = project;

    const totalDuration = getTotalDuration(project.pacing, project.customDurationSec);
    const segments = getSceneSegments(project.pacing, project.customDurationSec);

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

    // Main 60fps requestAnimationFrame Canvas loop
    useEffect(() => {
      let rafId = 0;

      const tick = (now: number) => {
        if (lastFrameTsRef.current === null) {
          lastFrameTsRef.current = now;
        }
        const dt = Math.min(0.08, (now - lastFrameTsRef.current) / 1000);
        lastFrameTsRef.current = now;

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
          setCurrentTime(timeRef.current);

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

    const jumpToTime = (sec: number) => {
      if (isExportingRef.current) return;
      const dur = getTotalDuration(
        latestProjectRef.current.pacing,
        latestProjectRef.current.customDurationSec
      );
      const clamped = Math.max(0, Math.min(dur - 0.05, sec));
      timeRef.current = clamped;
      setCurrentTime(clamped);
      syncMediaElements(clamped, isPlayingRef.current);
    };

    useImperativeHandle(ref, () => ({
      startExport,
      jumpToTime,
      capturePng,
    }));

    const handleTogglePlay = () => {
      if (isExportingRef.current) return;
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
    };

    const handleRestart = () => {
      if (isExportingRef.current) return;
      timeRef.current = 0;
      setCurrentTime(0);
      isPlayingRef.current = true;
      setIsPlaying(true);
      lastFrameTsRef.current = performance.now();
      syncMediaElements(0, true);
    };

    const activeSceneIndex = segments.findIndex(
      (s, i) => currentTime >= s.start && (currentTime < s.end || i === segments.length - 1)
    );

    const spec = FORMAT_SPECS[project.format];

    return (
      <div className="flex flex-col gap-5">
        {/* Hidden Video & Custom Audio Sources */}
        <video
          ref={videoRef}
          src={project.videoSrc || undefined}
          playsInline
          loop
          muted={!project.includeAudio || Boolean(project.audioSrc)}
          crossOrigin="anonymous"
          preload="auto"
          onCanPlay={() => {
            if (isPlayingRef.current) {
              syncMediaElements(timeRef.current, true);
            }
          }}
          className="hidden"
        />
        <audio
          ref={audioRef}
          src={project.audioSrc || undefined}
          loop
          muted={!project.includeAudio}
          crossOrigin="anonymous"
          preload="auto"
          className="hidden"
        />

        {/* Canvas Preview Stage */}
        <div className="relative flex flex-col items-center justify-center rounded-xl bg-[#140F12] border border-white/8 px-4 py-6 sm:px-8 sm:py-8 min-h-[460px] lg:min-h-[560px]">
          <div
            className={`relative w-full overflow-hidden rounded-lg bg-black shadow-2xl shadow-black/70 ring-1 ring-white/10 ${spec.maxPreviewClass} ${spec.aspectClass}`}
          >
            <canvas
              ref={canvasRef}
              width={spec.width}
              height={spec.height}
              onClick={handleTogglePlay}
              className="block h-full w-full cursor-pointer object-contain"
              aria-label={`Aperçu vidéo publicitaire ${project.brief.brandName}`}
            />

            {isExporting && (
              <div className="absolute inset-x-4 bottom-4 rounded-lg bg-[#0D0B0E]/94 border border-[#E11D64]/50 px-4 py-3 backdrop-blur-sm">
                <div className="flex items-center justify-between text-xs font-medium text-white mb-2">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D64]" />
                    Exportation vidéo ({project.format})...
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

          {/* Stage Controls Bar */}
          <div className="mt-5 flex w-full flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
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
                onClick={() => setShowSafeZones((v) => !v)}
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
                {formatSeconds(currentTime, totalDuration)} / {formatSeconds(totalDuration, totalDuration)}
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

VideoStage.displayName = 'VideoStage';
