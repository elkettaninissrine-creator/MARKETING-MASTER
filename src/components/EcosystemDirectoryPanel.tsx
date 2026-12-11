import React, { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  Film,
  Layers,
  Radio,
  RefreshCw,
  Sparkles,
  Terminal,
  Volume2,
} from 'lucide-react';
import { fetchFreeProviders, ProviderInfo } from '../services/studioApi';

interface FreeCapStatus {
  id: string;
  active: boolean;
  envVar?: string;
}

type DirectoryTabId = 'llms' | 'video-repos' | 'agent-skills' | 'media-apis' | 'stream-mobile';

interface ResourceItem {
  id: string;
  name: string;
  badge: string;
  usage: string;
  url: string;
  envKey?: string;
  cloneCmd?: string;
  providerMatchId?: string;
  localPort?: string;
}

const DIRECTORY_TABS: Array<{ id: DirectoryTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'llms', label: '1. LLMs Gratuits & Locaux', icon: Cpu },
  { id: 'video-repos', label: '2. Vidéo IA & Montage (GitHub)', icon: Film },
  { id: 'agent-skills', label: '3. Agents & Packs Skills', icon: Bot },
  { id: 'media-apis', label: '4. Médias, Voix, Maps & Bot', icon: Volume2 },
  { id: 'stream-mobile', label: '5. Streaming, n8n & Mobile', icon: Radio },
];

const RESOURCE_CATALOG: Record<DirectoryTabId, ResourceItem[]> = {
  llms: [
    {
      id: 'gemini',
      name: 'Google AI Studio (Gemini 2.5 Flash / Pro)',
      badge: 'LLM Principal Gratuit',
      usage: 'Cerveau principal, raisonnement multimodal, scripts vidéo et Google Search Grounding.',
      url: 'https://aistudio.google.com/apikey',
      envKey: 'GEMINI_API_KEY=',
      providerMatchId: 'gemini',
    },
    {
      id: 'groq',
      name: 'Groq Cloud (Llama 3.3 / Qwen / Whisper)',
      badge: 'Ultra-Rapide Gratuit',
      usage: 'Réponses instantanées, agents temps réel et transcription vocale WhatsApp / Telegram.',
      url: 'https://console.groq.com/keys',
      envKey: 'GROQ_API_KEY=',
      providerMatchId: 'groq',
    },
    {
      id: 'openrouter',
      name: 'OpenRouter (25+ modèles :free)',
      badge: 'Failover Anti-429',
      usage: 'Secours automatique multi-modèles en cas de quota atteint (429) sur Gemini ou Groq.',
      url: 'https://openrouter.ai/keys',
      envKey: 'OPENROUTER_API_KEY=',
      providerMatchId: 'openrouter',
    },
    {
      id: 'nvidia',
      name: 'NVIDIA NIM (DeepSeek / Nemotron)',
      badge: 'Inférence Cloud Gratuite',
      usage: 'Analyse financière, architecture code et raisonnement avancé sans frais.',
      url: 'https://build.nvidia.com',
      envKey: 'NVIDIA_API_KEY=',
      providerMatchId: 'nvidia',
    },
    {
      id: 'cloudflare',
      name: 'Cloudflare Workers AI',
      badge: 'Edge AI Gratuit',
      usage: 'Inférence rapide serverless pour les tâches de classification et traduction.',
      url: 'https://dash.cloudflare.com',
      envKey: 'CLOUDFLARE_API_TOKEN=',
      providerMatchId: 'cloudflare',
    },
    {
      id: 'ollama',
      name: 'Ollama Local (qwen3:8b · llama3.2-vision · deepseek-r1)',
      badge: '100 % Local Sans Quota',
      usage: 'Fonctionnement hors-ligne illimité sur Windows (E:\\Ollama\\models) via port 11434.',
      url: 'https://ollama.com/download',
      envKey: 'OLLAMA_BASE_URL=http://127.0.0.1:11434',
      cloneCmd: 'ollama pull qwen3:8b',
      providerMatchId: 'ollama',
      localPort: '11434',
    },
  ],
  'video-repos': [
    {
      id: 'comfyui',
      name: 'Comfy-Org / ComfyUI (+ Wan 2.2 / LTX-Video)',
      badge: 'Text/Image-to-Video Local',
      usage: 'Moteur nodal local de génération vidéo IA pilotable par API REST/WebSocket sur le port 8188.',
      url: 'https://github.com/Comfy-Org/ComfyUI',
      cloneCmd: 'git clone https://github.com/Comfy-Org/ComfyUI.git E:\\HEYDERN\\modules\\ComfyUI',
      envKey: 'COMFYUI_URL=http://127.0.0.1:8188',
      localPort: '8188',
    },
    {
      id: 'vimax',
      name: 'HKUDS / ViMax Multi-Agent Director',
      badge: 'Réalisateur Multi-Plans',
      usage: 'Framework multi-agents (Réalisateur, Scénariste, Producteur) transformant une idée en vidéo cohérente.',
      url: 'https://github.com/HKUDS/ViMax',
      cloneCmd: 'git clone https://github.com/HKUDS/ViMax.git E:\\HEYDERN\\modules\\ViMax',
    },
    {
      id: 'moneyprinter',
      name: 'harry0703 / MoneyPrinterTurbo',
      badge: 'Pipeline Shorts Auto',
      usage: 'Pipeline complet : Sujet → Script → Visuels HD → Voix-off → Sous-titres → MP4 9:16 / 16:9.',
      url: 'https://github.com/harry0703/MoneyPrinterTurbo',
      cloneCmd: 'git clone https://github.com/harry0703/MoneyPrinterTurbo.git E:\\HEYDERN\\modules\\MoneyPrinterTurbo',
    },
    {
      id: 'remotion',
      name: 'remotion-dev / remotion',
      badge: 'Rendu React 1080p / 4K',
      usage: 'Moteur de rendu vidéo programmatique React/TypeScript pour animations, titres et exports sans filigrane.',
      url: 'https://github.com/remotion-dev/remotion',
      cloneCmd: 'git clone https://github.com/remotion-dev/remotion.git E:\\HEYDERN\\modules\\remotion',
    },
    {
      id: 'ffmpeg',
      name: 'FFmpeg Win64 GPL (Binaire Rendu MP4)',
      badge: 'Moteur Export Natif',
      usage: 'Encodage MP4/WebM, mixage audio voix-off et incrustation de sous-titres haute vitesse.',
      url: 'https://www.gyan.dev/ffmpeg/builds/',
      envKey: 'FFMPEG_PATH=E:\\HEYDERN\\modules\\bin\\ffmpeg\\ffmpeg.exe',
    },
  ],
  'agent-skills': [
    {
      id: 'langgraph',
      name: 'langchain-ai / langgraph',
      badge: 'Orchestration Graphes Agents',
      usage: 'Agents autonomes avec mémoire persistante et boucles de décision complexes.',
      url: 'https://github.com/langchain-ai/langgraph',
      cloneCmd: 'git clone https://github.com/langchain-ai/langgraph.git E:\\HEYDERN\\modules\\langgraph',
    },
    {
      id: 'crewai',
      name: 'crewAIInc / crewAI',
      badge: 'Équipes Multi-Rôles',
      usage: 'Délégation entre rôles spécialisés : CEO Master, Scénariste, Monteur, Media Buyer, Closer CRM.',
      url: 'https://github.com/crewAIInc/crewAI',
      cloneCmd: 'git clone https://github.com/crewAIInc/crewAI.git E:\\HEYDERN\\modules\\crewAI',
    },
    {
      id: 'seedance-prompts',
      name: 'gracech0322-cmd / seedance-2-prompt-library',
      badge: 'Recettes Seedance 2.0',
      usage: 'Bibliothèque de prompts et mouvements fluides optimisés pour la génération vidéo cinématique.',
      url: 'https://github.com/gracech0322-cmd/seedance-2-prompt-library',
      cloneCmd: 'git clone https://github.com/gracech0322-cmd/seedance-2-prompt-library.git E:\\HEYDERN\\modules\\seedance-2-prompt-library',
    },
    {
      id: 'openmontage',
      name: 'OpenMontage & video-shotcraft (700+ Skills & 150+ Recettes)',
      badge: 'Skills Vidéo & Remotion',
      usage: 'Pipelines de montage, recettes de mouvements caméra et skills multimodaux à importer dans l’onglet Skills.',
      url: 'https://github.com/search?q=OpenMontage+video-shotcraft+Generative-Media-Skills&type=repositories',
      cloneCmd: 'C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\SKILLLS',
    },
  ],
  'media-apis': [
    {
      id: 'pexels',
      name: 'Pexels Video & Photo API',
      badge: 'B-Roll HD Gratuit',
      usage: 'Alimente automatiquement les scènes vidéo 9:16 et 16:9 dans 3. Éditeur et le Copilote.',
      url: 'https://www.pexels.com/api/',
      envKey: 'PEXELS_API_KEY=',
    },
    {
      id: 'pixabay',
      name: 'Pixabay Video, Image & Audio API',
      badge: 'Stock Libre de Droits',
      usage: 'Source de secours HD pour vidéos, images et pistes musicales sans droits d’auteur.',
      url: 'https://pixabay.com/api/docs/',
      envKey: 'PIXABAY_API_KEY=',
    },
    {
      id: 'elevenlabs',
      name: 'ElevenLabs Voice & Cloning API',
      badge: 'Voix-Off Studio Multilingue',
      usage: 'Synthèse vocale ultra-réaliste FR / Darija / AR / EN avec clonage vocal personnalisé.',
      url: 'https://elevenlabs.io/app/settings/api-keys',
      envKey: 'ELEVENLABS_API_KEY=',
    },
    {
      id: 'gmaps',
      name: 'Google Maps Places API (New)',
      badge: 'Prospection B2B Temps Réel',
      usage: 'Extraction de prospects locaux, téléphones, notes et envoi direct vers CRM & WA Sender.',
      url: 'https://console.cloud.google.com/apis/library/places-backend.googleapis.com',
      envKey: 'GOOGLE_MAPS_API_KEY=',
    },
    {
      id: 'telegram',
      name: 'Telegram BotFather (Télécommande Mobile)',
      badge: 'Pilotage Vocal Distant',
      usage: 'Créez un bot Telegram pour lancer vidéos, scripts et commandes PC à la voix depuis votre téléphone.',
      url: 'https://t.me/BotFather',
      envKey: 'TELEGRAM_BOT_TOKEN=',
    },
  ],
  'stream-mobile': [
    {
      id: 'n8n',
      name: 'n8n-io / n8n Workflow Engine',
      badge: 'Automation Port 5678',
      usage: 'Exécution de workflows nodaux auto-hébergés pour la publication automatique sur 10 réseaux.',
      url: 'https://github.com/n8n-io/n8n',
      cloneCmd: 'git clone https://github.com/n8n-io/n8n.git E:\\HEYDERN\\modules\\n8n',
      localPort: '5678',
    },
    {
      id: 'obs',
      name: 'obsproject / obs-studio (+ obs-websocket 4455)',
      badge: 'Studio Live & Recording',
      usage: 'Contrôle des scènes, démarrage live/enregistrement et transfert direct dans l’Éditeur via ws://127.0.0.1:4455.',
      url: 'https://github.com/obsproject/obs-studio',
      cloneCmd: 'git clone https://github.com/obsproject/obs-studio.git E:\\HEYDERN\\modules\\obs-studio',
      localPort: '4455',
    },
    {
      id: 'scrcpy',
      name: 'Genymobile / scrcpy (Pont & Miroir Android)',
      badge: 'Miroir Mobile 60 FPS',
      usage: 'Contrôle USB/Wi-Fi temps réel de votre smartphone Android pour tester HEYDERN.apk et piloter WhatsApp/TikTok.',
      url: 'https://github.com/Genymobile/scrcpy',
      cloneCmd: 'git clone https://github.com/Genymobile/scrcpy.git E:\\HEYDERN\\modules\\scrcpy',
    },
  ],
};

const FULL_CLONE_SCRIPT = [
  'mkdir E:\\HEYDERN\\modules',
  'cd /d E:\\HEYDERN\\modules',
  'git clone https://github.com/Comfy-Org/ComfyUI.git',
  'git clone https://github.com/HKUDS/ViMax.git',
  'git clone https://github.com/harry0703/MoneyPrinterTurbo.git',
  'git clone https://github.com/remotion-dev/remotion.git',
  'git clone https://github.com/gracech0322-cmd/seedance-2-prompt-library.git',
  'git clone https://github.com/langchain-ai/langgraph.git',
  'git clone https://github.com/crewAIInc/crewAI.git',
  'git clone https://github.com/n8n-io/n8n.git',
  'git clone https://github.com/Genymobile/scrcpy.git',
].join('\n');

export function EcosystemDirectoryPanel() {
  const [activeSubTab, setActiveSubTab] = useState<DirectoryTabId>('llms');
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [capabilities, setCapabilities] = useState<FreeCapStatus[]>([]);
  const [checkingLive, setCheckingLive] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const refreshLiveStatus = async () => {
    setCheckingLive(true);
    try {
      const [provRes, capRes] = await Promise.all([
        fetchFreeProviders().catch(() => ({ providers: [] as ProviderInfo[] })),
        fetch('/api/ai/capabilities')
          .then((r) => (r.ok ? r.json() : { capabilities: [] }))
          .catch(() => ({ capabilities: [] })),
      ]);
      setProviders(provRes.providers || []);
      setCapabilities(Array.isArray(capRes?.capabilities) ? capRes.capabilities : []);
    } finally {
      setCheckingLive(false);
    }
  };

  useEffect(() => {
    void refreshLiveStatus();
  }, []);

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const isResourceActive = (item: ResourceItem): boolean | null => {
    if (item.providerMatchId) {
      return providers.some((p) => p.id === item.providerMatchId && p.configured);
    }
    if (item.id === 'pexels') {
      return capabilities.some((c) => c.id === 'stock-pexels' && c.active);
    }
    if (item.id === 'pixabay') {
      return capabilities.some((c) => c.id === 'stock-pixabay' && c.active);
    }
    if (item.id === 'elevenlabs') {
      return capabilities.some((c) => c.id.includes('elevenlabs') && c.active);
    }
    return null;
  };

  const items = RESOURCE_CATALOG[activeSubTab];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl border border-[#E7C796]/30 bg-[#140F12] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#E7C796]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
              Centre de Ressources &amp; Téléchargements Officiels · HIDERN V1
            </span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-white">
            Catalogue Officiel : Outils, LLMs Gratuits, GitHub &amp; Skills
          </h2>
          <p className="text-xs text-[#A896A0]">
            Accès direct en 1 clic à toutes les consoles API gratuites, dépôts GitHub vidéo/agents (ComfyUI, ViMax, MoneyPrinterTurbo, Remotion, Seedance, n8n, OBS, Scrcpy) et commandes d’installation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={checkingLive}
            onClick={() => void refreshLiveStatus()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/14 bg-[#0D0B0E] px-3.5 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingLive ? 'animate-spin' : ''}`} />
            <span>Actualiser Statuts Live</span>
          </button>

          <button
            type="button"
            onClick={() => void copyText('full-script', FULL_CLONE_SCRIPT)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D64] to-[#BE185D] px-4 text-xs font-semibold text-white hover:opacity-95 cursor-pointer shadow-lg shadow-[#E11D64]/20"
          >
            {copiedId === 'full-script' ? (
              <Check className="h-4 w-4 text-emerald-300" />
            ) : (
              <Terminal className="h-4 w-4" />
            )}
            <span>
              {copiedId === 'full-script'
                ? 'Script git clone copié !'
                : 'Copier Script Complet git clone (E:\\HEYDERN\\modules\\)'}
            </span>
          </button>
        </div>
      </div>

      {/* 5 Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {DIRECTORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#E11D64] text-white shadow-md shadow-[#E11D64]/25'
                  : 'border border-white/10 bg-[#140F12] text-[#C8B9C1] hover:border-[#E7C796]/40 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Resource Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => {
          const activeStatus = isResourceActive(item);
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-white/10 bg-[#140F12] p-4 flex flex-col justify-between gap-3 hover:border-[#E11D64]/45 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white leading-snug">{item.name}</h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="rounded-md border border-[#E7C796]/35 bg-[#E7C796]/10 px-2 py-0.5 text-[10px] font-semibold text-[#E7C796]">
                        {item.badge}
                      </span>
                      {item.localPort && (
                        <span className="rounded-md border border-white/10 bg-[#0D0B0E] px-2 py-0.5 font-mono text-[10px] text-[#C8B9C1]">
                          Port {item.localPort}
                        </span>
                      )}
                    </div>
                  </div>

                  {activeStatus !== null && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                        activeStatus
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      {activeStatus ? 'Actif' : 'Optionnel'}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#C8B9C1] leading-relaxed">{item.usage}</p>

                {(item.envKey || item.cloneCmd) && (
                  <div className="rounded-lg border border-white/8 bg-[#0D0B0E] px-3 py-2 font-mono text-[11px] text-[#E7C796] overflow-x-auto whitespace-nowrap">
                    {item.cloneCmd || item.envKey}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/8">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1F151A] border border-[#E11D64]/45 px-3 text-xs font-semibold text-white hover:bg-[#E11D64] transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Ouvrir Console / GitHub</span>
                </a>

                {item.envKey && (
                  <button
                    type="button"
                    onClick={() => void copyText(`env-${item.id}`, item.envKey!)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-[11px] font-medium text-[#D6C6CE] hover:text-white cursor-pointer"
                  >
                    {copiedId === `env-${item.id}` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedId === `env-${item.id}` ? 'Copié' : 'Copier .env'}</span>
                  </button>
                )}

                {item.cloneCmd && (
                  <button
                    type="button"
                    onClick={() => void copyText(`cmd-${item.id}`, item.cloneCmd!)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-[11px] font-medium text-[#D6C6CE] hover:text-white cursor-pointer"
                  >
                    {copiedId === `cmd-${item.id}` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[#E7C796]" />
                    )}
                    <span>{copiedId === `cmd-${item.id}` ? 'Copié' : 'Copier Commande'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
