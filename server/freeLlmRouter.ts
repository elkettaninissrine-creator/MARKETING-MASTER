import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import fs from 'node:fs';
import path from 'node:path';

export type FreeProviderId =
  | 'auto'
  | 'gemini'
  | 'gemini-pro'
  | 'gemini-lite'
  | 'gemini-25'
  | 'groq'
  | 'openrouter'
  | 'github'
  | 'huggingface'
  | 'mistral'
  | 'nvidia'
  | 'cohere'
  | 'sambanova'
  | 'deepseek'
  | 'together'
  | 'ollama'
  | 'uni';

export interface CustomUniFreeLlmApi {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  protocol: 'openai-compatible' | 'ollama-chat' | 'custom-json';
  authHeaderName: string;
  authPrefix: string;
  extraHeadersJson: string;
  enabled: boolean;
  isPrimaryUni: boolean;
  notes: string;
  updatedAt: string;
}

const UNI_APIS_FILE = path.resolve(process.cwd(), 'studio-workspace', '08_projets', 'custom_uni_free_llm_apis.json');

export function getCustomUniApis(): CustomUniFreeLlmApi[] {
  try {
    if (fs.existsSync(UNI_APIS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(UNI_APIS_FILE, 'utf-8')) as CustomUniFreeLlmApi[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to defaults
  }
  return [
    {
      id: 'uni-cerebras-free',
      name: 'API UNI · Cerebras Cloud Free (Llama 3.3 70B)',
      baseUrl: 'https://api.cerebras.ai/v1/chat/completions',
      apiKey: process.env.CEREBRAS_API_KEY?.trim() || '',
      model: 'llama-3.3-70b',
      protocol: 'openai-compatible',
      authHeaderName: 'Authorization',
      authPrefix: 'Bearer ',
      extraHeadersJson: '{}',
      enabled: true,
      isPrimaryUni: true,
      notes: 'Connecteur universel OpenAI-compatible pour toute API LLM gratuite externe ou locale.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'uni-local-vllm-lmstudio',
      name: 'API UNI · LM Studio / vLLM / LocalAI / KoboldCPP',
      baseUrl: 'http://127.0.0.1:1234/v1/chat/completions',
      apiKey: 'lm-studio',
      model: 'qwen3-8b-instruct',
      protocol: 'openai-compatible',
      authHeaderName: 'Authorization',
      authPrefix: 'Bearer ',
      extraHeadersJson: '{}',
      enabled: true,
      isPrimaryUni: false,
      notes: 'Serveur local compatible OpenAI sur port 1234 / 8080.',
      updatedAt: new Date().toISOString(),
    },
  ];
}

export function saveCustomUniApis(list: CustomUniFreeLlmApi[]): CustomUniFreeLlmApi[] {
  try {
    fs.mkdirSync(path.dirname(UNI_APIS_FILE), { recursive: true });
    fs.writeFileSync(UNI_APIS_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch {
    // ignore fs error
  }
  return list;
}

export interface ProviderStatus {
  id: Exclude<FreeProviderId, 'auto'>;
  name: string;
  model: string;
  envVar: string;
  configured: boolean;
  tier: string;
  apiBaseUrl: string;
  apiDocsUrl: string;
}

export interface LlmResult {
  text: string;
  providerUsed: Exclude<FreeProviderId, 'auto'>;
  providerName: string;
  model: string;
  latencyMs: number;
  fallbackChain: string[];
}

const REQUEST_TIMEOUT_MS = 28000;

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Dedicated v1beta client for free-tier Gemini 3.8 TTS & Voice Design models
export function getTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function getProviderStatuses(): ProviderStatus[] {
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  const hasGithub = Boolean(process.env.GITHUB_TOKEN?.trim());
  const hasHf = Boolean(process.env.HF_TOKEN?.trim());
  const hasMistral = Boolean(process.env.MISTRAL_API_KEY?.trim());
  const hasNvidia = Boolean(process.env.NVIDIA_API_KEY?.trim());
  const hasCohere = Boolean(process.env.COHERE_API_KEY?.trim());
  const hasSambaNova = Boolean(process.env.SAMBANOVA_API_KEY?.trim());
  const hasDeepSeek = Boolean(process.env.DEEPSEEK_API_KEY?.trim());
  const hasTogether = Boolean(process.env.TOGETHER_API_KEY?.trim());
  const hasOllama = Boolean(process.env.OLLAMA_BASE_URL?.trim()) || true;
  const uniList = getCustomUniApis();
  const activeUni = uniList.find((u) => u.enabled && u.isPrimaryUni) || uniList.find((u) => u.enabled) || uniList[0];
  const hasUni = Boolean(activeUni && activeUni.baseUrl.trim());

  return [
    {
      id: 'gemini',
      name: 'Google AI Studio Free (Flash Lite Ultra)',
      model: 'gemini-3.5-flash-lite',
      envVar: 'GEMINI_API_KEY',
      configured: hasGemini,
      tier: 'Gratuit · Ultra-rapide (550ms)',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'gemini-pro',
      name: 'Google AI Studio (3.5 Flash Stratégie)',
      model: 'gemini-3.5-flash',
      envVar: 'GEMINI_API_KEY',
      configured: hasGemini,
      tier: 'Avancé · Raisonnement & Copilote',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'gemini-lite',
      name: 'Google AI Studio Free (Flash Lite)',
      model: 'gemini-3.5-flash-lite',
      envVar: 'GEMINI_API_KEY',
      configured: hasGemini,
      tier: 'Gratuit · Ultra-rapide',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'gemini-25',
      name: 'Google AI Studio Free (Secours Lite)',
      model: 'gemini-3.5-flash-lite',
      envVar: 'GEMINI_API_KEY',
      configured: hasGemini,
      tier: 'Gratuit · Haute Stabilité',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'groq',
      name: 'Groq Free',
      model: 'llama-3.1-8b-instant',
      envVar: 'GROQ_API_KEY',
      configured: hasGroq,
      tier: 'Gratuit · Ultra rapide (LPU)',
      apiBaseUrl: 'https://api.groq.com/openai/v1/chat/completions',
      apiDocsUrl: 'https://console.groq.com/keys',
    },
    {
      id: 'openrouter',
      name: 'OpenRouter :free',
      model: 'openrouter/free',
      envVar: 'OPENROUTER_API_KEY',
      configured: hasOpenRouter,
      tier: 'Gratuit · Auto-Router :free',
      apiBaseUrl: 'https://openrouter.ai/api/v1/chat/completions',
      apiDocsUrl: 'https://openrouter.ai/keys',
    },
    {
      id: 'github',
      name: 'GitHub Models Free',
      model: 'openai/gpt-4o-mini',
      envVar: 'GITHUB_TOKEN',
      configured: hasGithub,
      tier: 'Gratuit · OpenAI / Llama via GitHub',
      apiBaseUrl: 'https://models.github.ai/inference/chat/completions',
      apiDocsUrl: 'https://github.com/settings/tokens',
    },
    {
      id: 'huggingface',
      name: 'Hugging Face Inference Free',
      model: 'Qwen/Qwen2.5-72B-Instruct',
      envVar: 'HF_TOKEN',
      configured: hasHf,
      tier: 'Gratuit · Open Source',
      apiBaseUrl: 'https://router.huggingface.co/v1/chat/completions',
      apiDocsUrl: 'https://huggingface.co/settings/tokens',
    },
    {
      id: 'mistral',
      name: 'Mistral AI Free Tier',
      model: 'mistral-small-latest',
      envVar: 'MISTRAL_API_KEY',
      configured: hasMistral,
      tier: 'Gratuit · Français natif',
      apiBaseUrl: 'https://api.mistral.ai/v1/chat/completions',
      apiDocsUrl: 'https://console.mistral.ai/api-keys',
    },
    {
      id: 'nvidia',
      name: 'NVIDIA NIM Free',
      model: 'meta/llama-3.3-70b-instruct',
      envVar: 'NVIDIA_API_KEY',
      configured: hasNvidia,
      tier: 'Gratuit · Crédits NIM Cloud',
      apiBaseUrl: 'https://integrate.api.nvidia.com/v1/chat/completions',
      apiDocsUrl: 'https://build.nvidia.com/',
    },
    {
      id: 'cohere',
      name: 'Cohere Free Tier',
      model: 'command-r-08-2024',
      envVar: 'COHERE_API_KEY',
      configured: hasCohere,
      tier: 'Gratuit · Copywriting Multilingue',
      apiBaseUrl: 'https://api.cohere.ai/compatibility/v1/chat/completions',
      apiDocsUrl: 'https://dashboard.cohere.com/api-keys',
    },
    {
      id: 'sambanova',
      name: 'SambaNova Cloud Free',
      model: 'Meta-Llama-3.3-70B-Instruct',
      envVar: 'SAMBANOVA_API_KEY',
      configured: hasSambaNova,
      tier: 'Gratuit · Haute capacité',
      apiBaseUrl: 'https://api.sambanova.ai/v1/chat/completions',
      apiDocsUrl: 'https://cloud.sambanova.ai/apis',
    },
    {
      id: 'deepseek',
      name: 'DeepSeek API',
      model: 'deepseek-chat',
      envVar: 'DEEPSEEK_API_KEY',
      configured: hasDeepSeek,
      tier: 'Optionnel · Raisonnement & Copy',
      apiBaseUrl: 'https://api.deepseek.com/chat/completions',
      apiDocsUrl: 'https://platform.deepseek.com/api_keys',
    },
    {
      id: 'together',
      name: 'Together AI Free',
      model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo-Free',
      envVar: 'TOGETHER_API_KEY',
      configured: hasTogether,
      tier: 'Gratuit · Llama 3.3 Turbo',
      apiBaseUrl: 'https://api.together.xyz/v1/chat/completions',
      apiDocsUrl: 'https://api.together.ai/settings/api-keys',
    },
    {
      id: 'ollama',
      name: 'Ollama Local (E:\\Ollama\\models)',
      model: process.env.OLLAMA_MODEL?.trim() || 'qwen3:8b',
      envVar: 'OLLAMA_BASE_URL',
      configured: hasOllama,
      tier: 'Local · 100% Hors-ligne (qwen3:8b)',
      apiBaseUrl: (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '') + '/api/chat',
      apiDocsUrl: 'https://ollama.com/download',
    },
    {
      id: 'uni',
      name: activeUni ? activeUni.name : 'API UNI (Connecteur Universel FreeLLMAPI)',
      model: activeUni ? activeUni.model : 'custom-free-llm',
      envVar: 'CUSTOM_UNI_API',
      configured: hasUni,
      tier: 'API UNI · Personnalisable (Cloud ou Local)',
      apiBaseUrl: activeUni ? activeUni.baseUrl : 'https://api.custom-llm.local/v1/chat/completions',
      apiDocsUrl: 'https://platform.openai.com/docs/api-reference/chat',
    },
  ];
}

export function getFreeAiCapabilities() {
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  const hasElevenLabs = Boolean(process.env.ELEVENLABS_API_KEY?.trim());
  const hasPexels = Boolean(process.env.PEXELS_API_KEY?.trim());
  const hasPixabay = Boolean(process.env.PIXABAY_API_KEY?.trim());
  const anyLlmActive = getProviderStatuses().some((p) => p.configured);

  return [
    {
      id: 'free-llm-router',
      category: 'Scripts & Copy',
      name: 'Routeur Multi-LLM (16 moteurs + API UNI + Bascule Auto)',
      model: 'gemini-4-hydrogen / neon / lite + 11 Free LLM + API UNI',
      envVar: 'GEMINI_API_KEY',
      active: anyLlmActive,
      tier: '100% Gratuit',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'free-chatbot',
      category: 'Copilote IA',
      name: 'Super-Agent Copilote Exécutif (14 Outils)',
      model: 'Auto Multi-LLM + Voix & Guidage',
      envVar: 'GEMINI_API_KEY',
      active: anyLlmActive,
      tier: '100% Gratuit',
      apiBaseUrl: '/api/assistant/execute',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'free-tts',
      category: 'Voix-Off',
      name: 'Synthèse Voix-Off WAV (Google AI Studio)',
      model: 'gemini-3.8-flash-lite-tts',
      envVar: 'GEMINI_API_KEY',
      active: hasGemini,
      tier: '100% Gratuit',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'free-voice-clone',
      category: 'Clonage Vocal',
      name: 'Clonage ADN Vocal & Design de Voix (AI Studio)',
      model: 'gemini-4-hydrogen + gemini-3.8-flash-tts',
      envVar: 'GEMINI_API_KEY',
      active: hasGemini,
      tier: '100% Gratuit',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'elevenlabs-clone',
      category: 'Clonage Vocal',
      name: 'ElevenLabs Voice & Clone (ukQHnED2bxj4q088aPco)',
      model: 'eleven_multilingual_v2',
      envVar: 'ELEVENLABS_API_KEY',
      active: hasElevenLabs,
      tier: hasElevenLabs ? 'Connecté (Secrets)' : 'Optionnel · Clé ElevenLabs',
      apiBaseUrl: 'https://api.elevenlabs.io/v1',
      apiDocsUrl: 'https://elevenlabs.io/app/settings/api-keys',
    },
    {
      id: 'free-transcribe',
      category: 'Sous-titres STT',
      name: 'Transcription Audio & Sous-Titres .SRT',
      model: 'gemini-3.5-transcribe',
      envVar: 'GEMINI_API_KEY',
      active: hasGemini,
      tier: '100% Gratuit',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'free-vision',
      category: 'Vision Produit',
      name: 'Analyse Photo Produit → Angles & Scripts Pub',
      model: 'gemini-4-hydrogen (Vision)',
      envVar: 'GEMINI_API_KEY',
      active: hasGemini,
      tier: '100% Gratuit',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'free-image-pollinations',
      category: 'Images IA',
      name: 'Générateur d’Images IA (Pollinations Flux)',
      model: 'flux-schnell (Sans clé API)',
      envVar: 'Aucune clé requise',
      active: true,
      tier: '100% Gratuit · Illimité',
      apiBaseUrl: 'https://image.pollinations.ai/prompt',
      apiDocsUrl: 'https://pollinations.ai/',
    },
    {
      id: 'free-image-gemini',
      category: 'Images IA',
      name: 'Google AI Studio Image Gen (Imagen / Gemini)',
      model: 'gemini-3.8-image / imagen-3',
      envVar: 'GEMINI_API_KEY',
      active: hasGemini,
      tier: 'Google AI Studio',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    {
      id: 'stock-pexels',
      category: 'Vidéos & Photos Stock',
      name: 'Pexels HD Stock Vidéos & Photos Gratuit',
      model: 'Pexels REST API v1',
      envVar: 'PEXELS_API_KEY',
      active: hasPexels,
      tier: 'Gratuit · 200 req/h',
      apiBaseUrl: 'https://api.pexels.com/videos/search',
      apiDocsUrl: 'https://www.pexels.com/api/new/',
    },
    {
      id: 'stock-pixabay',
      category: 'Vidéos & Photos Stock',
      name: 'Pixabay Stock Médias & Musiques Libre',
      model: 'Pixabay API v2',
      envVar: 'PIXABAY_API_KEY',
      active: hasPixabay,
      tier: 'Gratuit · Libre de droits',
      apiBaseUrl: 'https://pixabay.com/api/videos/',
      apiDocsUrl: 'https://pixabay.com/api/docs/',
    },
  ];
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiModel(
  model: string,
  prompt: string,
  systemInstruction: string,
  expectJson: boolean
): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) throw new Error('GEMINI_API_KEY non configurée');

  const config = {
    systemInstruction,
    ...(expectJson ? { responseMimeType: 'application/json' } : {}),
  };

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config,
      });
      const text = response.text?.trim();
      if (!text) throw new Error(`Réponse vide de ${model}`);
      return text;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (attempt === 0 && isTransient) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      throw err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Échec de ${model}`);
}

async function callOpenAiCompatibleFree(options: {
  url: string;
  apiKey: string | undefined;
  envLabel: string;
  providerLabel: string;
  model: string;
  prompt: string;
  systemInstruction: string;
  expectJson?: boolean;
  extraHeaders?: Record<string, string>;
}): Promise<string> {
  const key = options.apiKey?.trim();
  if (!key) throw new Error(`${options.envLabel} non configurée`);

  const res = await fetchWithTimeout(options.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      ...(options.extraHeaders || {}),
    },
    body: JSON.stringify({
      model: options.model,
      messages: [
        { role: 'system', content: options.systemInstruction },
        { role: 'user', content: options.prompt },
      ],
      ...(options.expectJson ? { response_format: { type: 'json_object' } } : {}),
      max_tokens: 2048,
    }),
  });

  if (!res.ok) {
    let detail = '';
    try {
      const rawErr = await res.text();
      if (rawErr) {
        try {
          const parsedErr = JSON.parse(rawErr) as {
            error?: { message?: string } | string;
            message?: string;
            detail?: string;
          };
          const msg =
            (typeof parsedErr.error === 'string'
              ? parsedErr.error
              : parsedErr.error?.message) ||
            parsedErr.message ||
            parsedErr.detail ||
            rawErr;
          detail = ` — ${String(msg).slice(0, 180)}`;
        } catch {
          detail = ` — ${rawErr.slice(0, 180)}`;
        }
      }
    } catch {
      // ignore body read error
    }
    throw new Error(`${options.providerLabel} HTTP ${res.status}${detail}`);
  }
  const rawBody = await res.text();
  let data: { choices?: { message?: { content?: string } }[] };
  try {
    data = JSON.parse(rawBody) as { choices?: { message?: { content?: string } }[] };
  } catch {
    throw new Error(
      `${options.providerLabel} réponse non-JSON (HTTP ${res.status}): ${rawBody.slice(0, 120)}`
    );
  }
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error(`Réponse vide de ${options.providerLabel}`);
  return text;
}

async function callOllamaLocal(
  prompt: string,
  systemInstruction: string,
  expectJson: boolean
): Promise<string> {
  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
  const model = process.env.OLLAMA_MODEL?.trim() || 'qwen3:8b';

  const res = await fetchWithTimeout(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      ...(expectJson ? { format: 'json' } : {}),
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama HTTP ${res.status}`);
  }
  const data = (await res.json()) as { message?: { content?: string } };
  const text = data.message?.content?.trim();
  if (!text) throw new Error('Réponse vide de Ollama');
  return text;
}

export async function callCustomUniApi(
  prompt: string,
  systemInstruction: string,
  expectJson: boolean,
  customId?: string
): Promise<{ text: string; apiUsed: CustomUniFreeLlmApi }> {
  const list = getCustomUniApis().filter((u) => u.enabled);
  const candidates = customId
    ? list.filter((u) => u.id === customId)
    : [
        ...list.filter((u) => u.isPrimaryUni),
        ...list.filter((u) => !u.isPrimaryUni),
      ];

  if (candidates.length === 0) {
    throw new Error('Aucune API UNI activée dans FreeLLMAPI.');
  }

  let lastErr: unknown;
  for (const api of candidates) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (api.apiKey && api.apiKey.trim()) {
        const headerName = api.authHeaderName?.trim() || 'Authorization';
        const prefix = api.authPrefix ?? 'Bearer ';
        headers[headerName] = `${prefix}${api.apiKey.trim()}`;
      }
      if (api.extraHeadersJson && api.extraHeadersJson.trim()) {
        try {
          const parsedHeaders = JSON.parse(api.extraHeadersJson) as Record<string, string>;
          Object.assign(headers, parsedHeaders);
        } catch {
          // ignore malformed extra headers JSON
        }
      }

      const bodyPayload =
        api.protocol === 'ollama-chat'
          ? {
              model: api.model,
              stream: false,
              ...(expectJson ? { format: 'json' } : {}),
              messages: [
                { role: 'system', content: systemInstruction },
                { role: 'user', content: prompt },
              ],
            }
          : {
              model: api.model,
              messages: [
                { role: 'system', content: systemInstruction },
                { role: 'user', content: prompt },
              ],
              ...(expectJson ? { response_format: { type: 'json_object' } } : {}),
              max_tokens: 2048,
            };

      const res = await fetchWithTimeout(api.baseUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(bodyPayload),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`${api.name} HTTP ${res.status}: ${errBody.slice(0, 140)}`);
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string }; text?: string }[];
        message?: { content?: string };
        response?: string;
        output?: string;
      };
      const text = (
        data.choices?.[0]?.message?.content ||
        data.choices?.[0]?.text ||
        data.message?.content ||
        data.response ||
        data.output ||
        ''
      ).trim();

      if (!text) throw new Error(`Réponse vide de ${api.name}`);
      return { text, apiUsed: api };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Échec de connexion API UNI');
}

export async function generateWithFreeRouter(options: {
  prompt: string;
  systemInstruction: string;
  preferredProvider?: FreeProviderId;
  expectJson?: boolean;
  strictSingleProvider?: boolean;
}): Promise<LlmResult> {
  const {
    prompt,
    systemInstruction,
    preferredProvider = 'auto',
    expectJson = false,
    strictSingleProvider = false,
  } = options;
  const statuses = getProviderStatuses();

  const defaultOrder: Exclude<FreeProviderId, 'auto'>[] = [
    'gemini',
    'gemini-lite',
    'gemini-25',
    'gemini-pro',
    'groq',
    'openrouter',
    'github',
    'huggingface',
    'mistral',
    'nvidia',
    'cohere',
    'sambanova',
    'deepseek',
    'together',
    'uni',
    'ollama',
  ];

  const queue: Exclude<FreeProviderId, 'auto'>[] =
    preferredProvider === 'auto'
      ? defaultOrder.filter((id) => statuses.find((s) => s.id === id)?.configured)
      : strictSingleProvider
      ? [preferredProvider]
      : [
          preferredProvider,
          ...defaultOrder.filter(
            (id) => id !== preferredProvider && statuses.find((s) => s.id === id)?.configured
          ),
        ];

  if (queue.length === 0) {
    throw new Error(
      'Aucun fournisseur LLM gratuit actif. Vérifiez GEMINI_API_KEY dans Settings > Secrets.'
    );
  }

  const errors: string[] = [];
  const fallbackChain: string[] = [];

  for (const providerId of queue) {
    const meta = statuses.find((s) => s.id === providerId)!;
    const started = Date.now();
    try {
      let text = '';
      if (providerId === 'gemini') {
        text = await callGeminiModel('gemini-3.5-flash-lite', prompt, systemInstruction, expectJson);
      } else if (providerId === 'gemini-pro') {
        text = await callGeminiModel('gemini-3.5-flash', prompt, systemInstruction, expectJson);
      } else if (providerId === 'gemini-lite') {
        text = await callGeminiModel('gemini-3.5-flash-lite', prompt, systemInstruction, expectJson);
      } else if (providerId === 'gemini-25') {
        text = await callGeminiModel('gemini-3.5-flash-lite', prompt, systemInstruction, expectJson);
      } else if (providerId === 'groq') {
        const groqModels = [
          'llama-3.1-8b-instant',
          'meta-llama/llama-4-scout-17b-16e-instruct',
          'qwen/qwen3-32b',
          'llama-3.3-70b-versatile',
        ];
        let groqErr: unknown;
        for (const groqModel of groqModels) {
          try {
            text = await callOpenAiCompatibleFree({
              url: 'https://api.groq.com/openai/v1/chat/completions',
              apiKey: process.env.GROQ_API_KEY,
              envLabel: 'GROQ_API_KEY',
              providerLabel: 'Groq',
              model: groqModel,
              prompt,
              systemInstruction,
              expectJson,
            });
            groqErr = undefined;
            break;
          } catch (e) {
            groqErr = e;
          }
        }
        if (groqErr) throw groqErr;
      } else if (providerId === 'openrouter') {
        text = await callOpenAiCompatibleFree({
          url: 'https://openrouter.ai/api/v1/chat/completions',
          apiKey: process.env.OPENROUTER_API_KEY,
          envLabel: 'OPENROUTER_API_KEY',
          providerLabel: 'OpenRouter',
          model: 'openrouter/free',
          prompt,
          systemInstruction,
          extraHeaders: {
            'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
            'X-Title': 'AdFlow Master Studio',
          },
        });
      } else if (providerId === 'github') {
        text = await callOpenAiCompatibleFree({
          url: 'https://models.github.ai/inference/chat/completions',
          apiKey: process.env.GITHUB_TOKEN,
          envLabel: 'GITHUB_TOKEN',
          providerLabel: 'GitHub Models',
          model: 'openai/gpt-4o-mini',
          prompt,
          systemInstruction,
          expectJson,
          extraHeaders: {
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          },
        });
      } else if (providerId === 'huggingface') {
        text = await callOpenAiCompatibleFree({
          url: 'https://router.huggingface.co/v1/chat/completions',
          apiKey: process.env.HF_TOKEN,
          envLabel: 'HF_TOKEN',
          providerLabel: 'Hugging Face',
          model: 'Qwen/Qwen2.5-72B-Instruct',
          prompt,
          systemInstruction,
        });
      } else if (providerId === 'mistral') {
        text = await callOpenAiCompatibleFree({
          url: 'https://api.mistral.ai/v1/chat/completions',
          apiKey: process.env.MISTRAL_API_KEY,
          envLabel: 'MISTRAL_API_KEY',
          providerLabel: 'Mistral',
          model: 'mistral-small-latest',
          prompt,
          systemInstruction,
          expectJson,
        });
      } else if (providerId === 'nvidia') {
        text = await callOpenAiCompatibleFree({
          url: 'https://integrate.api.nvidia.com/v1/chat/completions',
          apiKey: process.env.NVIDIA_API_KEY,
          envLabel: 'NVIDIA_API_KEY',
          providerLabel: 'NVIDIA NIM',
          model: 'meta/llama-3.3-70b-instruct',
          prompt,
          systemInstruction,
        });
      } else if (providerId === 'cohere') {
        text = await callOpenAiCompatibleFree({
          url: 'https://api.cohere.ai/compatibility/v1/chat/completions',
          apiKey: process.env.COHERE_API_KEY,
          envLabel: 'COHERE_API_KEY',
          providerLabel: 'Cohere',
          model: 'command-r-08-2024',
          prompt,
          systemInstruction,
        });
      } else if (providerId === 'sambanova') {
        text = await callOpenAiCompatibleFree({
          url: 'https://api.sambanova.ai/v1/chat/completions',
          apiKey: process.env.SAMBANOVA_API_KEY,
          envLabel: 'SAMBANOVA_API_KEY',
          providerLabel: 'SambaNova',
          model: 'Meta-Llama-3.3-70B-Instruct',
          prompt,
          systemInstruction,
          expectJson,
        });
      } else if (providerId === 'deepseek') {
        text = await callOpenAiCompatibleFree({
          url: 'https://api.deepseek.com/chat/completions',
          apiKey: process.env.DEEPSEEK_API_KEY,
          envLabel: 'DEEPSEEK_API_KEY',
          providerLabel: 'DeepSeek',
          model: 'deepseek-chat',
          prompt,
          systemInstruction,
          expectJson,
        });
      } else if (providerId === 'together') {
        text = await callOpenAiCompatibleFree({
          url: 'https://api.together.xyz/v1/chat/completions',
          apiKey: process.env.TOGETHER_API_KEY,
          envLabel: 'TOGETHER_API_KEY',
          providerLabel: 'Together AI',
          model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo-Free',
          prompt,
          systemInstruction,
        });
      } else if (providerId === 'uni') {
        const uniRes = await callCustomUniApi(prompt, systemInstruction, expectJson);
        text = uniRes.text;
      } else {
        text = await callOllamaLocal(prompt, systemInstruction, expectJson);
      }

      fallbackChain.push(`${meta.name} (OK)`);
      return {
        text,
        providerUsed: providerId,
        providerName: meta.name,
        model: meta.model,
        latencyMs: Date.now() - started,
        fallbackChain,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${meta.name}: ${msg}`);
      fallbackChain.push(`${meta.name} (fallback)`);
    }
  }

  throw new Error(`Échec de tous les fournisseurs gratuits — ${errors.join(' | ')}`);
}

export function extractJsonSafely<T>(raw: string): T {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const firstObj = candidate.indexOf('{');
    const lastObj = candidate.lastIndexOf('}');
    if (firstObj !== -1 && lastObj > firstObj) {
      return JSON.parse(candidate.slice(firstObj, lastObj + 1)) as T;
    }
    throw new Error('Impossible de lire le JSON renvoyé par le modèle.');
  }
}

export async function generateFreeVoiceover(options: {
  text: string;
  voiceName?: string;
  style?: string;
  useVoiceDesign?: boolean;
}): Promise<{ audioDataUrl: string; voiceName: string; model: string }> {
  const ttsAi = getTtsClient();
  if (!ttsAi) {
    throw new Error('GEMINI_API_KEY requise dans Settings > Secrets pour la voix-off gratuite.');
  }

  const allowedVoices = ['Kore', 'Puck', 'Zephyr', 'Charon', 'Fenrir'];
  const voiceName = allowedVoices.includes(options.voiceName || '') ? options.voiceName! : 'Kore';

  const modelsToTry = options.useVoiceDesign
    ? ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
    : ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];

  let lastErr: unknown;
  for (const model of modelsToTry) {
    try {
      const response = await ttsAi.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: options.text.slice(0, 1200),
                speechMetadata: {
                  style: options.style || 'Warm, energetic commercial narrator with clear diction',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) throw new Error(`Aucune piste audio générée par ${model}`);

      return {
        audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
        voiceName,
        model,
      };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error('Échec de génération audio TTS.');
}

// FREE Audio Transcription & SRT subtitle generator using gemini-3.5-transcribe (fallback gemini-4-hydrogen)
export async function transcribeAudioFree(options: {
  base64Data: string;
  mimeType: string;
  language?: string;
}): Promise<{ transcript: string; srt: string; model: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY requise dans Settings > Secrets pour la transcription gratuite.');
  }

  const cleanBase64 = options.base64Data.includes(',')
    ? options.base64Data.split(',')[1]
    : options.base64Data;
  const safeMime = options.mimeType || 'audio/wav';
  const prompt = `Transcribe this audio accurately (language hint: ${options.language || 'auto'}) and return STRICT valid JSON:
{
  "transcript": "Full clean text transcript",
  "srt": "1\\n00:00:00,000 --> 00:00:03,000\\nFirst subtitle line\\n\\n2\\n00:00:03,000 --> 00:00:06,000\\nSecond line"
}`;

  for (const model of ['gemini-3.5-flash-lite', 'gemini-3.5-flash']) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { data: cleanBase64, mimeType: safeMime } },
              { text: prompt },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
        },
      });
      const raw = response.text?.trim();
      if (!raw) continue;
      const parsed = extractJsonSafely<{ transcript?: string; srt?: string }>(raw);
      return {
        transcript: parsed.transcript || raw,
        srt: parsed.srt || `1\n00:00:00,000 --> 00:00:05,000\n${parsed.transcript || raw}\n`,
        model,
      };
    } catch {
      // fallback to next free model
    }
  }
  throw new Error('Impossible de transcrire ce fichier audio.');
}

// FREE Product Image Vision Analyzer using gemini-3.5-flash-lite
export async function analyzeProductImageFree(options: {
  base64Data: string;
  mimeType: string;
  language?: string;
}): Promise<{
  productName: string;
  category: string;
  visualHighlights: string[];
  recommendedHooks: string[];
  suggestedScript: string;
  model: string;
}> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY requise dans Settings > Secrets pour l’analyse visuelle gratuite.');
  }
  const cleanBase64 = options.base64Data.includes(',')
    ? options.base64Data.split(',')[1]
    : options.base64Data;
  const safeMime = options.mimeType || 'image/jpeg';

  let lastErr: unknown;
  for (const model of ['gemini-3.5-flash-lite', 'gemini-3.5-flash'] as const) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { data: cleanBase64, mimeType: safeMime } },
              {
                text: `Analyze this product image as a senior direct-response video creative director (output language: ${options.language || 'french'}). Return STRICT valid JSON:
{
  "productName": "Short marketable product title",
  "category": "Category",
  "visualHighlights": ["Highlight 1", "Highlight 2", "Highlight 3", "Highlight 4"],
  "recommendedHooks": ["Hook 1 (0-3s)", "Hook 2 (0-3s)", "Hook 3 (0-3s)"],
  "suggestedScript": "Complete 15-second spoken video ad script"
}`,
              },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
        },
      });

      const raw = response.text?.trim();
      if (!raw) throw new Error('Réponse vide de l’analyse vision.');
      const parsed = extractJsonSafely<{
        productName?: string;
        category?: string;
        visualHighlights?: string[];
        recommendedHooks?: string[];
        suggestedScript?: string;
      }>(raw);

      return {
        productName: parsed.productName || 'Produit Analysé',
        category: parsed.category || 'E-Commerce',
        visualHighlights: Array.isArray(parsed.visualHighlights) ? parsed.visualHighlights : [],
        recommendedHooks: Array.isArray(parsed.recommendedHooks) ? parsed.recommendedHooks : [],
        suggestedScript: parsed.suggestedScript || '',
        model,
      };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Impossible d’analyser cette image produit.');
}
