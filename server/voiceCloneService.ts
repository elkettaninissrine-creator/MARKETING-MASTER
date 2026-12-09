import fs from 'fs';
import path from 'path';
import {
  extractJsonSafely,
  generateFreeVoiceover,
  getGeminiClient,
} from './freeLlmRouter.ts';
import { saveBase64ToWorkspaceFolder } from './workspaceFolders.ts';

export type VoiceEngineId = 'aistudio' | 'elevenlabs';

export const DEFAULT_ELEVENLABS_VOICE_ID = 'ukQHnED2bxj4q088aPco';
export const DEFAULT_ELEVENLABS_VOICE_URL =
  'https://elevenlabs.io/voices/ukQHnED2bxj4q088aPco';

export interface ClonedVoiceProfile {
  id: string;
  name: string;
  engine: VoiceEngineId;
  description: string;
  /** For AI Studio Free Voice Clone: mapped base voice + extracted vocal DNA style prompt */
  baseVoiceName: string;
  voiceDnaStyle: string;
  /** For ElevenLabs Instant Voice Clone or Selected Voice URL: real ElevenLabs voice_id */
  elevenLabsVoiceId?: string;
  elevenLabsVoiceUrl?: string;
  /** Archived sample URL in studio-workspace/05_audio/ */
  sampleUrl?: string;
  createdAt: string;
}

const VOICES_FILE = path.resolve(process.cwd(), '.adflow-cloned-voices.json');
let clonedVoices: ClonedVoiceProfile[] = [];
let loaded = false;

function ensureDefaultChosenVoice(): void {
  const exists = clonedVoices.some(
    (v) => v.elevenLabsVoiceId === DEFAULT_ELEVENLABS_VOICE_ID
  );
  if (!exists) {
    clonedVoices.unshift({
      id: 'vc-el-default-chosen',
      name: 'Ma Voix Choisie ElevenLabs',
      engine: 'elevenlabs',
      description: 'Voix ElevenLabs sélectionnée par défaut (eleven_multilingual_v2)',
      baseVoiceName: 'Kore',
      voiceDnaStyle: 'ElevenLabs Chosen Voice',
      elevenLabsVoiceId: DEFAULT_ELEVENLABS_VOICE_ID,
      elevenLabsVoiceUrl: DEFAULT_ELEVENLABS_VOICE_URL,
      createdAt: new Date().toISOString(),
    });
    saveVoices();
  }
}

function ensureLoaded(): void {
  if (loaded) return;
  loaded = true;
  try {
    if (fs.existsSync(VOICES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VOICES_FILE, 'utf-8')) as ClonedVoiceProfile[];
      if (Array.isArray(parsed)) clonedVoices = parsed;
    }
  } catch {
    clonedVoices = [];
  }
  ensureDefaultChosenVoice();
}

function saveVoices(): void {
  try {
    fs.writeFileSync(VOICES_FILE, JSON.stringify(clonedVoices, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist cloned voices:', err);
  }
}

export function parseElevenLabsVoiceInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Match https://elevenlabs.io/voices/ukQHnED2bxj4q088aPco or /voice-library?voiceId=...
  const pathMatch = trimmed.match(/elevenlabs\.io\/(?:app\/)?voices\/([A-Za-z0-9_-]{8,64})/i);
  if (pathMatch?.[1]) return pathMatch[1];

  const queryMatch = trimmed.match(/[?&]voiceId=([A-Za-z0-9_-]{8,64})/i);
  if (queryMatch?.[1]) return queryMatch[1];

  if (/^[A-Za-z0-9_-]{8,64}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function addCustomElevenLabsVoice(options: {
  urlOrId: string;
  name?: string;
  description?: string;
}): ClonedVoiceProfile {
  ensureLoaded();
  const voiceId = parseElevenLabsVoiceInput(options.urlOrId);
  if (!voiceId) {
    throw new Error(
      'Lien ou ID de voix ElevenLabs invalide. Exemple : https://elevenlabs.io/voices/ukQHnED2bxj4q088aPco'
    );
  }

  const existing = clonedVoices.find((v) => v.elevenLabsVoiceId === voiceId);
  if (existing) {
    if (options.name?.trim()) existing.name = options.name.trim().slice(0, 60);
    if (options.description?.trim()) existing.description = options.description.trim().slice(0, 140);
    saveVoices();
    return existing;
  }

  const profile: ClonedVoiceProfile = {
    id: `vc-el-${Date.now()}`,
    name: options.name?.trim().slice(0, 60) || `Voix ElevenLabs (${voiceId.slice(0, 8)})`,
    engine: 'elevenlabs',
    description:
      options.description?.trim() || 'Voix ElevenLabs ajoutée par lien direct (eleven_multilingual_v2)',
    baseVoiceName: 'Kore',
    voiceDnaStyle: 'ElevenLabs Direct Voice',
    elevenLabsVoiceId: voiceId,
    elevenLabsVoiceUrl: `https://elevenlabs.io/voices/${voiceId}`,
    createdAt: new Date().toISOString(),
  };

  clonedVoices = [profile, ...clonedVoices];
  saveVoices();
  return profile;
}

export async function testElevenLabsConnection(voiceIdOrUrl?: string): Promise<{
  ok: boolean;
  message: string;
  voiceId: string;
  voiceName?: string;
  previewUrl?: string;
  latencyMs: number;
  apiBaseUrl: string;
  voiceUrl: string;
}> {
  const voiceId =
    (voiceIdOrUrl ? parseElevenLabsVoiceInput(voiceIdOrUrl) : null) ||
    DEFAULT_ELEVENLABS_VOICE_ID;
  const voiceUrl = `https://elevenlabs.io/voices/${voiceId}`;
  const apiBaseUrl = 'https://api.elevenlabs.io/v1';
  const started = Date.now();

  const elKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!elKey) {
    return {
      ok: false,
      message:
        'Voix ukQHnED2bxj4q088aPco prête, mais ELEVENLABS_API_KEY est absente. Ajoutez votre clé ElevenLabs dans Settings > Secrets puis cliquez à nouveau sur Tester.',
      voiceId,
      latencyMs: Date.now() - started,
      apiBaseUrl,
      voiceUrl,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`${apiBaseUrl}/voices/${encodeURIComponent(voiceId)}`, {
      headers: { 'xi-api-key': elKey },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const missingPerm = errText.includes('missing the permission');
      return {
        ok: false,
        message: missingPerm
          ? `Clé ElevenLabs active, mais permission « voices_read » manquante : cochez Voices (Read) + Text to Speech sur elevenlabs.io/app/settings/api-keys.`
          : `ElevenLabs HTTP ${res.status} — ${errText.slice(0, 140) || 'Vérifiez ELEVENLABS_API_KEY ou les permissions de cette voix.'}`,
        voiceId,
        latencyMs: Date.now() - started,
        apiBaseUrl,
        voiceUrl,
      };
    }

    const data = (await res.json()) as { name?: string; preview_url?: string };
    return {
      ok: true,
      message: `Connecté à ElevenLabs · Voix « ${data.name || voiceId} » prête pour la synthèse !`,
      voiceId,
      voiceName: data.name || voiceId,
      previewUrl: data.preview_url,
      latencyMs: Date.now() - started,
      apiBaseUrl,
      voiceUrl,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Erreur de connexion ElevenLabs.',
      voiceId,
      latencyMs: Date.now() - started,
      apiBaseUrl,
      voiceUrl,
    };
  }
}

export function getVoiceEngineStatuses() {
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );
  const hasElevenLabs = Boolean(process.env.ELEVENLABS_API_KEY?.trim());
  return {
    aistudio: {
      id: 'aistudio' as const,
      name: 'Google AI Studio Voice Clone & TTS',
      envVar: 'GEMINI_API_KEY',
      configured: hasGemini,
      tier: '100% Gratuit · Clonage ADN Vocal + gemini-3.8-flash-tts',
      apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      apiDocsUrl: 'https://aistudio.google.com/apikey',
    },
    elevenlabs: {
      id: 'elevenlabs' as const,
      name: 'ElevenLabs Voice & Instant Cloning',
      envVar: 'ELEVENLABS_API_KEY',
      configured: hasElevenLabs,
      tier: hasElevenLabs
        ? 'Connecté via Settings > Secrets · eleven_multilingual_v2'
        : 'Ajoutez ELEVENLABS_API_KEY dans Settings > Secrets · Voix choisie pré-chargée',
      apiBaseUrl: 'https://api.elevenlabs.io/v1',
      apiDocsUrl: 'https://elevenlabs.io/app/settings/api-keys',
      defaultVoiceId: DEFAULT_ELEVENLABS_VOICE_ID,
      defaultVoiceUrl: DEFAULT_ELEVENLABS_VOICE_URL,
    },
  };
}

export async function listAllClonedVoices(): Promise<{
  localVoices: ClonedVoiceProfile[];
  elevenLabsVoices: Array<{ voice_id: string; name: string; category: string }>;
}> {
  ensureLoaded();
  let elevenLabsVoices: Array<{ voice_id: string; name: string; category: string }> = [
    {
      voice_id: DEFAULT_ELEVENLABS_VOICE_ID,
      name: 'Ma Voix Choisie (ukQHnED2...)',
      category: 'selected',
    },
  ];

  const elKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (elKey) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: { 'xi-api-key': elKey },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as {
          voices?: Array<{ voice_id: string; name: string; category?: string }>;
        };
        const fetched = (data.voices || []).slice(0, 30).map((v) => ({
          voice_id: v.voice_id,
          name: v.name,
          category: v.category || 'cloned',
        }));
        const hasChosen = fetched.some((v) => v.voice_id === DEFAULT_ELEVENLABS_VOICE_ID);
        elevenLabsVoices = hasChosen
          ? fetched
          : [elevenLabsVoices[0], ...fetched];
      }
    } catch {
      // Keep default chosen voice even if remote list fails
    }
  }

  return { localVoices: clonedVoices, elevenLabsVoices };
}

export function deleteClonedVoice(id: string): boolean {
  ensureLoaded();
  const before = clonedVoices.length;
  clonedVoices = clonedVoices.filter((v) => v.id !== id);
  saveVoices();
  return clonedVoices.length < before;
}

/**
 * Clones a voice from an uploaded/recorded audio sample using:
 *  - 'elevenlabs': Real ElevenLabs Instant Voice Clone API (POST /v1/voices/add)
 *  - 'aistudio': 100% FREE Google AI Studio Voice DNA Extraction + gemini-3.8-flash-tts Voice Design
 */
export async function cloneVoiceFromSample(options: {
  name: string;
  engine: VoiceEngineId;
  audioBase64: string;
  mimeType: string;
  description?: string;
}): Promise<ClonedVoiceProfile> {
  ensureLoaded();
  const cleanName = options.name.trim().slice(0, 60) || `Ma Voix ${clonedVoices.length + 1}`;
  const cleanBase64 = options.audioBase64.includes(',')
    ? options.audioBase64.split(',')[1]
    : options.audioBase64;
  const mimeType = options.mimeType || 'audio/wav';
  const ext = mimeType.includes('mp3') || mimeType.includes('mpeg')
    ? 'mp3'
    : mimeType.includes('webm')
    ? 'webm'
    : mimeType.includes('ogg')
    ? 'ogg'
    : 'wav';

  // Archive original sample in 05_audio/
  const savedSample = saveBase64ToWorkspaceFolder(
    '05_audio',
    `voice_sample_${Date.now()}.${ext}`,
    cleanBase64
  );

  if (options.engine === 'elevenlabs') {
    const elKey = process.env.ELEVENLABS_API_KEY?.trim();
    if (!elKey) {
      throw new Error(
        'ELEVENLABS_API_KEY non configurée. Ajoutez-la dans Settings > Secrets ou utilisez Google AI Studio (100% Gratuit).'
      );
    }

    const buffer = Buffer.from(cleanBase64, 'base64');
    const formData = new FormData();
    formData.append('name', cleanName);
    formData.append(
      'description',
      options.description?.trim() || 'Cloned via AdFlow Master Voice Studio'
    );
    formData.append(
      'files',
      new Blob([buffer], { type: mimeType }),
      `sample.${ext}`
    );

    const res = await fetch('https://api.elevenlabs.io/v1/voices/add', {
      method: 'POST',
      headers: { 'xi-api-key': elKey },
      body: formData,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`ElevenLabs Clone HTTP ${res.status}: ${errText.slice(0, 180)}`);
    }

    const data = (await res.json()) as { voice_id?: string };
    if (!data.voice_id) {
      throw new Error('ElevenLabs n’a pas renvoyé de voice_id.');
    }

    const profile: ClonedVoiceProfile = {
      id: `vc-el-${Date.now()}`,
      name: cleanName,
      engine: 'elevenlabs',
      description: options.description?.trim() || 'Voix clonée instantanément via ElevenLabs',
      baseVoiceName: 'Kore',
      voiceDnaStyle: 'ElevenLabs Instant Voice Clone',
      elevenLabsVoiceId: data.voice_id,
      elevenLabsVoiceUrl: `https://elevenlabs.io/voices/${data.voice_id}`,
      sampleUrl: savedSample.url,
      createdAt: new Date().toISOString(),
    };

    clonedVoices = [profile, ...clonedVoices];
    saveVoices();
    return profile;
  }

  // Google AI Studio FREE Voice Clone
  const ai = getGeminiClient();
  let baseVoiceName = 'Kore';
  let voiceDnaStyle =
    options.description?.trim() || 'Warm, authentic, natural commercial voice with clear rhythm';
  let summaryDesc = options.description?.trim() || 'Profil ADN vocal extrait via Google AI Studio (Gratuit)';

  if (ai) {
    for (const model of ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'] as const) {
      try {
        const analysis = await ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: { data: cleanBase64, mimeType } },
                {
                  text: `Listen closely to this voice sample and extract its exact vocal DNA so our TTS Voice Design engine can replicate its timbre, pitch, pacing, energy, gender tone, and accent.
Return STRICT valid JSON only:
{
  "closestBaseVoice": "One of: Kore, Zephyr, Puck, Charon, Fenrir",
  "voiceDnaStyle": "Detailed 2-sentence English voice acting & vocal timbre instruction capturing exact pitch, warmth, cadence, rhythm, breathiness, and accent",
  "frenchSummary": "1 short French sentence describing this voice"
}`,
                },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
          },
        });
        const raw = analysis.text?.trim();
        if (raw) {
          const parsed = extractJsonSafely<{
            closestBaseVoice?: string;
            voiceDnaStyle?: string;
            frenchSummary?: string;
          }>(raw);
          if (
            parsed.closestBaseVoice &&
            ['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir'].includes(parsed.closestBaseVoice)
          ) {
            baseVoiceName = parsed.closestBaseVoice;
          }
          if (parsed.voiceDnaStyle) voiceDnaStyle = parsed.voiceDnaStyle;
          if (parsed.frenchSummary) summaryDesc = parsed.frenchSummary;
          break;
        }
      } catch {
        // Fallback to next free model
      }
    }
  }

  const profile: ClonedVoiceProfile = {
    id: `vc-ai-${Date.now()}`,
    name: cleanName,
    engine: 'aistudio',
    description: summaryDesc,
    baseVoiceName,
    voiceDnaStyle,
    sampleUrl: savedSample.url,
    createdAt: new Date().toISOString(),
  };

  clonedVoices = [profile, ...clonedVoices];
  saveVoices();
  return profile;
}

/**
 * Synthesize speech using EITHER:
 *  - A saved ClonedVoiceProfile (ElevenLabs or AI Studio Voice Design)
 *  - Direct ElevenLabs voiceId (defaults to user's chosen voice ukQHnED2bxj4q088aPco)
 *  - Direct Google AI Studio Free TTS voice
 */
export async function synthesizeWithVoiceEngine(options: {
  text: string;
  engine: VoiceEngineId;
  clonedVoiceId?: string;
  elevenLabsVoiceId?: string;
  voiceName?: string;
  style?: string;
}): Promise<{
  audioDataUrl: string;
  savedFileUrl: string;
  engineUsed: VoiceEngineId;
  voiceLabel: string;
  model: string;
}> {
  ensureLoaded();
  const cleanText = options.text.trim().slice(0, 1400);
  if (!cleanText) throw new Error('Texte requis pour la synthèse vocale.');

  const matchedClone = options.clonedVoiceId
    ? clonedVoices.find((v) => v.id === options.clonedVoiceId)
    : undefined;

  const effectiveEngine: VoiceEngineId = matchedClone?.engine || options.engine || 'aistudio';
  const effectiveElVoiceId =
    matchedClone?.elevenLabsVoiceId ||
    (options.elevenLabsVoiceId ? parseElevenLabsVoiceInput(options.elevenLabsVoiceId) : null) ||
    DEFAULT_ELEVENLABS_VOICE_ID;

  if (effectiveEngine === 'elevenlabs') {
    const elKey = process.env.ELEVENLABS_API_KEY?.trim();
    if (!elKey) {
      throw new Error(
        'ELEVENLABS_API_KEY non configurée dans Settings > Secrets. Ajoutez votre clé ElevenLabs ou basculez sur Google AI Studio (100% Gratuit).'
      );
    }
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(effectiveElVoiceId)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': elKey,
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: cleanText,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.8,
          },
        }),
      }
    );

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      if (errBody.includes('missing the permission')) {
        throw new Error(
          'Clé ElevenLabs reconnue, mais la permission « text_to_speech » est désactivée : activez Text to Speech + Voices (Read) dans elevenlabs.io/app/settings/api-keys.'
        );
      }
      throw new Error(`ElevenLabs TTS HTTP ${res.status}: ${errBody.slice(0, 160)}`);
    }

    const arrayBuf = await res.arrayBuffer();
    const base64Mp3 = Buffer.from(arrayBuf).toString('base64');
    const saved = saveBase64ToWorkspaceFolder(
      '05_audio',
      `elevenlabs_${effectiveElVoiceId.slice(0, 8)}_${Date.now()}.mp3`,
      base64Mp3
    );

    return {
      audioDataUrl: `data:audio/mpeg;base64,${base64Mp3}`,
      savedFileUrl: saved.url,
      engineUsed: 'elevenlabs',
      voiceLabel: matchedClone?.name || `ElevenLabs (${effectiveElVoiceId.slice(0, 8)})`,
      model: 'eleven_multilingual_v2',
    };
  }

  // Google AI Studio Free TTS / Voice Design Clone
  const voiceName = matchedClone?.baseVoiceName || options.voiceName || 'Kore';
  const stylePrompt = matchedClone
    ? `${matchedClone.voiceDnaStyle}. ${options.style || ''}`.trim()
    : options.style || 'Warm, energetic commercial narrator with clear diction';

  const tts = await generateFreeVoiceover({
    text: cleanText,
    voiceName,
    style: stylePrompt,
    useVoiceDesign: Boolean(matchedClone),
  });

  const saved = saveBase64ToWorkspaceFolder(
    '05_audio',
    `voice_${matchedClone ? 'clone_' : ''}${Date.now()}.wav`,
    tts.audioDataUrl
  );

  return {
    audioDataUrl: tts.audioDataUrl,
    savedFileUrl: saved.url,
    engineUsed: 'aistudio',
    voiceLabel: matchedClone ? `${matchedClone.name} (Clone AI Studio)` : tts.voiceName,
    model: tts.model,
  };
}
