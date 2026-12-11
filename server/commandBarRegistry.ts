import fs from 'node:fs';
import path from 'node:path';
import { listUnifiedAgents, UnifiedAgentDefinition } from './agentRegistry.ts';
import {
  readExternalSkillsRegistry,
  resolveExternalSkillsDir,
} from './externalSkillsLoader.ts';
import { FreeProviderId, getCustomUniApis, getProviderStatuses } from './freeLlmRouter.ts';
import { getVideoPipelineHealth } from './videoGeneratorPipeline.ts';
import { WORKSPACE_ROOT } from './workspaceFolders.ts';

export type ModelEngineStatus = 'available' | 'local' | 'fallback';

export interface UnifiedModelEngineItem {
  id: string;
  label: string;
  shortLabel: string;
  group: 'auto' | 'llm' | 'media';
  providerId: FreeProviderId;
  mediaEngine?: string;
  modelName: string;
  description: string;
  status: ModelEngineStatus;
  statusLabel: 'Disponible' | 'Local' | 'Fallback';
  endpointUrl?: string;
}

export interface UnifiedSkillCatalogItem {
  id: string;
  name: string;
  category: string;
  description: string;
  promptSnippet: string;
  source: 'preset' | 'studio' | 'external' | 'workflow';
  active: boolean;
}

export interface AdminSkillLike {
  id: string;
  name: string;
  category: string;
  description?: string;
  promptSnippet?: string;
  active?: boolean;
}

export interface LocalDiscoveryReport {
  ollamaOnline: boolean;
  ollamaModels: string[];
  comfyUiOnline: boolean;
  comfyUiUrl: string;
  ffmpegAvailable: boolean;
  localReposDir: string;
  discoveredRepos: string[];
  reelsFactoryDir: string;
  reelsFactoryExists: boolean;
  discoveredWorkflows: string[];
}

export const CORE_COMMAND_BAR_SKILLS: UnifiedSkillCatalogItem[] = [
  {
    id: 'skill-reels-factory',
    name: 'Reels Factory',
    category: 'Montage',
    description: 'Production rapide de Reels/Shorts/TikTok 9:16 avec hooks 0-3s, coupes dynamiques 1.8s et CTA fort.',
    promptSnippet:
      'Applique la méthode Reels Factory : format vertical 9:16, hook visuel et verbal en moins de 3 secondes, coupes toutes les 1.8s, sous-titres lisibles en zone sûre et CTA direct.',
    source: 'preset',
    active: true,
  },
  {
    id: 'skill-video-pub',
    name: 'Vidéo Pub',
    category: 'Marketing',
    description: 'Structure publicitaire haute conversion (Hook → Problème → Démo Produit → Preuve → Offre & Urgence).',
    promptSnippet:
      'Structure la vidéo comme une publicité Direct-Response haute conversion : accroche chiffrée, démonstration produit claire, bénéfices concrets, preuve sociale et appel à l’action irrésistible.',
    source: 'preset',
    active: true,
  },
  {
    id: 'skill-voice-over',
    name: 'Voice-Over',
    category: 'Voix IA',
    description: 'Script oral fluide calibré pour ElevenLabs (eleven_multilingual_v2) et Google AI Studio TTS.',
    promptSnippet:
      'Rédige une narration orale naturelle avec ponctuation respiratoire (...), phrases courtes rythmées et prononciation propre pour ElevenLabs / TTS.',
    source: 'preset',
    active: true,
  },
  {
    id: 'skill-montage-ffmpeg',
    name: 'Montage FFmpeg',
    category: 'Montage',
    description: 'Assemblage MP4 H.264/AAC garanti, recadrage 9:16/4:5/1:1/16:9, mixage audio et vérification ffprobe.',
    promptSnippet:
      'Garantis un rendu vidéo réel FFmpeg H.264/AAC valide (taille > 0 octet, vérifié par ffprobe), cadrage safe-zone propre et mixage voix-off + musique équilibré.',
    source: 'preset',
    active: true,
  },
  {
    id: 'skill-workflows-n8n',
    name: 'Workflows n8n',
    category: 'Automatisation',
    description: 'Orchestration nodale n8n (Trigger → IA → Voix → Vidéo → Publication 10 Réseaux → CRM).',
    promptSnippet:
      'Décompose l’exécution en workflow nodal n8n automatisable et prêt à synchroniser dans 07_workflows/ avec gestion d’erreurs et webhooks sécurisés.',
    source: 'preset',
    active: true,
  },
  {
    id: 'skill-publish-10-networks',
    name: 'Publication 10 Réseaux',
    category: 'Marketing',
    description: 'Adaptation native des légendes, hashtags SEO et formats pour Facebook, IG, TikTok, YT, WA, LinkedIn, X, Snap, Pinterest et Telegram.',
    promptSnippet:
      'Adapte chaque livrable aux 10 réseaux sociaux avec formats natifs (Reels, Stories, Shorts, Posts, WhatsApp), hashtags SEO ciblés et horaires optimaux.',
    source: 'preset',
    active: true,
  },
];

function validateDisplayUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    if (host === '169.254.169.254' || host === 'metadata.google.internal') return undefined;
    if (parsed.protocol === 'https:') return parsed.toString();
    if (parsed.protocol === 'http:' && (host === '127.0.0.1' || host === 'localhost')) {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

async function probeLocalOllama(): Promise<{ online: boolean; models: string[]; url: string }> {
  const baseUrl =
    validateDisplayUrl(process.env.OLLAMA_BASE_URL?.trim()) || 'http://127.0.0.1:11434';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 900);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/tags`, {
      signal: controller.signal,
    });
    if (!res.ok) return { online: false, models: [], url: baseUrl };
    const data = (await res.json()) as { models?: Array<{ name?: string }> };
    const models = Array.isArray(data.models)
      ? data.models.map((m) => String(m.name || '')).filter(Boolean)
      : [];
    return { online: true, models, url: baseUrl };
  } catch {
    return { online: false, models: [], url: baseUrl };
  } finally {
    clearTimeout(timer);
  }
}

function scanLocalDirectories(): {
  localReposDir: string;
  discoveredRepos: string[];
  reelsFactoryDir: string;
  reelsFactoryExists: boolean;
  discoveredWorkflows: string[];
} {
  const localReposDir =
    process.env.VIDEO_AI_REPOS_DIR?.trim() || 'E:\\MARKETING-MASTER\\modules\\video-ai-repos';
  const discoveredRepos: string[] = [];
  for (const dir of [localReposDir, path.resolve(process.cwd(), 'modules')]) {
    try {
      if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.isDirectory() && !entry.name.startsWith('.')) {
            discoveredRepos.push(entry.name);
          }
        }
      }
    } catch {
      // ignore inaccessible directory
    }
  }

  const resolvedSkills = resolveExternalSkillsDir();
  const reelsFactoryDir = resolvedSkills.resolvedPath;
  const reelsFactoryExists = resolvedSkills.exists;

  const discoveredWorkflows: string[] = [];
  const wfDir = path.join(WORKSPACE_ROOT, '07_workflows');
  try {
    if (fs.existsSync(wfDir)) {
      for (const f of fs.readdirSync(wfDir)) {
        if (f.endsWith('.json') && !f.startsWith('custom_')) {
          discoveredWorkflows.push(f);
        }
      }
    }
  } catch {
    // ignore
  }

  return {
    localReposDir,
    discoveredRepos: Array.from(new Set(discoveredRepos)).slice(0, 30),
    reelsFactoryDir,
    reelsFactoryExists,
    discoveredWorkflows: discoveredWorkflows.slice(0, 20),
  };
}

export async function buildUnifiedModelsCatalog(): Promise<{
  models: UnifiedModelEngineItem[];
  ollama: { online: boolean; models: string[]; url: string };
  videoHealth: Awaited<ReturnType<typeof getVideoPipelineHealth>>;
}> {
  const providers = getProviderStatuses();
  const customUnis = getCustomUniApis();
  const [videoHealth, ollama] = await Promise.all([getVideoPipelineHealth(), probeLocalOllama()]);

  const items: UnifiedModelEngineItem[] = [
    {
      id: 'auto',
      label: 'Auto (Multi-LLM + Fallback quota)',
      shortLabel: 'Auto',
      group: 'auto',
      providerId: 'auto',
      modelName: 'Smart Multi-LLM Router',
      description: 'Sélectionne automatiquement le meilleur LLM gratuit disponible avec bascule anti-quota.',
      status: 'available',
      statusLabel: 'Disponible',
    },
  ];

  // 1. All LLMs from server-side router (zero secrets exposed)
  const providerFriendlyNames: Partial<Record<string, { label: string; shortLabel: string; desc: string }>> = {
    gemini: {
      label: 'Gemini Flash (Rapide & Multimodal)',
      shortLabel: 'Gemini Flash',
      desc: 'Google Gemini Flash via clé serveur avec fallback automatique.',
    },
    'gemini-pro': {
      label: 'Gemini Pro (Raisonnement Avancé)',
      shortLabel: 'Gemini Pro',
      desc: 'Google Gemini Pro pour stratégie complexe, architecture & code.',
    },
    'gemini-lite': {
      label: 'Gemini Flash Lite (Ultra-Rapide)',
      shortLabel: 'Gemini Lite',
      desc: 'Latence minimale pour tâches rapides et lots massifs.',
    },
    openrouter: {
      label: 'Nous Hermes 3 / OpenRouter Free',
      shortLabel: 'Nous Hermes 3',
      desc: 'Routage OpenRouter (Nous Hermes 3, Llama, Qwen, DeepSeek).',
    },
    groq: {
      label: 'Groq · Llama 3.3 70B Versatile',
      shortLabel: 'Groq Llama 70B',
      desc: 'Inférence ultra-rapide LPU pour scripts et orchestration.',
    },
    ollama: {
      label: ollama.online && ollama.models.length > 0
        ? `Qwen / Ollama Local (${ollama.models.slice(0, 2).join(', ')})`
        : 'Qwen / Ollama Local (127.0.0.1:11434)',
      shortLabel: 'Qwen / Ollama',
      desc: ollama.online
        ? `Ollama détecté en ligne (${ollama.models.length} modèle(s) local/locaux).`
        : 'Exécution locale sans quota (bascule auto vers Cloud si Ollama est arrêté).',
    },
  };

  for (const p of providers) {
    const isOllama = p.id === 'ollama';
    const isLocal = isOllama || /127\.0\.0\.1|localhost/i.test(p.apiBaseUrl || '');
    const status: ModelEngineStatus = isOllama
      ? ollama.online
        ? 'local'
        : 'fallback'
      : isLocal
      ? 'local'
      : p.configured
      ? 'available'
      : 'fallback';
    const friendly = providerFriendlyNames[p.id];
    items.push({
      id: `llm:${p.id}`,
      label: friendly?.label || `${p.name} (${p.model})`,
      shortLabel: friendly?.shortLabel || p.name.split(' ')[0],
      group: 'llm',
      providerId: p.id,
      modelName: p.model,
      description: friendly?.desc || `${p.tier} · Modèle ${p.model}`,
      status,
      statusLabel: status === 'local' ? 'Local' : status === 'available' ? 'Disponible' : 'Fallback',
      endpointUrl: validateDisplayUrl(p.apiBaseUrl),
    });
  }

  // Append enabled custom UNI endpoints (e.g. Cerebras, LM Studio) if distinct
  for (const uni of customUnis.filter((u) => u.enabled)) {
    const isLocal = /127\.0\.0\.1|localhost/i.test(uni.baseUrl || '');
    const status: ModelEngineStatus = isLocal ? 'local' : uni.apiKey ? 'available' : 'fallback';
    items.push({
      id: `uni:${uni.id}`,
      label: `${uni.name} (${uni.model})`,
      shortLabel: uni.model.slice(0, 18),
      group: 'llm',
      providerId: 'uni',
      modelName: uni.model,
      description: uni.notes || 'Endpoint UNI compatible OpenAI.',
      status,
      statusLabel: status === 'local' ? 'Local' : status === 'available' ? 'Disponible' : 'Fallback',
      endpointUrl: validateDisplayUrl(uni.baseUrl),
    });
  }

  // 2. Media, Video, Image & Voice Engines (checked server-side only)
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasSeedance = Boolean(
    process.env.SEEDANCE_API_KEY?.trim() ||
      process.env.KLING_API_KEY?.trim() ||
      process.env.FAL_KEY?.trim() ||
      process.env.REPLICATE_API_TOKEN?.trim()
  );
  const comfyUrl = validateDisplayUrl(videoHealth.comfyui.url) || 'http://127.0.0.1:8188';

  const mediaEngines: UnifiedModelEngineItem[] = [
    {
      id: 'media:veo2',
      label: 'Veo 2 · Génération Vidéo IA Cinéma',
      shortLabel: 'Veo 2',
      group: 'media',
      providerId: 'auto',
      mediaEngine: 'veo2',
      modelName: 'veo-2.0-generate',
      description: 'Direction artistique style Veo 2 avec fallback automatique Pexels + FFmpeg.',
      status: hasGemini ? 'available' : 'fallback',
      statusLabel: hasGemini ? 'Disponible' : 'Fallback',
      endpointUrl: 'https://ai.google.dev',
    },
    {
      id: 'media:seedance',
      label: 'Seedance · Vidéo IA Dynamique',
      shortLabel: 'Seedance',
      group: 'media',
      providerId: 'auto',
      mediaEngine: 'seedance',
      modelName: 'seedance-pro',
      description: 'Mouvements cinématiques Seedance avec fallback automatique garanti MP4.',
      status: hasSeedance ? 'available' : 'fallback',
      statusLabel: hasSeedance ? 'Disponible' : 'Fallback',
    },
    {
      id: 'media:comfyui',
      label: `ComfyUI Local (${comfyUrl.replace(/^https?:\/\//, '')})`,
      shortLabel: 'ComfyUI 8188',
      group: 'media',
      providerId: 'auto',
      mediaEngine: 'comfyui',
      modelName: 'ComfyUI Workflow API',
      description: videoHealth.comfyui.online
        ? 'ComfyUI détecté en ligne sur 127.0.0.1:8188 — rendu local actif.'
        : 'ComfyUI local (http://127.0.0.1:8188) — bascule auto vers Pexels/FFmpeg si éteint.',
      status: videoHealth.comfyui.online ? 'local' : 'fallback',
      statusLabel: videoHealth.comfyui.online ? 'Local' : 'Fallback',
      endpointUrl: comfyUrl,
    },
    {
      id: 'media:wan21',
      label: 'Wan 2.1 / WanGP Vidéo Locale',
      shortLabel: 'Wan 2.1',
      group: 'media',
      providerId: 'auto',
      mediaEngine: 'wan21',
      modelName: 'Wan2.1-T2V/I2V',
      description: 'Moteur vidéo open-source Wan 2.1 via ComfyUI / E:\\MARKETING-MASTER\\modules\\video-ai-repos.',
      status: videoHealth.comfyui.online ? 'local' : 'fallback',
      statusLabel: videoHealth.comfyui.online ? 'Local' : 'Fallback',
      endpointUrl: comfyUrl,
    },
    {
      id: 'media:pollinations',
      label: 'Pollinations AI · Images & Visuels Gratuits',
      shortLabel: 'Pollinations',
      group: 'media',
      providerId: 'auto',
      mediaEngine: 'pollinations',
      modelName: 'flux / pollinations',
      description: 'Génération visuelle rapide sans clé API requise pour illustrations et scènes.',
      status: 'available',
      statusLabel: 'Disponible',
      endpointUrl: 'https://image.pollinations.ai',
    },
    {
      id: 'media:pexels',
      label: 'Pexels Stock HD/4K (Clips Réels)',
      shortLabel: 'Pexels HD',
      group: 'media',
      providerId: 'auto',
      mediaEngine: 'pexels',
      modelName: 'pexels-video-api',
      description: 'Sourcing automatique de vrais plans vidéo HD/4K assemblés par FFmpeg.',
      status: videoHealth.pexels.configured ? 'available' : 'fallback',
      statusLabel: videoHealth.pexels.configured ? 'Disponible' : 'Fallback',
      endpointUrl: 'https://www.pexels.com/api/',
    },
    {
      id: 'media:elevenlabs',
      label: 'ElevenLabs · Voix-Off & Clonage Pro',
      shortLabel: 'ElevenLabs',
      group: 'media',
      providerId: 'auto',
      mediaEngine: 'elevenlabs',
      modelName: 'eleven_multilingual_v2',
      description: 'Synthèse vocale studio ElevenLabs avec fallback Google AI Studio TTS.',
      status: videoHealth.elevenlabs.configured ? 'available' : 'fallback',
      statusLabel: videoHealth.elevenlabs.configured ? 'Disponible' : 'Fallback',
      endpointUrl: 'https://api.elevenlabs.io',
    },
    {
      id: 'media:ffmpeg',
      label: 'FFmpeg + ffprobe Natif (MP4 Garanti)',
      shortLabel: 'FFmpeg MP4',
      group: 'media',
      providerId: 'auto',
      mediaEngine: 'ffmpeg',
      modelName: videoHealth.ffmpeg.version || 'ffmpeg',
      description: 'Encodage H.264/AAC natif et contrôle intégrité ffprobe anti-fichier vide.',
      status: videoHealth.ffmpeg.available ? 'local' : 'fallback',
      statusLabel: videoHealth.ffmpeg.available ? 'Local' : 'Fallback',
    },
  ];

  return { models: [...items, ...mediaEngines], ollama, videoHealth };
}

export function buildUnifiedSkillsCatalog(adminSkills: AdminSkillLike[] = []): UnifiedSkillCatalogItem[] {
  const seen = new Set<string>();
  const merged: UnifiedSkillCatalogItem[] = [];

  const pushUnique = (skill: UnifiedSkillCatalogItem) => {
    const key = skill.name.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    merged.push(skill);
  };

  // 1. Core quick command-bar skills first
  for (const core of CORE_COMMAND_BAR_SKILLS) {
    pushUnique(core);
  }

  // 2. Studio admin skills
  for (const s of adminSkills) {
    if (!s || !s.name) continue;
    pushUnique({
      id: s.id,
      name: s.name,
      category: s.category || 'Marketing',
      description: s.description || '',
      promptSnippet: s.promptSnippet || s.description || s.name,
      source: 'studio',
      active: s.active !== false,
    });
  }

  // 3. External SKILLLS registry (REELS FACTORY / imported)
  for (const ext of readExternalSkillsRegistry()) {
    if (!ext || !ext.name) continue;
    pushUnique({
      id: ext.id,
      name: ext.name,
      category: ext.category || 'Custom',
      description: ext.description || '',
      promptSnippet: ext.system_instructions || ext.promptSnippet || ext.description || ext.name,
      source: 'external',
      active: ext.active !== false,
    });
  }

  return merged;
}

export async function getUnifiedCommandBarRegistry(adminSkills: AdminSkillLike[] = []): Promise<{
  agents: UnifiedAgentDefinition[];
  models: UnifiedModelEngineItem[];
  skills: UnifiedSkillCatalogItem[];
  discovery: LocalDiscoveryReport;
  counts: {
    agentsTotal: number;
    agentsActive: number;
    modelsTotal: number;
    skillsTotal: number;
  };
}> {
  const agents = listUnifiedAgents();
  const { models, ollama, videoHealth } = await buildUnifiedModelsCatalog();
  const skills = buildUnifiedSkillsCatalog(adminSkills);
  const localScan = scanLocalDirectories();

  return {
    agents,
    models,
    skills,
    discovery: {
      ollamaOnline: ollama.online,
      ollamaModels: ollama.models,
      comfyUiOnline: videoHealth.comfyui.online,
      comfyUiUrl: videoHealth.comfyui.url,
      ffmpegAvailable: videoHealth.ffmpeg.available,
      localReposDir: localScan.localReposDir,
      discoveredRepos: localScan.discoveredRepos,
      reelsFactoryDir: localScan.reelsFactoryDir,
      reelsFactoryExists: localScan.reelsFactoryExists,
      discoveredWorkflows: localScan.discoveredWorkflows,
    },
    counts: {
      agentsTotal: agents.length,
      agentsActive: agents.filter((a) => a.active).length,
      modelsTotal: models.length,
      skillsTotal: skills.length,
    },
  };
}
