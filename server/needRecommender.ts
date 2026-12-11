export type NeedResourceType = 'agent' | 'skill' | 'api' | 'workflow';

export interface QuickAgentPreset {
  name: string;
  role: string;
  provider: string;
  model: string;
  systemPrompt: string;
}

export interface NeedResourceBlueprint {
  id: string;
  type: NeedResourceType;
  domain: 'video' | 'trading' | 'social' | 'whatsapp-crm' | 'dev-workflow' | 'streaming-mobile';
  name: string;
  reason: string;
  url: string;
  envVar?: string;
  cloneCmd?: string;
  keywords: string[];
  quickAgentPreset?: QuickAgentPreset;
}

export interface RecommendedResource {
  id: string;
  type: NeedResourceType;
  domain: NeedResourceBlueprint['domain'];
  name: string;
  reason: string;
  url: string;
  envVar?: string;
  cloneCmd?: string;
  status: 'active' | 'missing' | 'recommended';
  quickAgentPreset?: QuickAgentPreset;
}

export const RECOMMENDED_ECOSYSTEM_BLUEPRINTS: NeedResourceBlueprint[] = [
  // === VIDÉO IA & PRODUCTION ===
  {
    id: 'rec-agent-vimax',
    type: 'agent',
    domain: 'video',
    name: 'HKUDS / ViMax (Agent Réalisateur Multi-Plans)',
    reason: 'Orchestre Scénariste, Réalisateur et Producteur pour transformer une idée en vidéo multi-plans cohérente.',
    url: 'https://github.com/HKUDS/ViMax',
    cloneCmd: 'git clone https://github.com/HKUDS/ViMax.git E:\\HIDERN\\modules\\ViMax',
    keywords: ['video', 'vidéo', 'film', 'realisateur', 'réalisateur', 'reel', 'short', 'cinema', 'cinéma', 'storyboard', 'script', 'pub', 'publicite', 'ugc'],
    quickAgentPreset: {
      name: 'Agent ViMax Réalisateur Multi-Plans',
      role: 'Découpage cinématique, storyboard 5 scènes et cohérence visuelle',
      provider: 'auto',
      model: 'gemini-2.5-flash',
      systemPrompt: 'Tu es l’Agent ViMax Réalisateur Multi-Plans de HIDERN V1. Tu transformes toute idée en découpage technique précis (plans, mouvements caméra, transitions, lumière, voix-off et prompts vidéo IA).',
    },
  },
  {
    id: 'rec-wf-comfyui',
    type: 'workflow',
    domain: 'video',
    name: 'Comfy-Org / ComfyUI + Wan 2.2 (Port 8188)',
    reason: 'Moteur local gratuit Text-to-Video & Image-to-Video connecté au Studio HIDERN V1 sur le port 8188.',
    url: 'https://github.com/Comfy-Org/ComfyUI',
    envVar: 'COMFYUI_URL',
    cloneCmd: 'git clone https://github.com/Comfy-Org/ComfyUI.git E:\\HIDERN\\modules\\ComfyUI',
    keywords: ['video', 'vidéo', 'comfyui', 'wan', 'image to video', 'text to video', 'veo', 'seedance', 'ltx', 'generer video', 'générer vidéo', 'gpu', 'local'],
  },
  {
    id: 'rec-skill-seedance',
    type: 'skill',
    domain: 'video',
    name: 'Seedance 2.0 Prompt & Motion Library',
    reason: 'Recettes prêtes à l’emploi pour des mouvements fluides de caméra et transitions cinématiques IA.',
    url: 'https://github.com/gracech0322-cmd/seedance-2-prompt-library',
    cloneCmd: 'git clone https://github.com/gracech0322-cmd/seedance-2-prompt-library.git E:\\HIDERN\\skills\\seedance-2-prompt-library',
    keywords: ['seedance', 'veo', 'video', 'vidéo', 'mouvement', 'camera', 'caméra', 'prompt', 'cinematique', 'cinématique', 'reel'],
  },
  {
    id: 'rec-wf-moneyprinter',
    type: 'workflow',
    domain: 'video',
    name: 'harry0703 / MoneyPrinterTurbo (Usine Shorts Auto)',
    reason: 'Pipeline complet Sujet → Script → Visuels HD → Voix-Off → Sous-titres → Export MP4 9:16.',
    url: 'https://github.com/harry0703/MoneyPrinterTurbo',
    cloneCmd: 'git clone https://github.com/harry0703/MoneyPrinterTurbo.git E:\\HIDERN\\modules\\MoneyPrinterTurbo',
    keywords: ['shorts', 'reels', 'tiktok', 'automatique', 'usine', 'lot', 'batch', 'sous-titres', 'mp4', 'youtube'],
  },
  {
    id: 'rec-wf-remotion',
    type: 'workflow',
    domain: 'video',
    name: 'remotion-dev / remotion (Rendu React 1080p/4K)',
    reason: 'Rendu vidéo programmatique en React/TypeScript pour titres animés, motion design et export sans filigrane.',
    url: 'https://github.com/remotion-dev/remotion',
    cloneCmd: 'git clone https://github.com/remotion-dev/remotion.git E:\\HIDERN\\modules\\remotion',
    keywords: ['remotion', 'montage', 'motion', 'animation', '4k', '1080p', 'export', 'titre', 'editeur', 'éditeur'],
  },
  {
    id: 'rec-api-luma',
    type: 'api',
    domain: 'video',
    name: 'Luma Dream Machine API (LUMA_API_KEY)',
    reason: 'Génération vidéo Cloud haute fluidité Text/Image-to-Video sans carte GPU locale.',
    url: 'https://lumalabs.ai/dream-machine/api/keys',
    envVar: 'LUMA_API_KEY',
    keywords: ['luma', 'ray', 'cloud video', 'video ia', 'vidéo ia', 'runway', 'kling', 'veo'],
  },
  {
    id: 'rec-api-elevenlabs',
    type: 'api',
    domain: 'video',
    name: 'ElevenLabs Voice & Cloning (ELEVENLABS_API_KEY)',
    reason: 'Clonage vocal instantané et voix-off réalistes multilingues (FR, Darija, EN, AR).',
    url: 'https://elevenlabs.io/app/settings/api-keys',
    envVar: 'ELEVENLABS_API_KEY',
    keywords: ['voix', 'voice', 'audio', 'podcast', 'tts', 'clonage', 'elevenlabs', 'narration', 'darija'],
  },

  // === TRADING & FINANCE ===
  {
    id: 'rec-agent-quant',
    type: 'agent',
    domain: 'trading',
    name: 'Agent Quant Trader & Risk Manager (SMC / Crypto / Forex)',
    reason: 'Analyse Order Blocks SMC, EMA, RSI, calcul de taille de position et alertes Stop-Loss / Take-Profit.',
    url: 'https://www.bybit.com/app/user/api-management',
    envVar: 'BYBIT_API_KEY',
    keywords: ['trading', 'trade', 'crypto', 'bitcoin', 'btc', 'eth', 'forex', 'bourse', 'binance', 'bybit', 'okx', 'kucoin', 'finance', 'actions', 'or', 'gold'],
    quickAgentPreset: {
      name: 'Agent Quant Trader Multi-Exchanges',
      role: 'Scanner setups SMC, gestion du risque et signaux Binance/Bybit/OKX/Forex',
      provider: 'auto',
      model: 'gemini-2.5-flash',
      systemPrompt: 'Tu es l’Agent Quant Trader de HIDERN V1. Tu analyses les marchés Crypto, Forex et Actions (SMC, EMA 20/50, RSI, Risk/Reward >= 1:2.2) avec gestion stricte du risque.',
    },
  },
  {
    id: 'rec-api-binance',
    type: 'api',
    domain: 'trading',
    name: 'Binance Exchange API (BINANCE_API_KEY)',
    reason: 'Connexion Spot/Futures Binance pour suivi portefeuille et signaux temps réel.',
    url: 'https://www.binance.com/en/my/settings/api-management',
    envVar: 'BINANCE_API_KEY',
    keywords: ['binance', 'crypto', 'trading', 'spot', 'futures', 'btc'],
  },
  {
    id: 'rec-api-bybit',
    type: 'api',
    domain: 'trading',
    name: 'Bybit Unified v5 API (BYBIT_API_KEY)',
    reason: 'Exécution et analyse perpétuels / spot sur Bybit v5.',
    url: 'https://www.bybit.com/app/user/api-management',
    envVar: 'BYBIT_API_KEY',
    keywords: ['bybit', 'crypto', 'trading', 'perpetuals', 'futures'],
  },
  {
    id: 'rec-api-okx',
    type: 'api',
    domain: 'trading',
    name: 'OKX v5 API (OKX_API_KEY)',
    reason: 'Connecteur exchange OKX Spot & Derivatives.',
    url: 'https://www.okx.com/account/my-api',
    envVar: 'OKX_API_KEY',
    keywords: ['okx', 'crypto', 'trading', 'exchange'],
  },
  {
    id: 'rec-api-cmc',
    type: 'api',
    domain: 'trading',
    name: 'CoinMarketCap Pro (COINMARKETCAP_API_KEY)',
    reason: 'Classement crypto, dominance BTC et données Crypto Bubbles temps réel.',
    url: 'https://pro.coinmarketcap.com/account',
    envVar: 'COINMARKETCAP_API_KEY',
    keywords: ['coinmarketcap', 'cmc', 'bubbles', 'altcoin', 'crypto', 'dominance'],
  },
  {
    id: 'rec-api-alphavantage',
    type: 'api',
    domain: 'trading',
    name: 'Alpha Vantage Bourse & Forex (ALPHA_VANTAGE_API_KEY)',
    reason: 'Flux gratuit Actions, Or (XAU/USD), Indices et Forex.',
    url: 'https://www.alphavantage.co/support/#api-key',
    envVar: 'ALPHA_VANTAGE_API_KEY',
    keywords: ['forex', 'bourse', 'actions', 'stocks', 'or', 'xau', 'alpha vantage', 'polygon'],
  },

  // === RÉSEAUX SOCIAUX, COPYWRITING & MEDIA BUYING ===
  {
    id: 'rec-skill-marketing',
    type: 'skill',
    domain: 'social',
    name: 'MarketingSkills (CRO, Hooks, Paid Ads & SEO)',
    reason: 'Frameworks de conversion éprouvés pour accroches virales, pages de vente et Media Buying.',
    url: 'https://github.com/coreyhaines31/marketingskills',
    cloneCmd: 'git clone https://github.com/coreyhaines31/marketingskills.git E:\\HIDERN\\skills\\marketingskills',
    keywords: ['marketing', 'ads', 'pub', 'publicite', 'publicité', 'hook', 'copywriting', 'cro', 'seo', 'roas', 'cpa', 'meta', 'conversion', 'vente', 'e-commerce', 'cod'],
  },
  {
    id: 'rec-api-meta',
    type: 'api',
    domain: 'social',
    name: 'Meta Graph & Ads API (FACEBOOK / INSTAGRAM / META_ADS)',
    reason: 'Publication directe Reels/Stories Facebook & Instagram + pilotage campagnes Meta Ads.',
    url: 'https://developers.facebook.com/apps/',
    envVar: 'INSTAGRAM_ACCESS_TOKEN',
    keywords: ['facebook', 'instagram', 'meta', 'reels', 'stories', 'media buying', 'pub', 'publier', 'reseaux', 'réseaux'],
  },
  {
    id: 'rec-api-tiktok',
    type: 'api',
    domain: 'social',
    name: 'TikTok Developers & Spark Ads (TIKTOK_ACCESS_TOKEN)',
    reason: 'Publication directe TikTok 9:16 et campagnes Spark Ads.',
    url: 'https://developers.tiktok.com/apps/',
    envVar: 'TIKTOK_ACCESS_TOKEN',
    keywords: ['tiktok', 'spark ads', 'viral', 'publier', 'short', '9:16'],
  },
  {
    id: 'rec-api-youtube',
    type: 'api',
    domain: 'social',
    name: 'YouTube Data API v3 (YOUTUBE_ACCESS_TOKEN)',
    reason: 'Upload automatique YouTube Shorts et vidéos HD/4K.',
    url: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
    envVar: 'YOUTUBE_ACCESS_TOKEN',
    keywords: ['youtube', 'shorts', 'chaine', 'chaîne', 'publier', 'upload'],
  },
  {
    id: 'rec-api-linkedin',
    type: 'api',
    domain: 'social',
    name: 'LinkedIn Developers API (LINKEDIN_ACCESS_TOKEN)',
    reason: 'Publication B2B, carrousels, vidéos et prospection LinkedIn.',
    url: 'https://www.linkedin.com/developers/apps',
    envVar: 'LINKEDIN_ACCESS_TOKEN',
    keywords: ['linkedin', 'b2b', 'prospection', 'carrousel', 'publier'],
  },

  // === WHATSAPP, TELEGRAM, GOOGLE MAPS & CRM ===
  {
    id: 'rec-wf-evolution',
    type: 'workflow',
    domain: 'whatsapp-crm',
    name: 'Evolution API — Passerelle WhatsApp QR (Port 8080)',
    reason: 'Envoi WhatsApp Bulk (vidéos, vocales, offres) et Bot Répondeur 24/7 par QR Code sans frais Meta.',
    url: 'https://github.com/EvolutionAPI/evolution-api',
    envVar: 'WHATSAPP_GATEWAY_URL',
    cloneCmd: 'git clone https://github.com/EvolutionAPI/evolution-api.git E:\\HIDERN\\modules\\evolution-api',
    keywords: ['whatsapp', 'wa', 'bulk', 'sender', 'qr', 'bot', 'crm', 'closer', 'client', 'prospection', 'leads'],
  },
  {
    id: 'rec-api-wa-cloud',
    type: 'api',
    domain: 'whatsapp-crm',
    name: 'WhatsApp Cloud API Meta (WHATSAPP_CLOUD_TOKEN)',
    reason: 'API officielle WhatsApp Business pour notifications, relances COD et répondeur IA.',
    url: 'https://developers.facebook.com/apps/',
    envVar: 'WHATSAPP_CLOUD_TOKEN',
    keywords: ['whatsapp', 'meta', 'cloud', 'bot', 'cod', 'confirmation', 'crm'],
  },
  {
    id: 'rec-api-telegram',
    type: 'api',
    domain: 'whatsapp-crm',
    name: 'Telegram Bot Télécommande (TELEGRAM_BOT_TOKEN)',
    reason: 'Pilotez HIDERN V1 à la voix ou par message depuis votre téléphone via @BotFather.',
    url: 'https://t.me/BotFather',
    envVar: 'TELEGRAM_BOT_TOKEN',
    keywords: ['telegram', 'bot', 'telecommande', 'télécommande', 'vocal', 'mobile', 'notification'],
  },
  {
    id: 'rec-api-gmaps',
    type: 'api',
    domain: 'whatsapp-crm',
    name: 'Google Maps Places API (GOOGLE_MAPS_API_KEY)',
    reason: 'Extraction de prospects locaux B2B/B2C (numéros, sites, avis) directement dans le CRM.',
    url: 'https://console.cloud.google.com/apis/credentials',
    envVar: 'GOOGLE_MAPS_API_KEY',
    keywords: ['maps', 'google maps', 'leads', 'prospect', 'prospection', 'b2b', 'local', 'clients', 'entreprises', 'clinique', 'restaurant'],
  },
  {
    id: 'rec-agent-crewai',
    type: 'agent',
    domain: 'whatsapp-crm',
    name: 'crewAIInc / crewAI (Équipes Multi-Agents CRM & Sales)',
    reason: 'Crée des équipes autonomes : Prospection Maps → Qualification → Closer WhatsApp → Relance CRM.',
    url: 'https://github.com/crewAIInc/crewAI',
    cloneCmd: 'git clone https://github.com/crewAIInc/crewAI.git E:\\HIDERN\\modules\\crewAI',
    keywords: ['agent', 'equipe', 'équipe', 'crewai', 'crm', 'ventes', 'sales', 'closer', 'autonome', 'prospection', 'deleguer'],
    quickAgentPreset: {
      name: 'Agent Closer & Growth CrewAI',
      role: 'Qualification prospects, séquences WhatsApp/Email et closing B2B/COD',
      provider: 'auto',
      model: 'gemini-2.5-flash',
      systemPrompt: 'Tu es l’Agent Closer & Growth de HIDERN V1. Tu qualifies les leads entrants, réponds aux objections en Français ou Darija et convertis les prospects en commandes confirmées.',
    },
  },

  // === DÉVELOPPEMENT, WORKFLOWS & ORCHESTRATION ===
  {
    id: 'rec-wf-n8n',
    type: 'workflow',
    domain: 'dev-workflow',
    name: 'n8n-io / n8n (Automatisation Nodale · Port 5678)',
    reason: 'Connecte 400+ apps, webhooks, CRM, publication vidéo et agents autonomes en graphe visuel.',
    url: 'https://github.com/n8n-io/n8n',
    cloneCmd: 'git clone https://github.com/n8n-io/n8n.git E:\\HIDERN\\modules\\n8n',
    keywords: ['n8n', 'workflow', 'automatisation', 'automation', 'webhook', 'autopilote', 'cron', 'connecter', 'zapier', 'make'],
  },
  {
    id: 'rec-agent-langgraph',
    type: 'agent',
    domain: 'dev-workflow',
    name: 'langchain-ai / langgraph (Agents à Mémoire Persistante)',
    reason: 'Orchestre des boucles d’agents complexes avec mémoire longue et validation multi-étapes.',
    url: 'https://github.com/langchain-ai/langgraph',
    cloneCmd: 'git clone https://github.com/langchain-ai/langgraph.git E:\\HIDERN\\modules\\langgraph',
    keywords: ['langgraph', 'langchain', 'agent', 'memoire', 'mémoire', 'orchestration', 'workflow', 'autonome'],
    quickAgentPreset: {
      name: 'Agent Architecte LangGraph & Workflows',
      role: 'Conception de graphes multi-agents, mémoire persistante et outils API',
      provider: 'auto',
      model: 'gemini-2.5-flash',
      systemPrompt: 'Tu es l’Agent Architecte LangGraph de HIDERN V1. Tu conçois des pipelines multi-agents robustes, états persistants et intégrations API sécurisées.',
    },
  },
  {
    id: 'rec-agent-hermes',
    type: 'agent',
    domain: 'dev-workflow',
    name: 'NousResearch / Hermes-Function-Calling (Senior Dev Agent)',
    reason: 'Spécialisé génération de code TypeScript/React/Express, refactoring et appels d’outils JSON stricts.',
    url: 'https://github.com/NousResearch/Hermes-Function-Calling',
    cloneCmd: 'git clone https://github.com/NousResearch/Hermes-Function-Calling.git E:\\HIDERN\\modules\\Hermes-Function-Calling',
    keywords: ['code', 'dev', 'developper', 'développer', 'react', 'typescript', 'api', 'backend', 'bug', 'app', 'module', 'composant', 'hermes', 'github'],
    quickAgentPreset: {
      name: 'Agent Senior Full-Stack Dev (Hermes)',
      role: 'Développement complet React 19, TypeScript, Express API et audit qualité',
      provider: 'auto',
      model: 'gemini-2.5-flash',
      systemPrompt: 'Tu es l’Agent Senior Full-Stack Dev de HIDERN V1. Tu conçois et écris du code React 19, TypeScript strict, Tailwind CSS et Express backend prêt pour la production.',
    },
  },
  {
    id: 'rec-agent-bionic',
    type: 'agent',
    domain: 'dev-workflow',
    name: 'bionic-gpt / bionic-gpt (Agent RAG Documents Local · Port 8000)',
    reason: 'Interrogez vos PDF, Word, contrats et bases internes en 100 % privé sur votre PC.',
    url: 'https://github.com/bionic-gpt/bionic-gpt',
    cloneCmd: 'git clone https://github.com/bionic-gpt/bionic-gpt.git E:\\HIDERN\\modules\\bionic-gpt',
    keywords: ['rag', 'document', 'pdf', 'word', 'base de connaissances', 'prive', 'privé', 'local', 'bionic'],
    quickAgentPreset: {
      name: 'Agent RAG & Base de Connaissances',
      role: 'Analyse de documents PDF/Word, synthèses et réponses sourcées',
      provider: 'auto',
      model: 'gemini-2.5-flash',
      systemPrompt: 'Tu es l’Agent RAG & Documentation de HIDERN V1. Tu analyses les documents de l’entreprise pour fournir des réponses exactes, structurées et exploitables.',
    },
  },
  {
    id: 'rec-skill-anthropic',
    type: 'skill',
    domain: 'dev-workflow',
    name: 'Agent Skills Official Library (SKILL.md)',
    reason: 'Bibliothèque officielle de fichiers SKILL.md réutilisables à glisser dans votre dossier SKILLLS.',
    url: 'https://github.com/anthropics/skills',
    cloneCmd: 'git clone https://github.com/anthropics/skills.git E:\\HIDERN\\skills\\agent-skills',
    keywords: ['skill', 'skills', 'prompt', 'instruction', 'competence', 'compétence', 'copilot', 'super-agent'],
  },
  {
    id: 'rec-api-deepseek',
    type: 'api',
    domain: 'dev-workflow',
    name: 'DeepSeek API (DEEPSEEK_API_KEY)',
    reason: 'Modèle de pointe pour le développement d’application, architecture code et analyse financière.',
    url: 'https://platform.deepseek.com/api_keys',
    envVar: 'DEEPSEEK_API_KEY',
    keywords: ['deepseek', 'code', 'dev', 'developper', 'développer', 'raisonnement', 'finance'],
  },
  {
    id: 'rec-api-hf',
    type: 'api',
    domain: 'dev-workflow',
    name: 'Hugging Face Inference Free (HF_TOKEN)',
    reason: 'Accès gratuit aux modèles Qwen, Llama, Flux et modèles spécialisés open-source.',
    url: 'https://huggingface.co/settings/tokens',
    envVar: 'HF_TOKEN',
    keywords: ['huggingface', 'hf', 'open source', 'qwen', 'llama', 'flux', 'gratuit', 'llm'],
  },

  // === STREAMING, GAMING & MOBILE ===
  {
    id: 'rec-wf-obs',
    type: 'workflow',
    domain: 'streaming-mobile',
    name: 'OBS Studio + WebSocket (Port 4455)',
    reason: 'Pilotage des scènes Live Twitch/YouTube/TikTok, overlays HUD et enregistrement clips.',
    url: 'https://github.com/obsproject/obs-studio',
    cloneCmd: 'git clone https://github.com/obsproject/obs-studio.git E:\\HIDERN\\modules\\obs-studio',
    keywords: ['obs', 'live', 'stream', 'streaming', 'twitch', 'kick', 'gaming', 'esport', 'overlay', 'scene', 'scène'],
  },
  {
    id: 'rec-wf-scrcpy',
    type: 'workflow',
    domain: 'streaming-mobile',
    name: 'Genymobile / scrcpy (Pont Android ADB · Port 5555)',
    reason: 'Miroir smartphone faible latence, installation HIDERN.apk et transfert médias PC ↔ Android.',
    url: 'https://github.com/Genymobile/scrcpy',
    cloneCmd: 'git clone https://github.com/Genymobile/scrcpy.git E:\\HIDERN\\modules\\scrcpy',
    keywords: ['android', 'telephone', 'téléphone', 'mobile', 'apk', 'scrcpy', 'adb', 'smartphone', 'pc'],
  },
  {
    id: 'rec-agent-ollama',
    type: 'agent',
    domain: 'streaming-mobile',
    name: 'Ollama Local Runtime (qwen3:8b · Port 11434)',
    reason: 'Exécution 100 % hors-ligne sans quota sur votre PC Windows (E:\\Ollama\\models).',
    url: 'https://ollama.com/download',
    envVar: 'OLLAMA_MODELS',
    cloneCmd: 'ollama pull qwen3:8b',
    keywords: ['ollama', 'local', 'hors-ligne', 'offline', 'illimite', 'illimité', 'sans quota', 'pc', 'windows'],
  },
];

function computeStatus(bp: NeedResourceBlueprint): 'active' | 'missing' | 'recommended' {
  if (!bp.envVar) return 'recommended';
  if (bp.envVar === 'GOOGLE_MAPS_API_KEY') {
    return process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
      ? 'active'
      : 'missing';
  }
  return process.env[bp.envVar]?.trim() ? 'active' : 'missing';
}

export function getRecommendedEcosystemList(): RecommendedResource[] {
  return RECOMMENDED_ECOSYSTEM_BLUEPRINTS.map((bp) => ({
    id: bp.id,
    type: bp.type,
    domain: bp.domain,
    name: bp.name,
    reason: bp.reason,
    url: bp.url,
    envVar: bp.envVar,
    cloneCmd: bp.cloneCmd,
    status: computeStatus(bp),
    quickAgentPreset: bp.quickAgentPreset,
  }));
}

export function analyzeNeedAndRecommend(query: string, limit = 6): RecommendedResource[] {
  const normalized = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!normalized.trim()) {
    return getRecommendedEcosystemList().slice(0, limit);
  }

  const scored = RECOMMENDED_ECOSYSTEM_BLUEPRINTS.map((bp) => {
    let score = 0;
    for (const kw of bp.keywords) {
      const cleanKw = kw
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (normalized.includes(cleanKw)) {
        score += cleanKw.length >= 6 ? 4 : 2;
      }
    }
    if (normalized.includes(bp.name.toLowerCase().slice(0, 10))) {
      score += 5;
    }
    if (bp.envVar && normalized.includes(bp.envVar.toLowerCase())) {
      score += 6;
    }
    const status = computeStatus(bp);
    // Slightly boost missing APIs so user sees what needs connecting first
    if (score > 0 && status === 'missing') {
      score += 1;
    }
    return { bp, score, status };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ bp, status }) => ({
    id: bp.id,
    type: bp.type,
    domain: bp.domain,
    name: bp.name,
    reason: bp.reason,
    url: bp.url,
    envVar: bp.envVar,
    cloneCmd: bp.cloneCmd,
    status,
    quickAgentPreset: bp.quickAgentPreset,
  }));
}
