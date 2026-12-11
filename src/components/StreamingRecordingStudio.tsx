import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Monitor,
  Pause,
  PictureInPicture2,
  Play,
  Radio,
  Send,
  Settings,
  Share2,
  Square,
  Terminal,
  Video,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  createScheduledPublicationApi,
  fetchMasterSettingsApi,
  MasterSettingsData,
  PublishPlatformId,
  saveWorkspaceFile,
} from '../services/studioApi';
import { FunnelStep } from '../types/campaign';

interface StreamingRecordingStudioProps {
  onSendRecordingToEditor?: (videoUrl: string, target: 'studio' | 'pro-editor') => void;
  onSendAudioToEditor?: (audioUrl: string) => void;
  onNavigate?: (target: FunnelStep) => void;
}

interface RecordedClip {
  id: string;
  filename: string;
  blobUrl: string;
  savedWorkspaceUrl?: string;
  durationSec: number;
  sizeBytes: number;
  kind: 'video' | 'audio' | 'screenshot';
  mode: 'screen' | 'webcam' | 'pip' | 'audio' | 'screenshot';
  createdAt: string;
}

const RTMP_PRESETS = [
  { id: 'kick', label: 'Kick', url: 'rtmps://fa723fc1b171.global-contribute.live-video.net/app', studioUrl: 'https://dashboard.kick.com/channel/stream' },
  { id: 'twitch', label: 'Twitch', url: 'rtmp://live.twitch.tv/app', studioUrl: 'https://dashboard.twitch.tv/' },
  { id: 'youtube_live', label: 'YouTube Live', url: 'rtmp://a.rtmp.youtube.com/live2', studioUrl: 'https://studio.youtube.com/' },
  { id: 'tiktok_live', label: 'TikTok Live', url: 'rtmp://push.tiktokv.com/live', studioUrl: 'https://www.tiktok.com/live' },
  { id: 'facebook_live', label: 'Facebook Live', url: 'rtmps://live-api-s.facebook.com:443/rtmp', studioUrl: 'https://www.facebook.com/live/producer' },
  { id: 'instagram_live', label: 'Instagram Live', url: 'rtmps://live-upload.instagram.com:443/rtmp/', studioUrl: 'https://www.instagram.com/' },
  { id: 'restream', label: 'Restream', url: 'rtmp://live.restream.io/live', studioUrl: 'https://app.restream.io/' },
  { id: 'obs_studio', label: 'OBS Studio', url: 'ws://127.0.0.1:4455', studioUrl: 'https://obsproject.com/' },
  { id: 'discord', label: 'Discord Live', url: 'rtmp://live.discord.com/app', studioUrl: 'https://discord.com/app' },
  { id: 'x_live', label: 'X (Twitter) Live', url: 'rtmp://va.pscp.tv:80/x', studioUrl: 'https://studio.x.com/' },
] as const;

const SOCIAL_PUBLISH_BUTTONS: Array<{
  id: PublishPlatformId;
  label: string;
  formatTag: string;
  accent: string;
  uploadUrl: string;
}> = [
  { id: 'tiktok', label: 'TikTok', formatTag: 'Vidéo 9:16', accent: 'border-pink-500/40 hover:border-pink-400', uploadUrl: 'https://www.tiktok.com/creator-center/upload' },
  { id: 'instagram', label: 'Instagram Reels', formatTag: 'Reel / Story', accent: 'border-fuchsia-500/40 hover:border-fuchsia-400', uploadUrl: 'https://www.instagram.com/' },
  { id: 'youtube', label: 'YouTube Shorts', formatTag: 'Shorts / HD', accent: 'border-red-500/40 hover:border-red-400', uploadUrl: 'https://studio.youtube.com/' },
  { id: 'facebook', label: 'Facebook Reels', formatTag: 'Reel / Feed', accent: 'border-blue-500/40 hover:border-blue-400', uploadUrl: 'https://business.facebook.com/latest/composer' },
  { id: 'whatsapp', label: 'WhatsApp', formatTag: 'Statut / Canal', accent: 'border-emerald-500/40 hover:border-emerald-400', uploadUrl: 'https://web.whatsapp.com/' },
  { id: 'telegram', label: 'Telegram', formatTag: 'Canal / Groupe', accent: 'border-sky-500/40 hover:border-sky-400', uploadUrl: 'https://web.telegram.org/' },
  { id: 'linkedin', label: 'LinkedIn', formatTag: 'Post Pro', accent: 'border-cyan-500/40 hover:border-cyan-400', uploadUrl: 'https://www.linkedin.com/feed/' },
  { id: 'x', label: 'X (Twitter)', formatTag: 'Clip / Post', accent: 'border-white/25 hover:border-white/60', uploadUrl: 'https://x.com/compose/post' },
  { id: 'snapchat', label: 'Snapchat', formatTag: 'Spotlight', accent: 'border-amber-400/40 hover:border-amber-300', uploadUrl: 'https://my.snapchat.com/' },
  { id: 'pinterest', label: 'Pinterest', formatTag: 'Idea Pin', accent: 'border-rose-500/40 hover:border-rose-400', uploadUrl: 'https://www.pinterest.com/pin-creation-tool/' },
];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Impossible de lire le flux média enregistré.'));
    reader.readAsDataURL(blob);
  });
}

export function StreamingRecordingStudio({
  onSendRecordingToEditor,
  onSendAudioToEditor,
  onNavigate,
}: StreamingRecordingStudioProps) {
  // RTMP Config & FFmpeg Relay Command
  const [selectedPlatform, setSelectedPlatform] = useState<string>('kick');
  const [streamUrl, setStreamUrl] = useState('rtmps://fa723fc1b171.global-contribute.live-video.net/app');
  const [streamKey, setStreamKey] = useState('');
  const [bitrateKbps, setBitrateKbps] = useState('6000');
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Master settings synced from /api/settings/master
  const [masterSettings, setMasterSettings] = useState<MasterSettingsData | null>(null);

  // OBS-Style WebRTC Capture State
  const [recordMode, setRecordMode] = useState<'screen' | 'webcam' | 'pip' | 'audio'>('screen');
  const [pipCorner, setPipCorner] = useState<'br' | 'bl' | 'tr' | 'tl'>('br');
  const [obsOverlayText, setObsOverlayText] = useState('LIVE · HEYDERN STUDIO');
  const [showOverlayOnCanvas, setShowOverlayOnCanvas] = useState(true);
  const [captureQuality, setCaptureQuality] = useState<'720p30' | '1080p30' | '1080p60'>('1080p30');
  const [includeMic, setIncludeMic] = useState(true);
  const [micMuted, setMicMuted] = useState(false);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCamId, setSelectedCamId] = useState('');
  const [selectedMicId, setSelectedMicId] = useState('');

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCapturingShot, setIsCapturingShot] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [vuLevel, setVuLevel] = useState(0);
  const [clips, setClips] = useState<RecordedClip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string>('');
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Social & Streaming Quick Publish Dock state
  const [publishTitle, setPublishTitle] = useState('Nouveau Clip / Live HEYDERN Studio');
  const [publishCaption, setPublishCaption] = useState('Regardez notre nouvelle session enregistrée en HD !');
  const [selectedSocials, setSelectedSocials] = useState<PublishPlatformId[]>(['tiktok', 'instagram', 'youtube']);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const activeStreamsRef = useRef<MediaStream[]>([]);
  const micTracksRef = useRef<MediaStreamTrack[]>([]);
  const pipRafRef = useRef<number | null>(null);
  const vuRafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const elapsedSecRef = useRef<number>(0);
  const isPausedRef = useRef<boolean>(false);

  const refreshDevices = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cams = list.filter((d) => d.kind === 'videoinput');
      const mics = list.filter((d) => d.kind === 'audioinput');
      setVideoDevices(cams);
      setAudioDevices(mics);
      if (!selectedCamId && cams[0]?.deviceId) setSelectedCamId(cams[0].deviceId);
      if (!selectedMicId && mics[0]?.deviceId) setSelectedMicId(mics[0].deviceId);
    } catch {
      // Permission not yet granted
    }
  };

  useEffect(() => {
    void refreshDevices();
    fetchMasterSettingsApi()
      .then((res) => {
        setMasterSettings(res.settings);
        if (res.settings.streaming.videoBitrateKbps) {
          setBitrateKbps(String(res.settings.streaming.videoBitrateKbps));
        }
        if (res.settings.streaming.preferredCameraId) {
          setSelectedCamId(res.settings.streaming.preferredCameraId);
        }
        if (res.settings.streaming.preferredMicId) {
          setSelectedMicId(res.settings.streaming.preferredMicId);
        }
      })
      .catch(() => {});
    return () => {
      stopAllStreams();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAllStreams = () => {
    if (pipRafRef.current !== null) {
      cancelAnimationFrame(pipRafRef.current);
      pipRafRef.current = null;
    }
    if (vuRafRef.current !== null) {
      cancelAnimationFrame(vuRafRef.current);
      vuRafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    activeStreamsRef.current.forEach((stream) => {
      stream.getTracks().forEach((track) => track.stop());
    });
    activeStreamsRef.current = [];
    micTracksRef.current = [];
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
    setVuLevel(0);
    setIsPaused(false);
    isPausedRef.current = false;
  };

  const attachVuMeter = (stream: MediaStream, existingCtx?: AudioContext) => {
    if (stream.getAudioTracks().length === 0) return;
    try {
      const ctx = existingCtx || new AudioContext();
      if (!existingCtx) audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) sum += data[i];
        const avg = sum / data.length;
        setVuLevel(Math.min(100, Math.round((avg / 128) * 100)));
        vuRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // ignore AudioContext restriction
    }
  };

  const getCaptureConstraints = () => {
    if (captureQuality === '1080p60') return { width: 1920, height: 1080, fps: 60, bps: 6_000_000 };
    if (captureQuality === '1080p30') return { width: 1920, height: 1080, fps: 30, bps: 4_000_000 };
    return { width: 1280, height: 720, fps: 30, bps: 2_500_000 };
  };

  const handleStartRecording = async () => {
    setNotice(null);
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') {
      setNotice({
        kind: 'error',
        text: 'Votre navigateur ne supporte pas MediaRecorder / WebRTC dans ce contexte.',
      });
      return;
    }

    const q = getCaptureConstraints();
    const audioConstraint = {
      ...(selectedMicId ? { deviceId: { exact: selectedMicId } } : {}),
      noiseSuppression: masterSettings?.streaming.noiseSuppression ?? true,
      echoCancellation: masterSettings?.streaming.echoCancellation ?? true,
      autoGainControl: masterSettings?.streaming.autoGainControl ?? false,
    };

    try {
      let finalStream: MediaStream;

      if (recordMode === 'audio') {
        const audioStream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: audioConstraint,
        });
        activeStreamsRef.current.push(audioStream);
        micTracksRef.current = audioStream.getAudioTracks();
        finalStream = audioStream;
        attachVuMeter(audioStream);
      } else if (recordMode === 'webcam') {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: selectedCamId
            ? { deviceId: { exact: selectedCamId }, width: { ideal: q.width }, height: { ideal: q.height }, frameRate: { ideal: q.fps } }
            : { width: { ideal: q.width }, height: { ideal: q.height }, frameRate: { ideal: q.fps } },
          audio: includeMic ? audioConstraint : false,
        });
        activeStreamsRef.current.push(camStream);
        micTracksRef.current = camStream.getAudioTracks();
        finalStream = camStream;
        attachVuMeter(camStream);
      } else if (recordMode === 'screen') {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { width: { ideal: q.width }, height: { ideal: q.height }, frameRate: { ideal: q.fps } },
          audio: true,
        });
        activeStreamsRef.current.push(screenStream);

        const tracks: MediaStreamTrack[] = [...screenStream.getVideoTracks()];
        if (includeMic) {
          try {
            const micStream = await navigator.mediaDevices.getUserMedia({
              audio: audioConstraint,
              video: false,
            });
            activeStreamsRef.current.push(micStream);
            micTracksRef.current = micStream.getAudioTracks();
            const audioCtx = new AudioContext();
            audioCtxRef.current = audioCtx;
            const dest = audioCtx.createMediaStreamDestination();
            if (screenStream.getAudioTracks().length > 0) {
              audioCtx.createMediaStreamSource(screenStream).connect(dest);
            }
            audioCtx.createMediaStreamSource(micStream).connect(dest);
            tracks.push(...dest.stream.getAudioTracks());
            attachVuMeter(micStream, audioCtx);
          } catch {
            tracks.push(...screenStream.getAudioTracks());
          }
        } else {
          tracks.push(...screenStream.getAudioTracks());
        }
        finalStream = new MediaStream(tracks);
      } else {
        // Real OBS-Style Canvas Picture-in-Picture + Live Overlay Banner
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { width: { ideal: q.width }, height: { ideal: q.height }, frameRate: { ideal: q.fps } },
          audio: true,
        });
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: selectedCamId ? { deviceId: { exact: selectedCamId }, width: 480, height: 360 } : { width: 480, height: 360 },
          audio: includeMic ? audioConstraint : false,
        });
        activeStreamsRef.current.push(screenStream, camStream);
        micTracksRef.current = camStream.getAudioTracks();

        const screenVideo = document.createElement('video');
        screenVideo.srcObject = screenStream;
        screenVideo.muted = true;
        await screenVideo.play();

        const camVideo = document.createElement('video');
        camVideo.srcObject = camStream;
        camVideo.muted = true;
        await camVideo.play();

        const canvas = document.createElement('canvas');
        canvas.width = q.width;
        canvas.height = q.height;
        const ctx = canvas.getContext('2d');

        const drawFrame = () => {
          if (ctx) {
            ctx.fillStyle = '#0D0B0E';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(screenVideo, 0, 0, canvas.width, canvas.height);

            // Adjustable OBS PiP Webcam corner
            const pipW = Math.round(canvas.width * 0.22);
            const pipH = Math.round(pipW * 0.68);
            const margin = 24;
            const pipX = pipCorner === 'br' || pipCorner === 'tr' ? canvas.width - pipW - margin : margin;
            const pipY = pipCorner === 'br' || pipCorner === 'bl' ? canvas.height - pipH - margin : margin;

            ctx.save();
            ctx.strokeStyle = '#E11D64';
            ctx.lineWidth = 4;
            ctx.strokeRect(pipX - 2, pipY - 2, pipW + 4, pipH + 4);
            ctx.drawImage(camVideo, pipX, pipY, pipW, pipH);
            ctx.restore();

            // Live OBS On-Screen Overlay Banner
            if (showOverlayOnCanvas && obsOverlayText.trim()) {
              ctx.save();
              ctx.fillStyle = 'rgba(13, 11, 14, 0.78)';
              ctx.fillRect(margin, margin, Math.min(540, obsOverlayText.length * 11 + 48), 44);
              ctx.fillStyle = '#E11D64';
              ctx.fillRect(margin, margin, 6, 44);
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 18px sans-serif';
              ctx.fillText(obsOverlayText.trim().slice(0, 48), margin + 20, margin + 28);
              ctx.restore();
            }
          }
          pipRafRef.current = requestAnimationFrame(drawFrame);
        };
        drawFrame();

        const canvasStream = canvas.captureStream(q.fps);
        const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
        const audioCtx = new AudioContext();
        audioCtxRef.current = audioCtx;
        const dest = audioCtx.createMediaStreamDestination();
        let hasAudio = false;
        if (screenStream.getAudioTracks().length > 0) {
          audioCtx.createMediaStreamSource(screenStream).connect(dest);
          hasAudio = true;
        }
        if (camStream.getAudioTracks().length > 0) {
          audioCtx.createMediaStreamSource(camStream).connect(dest);
          attachVuMeter(camStream, audioCtx);
          hasAudio = true;
        }
        if (hasAudio) {
          tracks.push(...dest.stream.getAudioTracks());
        }
        finalStream = new MediaStream(tracks);
      }

      if (previewVideoRef.current && recordMode !== 'audio') {
        previewVideoRef.current.srcObject = finalStream;
        await previewVideoRef.current.play().catch(() => {});
      }

      const isAudioOnly = recordMode === 'audio';
      const preferredMime = isAudioOnly
        ? MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
          ? 'video/webm;codecs=vp9,opus'
          : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
            ? 'video/webm;codecs=vp8,opus'
            : 'video/webm';

      chunksRef.current = [];
      const recorder = new MediaRecorder(
        finalStream,
        isAudioOnly
          ? { mimeType: preferredMime, audioBitsPerSecond: 192_000 }
          : { mimeType: preferredMime, videoBitsPerSecond: q.bps }
      );
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const durationSnapshot = elapsedSecRef.current;
        const modeSnapshot = recordMode;
        const audioOnlySnap = modeSnapshot === 'audio';
        stopAllStreams();
        setIsRecording(false);

        const blob = new Blob(chunksRef.current, { type: audioOnlySnap ? 'audio/webm' : 'video/webm' });
        if (blob.size === 0) return;

        const blobUrl = URL.createObjectURL(blob);
        const filename = audioOnlySnap
          ? `studio_audio_${Date.now()}.webm`
          : `studio_${modeSnapshot}_${Date.now()}.webm`;
        const clipId = `clip_${Date.now()}`;
        const folder: '05_audio' | '02_videos' = audioOnlySnap ? '05_audio' : '02_videos';

        setClips((prev) => [
          {
            id: clipId,
            filename,
            blobUrl,
            durationSec: durationSnapshot,
            sizeBytes: blob.size,
            kind: audioOnlySnap ? 'audio' : 'video',
            mode: modeSnapshot,
            createdAt: new Date().toLocaleTimeString(),
          },
          ...prev,
        ]);
        setSelectedClipId(clipId);

        setIsSaving(true);
        void (async () => {
          try {
            const base64 = await blobToBase64(blob);
            const saved = await saveWorkspaceFile({
              folder,
              filename,
              base64,
            });
            setClips((prev) =>
              prev.map((c) => (c.id === clipId ? { ...c, savedWorkspaceUrl: saved.file.url } : c))
            );
            setNotice({
              kind: 'success',
              text: `${audioOnlySnap ? 'Audio' : 'Vidéo'} enregistré (${(blob.size / (1024 * 1024)).toFixed(2)} Mo) et archivé dans ${folder}/${filename}.`,
            });
          } catch (err) {
            setNotice({
              kind: 'error',
              text:
                err instanceof Error
                  ? `Enregistré localement, erreur d’archivage serveur : ${err.message}`
                  : 'Enregistré localement dans le navigateur.',
            });
          } finally {
            setIsSaving(false);
          }
        })();
      };

      finalStream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      });

      recorder.start(1000);
      setIsRecording(true);
      setIsPaused(false);
      isPausedRef.current = false;
      setMicMuted(false);
      elapsedSecRef.current = 0;
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        if (!isPausedRef.current) {
          elapsedSecRef.current += 1;
          setElapsedSec(elapsedSecRef.current);
        }
      }, 1000);

      void refreshDevices();
    } catch (err) {
      stopAllStreams();
      setIsRecording(false);
      setNotice({
        kind: 'error',
        text:
          err instanceof Error
            ? `Capture annulée ou refusée : ${err.message}`
            : 'Autorisez l’accès caméra / écran / micro dans votre navigateur.',
      });
    }
  };

  const handleTogglePause = () => {
    const rec = mediaRecorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setIsPaused(true);
      isPausedRef.current = true;
    } else if (rec.state === 'paused') {
      rec.resume();
      setIsPaused(false);
      isPausedRef.current = false;
    }
  };

  const handleToggleMicMute = () => {
    const next = !micMuted;
    setMicMuted(next);
    micTracksRef.current.forEach((t) => {
      t.enabled = !next;
    });
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopAllStreams();
      setIsRecording(false);
    }
  };

  // REAL OBS-Style Instant Screenshot Capture (.png -> 01_images/)
  const handleInstantScreenshot = async () => {
    setNotice(null);
    setIsCapturingShot(true);
    let tempStream: MediaStream | null = null;
    try {
      let sourceVideo: HTMLVideoElement | null = null;
      if (isRecording && recordMode !== 'audio' && previewVideoRef.current && previewVideoRef.current.videoWidth > 0) {
        sourceVideo = previewVideoRef.current;
      } else {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          throw new Error('Capture d’écran non supportée par ce navigateur.');
        }
        tempStream = await navigator.mediaDevices.getDisplayMedia({
          video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        const v = document.createElement('video');
        v.srcObject = tempStream;
        v.muted = true;
        await v.play();
        await new Promise((r) => window.setTimeout(r, 150));
        sourceVideo = v;
      }

      const canvas = document.createElement('canvas');
      canvas.width = sourceVideo.videoWidth || 1280;
      canvas.height = sourceVideo.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas indisponible.');
      ctx.drawImage(sourceVideo, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Échec de génération de la capture PNG.');

      const blobUrl = URL.createObjectURL(blob);
      const filename = `screenshot_${Date.now()}.png`;
      const clipId = `shot_${Date.now()}`;

      setClips((prev) => [
        {
          id: clipId,
          filename,
          blobUrl,
          durationSec: 0,
          sizeBytes: blob.size,
          kind: 'screenshot',
          mode: 'screenshot',
          createdAt: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
      setSelectedClipId(clipId);

      const base64 = await blobToBase64(blob);
      const saved = await saveWorkspaceFile({
        folder: '01_images',
        filename,
        base64,
      });
      setClips((prev) =>
        prev.map((c) => (c.id === clipId ? { ...c, savedWorkspaceUrl: saved.file.url } : c))
      );
      setNotice({
        kind: 'success',
        text: `Capture d’écran PNG (${canvas.width}×${canvas.height}) archivée dans 01_images/${filename} !`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? `Capture d’écran annulée : ${err.message}` : 'Échec de la capture d’écran.',
      });
    } finally {
      if (tempStream) {
        tempStream.getTracks().forEach((t) => t.stop());
      }
      setIsCapturingShot(false);
    }
  };

  // Publish/Schedule to 1 or multiple social platforms via REAL backend /api/publish/schedule
  const handleQuickPublishSocial = async (platforms: PublishPlatformId[], label: string) => {
    const activeClip = clips.find((c) => c.id === selectedClipId) || clips[0];
    setPublishingId(label);
    setNotice(null);
    try {
      await createScheduledPublicationApi({
        mode: 'manual',
        platforms,
        topic: publishTitle.trim() || 'Clip Studio Live HEYDERN',
        brandName: 'HEYDERN',
        language: 'french',
        headline: publishTitle.trim() || 'Nouveau Clip HD',
        caption: publishCaption.trim() || 'Enregistré avec HEYDERN Studio Live & Record',
        hashtags: '#live #stream #heydern #clips #reels #tiktok',
        scheduledAt: new Date(Date.now() + 60_000).toISOString(),
        frequency: 'once',
        enabled: true,
        exportFileUrl: activeClip?.savedWorkspaceUrl || undefined,
      });
      setNotice({
        kind: 'success',
        text: `Publication programmée sur ${label}${activeClip ? ` avec le média ${activeClip.filename}` : ''} ! Consultez la file dans 6. Publier.`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la programmation sociale.',
      });
    } finally {
      setPublishingId(null);
    }
  };

  const toggleSocialSelection = (id: PublishPlatformId) => {
    setSelectedSocials((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const latestSavedVideo = clips.find((c) => c.kind === 'video')?.filename || 'studio_capture.webm';
  const rtmpFullUrl = `${streamUrl.replace(/\/$/, '')}/${streamKey || 'VOTRE_STREAM_KEY'}`;
  const ffmpegRelayCommand = `ffmpeg -re -i "studio-workspace/02_videos/${latestSavedVideo}" -c:v libx264 -preset veryfast -b:v ${bitrateKbps}k -maxrate ${bitrateKbps}k -bufsize ${Number(bitrateKbps) * 2}k -pix_fmt yuv420p -g 60 -c:a aac -b:a 160k -ar 48000 -f flv "${rtmpFullUrl}"`;

  const handleCopyRelayCommand = async () => {
    try {
      await navigator.clipboard.writeText(ffmpegRelayCommand);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      setNotice({ kind: 'error', text: 'Impossible de copier dans le presse-papiers.' });
    }
  };

  const activeClip = clips.find((c) => c.id === selectedClipId) || clips[0];

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Studio OBS WebRTC Réel · Capture Écran PNG, Enregistreur Vidéo HD/60fps & Audio Podcast + Publication Multi-Plateformes
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Studio Live & Recording (Style OBS + Intégrations Directes)
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Capturez votre écran en PNG (<code className="text-[#E7C796]">01_images/</code>), enregistrez Vidéo/PiP/OBS (<code className="text-[#E7C796]">02_videos/</code>) ou Audio seul (<code className="text-[#E7C796]">05_audio/</code>), puis publiez ou streamez en 1 clic ci-dessous.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleInstantScreenshot()}
            disabled={isCapturingShot}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-60 cursor-pointer"
          >
            {isCapturingShot ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImageIcon className="h-3.5 w-3.5" />}
            <span>Capture Écran PNG (1 clic)</span>
          </button>

          {onNavigate && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('gaming')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Option obs-studio-master & Gaming Hub</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5 text-[#E11D64]" />
                <span>Réglages OBS / Cam / Micro</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Dedicated Option Card for local obs-studio-master source integration */}
      <div className="rounded-xl border border-[#E7C796]/40 bg-[#140F12] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-[#E7C796]">
            Option Supplémentaire Intégrée : Application & Code Source Local <code>obs-studio-master</code>
          </p>
          <p className="font-mono text-[11px] text-[#D6C6CE]">
            C:\Users\jjqlql\Desktop\REELS FACTORY\VIDEO EDITING AND GENERATION APPS CODE SOURCES\obs-studio-master · WebSocket ws://127.0.0.1:4455
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedPlatform('obs_studio');
              setStreamUrl('ws://127.0.0.1:4455');
              setNotice({
                kind: 'success',
                text: 'Profil obs-studio-master (C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\VIDEO EDITING AND GENERATION APPS CODE SOURCES\\obs-studio-master) sélectionné sur ws://127.0.0.1:4455 !',
              });
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#0D0B0E] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] cursor-pointer"
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Activer Pont Local obs-studio-master</span>
          </button>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('gaming')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Piloter Scènes obs-studio-master & Gaming</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border p-4 text-xs flex items-center gap-2 ${
            notice.kind === 'success'
              ? 'border-emerald-500/45 bg-emerald-950/20 text-emerald-200'
              : 'border-rose-500/45 bg-rose-950/20 text-rose-200'
          }`}
        >
          {notice.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* REAL OBS-Style WebRTC Recorder (Screen / Cam / PiP / Audio / Screenshot) */}
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  isRecording
                    ? isPaused
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/25 text-rose-400 animate-pulse'
                    : 'bg-blue-500/20 text-blue-400'
                }`}
              >
                {recordMode === 'audio' ? <Mic className="h-5 w-5" /> : <Video className="h-5 w-5" />}
              </span>
              <div>
                <h3 className="text-base font-bold text-white">Enregistreur OBS Studio (Vidéo, Audio & Capture Écran)</h3>
                <p className="text-xs text-[#9B8992]">
                  Scènes Écran HD, Webcam, PiP + Overlay Live ou Audio Podcast Seul
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Qualité d’enregistrement"
                value={captureQuality}
                disabled={isRecording}
                onChange={(e) => setCaptureQuality(e.target.value as typeof captureQuality)}
                className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-[11px] font-mono text-[#E7C796] disabled:opacity-50"
              >
                <option value="720p30">720p · 30 FPS</option>
                <option value="1080p30">1080p · 30 FPS</option>
                <option value="1080p60">1080p · 60 FPS Pro</option>
              </select>

              {isRecording && (
                <span className="inline-flex items-center gap-2 rounded-full border border-rose-500/50 bg-rose-500/15 px-3 py-1 font-mono text-xs font-bold text-rose-300">
                  <span className={`h-2 w-2 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-rose-500 animate-ping'}`} />
                  {isPaused ? 'PAUSE' : 'REC'} {formatTimer(elapsedSec)}
                </span>
              )}
            </div>
          </div>

          {/* Live Monitor / Audio Studio Meter */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-[#080608] flex items-center justify-center">
            <video
              ref={previewVideoRef}
              muted
              playsInline
              className={`h-full w-full object-contain ${isRecording && recordMode !== 'audio' ? 'block' : 'hidden'}`}
            />
            {isRecording && recordMode === 'audio' && (
              <div className="text-center px-6 space-y-4 w-full max-w-md">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E11D64]/20 border border-[#E11D64]/50 text-[#E11D64] animate-pulse">
                  <Mic className="h-8 w-8" />
                </div>
                <p className="text-sm font-bold text-white">Enregistrement Audio Studio en cours…</p>
                <p className="font-mono text-xl font-bold text-[#E7C796]">{formatTimer(elapsedSec)}</p>
                <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-[#E11D64] transition-all duration-75"
                    style={{ width: `${vuLevel}%` }}
                  />
                </div>
              </div>
            )}
            {!isRecording && (
              <div className="text-center px-6 space-y-2">
                <Layers className="h-9 w-9 text-[#8F7D86] mx-auto" />
                <p className="text-xs font-semibold text-white">Moniteur OBS Prêt — 4 Scènes + Capture PNG</p>
                <p className="text-[11px] text-[#9B8992] max-w-md mx-auto">
                  Choisissez une scène (Écran HD, Webcam, PiP avec Overlay ou Audio Seul), puis lancez la capture ou prenez un screenshot instantané.
                </p>
              </div>
            )}

            {/* In-monitor quick screenshot overlay button during recording */}
            {isRecording && recordMode !== 'audio' && (
              <button
                type="button"
                onClick={() => void handleInstantScreenshot()}
                className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-3 text-[11px] font-semibold text-white hover:border-[#E7C796] cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[#E7C796]" />
                <span>Snapshot PNG</span>
              </button>
            )}
          </div>

          {/* Real Live Audio Mixer / VU-Meter Bar */}
          <div className="rounded-xl border border-white/8 bg-[#0D0B0E] px-3.5 py-2.5 flex items-center gap-3">
            <Volume2 className="h-4 w-4 text-[#E7C796] shrink-0" />
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[#A896A0]">
                <span>Mixeur Audio Micro (Web Audio DSP)</span>
                <span className="font-mono text-[#E7C796]">{micMuted ? 'MUET' : `${vuLevel}%`}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/8 overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    vuLevel > 82 ? 'bg-rose-500' : vuLevel > 48 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: micMuted ? '0%' : `${vuLevel}%` }}
                />
              </div>
            </div>
            {isRecording && (
              <button
                type="button"
                onClick={handleToggleMicMute}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                  micMuted
                    ? 'border-rose-500/50 bg-rose-500/20 text-rose-300'
                    : 'border-white/12 bg-[#1B1418] text-white'
                }`}
              >
                {micMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-emerald-400" />}
                <span>{micMuted ? 'Muet' : 'Micro ON'}</span>
              </button>
            )}
          </div>

          {/* 4 OBS Scene Selector Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'screen', label: 'Écran HD', icon: Monitor },
              { id: 'webcam', label: 'Webcam', icon: Camera },
              { id: 'pip', label: 'PiP + Overlay', icon: PictureInPicture2 },
              { id: 'audio', label: 'Audio Seul', icon: Mic },
            ].map((m) => {
              const Icon = m.icon;
              const active = recordMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={isRecording}
                  onClick={() => setRecordMode(m.id as typeof recordMode)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                      : 'border-white/8 bg-[#1B1418] text-[#B7A6AF] hover:border-white/20'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* OBS PiP & Live Overlay Controls when PiP mode selected */}
          {recordMode === 'pip' && (
            <div className="rounded-xl border border-[#E7C796]/25 bg-[#191216] p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs items-center">
              <div className="sm:col-span-4">
                <label className="block text-[10px] text-[#A896A0] mb-1">Position Webcam PiP</label>
                <select
                  value={pipCorner}
                  disabled={isRecording}
                  onChange={(e) => setPipCorner(e.target.value as typeof pipCorner)}
                  className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
                >
                  <option value="br">Bas-Droite</option>
                  <option value="bl">Bas-Gauche</option>
                  <option value="tr">Haut-Droite</option>
                  <option value="tl">Haut-Gauche</option>
                </select>
              </div>
              <div className="sm:col-span-5">
                <label className="block text-[10px] text-[#A896A0] mb-1">Bandeau Overlay Live OBS</label>
                <input
                  type="text"
                  value={obsOverlayText}
                  disabled={isRecording}
                  onChange={(e) => setObsOverlayText(e.target.value)}
                  placeholder="LIVE · VOTRE TITRE..."
                  className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                />
              </div>
              <label className="sm:col-span-3 flex items-center gap-1.5 text-[11px] text-[#D6C6CE] pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showOverlayOnCanvas}
                  disabled={isRecording}
                  onChange={(e) => setShowOverlayOnCanvas(e.target.checked)}
                  className="accent-[#E11D64]"
                />
                <span>Afficher Overlay</span>
              </label>
            </div>
          )}

          {/* Hardware Device Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D0B0E] px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={recordMode === 'audio' ? true : includeMic}
                disabled={isRecording || recordMode === 'audio'}
                onChange={(e) => setIncludeMic(e.target.checked)}
                className="accent-[#E11D64]"
              />
              <Mic className="h-3.5 w-3.5 text-[#E7C796]" />
              <span className="text-white">Micro actif</span>
            </label>

            <select
              aria-label="Sélectionner la caméra"
              value={selectedCamId}
              disabled={isRecording || recordMode === 'audio' || videoDevices.length === 0}
              onChange={(e) => setSelectedCamId(e.target.value)}
              className="h-9 rounded-xl border border-white/10 bg-[#0D0B0E] px-2.5 text-xs text-white disabled:opacity-50"
            >
              {videoDevices.length === 0 ? (
                <option value="">Caméra par défaut</option>
              ) : (
                videoDevices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Caméra ${idx + 1}`}
                  </option>
                ))
              )}
            </select>

            <select
              aria-label="Sélectionner le microphone"
              value={selectedMicId}
              disabled={isRecording || (!includeMic && recordMode !== 'audio') || audioDevices.length === 0}
              onChange={(e) => setSelectedMicId(e.target.value)}
              className="h-9 rounded-xl border border-white/10 bg-[#0D0B0E] px-2.5 text-xs text-white disabled:opacity-50"
            >
              {audioDevices.length === 0 ? (
                <option value="">Micro par défaut</option>
              ) : (
                audioDevices.map((d, idx) => (
                  <option key={d.deviceId || idx} value={d.deviceId}>
                    {d.label || `Micro ${idx + 1}`}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Primary OBS Record / Pause / Stop / Screenshot Action Row */}
          {!isRecording ? (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <button
                type="button"
                onClick={() => void handleStartRecording()}
                disabled={isSaving}
                className="sm:col-span-8 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E11D64] text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : recordMode === 'audio' ? <Mic className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                <span>
                  {isSaving
                    ? 'Archivage en cours...'
                    : recordMode === 'audio'
                      ? 'Démarrer Enregistrement Audio (05_audio/)'
                      : 'Démarrer la Capture Vidéo Réelle (OBS)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleInstantScreenshot()}
                disabled={isCapturingShot}
                className="sm:col-span-4 flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E7C796]/45 bg-[#1B1418] text-xs font-bold text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-60 cursor-pointer"
              >
                {isCapturingShot ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                <span>Capture Écran PNG</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="sm:col-span-4 flex h-11 items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-950/30 text-xs font-bold text-amber-200 hover:bg-amber-900/40 cursor-pointer"
              >
                {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                <span>{isPaused ? 'Reprendre' : 'Pause'}</span>
              </button>
              <button
                type="button"
                onClick={handleStopRecording}
                className="sm:col-span-8 flex h-11 items-center justify-center gap-2 rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                <Square className="h-4 w-4 fill-current" />
                <span>
                  Arrêter & Archiver dans {recordMode === 'audio' ? '05_audio/' : '02_videos/'}
                </span>
              </button>
            </div>
          )}

          {/* Recorded Clips, Audios & Screenshots Gallery */}
          {clips.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-white/8">
              <p className="text-xs font-semibold text-white">
                Captures, Vidéos & Audios enregistrés ({clips.length})
              </p>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {clips.map((clip) => {
                  const isSelected = clip.id === (activeClip?.id || '');
                  return (
                    <div
                      key={clip.id}
                      onClick={() => setSelectedClipId(clip.id)}
                      className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-[#E11D64]/60 bg-[#1B1117]'
                          : 'border-white/8 bg-[#0D0B0E] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {clip.kind === 'screenshot' ? (
                          <img
                            src={clip.blobUrl}
                            alt={clip.filename}
                            className="h-10 w-16 rounded object-cover border border-white/15 shrink-0"
                          />
                        ) : (
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/8 text-[#E7C796] shrink-0">
                            {clip.kind === 'audio' ? <Mic className="h-4 w-4" /> : <Film className="h-4 w-4" />}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{clip.filename}</p>
                          <p className="text-[10px] text-[#9B8992]">
                            {clip.kind.toUpperCase()} • {clip.durationSec > 0 ? `${formatTimer(clip.durationSec)} • ` : ''}
                            {(clip.sizeBytes / (1024 * 1024)).toFixed(2)} Mo • {clip.createdAt}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={clip.savedWorkspaceUrl || clip.blobUrl}
                          download={clip.filename}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-[11px] font-semibold text-white hover:bg-white/20"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{clip.kind === 'screenshot' ? '.png' : '.webm'}</span>
                        </a>
                        {clip.kind === 'video' && onSendRecordingToEditor && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSendRecordingToEditor(clip.savedWorkspaceUrl || clip.blobUrl, 'pro-editor');
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                            >
                              <Film className="h-3.5 w-3.5" />
                              <span>Éditeur Pro</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSendRecordingToEditor(clip.savedWorkspaceUrl || clip.blobUrl, 'studio');
                              }}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-2.5 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
                            >
                              <Wand2 className="h-3.5 w-3.5" />
                              <span>Éditeur</span>
                            </button>
                          </>
                        )}
                        {clip.kind === 'audio' && onSendAudioToEditor && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSendAudioToEditor(clip.savedWorkspaceUrl || clip.blobUrl);
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Utiliser Audio</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RTMP Live Streaming Hub (Honest Ingest & FFmpeg / OBS Relay) */}
        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
              <Radio className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white">Diffusion Live RTMP (Kick / Twitch / YouTube / TikTok)</h3>
              <p className="text-xs text-[#9B8992]">Pré-réglages d’ingestion & commande relais FFmpeg / OBS</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {RTMP_PRESETS.slice(0, 7).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPlatform(p.id);
                  setStreamUrl(masterSettings?.platforms[p.id]?.rtmpUrl || p.url);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                  selectedPlatform === p.id
                    ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                    : 'border-white/10 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="stream-url-input" className="block text-xs font-semibold text-white mb-1">
                Serveur RTMP / RTMPS
              </label>
              <input
                id="stream-url-input"
                type="text"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label htmlFor="stream-key-input" className="block text-xs font-semibold text-white mb-1">
                  Stream Key
                </label>
                <input
                  id="stream-key-input"
                  type="password"
                  value={streamKey}
                  onChange={(e) => setStreamKey(e.target.value)}
                  placeholder="live_xxxxxxxx..."
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="stream-bitrate" className="block text-xs font-semibold text-white mb-1">
                  Bitrate (kbps)
                </label>
                <select
                  id="stream-bitrate"
                  value={bitrateKbps}
                  onChange={(e) => setBitrateKbps(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="2500">2500 (720p)</option>
                  <option value="4500">4500 (1080p)</option>
                  <option value="6000">6000 (1080p60)</option>
                  <option value="8000">8000 (Kick Pro)</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 text-[11px] text-amber-100 space-y-1.5">
              <p className="font-semibold text-[#E7C796] flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5" />
                Relais RTMP FFmpeg / OBS (Zéro simulation)
              </p>
              <p className="text-[#C8B9C1] leading-relaxed">
                Copiez cette commande FFmpeg sur votre PC (ou utilisez l’URL + Stream Key dans OBS Studio) pour diffuser en direct votre flux ou rush archivé :
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#080608] p-3 space-y-2">
              <pre className="text-[10px] font-mono text-emerald-300 whitespace-pre-wrap break-all leading-relaxed">
                {ffmpegRelayCommand}
              </pre>
              <button
                type="button"
                onClick={() => void handleCopyRelayCommand()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-[11px] font-semibold text-white hover:border-[#E7C796]/50 cursor-pointer"
              >
                {copiedCmd ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-[#E7C796]" />}
                <span>{copiedCmd ? 'Commande FFmpeg copiée !' : 'Copier la commande FFmpeg RTMP'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* FULL SOCIAL MEDIA & STREAMING INTEGRATIONS DOCK DIRECTLY UNDER THE RECORDER */}
      <section className="rounded-2xl border border-[#E11D64]/35 bg-[#140F12] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
          <div>
            <p className="text-xs font-medium text-[#E7C796] mb-0.5 flex items-center gap-1.5">
              <Share2 className="h-3.5 w-3.5" />
              <span>Dock d’Intégration & Publication Rapide Sous l’Enregistreur</span>
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              Publier sur les Réseaux Sociaux & Connecter vos Plateformes de Streaming
            </h2>
            <p className="text-xs text-[#A896A0] mt-0.5">
              Média sélectionné :{' '}
              <span className="font-mono text-[#E7C796]">
                {activeClip ? `${activeClip.filename} (${activeClip.kind.toUpperCase()})` : 'Aucun rush encore enregistré (vous pouvez programmer dès maintenant)'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={selectedSocials.length === 0 || publishingId !== null}
              onClick={() =>
                void handleQuickPublishSocial(
                  selectedSocials,
                  `${selectedSocials.length} réseaux (${selectedSocials.join(', ')})`
                )
              }
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {publishingId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>Publier / Planifier sur {selectedSocials.length} réseau(x)</span>
            </button>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('publish')}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Ouvrir File 6. Publier</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Title & Caption for Instant Publishing */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-white mb-1">Titre du Clip / Live / Post</label>
            <input
              type="text"
              value={publishTitle}
              onChange={(e) => setPublishTitle(e.target.value)}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-white mb-1">Légende / Description rapide</label>
            <input
              type="text"
              value={publishCaption}
              onChange={(e) => setPublishCaption(e.target.value)}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
        </div>

        {/* ROW 1: 10 SOCIAL MEDIA ONE-CLICK PUBLISH & CONNECT BUTTONS */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
              1. Réseaux Sociaux — Publier / Planifier votre Capture (10 Plateformes)
            </h3>
            <button
              type="button"
              onClick={() =>
                setSelectedSocials(
                  selectedSocials.length === SOCIAL_PUBLISH_BUTTONS.length
                    ? []
                    : SOCIAL_PUBLISH_BUTTONS.map((s) => s.id)
                )
              }
              className="text-[11px] text-[#E7C796] hover:underline cursor-pointer"
            >
              {selectedSocials.length === SOCIAL_PUBLISH_BUTTONS.length ? 'Tout désélectionner' : 'Tout sélectionner (10)'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {SOCIAL_PUBLISH_BUTTONS.map((soc) => {
              const checked = selectedSocials.includes(soc.id);
              const handle = masterSettings?.platforms[soc.id]?.handle;
              return (
                <div
                  key={soc.id}
                  className={`rounded-xl border p-3 bg-[#0D0B0E] space-y-2 transition-colors ${
                    checked ? 'border-[#E11D64] bg-[#1B1016]' : soc.accent
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => toggleSocialSelection(soc.id)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-xs font-bold text-white truncate">{soc.label}</p>
                      <p className="text-[10px] text-[#9B8992] truncate">{handle || soc.formatTag}</p>
                    </button>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSocialSelection(soc.id)}
                      className="accent-[#E11D64] shrink-0"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={publishingId !== null}
                      onClick={() => void handleQuickPublishSocial([soc.id], soc.label)}
                      className="flex-1 h-7 rounded-lg bg-[#E11D64]/20 border border-[#E11D64]/45 text-[10px] font-bold text-white hover:bg-[#E11D64] transition-colors cursor-pointer"
                    >
                      Publier
                    </button>
                    <a
                      href={soc.uploadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Ouvrir Studio ${soc.label}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-[#1B1418] text-[#E7C796] hover:border-[#E7C796]"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ROW 2: 10 STREAMING PLATFORMS & OBS ONE-CLICK INTEGRATION BUTTONS */}
        <div className="space-y-2.5 pt-2 border-t border-white/8">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
              2. Plateformes de Streaming & OBS — Connexion & Ingestion Live (10 Connecteurs)
            </h3>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="text-[11px] text-[#A896A0] hover:text-white cursor-pointer"
              >
                Gérer les chaînes dans Paramètres →
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {RTMP_PRESETS.map((plat) => {
              const active = selectedPlatform === plat.id;
              const configured = masterSettings?.platforms[plat.id];
              return (
                <div
                  key={plat.id}
                  className={`rounded-xl border p-3 bg-[#0D0B0E] space-y-2 transition-colors ${
                    active ? 'border-[#E7C796] bg-[#1A1412]' : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{plat.label}</p>
                      <p className="text-[10px] text-[#9B8992] truncate">
                        {configured?.handle || (configured?.enabled ? 'Activé' : 'Prêt RTMP/OBS')}
                      </p>
                    </div>
                    <Radio className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#E11D64]' : 'text-[#8F7D86]'}`} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPlatform(plat.id);
                        setStreamUrl(configured?.rtmpUrl || plat.url);
                        setNotice({
                          kind: 'success',
                          text: `Serveur ${plat.label} chargé dans le panneau RTMP/OBS (${configured?.rtmpUrl || plat.url}).`,
                        });
                      }}
                      className="flex-1 h-7 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] text-[10px] font-bold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
                    >
                      Charger RTMP
                    </button>
                    <a
                      href={plat.studioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Ouvrir Dashboard ${plat.label}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/12 bg-[#140F12] text-white hover:border-[#E11D64]"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
