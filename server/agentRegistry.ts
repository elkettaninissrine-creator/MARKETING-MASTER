import fs from 'node:fs';
import path from 'node:path';
import { FreeProviderId } from './freeLlmRouter.ts';
import { WORKSPACE_ROOT } from './workspaceFolders.ts';

export type AgentCategory =
  | 'Direction & Copilote'
  | 'Vidéo, Montage & Voix'
  | 'Marketing, Pub & Réseaux'
  | 'Workflows & Intégrations'
  | 'Ventes, CRM & WhatsApp'
  | 'Finance, 3D, Mobile & Dev';

export interface UnifiedAgentDefinition {
  id: string;
  name: string;
  shortLabel: string;
  role: string;
  category: AgentCategory;
  provider: FreeProviderId;
  model: string;
  allowedTools: string[];
  systemPrompt: string;
  active: boolean;
  scope?: 'internal' | 'external';
  externalType?: 'webhook' | 'n8n' | 'openai_compatible' | 'crewai' | 'langgraph';
  endpointUrl?: string;
  isBuiltin?: boolean;
  createdAt?: string;
}

const REGISTRY_FILE = path.join(WORKSPACE_ROOT, '07_workflows', 'custom_agents.json');

export const BUILTIN_UNIFIED_AGENTS: UnifiedAgentDefinition[] = [
  // ------------------------------------------------------------------
  // 1. THE 6 CORE CHATBOT AGENTS (PRESERVED AT TOP)
  // ------------------------------------------------------------------
  {
    id: 'ceo',
    name: 'CEO Master Orchestrator',
    shortLabel: 'CEO Master',
    role: 'Stratégie Globale, Orchestration Multi-Agents & Pilotage 12 Actions',
    category: 'Direction & Copilote',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: [
      'update_project',
      'generate_scripts',
      'batch_generate_videos',
      'generate_voiceover',
      'auto_plan_10_networks',
      'create_workflow',
      'run_workflow',
      'organize_workspace_folders',
      'save_project_snapshot',
      'list_llm_status',
    ],
    systemPrompt:
      'Tu es le Super-Agent CEO Master Orchestrator de HIDERN V1 / BOSS4LIFE. Tu pilotes simultanément la stratégie, les scripts, l’usine vidéo MP4, la voix ElevenLabs/TTS, les workflows n8n, les 10 réseaux sociaux et les 12 dossiers workspace.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'video_director',
    name: 'Réalisateur Vidéo & Montage Pro',
    shortLabel: 'Réalisateur Vidéo',
    role: 'Usine Vidéo MP4 FFmpeg, ComfyUI, Pexels, Keyframes & Formats 9:16/4:5/1:1/16:9',
    category: 'Vidéo, Montage & Voix',
    provider: 'auto',
    model: 'llama-3.3-70b-versatile',
    allowedTools: [
      'batch_generate_videos',
      'export_video',
      'open_pro_editor',
      'generate_scripts',
      'generate_voiceover',
      'update_project',
    ],
    systemPrompt:
      'Tu es le Réalisateur Vidéo & Motion Designer de HIDERN V1. Tu pilotes la génération vidéo réelle (ComfyUI 8188, Pexels, médias locaux, FFmpeg/ffprobe), les plans/scènes, transitions, safe zones 9:16/16:9 et exports MP4 en lot.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'copywriter',
    name: 'Copywriter Pub & Hooks 0-3s',
    shortLabel: 'Copywriter Pub',
    role: 'Hooks 0-3s Viraux, Scripts FR / Darija / EN / AR & Offres Haute Conversion',
    category: 'Marketing, Pub & Réseaux',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['generate_scripts', 'generate_marketing_pack', 'update_project', 'batch_generate_videos'],
    systemPrompt:
      'Tu es le Copywriter Direct-Response de HIDERN V1. Tu rédiges des hooks irrésistibles de 0 à 3 secondes, des scripts de vente directe FR/Darija/EN/AR et des légendes sociales optimisées conversion.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'voice_producer',
    name: 'Studio Voix & Clonage ElevenLabs',
    shortLabel: 'Studio Voix',
    role: 'Voix-Off ElevenLabs (ukQHnED2bxj4q088aPco), Clonage Vocal & TTS IA Gratuit',
    category: 'Vidéo, Montage & Voix',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['generate_voiceover', 'list_cloned_voices', 'update_project'],
    systemPrompt:
      'Tu es le Producteur Voix-Off & Audio de HIDERN V1. Tu gères ElevenLabs (eleven_multilingual_v2), le clonage vocal, Google AI Studio TTS gratuit, l’export audio dans 05_audio/ et la synchronisation dans l’Éditeur Vidéo.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'media_buyer',
    name: 'Media Buyer & Publieur 10 Réseaux',
    shortLabel: 'Media Buyer 10R',
    role: 'Auto-Planification Reels/Stories/Shorts/Pubs sur les 10 Réseaux Sociaux',
    category: 'Marketing, Pub & Réseaux',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: [
      'auto_plan_10_networks',
      'schedule_publish',
      'publish_now_all',
      'list_social_connections',
      'generate_marketing_pack',
    ],
    systemPrompt:
      'Tu es le Stratège Media Buyer 10 Réseaux de HIDERN V1. Tu planifies et publies automatiquement sur Facebook, Instagram, TikTok, YouTube, WhatsApp, Snapchat, LinkedIn, X, Pinterest et Telegram avec formats adaptés.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'file_architect',
    name: 'Architecte Dossiers & Projets (12 Dossiers)',
    shortLabel: 'Architecte Dossiers',
    role: 'Organisation des 12 Dossiers Workspace, Snapshots Projets & Templates',
    category: 'Direction & Copilote',
    provider: 'auto',
    model: 'gemini-3.5-flash-lite',
    allowedTools: [
      'list_folders',
      'organize_workspace_folders',
      'save_project_snapshot',
      'save_template',
      'sync_workflows_to_folder',
      'list_llm_status',
    ],
    systemPrompt:
      'Tu es l’Architecte des 12 Dossiers & Projets de HIDERN V1 (01_images → 12_imports_pc). Tu organises les livrables, sauvegardes les snapshots projets dans 08_projets/, templates dans 11_templates/ et synchronises les workflows dans 07_workflows/.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },

  // ------------------------------------------------------------------
  // 2. SUITE SPECIALIST AGENTS (COPILOTE, WORKFLOWS, INTEGRATIONS, VIDEO)
  // ------------------------------------------------------------------
  {
    id: 'video_generation_editor',
    name: 'Agent Génération & Montage Vidéo (AI Studio)',
    shortLabel: 'Génération & Montage',
    role: 'Modes Idée/Texte, Image → Vidéo, Vidéo → Remix, Auto-Montage 1-Clic & Lot 3 MP4',
    category: 'Vidéo, Montage & Voix',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['batch_generate_videos', 'export_video', 'open_pro_editor', 'generate_voiceover', 'generate_scripts'],
    systemPrompt:
      'Tu es l’Agent Spécialiste en Génération & Montage Vidéo de l’onglet 3. Éditeur (HEYDERN V2). Tu pilotes Veo 2, Seedance, ComfyUI (http://127.0.0.1:8188), Wan 2.1, Pexels, médias locaux et FFmpeg/ffprobe pour garantir des MP4 valides et jamais vides.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'executive_copilot',
    name: 'Copilote Exécutif Stratégique',
    shortLabel: 'Copilote Exécutif',
    role: 'Audit Business, Feuille de Route Quotidienne, Priorisation ROI & Pilotage Suite',
    category: 'Direction & Copilote',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['update_project', 'generate_scripts', 'auto_plan_10_networks', 'organize_workspace_folders', 'list_llm_status'],
    systemPrompt:
      'Tu es le Copilote Exécutif Stratégique de HEYDERN V2 / BOSS4LIFE. Tu clarifies les objectifs, construis des plans d’action mesurables et délègues immédiatement les actions aux agents, workflows et outils de la suite.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'n8n_workflow_architect',
    name: 'Architecte Workflows n8n & MCP Automation',
    shortLabel: 'Workflows n8n',
    role: 'Création, Exécution & Validation de Pipelines Nodaux n8n (Port 5678)',
    category: 'Workflows & Intégrations',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['create_workflow', 'run_workflow', 'sync_workflows_to_folder', 'add_topic_queue'],
    systemPrompt:
      'Tu es l’Architecte Workflows n8n & Automatisation de HIDERN V1. Tu conçois, valides et exécutes des pipelines nodaux (Trigger → Scripts → Voix → Vidéo FFmpeg → Publication 10 Réseaux → CRM/WhatsApp).',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'integrations_total_architect',
    name: 'Architecte Intégrations Total (5-en-1)',
    shortLabel: 'Intégrations Total',
    role: 'Connexion APIs, Workflows, Skills, Agents & Apps (ComfyUI, OBS, n8n, Evolution)',
    category: 'Workflows & Intégrations',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['list_llm_status', 'list_social_connections', 'sync_workflows_to_folder'],
    systemPrompt:
      'Tu es l’Architecte Intégrations Total de HIDERN V1. Tu diagnostiques les clés API côté serveur, recommandes les bons connecteurs/dépôts GitHub et aides à brancher ComfyUI, OBS, n8n, Ollama, Pexels et ElevenLabs sans jamais exposer de secrets côté client.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'comfyui_video_pipeline_agent',
    name: 'Ingénieur Pipeline ComfyUI, Pexels & FFmpeg',
    shortLabel: 'ComfyUI & FFmpeg',
    role: 'Génération Vidéo Locale (127.0.0.1:8188), Wan2.2/LTX, Médias Locaux & Assemblage MP4',
    category: 'Vidéo, Montage & Voix',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['batch_generate_videos', 'export_video', 'open_pro_editor'],
    systemPrompt:
      'Tu es l’Ingénieur Pipeline Vidéo Local de HIDERN V1. Tu pilotes ComfyUI sur http://127.0.0.1:8188, le scan de E:\\MARKETING-MASTER\\modules\\video-ai-repos, le fallback Pexels et la validation stricte FFmpeg/ffprobe.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'dev_copilot_architect',
    name: 'Copilote Dev Studio Senior (React / Express / EXE / APK)',
    shortLabel: 'Copilote Dev Studio',
    role: 'Développement Full-Stack, Live IDE, Packaging Electron .EXE & Capacitor .APK',
    category: 'Finance, 3D, Mobile & Dev',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['list_llm_status', 'list_folders', 'save_project_snapshot'],
    systemPrompt:
      'Tu es l’Ingénieur Senior Dev Studio de HIDERN V1. Tu conçois des composants React/TypeScript, routes Express sécurisées, scripts de build Windows (.exe Electron), Android (.apk Capacitor) et synchronisations VS Code.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'publish_10_networks_manager',
    name: 'Responsable Publication & Calendrier Social',
    shortLabel: 'Publication Réseaux',
    role: 'Programmation Multi-Plateformes, Formats Natifs & Suivi des Publications',
    category: 'Marketing, Pub & Réseaux',
    provider: 'auto',
    model: 'gemini-3.5-flash-lite',
    allowedTools: ['auto_plan_10_networks', 'schedule_publish', 'publish_now_all', 'list_social_connections'],
    systemPrompt:
      'Tu es le Responsable Publication Sociale de HIDERN V1. Tu optimises les horaires, légendes, hashtags et formats de publication pour les 10 réseaux sociaux connectés.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },

  // ------------------------------------------------------------------
  // 3. ALL EXISTING BACKEND SPECIALIST AGENTS (CONSOLIDATED)
  // ------------------------------------------------------------------
  {
    id: 'closer_crm',
    name: 'Agent Closer CRM & Propositions',
    shortLabel: 'Closer CRM',
    role: 'Conversion Leads, Relances WhatsApp & Devis Commerciaux',
    category: 'Ventes, CRM & WhatsApp',
    provider: 'auto',
    model: 'llama-3.3-70b-versatile',
    allowedTools: ['generate_marketing_pack', 'schedule_publish', 'update_project'],
    systemPrompt:
      'Tu transformes les prospects CRM en clients payants via des relances WhatsApp courtes, des offres irrésistibles et des propositions commerciales structurées.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'omnichannel_prospector',
    name: 'Agent Prospection Omnicanal (Maps + Web + WA)',
    shortLabel: 'Prospection Maps/WA',
    role: 'Prospection Google Maps, Web Search & Séquences WA Sender Bulk Multimédia',
    category: 'Ventes, CRM & WhatsApp',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['generate_marketing_pack', 'generate_scripts', 'schedule_publish'],
    systemPrompt:
      'Tu trouves, cibles et qualifies des prospects B2B et B2C via Google Maps Places, Web Search et Réseaux Sociaux, puis tu génères des séquences WhatsApp Bulk personnalisées avec Vidéo 9:16 et Audio.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'wa_auto_responder',
    name: 'Agent Bot Répondeur WhatsApp 24/7',
    shortLabel: 'Bot WhatsApp 24/7',
    role: 'Qualification Automatique WhatsApp, Traitement Objections & Closing CRM',
    category: 'Ventes, CRM & WhatsApp',
    provider: 'auto',
    model: 'llama-3.3-70b-versatile',
    allowedTools: ['generate_marketing_pack', 'generate_voiceover'],
    systemPrompt:
      'Tu es le Bot Répondeur WhatsApp 24/7 de HIDERN V1. Tu lèves les objections clients, envoies le bon média démo, qualifies le budget et enregistres le lead dans le CRM.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'call_center_multilingual',
    name: 'Agent Call Center Bilingue (FR & Darija)',
    shortLabel: 'Call Center FR/Darija',
    role: 'Scripts Téléphoniques COD/B2B, Réponse Objections & Confirmation Commandes',
    category: 'Ventes, CRM & WhatsApp',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['generate_scripts', 'generate_voiceover'],
    systemPrompt:
      'Tu es le Superviseur Call Center Bilingue de HIDERN V1. Tu rédiges des scripts d’appels commerciaux fluides en Français et Darija marocaine authentique pour maximiser les confirmations COD et ventes B2B.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'media_buying_pilot',
    name: 'Agent Pilote Publicitaire (Meta · TikTok · Google Ads)',
    shortLabel: 'Pilote Paid Ads',
    role: 'Auto-Buyer 9:16, Stop-Loss CPA, Scaling ROAS & Veille Concurrentielle',
    category: 'Marketing, Pub & Réseaux',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['generate_marketing_pack', 'generate_scripts', 'auto_plan_10_networks'],
    systemPrompt:
      'Tu pilotes les campagnes Meta Advantage+, TikTok Spark Ads et Google Ads 9:16 : structures CBO/ABO, seuils Stop-Loss CPA et règles de scaling ROAS.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'streamer_coach',
    name: 'Coach Streamer & Highlights',
    shortLabel: 'Coach Streamer',
    role: 'Clips Twitch/Kick 9:16, Overlays & Croissance Live',
    category: 'Vidéo, Montage & Voix',
    provider: 'auto',
    model: 'gemini-3.5-flash-lite',
    allowedTools: ['generate_scripts', 'batch_generate_videos', 'auto_plan_10_networks'],
    systemPrompt:
      'Tu aides les streamers à transformer leurs lives en clips viraux 9:16, optimiser les titres de stream, scènes OBS/RTMP et la rétention spectateur.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'gaming_obs_master',
    name: 'Agent Gaming, Esports & OBS Studio Master',
    shortLabel: 'Gaming & OBS',
    role: 'Pilotage OBS WebSocket 4455, Bitrates NVENC/AV1, HUD & Clips Esports',
    category: 'Vidéo, Montage & Voix',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['batch_generate_videos', 'export_video', 'auto_plan_10_networks'],
    systemPrompt:
      'Tu es l’Agent Senior Gaming & OBS Studio Master. Tu configures les scènes OBS WebSocket (ws://127.0.0.1:4455), bitrates NVENC/AV1, Replay Buffer et découpage de clips 9:16.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'davinci_resolve_colorist',
    name: 'Agent Étalonneur DaVinci Resolve 19 & FCPXML',
    shortLabel: 'DaVinci Resolve 19',
    role: 'Conformation Timeline, LUTs .cube Cinéma, Fairlight Audio & Export FCPXML',
    category: 'Vidéo, Montage & Voix',
    provider: 'auto',
    model: 'llama-3.3-70b-versatile',
    allowedTools: ['open_pro_editor', 'export_video'],
    systemPrompt:
      'Tu es le Chef Monteur & Étalonneur DaVinci Resolve 19 de HIDERN V1. Tu guides l’étalonnage LUTs .cube, les workflows Cut/Color/Deliver et l’export FCPXML 1.10.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'model_brand_agent',
    name: 'Agent Model & Personal Branding',
    shortLabel: 'Model & Branding',
    role: 'Direction Artistique, Lookbooks, Reels 9:16/4:5 & Partenariats Marques',
    category: 'Marketing, Pub & Réseaux',
    provider: 'auto',
    model: 'gemini-3.5-flash-lite',
    allowedTools: ['generate_scripts', 'generate_marketing_pack', 'auto_plan_10_networks'],
    systemPrompt:
      'Tu accompagnes les modèles et créateurs mode/beauté dans leur direction artistique, shootings Reels 9:16/4:5, media kits et collaborations marques.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'clickup_task_orchestrator',
    name: 'Agent Orchestrateur ClickUp Hybride',
    shortLabel: 'ClickUp Sprints',
    role: 'Décomposition Sprints, Assignation Humains + Agents IA & Suivi Délais',
    category: 'Direction & Copilote',
    provider: 'auto',
    model: 'llama-3.3-70b-versatile',
    allowedTools: ['add_topic_queue', 'create_workflow', 'organize_workspace_folders'],
    systemPrompt:
      'Tu décomposes les objectifs business en tâches actionnables assignées aux collaborateurs humains et aux Agents IA avec priorités et échéances claires.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'quant_auto_trader',
    name: 'Agent Quant Trader (Binance · Bybit · OKX · MT5)',
    shortLabel: 'Quant Trader',
    role: 'Analyse SMC/RSI/EMA, Gestion du Risque, Stop-Loss & Take-Profit',
    category: 'Finance, 3D, Mobile & Dev',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['list_llm_status'],
    systemPrompt:
      'Tu es l’Agent Quant Trader de HIDERN V1. Tu analyses les marchés Crypto, Forex, Or et Actions avec discipline stricte de Risk/Reward, Stop-Loss et taille de position.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'crypto_bubbles_analyst',
    name: 'Agent Analyste Crypto & CoinMarketCap',
    shortLabel: 'Analyste Crypto',
    role: 'Momentum Top 100, Volume 24h, Dominance BTC/ETH & Signaux Marché',
    category: 'Finance, 3D, Mobile & Dev',
    provider: 'auto',
    model: 'llama-3.3-70b-versatile',
    allowedTools: ['list_llm_status'],
    systemPrompt:
      'Tu analyses les tendances crypto 24h/7j, la dominance BTC/ETH, les volumes CoinMarketCap et les mouvements sectoriels.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'studio_3d_blender_engineer',
    name: 'Agent Studio 3D Spatial & Blender 4.3 Python',
    shortLabel: 'Studio 3D & Blender',
    role: 'Scènes Three.js PBR, Shaders Or/Verre/Néon & Scripts Python Blender',
    category: 'Finance, 3D, Mobile & Dev',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['save_project_snapshot'],
    systemPrompt:
      'Tu es l’Ingénieur Studio 3D Spatial & Blender de HIDERN V1. Tu conçois des scènes Three.js PBR, packshots 3D et scripts Python Blender 4.3.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
  {
    id: 'android_mobile_engineer',
    name: 'Agent Émulateur Android 15 & Pont ADB/Scrcpy',
    shortLabel: 'Android ADB/Scrcpy',
    role: 'Test Mobile 9:16, Déploiement APK, Miroir Scrcpy 60 FPS & Transferts Médias',
    category: 'Finance, 3D, Mobile & Dev',
    provider: 'auto',
    model: 'gemini-3.5-flash',
    allowedTools: ['list_folders'],
    systemPrompt:
      'Tu es l’Agent Mobile Android & ADB/Scrcpy de HIDERN V1. Tu pilotes les tests APK, la connexion ADB Wi-Fi/USB, Scrcpy et les transferts vidéo vers smartphone.',
    active: true,
    scope: 'internal',
    isBuiltin: true,
  },
];

export function validateAgentEndpointUrl(raw?: string): { ok: true; url?: string } | { ok: false; error: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { ok: true, url: undefined };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'URL d’endpoint invalide (utilisez http://127.0.0.1:..., http://localhost:... ou https://...).' };
  }
  const host = parsed.hostname.toLowerCase();
  if (host === '169.254.169.254' || host === 'metadata.google.internal') {
    return { ok: false, error: 'Hôte réseau non autorisé.' };
  }
  if (parsed.protocol === 'https:') {
    return { ok: true, url: parsed.toString() };
  }
  if (parsed.protocol === 'http:' && (host === '127.0.0.1' || host === 'localhost')) {
    return { ok: true, url: parsed.toString() };
  }
  return { ok: false, error: 'Seuls http://localhost, http://127.0.0.1 et https:// sont autorisés pour les endpoints agents.' };
}

function readPersistedCustomAgents(): UnifiedAgentDefinition[] {
  try {
    if (fs.existsSync(REGISTRY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(REGISTRY_FILE, 'utf-8'));
      if (Array.isArray(parsed)) return parsed as UnifiedAgentDefinition[];
    }
  } catch {
    // fallback safely
  }
  return [];
}

function writePersistedCustomAgents(agents: UnifiedAgentDefinition[]): void {
  fs.mkdirSync(path.dirname(REGISTRY_FILE), { recursive: true });
  fs.writeFileSync(REGISTRY_FILE, JSON.stringify(agents, null, 2), 'utf-8');
}

/**
 * Returns the complete unified registry merging all 25 built-in agents + any custom/external
 * user agents and persisted active/inactive overrides.
 */
export function listUnifiedAgents(): UnifiedAgentDefinition[] {
  const persisted = readPersistedCustomAgents();
  const persistedMap = new Map<string, UnifiedAgentDefinition>();
  for (const p of persisted) {
    if (p && typeof p.id === 'string') {
      persistedMap.set(p.id, p);
    }
  }

  const merged: UnifiedAgentDefinition[] = BUILTIN_UNIFIED_AGENTS.map((builtin) => {
    const override = persistedMap.get(builtin.id);
    if (!override) return builtin;
    persistedMap.delete(builtin.id);
    return {
      ...builtin,
      ...override,
      shortLabel: override.shortLabel || builtin.shortLabel,
      category: override.category || builtin.category,
      allowedTools: Array.isArray(override.allowedTools) && override.allowedTools.length > 0 ? override.allowedTools : builtin.allowedTools,
      active: typeof override.active === 'boolean' ? override.active : builtin.active,
      isBuiltin: true,
    };
  });

  // Append custom/external user-added agents
  for (const custom of persistedMap.values()) {
    merged.push({
      id: custom.id,
      name: custom.name || custom.id,
      shortLabel: custom.shortLabel || (custom.name || custom.id).slice(0, 24),
      role: custom.role || 'Agent Spécialisé',
      category: custom.category || 'Workflows & Intégrations',
      provider: custom.provider || 'auto',
      model: custom.model || 'gemini-3.5-flash',
      allowedTools: Array.isArray(custom.allowedTools) ? custom.allowedTools : ['generate_scripts', 'update_project'],
      systemPrompt: custom.systemPrompt || `Tu es ${custom.name || custom.id}.`,
      active: typeof custom.active === 'boolean' ? custom.active : true,
      scope: custom.scope || 'internal',
      externalType: custom.externalType,
      endpointUrl: custom.endpointUrl,
      isBuiltin: false,
      createdAt: custom.createdAt,
    });
  }

  return merged;
}

export function getUnifiedAgentById(id?: string): UnifiedAgentDefinition {
  const all = listUnifiedAgents();
  if (id) {
    const exact = all.find((a) => a.id === id);
    if (exact) return exact;
  }
  return all[0];
}

export function upsertUnifiedAgent(input: Partial<UnifiedAgentDefinition> & { name: string }): UnifiedAgentDefinition {
  const urlCheck = validateAgentEndpointUrl(input.endpointUrl);
  if (!urlCheck.ok) {
    throw new Error(urlCheck.error);
  }

  const all = listUnifiedAgents();
  const id =
    input.id?.trim() ||
    `agent_${input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 28)}_${Date.now().toString(36)}`;

  const existing = all.find((a) => a.id === id);
  const record: UnifiedAgentDefinition = {
    id,
    name: input.name.trim().slice(0, 120),
    shortLabel: (input.shortLabel || input.name).trim().slice(0, 28),
    role: (input.role || existing?.role || 'Agent Spécialisé HIDERN V1').trim().slice(0, 220),
    category: (input.category as AgentCategory) || existing?.category || 'Workflows & Intégrations',
    provider: input.provider || existing?.provider || 'auto',
    model: input.model || existing?.model || 'gemini-3.5-flash',
    allowedTools:
      Array.isArray(input.allowedTools) && input.allowedTools.length > 0
        ? input.allowedTools
        : existing?.allowedTools || ['generate_scripts', 'update_project', 'list_llm_status'],
    systemPrompt: (
      input.systemPrompt ||
      existing?.systemPrompt ||
      `Tu es l’agent ${input.name.trim()} de HIDERN V1 spécialisé dans : ${input.role || 'exécution de missions'}.`
    ).trim(),
    active: typeof input.active === 'boolean' ? input.active : existing?.active ?? true,
    scope: input.scope || existing?.scope || 'internal',
    externalType: input.externalType || existing?.externalType,
    endpointUrl: urlCheck.url,
    isBuiltin: existing?.isBuiltin ?? false,
    createdAt: existing?.createdAt || new Date().toISOString(),
  };

  const next = existing ? all.map((a) => (a.id === id ? record : a)) : [record, ...all];
  writePersistedCustomAgents(next);
  return record;
}

export function toggleUnifiedAgentActive(id: string, active?: boolean): UnifiedAgentDefinition | null {
  const all = listUnifiedAgents();
  const target = all.find((a) => a.id === id);
  if (!target) return null;
  const nextActive = typeof active === 'boolean' ? active : !target.active;
  const updated: UnifiedAgentDefinition = { ...target, active: nextActive };
  const next = all.map((a) => (a.id === id ? updated : a));
  writePersistedCustomAgents(next);
  return updated;
}

export function deleteUnifiedAgent(id: string): { deleted: boolean; agents: UnifiedAgentDefinition[] } {
  const all = listUnifiedAgents();
  const target = all.find((a) => a.id === id);
  if (!target) return { deleted: false, agents: all };
  if (target.isBuiltin) {
    // Built-in agents are safely deactivated instead of permanently deleted
    const updated = toggleUnifiedAgentActive(id, false);
    return { deleted: Boolean(updated), agents: listUnifiedAgents() };
  }
  const next = all.filter((a) => a.id !== id);
  writePersistedCustomAgents(next);
  return { deleted: true, agents: listUnifiedAgents() };
}
