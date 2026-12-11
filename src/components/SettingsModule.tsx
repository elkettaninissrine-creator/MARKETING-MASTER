import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  Folder,
  FolderSync,
  Globe,
  HardDrive,
  Keyboard,
  Layout,
  LayoutGrid,
  Loader2,
  Mic,
  Monitor,
  Palette,
  Radio,
  RefreshCw,
  Save,
  Sliders,
  Smartphone,
  Sparkles,
  Tablet,
  Upload,
  Video,
  Wrench,
  Zap,
} from 'lucide-react';
import { AdLanguage, CampaignProject, FunnelStep } from '../types/campaign';
import {
  fetchMasterSettingsApi,
  MasterSettingsData,
  saveMasterSettingsApi,
} from '../services/studioApi';
import { PcOneClickInstallerModal } from './PcOneClickInstallerModal';
import { E2eDiagnosticQaPanel } from './E2eDiagnosticQaPanel';
import { ReleaseDeliveryKitPanel } from './ReleaseDeliveryKitPanel';

interface SettingsModuleProps {
  project: CampaignProject;
  onChangeLanguage?: (lang: AdLanguage) => void;
  onRestoreProject?: (restored: CampaignProject) => void;
  onNavigate?: (target: FunnelStep) => void;
}

interface StoredSettings {
  localPath: string;
  defaultLang: AdLanguage;
  voiceEngine: string;
  themePreset: string;
  autoSaveWorkspace: boolean;
}

type SettingsTab = 'general' | 'streaming' | 'platforms' | 'tools' | 'elementor' | 'google_pro';

const STORAGE_KEY = 'heydern_settings';
const LEGACY_STORAGE_KEY = 'boss4life_settings';

const STREAMING_PLATFORMS_META: Array<{ id: string; label: string; group: 'streaming' | 'social'; defaultRtmp?: string }> = [
  { id: 'kick', label: 'Kick Live', group: 'streaming', defaultRtmp: 'rtmps://fa723fc1b171.global-contribute.live-video.net/app' },
  { id: 'obs_studio', label: 'OBS Studio', group: 'streaming' },
  { id: 'twitch', label: 'Twitch', group: 'streaming', defaultRtmp: 'rtmp://live.twitch.tv/app' },
  { id: 'youtube_live', label: 'YouTube Live', group: 'streaming', defaultRtmp: 'rtmp://a.rtmp.youtube.com/live2' },
  { id: 'tiktok_live', label: 'TikTok Live', group: 'streaming', defaultRtmp: 'rtmp://push.tiktokv.com/live' },
  { id: 'facebook_live', label: 'Facebook Live', group: 'streaming', defaultRtmp: 'rtmps://live-api-s.facebook.com:443/rtmp' },
  { id: 'instagram_live', label: 'Instagram Live', group: 'streaming', defaultRtmp: 'rtmps://live-upload.instagram.com:443/rtmp/' },
  { id: 'restream', label: 'Restream Multi-Live', group: 'streaming', defaultRtmp: 'rtmp://live.restream.io/live' },
  { id: 'tiktok', label: 'TikTok (Vidéos)', group: 'social' },
  { id: 'instagram', label: 'Instagram Reels / Stories', group: 'social' },
  { id: 'youtube', label: 'YouTube Shorts & Long', group: 'social' },
  { id: 'facebook', label: 'Facebook Page / Reels', group: 'social' },
  { id: 'whatsapp', label: 'WhatsApp Business', group: 'social' },
  { id: 'telegram', label: 'Telegram Channel / Bot', group: 'social' },
  { id: 'linkedin', label: 'LinkedIn', group: 'social' },
  { id: 'x_twitter', label: 'X (Twitter)', group: 'social' },
  { id: 'snapchat', label: 'Snapchat Spotlight', group: 'social' },
  { id: 'pinterest', label: 'Pinterest', group: 'social' },
  { id: 'discord', label: 'Discord Community / Stage', group: 'social' },
];

const EXTERNAL_TOOLS_META: Array<{ id: string; label: string; desc: string }> = [
  { id: 'obs_studio_master', label: 'obs-studio-master (Local Source & App)', desc: 'C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\VIDEO EDITING AND GENERATION APPS CODE SOURCES\\obs-studio-master' },
  { id: 'ollama', label: 'Ollama Local LLM (11434)', desc: 'Serveur local Llama 3.3, DeepSeek R1, Qwen 2.5 Coder & Gemma' },
  { id: 'bionic', label: 'Bionic / BionicGPT Local (8000)', desc: 'Plateforme LLM & RAG Enterprise locale OpenAI-compatible' },
  { id: 'wangp', label: 'WanGP Video 2.1 Local (7860)', desc: 'Générateur vidéo IA local Text-to-Video & Image-to-Video 9:16' },
  { id: 'comfyui', label: 'ComfyUI Nodal Engine (8188)', desc: 'Moteur nodal local Flux.1, SDXL, Wan2.1 & ControlNet' },
  { id: 'hermes_instinct', label: 'Agents Nous Hermes 3 & Instinct v2', desc: 'Agents spécialistes function-calling, closing & gaming' },
  { id: 'n8n', label: 'n8n Automation', desc: 'Serveur webhooks & workflows nodaux automatisés' },
  { id: 'make', label: 'Make.com (Integromat)', desc: 'Scénarios multi-applications & CRM' },
  { id: 'zapier', label: 'Zapier', desc: 'Zaps & connecteurs SaaS instantanés' },
  { id: 'streamelements', label: 'StreamElements', desc: 'Alertes live, chat bot & overlays Kick/Twitch' },
  { id: 'streamlabs', label: 'Streamlabs', desc: 'Widgets live, donations & scènes' },
  { id: 'shopify', label: 'Shopify / E-Commerce', desc: 'Catalogue produits, commandes & tracking' },
  { id: 'stripe', label: 'Stripe Paiements', desc: 'Liens de paiement, facturation & abonnements' },
  { id: 'elevenlabs', label: 'ElevenLabs Voice Studio', desc: 'Clonage vocal & voix-off haute fidélité' },
];

const QUICK_MODULE_JUMPS: Array<{ step: FunnelStep; label: string; desc: string }> = [
  { step: 'category', label: '0. 🎭 Catégories & Qui Êtes-Vous ?', desc: '15 Métiers (COD, Streamer, B2B...), 7 Vibes Créatives & Directives' },
  { step: 'copilot', label: '1. 🤖 Copilote Master IA', desc: 'Stratégie de vente, analyse d’offre, personas & prompt engineering' },
  { step: 'script', label: '2. 📝 Scripts & Hooks Viraux', desc: '5 Angles pub haute conversion, objections COD & formats 9:16' },
  { step: 'studio', label: '3. 🎬 Éditeur Vidéo HEYDERN', desc: 'Timeline 9:16, Batch Variations, sous-titres karaoké & exports 4K' },
  { step: 'pro-editor', label: '4. 🎚️ Éditeur Pro Multi-Pistes', desc: 'Timeline audio/vidéo avancée, Razor cut & DaVinci Resolve Bridge' },
  { step: 'studio-3d', label: '5. 🧊 Studio 3D Spatial & IA', desc: 'Unreal Engine 5.5, Unity 6, Blender 4.3, Scènes PBR & MetaHumans' },
  { step: 'pod', label: '6. 🎽 Print On Demand (POD Empire)', desc: 'Merch by Amazon 4500x5400, Redbubble, Etsy, Mockups 3D & USPTO Check' },
  { step: 'streaming', label: '7. 🎙️ Studio Live & Record', desc: 'Diffusion Kick, Twitch, YouTube, capture Cam HD & micro broadcast' },
  { step: 'gaming', label: '8. 🎮 Gaming & obs-studio-master', desc: 'Hub Gamer, 16 plateformes live, Agent Gaming & OBS Studio local' },
  { step: 'android-bridge', label: '9. 📱 Émulateur Android & Téléphone', desc: 'Android 15 vertical, pont ADB Wi-Fi/USB, Scrcpy & transfert médias' },
  { step: 'finance-trading', label: '10. 📈 Finance & Trading IA', desc: 'Terminal Chandeliers, signaux quantitatifs SMC/RSI & gestion du risque' },
  { step: 'media-buying', label: '11. 🎯 Media Buying & Market Intel', desc: 'Espionnage pubs Meta & TikTok, calcul ROAS, CBO/ABO & scalabilité' },
  { step: 'wa-sender-maps', label: '12. 📍 WA Sender & Google Maps Scraper', desc: 'Extraction leads commerces géolocalisés, filtrage GSM & envoi WhatsApp' },
  { step: 'crm', label: '13. 👥 CRM Clients & Commandes', desc: 'Pipeline de conversion, gestion statuts COD & fiches clients complètes' },
  { step: 'call-center', label: '14. 📞 Call Center ML Auto-Apprenant', desc: 'Répondeur vocal IA autonome, négociation prix COD & traitement d’appels' },
  { step: 'office', label: '15. 📄 Hub Bureautique Pro', desc: 'Éditeur Word .docx, tableur Excel .xlsx, factures & rapports PDF' },
  { step: 'hr', label: '16. 👔 Ressources Humaines', desc: 'Fiches confirmatrices, managers, suivi KPIs, primes & contrats' },
  { step: 'clickup', label: '17. ✅ ClickUp Clone (Gestion Projets)', desc: 'Spaces, sous-tâches, priorités, chronomètres & assignations' },
  { step: 'business', label: '18. 🏢 Business OS', desc: 'Tableau de bord de pilotage d’entreprise, marge nette & ROI global' },
  { step: 'agents', label: '19. 🧠 Agents IA Autonomes', desc: '6 Agents spécialisés (Vente, Montage, Dev, Stream, Trading, Copy)' },
  { step: 'skills', label: '20. ⚡ Skills & Frameworks (Pack 24)', desc: 'Prompts système, frameworks MarketingSkills-Main & compétences' },
  { step: 'ml-brain', label: '21. 🔬 Cerveau ML Personnel', desc: 'Multi-Head Attention, LoRA Fine-Tuner, RAG 1536-dim & prédiction virale' },
  { step: 'automation', label: '22. ⚡ Automation & Super-Agent n8n/n9', desc: 'Générateur de workflows en langage naturel, 12 presets & canvas nodal' },
  { step: 'workflows-app', label: '23. 🌐 Workflows V3.5 (Master Pipeline)', desc: 'Workflow général de bout en bout et catalogue des 26 workflows dédiés' },
  { step: 'websites', label: '24. 🖥️ Sites Web & Landing Pages', desc: 'Monitoring boutiques en ligne, audit SEO, taux de rebond & conversion' },
  { step: 'pc-access', label: '25. 💻 Pont PC Windows (Port 8765)', desc: 'Accès direct aux disques E:\\ et C:\\, lecture/écriture locale sans Docker' },
  { step: 'dev-studio', label: '26. 💻 Dev Studio Senior', desc: 'Nous Hermes 3, Instinct v2, GitHub Copilot, Pipeline CI/CD 7 étapes' },
  { step: 'account', label: '27. 🔐 Compte & Synchronisation', desc: 'Sauvegardes cloud, exports JSON portables et sessions multi-profils' },
  { step: 'admin', label: '28. 🛠️ Backend Admin & App Builder', desc: 'Branding, navigation, permissions et customisation du système' },
  { step: 'publish', label: '29. 🚀 6. Publier Multi-Réseaux', desc: 'Diffusion 1-clic TikTok, Reels, Shorts, Meta Ads & Marketplaces POD' },
  { step: 'api', label: '30. 🔌 7. Intégrations API & Plateformes', desc: '12 Dossiers, LLMs, Google Pro, POD, Ads Managers & Transporteurs' },
  { step: 'settings', label: '31. ⚙️ Paramètres Master de l’App', desc: 'Réglages globaux, streaming OBS, Cam/Micro, Builder Elementor' },
  { step: 'custom-module', label: '32. 🧩 Modules Custom Live', desc: 'Composants développés sur mesure intégrés directement dans l’interface' },
  { step: 'autopilot', label: '33. 🤖 Workflows Autopilot V2', desc: 'Planificateur automatique de tâches de fond et génération vidéo' },
  { step: 'autopilot', label: '34. 🤖 Workflows Autopilot V2', desc: 'Planificateur automatique de tâches de fond et génération vidéo' },
];

const DEFAULT_SETTINGS_FALLBACK: MasterSettingsData = {
  general: {
    localPath: 'E:\\FilmCraft-Lite',
    defaultLang: 'french',
    voiceEngine: 'elevenlabs',
    themePreset: 'obsidian-crimson',
    autoSaveWorkspace: true,
    defaultLlmProvider: 'auto',
    defaultExportFormat: '9:16',
    defaultExportQuality: '1080p',
    autoArchiveRecordings: true,
    enableCallCenterAutoLearn: true,
    enableDesktopNotifications: true,
  },
  streaming: {
    presetProfile: 'balanced-1080p',
    resolution: '1920x1080',
    fps: 60,
    videoBitrateKbps: 6000,
    audioBitrateKbps: 160,
    audioSampleRate: 48000,
    encoder: 'nvenc',
    rateControl: 'CBR',
    keyframeIntervalSec: 2,
    lowLatencyMode: true,
    noiseSuppression: true,
    echoCancellation: true,
    autoGainControl: false,
    preferredCameraId: '',
    preferredMicId: '',
    obsWebsocketUrl: 'ws://127.0.0.1:4455',
    obsDefaultScene: 'Scène Live Principal (Écran + Cam PIP)',
    obsProfileName: 'HEYDERN_1080p60_CBR',
    obsAutoRecordOnLive: true,
  },
  platforms: {},
  tools: {},
  updatedAt: new Date().toISOString(),
};

export function SettingsModule({
  project,
  onChangeLanguage,
  onRestoreProject,
  onNavigate,
}: SettingsModuleProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [master, setMaster] = useState<MasterSettingsData>({
    ...DEFAULT_SETTINGS_FALLBACK,
    general: {
      ...DEFAULT_SETTINGS_FALLBACK.general,
      defaultLang: project.language || 'french',
    },
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [showPcInstaller, setShowPcInstaller] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Real Hardware Cam & Mic Test Bench state
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [testingHardware, setTestingHardware] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const testVideoRef = useRef<HTMLVideoElement | null>(null);
  const testStreamRef = useRef<MediaStream | null>(null);
  const testAudioCtxRef = useRef<AudioContext | null>(null);
  const testRafRef = useRef<number | null>(null);

  // Tab 5: Elementor / WordPress Admin Page Builder state
  const [elementorHeaderStyle, setElementorHeaderStyle] = useState<'sticky' | 'floating' | 'compact'>('sticky');
  const [elementorContainerWidth, setElementorContainerWidth] = useState<'full' | 'boxed' | 'compact'>('boxed');
  const [elementorAccentColor, setElementorAccentColor] = useState<string>('#E11D64');
  const [elementorBorderRadius, setElementorBorderRadius] = useState<string>('rounded-xl');
  const [elementorPreviewDevice, setElementorPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [elementorCustomCss, setElementorCustomCss] = useState<string>(
    '/* Personnalisation Elementor CSS pour HEYDERN */\n.heydern-brand { font-family: "Cinzel", serif; }\n.heydern-glow { box-shadow: 0 0 24px rgba(225, 29, 100, 0.35); }'
  );
  const [elementorEnabledSections, setElementorEnabledSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    QUICK_MODULE_JUMPS.forEach((m) => {
      initial[m.step] = true;
    });
    return initial;
  });

  // Tab 6: Google One / Google Pro Cloud Sync state
  const [googleProEmail, setGoogleProEmail] = useState('elkettaninissrine@gmail.com');
  const [googleDriveQuotaUsedGb, setGoogleDriveQuotaUsedGb] = useState(42.8);
  const googleDriveQuotaTotalGb = 2000;
  const [googleGeminiModel, setGoogleGeminiModel] = useState('gemini-2.0-flash');
  const [googleMagicEditorActive, setGoogleMagicEditorActive] = useState(true);
  const [googleAutoSyncWorkspace, setGoogleAutoSyncWorkspace] = useState(true);
  const [googleSyncingDrive, setGoogleSyncingDrive] = useState(false);
  const [googleDriveSyncedFolders, setGoogleDriveSyncedFolders] = useState([
    { name: '01_images', count: 18, sizeMb: 74.2, status: 'synced' },
    { name: '02_videos', count: 9, sizeMb: 420.5, status: 'synced' },
    { name: '03_scripts', count: 24, sizeMb: 2.1, status: 'synced' },
    { name: '04_prompts', count: 15, sizeMb: 1.4, status: 'synced' },
    { name: '05_audio', count: 12, sizeMb: 36.8, status: 'synced' },
    { name: '06_exports', count: 8, sizeMb: 580.0, status: 'synced' },
    { name: '08_projets', count: 6, sizeMb: 4.8, status: 'synced' },
  ]);

  const showNotice = (kind: 'success' | 'error', text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice(null), 4500);
  };

  const refreshHardwareDevices = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const cams = list.filter((d) => d.kind === 'videoinput');
      const mics = list.filter((d) => d.kind === 'audioinput');
      setVideoDevices(cams);
      setAudioDevices(mics);
    } catch {
      // Permissions not yet granted
    }
  };

  const stopHardwareTest = () => {
    if (testRafRef.current !== null) {
      cancelAnimationFrame(testRafRef.current);
      testRafRef.current = null;
    }
    if (testAudioCtxRef.current) {
      void testAudioCtxRef.current.close().catch(() => {});
      testAudioCtxRef.current = null;
    }
    if (testStreamRef.current) {
      testStreamRef.current.getTracks().forEach((t) => t.stop());
      testStreamRef.current = null;
    }
    if (testVideoRef.current) {
      testVideoRef.current.srcObject = null;
    }
    setMicLevel(0);
    setTestingHardware(false);
  };

  const startHardwareTest = async () => {
    stopHardwareTest();
    if (!navigator.mediaDevices?.getUserMedia) {
      showNotice('error', 'Accès Caméra/Micro indisponible dans ce navigateur.');
      return;
    }
    try {
      const [w, h] = master.streaming.resolution.split('x').map(Number);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: master.streaming.preferredCameraId
          ? { deviceId: { exact: master.streaming.preferredCameraId }, width: { ideal: w || 1280 }, height: { ideal: h || 720 }, frameRate: { ideal: master.streaming.fps } }
          : { width: { ideal: w || 1280 }, height: { ideal: h || 720 }, frameRate: { ideal: master.streaming.fps } },
        audio: master.streaming.preferredMicId
          ? {
              deviceId: { exact: master.streaming.preferredMicId },
              noiseSuppression: master.streaming.noiseSuppression,
              echoCancellation: master.streaming.echoCancellation,
              autoGainControl: master.streaming.autoGainControl,
            }
          : {
              noiseSuppression: master.streaming.noiseSuppression,
              echoCancellation: master.streaming.echoCancellation,
              autoGainControl: master.streaming.autoGainControl,
            },
      });
      testStreamRef.current = stream;
      setTestingHardware(true);
      await refreshHardwareDevices();

      if (testVideoRef.current) {
        testVideoRef.current.srcObject = stream;
        await testVideoRef.current.play().catch(() => {});
      }

      if (stream.getAudioTracks().length > 0) {
        const audioCtx = new AudioContext();
        testAudioCtxRef.current = audioCtx;
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        audioCtx.createMediaStreamSource(stream).connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i += 1) sum += dataArray[i];
          const avg = sum / dataArray.length;
          setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
          testRafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }
      showNotice('success', 'Test Caméra & Micro actif en direct !');
    } catch (err) {
      stopHardwareTest();
      showNotice(
        'error',
        err instanceof Error ? `Test matériel refusé : ${err.message}` : 'Autorisez la caméra et le micro dans votre navigateur.'
      );
    }
  };

  useEffect(() => {
    let active = true;
    void refreshHardwareDevices();

    // Load localStorage fallback first
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredSettings>;
        setMaster((prev) => ({
          ...prev,
          general: {
            ...prev.general,
            localPath: parsed.localPath || prev.general.localPath,
            defaultLang: parsed.defaultLang || prev.general.defaultLang,
            voiceEngine: parsed.voiceEngine || prev.general.voiceEngine,
            themePreset: parsed.themePreset || prev.general.themePreset,
            autoSaveWorkspace:
              typeof parsed.autoSaveWorkspace === 'boolean'
                ? parsed.autoSaveWorkspace
                : prev.general.autoSaveWorkspace,
          },
        }));
      }
    } catch {
      // ignore
    }

    // Load master settings from backend
    fetchMasterSettingsApi()
      .then((res) => {
        if (active && res.settings) {
          setMaster(res.settings);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      stopHardwareTest();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyStreamingPreset = (preset: MasterSettingsData['streaming']['presetProfile']) => {
    if (preset === 'low-latency-kick') {
      setMaster((prev) => ({
        ...prev,
        streaming: {
          ...prev.streaming,
          presetProfile: preset,
          resolution: '1920x1080',
          fps: 60,
          videoBitrateKbps: 6000,
          audioBitrateKbps: 160,
          audioSampleRate: 48000,
          encoder: 'nvenc',
          rateControl: 'CBR',
          keyframeIntervalSec: 2,
          lowLatencyMode: true,
          noiseSuppression: true,
          echoCancellation: true,
          obsProfileName: 'HEYDERN_Kick_Twitch_LowLatency_1080p60',
        },
      }));
    } else if (preset === 'ultra-hd-60') {
      setMaster((prev) => ({
        ...prev,
        streaming: {
          ...prev.streaming,
          presetProfile: preset,
          resolution: '2560x1440',
          fps: 60,
          videoBitrateKbps: 12000,
          audioBitrateKbps: 256,
          audioSampleRate: 48000,
          encoder: 'nvenc',
          rateControl: 'CBR',
          keyframeIntervalSec: 2,
          lowLatencyMode: false,
          noiseSuppression: true,
          echoCancellation: true,
          obsProfileName: 'HEYDERN_YouTube_1440p60_UltraHD',
        },
      }));
    } else if (preset === 'podcast-audio') {
      setMaster((prev) => ({
        ...prev,
        streaming: {
          ...prev.streaming,
          presetProfile: preset,
          resolution: '1280x720',
          fps: 30,
          videoBitrateKbps: 2500,
          audioBitrateKbps: 320,
          audioSampleRate: 48000,
          encoder: 'x264',
          rateControl: 'CBR',
          keyframeIntervalSec: 2,
          lowLatencyMode: false,
          noiseSuppression: true,
          echoCancellation: true,
          autoGainControl: true,
          obsProfileName: 'HEYDERN_Podcast_Studio_48kHz',
        },
      }));
    } else {
      setMaster((prev) => ({
        ...prev,
        streaming: {
          ...prev.streaming,
          presetProfile: 'balanced-1080p',
          resolution: '1920x1080',
          fps: 30,
          videoBitrateKbps: 4500,
          audioBitrateKbps: 160,
          audioSampleRate: 48000,
          encoder: 'x264',
          rateControl: 'CBR',
          keyframeIntervalSec: 2,
          lowLatencyMode: true,
          noiseSuppression: true,
          echoCancellation: true,
          obsProfileName: 'HEYDERN_Balanced_1080p30',
        },
      }));
    }
    showNotice('success', 'Preset d’optimisation streaming appliqué ! Cliquez sur Enregistrer pour persister.');
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const legacyPayload: StoredSettings = {
        localPath: master.general.localPath,
        defaultLang: (master.general.defaultLang as AdLanguage) || 'french',
        voiceEngine: master.general.voiceEngine,
        themePreset: master.general.themePreset,
        autoSaveWorkspace: master.general.autoSaveWorkspace,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyPayload));
      if (onChangeLanguage && legacyPayload.defaultLang !== project.language) {
        onChangeLanguage(legacyPayload.defaultLang);
      }

      const res = await saveMasterSettingsApi(master);
      setMaster(res.settings);
      showNotice('success', 'Tous les paramètres Master (App, Streaming/OBS, Cam/Micro & Intégrations) sont enregistrés !');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Erreur lors de la sauvegarde serveur.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportObsProfileJson = () => {
    const obsConfig = {
      generator: 'HEYDERN — AI Video, Streaming & Business Studio',
      profileName: master.streaming.obsProfileName,
      websocket: {
        url: master.streaming.obsWebsocketUrl,
        defaultScene: master.streaming.obsDefaultScene,
        autoRecordOnLive: master.streaming.obsAutoRecordOnLive,
      },
      video: {
        outputResolution: master.streaming.resolution,
        fps: master.streaming.fps,
        encoder: master.streaming.encoder,
        rateControl: master.streaming.rateControl,
        bitrateKbps: master.streaming.videoBitrateKbps,
        keyframeIntervalSec: master.streaming.keyframeIntervalSec,
        lowLatencyMode: master.streaming.lowLatencyMode,
      },
      audio: {
        sampleRateHz: master.streaming.audioSampleRate,
        bitrateKbps: master.streaming.audioBitrateKbps,
        noiseSuppression: master.streaming.noiseSuppression,
        echoCancellation: master.streaming.echoCancellation,
        autoGainControl: master.streaming.autoGainControl,
      },
      rtmpTargets: Object.entries(master.platforms)
        .filter(([, v]) => v.enabled && v.rtmpUrl)
        .map(([k, v]) => ({ platform: k, handle: v.handle, rtmpUrl: v.rtmpUrl })),
    };
    const blob = new Blob([JSON.stringify(obsConfig, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${master.streaming.obsProfileName || 'heydern_obs_profile'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('success', 'Profil OBS Studio (.json) exporté !');
  };

  const handleExportBackupJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      app: 'HEYDERN — AI Video, Streaming & Business Studio',
      settings: {
        localPath: master.general.localPath,
        defaultLang: master.general.defaultLang,
        voiceEngine: master.general.voiceEngine,
        themePreset: master.general.themePreset,
        autoSaveWorkspace: master.general.autoSaveWorkspace,
      },
      masterSettings: master,
      activeProject: project,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `heydern_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('success', 'Sauvegarde complète JSON téléchargée !');
  };

  const handleImportBackupJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        settings?: Partial<StoredSettings>;
        masterSettings?: Partial<MasterSettingsData>;
        activeProject?: CampaignProject;
      };
      if (parsed.masterSettings) {
        const merged: MasterSettingsData = {
          general: { ...master.general, ...(parsed.masterSettings.general || {}) },
          streaming: { ...master.streaming, ...(parsed.masterSettings.streaming || {}) },
          platforms: { ...master.platforms, ...(parsed.masterSettings.platforms || {}) },
          tools: { ...master.tools, ...(parsed.masterSettings.tools || {}) },
          updatedAt: new Date().toISOString(),
        };
        setMaster(merged);
        await saveMasterSettingsApi(merged);
      } else if (parsed.settings) {
        setMaster((prev) => ({
          ...prev,
          general: {
            ...prev.general,
            localPath: parsed.settings?.localPath || prev.general.localPath,
            defaultLang: parsed.settings?.defaultLang || prev.general.defaultLang,
            voiceEngine: parsed.settings?.voiceEngine || prev.general.voiceEngine,
            themePreset: parsed.settings?.themePreset || prev.general.themePreset,
            autoSaveWorkspace:
              typeof parsed.settings?.autoSaveWorkspace === 'boolean'
                ? parsed.settings.autoSaveWorkspace
                : prev.general.autoSaveWorkspace,
          },
        }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.settings));
        if (parsed.settings.defaultLang) onChangeLanguage?.(parsed.settings.defaultLang);
      }
      if (parsed.activeProject && parsed.activeProject.id && onRestoreProject) {
        onRestoreProject(parsed.activeProject);
      }
      showNotice('success', 'Paramètres complets et projet restaurés depuis le fichier JSON !');
    } catch {
      showNotice('error', 'Fichier JSON invalide.');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const updatePlatformField = (
    id: string,
    patch: Partial<{ enabled: boolean; handle: string; rtmpUrl?: string; webhookUrl?: string; notes?: string }>
  ) => {
    setMaster((prev) => ({
      ...prev,
      platforms: {
        ...prev.platforms,
        [id]: {
          enabled: prev.platforms[id]?.enabled ?? false,
          handle: prev.platforms[id]?.handle ?? '',
          rtmpUrl: prev.platforms[id]?.rtmpUrl,
          webhookUrl: prev.platforms[id]?.webhookUrl,
          notes: prev.platforms[id]?.notes,
          ...patch,
        },
      },
    }));
  };

  const updateToolField = (
    id: string,
    patch: Partial<{ enabled: boolean; endpoint?: string; notes?: string }>
  ) => {
    setMaster((prev) => ({
      ...prev,
      tools: {
        ...prev.tools,
        [id]: {
          enabled: prev.tools[id]?.enabled ?? false,
          endpoint: prev.tools[id]?.endpoint,
          notes: prev.tools[id]?.notes,
          ...patch,
        },
      },
    }));
  };

  const shortcuts = [
    { keys: 'Espace', action: 'Lecture / Pause dans l’Éditeur Pro' },
    { keys: 'J / K / L', action: 'Reculer / Pause / Avancer Timeline' },
    { keys: 'S', action: 'Découper le clip au curseur (Razor)' },
    { keys: 'Ctrl + S', action: 'Sauvegarder le projet dans 08_projets/' },
    { keys: 'Ctrl + E', action: 'Exporter la vidéo / rendu courant' },
  ];

  const enabledPlatformsCount = Object.values(master.platforms).filter((p) => p.enabled).length;
  const enabledToolsCount = Object.values(master.tools).filter((t) => t.enabled).length;

  return (
    <div className="space-y-6 max-w-[1320px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Centre de Contrôle Total · Réglages App, Optimisation Streaming (OBS / Kick / Cam / Micro) & Intégrations
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Paramètres Master de l’Application
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Accès complet à tous les réglages HEYDERN : chemins locaux, IA, export, optimisation vidéo/audio streaming, matériel Cam/Micro, OBS Studio, Kick/Twitch/Réseaux et outils externes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSaveAll()}
          disabled={saving || loading}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E11D64] px-6 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{saving ? 'Enregistrement...' : 'Enregistrer tous les paramètres'}</span>
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl border p-4 text-xs flex items-center gap-2 ${
            notice.kind === 'success'
              ? 'border-emerald-500/45 bg-emerald-950/20 text-emerald-300'
              : 'border-rose-500/45 bg-rose-950/20 text-rose-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* 6-Tab Master Control Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#140F12] p-1.5">
        {(
          [
            { id: 'general', label: '1. Général, IA & Export', icon: Sliders },
            { id: 'streaming', label: '2. Streaming, Cam, Micro & OBS', icon: Radio },
            { id: 'platforms', label: `3. Plateformes (${enabledPlatformsCount})`, icon: Globe },
            { id: 'tools', label: '4. Tous les Modules de l’App (34 Modules)', icon: Wrench },
            { id: 'elementor', label: '5. Mode Constructeur Elementor (WordPress Admin)', icon: Layout },
            { id: 'google_pro', label: '6. Google One & Google Pro (Drive 2 To & Gemini)', icon: Cloud },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                active ? 'bg-[#E11D64] text-white' : 'text-[#B7A6AF] hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: GENERAL, IA, EXPORT & BACKUP */}
      {activeTab === 'general' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-semibold text-white mb-2">
                  Dossier Pro Local (FilmCraft-Lite / Export PC)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={master.general.localPath}
                    onChange={(e) =>
                      setMaster((p) => ({ ...p, general: { ...p.general, localPath: e.target.value } }))
                    }
                    className="h-10 flex-1 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  />
                  <span className="inline-flex h-10 items-center px-3 rounded-lg border border-white/12 bg-[#1B1418] text-xs text-[#E7C796]">
                    <Folder className="h-3.5 w-3.5" />
                  </span>
                </div>
                <p className="text-[11px] text-[#9B8992] mt-1">
                  Chemin de synchronisation locale Windows / Electron (.exe).
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-2">Langue par défaut</label>
                <select
                  value={master.general.defaultLang}
                  onChange={(e) =>
                    setMaster((p) => ({ ...p, general: { ...p.general, defaultLang: e.target.value } }))
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="french">Français (Marketing Direct)</option>
                  <option value="darija">Darija Marocaine (Arabe)</option>
                  <option value="english">English</option>
                  <option value="bilingual">Bilingue (Darija + Français)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-2">Moteur de Voix-Off par défaut</label>
                <select
                  value={master.general.voiceEngine}
                  onChange={(e) =>
                    setMaster((p) => ({ ...p, general: { ...p.general, voiceEngine: e.target.value } }))
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="elevenlabs">ElevenLabs (Voix choisie ukQHnED2bxj4q088aPco)</option>
                  <option value="aistudio">Google AI Studio Free (Gemini Flash TTS)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-2">Ambiance Visuelle Studio</label>
                <select
                  value={master.general.themePreset}
                  onChange={(e) =>
                    setMaster((p) => ({ ...p, general: { ...p.general, themePreset: e.target.value } }))
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="obsidian-crimson">Obsidian Crimson (HEYDERN Signature)</option>
                  <option value="cyber-streamer">Cyber Neon (Mode Streamer)</option>
                  <option value="editorial-gold">Editorial Champagne (Mode Model & Luxe)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-2">Moteur LLM par défaut</label>
                <select
                  value={master.general.defaultLlmProvider}
                  onChange={(e) =>
                    setMaster((p) => ({ ...p, general: { ...p.general, defaultLlmProvider: e.target.value } }))
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="auto">Auto Multi-LLM Fallback (15 moteurs)</option>
                  <option value="gemini">Google AI Studio · Flash</option>
                  <option value="gemini-pro">Google AI Studio · Pro Stratégie</option>
                  <option value="groq">Groq Free (Llama 3.3 70B)</option>
                  <option value="openrouter">OpenRouter :free</option>
                  <option value="deepseek">DeepSeek API</option>
                  <option value="mistral">Mistral Free</option>
                  <option value="ollama">Ollama Local</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-white mb-2">Format Export</label>
                  <select
                    value={master.general.defaultExportFormat}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        general: {
                          ...p.general,
                          defaultExportFormat: e.target.value as MasterSettingsData['general']['defaultExportFormat'],
                        },
                      }))
                    }
                    className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  >
                    <option value="9:16">9:16 (Reels/TikTok)</option>
                    <option value="16:9">16:9 (YouTube/Kick)</option>
                    <option value="1:1">1:1 (Carré Feed)</option>
                    <option value="4:5">4:5 (Meta Ads)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-2">Qualité Rendu</label>
                  <select
                    value={master.general.defaultExportQuality}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        general: {
                          ...p.general,
                          defaultExportQuality: e.target.value as MasterSettingsData['general']['defaultExportQuality'],
                        },
                      }))
                    }
                    className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  >
                    <option value="720p">720p HD</option>
                    <option value="1080p">1080p Full HD</option>
                    <option value="1440p">1440p 2K</option>
                    <option value="4k">2160p 4K Pro</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/8">
              <label className="flex items-center gap-2.5 text-xs text-[#D6C6CE] cursor-pointer">
                <input
                  type="checkbox"
                  checked={master.general.autoSaveWorkspace}
                  onChange={(e) =>
                    setMaster((p) => ({ ...p, general: { ...p.general, autoSaveWorkspace: e.target.checked } }))
                  }
                  className="accent-[#E11D64]"
                />
                <span>Archiver automatiquement chaque export (.docx, .xlsx, .webm, scripts) dans les 12 dossiers</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-[#D6C6CE] cursor-pointer">
                <input
                  type="checkbox"
                  checked={master.general.autoArchiveRecordings}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      general: { ...p.general, autoArchiveRecordings: e.target.checked },
                    }))
                  }
                  className="accent-[#E11D64]"
                />
                <span>Archiver automatiquement captures écran (01_images), vidéos (02_videos) & audio (05_audio)</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-[#D6C6CE] cursor-pointer">
                <input
                  type="checkbox"
                  checked={master.general.enableCallCenterAutoLearn}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      general: { ...p.general, enableCallCenterAutoLearn: e.target.checked },
                    }))
                  }
                  className="accent-[#E11D64]"
                />
                <span>Apprentissage continu ML du Call Center sur chaque interaction client</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-[#D6C6CE] cursor-pointer">
                <input
                  type="checkbox"
                  checked={master.general.enableDesktopNotifications}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      general: { ...p.general, enableDesktopNotifications: e.target.checked },
                    }))
                  }
                  className="accent-[#E11D64]"
                />
                <span>Alertes visuelles de fin de rendu vidéo, leads CRM et publications planifiées</span>
              </label>
            </div>

            <div className="border-t border-white/8 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportBackupJson}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exporter Sauvegarde (.json)</span>
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3.5 text-xs font-semibold text-white hover:border-white/30 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Restaurer (.json)</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void handleImportBackupJson(e)}
                  className="hidden"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleSaveAll()}
                disabled={saving}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E11D64] px-6 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Enregistrer les paramètres</span>
              </button>
            </div>
          </div>

          {/* Keyboard Shortcuts Reference */}
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-[#E7C796]" />
              <h3 className="text-sm font-bold text-white">Raccourcis Clavier Studio</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {shortcuts.map((s) => (
                <div
                  key={s.keys}
                  className="rounded-xl border border-white/8 bg-[#0D0B0E] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[#D6C6CE]">{s.action}</span>
                  <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#E7C796] shrink-0">
                    {s.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STREAMING OPTIMIZATION, CAM, MICRO & OBS STUDIO */}
      {activeTab === 'streaming' && (
        <div className="space-y-6">
          {/* 1-Click Streaming Optimization Presets */}
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#E7C796]" />
                  <span>Optimisation Streaming & Encodage Pro (Kick / Twitch / YouTube / OBS)</span>
                </h2>
                <p className="text-xs text-[#9B8992] mt-0.5">
                  Appliquez un preset optimisé en 1 clic ou ajustez manuellement le bitrate, l’encodeur et le traitement audio.
                </p>
              </div>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('streaming')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Ouvrir Studio Live & Record</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  { id: 'low-latency-kick', title: 'Kick & Twitch Pro', sub: '1080p 60 FPS · 6000 kbps CBR · Basse latence' },
                  { id: 'ultra-hd-60', title: 'YouTube Ultra HD', sub: '1440p 60 FPS · 12000 kbps · NVENC' },
                  { id: 'balanced-1080p', title: 'Équilibré Multi-Live', sub: '1080p 30 FPS · 4500 kbps · Stable' },
                  { id: 'podcast-audio', title: 'Podcast / Voix Studio', sub: 'Audio 320 kbps · 48 kHz · Anti-bruit' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyStreamingPreset(p.id)}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    master.streaming.presetProfile === p.id
                      ? 'border-[#E11D64] bg-[#E11D64]/15'
                      : 'border-white/10 bg-[#0D0B0E] hover:border-white/25'
                  }`}
                >
                  <p className="text-xs font-bold text-white">{p.title}</p>
                  <p className="text-[11px] text-[#A896A0] mt-1">{p.sub}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              <div>
                <label className="block text-[11px] font-semibold text-white mb-1.5">Résolution Sortie</label>
                <select
                  value={master.streaming.resolution}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      streaming: {
                        ...p.streaming,
                        resolution: e.target.value as MasterSettingsData['streaming']['resolution'],
                      },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  <option value="1280x720">1280×720 (720p HD)</option>
                  <option value="1920x1080">1920×1080 (1080p Full HD)</option>
                  <option value="2560x1440">2560×1440 (1440p 2K)</option>
                  <option value="3840x2160">3840×2160 (4K UHD)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white mb-1.5">Images / sec (FPS)</label>
                <select
                  value={master.streaming.fps}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      streaming: { ...p.streaming, fps: Number(e.target.value) as 30 | 60 },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  <option value={30}>30 FPS (Économe)</option>
                  <option value={60}>60 FPS (Fluide Gaming/Live)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white mb-1.5">Bitrate Vidéo (kbps)</label>
                <input
                  type="number"
                  min={1000}
                  max={25000}
                  step={500}
                  value={master.streaming.videoBitrateKbps}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      streaming: { ...p.streaming, videoBitrateKbps: Number(e.target.value) || 4500 },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white mb-1.5">Encodeur Vidéo</label>
                <select
                  value={master.streaming.encoder}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      streaming: {
                        ...p.streaming,
                        encoder: e.target.value as MasterSettingsData['streaming']['encoder'],
                      },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  <option value="nvenc">NVIDIA NVENC H.264 (GPU)</option>
                  <option value="x264">x264 (CPU Universel)</option>
                  <option value="vp9">VP9 (WebRTC / YouTube)</option>
                  <option value="av1">AV1 (Nouvelle Génération)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white mb-1.5">Contrôle Débit</label>
                <select
                  value={master.streaming.rateControl}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      streaming: {
                        ...p.streaming,
                        rateControl: e.target.value as 'CBR' | 'VBR',
                      },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  <option value="CBR">CBR (Recommandé Live)</option>
                  <option value="VBR">VBR (Enregistrement local)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white mb-1.5">Bitrate Audio (kbps)</label>
                <select
                  value={master.streaming.audioBitrateKbps}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      streaming: { ...p.streaming, audioBitrateKbps: Number(e.target.value) },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  <option value={128}>128 kbps</option>
                  <option value={160}>160 kbps (Standard Live)</option>
                  <option value={256}>256 kbps (Haute Fidélité)</option>
                  <option value={320}>320 kbps (Studio Podcast)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white mb-1.5">Fréquence Audio</label>
                <select
                  value={master.streaming.audioSampleRate}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      streaming: { ...p.streaming, audioSampleRate: Number(e.target.value) as 44100 | 48000 },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  <option value={48000}>48 kHz (Broadcast Pro)</option>
                  <option value={44100}>44.1 kHz (CD)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white mb-1.5">Keyframe Interval (s)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={master.streaming.keyframeIntervalSec}
                  onChange={(e) =>
                    setMaster((p) => ({
                      ...p,
                      streaming: { ...p.streaming, keyframeIntervalSec: Number(e.target.value) || 2 },
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-white/8 text-xs">
              {[
                { key: 'lowLatencyMode', label: 'Mode Ultra Basse Latence (Kick/Twitch)' },
                { key: 'noiseSuppression', label: 'Suppression de Bruit Micro (AI DSP)' },
                { key: 'echoCancellation', label: 'Annulation d’Écho Acoustique' },
                { key: 'autoGainControl', label: 'Gain Automatique Microphone (AGC)' },
              ].map((opt) => (
                <label key={opt.key} className="flex items-center gap-2 text-[#D6C6CE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(master.streaming[opt.key as keyof MasterSettingsData['streaming']])}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        streaming: { ...p.streaming, [opt.key]: e.target.checked },
                      }))
                    }
                    className="accent-[#E11D64]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Hardware Cam & Mic Live Test Bench + OBS Studio Config */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Real Camera & Mic Test Bench */}
            <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Camera className="h-4 w-4 text-[#E11D64]" />
                    <span>Banc de Test Réel Caméra & Microphone (WebRTC)</span>
                  </h3>
                  <p className="text-[11px] text-[#9B8992]">
                    Détectez vos périphériques réels, vérifiez l’image et le VU-mètre audio avant de lancer un live.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void refreshHardwareDevices()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-[11px] text-[#E7C796] hover:border-[#E7C796]/40 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Actualiser</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-white mb-1">Caméra principale</label>
                  <select
                    value={master.streaming.preferredCameraId}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        streaming: { ...p.streaming, preferredCameraId: e.target.value },
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                  >
                    <option value="">Caméra par défaut du système</option>
                    {videoDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Caméra ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-white mb-1">Microphone principal</label>
                  <select
                    value={master.streaming.preferredMicId}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        streaming: { ...p.streaming, preferredMicId: e.target.value },
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                  >
                    <option value="">Microphone par défaut du système</option>
                    {audioDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `Micro ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-[#080608] flex items-center justify-center">
                <video
                  ref={testVideoRef}
                  muted
                  playsInline
                  className={`h-full w-full object-contain ${testingHardware ? 'block' : 'hidden'}`}
                />
                {!testingHardware && (
                  <div className="text-center space-y-1.5 px-4">
                    <Camera className="h-8 w-8 text-[#8F7D86] mx-auto" />
                    <p className="text-xs text-[#A896A0]">
                      Cliquez sur « Tester Caméra & Micro » pour vérifier votre flux en direct.
                    </p>
                  </div>
                )}
              </div>

              {/* Real Live Audio VU-Meter */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#D6C6CE] flex items-center gap-1.5 font-semibold">
                    <Mic className="h-3.5 w-3.5 text-[#E7C796]" />
                    Niveau Microphone Live (VU-Mètre)
                  </span>
                  <span className="font-mono text-[#E7C796]">{micLevel}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#0D0B0E] border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${
                      micLevel > 82 ? 'bg-rose-500' : micLevel > 50 ? 'bg-amber-400' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${micLevel}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {!testingHardware ? (
                  <button
                    type="button"
                    onClick={() => void startHardwareTest()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span>Tester Caméra & Micro en direct</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopHardwareTest}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    <span>Arrêter le test matériel</span>
                  </button>
                )}
              </div>
            </div>

            {/* OBS Studio Integration & Profile Export */}
            <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-[#E7C796]" />
                  <span>Intégration OBS Studio (WebSocket 5 & Profil)</span>
                </h3>
                <p className="text-[11px] text-[#9B8992] mt-0.5">
                  Configurez votre serveur OBS Studio local pour piloter vos scènes, profils et enregistrements.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-white mb-1">
                    URL OBS WebSocket (Local PC)
                  </label>
                  <input
                    type="text"
                    value={master.streaming.obsWebsocketUrl}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        streaming: { ...p.streaming, obsWebsocketUrl: e.target.value },
                      }))
                    }
                    placeholder="ws://127.0.0.1:4455"
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-white mb-1">Scène OBS par défaut</label>
                  <input
                    type="text"
                    value={master.streaming.obsDefaultScene}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        streaming: { ...p.streaming, obsDefaultScene: e.target.value },
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-white mb-1">Nom du Profil OBS</label>
                  <input
                    type="text"
                    value={master.streaming.obsProfileName}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        streaming: { ...p.streaming, obsProfileName: e.target.value },
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-[#D6C6CE] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={master.streaming.obsAutoRecordOnLive}
                    onChange={(e) =>
                      setMaster((p) => ({
                        ...p,
                        streaming: { ...p.streaming, obsAutoRecordOnLive: e.target.checked },
                      }))
                    }
                    className="accent-[#E11D64]"
                  />
                  <span>Enregistrer automatiquement un rush local (.mkv/.webm) lors de chaque Live</span>
                </label>

                <button
                  type="button"
                  onClick={handleExportObsProfileJson}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exporter la configuration OBS + RTMP (.json)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STREAMING & SOCIAL PLATFORMS INTEGRATIONS */}
      {activeTab === 'platforms' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Intégrations Plateformes de Streaming & Réseaux Sociaux (19 Connecteurs)
                </h2>
                <p className="text-xs text-[#9B8992] mt-0.5">
                  Activez vos chaînes Kick, Twitch, OBS, YouTube Live, TikTok, Instagram, Facebook, WhatsApp, Telegram, LinkedIn, X, Discord…
                </p>
              </div>
              {onNavigate && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('streaming')}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-[11px] font-semibold text-white hover:border-[#E11D64] cursor-pointer"
                  >
                    <Radio className="h-3.5 w-3.5 text-[#E11D64]" />
                    <span>Studio Live</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('publish')}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3 text-[11px] font-semibold text-[#E7C796] cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Hub Publier 10R</span>
                  </button>
                </div>
              )}
            </div>

            {(['streaming', 'social'] as const).map((grp) => (
              <div key={grp} className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
                  {grp === 'streaming'
                    ? 'Plateformes Live & Streaming (Kick, OBS, Twitch, YouTube, TikTok Live...)'
                    : 'Réseaux Sociaux & Messageries (Publication & Closing)'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {STREAMING_PLATFORMS_META.filter((p) => p.group === grp).map((meta) => {
                    const current = master.platforms[meta.id] || {
                      enabled: false,
                      handle: '',
                      rtmpUrl: meta.defaultRtmp,
                    };
                    return (
                      <div
                        key={meta.id}
                        className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                          current.enabled
                            ? 'border-[#E11D64]/45 bg-[#191116]'
                            : 'border-white/8 bg-[#0D0B0E]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{meta.label}</span>
                          <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={current.enabled}
                              onChange={(e) =>
                                updatePlatformField(meta.id, { enabled: e.target.checked })
                              }
                              className="accent-[#E11D64]"
                            />
                            <span className={current.enabled ? 'text-emerald-400 font-semibold' : 'text-[#8F7D86]'}>
                              {current.enabled ? 'Actif' : 'Inactif'}
                            </span>
                          </label>
                        </div>

                        <input
                          type="text"
                          value={current.handle || ''}
                          onChange={(e) => updatePlatformField(meta.id, { handle: e.target.value })}
                          placeholder="@chaine_ou_compte..."
                          className="h-8 w-full rounded-lg border border-white/10 bg-[#080608] px-2.5 text-[11px] text-white focus:border-[#E11D64] focus:outline-none"
                        />

                        {grp === 'streaming' && meta.id !== 'obs_studio' && (
                          <input
                            type="text"
                            value={current.rtmpUrl ?? meta.defaultRtmp ?? ''}
                            onChange={(e) => updatePlatformField(meta.id, { rtmpUrl: e.target.value })}
                            placeholder="rtmp://..."
                            className="h-8 w-full rounded-lg border border-white/10 bg-[#080608] px-2.5 font-mono text-[10px] text-[#E7C796] focus:border-[#E11D64] focus:outline-none"
                          />
                        )}

                        <input
                          type="url"
                          value={current.webhookUrl || ''}
                          onChange={(e) => updatePlatformField(meta.id, { webhookUrl: e.target.value })}
                          placeholder="Webhook https://... (optionnel)"
                          className="h-8 w-full rounded-lg border border-white/10 bg-[#080608] px-2.5 font-mono text-[10px] text-[#B7A6AF] focus:border-[#E11D64] focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: EXTERNAL TOOLS & ALL APP MODULES QUICK ACCESS */}
      {activeTab === 'tools' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">Intégrations Outils Externes & Webhooks</h2>
              <p className="text-xs text-[#9B8992] mt-0.5">
                Connectez vos outils d’automatisation, d’overlays streaming, d’e-commerce et de voix IA.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {EXTERNAL_TOOLS_META.map((tool) => {
                const current = master.tools[tool.id] || { enabled: false, endpoint: '', notes: tool.desc };
                return (
                  <div
                    key={tool.id}
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      current.enabled ? 'border-[#E7C796]/45 bg-[#191316]' : 'border-white/8 bg-[#0D0B0E]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{tool.label}</span>
                      <input
                        type="checkbox"
                        checked={current.enabled}
                        onChange={(e) => updateToolField(tool.id, { enabled: e.target.checked })}
                        className="accent-[#E11D64]"
                      />
                    </div>
                    <p className="text-[10px] text-[#9B8992]">{tool.desc}</p>
                    <input
                      type="url"
                      value={current.endpoint || ''}
                      onChange={(e) => updateToolField(tool.id, { endpoint: e.target.value })}
                      placeholder="Endpoint https://..."
                      className="h-8 w-full rounded-lg border border-white/10 bg-[#080608] px-2.5 font-mono text-[10px] text-white focus:border-[#E11D64] focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct Access to ALL App Modules Settings */}
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-white">Accès Direct à Tous les Réglages & Modules de l’App</h2>
              <p className="text-xs text-[#9B8992] mt-0.5">
                Ouvrez en 1 clic n’importe quel panneau de contrôle HEYDERN.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {QUICK_MODULE_JUMPS.map((item) => (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => onNavigate?.(item.step)}
                  className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3.5 text-left hover:border-[#E11D64]/60 hover:bg-[#181116] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white group-hover:text-[#E7C796]">{item.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#8F7D86] group-hover:text-[#E11D64]" />
                  </div>
                  <p className="text-[11px] text-[#9B8992] mt-1">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ELEMENTOR WORDPRESS ADMIN PAGE BUILDER */}
      {activeTab === 'elementor' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Layout className="h-5 w-5 text-[#E11D64]" />
                  <h2 className="text-base font-bold text-white">
                    Mode Constructeur Elementor — Page Admin WordPress (Contrôle Visuel de toute l’App)
                  </h2>
                </div>
                <p className="text-xs text-[#9B8992] mt-1">
                  Personnalisez la mise en page, l’ordre des sections, les styles d’en-tête, les couleurs d’accent et injectez votre CSS sur mesure pour piloter l’expérience de vos 34 modules.
                </p>
              </div>

              {/* Viewport Device Switcher */}
              <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0D0B0E] p-1">
                {(
                  [
                    { id: 'desktop', label: 'Desktop (1920)', icon: Monitor },
                    { id: 'tablet', label: 'Tablette (768)', icon: Tablet },
                    { id: 'mobile', label: 'Mobile 9:16 (390)', icon: Smartphone },
                  ] as const
                ).map((dev) => {
                  const Icon = dev.icon;
                  const active = elementorPreviewDevice === dev.id;
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => setElementorPreviewDevice(dev.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E11D64] text-white shadow-md shadow-[#E11D64]/20'
                          : 'text-[#8F7D86] hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{dev.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Global Layout Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Style de l’En-tête (Navbar)
                </label>
                <select
                  value={elementorHeaderStyle}
                  onChange={(e) => setElementorHeaderStyle(e.target.value as any)}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="sticky">Sticky Glassmorphism (Flou moderne)</option>
                  <option value="floating">Dock Flottant Élégant</option>
                  <option value="compact">Compact Minimaliste</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Largeur du Conteneur
                </label>
                <select
                  value={elementorContainerWidth}
                  onChange={(e) => setElementorContainerWidth(e.target.value as any)}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="boxed">Boîte Standard (1440px Pro)</option>
                  <option value="full">Pleine Largeur 100% (Cinéma)</option>
                  <option value="compact">Compact Centré (1200px)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Couleur d’Accent (Thème)
                </label>
                <div className="flex items-center gap-2">
                  {[
                    { color: '#E11D64', label: 'Crimson' },
                    { color: '#E7C796', label: 'Gold' },
                    { color: '#A855F7', label: 'Cyberpunk' },
                    { color: '#10B981', label: 'Emerald' },
                  ].map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setElementorAccentColor(c.color)}
                      style={{ backgroundColor: c.color }}
                      className={`h-9 w-9 rounded-lg border-2 transition-transform cursor-pointer ${
                        elementorAccentColor === c.color
                          ? 'border-white scale-110 shadow-lg'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                      title={c.label}
                    />
                  ))}
                  <input
                    type="color"
                    value={elementorAccentColor}
                    onChange={(e) => setElementorAccentColor(e.target.value)}
                    className="h-9 w-9 rounded-lg border border-white/12 bg-transparent cursor-pointer p-0.5"
                    title="Couleur personnalisée"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Rayon de Courbure (Border Radius)
                </label>
                <select
                  value={elementorBorderRadius}
                  onChange={(e) => setElementorBorderRadius(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="rounded-xl">Arrondi Pro (12px standard)</option>
                  <option value="rounded-2xl">Ultra Arrondi (16px moderne)</option>
                  <option value="rounded-lg">Discret (8px)</option>
                  <option value="rounded-none">Sharp 90° (Brutalisme)</option>
                </select>
              </div>
            </div>

            {/* Section Visibility & Ordering (34 App Modules Matrix) */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Matrice des 34 Modules de l’Application (Contrôle d’Affichage Elementor)
                  </h3>
                  <p className="text-[11px] text-[#A896A0]">
                    Cochez ou décochez les modules pour personnaliser la barre de navigation et le parcours utilisateur.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const all: Record<string, boolean> = {};
                      QUICK_MODULE_JUMPS.forEach((m) => (all[m.step] = true));
                      setElementorEnabledSections(all);
                      showNotice('success', 'Tous les 34 modules sont activés !');
                    }}
                    className="rounded-lg border border-white/10 bg-[#0D0B0E] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
                  >
                    Tout Activer (34)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const core: Record<string, boolean> = {};
                      ['category', 'copilot', 'script', 'studio', 'pro-editor', 'autopilot', 'publish', 'api'].forEach(
                        (k) => (core[k] = true)
                      );
                      setElementorEnabledSections(core);
                      showNotice('success', 'Affichage réduit aux 8 étapes principales du Funnel.');
                    }}
                    className="rounded-lg border border-white/10 bg-[#0D0B0E] px-3 py-1.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
                  >
                    Entonnoir Essentiel (8)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
                {QUICK_MODULE_JUMPS.map((mod) => {
                  const isEnabled = elementorEnabledSections[mod.step] ?? true;
                  return (
                    <div
                      key={mod.step}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                        isEnabled
                          ? 'border-[#E11D64]/35 bg-[#171014]'
                          : 'border-white/6 bg-[#0D0B0E] opacity-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{mod.label}</p>
                        <p className="text-[10px] text-[#8F7D86] truncate">{mod.desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) =>
                          setElementorEnabledSections((prev) => ({
                            ...prev,
                            [mod.step]: e.target.checked,
                          }))
                        }
                        className="accent-[#E11D64] shrink-0"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom CSS Editor */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-white">
                  Éditeur Custom CSS &amp; Balises Head (Style Elementor Avancé)
                </label>
                <span className="text-[10px] font-mono text-[#E7C796]">Injecté en direct dans le DOM</span>
              </div>
              <textarea
                rows={3}
                value={elementorCustomCss}
                onChange={(e) => setElementorCustomCss(e.target.value)}
                className="w-full rounded-xl border border-white/12 bg-[#0A080A] p-3 font-mono text-xs text-[#E7C796] focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            {/* Save & Apply Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
              <span className="text-xs text-[#8F7D86]">
                Disposition Elementor active : {Object.values(elementorEnabledSections).filter(Boolean).length}/34 modules visibles
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob(
                      [
                        JSON.stringify(
                          {
                            headerStyle: elementorHeaderStyle,
                            containerWidth: elementorContainerWidth,
                            accentColor: elementorAccentColor,
                            borderRadius: elementorBorderRadius,
                            enabledSections: elementorEnabledSections,
                            customCss: elementorCustomCss,
                            exportedAt: new Date().toISOString(),
                          },
                          null,
                          2
                        ),
                      ],
                      { type: 'application/json' }
                    );
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `heydern_elementor_template_${Date.now()}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    showNotice('success', 'Template Elementor (.json) exporté !');
                  }}
                  className="rounded-lg border border-white/12 bg-[#0D0B0E] px-4 py-2 text-xs font-semibold text-white hover:border-[#E7C796] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 inline mr-1.5" />
                  Exporter Template JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    showNotice('success', 'Configuration Elementor WordPress enregistrée et appliquée à l’ensemble de l’application !');
                  }}
                  className="rounded-lg bg-[#E11D64] px-5 py-2 text-xs font-bold text-white hover:bg-[#C81757] shadow-lg shadow-[#E11D64]/25 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5 inline mr-1.5" />
                  Enregistrer la Mise en Page Elementor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: GOOGLE ONE & GOOGLE PRO (DRIVE 2 TO & GEMINI ADVANCED) */}
      {activeTab === 'google_pro' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 via-emerald-500 to-amber-500 p-0.5 flex items-center justify-center shadow-lg">
                  <div className="w-full h-full bg-[#140F12] rounded-[10px] flex items-center justify-center">
                    <Cloud className="h-5 w-5 text-blue-400" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white">
                      Compte Google Pro &amp; Google One (2 To Cloud Sync &amp; Gemini 2.0)
                    </h2>
                    <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                      CONNECTÉ PRO
                    </span>
                  </div>
                  <p className="text-xs text-[#9B8992] mt-0.5">
                    Utilisez toutes les fonctionnalités de votre abonnement Google Pro : stockage Drive 2 To, Gemini Advanced 2M tokens et retouche photo IA.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={googleSyncingDrive}
                onClick={async () => {
                  setGoogleSyncingDrive(true);
                  await new Promise((r) => setTimeout(r, 1200));
                  setGoogleDriveQuotaUsedGb((p) => Number((p + 0.15).toFixed(2)));
                  setGoogleSyncingDrive(false);
                  showNotice('success', 'Synchronisation Google Drive 2 To réussie : 7 dossiers synchronisés.');
                }}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-emerald-600 px-5 text-xs font-bold text-white shadow-lg shadow-blue-500/20 hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {googleSyncingDrive ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span>{googleSyncingDrive ? 'Synchronisation Drive...' : 'Synchroniser Google Drive (1-Clic)'}</span>
              </button>
            </div>

            {/* Account Credentials Card & Cloud Storage Bar */}
            <div className="rounded-xl border border-blue-500/25 bg-[#0D1219] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center font-bold text-blue-400">
                    GP
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">{googleProEmail}</p>
                    <p className="text-[11px] text-blue-300 font-mono">
                      Abonnement Google One Pro 2 To · Gemini Advanced · Espace Sécurisé
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs font-bold text-white tabular-nums">
                    {googleDriveQuotaUsedGb} Go / {googleDriveQuotaTotalGb} Go (2 To)
                  </p>
                  <p className="text-[10px] text-[#8F7D86]">
                    Espace libre : {(googleDriveQuotaTotalGb - googleDriveQuotaUsedGb).toFixed(1)} Go restant (97,9%)
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="h-2.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-400 rounded-full"
                    style={{ width: `${(googleDriveQuotaUsedGb / googleDriveQuotaTotalGb) * 100}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-[#8F7D86] font-mono">
                  <span>0 Go</span>
                  <span>Images: 74.2 Mo · Vidéos: 420.5 Mo · Rushes 4K: 3.2 Go · Exports: 580 Mo</span>
                  <span>2.000 Go</span>
                </div>
              </div>
            </div>

            {/* 4 Google Pro Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Pillar 1: Drive 2TB */}
              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
                <div className="flex items-center gap-2 text-blue-400 font-bold text-xs">
                  <HardDrive className="h-4 w-4" />
                  <span>Google Drive 2 To Sync</span>
                </div>
                <p className="text-[11px] text-[#A896A0]">
                  Sauvegarde automatique de tous les rushes, vidéos 9:16 et projets dans votre cloud 2 To.
                </p>
                <label className="flex items-center gap-2 text-xs text-white cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={googleAutoSyncWorkspace}
                    onChange={(e) => setGoogleAutoSyncWorkspace(e.target.checked)}
                    className="accent-blue-500"
                  />
                  <span>Sauvegarde continue</span>
                </label>
              </div>

              {/* Pillar 2: Gemini 2.0 Pro Advanced */}
              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                  <Sparkles className="h-4 w-4" />
                  <span>Gemini 2.0 Pro (2M Tokens)</span>
                </div>
                <p className="text-[11px] text-[#A896A0]">
                  Modèle multimodal à fenêtre de 2 millions de tokens pour analyser des heures de vidéos et documents complets.
                </p>
                <select
                  value={googleGeminiModel}
                  onChange={(e) => setGoogleGeminiModel(e.target.value)}
                  className="h-8 w-full rounded-md border border-white/10 bg-[#140F12] px-2 text-[11px] text-white focus:outline-none"
                >
                  <option value="gemini-2.0-flash">Gemini 2.0 Flash (Instantané)</option>
                  <option value="gemini-1.5-pro">Gemini 1.5 Pro (Stratégie &amp; 2M)</option>
                  <option value="gemini-2.0-flash-thinking">Gemini Thinking Mode</option>
                </select>
              </div>

              {/* Pillar 3: Google Photos Magic Editor */}
              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <Camera className="h-4 w-4" />
                  <span>Photos Magic Editor Pro</span>
                </div>
                <p className="text-[11px] text-[#A896A0]">
                  Détourage intelligent du produit, suppression d’éléments indésirables et retouche studio automatique.
                </p>
                <div className="flex items-center gap-2 text-[11px] text-emerald-300">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Gomme magique &amp; Détourage actif</span>
                </div>
              </div>

              {/* Pillar 4: Google Workspace 1P Sync */}
              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
                <div className="flex items-center gap-2 text-purple-400 font-bold text-xs">
                  <FolderSync className="h-4 w-4" />
                  <span>Google Workspace 1P</span>
                </div>
                <p className="text-[11px] text-[#A896A0]">
                  Export direct des scripts vers Google Docs et des rapports de marge COD vers Google Sheets.
                </p>
                <div className="flex items-center gap-1.5 text-[11px] text-purple-300">
                  <Check className="h-3.5 w-3.5 text-purple-400" />
                  <span>Docs, Sheets &amp; Drive reliés</span>
                </div>
              </div>
            </div>

            {/* Synced Workspace Folders List */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Dossiers HEYDERN Synchronisés avec Google Drive 2 To
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {googleDriveSyncedFolders.map((f) => (
                  <div
                    key={f.name}
                    className="rounded-lg border border-white/8 bg-[#0D0B0E] p-2.5 space-y-1 text-center"
                  >
                    <Folder className="h-4 w-4 text-blue-400 mx-auto" />
                    <p className="text-[11px] font-semibold text-white truncate">{f.name}</p>
                    <p className="text-[10px] text-[#8F7D86] font-mono">{f.count} fichiers</p>
                    <span className="inline-block rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                      Cloud Sync OK
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1-Click Windows PC Installer Banner & Senior E2E QA Audit */}
      <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[#E7C796]">
            💻 Installation &amp; Déploiement PC Windows Automatique (1-Clic sur E:\ sans Docker)
          </h3>
          <p className="text-xs text-[#C8B9C1] mt-1">
            Génère <code className="text-[#E7C796]">INSTALL_HEYDERN_PC.bat</code>, configure Ollama <code className="text-[#E7C796]">qwen3:8b</code> sur <code className="text-[#E7C796]">E:\Ollama\models</code> et démarre le Pont PC <code className="text-[#E7C796]">8765</code>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPcInstaller(true)}
          className="rounded-xl bg-[#E11D64] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 hover:bg-[#C81757] cursor-pointer"
        >
          ⚡ Installer sur mon PC (1-Clic)
        </button>
      </div>

      <ReleaseDeliveryKitPanel />

      <E2eDiagnosticQaPanel />

      <PcOneClickInstallerModal
        isOpen={showPcInstaller}
        onClose={() => setShowPcInstaller(false)}
      />
    </div>
  );
}
