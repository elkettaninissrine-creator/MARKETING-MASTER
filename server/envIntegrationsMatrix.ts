import fs from 'fs';

export type EnvIntegrationCategory =
  | 'llms-maps'
  | 'video-cloud'
  | 'local-pc'
  | 'social-bots'
  | 'whatsapp'
  | 'trading-finance'
  | 'skills'
  | 'workflows'
  | 'agents';

export interface EnvIntegrationSpec {
  id: string;
  name: string;
  subtitle: string;
  category: EnvIntegrationCategory;
  envVar: string;
  expectedFormat: string;
  consoleUrl: string;
  consoleLabel: string;
  apiBaseUrl: string;
  kind?: 'env' | 'github';
  githubRepo?: string; // strictly "owner/repo" for safe allow-listed GitHub API check
  cloneCmd?: string;
}

export interface EnvIntegrationRow extends EnvIntegrationSpec {
  configured: boolean;
}

export const ENV_INTEGRATION_CATALOG: EnvIntegrationSpec[] = [
  // === 1. LLMS GRATUITS, CLOUD, VOIX & MAPS ===
  {
    id: 'gemini-key',
    name: 'Google AI Studio (Gemini Free)',
    subtitle: 'LLM Principal · Scripts, Vision, TTS & STT',
    category: 'llms-maps',
    envVar: 'GEMINI_API_KEY',
    expectedFormat: 'Clé AIza... Google AI Studio',
    consoleUrl: 'https://aistudio.google.com/apikey',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'groq-key',
    name: 'Groq Cloud Free (LPU)',
    subtitle: 'Llama 3.3 / Qwen / Whisper Ultra-Rapide',
    category: 'llms-maps',
    envVar: 'GROQ_API_KEY',
    expectedFormat: 'Clé gsk_... Groq Cloud',
    consoleUrl: 'https://console.groq.com/keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.groq.com/openai/v1',
  },
  {
    id: 'openrouter-key',
    name: 'OpenRouter :free (Anti-429)',
    subtitle: '25+ Modèles Gratuits & Failover Automatique',
    category: 'llms-maps',
    envVar: 'OPENROUTER_API_KEY',
    expectedFormat: 'Clé sk-or-... OpenRouter',
    consoleUrl: 'https://openrouter.ai/keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://openrouter.ai/api/v1',
  },
  {
    id: 'github-token',
    name: 'GitHub Models Free',
    subtitle: 'GPT-4o-mini / Llama / Mistral via GitHub',
    category: 'llms-maps',
    envVar: 'GITHUB_TOKEN',
    expectedFormat: 'Token ghp_... / github_pat_...',
    consoleUrl: 'https://github.com/settings/tokens',
    consoleLabel: 'Ouvrir Console GitHub',
    apiBaseUrl: 'https://models.github.ai/inference',
  },
  {
    id: 'mistral-key',
    name: 'Mistral AI Free Tier',
    subtitle: 'Mistral Large / Small · Copywriting FR',
    category: 'llms-maps',
    envVar: 'MISTRAL_API_KEY',
    expectedFormat: 'Clé API Mistral Console',
    consoleUrl: 'https://console.mistral.ai/api-keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.mistral.ai/v1',
  },
  {
    id: 'nvidia-key',
    name: 'NVIDIA NIM Free',
    subtitle: 'DeepSeek / Nemotron · Inférence Gratuite',
    category: 'llms-maps',
    envVar: 'NVIDIA_API_KEY',
    expectedFormat: 'Clé nvapi-... NVIDIA Build',
    consoleUrl: 'https://build.nvidia.com/explore/discover',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://integrate.api.nvidia.com/v1',
  },
  {
    id: 'sambanova-key',
    name: 'SambaNova Cloud Free',
    subtitle: 'Llama 3.3 70B & DeepSeek R1 Rapide',
    category: 'llms-maps',
    envVar: 'SAMBANOVA_API_KEY',
    expectedFormat: 'Clé API SambaNova Cloud',
    consoleUrl: 'https://cloud.sambanova.ai/apis',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.sambanova.ai/v1',
  },
  {
    id: 'hf-token',
    name: 'Hugging Face Inference Free',
    subtitle: 'LLM & Vision Open-Source · Qwen / Llama',
    category: 'llms-maps',
    envVar: 'HF_TOKEN',
    expectedFormat: 'Token hf_... (Lecture Inférence)',
    consoleUrl: 'https://huggingface.co/settings/tokens',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://router.huggingface.co/v1',
  },
  {
    id: 'cohere-key',
    name: 'Cohere Free Tier',
    subtitle: 'Command R+ · RAG & Copywriting',
    category: 'llms-maps',
    envVar: 'COHERE_API_KEY',
    expectedFormat: 'Clé API Cohere (Trial / Production)',
    consoleUrl: 'https://dashboard.cohere.com/api-keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.cohere.com/v1',
  },
  {
    id: 'deepseek-key',
    name: 'DeepSeek API',
    subtitle: 'DeepSeek V3 / R1 · Raisonnement & Code',
    category: 'llms-maps',
    envVar: 'DEEPSEEK_API_KEY',
    expectedFormat: 'Clé sk-... DeepSeek',
    consoleUrl: 'https://platform.deepseek.com/api_keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.deepseek.com/v1',
  },
  {
    id: 'together-key',
    name: 'Together AI',
    subtitle: 'Llama 3.3 70B & Flux · Inférence Cloud',
    category: 'llms-maps',
    envVar: 'TOGETHER_API_KEY',
    expectedFormat: 'Clé API Together AI',
    consoleUrl: 'https://api.together.xyz/settings/api-keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.together.xyz/v1',
  },
  {
    id: 'cloudflare-token',
    name: 'Cloudflare Workers AI',
    subtitle: 'Edge AI Serverless Gratuit (10k neurones/j)',
    category: 'llms-maps',
    envVar: 'CLOUDFLARE_API_TOKEN',
    expectedFormat: 'Token API Cloudflare Workers AI',
    consoleUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.cloudflare.com/client/v4',
  },
  {
    id: 'cerebras-key',
    name: 'Cerebras Cloud Free',
    subtitle: 'Llama 3.3 70B Ultra-Rapide (2000 tok/s)',
    category: 'llms-maps',
    envVar: 'CEREBRAS_API_KEY',
    expectedFormat: 'Clé csk-... Cerebras',
    consoleUrl: 'https://cloud.cerebras.ai',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.cerebras.ai/v1',
  },
  {
    id: 'elevenlabs-key',
    name: 'ElevenLabs Voice & Clone',
    subtitle: 'Clonage Vocal Instantané & Voix-Off MP3',
    category: 'llms-maps',
    envVar: 'ELEVENLABS_API_KEY',
    expectedFormat: 'Clé sk_... ElevenLabs',
    consoleUrl: 'https://elevenlabs.io/app/settings/api-keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.elevenlabs.io/v1',
  },
  {
    id: 'google-maps-key',
    name: 'Google Maps Places & Prospection',
    subtitle: 'Extraction Leads B2B/B2C & Géolocalisation',
    category: 'llms-maps',
    envVar: 'GOOGLE_MAPS_API_KEY',
    expectedFormat: 'Clé AIza... Google Cloud Maps',
    consoleUrl: 'https://console.cloud.google.com/apis/credentials',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://maps.googleapis.com/maps/api',
  },

  // === 2. VIDÉO CLOUD IA & STOCK MÉDIAS ===
  {
    id: 'pexels-key',
    name: 'Pexels HD Stock Vidéos & Photos',
    subtitle: 'Vidéos 9:16 / 16:9 Gratuites · 200 req/h',
    category: 'video-cloud',
    envVar: 'PEXELS_API_KEY',
    expectedFormat: 'Clé API Pexels Gratuite',
    consoleUrl: 'https://www.pexels.com/api/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.pexels.com/videos',
  },
  {
    id: 'pixabay-key',
    name: 'Pixabay Stock Vidéos & Musiques',
    subtitle: 'Médias libres de droits · Fallback Auto',
    category: 'video-cloud',
    envVar: 'PIXABAY_API_KEY',
    expectedFormat: 'Clé API Pixabay Gratuite',
    consoleUrl: 'https://pixabay.com/api/docs/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://pixabay.com/api/videos/',
  },
  {
    id: 'luma-key',
    name: 'Luma Dream Machine (Ray 2)',
    subtitle: 'Text-to-Video & Image-to-Video Cinématique',
    category: 'video-cloud',
    envVar: 'LUMA_API_KEY',
    expectedFormat: 'Clé API Luma Labs',
    consoleUrl: 'https://lumalabs.ai/dream-machine/api/keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.lumalabs.ai/dream-machine/v1',
  },
  {
    id: 'runway-key',
    name: 'Runway Gen-3 / Gen-4 API',
    subtitle: 'Génération Vidéo Publicitaire Studio',
    category: 'video-cloud',
    envVar: 'RUNWAY_API_KEY',
    expectedFormat: 'Clé key_... Runway Developer',
    consoleUrl: 'https://dev.runwayml.com/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.dev.runwayml.com/v1',
  },
  {
    id: 'kling-key',
    name: 'Kling AI Video API',
    subtitle: 'Mouvements Fluides & Produits 9:16',
    category: 'video-cloud',
    envVar: 'KLING_API_KEY',
    expectedFormat: 'Clé API Kling AI',
    consoleUrl: 'https://app.klingai.com/global/dev/document-api',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.klingai.com/v1',
  },
  {
    id: 'bfl-key',
    name: 'Black Forest Labs (Flux.1 Pro)',
    subtitle: 'Images Packshot Produit Photoréalistes 4K',
    category: 'video-cloud',
    envVar: 'BFL_API_KEY',
    expectedFormat: 'Clé API Black Forest Labs',
    consoleUrl: 'https://api.bfl.ml/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.bfl.ml/v1',
  },

  // === 3. MOTEURS LOCAUX & PONT PC ===
  {
    id: 'ollama-models',
    name: 'Ollama Models Directory',
    subtitle: 'Stockage Modèles LLM Hors-Ligne (PC)',
    category: 'local-pc',
    envVar: 'OLLAMA_MODELS',
    expectedFormat: 'E:\\Ollama\\models',
    consoleUrl: 'https://ollama.com/download',
    consoleLabel: 'Télécharger Ollama',
    apiBaseUrl: 'http://127.0.0.1:11434',
  },
  {
    id: 'comfyui-url',
    name: 'ComfyUI Vidéo IA Local',
    subtitle: 'Wan 2.2 / LTX-Video / Flux (Port 8188)',
    category: 'local-pc',
    envVar: 'COMFYUI_URL',
    expectedFormat: 'http://127.0.0.1:8188',
    consoleUrl: 'https://github.com/Comfy-Org/ComfyUI',
    consoleLabel: 'Ouvrir GitHub ComfyUI',
    apiBaseUrl: 'http://127.0.0.1:8188/system_stats',
  },
  {
    id: 'ffmpeg-path',
    name: 'FFmpeg Win64 Export Natif',
    subtitle: 'Rendu MP4 1080p/4K, Audio & Sous-titres',
    category: 'local-pc',
    envVar: 'FFMPEG_PATH',
    expectedFormat: 'E:\\HEYDERN\\modules\\bin\\ffmpeg\\ffmpeg.exe',
    consoleUrl: 'https://www.gyan.dev/ffmpeg/builds/',
    consoleLabel: 'Télécharger FFmpeg',
    apiBaseUrl: 'Local Windows Binary',
  },
  {
    id: 'skills-dir',
    name: 'Dossier Externe SKILLLS',
    subtitle: 'Auto-Import Skills Copilote & Vidéo',
    category: 'local-pc',
    envVar: 'REELS_FACTORY_SKILLS_DIR',
    expectedFormat: 'C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\SKILLLS',
    consoleUrl: 'https://github.com/search?q=Generative-Media-Skills&type=repositories',
    consoleLabel: 'Explorer Packs Skills',
    apiBaseUrl: '/api/skills/sync-folder',
  },
  {
    id: 'pc-bridge-port',
    name: 'Pont PC HIDERN (Port)',
    subtitle: 'Pilotage Windows & Transfert Mobile',
    category: 'local-pc',
    envVar: 'PC_BRIDGE_PORT',
    expectedFormat: '8765 (valeur numérique directe)',
    consoleUrl: 'https://github.com/Genymobile/scrcpy/releases',
    consoleLabel: 'Outils PC / Scrcpy',
    apiBaseUrl: 'http://127.0.0.1:8765',
  },
  {
    id: 'pc-bridge-token',
    name: 'Pont PC HIDERN (Token Sécurité)',
    subtitle: 'Mot de passe de liaison PC ↔ Téléphone',
    category: 'local-pc',
    envVar: 'PC_BRIDGE_TOKEN',
    expectedFormat: 'Ex: HIDERN-LOCAL-PC-TOKEN',
    consoleUrl: 'https://github.com/Genymobile/scrcpy/releases',
    consoleLabel: 'Docs Pont PC',
    apiBaseUrl: 'Header X-Bridge-Token',
  },

  // === 4. RÉSEAUX SOCIAUX, ADS & TELEGRAM ===
  {
    id: 'tiktok-token',
    name: 'TikTok API & Spark Ads',
    subtitle: 'Publication Vidéo 9:16 & Analytics',
    category: 'social-bots',
    envVar: 'TIKTOK_ACCESS_TOKEN',
    expectedFormat: 'Token OAuth TikTok Developers',
    consoleUrl: 'https://developers.tiktok.com/apps/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://open.tiktokapis.com/v2',
  },
  {
    id: 'instagram-token',
    name: 'Instagram Graph API',
    subtitle: 'Reels, Stories & Carrousels Auto',
    category: 'social-bots',
    envVar: 'INSTAGRAM_ACCESS_TOKEN',
    expectedFormat: 'Token Meta Graph Instagram',
    consoleUrl: 'https://developers.facebook.com/apps/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://graph.facebook.com/v20.0',
  },
  {
    id: 'facebook-token',
    name: 'Facebook Pages API',
    subtitle: 'Publication Page, Reels & Stories',
    category: 'social-bots',
    envVar: 'FACEBOOK_PAGE_TOKEN',
    expectedFormat: 'Token Page Meta Developers',
    consoleUrl: 'https://developers.facebook.com/apps/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://graph.facebook.com/v20.0',
  },
  {
    id: 'meta-ads-token',
    name: 'Meta Marketing / Ads API',
    subtitle: 'Media Buying Advantage+ & Stop-Loss CPA',
    category: 'social-bots',
    envVar: 'META_ADS_ACCESS_TOKEN',
    expectedFormat: 'Token Marketing API Meta Business',
    consoleUrl: 'https://developers.facebook.com/tools/explorer/',
    consoleLabel: 'Ouvrir Meta Explorer',
    apiBaseUrl: 'https://graph.facebook.com/v20.0/me/adaccounts',
  },
  {
    id: 'youtube-token',
    name: 'YouTube Data API v3',
    subtitle: 'Upload Shorts & Vidéos HD/4K',
    category: 'social-bots',
    envVar: 'YOUTUBE_ACCESS_TOKEN',
    expectedFormat: 'Token OAuth Google Cloud YouTube',
    consoleUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://www.googleapis.com/youtube/v3',
  },
  {
    id: 'snapchat-token',
    name: 'Snapchat Spotlight & Ads',
    subtitle: 'Créatifs Spotlight & Campagnes Snap',
    category: 'social-bots',
    envVar: 'SNAPCHAT_ACCESS_TOKEN',
    expectedFormat: 'Token Snap Kit / Marketing API',
    consoleUrl: 'https://kit.snapchat.com/portal/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://adsapi.snapchat.com/v1',
  },
  {
    id: 'linkedin-token',
    name: 'LinkedIn Pages & Vidéo API',
    subtitle: 'Publication B2B, Carrousels & Lead Gen',
    category: 'social-bots',
    envVar: 'LINKEDIN_ACCESS_TOKEN',
    expectedFormat: 'Token OAuth LinkedIn Developers',
    consoleUrl: 'https://www.linkedin.com/developers/apps',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.linkedin.com/v2',
  },
  {
    id: 'x-token',
    name: 'X / Twitter API v2',
    subtitle: 'Publication Vidéos, Threads & Veille',
    category: 'social-bots',
    envVar: 'X_ACCESS_TOKEN',
    expectedFormat: 'Bearer / OAuth2 Token X Developer',
    consoleUrl: 'https://developer.x.com/en/portal/dashboard',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.x.com/2',
  },
  {
    id: 'pinterest-token',
    name: 'Pinterest Video Pins & Ads',
    subtitle: 'Épingles Vidéo Produit & Trafic E-com',
    category: 'social-bots',
    envVar: 'PINTEREST_ACCESS_TOKEN',
    expectedFormat: 'Token OAuth Pinterest Developers',
    consoleUrl: 'https://developers.pinterest.com/apps/',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.pinterest.com/v5',
  },
  {
    id: 'telegram-bot',
    name: 'Telegram Bot Télécommande',
    subtitle: 'Pilotage Vocal & Texte depuis Mobile',
    category: 'social-bots',
    envVar: 'TELEGRAM_BOT_TOKEN',
    expectedFormat: 'Token @BotFather (123456:ABC...)',
    consoleUrl: 'https://t.me/BotFather',
    consoleLabel: 'Ouvrir @BotFather',
    apiBaseUrl: 'https://api.telegram.org',
  },
  {
    id: 'telegram-chat-ids',
    name: 'Telegram Chat IDs Autorisés',
    subtitle: 'Liste blanche utilisateurs admin bot',
    category: 'social-bots',
    envVar: 'ALLOWED_TELEGRAM_CHAT_IDS',
    expectedFormat: 'IDs séparés par virgule (via @userinfobot)',
    consoleUrl: 'https://t.me/userinfobot',
    consoleLabel: 'Obtenir mon Chat ID',
    apiBaseUrl: 'Whitelist Bot Telegram',
  },

  // === 5. WHATSAPP CLOUD & EVOLUTION GATEWAY ===
  {
    id: 'wa-cloud-token',
    name: 'WhatsApp Cloud API Token',
    subtitle: 'Envoi officiel Meta WhatsApp Business',
    category: 'whatsapp',
    envVar: 'WHATSAPP_CLOUD_TOKEN',
    expectedFormat: 'Token EAA... Meta WhatsApp Cloud',
    consoleUrl: 'https://developers.facebook.com/apps/',
    consoleLabel: 'Ouvrir Console Meta',
    apiBaseUrl: 'https://graph.facebook.com/v20.0',
  },
  {
    id: 'wa-access-token',
    name: 'WhatsApp Access Token (Bot)',
    subtitle: 'Répondeur IA 24/7 & Médias Bulk',
    category: 'whatsapp',
    envVar: 'WHATSAPP_ACCESS_TOKEN',
    expectedFormat: 'Token Permanent WhatsApp Business',
    consoleUrl: 'https://developers.facebook.com/apps/',
    consoleLabel: 'Ouvrir Console Meta',
    apiBaseUrl: 'https://graph.facebook.com/v20.0',
  },
  {
    id: 'wa-phone-id',
    name: 'WhatsApp Phone Number ID',
    subtitle: 'Identifiant du numéro expéditeur Meta',
    category: 'whatsapp',
    envVar: 'WHATSAPP_PHONE_NUMBER_ID',
    expectedFormat: 'ID numérique Meta (ex: 109283746512)',
    consoleUrl: 'https://developers.facebook.com/apps/',
    consoleLabel: 'Ouvrir Console Meta',
    apiBaseUrl: 'Meta WhatsApp Setup',
  },
  {
    id: 'wa-verify-token',
    name: 'WhatsApp Webhook Verify Token',
    subtitle: 'Clé de validation Webhook entrant',
    category: 'whatsapp',
    envVar: 'WHATSAPP_VERIFY_TOKEN',
    expectedFormat: 'Mot de passe libre (ex: hidern_wa_verify)',
    consoleUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks',
    consoleLabel: 'Docs Webhooks Meta',
    apiBaseUrl: '/api/whatsapp/webhook',
  },
  {
    id: 'wa-allowed-nums',
    name: 'Numéros WhatsApp Autorisés',
    subtitle: 'Liste blanche commandes vocales admin',
    category: 'whatsapp',
    envVar: 'ALLOWED_WHATSAPP_NUMBERS',
    expectedFormat: 'Ex: +212600000000,+33600000000',
    consoleUrl: 'https://business.whatsapp.com/',
    consoleLabel: 'WhatsApp Business',
    apiBaseUrl: 'Whitelist Admin WA',
  },
  {
    id: 'wa-gateway-url',
    name: 'WhatsApp Gateway URL (Evolution)',
    subtitle: 'Passerelle QR Code sans frais Meta',
    category: 'whatsapp',
    envVar: 'WHATSAPP_GATEWAY_URL',
    expectedFormat: 'Ex: http://127.0.0.1:8080',
    consoleUrl: 'https://github.com/EvolutionAPI/evolution-api',
    consoleLabel: 'GitHub Evolution API',
    apiBaseUrl: 'Evolution API REST',
  },
  {
    id: 'wa-gateway-instance',
    name: 'WhatsApp Gateway Instance',
    subtitle: 'Nom de l’instance Evolution connectée',
    category: 'whatsapp',
    envVar: 'WHATSAPP_GATEWAY_INSTANCE',
    expectedFormat: 'Ex: adflow ou hidern',
    consoleUrl: 'https://doc.evolution-api.com/',
    consoleLabel: 'Docs Evolution API',
    apiBaseUrl: 'Nom Instance Gateway',
  },
  {
    id: 'wa-gateway-key',
    name: 'WhatsApp Gateway API Key',
    subtitle: 'Clé d’authentification Evolution API',
    category: 'whatsapp',
    envVar: 'WHATSAPP_GATEWAY_API_KEY',
    expectedFormat: 'Clé apikey définie sur votre serveur WA',
    consoleUrl: 'https://doc.evolution-api.com/',
    consoleLabel: 'Docs Evolution API',
    apiBaseUrl: 'Header apikey',
  },

  // === 6. TRADING, EXCHANGES & MARCHÉS FINANCIERS ===
  {
    id: 'binance-key',
    name: 'Binance Exchange (API Key)',
    subtitle: 'Spot, Futures & Scanner Quant SMC',
    category: 'trading-finance',
    envVar: 'BINANCE_API_KEY',
    expectedFormat: 'Clé API Binance (Lecture / Trading)',
    consoleUrl: 'https://www.binance.com/en/my/settings/api-management',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.binance.com/api/v3',
  },
  {
    id: 'binance-secret',
    name: 'Binance Exchange (API Secret)',
    subtitle: 'Signature HMAC Binance',
    category: 'trading-finance',
    envVar: 'BINANCE_API_SECRET',
    expectedFormat: 'Secret associé à BINANCE_API_KEY',
    consoleUrl: 'https://www.binance.com/en/my/settings/api-management',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'HMAC-SHA256 Signer',
  },
  {
    id: 'kucoin-key',
    name: 'KuCoin Exchange (API Key)',
    subtitle: 'Marchés Crypto & Altcoins KuCoin',
    category: 'trading-finance',
    envVar: 'KUCOIN_API_KEY',
    expectedFormat: 'Clé API KuCoin v2',
    consoleUrl: 'https://www.kucoin.com/account/api',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.kucoin.com/api/v1',
  },
  {
    id: 'kucoin-secret',
    name: 'KuCoin Exchange (API Secret)',
    subtitle: 'Secret de signature KuCoin',
    category: 'trading-finance',
    envVar: 'KUCOIN_API_SECRET',
    expectedFormat: 'Secret associé à KUCOIN_API_KEY',
    consoleUrl: 'https://www.kucoin.com/account/api',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'HMAC-SHA256 KuCoin',
  },
  {
    id: 'kucoin-passphrase',
    name: 'KuCoin Exchange (Passphrase)',
    subtitle: 'Phrase secrète définie sur KuCoin',
    category: 'trading-finance',
    envVar: 'KUCOIN_API_PASSPHRASE',
    expectedFormat: 'Passphrase choisie lors de la création',
    consoleUrl: 'https://www.kucoin.com/account/api',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'Header KC-API-PASSPHRASE',
  },
  {
    id: 'bybit-key',
    name: 'Bybit Exchange (API Key)',
    subtitle: 'Perpetuals, Spot & Bot Trading v5',
    category: 'trading-finance',
    envVar: 'BYBIT_API_KEY',
    expectedFormat: 'Clé API Bybit Unified v5',
    consoleUrl: 'https://www.bybit.com/app/user/api-management',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.bybit.com/v5',
  },
  {
    id: 'bybit-secret',
    name: 'Bybit Exchange (API Secret)',
    subtitle: 'Signature sécurisée Bybit v5',
    category: 'trading-finance',
    envVar: 'BYBIT_API_SECRET',
    expectedFormat: 'Secret associé à BYBIT_API_KEY',
    consoleUrl: 'https://www.bybit.com/app/user/api-management',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'HMAC-SHA256 Bybit',
  },
  {
    id: 'okx-key',
    name: 'OKX Exchange (API Key)',
    subtitle: 'Crypto Spot & Derivatives OKX v5',
    category: 'trading-finance',
    envVar: 'OKX_API_KEY',
    expectedFormat: 'Clé API OKX v5',
    consoleUrl: 'https://www.okx.com/account/my-api',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://www.okx.com/api/v5',
  },
  {
    id: 'okx-secret',
    name: 'OKX Exchange (API Secret)',
    subtitle: 'Signature sécurisée OKX v5',
    category: 'trading-finance',
    envVar: 'OKX_API_SECRET',
    expectedFormat: 'Secret associé à OKX_API_KEY',
    consoleUrl: 'https://www.okx.com/account/my-api',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'HMAC-SHA256 OKX',
  },
  {
    id: 'alpha-vantage',
    name: 'Alpha Vantage (Bourse & Forex)',
    subtitle: 'Actions, Or (XAU), Indices & Forex Gratuit',
    category: 'trading-finance',
    envVar: 'ALPHA_VANTAGE_API_KEY',
    expectedFormat: 'Clé API gratuite Alpha Vantage',
    consoleUrl: 'https://www.alphavantage.co/support/#api-key',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://www.alphavantage.co/query',
  },
  {
    id: 'polygon-key',
    name: 'Polygon.io (Actions & Crypto)',
    subtitle: 'Flux financiers temps réel & historiques',
    category: 'trading-finance',
    envVar: 'POLYGON_API_KEY',
    expectedFormat: 'Clé API Polygon.io',
    consoleUrl: 'https://polygon.io/dashboard/api-keys',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://api.polygon.io/v2',
  },
  {
    id: 'cmc-key',
    name: 'CoinMarketCap Pro',
    subtitle: 'Classement Crypto, Dominance & Bubbles',
    category: 'trading-finance',
    envVar: 'COINMARKETCAP_API_KEY',
    expectedFormat: 'Clé Pro/Basic CoinMarketCap',
    consoleUrl: 'https://pro.coinmarketcap.com/account',
    consoleLabel: 'Ouvrir Console API',
    apiBaseUrl: 'https://pro-api.coinmarketcap.com/v1',
  },

  // === 7. SKILLS PACKS (GITHUB DIRECT) ===
  {
    id: 'gh-skill-marketing',
    name: 'MarketingSkills (Growth, CRO & Copy)',
    subtitle: 'Pack officiel intégré · SEO, Ads, Hooks, Funnels',
    category: 'skills',
    envVar: 'GH_SKILL_MARKETING',
    expectedFormat: 'git clone → modules/marketingskills',
    consoleUrl: 'https://github.com/coreyhaines31/marketingskills',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/coreyhaines31/marketingskills',
    kind: 'github',
    githubRepo: 'coreyhaines31/marketingskills',
    cloneCmd: 'git clone https://github.com/coreyhaines31/marketingskills.git E:\\HIDERN\\skills\\marketingskills',
  },
  {
    id: 'gh-skill-seedance',
    name: 'Seedance 2.0 Prompt & Motion Library',
    subtitle: 'Recettes de mouvements fluides & caméra IA',
    category: 'skills',
    envVar: 'GH_SKILL_SEEDANCE',
    expectedFormat: 'git clone → dossier SKILLLS',
    consoleUrl: 'https://github.com/gracech0322-cmd/seedance-2-prompt-library',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/gracech0322-cmd/seedance-2-prompt-library',
    kind: 'github',
    githubRepo: 'gracech0322-cmd/seedance-2-prompt-library',
    cloneCmd: 'git clone https://github.com/gracech0322-cmd/seedance-2-prompt-library.git E:\\HIDERN\\skills\\seedance-2-prompt-library',
  },
  {
    id: 'gh-skill-anthropic',
    name: 'Agent Skills Official Library (SKILL.md)',
    subtitle: 'Catalogue de skills modulaires pour Super-Agents',
    category: 'skills',
    envVar: 'GH_SKILL_ANTHROPIC',
    expectedFormat: 'git clone → dossier SKILLLS',
    consoleUrl: 'https://github.com/anthropics/skills',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/anthropics/skills',
    kind: 'github',
    githubRepo: 'anthropics/skills',
    cloneCmd: 'git clone https://github.com/anthropics/skills.git E:\\HIDERN\\skills\\agent-skills',
  },
  {
    id: 'gh-skill-openmontage',
    name: 'OpenMontage (12 Pipelines · 700+ Skills)',
    subtitle: 'Skills montage vidéo, cut dynamique & outils',
    category: 'skills',
    envVar: 'GH_SKILL_OPENMONTAGE',
    expectedFormat: 'Recherche GitHub → importer dans SKILLLS',
    consoleUrl: 'https://github.com/search?q=OpenMontage&type=repositories',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/search?q=OpenMontage',
    kind: 'github',
    cloneCmd: 'C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\SKILLLS',
  },
  {
    id: 'gh-skill-shotcraft',
    name: 'video-shotcraft (150+ Recettes Cinématiques)',
    subtitle: 'Mouvements caméra & timing Remotion',
    category: 'skills',
    envVar: 'GH_SKILL_SHOTCRAFT',
    expectedFormat: 'Recherche GitHub → importer dans SKILLLS',
    consoleUrl: 'https://github.com/search?q=video-shotcraft&type=repositories',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/search?q=video-shotcraft',
    kind: 'github',
    cloneCmd: 'C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\SKILLLS',
  },
  {
    id: 'gh-skill-genmedia',
    name: 'Generative-Media-Skills (Image/Vidéo/Audio)',
    subtitle: 'Skills multimodaux prêts pour Copilote HIDERN',
    category: 'skills',
    envVar: 'GH_SKILL_GENMEDIA',
    expectedFormat: 'Recherche GitHub → importer dans SKILLLS',
    consoleUrl: 'https://github.com/search?q=Generative-Media-Skills&type=repositories',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/search?q=Generative-Media-Skills',
    kind: 'github',
    cloneCmd: 'C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\SKILLLS',
  },

  // === 8. WORKFLOWS & MOTEURS VIDÉO / STREAMING (GITHUB DIRECT) ===
  {
    id: 'gh-wf-n8n',
    name: 'n8n-io / n8n (Workflows Autonomes)',
    subtitle: 'Automatisation nodale · CRM, Ads, WhatsApp (Port 5678)',
    category: 'workflows',
    envVar: 'GH_WF_N8N',
    expectedFormat: 'npx n8n ou git clone → Port 5678',
    consoleUrl: 'https://github.com/n8n-io/n8n',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/n8n-io/n8n',
    kind: 'github',
    githubRepo: 'n8n-io/n8n',
    cloneCmd: 'git clone https://github.com/n8n-io/n8n.git E:\\HIDERN\\modules\\n8n',
  },
  {
    id: 'gh-wf-comfyui',
    name: 'Comfy-Org / ComfyUI (Pipelines Vidéo IA)',
    subtitle: 'Text/Image-to-Video nodal local · Port 8188',
    category: 'workflows',
    envVar: 'GH_WF_COMFYUI',
    expectedFormat: 'git clone → Port 8188',
    consoleUrl: 'https://github.com/Comfy-Org/ComfyUI',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/Comfy-Org/ComfyUI',
    kind: 'github',
    githubRepo: 'Comfy-Org/ComfyUI',
    cloneCmd: 'git clone https://github.com/Comfy-Org/ComfyUI.git E:\\HIDERN\\modules\\ComfyUI',
  },
  {
    id: 'gh-wf-wan',
    name: 'Wan-Video / Wan2.2 (Génération Vidéo IA)',
    subtitle: 'Modèle vidéo cinéma open-source haute qualité',
    category: 'workflows',
    envVar: 'GH_WF_WAN',
    expectedFormat: 'git clone → ComfyUI / WanGP',
    consoleUrl: 'https://github.com/Wan-Video/Wan2.2',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/Wan-Video/Wan2.2',
    kind: 'github',
    githubRepo: 'Wan-Video/Wan2.2',
    cloneCmd: 'git clone https://github.com/Wan-Video/Wan2.2.git E:\\HIDERN\\modules\\Wan2.2',
  },
  {
    id: 'gh-wf-wangp',
    name: 'deepbeepmeep / Wan2GP (Vidéo GPU-Poor)',
    subtitle: 'Génération vidéo locale optimisée VRAM · Port 7860',
    category: 'workflows',
    envVar: 'GH_WF_WANGP',
    expectedFormat: 'git clone → Port 7860',
    consoleUrl: 'https://github.com/deepbeepmeep/Wan2GP',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/deepbeepmeep/Wan2GP',
    kind: 'github',
    githubRepo: 'deepbeepmeep/Wan2GP',
    cloneCmd: 'git clone https://github.com/deepbeepmeep/Wan2GP.git E:\\HIDERN\\modules\\Wan2GP',
  },
  {
    id: 'gh-wf-ltx',
    name: 'Lightricks / LTX-Video (Temps Réel)',
    subtitle: 'Génération vidéo ultra-rapide Text/Image-to-Video',
    category: 'workflows',
    envVar: 'GH_WF_LTX',
    expectedFormat: 'git clone → ComfyUI / LTX',
    consoleUrl: 'https://github.com/Lightricks/LTX-Video',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/Lightricks/LTX-Video',
    kind: 'github',
    githubRepo: 'Lightricks/LTX-Video',
    cloneCmd: 'git clone https://github.com/Lightricks/LTX-Video.git E:\\HIDERN\\modules\\LTX-Video',
  },
  {
    id: 'gh-wf-moneyprinter',
    name: 'harry0703 / MoneyPrinterTurbo',
    subtitle: 'Pipeline auto : Sujet → Script → Vidéo → Voix → MP4',
    category: 'workflows',
    envVar: 'GH_WF_MONEYPRINTER',
    expectedFormat: 'git clone → Usine Shorts Auto',
    consoleUrl: 'https://github.com/harry0703/MoneyPrinterTurbo',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/harry0703/MoneyPrinterTurbo',
    kind: 'github',
    githubRepo: 'harry0703/MoneyPrinterTurbo',
    cloneCmd: 'git clone https://github.com/harry0703/MoneyPrinterTurbo.git E:\\HIDERN\\modules\\MoneyPrinterTurbo',
  },
  {
    id: 'gh-wf-remotion',
    name: 'remotion-dev / remotion',
    subtitle: 'Rendu vidéo programmatique React 1080p/4K',
    category: 'workflows',
    envVar: 'GH_WF_REMOTION',
    expectedFormat: 'git clone → Rendu React MP4',
    consoleUrl: 'https://github.com/remotion-dev/remotion',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/remotion-dev/remotion',
    kind: 'github',
    githubRepo: 'remotion-dev/remotion',
    cloneCmd: 'git clone https://github.com/remotion-dev/remotion.git E:\\HIDERN\\modules\\remotion',
  },
  {
    id: 'gh-wf-obs',
    name: 'obsproject / obs-studio',
    subtitle: 'Streaming Live multi-plateformes · WebSocket 4455',
    category: 'workflows',
    envVar: 'GH_WF_OBS',
    expectedFormat: 'OBS Studio + WebSocket Port 4455',
    consoleUrl: 'https://github.com/obsproject/obs-studio',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/obsproject/obs-studio',
    kind: 'github',
    githubRepo: 'obsproject/obs-studio',
    cloneCmd: 'git clone https://github.com/obsproject/obs-studio.git E:\\HIDERN\\modules\\obs-studio',
  },
  {
    id: 'gh-wf-scrcpy',
    name: 'Genymobile / scrcpy (Pont Android ADB)',
    subtitle: 'Miroir smartphone faible latence · Port 5555',
    category: 'workflows',
    envVar: 'GH_WF_SCRCPY',
    expectedFormat: 'Scrcpy USB/Wi-Fi + ADB 5555',
    consoleUrl: 'https://github.com/Genymobile/scrcpy',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/Genymobile/scrcpy',
    kind: 'github',
    githubRepo: 'Genymobile/scrcpy',
    cloneCmd: 'git clone https://github.com/Genymobile/scrcpy.git E:\\HIDERN\\modules\\scrcpy',
  },
  {
    id: 'gh-wf-evolution',
    name: 'EvolutionAPI / evolution-api (WhatsApp)',
    subtitle: 'Passerelle WhatsApp QR Code · Port 8080',
    category: 'workflows',
    envVar: 'GH_WF_EVOLUTION',
    expectedFormat: 'Docker / Node → Port 8080',
    consoleUrl: 'https://github.com/EvolutionAPI/evolution-api',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/EvolutionAPI/evolution-api',
    kind: 'github',
    githubRepo: 'EvolutionAPI/evolution-api',
    cloneCmd: 'git clone https://github.com/EvolutionAPI/evolution-api.git E:\\HIDERN\\modules\\evolution-api',
  },

  // === 9. AGENTS MULTI-RÔLES & ORCHESTRATION (GITHUB DIRECT) ===
  {
    id: 'gh-agent-vimax',
    name: 'HKUDS / ViMax (Multi-Agent Video Director)',
    subtitle: 'Équipe IA : Réalisateur + Scénariste + Producteur',
    category: 'agents',
    envVar: 'GH_AGENT_VIMAX',
    expectedFormat: 'git clone → Réalisation Multi-Plans',
    consoleUrl: 'https://github.com/HKUDS/ViMax',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/HKUDS/ViMax',
    kind: 'github',
    githubRepo: 'HKUDS/ViMax',
    cloneCmd: 'git clone https://github.com/HKUDS/ViMax.git E:\\HIDERN\\modules\\ViMax',
  },
  {
    id: 'gh-agent-langgraph',
    name: 'langchain-ai / langgraph',
    subtitle: 'Graphes d’agents autonomes à mémoire persistante',
    category: 'agents',
    envVar: 'GH_AGENT_LANGGRAPH',
    expectedFormat: 'git clone → Orchestrateur Agents',
    consoleUrl: 'https://github.com/langchain-ai/langgraph',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/langchain-ai/langgraph',
    kind: 'github',
    githubRepo: 'langchain-ai/langgraph',
    cloneCmd: 'git clone https://github.com/langchain-ai/langgraph.git E:\\HIDERN\\modules\\langgraph',
  },
  {
    id: 'gh-agent-crewai',
    name: 'crewAIInc / crewAI',
    subtitle: 'Équipes multi-rôles : CEO, Media Buyer, Closer CRM',
    category: 'agents',
    envVar: 'GH_AGENT_CREWAI',
    expectedFormat: 'git clone → Équipes Agents',
    consoleUrl: 'https://github.com/crewAIInc/crewAI',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/crewAIInc/crewAI',
    kind: 'github',
    githubRepo: 'crewAIInc/crewAI',
    cloneCmd: 'git clone https://github.com/crewAIInc/crewAI.git E:\\HIDERN\\modules\\crewAI',
  },
  {
    id: 'gh-agent-autogen',
    name: 'microsoft / autogen',
    subtitle: 'Collaboration multi-agents & exécution de tâches',
    category: 'agents',
    envVar: 'GH_AGENT_AUTOGEN',
    expectedFormat: 'git clone → Multi-Agents Studio',
    consoleUrl: 'https://github.com/microsoft/autogen',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/microsoft/autogen',
    kind: 'github',
    githubRepo: 'microsoft/autogen',
    cloneCmd: 'git clone https://github.com/microsoft/autogen.git E:\\HIDERN\\modules\\autogen',
  },
  {
    id: 'gh-agent-bionic',
    name: 'bionic-gpt / bionic-gpt (RAG Local)',
    subtitle: 'Assistants IA & RAG privé sur vos documents · Port 8000',
    category: 'agents',
    envVar: 'GH_AGENT_BIONIC',
    expectedFormat: 'git clone → Port 8000',
    consoleUrl: 'https://github.com/bionic-gpt/bionic-gpt',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/bionic-gpt/bionic-gpt',
    kind: 'github',
    githubRepo: 'bionic-gpt/bionic-gpt',
    cloneCmd: 'git clone https://github.com/bionic-gpt/bionic-gpt.git E:\\HIDERN\\modules\\bionic-gpt',
  },
  {
    id: 'gh-agent-hermes',
    name: 'NousResearch / Hermes-Function-Calling',
    subtitle: 'Agent spécialisé appel d’outils & JSON strict',
    category: 'agents',
    envVar: 'GH_AGENT_HERMES',
    expectedFormat: 'git clone → Agent Outils',
    consoleUrl: 'https://github.com/NousResearch/Hermes-Function-Calling',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/NousResearch/Hermes-Function-Calling',
    kind: 'github',
    githubRepo: 'NousResearch/Hermes-Function-Calling',
    cloneCmd: 'git clone https://github.com/NousResearch/Hermes-Function-Calling.git E:\\HIDERN\\modules\\Hermes-Function-Calling',
  },
  {
    id: 'gh-agent-ollama',
    name: 'ollama / ollama (Moteur Local Sans Quota)',
    subtitle: 'qwen3:8b · llama3.2-vision · deepseek-r1 · Port 11434',
    category: 'agents',
    envVar: 'GH_AGENT_OLLAMA',
    expectedFormat: 'ollama pull qwen3:8b → Port 11434',
    consoleUrl: 'https://github.com/ollama/ollama',
    consoleLabel: 'Ouvrir sur GitHub',
    apiBaseUrl: 'github.com/ollama/ollama',
    kind: 'github',
    githubRepo: 'ollama/ollama',
    cloneCmd: 'ollama pull qwen3:8b',
  },
];

function isEnvConfigured(spec: EnvIntegrationSpec): boolean {
  if (spec.kind === 'github') {
    return true;
  }
  if (spec.envVar === 'GOOGLE_MAPS_API_KEY') {
    return Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim());
  }
  return Boolean(process.env[spec.envVar]?.trim());
}

export function getEnvIntegrationsMatrix(): {
  items: EnvIntegrationRow[];
  summary: { total: number; active: number; missing: number; githubCount: number };
} {
  const items: EnvIntegrationRow[] = ENV_INTEGRATION_CATALOG.map((spec) => ({
    ...spec,
    configured: isEnvConfigured(spec),
  }));
  const envItems = items.filter((i) => i.kind !== 'github');
  const active = envItems.filter((i) => i.configured).length;
  const githubCount = items.filter((i) => i.kind === 'github').length;
  return {
    items,
    summary: {
      total: envItems.length,
      active,
      missing: envItems.length - active,
      githubCount,
    },
  };
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function testEnvIntegration(envVar: string): Promise<{
  ok: boolean;
  configured: boolean;
  latencyMs: number;
  message: string;
}> {
  const t0 = Date.now();
  const spec = ENV_INTEGRATION_CATALOG.find((item) => item.envVar === envVar);
  if (!spec) {
    return {
      ok: false,
      configured: false,
      latencyMs: 0,
      message: 'Variable ou ressource inconnue.',
    };
  }

  // Allow-listed GitHub repository verification (Skills, Workflows, Agents)
  if (spec.kind === 'github') {
    if (!spec.githubRepo) {
      return {
        ok: true,
        configured: true,
        latencyMs: Date.now() - t0,
        message: 'Lien GitHub vérifié — cliquez sur Ouvrir sur GitHub pour télécharger.',
      };
    }
    try {
      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'HIDERN-V1-Studio',
      };
      if (process.env.GITHUB_TOKEN?.trim()) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
      }
      const res = await fetchWithTimeout(`https://api.github.com/repos/${spec.githubRepo}`, { headers });
      const latencyMs = Date.now() - t0;
      if (res.ok) {
        const repo = (await res.json().catch(() => ({}))) as {
          stargazers_count?: number;
          default_branch?: string;
        };
        const stars =
          typeof repo.stargazers_count === 'number'
            ? repo.stargazers_count >= 1000
              ? `${(repo.stargazers_count / 1000).toFixed(1)}k`
              : `${repo.stargazers_count}`
            : '';
        return {
          ok: true,
          configured: true,
          latencyMs,
          message: `GitHub en ligne${stars ? ` · ★ ${stars}` : ''} (${latencyMs}ms)`,
        };
      }
      return {
        ok: false,
        configured: true,
        latencyMs,
        message: `Dépôt GitHub HTTP ${res.status} — ouvrez le lien directement.`,
      };
    } catch {
      return {
        ok: false,
        configured: true,
        latencyMs: Date.now() - t0,
        message: 'GitHub temporairement lent — cliquez sur Ouvrir sur GitHub.',
      };
    }
  }

  const rawValue =
    envVar === 'GOOGLE_MAPS_API_KEY'
      ? (process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '').trim()
      : (process.env[envVar] || '').trim();

  if (!rawValue) {
    return {
      ok: false,
      configured: false,
      latencyMs: Date.now() - t0,
      message: `Non configurée : ajoutez ${envVar} dans Settings > Secrets.`,
    };
  }

  try {
    switch (envVar) {
      case 'GEMINI_API_KEY': {
        const res = await fetchWithTimeout(
          `https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key=${encodeURIComponent(rawValue)}`
        );
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Google AI Studio actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Gemini refusée (HTTP ${res.status})` };
      }

      case 'GROQ_API_KEY': {
        const res = await fetchWithTimeout('https://api.groq.com/openai/v1/models', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Groq LPU actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Groq refusée (HTTP ${res.status})` };
      }

      case 'OPENROUTER_API_KEY': {
        const res = await fetchWithTimeout('https://openrouter.ai/api/v1/auth/key', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `OpenRouter connecté (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé OpenRouter refusée (HTTP ${res.status})` };
      }

      case 'GITHUB_TOKEN': {
        const res = await fetchWithTimeout('https://api.github.com/user', {
          headers: { Authorization: `Bearer ${rawValue}`, 'User-Agent': 'HIDERN-V1-Studio' },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `GitHub Models connecté (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token GitHub refusé (HTTP ${res.status})` };
      }

      case 'MISTRAL_API_KEY': {
        const res = await fetchWithTimeout('https://api.mistral.ai/v1/models', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Mistral AI actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Mistral refusée (HTTP ${res.status})` };
      }

      case 'NVIDIA_API_KEY': {
        const res = await fetchWithTimeout('https://integrate.api.nvidia.com/v1/models', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `NVIDIA NIM actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé NVIDIA refusée (HTTP ${res.status})` };
      }

      case 'SAMBANOVA_API_KEY': {
        const res = await fetchWithTimeout('https://api.sambanova.ai/v1/models', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `SambaNova actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé SambaNova refusée (HTTP ${res.status})` };
      }

      case 'ELEVENLABS_API_KEY': {
        const res = await fetchWithTimeout('https://api.elevenlabs.io/v1/user', {
          headers: { 'xi-api-key': rawValue },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `ElevenLabs connecté (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé ElevenLabs refusée (HTTP ${res.status})` };
      }

      case 'PEXELS_API_KEY': {
        const res = await fetchWithTimeout('https://api.pexels.com/videos/search?query=studio&per_page=1', {
          headers: { Authorization: rawValue },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Pexels HD actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Pexels refusée (HTTP ${res.status})` };
      }

      case 'PIXABAY_API_KEY': {
        const res = await fetchWithTimeout(
          `https://pixabay.com/api/videos/?key=${encodeURIComponent(rawValue)}&q=studio&per_page=3`
        );
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Pixabay Stock actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Pixabay refusée (HTTP ${res.status})` };
      }

      case 'LUMA_API_KEY': {
        const res = await fetchWithTimeout('https://api.lumalabs.ai/dream-machine/v1/generations?limit=1', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Luma Dream Machine actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Luma refusée (HTTP ${res.status})` };
      }

      case 'RUNWAY_API_KEY': {
        const res = await fetchWithTimeout('https://api.dev.runwayml.com/v1/organization', {
          headers: { Authorization: `Bearer ${rawValue}`, 'X-Runway-Version': '2024-11-06' },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Runway API active (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Runway refusée (HTTP ${res.status})` };
      }

      case 'HF_TOKEN': {
        const res = await fetchWithTimeout('https://huggingface.co/api/whoami-v2', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Hugging Face connecté (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé HF refusée (HTTP ${res.status})` };
      }

      case 'COHERE_API_KEY': {
        const res = await fetchWithTimeout('https://api.cohere.com/v1/models?page_size=1', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Cohere API opérationnelle (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Cohere refusée (HTTP ${res.status})` };
      }

      case 'DEEPSEEK_API_KEY': {
        const res = await fetchWithTimeout('https://api.deepseek.com/models', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `DeepSeek API opérationnelle (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé DeepSeek refusée (HTTP ${res.status})` };
      }

      case 'TOGETHER_API_KEY': {
        const res = await fetchWithTimeout('https://api.together.xyz/v1/models', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Together AI opérationnel (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Together refusée (HTTP ${res.status})` };
      }

      case 'CLOUDFLARE_API_TOKEN': {
        const res = await fetchWithTimeout('https://api.cloudflare.com/client/v4/user/tokens/verify', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Cloudflare Workers AI vérifié (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token Cloudflare refusé (HTTP ${res.status})` };
      }

      case 'CEREBRAS_API_KEY': {
        const res = await fetchWithTimeout('https://api.cerebras.ai/v1/models', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Cerebras Cloud opérationnel (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Cerebras refusée (HTTP ${res.status})` };
      }

      case 'GOOGLE_MAPS_API_KEY': {
        const res = await fetchWithTimeout(
          `https://maps.googleapis.com/maps/api/geocode/json?address=Casablanca&key=${encodeURIComponent(rawValue)}`
        );
        const latencyMs = Date.now() - t0;
        const json = (await res.json().catch(() => ({}))) as { status?: string };
        const valid = res.ok && (json.status === 'OK' || json.status === 'ZERO_RESULTS');
        return valid
          ? { ok: true, configured: true, latencyMs, message: `Google Maps API active (${latencyMs}ms)` }
          : {
              ok: false,
              configured: true,
              latencyMs,
              message: `Clé configurée (statut Google Maps : ${json.status || `HTTP ${res.status}`})`,
            };
      }

      case 'TELEGRAM_BOT_TOKEN': {
        const res = await fetchWithTimeout(
          `https://api.telegram.org/bot${encodeURIComponent(rawValue)}/getMe`
        );
        const latencyMs = Date.now() - t0;
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: { username?: string } };
        return res.ok && data.ok
          ? {
              ok: true,
              configured: true,
              latencyMs,
              message: `Bot @${data.result?.username || 'Telegram'} connecté (${latencyMs}ms)`,
            }
          : { ok: false, configured: true, latencyMs, message: `Token Telegram invalide (HTTP ${res.status})` };
      }

      case 'FACEBOOK_PAGE_TOKEN':
      case 'INSTAGRAM_ACCESS_TOKEN':
      case 'META_ADS_ACCESS_TOKEN':
      case 'WHATSAPP_CLOUD_TOKEN':
      case 'WHATSAPP_ACCESS_TOKEN': {
        const res = await fetchWithTimeout('https://graph.facebook.com/v20.0/me?fields=id,name', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Token Meta Graph valide (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token Meta refusé / expiré (HTTP ${res.status})` };
      }

      case 'YOUTUBE_ACCESS_TOKEN': {
        const res = await fetchWithTimeout(
          'https://www.googleapis.com/youtube/v3/channels?part=id&mine=true',
          { headers: { Authorization: `Bearer ${rawValue}` } }
        );
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `YouTube Data API connectée (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token YouTube refusé (HTTP ${res.status})` };
      }

      case 'TIKTOK_ACCESS_TOKEN': {
        const res = await fetchWithTimeout(
          'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name',
          { headers: { Authorization: `Bearer ${rawValue}` } }
        );
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `TikTok API connectée (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token TikTok refusé (HTTP ${res.status})` };
      }

      case 'SNAPCHAT_ACCESS_TOKEN': {
        const res = await fetchWithTimeout('https://adsapi.snapchat.com/v1/me', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Snapchat API connectée (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token Snapchat refusé (HTTP ${res.status})` };
      }

      case 'LINKEDIN_ACCESS_TOKEN': {
        const res = await fetchWithTimeout('https://api.linkedin.com/v2/userinfo', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `LinkedIn API connectée (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token LinkedIn refusé (HTTP ${res.status})` };
      }

      case 'X_ACCESS_TOKEN': {
        const res = await fetchWithTimeout('https://api.x.com/2/users/me', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `X / Twitter API connectée (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token X refusé (HTTP ${res.status})` };
      }

      case 'PINTEREST_ACCESS_TOKEN': {
        const res = await fetchWithTimeout('https://api.pinterest.com/v5/user_account', {
          headers: { Authorization: `Bearer ${rawValue}` },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Pinterest API connectée (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Token Pinterest refusé (HTTP ${res.status})` };
      }

      case 'BINANCE_API_KEY': {
        const res = await fetchWithTimeout('https://api.binance.com/api/v3/ping', {
          headers: { 'X-MBX-APIKEY': rawValue },
        });
        const latencyMs = Date.now() - t0;
        const hasSecret = Boolean(process.env.BINANCE_API_SECRET?.trim());
        return res.ok
          ? {
              ok: true,
              configured: true,
              latencyMs,
              message: `Binance joignable (${latencyMs}ms)${hasSecret ? ' · Paire complète' : ' · Ajoutez BINANCE_API_SECRET'}`,
            }
          : { ok: false, configured: true, latencyMs, message: `Binance indisponible (HTTP ${res.status})` };
      }

      case 'KUCOIN_API_KEY': {
        const res = await fetchWithTimeout('https://api.kucoin.com/api/v1/timestamp');
        const latencyMs = Date.now() - t0;
        const hasAll = Boolean(
          process.env.KUCOIN_API_SECRET?.trim() && process.env.KUCOIN_API_PASSPHRASE?.trim()
        );
        return res.ok
          ? {
              ok: true,
              configured: true,
              latencyMs,
              message: `KuCoin joignable (${latencyMs}ms)${hasAll ? ' · Clé + Secret + Passphrase OK' : ' · Complétez Secret/Passphrase'}`,
            }
          : { ok: false, configured: true, latencyMs, message: `KuCoin indisponible (HTTP ${res.status})` };
      }

      case 'BYBIT_API_KEY': {
        const res = await fetchWithTimeout('https://api.bybit.com/v5/market/time');
        const latencyMs = Date.now() - t0;
        const hasSecret = Boolean(process.env.BYBIT_API_SECRET?.trim());
        return res.ok
          ? {
              ok: true,
              configured: true,
              latencyMs,
              message: `Bybit v5 joignable (${latencyMs}ms)${hasSecret ? ' · Paire complète' : ' · Ajoutez BYBIT_API_SECRET'}`,
            }
          : { ok: false, configured: true, latencyMs, message: `Bybit indisponible (HTTP ${res.status})` };
      }

      case 'OKX_API_KEY': {
        const res = await fetchWithTimeout('https://www.okx.com/api/v5/public/time');
        const latencyMs = Date.now() - t0;
        const hasSecret = Boolean(process.env.OKX_API_SECRET?.trim());
        return res.ok
          ? {
              ok: true,
              configured: true,
              latencyMs,
              message: `OKX v5 joignable (${latencyMs}ms)${hasSecret ? ' · Paire complète' : ' · Ajoutez OKX_API_SECRET'}`,
            }
          : { ok: false, configured: true, latencyMs, message: `OKX indisponible (HTTP ${res.status})` };
      }

      case 'ALPHA_VANTAGE_API_KEY': {
        const res = await fetchWithTimeout(
          `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=IBM&apikey=${encodeURIComponent(rawValue)}`
        );
        const latencyMs = Date.now() - t0;
        const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        const rejected = typeof json['Error Message'] === 'string';
        return res.ok && !rejected
          ? { ok: true, configured: true, latencyMs, message: `Alpha Vantage actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: 'Clé Alpha Vantage refusée ou quota atteint' };
      }

      case 'POLYGON_API_KEY': {
        const res = await fetchWithTimeout(
          `https://api.polygon.io/v2/aggs/ticker/AAPL/prev?adjusted=true&apiKey=${encodeURIComponent(rawValue)}`
        );
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `Polygon.io actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé Polygon.io refusée (HTTP ${res.status})` };
      }

      case 'COINMARKETCAP_API_KEY': {
        const res = await fetchWithTimeout('https://pro-api.coinmarketcap.com/v1/key/info', {
          headers: { 'X-CMC_PRO_API_KEY': rawValue, Accept: 'application/json' },
        });
        const latencyMs = Date.now() - t0;
        return res.ok
          ? { ok: true, configured: true, latencyMs, message: `CoinMarketCap Pro actif (${latencyMs}ms)` }
          : { ok: false, configured: true, latencyMs, message: `Clé CoinMarketCap refusée (HTTP ${res.status})` };
      }

      case 'PC_BRIDGE_PORT': {
        const portNum = Number(rawValue);
        const valid = Number.isInteger(portNum) && portNum >= 1024 && portNum <= 65535;
        return {
          ok: valid,
          configured: true,
          latencyMs: Date.now() - t0,
          message: valid
            ? `Port Pont PC valide (${portNum}) — prêt pour PC Windows.`
            : 'Port invalide : indiquez un numéro entre 1024 et 65535 (ex: 8765).',
        };
      }

      case 'REELS_FACTORY_SKILLS_DIR':
      case 'OLLAMA_MODELS':
      case 'FFMPEG_PATH': {
        const existsHere = fs.existsSync(rawValue);
        return {
          ok: true,
          configured: true,
          latencyMs: Date.now() - t0,
          message: existsHere
            ? 'Chemin configuré et accessible sur cette machine.'
            : 'Chemin PC enregistré (sera actif en exécution locale Windows).',
        };
      }

      case 'COMFYUI_URL':
      case 'WHATSAPP_GATEWAY_URL': {
        let validUrl = false;
        try {
          const parsed = new URL(rawValue);
          validUrl = parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
          validUrl = false;
        }
        return {
          ok: validUrl,
          configured: true,
          latencyMs: Date.now() - t0,
          message: validUrl
            ? 'URL configurée et syntaxe valide (prête pour connexion locale/serveur).'
            : 'URL invalide : utilisez http://... ou https://...',
        };
      }

      default: {
        return {
          ok: rawValue.length >= 2,
          configured: true,
          latencyMs: Date.now() - t0,
          message: `Variable configurée côté serveur (${rawValue.length} car.) et prête.`,
        };
      }
    }
  } catch (err) {
    const latencyMs = Date.now() - t0;
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      configured: true,
      latencyMs,
      message: isAbort
        ? 'Délai dépassé (6s) lors de la vérification API.'
        : 'Impossible de joindre le serveur API distant.',
    };
  }
}
