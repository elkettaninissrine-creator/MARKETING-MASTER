import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  createAdminAgentApi,
  CustomUniFreeLlmApi,
  deleteCustomUniApiItem,
  fetchCustomUniApis,
  saveCustomUniApiItem,
  testCustomUniApiItem,
} from '../services/studioApi';
import { ANDROID_PHONE_API_LINKS } from './AndroidPhoneEmulatorModule';
import { FINANCE_TRADING_API_LINKS } from './FinanceTradingModule';
import { STUDIO_3D_API_LINKS } from './Studio3DModule';

export type TotalItemType = 'API' | 'Workflow' | 'Skill' | 'Agent' | 'App';
export type TotalStatusBadge = 'Prêt' | 'Connecté' | 'Hors ligne' | 'Clé requise';

export type TotalCategoryId =
  | 'all'
  | 'skills-ia'
  | 'workflows-auto'
  | 'agents-ia'
  | 'apps-studio'
  | 'messagerie-reseaux'
  | 'apis-medias-voix'
  | 'export-stockage'
  | 'android'
  | 'finance'
  | '3d';

export interface TotalCatalogEntry {
  id: string;
  name: string;
  categoryId: Exclude<TotalCategoryId, 'all'>;
  categoryLabel: string;
  type: TotalItemType;
  description: string;
  url: string;
  docUrl?: string;
  envKey?: string;
}

export const MEDIA_WA_MAPS_API_LINKS = [
  {
    id: 'meta-marketing-api',
    name: 'Meta Ads Marketing API & Conversions API (CAPI)',
    category: 'Media Buying',
    description: 'Lancement automatisé de campagnes Facebook & Instagram Reels 9:16, CBO/ABO et suivi serveur CAPI.',
    endpoint: 'https://graph.facebook.com/v21.0',
    docsUrl: 'https://developers.facebook.com/docs/marketing-apis/',
    apiConsoleUrl: 'https://developers.facebook.com/apps/',
    envKey: 'META_ACCESS_TOKEN',
  },
  {
    id: 'tiktok-business-api',
    name: 'TikTok Business Marketing API & Spark Ads',
    category: 'Media Buying',
    description: 'Création et auto-scaling de campagnes TikTok Ads 9:16, Smart Performance et Events API.',
    endpoint: 'https://business-api.tiktok.com/open_api/v1.3/',
    docsUrl: 'https://business-api.tiktok.com/portal/docs',
    apiConsoleUrl: 'https://ads.tiktok.com/',
    envKey: 'TIKTOK_ACCESS_TOKEN',
  },
  {
    id: 'google-ads-youtube-api',
    name: 'Google Ads & YouTube Shorts Marketing API',
    category: 'Media Buying',
    description: 'Pilotage des campagnes YouTube Shorts, Performance Max et Search Ads.',
    endpoint: 'https://googleads.googleapis.com/v18/',
    docsUrl: 'https://developers.google.com/google-ads/api/docs/start',
    apiConsoleUrl: 'https://ads.google.com/',
    envKey: 'YOUTUBE_ACCESS_TOKEN',
  },
  {
    id: 'whatsapp-cloud-wasender',
    name: 'WhatsApp Business Cloud API & WA Sender Bulk Engine',
    category: 'WA Sender Bulk',
    description: 'Envoi de campagnes WhatsApp Bulk personnalisées, templates B2B, médias 9:16 et webhooks.',
    endpoint: 'https://graph.facebook.com/v21.0',
    docsUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api',
    apiConsoleUrl: 'https://developers.facebook.com/apps/',
    envKey: 'WHATSAPP_CLOUD_TOKEN',
  },
  {
    id: 'google-maps-places-new',
    name: 'Google Maps Platform — Places API (New) & Maps JS SDK',
    category: 'Prospection Google Maps',
    description: 'Recherche Text Search B2B, ciblage géolocalisé, fiches établissements et carte interactive.',
    endpoint: 'https://places.googleapis.com/v1/places:searchText',
    docsUrl: 'https://developers.google.com/maps/documentation/places/web-service/text-search',
    apiConsoleUrl: 'https://console.cloud.google.com/google/maps-apis/credentials',
    envKey: 'GOOGLE_MAPS_API_KEY',
  },
];

export const OFFICIAL_TOTAL_CATALOG: TotalCatalogEntry[] = [
  // 1. Skills IA
  {
    id: 'cat-skill-awesome-claude',
    name: 'Awesome Claude & Agent Skills',
    categoryId: 'skills-ia',
    categoryLabel: 'Skills IA',
    type: 'Skill',
    url: 'https://github.com/ComposioHQ/awesome-claude-skills',
    docUrl: 'https://github.com/ComposioHQ/awesome-claude-skills',
    description: 'Catalogue de 1000+ skills prêts à l’emploi (Marketing, Code, Google Workspace, Data).',
  },
  {
    id: 'cat-skill-ai-video-agents',
    name: 'Awesome AI Video Agents Skills',
    categoryId: 'skills-ia',
    categoryLabel: 'Skills IA',
    type: 'Skill',
    url: 'https://github.com/vargHQ/awesome-ai-video-agents',
    docUrl: 'https://github.com/vargHQ/awesome-ai-video-agents',
    description: 'Skills spécialisés vidéo IA pour Remotion, HyperFrames, FFmpeg, ElevenLabs et Seedance.',
  },
  {
    id: 'cat-skill-n8n-pack',
    name: 'n8n Workflow Skills Pack',
    categoryId: 'skills-ia',
    categoryLabel: 'Skills IA',
    type: 'Skill',
    url: 'https://github.com/czlonkowski/n8n-skills',
    docUrl: 'https://github.com/czlonkowski/n8n-skills',
    description: '14 skills experts pour concevoir, déboguer et valider des workflows n8n.',
  },
  {
    id: 'cat-skill-anthropic-official',
    name: 'Anthropic Official Skills',
    categoryId: 'skills-ia',
    categoryLabel: 'Skills IA',
    type: 'Skill',
    url: 'https://github.com/anthropics/skills',
    docUrl: 'https://github.com/anthropics/skills',
    description: 'Référentiel officiel du format modulaire SKILL.md.',
  },
  {
    id: 'dir-sk-marketing',
    name: 'MarketingSkills (CRO, Hooks, Ads & SEO)',
    categoryId: 'skills-ia',
    categoryLabel: 'Skills IA',
    type: 'Skill',
    url: 'https://github.com/coreyhaines31/marketingskills',
    docUrl: 'https://github.com/coreyhaines31/marketingskills',
    description: 'Frameworks complets de conversion, copywriting direct-response, pages de vente et Paid Ads.',
  },
  {
    id: 'dir-sk-seedance',
    name: 'Seedance 2.0 Prompt & Motion Library',
    categoryId: 'skills-ia',
    categoryLabel: 'Skills IA',
    type: 'Skill',
    url: 'https://github.com/gracech0322-cmd/seedance-2-prompt-library',
    docUrl: 'https://github.com/gracech0322-cmd/seedance-2-prompt-library',
    description: 'Prompts calibrés et mouvements de caméra fluides pour génération vidéo style Seedance / Veo.',
  },

  // 2. Workflows & Automatisation
  {
    id: 'cat-wf-n8n-engine',
    name: 'n8n Automation Engine',
    categoryId: 'workflows-auto',
    categoryLabel: 'Workflows & Automatisation',
    type: 'Workflow',
    url: 'http://127.0.0.1:5678',
    docUrl: 'https://github.com/n8n-io/n8n',
    description: 'Orchestrateur de workflows visuels et webhooks auto-hébergé.',
  },
  {
    id: 'cat-wf-n8n-templates',
    name: 'Awesome n8n Templates',
    categoryId: 'workflows-auto',
    categoryLabel: 'Workflows & Automatisation',
    type: 'Workflow',
    url: 'https://github.com/enescingoz/awesome-n8n-templates',
    docUrl: 'https://github.com/enescingoz/awesome-n8n-templates',
    description: 'Bibliothèque de workflows JSON n8n prêts à importer (Telegram, WhatsApp, IA).',
  },
  {
    id: 'cat-wf-n8n-mcp',
    name: 'n8n MCP Server',
    categoryId: 'workflows-auto',
    categoryLabel: 'Workflows & Automatisation',
    type: 'Workflow',
    url: 'https://github.com/czlonkowski/n8n-mcp',
    docUrl: 'https://github.com/czlonkowski/n8n-mcp',
    description: 'Serveur MCP permettant aux agents de piloter et créer des workflows n8n.',
  },
  {
    id: 'cat-wf-comfyui-pipeline',
    name: 'ComfyUI (Comfy-Org)',
    categoryId: 'workflows-auto',
    categoryLabel: 'Workflows & Automatisation',
    type: 'Workflow',
    url: 'http://127.0.0.1:8188',
    docUrl: 'https://github.com/Comfy-Org/ComfyUI',
    description: 'Moteur nodal local de génération d’images & vidéos IA (endpoint local http://127.0.0.1:8188).',
  },
  {
    id: 'cat-wf-comfyui-manager',
    name: 'ComfyUI-Manager (Comfy-Org)',
    categoryId: 'workflows-auto',
    categoryLabel: 'Workflows & Automatisation',
    type: 'Workflow',
    url: 'https://github.com/Comfy-Org/ComfyUI-Manager',
    docUrl: 'https://github.com/Comfy-Org/ComfyUI-Manager',
    description: 'Gestionnaire officiel de nœuds personnalisés et modèles vidéo/image pour ComfyUI.',
  },
  {
    id: 'dir-wf-moneyprinter',
    name: 'MoneyPrinterTurbo (Usine Shorts Auto)',
    categoryId: 'workflows-auto',
    categoryLabel: 'Workflows & Automatisation',
    type: 'Workflow',
    url: 'https://github.com/harry0703/MoneyPrinterTurbo',
    docUrl: 'https://github.com/harry0703/MoneyPrinterTurbo',
    description: 'Pipeline automatique complet : Sujet → Script → Visuels HD → Voix-off → Sous-titres → Export MP4.',
  },
  {
    id: 'dir-wf-wangp',
    name: 'Wan2GP (Vidéo GPU-Poor Local)',
    categoryId: 'workflows-auto',
    categoryLabel: 'Workflows & Automatisation',
    type: 'Workflow',
    url: 'http://127.0.0.1:7860',
    docUrl: 'https://github.com/deepbeepmeep/Wan2GP',
    description: 'Génération vidéo IA locale optimisée pour cartes graphiques grand public.',
  },

  // 3. Agents IA
  {
    id: 'cat-agent-browser-use',
    name: 'Browser-Use Agent',
    categoryId: 'agents-ia',
    categoryLabel: 'Agents IA',
    type: 'Agent',
    url: 'https://github.com/browser-use/browser-use',
    docUrl: 'https://github.com/browser-use/browser-use',
    description: 'Agent autonome capable de naviguer et d’exécuter des actions sur le web.',
  },
  {
    id: 'cat-agent-crewai',
    name: 'CrewAI Multi-Agent',
    categoryId: 'agents-ia',
    categoryLabel: 'Agents IA',
    type: 'Agent',
    url: 'https://github.com/crewAIInc/crewAI',
    docUrl: 'https://github.com/crewAIInc/crewAI',
    description: 'Orchestration d’équipes d’agents IA collaboratifs par rôles.',
  },
  {
    id: 'cat-agent-autogen',
    name: 'Microsoft AutoGen',
    categoryId: 'agents-ia',
    categoryLabel: 'Agents IA',
    type: 'Agent',
    url: 'https://github.com/microsoft/autogen',
    docUrl: 'https://github.com/microsoft/autogen',
    description: 'Framework multi-agents conversationnels avec exécution de code.',
  },
  {
    id: 'cat-agent-langgraph',
    name: 'LangGraph Agent Runtime',
    categoryId: 'agents-ia',
    categoryLabel: 'Agents IA',
    type: 'Agent',
    url: 'https://github.com/langchain-ai/langgraph',
    docUrl: 'https://github.com/langchain-ai/langgraph',
    description: 'Moteur de graphes d’agents avec mémoire d’état et validation.',
  },
  {
    id: 'cat-agent-openmanus',
    name: 'OpenManus Autonomous Agent',
    categoryId: 'agents-ia',
    categoryLabel: 'Agents IA',
    type: 'Agent',
    url: 'https://github.com/FoundationAgents/OpenManus',
    docUrl: 'https://github.com/FoundationAgents/OpenManus',
    description: 'Agent généraliste autonome orienté exécution locale.',
  },
  {
    id: 'dir-ag-vimax',
    name: 'HKUDS / ViMax Multi-Agent Video Director',
    categoryId: 'agents-ia',
    categoryLabel: 'Agents IA',
    type: 'Agent',
    url: 'https://github.com/HKUDS/ViMax',
    docUrl: 'https://github.com/HKUDS/ViMax',
    description: 'Équipe IA Réalisateur + Scénariste + Producteur transformant une idée en film multi-plans.',
  },
  {
    id: 'cat-agent-rea',
    name: 'REA (morluto/rea)',
    categoryId: 'agents-ia',
    categoryLabel: 'Agents IA',
    type: 'Agent',
    url: 'https://github.com/morluto/rea',
    docUrl: 'https://github.com/morluto/rea',
    description: 'Agent d’analyse, automatisation et orchestration de tâches locales & IA.',
  },

  // 4. Apps Studio & Vidéo
  {
    id: 'cat-app-remotion',
    name: 'Remotion Video Engine',
    categoryId: 'apps-studio',
    categoryLabel: 'Apps Studio & Vidéo',
    type: 'App',
    url: 'http://127.0.0.1:3000',
    docUrl: 'https://github.com/remotion-dev/remotion',
    description: 'Rendu vidéo programmatique en React et motion design.',
  },
  {
    id: 'cat-app-hyperframes',
    name: 'HyperFrames HTML-to-Video',
    categoryId: 'apps-studio',
    categoryLabel: 'Apps Studio & Vidéo',
    type: 'App',
    url: 'https://github.com/heygen-com/hyperframes',
    docUrl: 'https://github.com/heygen-com/hyperframes',
    description: 'Conversion déterministe de scènes HTML/CSS en vidéo HD.',
  },
  {
    id: 'cat-app-obs',
    name: 'OBS Studio WebSocket',
    categoryId: 'apps-studio',
    categoryLabel: 'Apps Studio & Vidéo',
    type: 'App',
    url: 'http://127.0.0.1:4455',
    docUrl: 'https://github.com/obsproject/obs-studio',
    description: 'Contrôle du streaming, des scènes et de l’enregistrement vidéo.',
  },
  {
    id: 'cat-app-ollama',
    name: 'Ollama Local LLM',
    categoryId: 'apps-studio',
    categoryLabel: 'Apps Studio & Vidéo',
    type: 'App',
    url: 'http://127.0.0.1:11434',
    docUrl: 'https://github.com/ollama/ollama',
    description: 'Exécution locale de modèles LLM sans quota cloud.',
  },
  {
    id: 'cat-app-ffmpeg',
    name: 'FFmpeg Video Render Engine',
    categoryId: 'apps-studio',
    categoryLabel: 'Apps Studio & Vidéo',
    type: 'App',
    url: 'https://ffmpeg.org',
    docUrl: 'https://ffmpeg.org',
    description: 'Moteur de rendu, découpe, filtres et encodage vidéo MP4 9:16 / 16:9.',
  },
  {
    id: 'cat-app-ffmpeg-builds',
    name: 'FFmpeg Builds (Windows / Linux)',
    categoryId: 'apps-studio',
    categoryLabel: 'Apps Studio & Vidéo',
    type: 'App',
    url: 'https://github.com/FFmpeg-Builds/FFmpeg-Builds',
    docUrl: 'https://github.com/FFmpeg-Builds/FFmpeg-Builds',
    description: 'Compilations FFmpeg & ffprobe prêtes à l’emploi (H.264, H.265, NVENC, AAC) pour le montage vidéo.',
  },
  {
    id: 'cat-app-ffbuilds',
    name: 'ffbuilds (Organisation FFmpeg)',
    categoryId: 'apps-studio',
    categoryLabel: 'Apps Studio & Vidéo',
    type: 'App',
    url: 'https://github.com/ffbuilds',
    docUrl: 'https://github.com/ffbuilds',
    description: 'Dépôts et scripts de builds FFmpeg statiques pour encodage audio/vidéo haute performance.',
  },
  {
    id: 'dir-app-bionic',
    name: 'BionicGPT (App RAG Local Entreprise)',
    categoryId: 'apps-studio',
    categoryLabel: 'Apps Studio & Vidéo',
    type: 'App',
    url: 'http://127.0.0.1:8000',
    docUrl: 'https://github.com/bionic-gpt/bionic-gpt',
    description: 'Assistants privés sur vos PDF, Word et bases internes en 100 % local OpenAI-compatible.',
  },

  // 5. Messagerie & Réseaux
  {
    id: 'cat-msg-evolution',
    name: 'Evolution API (WhatsApp)',
    categoryId: 'messagerie-reseaux',
    categoryLabel: 'Messagerie & Réseaux',
    type: 'App',
    url: 'http://127.0.0.1:8080',
    docUrl: 'https://github.com/EvolutionAPI/evolution-api',
    description: 'Passerelle API WhatsApp complète pour bots et notifications.',
  },
  {
    id: 'cat-msg-telegram',
    name: 'Telegram Bot API',
    categoryId: 'messagerie-reseaux',
    categoryLabel: 'Messagerie & Réseaux',
    type: 'API',
    url: 'https://api.telegram.org',
    docUrl: 'https://core.telegram.org/bots/api',
    envKey: 'TELEGRAM_BOT_TOKEN',
    description: 'Contrôle à distance et envoi de médias via bot Telegram.',
  },
  ...MEDIA_WA_MAPS_API_LINKS.map((m) => ({
    id: m.id,
    name: m.name,
    categoryId: 'messagerie-reseaux' as const,
    categoryLabel: 'Messagerie & Réseaux',
    type: 'API' as const,
    url: m.endpoint,
    docUrl: m.docsUrl,
    envKey: m.envKey,
    description: m.description,
  })),

  // 6. APIs Médias & Voix
  {
    id: 'cat-media-pexels',
    name: 'Pexels Video & Photo API',
    categoryId: 'apis-medias-voix',
    categoryLabel: 'APIs Médias & Voix',
    type: 'API',
    url: 'https://api.pexels.com/v1',
    docUrl: 'https://www.pexels.com/api/',
    envKey: 'PEXELS_API_KEY',
    description: 'Recherche et téléchargement automatique de vidéos B-Roll HD.',
  },
  {
    id: 'cat-media-elevenlabs',
    name: 'ElevenLabs Voice API',
    categoryId: 'apis-medias-voix',
    categoryLabel: 'APIs Médias & Voix',
    type: 'API',
    url: 'https://api.elevenlabs.io/v1',
    docUrl: 'https://elevenlabs.io/docs/api-reference',
    envKey: 'ELEVENLABS_API_KEY',
    description: 'Génération de voix-off réalistes et clonage vocal multilingue.',
  },

  // 7. Export & Stockage
  {
    id: 'cat-export-github',
    name: 'GitHub Repository Sync',
    categoryId: 'export-stockage',
    categoryLabel: 'Export & Stockage',
    type: 'API',
    url: 'https://api.github.com',
    docUrl: 'https://docs.github.com/en/rest',
    envKey: 'GITHUB_TOKEN',
    description: 'Synchronisation directe des skills, workflows et code source.',
  },
  {
    id: 'cat-export-electron',
    name: 'Electron (Packaging Desktop .EXE)',
    categoryId: 'export-stockage',
    categoryLabel: 'Export & Stockage',
    type: 'App',
    url: 'https://github.com/electron/electron',
    docUrl: 'https://github.com/electron/electron',
    description: 'Empaquetage Windows Desktop natif (.exe installateur NSIS & Portable) pour HIDERN V1.',
  },
  {
    id: 'cat-export-capacitor',
    name: 'Capacitor (Packaging Android .APK)',
    categoryId: 'export-stockage',
    categoryLabel: 'Export & Stockage',
    type: 'App',
    url: 'https://github.com/ionic-team/capacitor',
    docUrl: 'https://github.com/ionic-team/capacitor',
    description: 'Pont mobile natif Ionic Capacitor pour compiler et déployer votre application Android (.apk).',
  },

  // Preserved Specialized API Directories (Android, Finance, Studio 3D)
  ...ANDROID_PHONE_API_LINKS.map((item) => ({
    id: item.id,
    name: item.name,
    categoryId: 'android' as const,
    categoryLabel: 'Android & Téléphone',
    type: 'API' as const,
    url: item.endpoint.startsWith('http') ? item.endpoint : item.apiConsoleUrl,
    docUrl: item.docsUrl || item.apiConsoleUrl,
    description: item.description,
  })),
  ...FINANCE_TRADING_API_LINKS.map((item) => ({
    id: item.id,
    name: item.name,
    categoryId: 'finance' as const,
    categoryLabel: 'Finance & Trading',
    type: 'API' as const,
    url: item.endpoint.startsWith('http') ? item.endpoint : item.apiConsoleUrl,
    docUrl: item.docsUrl || item.apiConsoleUrl,
    description: item.description,
  })),
  ...STUDIO_3D_API_LINKS.map((item) => ({
    id: item.id,
    name: item.name,
    categoryId: '3d' as const,
    categoryLabel: 'Studio 3D & Spatial',
    type: 'API' as const,
    url: item.endpoint.startsWith('http') ? item.endpoint : item.apiConsoleUrl,
    docUrl: item.docsUrl || item.apiConsoleUrl,
    description: item.description,
  })),
];

// Preserved legacy exports for backward compatibility
export const WORKFLOWS_DIRECTORY_LINKS = OFFICIAL_TOTAL_CATALOG.filter((c) => c.categoryId === 'workflows-auto');
export const SKILLS_DIRECTORY_LINKS = OFFICIAL_TOTAL_CATALOG.filter((c) => c.categoryId === 'skills-ia');
export const AGENTS_APPS_DIRECTORY_LINKS = OFFICIAL_TOTAL_CATALOG.filter(
  (c) => c.categoryId === 'agents-ia' || c.categoryId === 'apps-studio',
);

type ConnectorMode = 'api' | 'workflow' | 'skill' | 'agent' | 'app';

interface ConnectedAppItem {
  id: string;
  name: string;
  category: string;
  url: string;
  port?: string;
  description: string;
}

interface PingResultState {
  statusBadge: TotalStatusBadge;
  latencyMs?: number;
  httpStatus?: number;
  message: string;
}

const isAllowedConnectorUrl = (raw: string): boolean => {
  try {
    const parsed = new URL(raw.trim());
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:' && (host === '127.0.0.1' || host === 'localhost')) return true;
    return false;
  } catch {
    return false;
  }
};

const getTypeBadgeClasses = (type: TotalItemType): string => {
  switch (type) {
    case 'API':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/35';
    case 'Workflow':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
    case 'Skill':
      return 'bg-purple-500/15 text-purple-300 border-purple-500/35';
    case 'Agent':
      return 'bg-[#E11D64]/20 text-rose-200 border-[#E11D64]/45';
    case 'App':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  }
};

const getStatusBadgeClasses = (status: TotalStatusBadge): string => {
  switch (status) {
    case 'Connecté':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45';
    case 'Prêt':
      return 'bg-[#E7C796]/15 text-[#E7C796] border-[#E7C796]/40';
    case 'Clé requise':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/45';
    case 'Hors ligne':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/45';
  }
};

export const UniApiAndSpecializedLinksPanel: React.FC = () => {
  const connectorSectionRef = useRef<HTMLDivElement | null>(null);
  const [connectorMode, setConnectorMode] = useState<ConnectorMode>('api');

  // 1. API UNI state
  const [uniApis, setUniApis] = useState<CustomUniFreeLlmApi[]>([]);
  const [name, setName] = useState('API UNI · Custom Free LLM (OpenAI / Local / Cloud)');
  const [baseUrl, setBaseUrl] = useState('https://api.cerebras.ai/v1/chat/completions');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('llama-3.3-70b');
  const [protocol, setProtocol] = useState<CustomUniFreeLlmApi['protocol']>('openai-compatible');
  const [notes] = useState('Connecteur universel API UNI ajouté dans FreeLLMAPI');

  // 2. Workflow Connector state
  const [wfName, setWfName] = useState('');
  const [wfDesc, setWfDesc] = useState('');
  const [wfWebhookOrPrompt, setWfWebhookOrPrompt] = useState('');
  const [wfInterval, setWfInterval] = useState(6);

  // 3. Skill Connector state
  const [skName, setSkName] = useState('');
  const [skCategory, setSkCategory] = useState('Skills IA');
  const [skDesc, setSkDesc] = useState('');
  const [skPrompt, setSkPrompt] = useState('');

  // 4. Agent Connector state
  const [agName, setAgName] = useState('');
  const [agRole, setAgRole] = useState('');
  const [agScope, setAgScope] = useState<'internal' | 'external'>('internal');
  const [agEndpoint, setAgEndpoint] = useState('');
  const [agPrompt, setAgPrompt] = useState('');

  // 5. Connected Apps state
  const [apps, setApps] = useState<ConnectedAppItem[]>([]);
  const [appName, setAppName] = useState('');
  const [appCategory, setAppCategory] = useState('Apps Studio & Vidéo');
  const [appUrl, setAppUrl] = useState('http://127.0.0.1:8188');
  const [appDesc, setAppDesc] = useState('');

  // Catalog filter, search & live server ping state
  const [activeCategory, setActiveCategory] = useState<TotalCategoryId>('all');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TotalItemType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [envStatus, setEnvStatus] = useState<Record<string, boolean>>({});
  const [pingResults, setPingResults] = useState<Record<string, PingResultState>>({});
  const [pingingId, setPingingId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomUniApis()
      .then((res) => setUniApis(res.apis || []))
      .catch(() => {});
    fetch('/api/integrations/total-apps')
      .then((r) => (r.ok ? r.json() : { apps: [] }))
      .then((d: { apps?: ConnectedAppItem[] }) => setApps(Array.isArray(d.apps) ? d.apps : []))
      .catch(() => {});
    fetch('/api/integrations/total-catalog-status')
      .then((r) => (r.ok ? r.json() : { envStatus: {} }))
      .then((d: { envStatus?: Record<string, boolean> }) => setEnvStatus(d.envStatus || {}))
      .catch(() => {});
  }, []);

  const connectedUrlSet = useMemo(() => {
    const s = new Set<string>();
    for (const a of apps) s.add(a.url.replace(/\/+$/, '').toLowerCase());
    for (const u of uniApis) s.add(u.baseUrl.replace(/\/+$/, '').toLowerCase());
    return s;
  }, [apps, uniApis]);

  const computeStatusBadge = (entry: TotalCatalogEntry): TotalStatusBadge => {
    const ping = pingResults[entry.id];
    if (ping) return ping.statusBadge;
    if (entry.envKey) {
      return envStatus[entry.envKey] ? 'Connecté' : 'Clé requise';
    }
    const normalized = entry.url.replace(/\/+$/, '').toLowerCase();
    if (connectedUrlSet.has(normalized)) return 'Connecté';
    return 'Prêt';
  };

  const handleConnectAndTestEntry = async (entry: TotalCatalogEntry) => {
    // 1. Pre-fill the 5-in-1 Universal Connector in the exact corresponding tab
    if (entry.type === 'API') {
      setConnectorMode('api');
      setName(entry.name);
      setBaseUrl(entry.url);
      setApiKey('');
      setProtocol('custom-json');
    } else if (entry.type === 'Workflow') {
      setConnectorMode('workflow');
      setWfName(entry.name);
      setWfDesc(entry.description);
      setWfWebhookOrPrompt(entry.url);
    } else if (entry.type === 'Skill') {
      setConnectorMode('skill');
      setSkName(entry.name);
      setSkCategory(entry.categoryLabel);
      setSkDesc(entry.description);
      setSkPrompt(`Source officielle du Skill : ${entry.url}\n${entry.description}`);
    } else if (entry.type === 'Agent') {
      setConnectorMode('agent');
      setAgName(entry.name);
      setAgRole(entry.description);
      setAgScope(entry.url.startsWith('http://127.0.0.1') ? 'external' : 'internal');
      setAgEndpoint(entry.url);
      setAgPrompt(`Agent connecté depuis ${entry.url} — ${entry.description}`);
    } else {
      setConnectorMode('app');
      setAppName(entry.name);
      setAppCategory(entry.categoryLabel);
      setAppUrl(entry.url);
      setAppDesc(entry.description);
    }

    setPingingId(entry.id);
    setFeedback(`Connecteur 5-en-1 pré-rempli pour "${entry.name}" — ping HTTP serveur en cours...`);

    try {
      const res = await fetch('/api/integrations/total-ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: entry.id,
          targetUrl: entry.url,
          envKey: entry.envKey || '',
        }),
      });
      const data = (await res.json()) as {
        statusBadge?: TotalStatusBadge;
        latencyMs?: number;
        httpStatus?: number;
        message?: string;
      };
      const badge: TotalStatusBadge = data.statusBadge || 'Hors ligne';
      const msg = data.message || 'Test terminé.';
      setPingResults((prev) => ({
        ...prev,
        [entry.id]: {
          statusBadge: badge,
          latencyMs: data.latencyMs,
          httpStatus: data.httpStatus,
          message: msg,
        },
      }));
      setFeedback(
        `[${entry.type}] ${entry.name} → ${badge} · ${msg} (formulaire Connecteur 5-en-1 prêt ci-dessus)`,
      );
    } catch {
      setPingResults((prev) => ({
        ...prev,
        [entry.id]: {
          statusBadge: 'Hors ligne',
          message: 'Erreur réseau lors du ping serveur.',
        },
      }));
      setFeedback(`Erreur lors du ping serveur pour ${entry.name}.`);
    } finally {
      setPingingId(null);
    }
  };

  const handleAddUniApi = async () => {
    if (!baseUrl.trim()) return;
    if (!isAllowedConnectorUrl(baseUrl)) {
      setFeedback('URL invalide : utilisez http://127.0.0.1:..., http://localhost:... ou https://...');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await saveCustomUniApiItem({
        name,
        baseUrl,
        apiKey,
        model,
        protocol,
        notes,
        enabled: true,
        isPrimaryUni: true,
      });
      setUniApis(res.apis);
      setFeedback(`API UNI "${name}" ajoutée et activée dans HIDERN V1 !`);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Erreur ajout API UNI');
    } finally {
      setSaving(false);
    }
  };

  const handleAddWorkflow = async () => {
    if (!wfName.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: wfName.trim(),
          description: wfDesc.trim() || `Workflow intégré depuis Intégrations Total (${wfName.trim()})`,
          intervalHours: Math.max(1, Number(wfInterval) || 6),
          isActive: true,
          nodes: [
            {
              id: 'trigger-1',
              kind: 'trigger',
              position: { x: 80, y: 120 },
              config: { label: 'Déclencheur', mode: 'manual' },
            },
            {
              id: 'prompt-1',
              kind: 'prompt_ai',
              position: { x: 380, y: 120 },
              config: {
                label: wfName.trim(),
                prompt: wfWebhookOrPrompt.trim() || wfDesc.trim() || 'Exécuter le workflow HIDERN V1',
              },
            },
          ],
          edges: [{ id: 'e-1', source: 'trigger-1', target: 'prompt-1' }],
        }),
      });
      const data = (await res.json()) as { workflow?: { name?: string }; error?: string };
      if (!res.ok) throw new Error(data.error || 'Erreur création workflow');
      setFeedback(`Workflow "${data.workflow?.name || wfName}" ajouté dans 5. Workflows !`);
      setWfName('');
      setWfDesc('');
      setWfWebhookOrPrompt('');
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Erreur ajout workflow');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async () => {
    if (!skName.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: skName.trim(),
          category: skCategory.trim() || 'Skills IA',
          description: skDesc.trim() || `Skill actif HIDERN V1 (${skName.trim()})`,
          promptSnippet: skPrompt.trim() || skDesc.trim() || skName.trim(),
        }),
      });
      const data = (await res.json()) as { skill?: { name?: string }; error?: string };
      if (!res.ok) throw new Error(data.error || 'Erreur création skill');
      setFeedback(`Skill "${data.skill?.name || skName}" activé pour le Super-Agent Copilote !`);
      setSkName('');
      setSkDesc('');
      setSkPrompt('');
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Erreur ajout skill');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAgent = async () => {
    if (!agName.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await createAdminAgentApi({
        name: agName.trim(),
        role: agRole.trim() || 'Agent Spécialisé HIDERN V1',
        provider: 'auto',
        model: 'gemini-2.5-flash',
        systemPrompt:
          agPrompt.trim() ||
          `Tu es l'agent ${agName.trim()} de HIDERN V1 spécialisé dans : ${agRole.trim() || 'exécution de missions'}.`,
        scope: agScope,
        externalType: agScope === 'external' ? 'webhook' : undefined,
        endpointUrl: agScope === 'external' ? agEndpoint.trim() : undefined,
      });
      setFeedback(
        `Agent "${agName.trim()}" (${agScope === 'internal' ? 'Interne' : 'Externe'}) intégré dans HIDERN V1 !`,
      );
      setAgName('');
      setAgRole('');
      setAgEndpoint('');
      setAgPrompt('');
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Erreur ajout agent');
    } finally {
      setSaving(false);
    }
  };

  const handleAddApp = async () => {
    if (!appName.trim() || !appUrl.trim()) return;
    if (!isAllowedConnectorUrl(appUrl)) {
      setFeedback('URL invalide : utilisez http://127.0.0.1:..., http://localhost:... ou https://...');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/integrations/total-apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: appName.trim(),
          category: appCategory.trim(),
          url: appUrl.trim(),
          description: appDesc.trim(),
        }),
      });
      const data = (await res.json()) as { apps?: ConnectedAppItem[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Erreur connexion application');
      if (Array.isArray(data.apps)) setApps(data.apps);
      setFeedback(`Application "${appName.trim()}" connectée dans Intégrations Total !`);
      setAppName('');
      setAppDesc('');
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Erreur connexion app');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteApp = async (id: string) => {
    try {
      const res = await fetch(`/api/integrations/total-apps/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = (await res.json()) as { apps?: ConnectedAppItem[] };
        if (Array.isArray(data.apps)) setApps(data.apps);
      }
    } catch {
      // ignore
    }
  };

  const handleTestUni = async (id?: string) => {
    setTestingId(id || 'primary');
    setFeedback(null);
    try {
      const res = await testCustomUniApiItem(id);
      setFeedback(`Test réussi (${res.apiUsed.name}, ${res.latencyMs}ms) : ${res.reply}`);
    } catch (e) {
      setFeedback(`Test API UNI : ${e instanceof Error ? e.message : 'Vérifiez l’URL ou la clé API'}`);
    } finally {
      setTestingId(null);
    }
  };

  const handleDeleteUni = async (id: string) => {
    try {
      const res = await deleteCustomUniApiItem(id);
      setUniApis(res.apis);
    } catch {
      // ignore
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<TotalCategoryId, number> = {
      all: OFFICIAL_TOTAL_CATALOG.length,
      'skills-ia': 0,
      'workflows-auto': 0,
      'agents-ia': 0,
      'apps-studio': 0,
      'messagerie-reseaux': 0,
      'apis-medias-voix': 0,
      'export-stockage': 0,
      android: 0,
      finance: 0,
      '3d': 0,
    };
    for (const item of OFFICIAL_TOTAL_CATALOG) {
      counts[item.categoryId] += 1;
    }
    return counts;
  }, []);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OFFICIAL_TOTAL_CATALOG.filter((item) => {
      if (activeCategory !== 'all' && item.categoryId !== activeCategory) return false;
      if (typeFilter !== 'ALL' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, typeFilter, searchQuery]);

  const primaryCategories: { id: TotalCategoryId; label: string }[] = [
    { id: 'all', label: `Toutes (${categoryCounts.all})` },
    { id: 'skills-ia', label: `Skills IA (${categoryCounts['skills-ia']})` },
    { id: 'workflows-auto', label: `Workflows & Automatisation (${categoryCounts['workflows-auto']})` },
    { id: 'agents-ia', label: `Agents IA (${categoryCounts['agents-ia']})` },
    { id: 'apps-studio', label: `Apps Studio & Vidéo (${categoryCounts['apps-studio']})` },
    { id: 'messagerie-reseaux', label: `Messagerie & Réseaux (${categoryCounts['messagerie-reseaux']})` },
    { id: 'apis-medias-voix', label: `APIs Médias & Voix (${categoryCounts['apis-medias-voix']})` },
    { id: 'export-stockage', label: `Export & Stockage (${categoryCounts['export-stockage']})` },
    { id: 'android', label: `Android & Téléphone (${categoryCounts.android})` },
    { id: 'finance', label: `Finance & Trading (${categoryCounts.finance})` },
    { id: '3d', label: `Studio 3D & Spatial (${categoryCounts['3d']})` },
  ];

  return (
    <div className="space-y-6">
      {/* 1. CONNECTEUR UNIVERSEL 5-EN-1 : INTEGRATIONS TOTAL (API · WORKFLOWS · SKILLS · AGENTS · APPS) */}
      <div
        ref={connectorSectionRef}
        className="rounded-2xl border border-amber-500/40 bg-[#140F12] p-6 space-y-4 shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-black uppercase text-amber-300 border border-amber-500/40">
              INTÉGRATIONS TOTAL · CONNECTEUR UNIVERSEL 5-EN-1 · HIDERN V1
            </span>
            <h3 className="mt-2 text-lg font-black text-white">
              Intégrer directement : APIs · Workflows · Skills · Agents · Apps
            </h3>
            <p className="text-xs text-[#A896A0] mt-1">
              Ajoutez, pré-remplissez depuis l’annuaire ci-dessous et testez par ping serveur réel vos{' '}
              <strong>APIs</strong>, <strong>Workflows</strong>, <strong>Skills</strong>, <strong>Agents</strong> et{' '}
              <strong>Apps</strong>. URLs autorisées : <code className="text-[#E7C796]">http://127.0.0.1:...</code>,{' '}
              <code className="text-[#E7C796]">http://localhost:...</code> et{' '}
              <code className="text-[#E7C796]">https://...</code> (clés API stockées uniquement côté serveur).
            </p>
          </div>
          {connectorMode === 'api' && (
            <button
              type="button"
              disabled={testingId !== null}
              onClick={() => void handleTestUni()}
              className="rounded-xl bg-[#E11D64] px-4 py-2 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
            >
              {testingId === 'primary' ? 'Test API UNI...' : 'Tester l’API UNI Active'}
            </button>
          )}
        </div>

        {/* 5-in-1 Switcher */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'api', label: '1. Intégrer une API' },
              { id: 'workflow', label: '2. Intégrer un Workflow' },
              { id: 'skill', label: '3. Intégrer un Skill' },
              { id: 'agent', label: '4. Intégrer un Agent' },
              { id: 'app', label: `5. Intégrer une App (${apps.length})` },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setConnectorMode(m.id);
                setFeedback(null);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                connectorMode === m.id
                  ? 'bg-[#E11D64] text-white shadow-md shadow-[#E11D64]/25'
                  : 'border border-white/12 bg-[#0D0B0E] text-[#C8B9C1] hover:border-[#E7C796]/50 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* MODE 1: API UNI */}
        {connectorMode === 'api' && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-white mb-1">Nom de votre API</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  Endpoint URL (https:// ou http://127.0.0.1:...)
                </label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://.../v1/chat/completions"
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-[#E7C796] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1">ID du Modèle (Model ID)</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="llama-3.3-70b / qwen3:8b / deepseek-r1"
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-amber-300 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  Clé API Bearer (transmise &amp; stockée côté serveur uniquement)
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-... ou utiliser les secrets serveur (.env)"
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1">Protocole JSON</label>
                <select
                  value={protocol}
                  onChange={(e) => setProtocol(e.target.value as CustomUniFreeLlmApi['protocol'])}
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
                >
                  <option value="openai-compatible">OpenAI-Compatible (/v1/chat/completions)</option>
                  <option value="ollama-chat">Ollama Chat (/api/chat)</option>
                  <option value="custom-json">Custom REST JSON</option>
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleAddUniApi()}
                  className="w-full rounded-xl bg-[#E11D64] py-2.5 text-xs font-bold text-white shadow hover:bg-[#C81757] cursor-pointer"
                >
                  {saving ? 'Enregistrement...' : '+ Ajouter / Activer cette API'}
                </button>
              </div>
            </div>

            {uniApis.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {uniApis.map((api) => (
                  <div
                    key={api.id}
                    className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white truncate">{api.name}</span>
                        {api.isPrimaryUni && (
                          <span className="rounded bg-[#E7C796]/15 px-2 py-0.5 text-[10px] font-bold text-[#E7C796]">
                            PRIMAIRE
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-[#E7C796] truncate">{api.baseUrl}</div>
                      <div className="text-[10px] text-[#A896A0]">
                        Modèle : <code className="text-amber-200">{api.model}</code> · {api.protocol}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleTestUni(api.id)}
                        className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        Tester
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteUni(api.id)}
                        className="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* MODE 2: WORKFLOW CONNECTOR */}
        {connectorMode === 'workflow' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Nom du Workflow</label>
              <input
                type="text"
                value={wfName}
                onChange={(e) => setWfName(e.target.value)}
                placeholder="Ex : n8n Automation Engine"
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Description / Objectif</label>
              <input
                type="text"
                value={wfDesc}
                onChange={(e) => setWfDesc(e.target.value)}
                placeholder="Ex : Génère 3 vidéos et publie automatiquement"
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white mb-1">
                Endpoint / Webhook / Lien Dépôt
              </label>
              <input
                type="text"
                value={wfWebhookOrPrompt}
                onChange={(e) => setWfWebhookOrPrompt(e.target.value)}
                placeholder="http://127.0.0.1:5678 ou https://github.com/..."
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-[#E7C796] font-mono"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="w-20">
                <label className="block text-xs font-semibold text-white mb-1">Cron (h)</label>
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={wfInterval}
                  onChange={(e) => setWfInterval(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-2.5 py-2 text-xs text-white"
                />
              </div>
              <button
                type="button"
                disabled={saving || !wfName.trim()}
                onClick={() => void handleAddWorkflow()}
                className="flex-1 rounded-xl bg-[#E11D64] py-2.5 px-3 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Ajout...' : '+ Intégrer Workflow'}
              </button>
            </div>
          </div>
        )}

        {/* MODE 3: SKILL CONNECTOR */}
        {connectorMode === 'skill' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Nom du Skill</label>
              <input
                type="text"
                value={skName}
                onChange={(e) => setSkName(e.target.value)}
                placeholder="Ex : Awesome AI Video Agents Skills"
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Catégorie</label>
              <input
                type="text"
                value={skCategory}
                onChange={(e) => setSkCategory(e.target.value)}
                placeholder="Skills IA, Vidéo, Copywriting, n8n..."
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-[#E7C796]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Description courte</label>
              <input
                type="text"
                value={skDesc}
                onChange={(e) => setSkDesc(e.target.value)}
                placeholder="Ex : Skills vidéo Remotion, HyperFrames, FFmpeg"
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                disabled={saving || !skName.trim()}
                onClick={() => void handleAddSkill()}
                className="w-full rounded-xl bg-[#E11D64] py-2.5 px-3 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Activation...' : '+ Intégrer Skill au Copilote'}
              </button>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-xs font-semibold text-white mb-1">
                Instructions Système du Skill (SKILL.md / Lien GitHub)
              </label>
              <textarea
                rows={2}
                value={skPrompt}
                onChange={(e) => setSkPrompt(e.target.value)}
                placeholder="Collez ici les instructions complètes du skill ou le contenu de votre SKILL.md..."
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
        )}

        {/* MODE 4: AGENT CONNECTOR */}
        {connectorMode === 'agent' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Nom de l’Agent</label>
              <input
                type="text"
                value={agName}
                onChange={(e) => setAgName(e.target.value)}
                placeholder="Ex : Browser-Use Agent / CrewAI"
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Rôle / Mission</label>
              <input
                type="text"
                value={agRole}
                onChange={(e) => setAgRole(e.target.value)}
                placeholder="Navigation web autonome, orchestration multi-agents..."
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Type d’Agent</label>
              <select
                value={agScope}
                onChange={(e) => setAgScope(e.target.value as 'internal' | 'external')}
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              >
                <option value="internal">Agent Interne (HIDERN V1 Multi-LLM)</option>
                <option value="external">Agent Externe (Webhook n8n / CrewAI / API)</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="button"
                disabled={saving || !agName.trim()}
                onClick={() => void handleAddAgent()}
                className="w-full rounded-xl bg-[#E11D64] py-2.5 px-3 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Intégration...' : '+ Intégrer Agent'}
              </button>
            </div>
            {agScope === 'external' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-white mb-1">URL Webhook / Endpoint Agent Externe</label>
                <input
                  type="text"
                  value={agEndpoint}
                  onChange={(e) => setAgEndpoint(e.target.value)}
                  placeholder="https://... ou http://127.0.0.1:5678/webhook/agent"
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-[#E7C796] font-mono"
                />
              </div>
            )}
            <div className={agScope === 'external' ? 'sm:col-span-2' : 'sm:col-span-2 lg:col-span-4'}>
              <label className="block text-xs font-semibold text-white mb-1">Prompt Système de l’Agent</label>
              <input
                type="text"
                value={agPrompt}
                onChange={(e) => setAgPrompt(e.target.value)}
                placeholder="Décrivez le comportement expert et les objectifs de cet agent..."
                className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>
        )}

        {/* MODE 5: APPS CONNECTOR */}
        {connectorMode === 'app' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1">Nom de l’App</label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Ex : Remotion / OBS / Ollama / Evolution API"
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1">Catégorie</label>
                <input
                  type="text"
                  value={appCategory}
                  onChange={(e) => setAppCategory(e.target.value)}
                  placeholder="Apps Studio & Vidéo, Messagerie, Local..."
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-[#E7C796]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white mb-1">
                  URL / Endpoint (http://127.0.0.1:... ou https://...)
                </label>
                <input
                  type="text"
                  value={appUrl}
                  onChange={(e) => setAppUrl(e.target.value)}
                  placeholder="http://127.0.0.1:8188 ou https://..."
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-[#E7C796] font-mono"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  disabled={saving || !appName.trim() || !appUrl.trim()}
                  onClick={() => void handleAddApp()}
                  className="w-full rounded-xl bg-[#E11D64] py-2.5 px-3 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Connexion...' : '+ Connecter cette App'}
                </button>
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <input
                  type="text"
                  value={appDesc}
                  onChange={(e) => setAppDesc(e.target.value)}
                  placeholder="Description rapide de l’usage dans HIDERN V1 (optionnel)..."
                  className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            {apps.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {apps.map((appItem) => (
                  <div
                    key={appItem.id}
                    className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white truncate">{appItem.name}</span>
                        <span className="rounded bg-[#E7C796]/15 px-2 py-0.5 text-[10px] font-bold text-[#E7C796] shrink-0">
                          {appItem.category}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-[#E7C796] truncate">{appItem.url}</div>
                      <div className="text-[10px] text-[#A896A0] truncate">{appItem.description}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={appItem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                      >
                        Ouvrir
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleDeleteApp(appItem.id)}
                        className="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {feedback && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">
            {feedback}
          </div>
        )}
      </div>

      {/* 2. ANNUAIRE OFFICIEL COMPLET : 7 CATÉGORIES + RECHERCHE INSTANTANÉE + PING SERVEUR 1-CLIC */}
      <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5 shadow-xl">
        <div className="flex flex-col gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded-lg border border-[#E7C796]/35 bg-[#E7C796]/10 px-3 py-1 text-[11px] font-bold uppercase text-[#E7C796]">
                ANNUAIRE OFFICIEL INTÉGRATIONS TOTAL · {OFFICIAL_TOTAL_CATALOG.length} CONNECTEURS PRÊTS
              </span>
              <h3 className="mt-2 text-lg font-bold text-white">
                Skills IA · Workflows · Agents · Apps Studio · Messagerie · Médias &amp; Voix · Export
              </h3>
              <p className="text-xs text-[#A896A0] mt-1">
                Cliquez sur <strong>Ouvrir le lien</strong> pour accéder au dépôt officiel/API ou sur{' '}
                <strong>Connecter / Tester</strong> pour pré-remplir le Connecteur 5-en-1 et exécuter un ping HTTP réel côté serveur.
              </p>
            </div>

            {/* Instant Search + Type Filter */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un skill, agent, workflow, app, API..."
                className="flex-1 min-w-[240px] rounded-xl border border-white/15 bg-[#0D0B0E] px-3.5 py-2 text-xs text-white placeholder:text-[#7E6B76] focus:border-[#E11D64] focus:outline-none"
              />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'ALL' | TotalItemType)}
                className="rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs font-semibold text-[#E7C796]"
              >
                <option value="ALL">Tous types</option>
                <option value="Skill">Skill</option>
                <option value="Workflow">Workflow</option>
                <option value="Agent">Agent</option>
                <option value="App">App</option>
                <option value="API">API</option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {primaryCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-[#E11D64] text-white font-bold shadow-md shadow-[#E11D64]/25'
                    : 'bg-[#0D0B0E] text-[#C8B9C1] border border-white/10 hover:border-[#E7C796]/40 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs text-[#A896A0]">
          <span>
            Affichage de <strong className="text-white">{filteredCatalog.length}</strong> intégration
            {filteredCatalog.length > 1 ? 's' : ''}
            {searchQuery.trim() ? ` pour "${searchQuery.trim()}"` : ''}
          </span>
          {(searchQuery || typeFilter !== 'ALL' || activeCategory !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('ALL');
                setActiveCategory('all');
              }}
              className="text-[#E7C796] hover:underline cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          )}
        </div>

        {/* Cards Grid */}
        {filteredCatalog.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-8 text-center text-xs text-[#A896A0]">
            Aucun connecteur trouvé pour cette recherche. Essayez un autre mot-clé ou réinitialisez les filtres.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCatalog.map((item) => {
              const statusBadge = computeStatusBadge(item);
              const ping = pingResults[item.id];
              const isPinging = pingingId === item.id;

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 flex flex-col justify-between gap-3 hover:border-[#E7C796]/35 transition-colors"
                >
                  <div className="space-y-2">
                    {/* Top Meta Row: Category + Type + Status */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${getTypeBadgeClasses(
                            item.type,
                          )}`}
                        >
                          {item.type}
                        </span>
                        <span className="rounded bg-[#1B1418] border border-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#C8B9C1]">
                          {item.categoryLabel}
                        </span>
                      </div>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeClasses(
                          statusBadge,
                        )}`}
                      >
                        {statusBadge}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h4 className="text-sm font-bold text-white leading-snug">{item.name}</h4>
                      <p className="mt-1 text-[11px] text-[#A896A0] leading-relaxed">{item.description}</p>
                    </div>

                    {/* Default Endpoint / Official URL */}
                    <div className="rounded-lg bg-[#140F12] border border-white/10 px-2.5 py-1.5 font-mono text-[10px] text-[#E7C796] truncate">
                      {item.url}
                    </div>

                    {/* Env Key hint or Live Ping Result */}
                    {ping ? (
                      <div className="rounded-lg border border-white/10 bg-[#1B1418] px-2.5 py-1.5 text-[10px] text-[#D8CCD2]">
                        {ping.message}
                      </div>
                    ) : item.envKey ? (
                      <div className="text-[10px] text-[#A896A0]">
                        Variable serveur : <code className="text-amber-300">{item.envKey}</code>
                      </div>
                    ) : null}
                  </div>

                  {/* Action Buttons: Direct GitHub Link, git clone Copy & 1-Click Connect/Test */}
                  <div className="space-y-2 pt-1">
                    {(() => {
                      const targetLink = item.docUrl || item.url;
                      const isGitHub = targetLink.startsWith('https://github.com/');
                      const ghMatch = targetLink.match(/^https:\/\/github\.com\/([^/]+)\/([^/#?]+)/i);
                      const repoName = ghMatch ? ghMatch[2] : null;
                      const cloneCmd = repoName
                        ? `git clone https://github.com/${ghMatch![1]}/${repoName}.git E:\\MARKETING-MASTER\\modules\\video-ai-repos\\${repoName}`
                        : null;

                      return (
                        <>
                          <div className="flex items-center gap-2">
                            <a
                              href={targetLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 text-center rounded-lg border border-white/15 bg-white/8 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-white/15 transition-colors"
                            >
                              {isGitHub ? 'Ouvrir sur GitHub' : 'Ouvrir le lien'}
                            </a>
                            <button
                              type="button"
                              disabled={isPinging}
                              onClick={() => {
                                void handleConnectAndTestEntry(item);
                                connectorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                              }}
                              className="flex-1 rounded-lg bg-[#E11D64] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#C81757] disabled:opacity-60 transition-colors cursor-pointer"
                            >
                              {isPinging ? 'Ping...' : 'Connecter / Tester'}
                            </button>
                          </div>
                          {cloneCmd && (
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(cloneCmd);
                                setFeedback(`Commande copiée : ${cloneCmd}`);
                              }}
                              className="w-full rounded-lg border border-[#E7C796]/25 bg-[#140F12] px-2.5 py-1 text-[10px] font-mono text-[#E7C796] hover:border-[#E7C796]/60 hover:bg-[#1B1418] transition-colors truncate text-left cursor-pointer"
                              title={cloneCmd}
                            >
                              Copier : {cloneCmd}
                            </button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
