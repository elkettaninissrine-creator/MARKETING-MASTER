import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  Film,
  FolderSync,
  ImagePlus,
  Layers,
  Loader2,
  Mic,
  Music,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  Star,
  Trash2,
  Upload,
  Video,
  Wand2,
  X,
} from 'lucide-react';
import {
  generateAiImageApi,
  generateAiVideoApi,
  saveWorkspaceFile,
  WorkspaceFolderKey,
} from '../services/studioApi';
import { CampaignProject, MediaVariant } from '../types/campaign';
import { LocalPcSyncPanel } from './LocalPcSyncPanel';

interface MediaManagerPanelProps {
  project: CampaignProject;
  onUploadVideo: (url: string | null) => void;
  onUploadAudio: (url: string | null) => void;
  onUploadLogo: (url: string | null) => void;
  onAddVariants: (newVariants: MediaVariant[]) => void;
  onToggleVariant: (id: string) => void;
  onRenameVariant: (id: string, label: string) => void;
  onRemoveVariant: (id: string) => void;
  onSetHeroVariant: (id: string) => void;
  onPreviewVariant: (variant: MediaVariant) => void;
}

const SWATCH_CYCLE = ['#E11D64', '#E7C796', '#2563EB', '#181417', '#9D6B3B', '#581629'];

type CaptureMode = null | 'voice' | 'camera' | 'pcsync';

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Conversion média impossible'));
    reader.readAsDataURL(blob);
  });
}

function pickSupportedMime(candidates: string[]): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

export function MediaManagerPanel({
  project,
  onUploadVideo,
  onUploadAudio,
  onUploadLogo,
  onAddVariants,
  onToggleVariant,
  onRenameVariant,
  onRemoveVariant,
  onSetHeroVariant,
  onPreviewVariant,
}: MediaManagerPanelProps) {
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const photosInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Capture studio refs
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafLevelRef = useRef<number | null>(null);

  const [captureMode, setCaptureMode] = useState<CaptureMode>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);

  // Voice recorder state
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordedAudioExt, setRecordedAudioExt] = useState('webm');

  // Camera state
  const [cameraReady, setCameraReady] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [videoSeconds, setVideoSeconds] = useState(0);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedVideoExt, setRecordedVideoExt] = useState('webm');
  const [lastPhotoFlash, setLastPhotoFlash] = useState(false);

  // AI Image Generator State
  const [showAiImageModal, setShowAiImageModal] = useState(false);
  const [imagePrompt, setImagePrompt] = useState(
    project.brief.productName
      ? `Packshot professionnel du produit ${project.brief.productName}, fond studio épuré, éclairage néon crimson & gold, rendu 4K photoréaliste`
      : 'Montre chronographe de luxe sur présentoir noir obsidienne, éclairage studio publicitaire'
  );
  const [imageStyle, setImageStyle] = useState('photorealistic');
  const [imageAspectRatio, setImageAspectRatio] = useState<'9:16' | '1:1' | '16:9'>('9:16');
  const [imageEngine, setImageEngine] = useState('auto');
  const [imageGenerating, setImageGenerating] = useState(false);

  // AI Video Generator State
  const [showAiVideoModal, setShowAiVideoModal] = useState(false);
  const [videoPrompt, setVideoPrompt] = useState(
    project.brief.productName
      ? `Zoom dynamique avant et travelling 360° sur ${project.brief.productName}, déballage unboxing et mise en valeur des finitions en 9:16`
      : 'Zoom dynamique avant 4K et travelling cinématique sur le produit avec éclairage studio'
  );
  const [videoDuration, setVideoDuration] = useState(5);
  const [videoEngine, setVideoEngine] = useState('auto');
  const [videoGenerating, setVideoGenerating] = useState(false);

  const stopMeter = () => {
    if (rafLevelRef.current !== null) {
      cancelAnimationFrame(rafLevelRef.current);
      rafLevelRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setVoiceLevel(0);
  };

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopAllStreams = () => {
    stopTimer();
    stopMeter();
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null;
    }
    setRecordingVoice(false);
    setRecordingVideo(false);
    setCameraReady(false);
  };

  useEffect(() => {
    return () => {
      stopAllStreams();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startCameraStream = async (facing: 'user' | 'environment') => {
    stopAllStreams();
    setCaptureError(null);
    setCaptureNotice(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Votre navigateur ne supporte pas l’accès caméra.');
      }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: true,
        });
      } catch {
        // Fallback without microphone if audio permission is blocked
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: false,
        });
      }
      streamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        await liveVideoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch (err) {
      setCaptureError(
        err instanceof Error
          ? `Accès caméra refusé ou indisponible : ${err.message}`
          : 'Impossible d’ouvrir la caméra.'
      );
    }
  };

  const openCaptureMode = (nextMode: CaptureMode) => {
    if (captureMode === nextMode) {
      stopAllStreams();
      setCaptureMode(null);
      setCaptureError(null);
      setCaptureNotice(null);
      return;
    }
    stopAllStreams();
    setCaptureError(null);
    setCaptureNotice(null);
    setCaptureMode(nextMode);
    if (nextMode === 'camera') {
      setTimeout(() => {
        void startCameraStream(facingMode);
      }, 60);
    }
  };

  // --- VOICE RECORDER HANDLERS ---
  const handleStartVoiceRecording = async () => {
    stopAllStreams();
    setCaptureError(null);
    setCaptureNotice(null);
    setRecordedAudioUrl(null);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Votre navigateur ne supporte pas l’enregistrement micro.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Live audio meter via WebAudio Analyser
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextCtor) {
        const ctx = new AudioContextCtor();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          setVoiceLevel(Math.min(100, Math.round(rms * 280)));
          rafLevelRef.current = requestAnimationFrame(tick);
        };
        tick();
      }

      const mimeType = pickSupportedMime([
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ]);
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      const ext = mimeType?.includes('mp4') ? 'm4a' : mimeType?.includes('ogg') ? 'ogg' : 'webm';
      setRecordedAudioExt(ext);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stopTimer();
        stopMeter();
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        const objectUrl = URL.createObjectURL(blob);
        setRecordedAudioUrl(objectUrl);
        onUploadAudio(objectUrl);
        setCaptureNotice('Voix-off enregistrée, appliquée au montage et archivée dans 05_audio/.');

        // Archive to 05_audio/ in background
        try {
          const base64 = await blobToDataUrl(blob);
          await saveWorkspaceFile({
            folder: '05_audio',
            filename: `voix_micro_${Date.now()}.${ext}`,
            base64,
          });
        } catch {
          // keep local URL even if archive fails
        }
      };

      recorder.start(250);
      setRecordingVoice(true);
      setVoiceSeconds(0);
      timerRef.current = window.setInterval(() => {
        setVoiceSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      setCaptureError(
        err instanceof Error
          ? `Accès micro refusé ou indisponible : ${err.message}`
          : 'Impossible d’accéder au microphone.'
      );
    }
  };

  const handleStopVoiceRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecordingVoice(false);
  };

  // --- CAMERA HANDLERS (PHOTO SNAPSHOT + VIDEO RECORDING) ---
  const handleSwitchCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    void startCameraStream(next);
  };

  const handleTakePhoto = async () => {
    const videoEl = liveVideoRef.current;
    if (!videoEl || videoEl.videoWidth === 0) {
      setCaptureError('La caméra n’est pas encore prête.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const label = `Photo Caméra ${project.variants.length + 1}`;
    const variant: MediaVariant = {
      id: `cam-${Date.now()}`,
      label,
      sublabel: project.brief.keySpec || '',
      swatch: SWATCH_CYCLE[project.variants.length % SWATCH_CYCLE.length],
      src: dataUrl,
      included: true,
    };
    onAddVariants([variant]);
    setLastPhotoFlash(true);
    setTimeout(() => setLastPhotoFlash(false), 260);
    setCaptureNotice('Photo capturée, ajoutée au montage et archivée dans 01_images/.');

    try {
      await saveWorkspaceFile({
        folder: '01_images',
        filename: `camera_photo_${Date.now()}.jpg`,
        base64: dataUrl,
      });
    } catch {
      // ignore background archive errors
    }
  };

  const handleStartVideoRecording = () => {
    if (!streamRef.current) {
      setCaptureError('Démarrez d’abord la caméra.');
      return;
    }
    setCaptureError(null);
    setCaptureNotice(null);
    setRecordedVideoUrl(null);

    try {
      const mimeType = pickSupportedMime([
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4',
      ]);
      const recorder = mimeType
        ? new MediaRecorder(streamRef.current, { mimeType })
        : new MediaRecorder(streamRef.current);
      recorderRef.current = recorder;
      chunksRef.current = [];
      const ext = mimeType?.includes('mp4') ? 'mp4' : 'webm';
      setRecordedVideoExt(ext);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stopTimer();
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        const objectUrl = URL.createObjectURL(blob);
        setRecordedVideoUrl(objectUrl);
        onUploadVideo(objectUrl);
        setCaptureNotice('Vidéo caméra enregistrée, injectée en Scène 1 et archivée dans 02_videos/.');

        try {
          const base64 = await blobToDataUrl(blob);
          await saveWorkspaceFile({
            folder: '02_videos',
            filename: `camera_video_${Date.now()}.${ext}`,
            base64,
          });
        } catch {
          // ignore background archive errors
        }
      };

      recorder.start(250);
      setRecordingVideo(true);
      setVideoSeconds(0);
      timerRef.current = window.setInterval(() => {
        setVideoSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      setCaptureError(
        err instanceof Error ? err.message : 'Erreur d’enregistrement vidéo.'
      );
    }
  };

  const handleStopVideoRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setRecordingVideo(false);
  };

  // --- EXISTING FILE UPLOAD HANDLERS ---
  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUploadVideo(url);
    e.target.value = '';
  };

  const handleAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUploadAudio(url);
    e.target.value = '';
  };

  const handleLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUploadLogo(url);
    e.target.value = '';
  };

  const handlePhotosFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const created: MediaVariant[] = files.map((file, idx) => {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      return {
        id: `var-${Date.now()}-${idx}`,
        label: cleanName.slice(0, 26) || `Visuel ${project.variants.length + idx + 1}`,
        sublabel: project.brief.keySpec || '',
        swatch: SWATCH_CYCLE[(project.variants.length + idx) % SWATCH_CYCLE.length],
        src: URL.createObjectURL(file),
        included: true,
      };
    });

    onAddVariants(created);
    e.target.value = '';
  };

  const includedCount = project.variants.filter((v) => v.included).length;

  return (
    <section className="border-t border-white/8 pt-10 mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Médiathèque universelle · Compatible tout produit
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Importez ou enregistrez vos vidéos, photos, voix et logo
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            onChange={handleVideoFile}
            className="hidden"
          />
          <input
            ref={photosInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handlePhotosFiles}
            className="hidden"
          />
          <input
            ref={logoInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoFile}
            className="hidden"
          />
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*"
            onChange={handleAudioFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => photosInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
          >
            <ImagePlus className="h-4 w-4" />
            <span>Ajouter des photos</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAiImageModal(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-[#E11D64] to-[#A855F7] px-4 text-xs font-bold text-white transition-all hover:opacity-90 shadow-md shadow-[#E11D64]/25 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 fill-white" />
            <span>Générer Images IA</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAiVideoModal(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-[#F59E0B] to-[#E11D64] px-4 text-xs font-bold text-white transition-all hover:opacity-90 shadow-md shadow-[#F59E0B]/25 cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="h-4 w-4 text-white" />
            <span>Générer Vidéo IA</span>
          </button>

          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#140F12] px-3.5 text-xs font-medium text-white transition-colors hover:border-white/30 cursor-pointer whitespace-nowrap"
          >
            <Film className="h-4 w-4 text-[#E7C796]" />
            <span>{project.videoSrc ? 'Changer la vidéo' : 'Importer une vidéo'}</span>
          </button>

          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#140F12] px-3.5 text-xs font-medium text-white transition-colors hover:border-white/30 cursor-pointer whitespace-nowrap"
          >
            <Music className="h-4 w-4 text-[#E7C796]" />
            <span>{project.audioSrc ? 'Changer audio' : 'Audio / Voix-off'}</span>
          </button>

          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#140F12] px-3.5 text-xs font-medium text-white transition-colors hover:border-white/30 cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-[#E7C796]" />
            <span>{project.logoSrc ? 'Changer logo' : 'Logo PNG'}</span>
          </button>

          <button
            type="button"
            onClick={() => openCaptureMode('voice')}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              captureMode === 'voice'
                ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                : 'border-[#E7C796]/35 bg-[#1B1418] text-[#E7C796] hover:border-[#E7C796]'
            }`}
          >
            <Mic className="h-4 w-4" />
            <span>Enregistreur Vocal</span>
          </button>

          <button
            type="button"
            onClick={() => openCaptureMode('camera')}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              captureMode === 'camera'
                ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                : 'border-[#E7C796]/35 bg-[#1B1418] text-[#E7C796] hover:border-[#E7C796]'
            }`}
          >
            <Camera className="h-4 w-4" />
            <span>Caméra (Photo / Vidéo)</span>
          </button>

          <button
            type="button"
            onClick={() => openCaptureMode('pcsync')}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              captureMode === 'pcsync'
                ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                : 'border-[#E7C796]/35 bg-[#1B1418] text-[#E7C796] hover:border-[#E7C796]'
            }`}
          >
            <FolderSync className="h-4 w-4" />
            <span>Dossier PC (Auto)</span>
          </button>
        </div>
      </div>

      {/* PC FOLDER AUTO-IMPORT PANEL */}
      {captureMode === 'pcsync' && (
        <div className="mb-6">
          <LocalPcSyncPanel
            compact
            onImportedFile={(folder: WorkspaceFolderKey, url: string, name: string) => {
              if (folder === '02_videos') {
                onUploadVideo(url);
              } else if (folder === '05_audio') {
                onUploadAudio(url);
              } else if (folder === '01_images') {
                const cleanLabel = name
                  .replace(/\.[^/.]+$/, '')
                  .replace(/[_-]+/g, ' ')
                  .trim()
                  .slice(0, 26);
                onAddVariants([
                  {
                    id: `pc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    label: cleanLabel || 'Photo PC',
                    sublabel: project.brief.keySpec || '',
                    swatch: SWATCH_CYCLE[project.variants.length % SWATCH_CYCLE.length],
                    src: url,
                    included: true,
                  },
                ]);
              }
            }}
          />
        </div>
      )}

      {/* LIVE VOICE RECORDER STUDIO PANEL */}
      {captureMode === 'voice' && (
        <div className="mb-6 rounded-xl border border-[#E11D64]/35 bg-[#140F12] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-3">
            <div className="flex items-center gap-2.5">
              <Mic className={`h-4 w-4 ${recordingVoice ? 'text-rose-400 animate-pulse' : 'text-[#E7C796]'}`} />
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Enregistreur Vocal Direct (Voix-off Micro)
                </h3>
                <p className="text-xs text-[#9B8992]">
                  Enregistrez votre voix directement — appliquée instantanément au montage et archivée dans <code className="text-[#E7C796]">05_audio/</code>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openCaptureMode(null)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#9B8992] hover:text-white cursor-pointer"
              title="Fermer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {!recordingVoice ? (
              <button
                type="button"
                onClick={handleStartVoiceRecording}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
              >
                <Mic className="h-4 w-4" />
                <span>Démarrer l’enregistrement</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopVoiceRecording}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-white" />
                <span>Arrêter ({formatTimer(voiceSeconds)})</span>
              </button>
            )}

            {/* Live Audio Level Bar */}
            <div className="flex-1 min-w-[180px] space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#9B8992]">
                <span>{recordingVoice ? 'Enregistrement en cours...' : 'Niveau micro'}</span>
                <span className="font-mono tabular-nums text-white">{formatTimer(voiceSeconds)}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0D0B0E] border border-white/8">
                <div
                  className="h-full bg-gradient-to-r from-[#E7C796] to-[#E11D64] transition-all duration-75"
                  style={{ width: `${recordingVoice ? Math.max(8, voiceLevel) : 0}%` }}
                />
              </div>
            </div>
          </div>

          {recordedAudioUrl && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#0D0B0E] p-3">
              <audio controls src={recordedAudioUrl} className="h-9 max-w-full flex-1" />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUploadAudio(recordedAudioUrl)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Appliquer au montage</span>
                </button>
                <a
                  href={recordedAudioUrl}
                  download={`voix-off.${recordedAudioExt}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs text-[#E7C796] hover:border-[#E7C796]/50"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Télécharger</span>
                </a>
              </div>
            </div>
          )}

          {captureError && <p className="text-xs text-rose-400">{captureError}</p>}
          {captureNotice && <p className="text-xs text-emerald-400">{captureNotice}</p>}
        </div>
      )}

      {/* LIVE CAMERA STUDIO PANEL (PHOTO + VIDEO) */}
      {captureMode === 'camera' && (
        <div className="mb-6 rounded-xl border border-[#E11D64]/35 bg-[#140F12] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-3">
            <div className="flex items-center gap-2.5">
              <Camera className="h-4 w-4 text-[#E7C796]" />
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Studio Caméra Direct (Photo Produit & Vidéo Face-Cam)
                </h3>
                <p className="text-xs text-[#9B8992]">
                  Prenez des photos ou filmez votre scène directement — injecté dans l’éditeur et archivé dans <code className="text-[#E7C796]">01_images/</code> ou <code className="text-[#E7C796]">02_videos/</code>.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/12 bg-[#1B1418] px-2.5 text-xs text-white hover:border-[#E7C796]/50 cursor-pointer"
                title="Basculer caméra avant / arrière"
              >
                <RefreshCw className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>{facingMode === 'user' ? 'Avant' : 'Arrière'}</span>
              </button>
              <button
                type="button"
                onClick={() => openCaptureMode(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#9B8992] hover:text-white cursor-pointer"
                title="Fermer la caméra"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 relative overflow-hidden rounded-xl border border-white/10 bg-black aspect-video">
              <video
                ref={liveVideoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
              />
              {lastPhotoFlash && (
                <div className="pointer-events-none absolute inset-0 bg-white/75 transition-opacity" />
              )}
              {recordingVideo && (
                <div className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-md bg-rose-600/90 px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                  <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                  <span>REC {formatTimer(videoSeconds)}</span>
                </div>
              )}
              {!cameraReady && !captureError && (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-[#A896A0]">
                  Activation de la caméra...
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-3">
              <button
                type="button"
                onClick={handleTakePhoto}
                disabled={!cameraReady}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
              >
                <Camera className="h-4 w-4" />
                <span>Prendre une photo (+ Galerie montage)</span>
              </button>

              {!recordingVideo ? (
                <button
                  type="button"
                  onClick={handleStartVideoRecording}
                  disabled={!cameraReady}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-4 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 disabled:opacity-50 cursor-pointer"
                >
                  <Video className="h-4 w-4" />
                  <span>Filmer une vidéo (Scène 1)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopVideoRecording}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-white" />
                  <span>Arrêter la vidéo ({formatTimer(videoSeconds)})</span>
                </button>
              )}

              {recordedVideoUrl && (
                <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 space-y-2">
                  <p className="text-[11px] font-semibold text-[#E7C796]">Dernière vidéo filmée</p>
                  <video controls src={recordedVideoUrl} className="w-full rounded-md max-h-40 bg-black" />
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onUploadVideo(recordedVideoUrl)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#E11D64] px-3 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Utiliser en Scène 1</span>
                    </button>
                    <a
                      href={recordedVideoUrl}
                      download={`camera-clip.${recordedVideoExt}`}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-white/12 px-2.5 text-xs text-[#E7C796]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Télécharger</span>
                    </a>
                  </div>
                </div>
              )}

              {captureError && <p className="text-xs text-rose-400">{captureError}</p>}
              {captureNotice && <p className="text-xs text-emerald-400">{captureNotice}</p>}
            </div>
          </div>
        </div>
      )}

      {/* Active Media Summary Strip (Unboxed clean metadata with remove actions) */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#B7A6AF] mb-6 pb-4 border-b border-white/6">
        <span className="tabular-nums">
          Photos actives : <strong className="text-white">{includedCount}</strong> / {project.variants.length}
        </span>

        <span className="inline-flex items-center gap-2">
          Vidéo Scène 1 :{' '}
          <strong className="text-white">
            {project.videoSrc ? 'Active' : 'Mode Photos uniquement'}
          </strong>
          {project.videoSrc && (
            <button
              type="button"
              onClick={() => onUploadVideo(null)}
              className="text-[#A896A0] hover:text-rose-400 cursor-pointer"
              title="Retirer la vidéo (passer en mode photos uniquement)"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </span>

        {project.audioSrc && (
          <span className="inline-flex items-center gap-2">
            Piste audio personnalisée : <strong className="text-[#E7C796]">Active</strong>
            <button
              type="button"
              onClick={() => onUploadAudio(null)}
              className="text-[#A896A0] hover:text-rose-400 cursor-pointer"
              title="Retirer la piste audio"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        )}

        {project.logoSrc && (
          <span className="inline-flex items-center gap-2">
            Logo marque : <strong className="text-[#E7C796]">Importé</strong>
            <button
              type="button"
              onClick={() => onUploadLogo(null)}
              className="text-[#A896A0] hover:text-rose-400 cursor-pointer"
              title="Revenir au titre typographique"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        )}
      </div>

      {/* Variants Grid or Empty Upload State */}
      {project.variants.length === 0 ? (
        <button
          type="button"
          onClick={() => photosInputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/15 bg-[#140F12] px-6 py-14 text-center transition-colors hover:border-[#E11D64]/60 cursor-pointer"
        >
          <ImagePlus className="h-8 w-8 text-[#E7C796]" />
          <div>
            <p className="text-sm font-semibold text-white">
              Importez ou capturez les photos de votre produit (variantes, couleurs, avant/après)
            </p>
            <p className="mt-1 text-xs text-[#9B8992]">
              PNG, JPG, WebP ou capture Caméra directe — la vidéo s’adapte automatiquement à vos visuels.
            </p>
          </div>
        </button>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
          {project.variants.map((variant) => {
            const isHero = project.heroVariantId === variant.id;
            return (
              <div
                key={variant.id}
                className={`group flex flex-col rounded-xl bg-[#140F12] border transition-all duration-200 ${
                  variant.included
                    ? 'border-[#E11D64]/50'
                    : 'border-white/8 opacity-60 hover:opacity-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onPreviewVariant(variant)}
                  className="relative aspect-square w-full overflow-hidden rounded-t-xl bg-black cursor-pointer"
                  aria-label={`Prévisualiser ${variant.label}`}
                >
                  <img
                    src={variant.src}
                    alt={variant.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 to-transparent" />
                </button>

                <div className="flex flex-col gap-2.5 p-3">
                  <input
                    type="text"
                    dir="auto"
                    value={variant.label}
                    onChange={(e) => onRenameVariant(variant.id, e.target.value)}
                    aria-label="Nom de la variante"
                    className="w-full rounded bg-transparent text-sm font-semibold text-white border border-transparent hover:border-white/10 focus:border-[#E11D64] focus:bg-[#0D0B0E] px-1.5 py-0.5 focus:outline-none"
                  />

                  <div className="flex items-center justify-between gap-1.5 border-t border-white/6 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleVariant(variant.id)}
                      className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        variant.included
                          ? 'bg-[#E11D64]/20 text-white hover:bg-[#E11D64]/30'
                          : 'bg-white/5 text-[#B7A6AF] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Check
                        className={`h-3.5 w-3.5 ${variant.included ? 'text-[#F43F7E]' : 'opacity-40'}`}
                      />
                      <span>{variant.included ? 'Incluse' : 'Ajouter'}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSetHeroVariant(variant.id)}
                        title="Image principale"
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                          isHero ? 'text-[#E7C796]' : 'text-[#8F7D86] hover:text-white'
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${isHero ? 'fill-[#E7C796]' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveVariant(variant.id)}
                        title="Supprimer cette photo"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#8F7D86] transition-colors hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    {/* MODAL 1: AI IMAGE GENERATOR (IMAGEN 3 / FLUX.1 / MIDJOURNEY) */}
      {showAiImageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E11D64]/40 bg-[#140F12] p-6 shadow-2xl space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[#E11D64]/20 border border-[#E11D64]/40 flex items-center justify-center">
                  <Sparkles className="h-4 w-4 text-[#E11D64]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Générateur d’Images IA (Google Imagen 3 / Flux)</h3>
                  <p className="text-[11px] text-[#A896A0]">Générez des photos de packshots ou mannequins pour votre vidéo</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAiImageModal(false)}
                className="h-8 w-8 rounded-lg border border-white/10 flex items-center justify-center text-[#8F7D86] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Description du Visuel Souhaité (Prompt IA)
                </label>
                <textarea
                  rows={3}
                  value={imagePrompt}
                  onChange={(e) => setImagePrompt(e.target.value)}
                  placeholder="Décrivez votre image (ex: Packshot bouteille parfum luxe sur socle marbre noir, gouttes d'eau et éclairage néon doré)..."
                  className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3 text-xs text-white focus:border-[#E11D64] focus:outline-none leading-relaxed"
                />
              </div>

              {/* Suggestions rapides */}
              <div>
                <p className="text-[11px] font-semibold text-[#E7C796] mb-1">Styles Recommandés :</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Packshot Studio Fond Blanc 4K',
                    'Modèle Lifestyle TikTok / Reels',
                    'Close-up Macro Détails & Matières',
                    'Ambiance Cyberpunk / Néon Crimson',
                    'Quiet Luxury Épuré Minimaliste',
                  ].map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setImagePrompt(`${project.brief.productName || 'Produit'} : ${sug}`)}
                      className="rounded-md border border-white/8 bg-[#0D0B0E] px-2 py-0.5 text-[10px] text-[#A896A0] hover:text-white cursor-pointer"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                    Moteur IA Visuel
                  </label>
                  <select
                    value={imageEngine}
                    onChange={(e) => setImageEngine(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  >
                    <option value="auto">Auto (Google Imagen 3 + Flux.1 Fallback)</option>
                    <option value="imagen">Google Imagen 3 (Vertex/AI Studio)</option>
                    <option value="flux">Flux.1 Schnell (Black Forest Labs)</option>
                    <option value="midjourney">Style Midjourney v6.1</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                    Format & Ratio
                  </label>
                  <select
                    value={imageAspectRatio}
                    onChange={(e) => setImageAspectRatio(e.target.value as any)}
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-[#E7C796] focus:border-[#E11D64] focus:outline-none"
                  >
                    <option value="9:16">9:16 Vertical (TikTok / Reels)</option>
                    <option value="1:1">1:1 Carré (Instagram Feed)</option>
                    <option value="16:9">16:9 Paysage (YouTube)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowAiImageModal(false)}
                className="h-9 rounded-lg border border-white/10 px-4 text-xs font-semibold text-[#A896A0] hover:text-white cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={imageGenerating || !imagePrompt.trim()}
                onClick={async () => {
                  setImageGenerating(true);
                  setCaptureError(null);
                  try {
                    const res = await generateAiImageApi({
                      prompt: imagePrompt.trim(),
                      aspectRatio: imageAspectRatio,
                      style: imageStyle,
                      engine: imageEngine,
                    });
                    const newVar: MediaVariant = {
                      id: `ai-img-${Date.now()}`,
                      label: `IA: ${imagePrompt.slice(0, 18)}...`,
                      sublabel: res.engine,
                      src: res.imageUrl,
                      included: true,
                      isHero: project.variants.length === 0,
                      swatch: '#E11D64',
                    };
                    onAddVariants([newVar]);
                    setShowAiImageModal(false);
                    setCaptureNotice(`Image générée avec succès via ${res.engine} et ajoutée aux visuels du projet !`);
                  } catch (err) {
                    setCaptureError(err instanceof Error ? err.message : 'Erreur génération image IA.');
                  } finally {
                    setImageGenerating(false);
                  }
                }}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer shadow-lg shadow-[#E11D64]/20"
              >
                {imageGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 fill-white" />}
                <span>{imageGenerating ? 'Génération en cours...' : 'Générer l’Image (1-Clic)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: AI VIDEO GENERATOR (WAN2.1 / KLING / LUMA / RUNWAY) */}
      {showAiVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#F59E0B]/40 bg-[#140F12] p-6 shadow-2xl space-y-4 text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[#F59E0B]/20 border border-[#F59E0B]/40 flex items-center justify-center">
                  <Wand2 className="h-4 w-4 text-[#F59E0B]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Générateur Vidéo IA (Wan2.1 / Kling / Luma / Runway)</h3>
                  <p className="text-[11px] text-[#A896A0]">Créez un clip vidéo 9:16 ou animez votre produit avec l’IA</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAiVideoModal(false)}
                className="h-8 w-8 rounded-lg border border-white/10 flex items-center justify-center text-[#8F7D86] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Scénario & Mouvements Caméra (Prompt Vidéo)
                </label>
                <textarea
                  rows={3}
                  value={videoPrompt}
                  onChange={(e) => setVideoPrompt(e.target.value)}
                  placeholder="Décrivez l'animation vidéo (ex: Travelling avant fluide sur le produit, ouverture de boîte dynamique, reflets cinématiques)..."
                  className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3 text-xs text-white focus:border-[#F59E0B] focus:outline-none leading-relaxed"
                />
              </div>

              {/* Suggestions rapides */}
              <div>
                <p className="text-[11px] font-semibold text-[#E7C796] mb-1">Effets Vidéo Recommandés :</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Travelling avant 360° fluide',
                    'Unboxing dynamique & Packaging',
                    'Démonstration en main mannequin',
                    'Ralenti cinématique 60 FPS',
                    'Éclats de lumière & particules',
                  ].map((sug, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setVideoPrompt(`${project.brief.productName || 'Produit'} : ${sug}`)}
                      className="rounded-md border border-white/8 bg-[#0D0B0E] px-2 py-0.5 text-[10px] text-[#A896A0] hover:text-white cursor-pointer"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                    Moteur Vidéo IA
                  </label>
                  <select
                    value={videoEngine}
                    onChange={(e) => setVideoEngine(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                  >
                    <option value="auto">Auto (Veo 2 / Seedance / ComfyUI / Pexels)</option>
                    <option value="veo2">Google Veo 2 (Text / Image-to-Video)</option>
                    <option value="seedance">Seedance 1.0 Pro (Multimodal)</option>
                    <option value="comfyui">ComfyUI Local (8188 · Wan2.1 / SVD)</option>
                    <option value="wan2">Wan2.1 14B Local (WanGP 7860)</option>
                    <option value="pexels">Pexels / Pixabay HD Auto-Match</option>
                    <option value="kling">Kling AI 1.5 Pro</option>
                    <option value="luma">Luma Dream Machine (Ray 2)</option>
                    <option value="runway">Runway Gen-3 Alpha</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                    Durée du Clip
                  </label>
                  <select
                    value={videoDuration}
                    onChange={(e) => setVideoDuration(Number(e.target.value))}
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-[#E7C796] focus:border-[#F59E0B] focus:outline-none"
                  >
                    <option value={5}>5 secondes (Hook percutant 9:16)</option>
                    <option value={10}>10 secondes (Démonstration)</option>
                    <option value={15}>15 secondes (Spot complet)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowAiVideoModal(false)}
                className="h-9 rounded-lg border border-white/10 px-4 text-xs font-semibold text-[#A896A0] hover:text-white cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={videoGenerating || !videoPrompt.trim()}
                onClick={async () => {
                  setVideoGenerating(true);
                  setCaptureError(null);
                  try {
                    const res = await generateAiVideoApi({
                      prompt: videoPrompt.trim(),
                      durationSec: videoDuration,
                      format: '9:16',
                      engine: videoEngine,
                    });
                    onUploadVideo(res.videoUrl);
                    setShowAiVideoModal(false);
                    setCaptureNotice(`Vidéo générée avec succès via ${res.engine} et chargée dans le lecteur de l’éditeur !`);
                  } catch (err) {
                    setCaptureError(err instanceof Error ? err.message : 'Erreur génération vidéo IA.');
                  } finally {
                    setVideoGenerating(false);
                  }
                }}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-[#F59E0B] to-[#E11D64] px-5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-lg shadow-[#F59E0B]/20"
              >
                {videoGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-white" />}
                <span>{videoGenerating ? 'Génération vidéo...' : 'Générer la Vidéo IA (1-Clic)'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
