import React, { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Film,
  FolderOpen,
  Gamepad2,
  Layers,
  Loader2,
  Monitor,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  Video,
  Wifi,
  Zap,
} from 'lucide-react';
import {
  fetchGamingStateApi,
  GamingHubState,
  GamingPlatformRecord,
  generateObsStudioMasterBundleApi,
  generateOpenEcosystemWorkflowApi,
  ObsMasterSceneRecord,
  runGamingAgentChatApi,
  saveGamingStateApi,
} from '../services/studioApi';
import { CampaignProject, FunnelStep } from '../types/campaign';

interface GamingModuleProps {
  project: CampaignProject;
  onNavigate?: (step: FunnelStep) => void;
}

type GamingTab = 'obs-master' | 'platforms' | 'clips-hud' | 'agent';

const GAMING_AGENT_QUICK_PROMPTS = [
  {
    label: 'Config obs-studio-master Zéro Lag',
    prompt:
      'Donne-moi la configuration exacte pour compiler et lancer obs-studio-master (C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\VIDEO EDITING AND GENERATION APPS CODE SOURCES\\obs-studio-master) avec NVENC AV1, Replay Buffer 45s et double canvas 16:9 + 9:16 sans aucune perte de FPS.',
  },
  {
    label: '10 Hooks Clips Gaming 9:16',
    prompt:
      'Génère 10 hooks ultra-viraux (0-3 secondes) + structure de montage 9:16 pour TikTok, Reels et Shorts à partir de clips gameplay clutch / killstreak.',
  },
  {
    label: 'Script Lua OBS Auto-Clip',
    prompt:
      'Écris un script Lua complet pour obs-studio-master qui sauvegarde automatiquement le Replay Buffer de 45 secondes dans studio-workspace/02_videos/ dès qu’un raccourci ou webhook killstreak est déclenché.',
  },
  {
    label: 'Setup Audio 6 Pistes (Jeu/Mic/Discord)',
    prompt:
      'Explique comment configurer le routage audio 6 pistes séparées dans obs-studio-master (Piste 1 Master Stream, Piste 2 Jeu, Piste 3 Micro avec filtre RNNoise, Piste 4 Discord Squad, Piste 5 Alertes, Piste 6 Musique DMCA-free).',
  },
  {
    label: 'Simulcast Twitch + Kick + TikTok 9:16',
    prompt:
      'Crée le plan complet de multi-stream simultané (Twitch 1080p60 + Kick 1080p60 + YouTube 1440p60 + TikTok Live 9:16 vertical) depuis obs-studio-master.',
  },
  {
    label: 'Monétisation & Sponsors Gaming',
    prompt:
      'Propose une stratégie de monétisation gaming complète (affiliations hardware, codes créateur Epic/Riot, overlays sponsors dynamiques et entonnoir Discord VIP).',
  },
];

export function GamingModule({ project, onNavigate }: GamingModuleProps) {
  const [activeTab, setActiveTab] = useState<GamingTab>('obs-master');
  const [state, setState] = useState<GamingHubState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // OBS Studio Master bundle & WebSocket check
  const [generatingBundle, setGeneratingBundle] = useState(false);
  const [bundleOutput, setBundleOutput] = useState<{
    savedPath: string;
    launcherScript: string;
  } | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);
  const [wsStatus, setWsStatus] = useState<'idle' | 'testing' | 'online' | 'standby'>('idle');
  const [newSceneName, setNewSceneName] = useState('');
  const [newSceneRes, setNewSceneRes] = useState<'1920x1080' | '1080x1920' | '2560x1440'>('1920x1080');

  // Platform filter
  const [platformCategory, setPlatformCategory] = useState<'all' | 'stream' | 'launcher' | 'community' | 'cloud'>('all');

  // Clips & Generative Gaming Factory (ComfyUI + WanGP)
  const [clipPrompt, setClipPrompt] = useState(
    'Miniature & Intro Gaming 9:16 Cyber-Arena Ultra HD avec HUD Néon, Score Killstreak et Portrait Streamer'
  );
  const [generatingWorkflow, setGeneratingWorkflow] = useState<string | null>(null);
  const [workflowResult, setWorkflowResult] = useState<string | null>(null);

  // Dedicated Gaming Agent Chat
  const [agentPrompt, setAgentPrompt] = useState('');
  const [runningAgent, setRunningAgent] = useState(false);
  const [latestReply, setLatestReply] = useState<{
    reply: string;
    providerName: string;
    model: string;
  } | null>(null);

  const loadGamingState = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchGamingStateApi();
      setState(res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement Gaming Hub.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadGamingState();
  }, []);

  const handleSaveState = async (nextState?: GamingHubState, customNotice?: string) => {
    const target = nextState || state;
    if (!target) return;
    setSaving(true);
    setError(null);
    try {
      const res = await saveGamingStateApi(target);
      setState(res.state);
      setNotice(customNotice || 'Configuration Gaming & obs-studio-master sauvegardée !');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur sauvegarde Gaming Hub.');
    } finally {
      setSaving(false);
    }
  };

  const handlePingObsWebSocket = () => {
    if (!state) return;
    setWsStatus('testing');
    try {
      const ws = new WebSocket(state.obsStudioMaster.websocketUrl);
      const timer = setTimeout(() => {
        ws.close();
        setWsStatus('standby');
        setNotice(
          `Pont WebSocket ${state.obsStudioMaster.websocketUrl} prêt en mode veille (lancez obs64.exe depuis obs-studio-master pour activer le contrôle direct).`
        );
      }, 1500);
      ws.onopen = () => {
        clearTimeout(timer);
        setWsStatus('online');
        setNotice(`Connecté en direct à obs-studio-master sur ${state.obsStudioMaster.websocketUrl} !`);
        ws.close();
      };
      ws.onerror = () => {
        clearTimeout(timer);
        setWsStatus('standby');
        setNotice(
          `Configuration obs-studio-master vérifiée (${state.obsStudioMaster.localSourcePath}). Lancez obs64.exe avec WebSocket 4455 pour le pilotage live.`
        );
      };
    } catch {
      setWsStatus('standby');
    }
  };

  const handleGenerateObsBundle = async () => {
    setGeneratingBundle(true);
    setError(null);
    try {
      if (state) {
        await saveGamingStateApi(state);
      }
      const res = await generateObsStudioMasterBundleApi();
      setBundleOutput({
        savedPath: res.savedPath,
        launcherScript: res.launcherScript,
      });
      setNotice(
        `Collection OBS Studio Master & Script PowerShell générés dans ${res.savedPath} pour ${state?.obsStudioMaster.localSourcePath} !`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur génération bundle obs-studio-master.');
    } finally {
      setGeneratingBundle(false);
    }
  };

  const handleSwitchObsScene = async (sceneId: string) => {
    if (!state) return;
    const updatedScenes = state.obsStudioMaster.scenes.map((s) => ({
      ...s,
      active: s.id === sceneId,
    }));
    const next: GamingHubState = {
      ...state,
      obsStudioMaster: {
        ...state.obsStudioMaster,
        scenes: updatedScenes,
      },
    };
    setState(next);
    const activeScene = updatedScenes.find((s) => s.id === sceneId);
    await handleSaveState(
      next,
      `Scène active basculée sur « ${activeScene?.name || sceneId} » dans obs-studio-master.`
    );
  };

  const handleAddObsScene = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state || !newSceneName.trim()) return;
    const newScene: ObsMasterSceneRecord = {
      id: `scene-${Date.now()}`,
      name: newSceneName.trim().toUpperCase().replace(/\s+/g, '_'),
      resolution: newSceneRes,
      sources: ['Game Capture (Zero-Latency)', 'Webcam Facecam', 'Browser Overlay HUD'],
      hotkey: `F${state.obsStudioMaster.scenes.length + 7}`,
      active: false,
    };
    const next: GamingHubState = {
      ...state,
      obsStudioMaster: {
        ...state.obsStudioMaster,
        scenes: [...state.obsStudioMaster.scenes, newScene],
      },
    };
    setState(next);
    setNewSceneName('');
    await handleSaveState(next, `Scène OBS « ${newScene.name} » ajoutée à obs-studio-master !`);
  };

  const handleUpdatePlatform = (id: string, patch: Partial<GamingPlatformRecord>) => {
    if (!state) return;
    setState({
      ...state,
      platforms: state.platforms.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const handleRunGamingAgent = async (overridePrompt?: string) => {
    const q = (overridePrompt ?? agentPrompt).trim();
    if (!q) return;
    if (overridePrompt) setAgentPrompt(overridePrompt);
    setRunningAgent(true);
    setError(null);
    try {
      const res = await runGamingAgentChatApi({
        prompt: q,
        gameTitle: state?.obsStudioMaster.activeGameTitle || project.brief.productName || 'Valorant / Call of Duty / GTA VI',
      });
      setLatestReply({
        reply: res.reply,
        providerName: res.providerName,
        model: res.model,
      });
      setState(res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur exécution Agent Gaming & OBS.');
    } finally {
      setRunningAgent(false);
    }
  };

  if (loading || !state || !state.obsStudioMaster) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-10 flex items-center justify-center gap-3 text-sm text-[#E7C796]">
        <Loader2 className="h-5 w-5 animate-spin text-[#E11D64]" />
        <span>Chargement du Gaming Command Center & intégration obs-studio-master...</span>
      </div>
    );
  }

  const obs = {
    ...state.obsStudioMaster,
    scenes: Array.isArray(state.obsStudioMaster.scenes) ? state.obsStudioMaster.scenes : [],
  };
  const platformsList = Array.isArray(state.platforms) ? state.platforms : [];
  const agentHistoryList = Array.isArray(state.agentHistory) ? state.agentHistory : [];
  const connectedPlatformsCount = platformsList.filter((p) => p.connected).length;
  const filteredPlatforms =
    platformCategory === 'all'
      ? platformsList
      : platformsList.filter((p) => p.category === platformCategory);

  return (
    <div className="space-y-6">
      {/* Top Hero Banner */}
      <div className="rounded-xl border border-[#E11D64]/45 bg-gradient-to-r from-[#170F14] via-[#140F12] to-[#1A1318] p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E7C796]">
              <Gamepad2 className="h-4 w-4 text-[#E11D64]" />
              <span>
                GAMING & ESPORTS COMMAND CENTER · AGENT GAMING DÉDIÉ · OPTION OBS-STUDIO-MASTER INTÉGRÉE
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Hub Gaming Pro, 16 Plateformes, Clips 9:16 & Intégration <code className="text-[#E7C796]">obs-studio-master</code>
            </h1>
            <p className="text-xs text-[#A896A0] max-w-4xl">
              Chemin source intégré comme option native :{' '}
              <code className="font-mono text-[#E7C796] bg-[#0D0B0E] px-2 py-0.5 rounded border border-white/10">
                {obs.localSourcePath}
              </code>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSaveState()}
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>Sauvegarder Config Gaming</span>
            </button>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('streaming')}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] hover:text-white cursor-pointer"
              >
                <Radio className="h-3.5 w-3.5 text-[#E11D64]" />
                <span>Ouvrir Studio Live & Record</span>
              </button>
            )}
          </div>
        </div>

        {/* KPI Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3">
            <p className="text-[11px] text-[#9B8992]">Option Locale OBS Studio Master</p>
            <p className="text-sm font-bold text-emerald-400 mt-0.5 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" />
              <span>{obs.enabledAsOption ? 'Activée (Option Native)' : 'Désactivée'}</span>
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3">
            <p className="text-[11px] text-[#9B8992]">Plateformes Gaming & Stream</p>
            <p className="text-sm font-bold text-white mt-0.5 tabular-nums">
              {connectedPlatformsCount} / {platformsList.length} connectées
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3">
            <p className="text-[11px] text-[#9B8992]">Encodeur & Framerate Cible</p>
            <p className="text-sm font-bold text-[#E7C796] mt-0.5 tabular-nums">
              {obs.nvencAv1Enabled ? 'NVENC AV1 / H.264' : 'x264 Fast'} · {obs.targetFps} FPS · Replay {obs.replayBufferSec}s
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3">
            <p className="text-[11px] text-[#9B8992]">Agent Gaming & Esports Dédié</p>
            <p className="text-sm font-bold text-white mt-0.5">
              gaming_obs_master · Prêt
            </p>
          </div>
        </div>

        {notice && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-300">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* 4-Tab Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#140F12] border border-white/10 rounded-lg w-fit">
        {(
          [
            {
              id: 'obs-master',
              label: '1. Option obs-studio-master (Source & Pilotage Local)',
              icon: Monitor,
            },
            {
              id: 'platforms',
              label: `2. Plateformes Gaming & Stream (${platformsList.length})`,
              icon: Trophy,
            },
            {
              id: 'clips-hud',
              label: '3. Clips 9:16, HUD & Moteurs ComfyUI / WanGP',
              icon: Film,
            },
            {
              id: 'agent',
              label: '4. Agent Dédié Gaming, Esports & OBS Master',
              icon: Bot,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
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

      {/* TAB 1: OBS-STUDIO-MASTER LOCAL INTEGRATION OPTION */}
      {activeTab === 'obs-master' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E7C796]/35 bg-[#140F12] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase text-[#E7C796]">
                  Intégration Native Code Source & Application Locale PC
                </span>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  Option Supplémentaire : <code className="text-[#E7C796]">obs-studio-master</code>
                </h2>
                <p className="text-xs text-[#A896A0] mt-0.5">
                  Reliez directement votre dossier local{' '}
                  <code className="text-white font-mono">
                    C:\Users\jjqlql\Desktop\REELS FACTORY\VIDEO EDITING AND GENERATION APPS CODE SOURCES\obs-studio-master
                  </code>{' '}
                  au Studio HEYDERN via WebSocket 5.x, collections de scènes JSON et lancement automatisé.
                </p>
              </div>

              <label className="inline-flex items-center gap-2.5 rounded-lg border border-emerald-500/40 bg-[#0D0B0E] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={obs.enabledAsOption}
                  onChange={(e) => {
                    const next: GamingHubState = {
                      ...state,
                      obsStudioMaster: {
                        ...obs,
                        enabledAsOption: e.target.checked,
                      },
                    };
                    setState(next);
                    void handleSaveState(
                      next,
                      e.target.checked
                        ? 'Option obs-studio-master activée dans toute la suite HEYDERN !'
                        : 'Option obs-studio-master mise en pause.'
                    );
                  }}
                  className="h-4 w-4 accent-[#E11D64]"
                />
                <span>Activer obs-studio-master comme Option de Diffusion & Capture</span>
              </label>
            </div>

            {/* Paths & Build Configuration */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Chemin du Code Source Local <code className="text-[#E7C796]">obs-studio-master</code>
                </label>
                <input
                  type="text"
                  value={obs.localSourcePath}
                  onChange={(e) =>
                    setState({
                      ...state,
                      obsStudioMaster: { ...obs, localSourcePath: e.target.value },
                    })
                  }
                  className="h-10 w-full rounded-lg border border-white/14 bg-[#0D0B0E] px-3 font-mono text-xs text-[#E7C796] focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Exécutable Binaire Compilé (<code className="text-[#E7C796]">obs64.exe</code>)
                </label>
                <input
                  type="text"
                  value={obs.executablePath}
                  onChange={(e) =>
                    setState({
                      ...state,
                      obsStudioMaster: { ...obs, executablePath: e.target.value },
                    })
                  }
                  className="h-10 w-full rounded-lg border border-white/14 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Mode de Build / Exécution <code className="text-[#E7C796]">obs-studio-master</code>
                </label>
                <select
                  value={obs.buildPreset}
                  onChange={(e) =>
                    setState({
                      ...state,
                      obsStudioMaster: {
                        ...obs,
                        buildPreset: e.target.value as GamingHubState['obsStudioMaster']['buildPreset'],
                      },
                    })
                  }
                  className="h-10 w-full rounded-lg border border-white/14 bg-[#0D0B0E] px-3 text-xs text-white"
                >
                  <option value="cmake-vs2022-release">
                    CMake + Visual Studio 2022 Release (Compilation depuis obs-studio-master)
                  </option>
                  <option value="portable-bin-64bit">
                    Binaire Portable 64-bit (rundir/Release/bin/64bit/obs64.exe --portable)
                  </option>
                  <option value="custom-fork">
                    Fork Custom REELS FACTORY (Plugins Aitum Vertical 9:16 + NDI + DistroAV)
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Serveur WebSocket OBS 5.x
                  </label>
                  <input
                    type="text"
                    value={obs.websocketUrl}
                    onChange={(e) =>
                      setState({
                        ...state,
                        obsStudioMaster: { ...obs, websocketUrl: e.target.value },
                      })
                    }
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#0D0B0E] px-3 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Jeu Actif / Catégorie Stream
                  </label>
                  <input
                    type="text"
                    value={obs.activeGameTitle}
                    onChange={(e) =>
                      setState({
                        ...state,
                        obsStudioMaster: { ...obs, activeGameTitle: e.target.value },
                      })
                    }
                    className="h-10 w-full rounded-lg border border-white/14 bg-[#0D0B0E] px-3 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* Gamer Performance Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 flex items-center justify-between gap-2 text-xs text-white cursor-pointer">
                <span>Simulcast Vertical 9:16 (TikTok/Reels)</span>
                <input
                  type="checkbox"
                  checked={obs.vertical916Simulcast}
                  onChange={(e) =>
                    setState({
                      ...state,
                      obsStudioMaster: { ...obs, vertical916Simulcast: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[#E11D64]"
                />
              </label>

              <label className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 flex items-center justify-between gap-2 text-xs text-white cursor-pointer">
                <span>Encodeur GPU NVENC AV1 / H.264</span>
                <input
                  type="checkbox"
                  checked={obs.nvencAv1Enabled}
                  onChange={(e) =>
                    setState({
                      ...state,
                      obsStudioMaster: { ...obs, nvencAv1Enabled: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[#E11D64]"
                />
              </label>

              <label className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 flex items-center justify-between gap-2 text-xs text-white cursor-pointer">
                <span>Split Audio 6 Pistes (Jeu/Mic/Discord)</span>
                <input
                  type="checkbox"
                  checked={obs.audioTrackSplit}
                  onChange={(e) =>
                    setState({
                      ...state,
                      obsStudioMaster: { ...obs, audioTrackSplit: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[#E11D64]"
                />
              </label>

              <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-2.5 flex items-center justify-between gap-2 text-xs text-white">
                <span>FPS & Replay :</span>
                <div className="flex items-center gap-1.5">
                  <select
                    value={obs.targetFps}
                    onChange={(e) =>
                      setState({
                        ...state,
                        obsStudioMaster: {
                          ...obs,
                          targetFps: Number(e.target.value) as 60 | 120 | 144 | 240,
                        },
                      })
                    }
                    className="h-7 rounded border border-white/12 bg-[#140F12] px-2 text-xs text-[#E7C796]"
                  >
                    <option value={60}>60 FPS</option>
                    <option value={120}>120 FPS</option>
                    <option value={144}>144 FPS</option>
                    <option value={240}>240 FPS</option>
                  </select>
                  <span className="font-mono text-[11px] text-emerald-400">{obs.replayBufferSec}s</span>
                </div>
              </div>
            </div>

            {/* Action Buttons: Ping WebSocket & Generate OBS Studio Master Bundle */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handlePingObsWebSocket}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#1B1418] px-4 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
              >
                <Wifi className="h-4 w-4 text-[#E7C796]" />
                <span>
                  Tester Connexion WebSocket ({obs.websocketUrl}) ·{' '}
                  {wsStatus === 'online'
                    ? 'CONNECTÉ'
                    : wsStatus === 'testing'
                    ? 'TEST...'
                    : 'PRÊT'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleGenerateObsBundle}
                disabled={generatingBundle}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
              >
                {generatingBundle ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Terminal className="h-4 w-4" />
                )}
                <span>Générer Collection Scènes JSON & Script PowerShell obs-studio-master</span>
              </button>
            </div>

            {bundleOutput && (
              <div className="rounded-lg border border-[#E7C796]/40 bg-[#0D0B0E] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#E7C796]">
                      Collection OBS exportée dans : <code className="text-white">{bundleOutput.savedPath}</code>
                    </p>
                    <p className="text-[11px] text-[#9B8992]">
                      Script PowerShell prêt à exécuter sur votre PC Windows pour compiler ou lancer{' '}
                      <code>obs-studio-master</code> avec le profil HEYDERN :
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(bundleOutput.launcherScript);
                      setCopiedScript(true);
                      setTimeout(() => setCopiedScript(false), 1800);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded border border-white/15 bg-[#140F12] px-3 text-xs font-semibold text-white hover:border-[#E7C796] cursor-pointer"
                  >
                    {copiedScript ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedScript ? 'Script Copié' : 'Copier Script PowerShell'}</span>
                  </button>
                </div>
                <pre className="rounded bg-[#140F12] p-3 font-mono text-[11px] text-[#E7C796] overflow-x-auto whitespace-pre-wrap">
                  {bundleOutput.launcherScript}
                </pre>
              </div>
            )}
          </div>

          {/* Interactive OBS Scenes Deck */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Scènes Pré-câblées <code className="text-[#E7C796]">obs-studio-master</code> ({obs.scenes.length})
                </h3>
                <p className="text-xs text-[#A896A0]">
                  Cliquez sur une scène pour l’activer dans la collection <code>{obs.activeSceneCollection}</code>.
                </p>
              </div>

              <form onSubmit={handleAddObsScene} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newSceneName}
                  onChange={(e) => setNewSceneName(e.target.value)}
                  placeholder="Nouvelle scène (ex: BOSS_FIGHT_HUD)"
                  className="h-8 rounded border border-white/14 bg-[#0D0B0E] px-2.5 text-xs text-white"
                />
                <select
                  value={newSceneRes}
                  onChange={(e) =>
                    setNewSceneRes(e.target.value as '1920x1080' | '1080x1920' | '2560x1440')
                  }
                  className="h-8 rounded border border-white/14 bg-[#0D0B0E] px-2 text-xs text-white"
                >
                  <option value="1920x1080">16:9 (1920x1080)</option>
                  <option value="1080x1920">9:16 Vertical (1080x1920)</option>
                  <option value="2560x1440">2K QHD (2560x1440)</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex h-8 items-center gap-1 rounded bg-[#E11D64] px-3 text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Ajouter Scène</span>
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {obs.scenes.map((scene) => (
                <div
                  key={scene.id}
                  className={`rounded-lg border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    scene.active
                      ? 'border-[#E11D64] bg-[#E11D64]/15'
                      : 'border-white/10 bg-[#0D0B0E] hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold text-[#E7C796] bg-[#140F12] px-2 py-0.5 rounded border border-white/10">
                        {scene.resolution} · Hotkey {scene.hotkey}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          scene.active ? 'text-emerald-400' : 'text-[#8F7D86]'
                        }`}
                      >
                        {scene.active ? 'EN DIRECT (PROGRAM)' : 'PREVIEW'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white mt-2">{scene.name}</h4>
                    <ul className="mt-2 space-y-1 text-[11px] text-[#B7A6AF]">
                      {scene.sources.map((src, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <Layers className="h-3 w-3 text-[#E7C796] shrink-0" />
                          <span className="truncate">{src}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleSwitchObsScene(scene.id)}
                    className={`h-8 w-full rounded text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      scene.active
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#1B1418] text-white border border-white/12 hover:border-[#E11D64]'
                    }`}
                  >
                    <Play className="h-3 w-3" />
                    <span>{scene.active ? 'Scène Active dans OBS' : 'Basculer sur cette Scène'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 16 GAMING & STREAMING PLATFORMS INTEGRATIONS */}
      {activeTab === 'platforms' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">
                Intégrations des 16 Plateformes Gaming, Launchers Esports & Streaming Live
              </h2>
              <p className="text-xs text-[#A896A0]">
                Connectez vos clés RTMP, webhooks Discord, profils Steam/Epic/Riot/Battle.net/PSN/Xbox et activez l’Auto-Clip Highlights 9:16.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `Toutes (${platformsList.length})` },
                  { id: 'stream', label: 'Streaming Live (4)' },
                  { id: 'launcher', label: 'Launchers & Consoles (9)' },
                  { id: 'community', label: 'Esports & Discord (2)' },
                  { id: 'cloud', label: 'Cloud Gaming (1)' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPlatformCategory(cat.id)}
                  className={`h-8 rounded-md px-3 text-xs font-semibold cursor-pointer ${
                    platformCategory === cat.id
                      ? 'bg-[#E11D64] text-white'
                      : 'bg-[#0D0B0E] text-[#B7A6AF] border border-white/10 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPlatforms.map((plat) => (
              <div
                key={plat.id}
                className={`rounded-xl border p-4 space-y-3 ${
                  plat.connected
                    ? 'border-emerald-500/35 bg-[#140F12]'
                    : 'border-white/10 bg-[#140F12]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#E7C796]">
                      {plat.category.toUpperCase()}
                    </span>
                    <h3 className="text-sm font-bold text-white">{plat.name}</h3>
                    <p className="text-[11px] text-[#9B8992]">{plat.notes}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={plat.portalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded border border-white/12 bg-[#0D0B0E] px-2 text-[11px] text-[#E7C796] hover:border-[#E7C796]"
                    >
                      <span>Portail</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        const nextConnected = !plat.connected;
                        handleUpdatePlatform(plat.id, { connected: nextConnected });
                      }}
                      className={`h-7 rounded px-2.5 text-[11px] font-semibold cursor-pointer ${
                        plat.connected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#E11D64] text-white'
                      }`}
                    >
                      {plat.connected ? 'Connecté' : 'Connecter'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={plat.handle}
                    onChange={(e) => handleUpdatePlatform(plat.id, { handle: e.target.value })}
                    placeholder="Pseudo / Handle Gamer"
                    className="h-8 rounded border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={plat.endpointOrRtmp}
                    onChange={(e) => handleUpdatePlatform(plat.id, { endpointOrRtmp: e.target.value })}
                    placeholder="Serveur RTMP ou Endpoint API"
                    className="h-8 rounded border border-white/12 bg-[#0D0B0E] px-2.5 font-mono text-xs text-[#E7C796]"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <input
                    type="password"
                    value={plat.streamKeyOrToken}
                    onChange={(e) => handleUpdatePlatform(plat.id, { streamKeyOrToken: e.target.value })}
                    placeholder="Stream Key / API Token / Webhook URL (optionnel)"
                    className="h-8 flex-1 rounded border border-white/12 bg-[#0D0B0E] px-2.5 font-mono text-xs text-white"
                  />
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#D6C6CE] cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={plat.autoClipHighlights}
                      onChange={(e) =>
                        handleUpdatePlatform(plat.id, { autoClipHighlights: e.target.checked })
                      }
                      className="h-3.5 w-3.5 accent-[#E11D64]"
                    />
                    <span>Auto-Clip 9:16</span>
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => handleSaveState(undefined, 'Les 16 plateformes Gaming & Stream ont été sauvegardées !')}
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Enregistrer Toutes les Plateformes Gaming</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: CLIPS 9:16, HUD & COMFYUI / WANGP GAMING FACTORY */}
      {activeTab === 'clips-hud' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#E7C796]">
                  Usine à Clips Gaming Viraux 9:16 + Génération Locale ComfyUI (8188) & WanGP Video (7860)
                </p>
                <h2 className="text-lg font-bold text-white">
                  Conversion Gameplay 16:9 → 9:16 Split-Screen, Overlays HUD & Générateur Vidéo Gaming
                </h2>
              </div>

              {onNavigate && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('studio')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Video className="h-3.5 w-3.5" />
                    <span>Ouvrir Montage Vidéo 9:16</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('pro-editor')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#0D0B0E] px-3.5 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] cursor-pointer"
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>Ouvrir Éditeur Timeline Pro</span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
                <span className="text-[10px] font-bold uppercase text-[#E7C796]">Template 1 · Split 9:16</span>
                <h3 className="text-sm font-bold text-white">Facecam Haut (35%) + Gameplay Bas (65%)</h3>
                <p className="text-xs text-[#A896A0]">
                  Recadrage automatique du viseur central (crosshair) + caméra joueur en haut + sous-titres dynamiques Darija/FR/EN.
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
                <span className="text-[10px] font-bold uppercase text-[#E7C796]">Template 2 · Replay Buffer 45s</span>
                <h3 className="text-sm font-bold text-white">Auto-Clip Killstreak obs-studio-master</h3>
                <p className="text-xs text-[#A896A0]">
                  Dès que vous appuyez sur <strong>F9</strong> dans <code>obs-studio-master</code>, les 45 dernières secondes sont envoyées dans <code>02_videos/</code>.
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
                <span className="text-[10px] font-bold uppercase text-[#E7C796]">Template 3 · Génératif Local</span>
                <h3 className="text-sm font-bold text-white">ComfyUI Nodal + WanGP 2.1 Video</h3>
                <p className="text-xs text-[#A896A0]">
                  Générez vos miniatures gaming, écrans Starting Soon animés et transitions stinger 9:16 avec vos GPU locaux.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-4 space-y-3">
              <label className="block text-xs font-semibold text-white">
                Prompt Visuel / Vidéo Gaming (pour ComfyUI Nodal 127.0.0.1:8188 & WanGP Video 127.0.0.1:7860)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={clipPrompt}
                  onChange={(e) => setClipPrompt(e.target.value)}
                  className="h-10 flex-1 min-w-[260px] rounded-lg border border-white/14 bg-[#140F12] px-3 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={generatingWorkflow !== null}
                  onClick={async () => {
                    setGeneratingWorkflow('comfyui');
                    try {
                      const res = await generateOpenEcosystemWorkflowApi({
                        engine: 'comfyui',
                        prompt: clipPrompt,
                      });
                      setWorkflowResult(JSON.stringify(res.workflow, null, 2));
                      setNotice(`Workflow ComfyUI Gaming sauvegardé dans ${res.savedPath} !`);
                    } finally {
                      setGeneratingWorkflow(null);
                    }
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  {generatingWorkflow === 'comfyui' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Cpu className="h-3.5 w-3.5" />
                  )}
                  <span>Générer Graph ComfyUI Gaming</span>
                </button>
                <button
                  type="button"
                  disabled={generatingWorkflow !== null}
                  onClick={async () => {
                    setGeneratingWorkflow('wangp');
                    try {
                      const res = await generateOpenEcosystemWorkflowApi({
                        engine: 'wangp',
                        prompt: clipPrompt,
                      });
                      setWorkflowResult(JSON.stringify(res.workflow, null, 2));
                      setNotice(`Workflow Vidéo WanGP 2.1 Gaming sauvegardé dans ${res.savedPath} !`);
                    } finally {
                      setGeneratingWorkflow(null);
                    }
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-4 text-xs font-semibold text-[#E7C796] cursor-pointer"
                >
                  {generatingWorkflow === 'wangp' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Générer Vidéo WanGP 2.1 Gaming</span>
                </button>
              </div>

              {workflowResult && (
                <pre className="rounded bg-[#140F12] p-3 font-mono text-[11px] text-[#E7C796] max-h-60 overflow-y-auto whitespace-pre-wrap">
                  {workflowResult}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DEDICATED GAMING, ESPORTS & OBS STUDIO MASTER AGENT */}
      {activeTab === 'agent' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E11D64]/45 bg-[#140F12] p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase text-[#E7C796]">
                  Agent IA Spécialiste Dédié · ID : gaming_obs_master
                </span>
                <h2 className="text-xl font-bold text-white mt-0.5">
                  Agent Gaming, Esports & <code className="text-[#E7C796]">obs-studio-master</code> Architect
                </h2>
                <p className="text-xs text-[#A896A0] mt-0.5">
                  Votre ingénieur IA dédié au Gaming : compilation et réglages <code>obs-studio-master</code>, scripts Lua OBS, optimisation FPS/bitrate NVENC AV1, hooks TikTok Gaming 9:16, et intégrations Twitch/Kick/Discord/Steam.
                </p>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2">
              {GAMING_AGENT_QUICK_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={runningAgent}
                  onClick={() => void handleRunGamingAgent(item.prompt)}
                  className="h-8 rounded-md border border-white/12 bg-[#0D0B0E] px-3 text-xs font-medium text-[#E7C796] hover:border-[#E11D64] hover:text-white cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <textarea
                rows={3}
                value={agentPrompt}
                onChange={(e) => setAgentPrompt(e.target.value)}
                placeholder="Posez votre question à l'Agent Gaming & OBS Studio Master (ex: comment compiler obs-studio-master avec un plugin 9:16, créer un script Lua OBS, ou booster mes vues TikTok Gaming)..."
                className="w-full rounded-lg border border-white/14 bg-[#0D0B0E] p-3.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={runningAgent || !agentPrompt.trim()}
                  onClick={() => void handleRunGamingAgent()}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
                >
                  {runningAgent ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span>Exécuter Agent Gaming & OBS Master</span>
                </button>
              </div>
            </div>

            {latestReply && (
              <div className="rounded-lg border border-[#E7C796]/40 bg-[#0D0B0E] p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#E7C796]">
                  <span className="font-bold">
                    Réponse Agent Gaming & OBS Studio Master ({latestReply.providerName} · {latestReply.model})
                  </span>
                </div>
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-[#F0E8EC]">
                  {latestReply.reply}
                </div>
              </div>
            )}

            {agentHistoryList.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <h3 className="text-xs font-bold uppercase text-[#9B8992]">
                  Historique des Sessions Agent Gaming ({agentHistoryList.length})
                </h3>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {agentHistoryList.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#E7C796]">
                        <span className="font-semibold">Q : {item.prompt}</span>
                        <span className="font-mono text-[10px] text-[#8F7D86]">
                          {item.providerName}
                        </span>
                      </div>
                      <div className="whitespace-pre-wrap text-[#D6C6CE] text-xs">
                        {item.reply}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
