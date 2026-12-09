import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type MobileChannel = 'telegram' | 'whatsapp';
export type WhatsAppBridgeMode = 'qr_gateway' | 'meta_cloud';
export type BridgeVoiceEngine = 'elevenlabs' | 'aistudio';

export interface MobileBridgeLogEntry {
  id: string;
  timestamp: string;
  channel: MobileChannel;
  senderId: string;
  inputType: 'text' | 'voice' | 'file';
  inputText: string;
  status: 'blocked' | 'paired' | 'executed' | 'error';
  replyPreview: string;
  voiceAudioUrl?: string;
  voiceEngineUsed?: string;
  attachedFiles?: string[];
}

export interface MobileBridgeConfig {
  pairingCode: string;
  allowedTelegramChatIds: string[];
  allowedWhatsappNumbers: string[];
  telegramEnabled: boolean;
  whatsappEnabled: boolean;
  whatsappMode: WhatsAppBridgeMode;
  whatsappGatewayUrl: string;
  whatsappGatewayInstance: string;
  whatsappPhoneNumberId: string;
  replyVoiceOnVoiceInput: boolean;
  alwaysReplyVoice: boolean;
  voiceEngine: BridgeVoiceEngine;
  elevenLabsVoiceId: string;
  elevenLabsVoiceUrl: string;
  aiStudioVoiceName: string;
  logs: MobileBridgeLogEntry[];
}

const BRIDGE_STATE_FILE = path.resolve(process.cwd(), '.adflow-mobile-bridge.json');
const DEFAULT_EL_VOICE_ID = 'ukQHnED2bxj4q088aPco';

function generatePairingCode(): string {
  const num = crypto.randomInt(100000, 999999);
  return `PAIR-${num}`;
}

function parseEnvList(val?: string): string[] {
  if (!val) return [];
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeSender(channel: MobileChannel, raw: string): string {
  const trimmed = String(raw || '').trim();
  if (channel === 'whatsapp') {
    return trimmed.replace(/[^\d+]/g, '').replace(/^\+/, '');
  }
  return trimmed;
}

let state: MobileBridgeConfig | null = null;

function persistState(): void {
  if (!state) return;
  try {
    fs.writeFileSync(BRIDGE_STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('[mobile_agent_bridge] Failed persisting bridge state:', err);
  }
}

export function getBridgeState(): MobileBridgeConfig {
  if (state) return state;

  const envTg = parseEnvList(process.env.ALLOWED_TELEGRAM_CHAT_IDS);
  const envWa = parseEnvList(process.env.ALLOWED_WHATSAPP_NUMBERS).map((n) =>
    normalizeSender('whatsapp', n)
  );

  const defaults: MobileBridgeConfig = {
    pairingCode: generatePairingCode(),
    allowedTelegramChatIds: envTg,
    allowedWhatsappNumbers: envWa,
    telegramEnabled: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    whatsappEnabled: Boolean(
      process.env.WHATSAPP_GATEWAY_URL?.trim() ||
        process.env.WHATSAPP_ACCESS_TOKEN?.trim() ||
        process.env.WHATSAPP_CLOUD_TOKEN?.trim()
    ),
    whatsappMode: process.env.WHATSAPP_GATEWAY_URL?.trim() ? 'qr_gateway' : 'meta_cloud',
    whatsappGatewayUrl: process.env.WHATSAPP_GATEWAY_URL?.trim() || 'http://127.0.0.1:8080',
    whatsappGatewayInstance: process.env.WHATSAPP_GATEWAY_INSTANCE?.trim() || 'adflow',
    whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || '',
    replyVoiceOnVoiceInput: true,
    alwaysReplyVoice: false,
    voiceEngine: 'elevenlabs',
    elevenLabsVoiceId: DEFAULT_EL_VOICE_ID,
    elevenLabsVoiceUrl: `https://elevenlabs.io/voices/${DEFAULT_EL_VOICE_ID}`,
    aiStudioVoiceName: 'Kore',
    logs: [],
  };

  try {
    if (fs.existsSync(BRIDGE_STATE_FILE)) {
      const saved = JSON.parse(fs.readFileSync(BRIDGE_STATE_FILE, 'utf-8')) as Partial<MobileBridgeConfig>;
      state = {
        ...defaults,
        ...saved,
        pairingCode: saved.pairingCode || defaults.pairingCode,
        allowedTelegramChatIds: Array.from(
          new Set([...(saved.allowedTelegramChatIds || []), ...envTg])
        ),
        allowedWhatsappNumbers: Array.from(
          new Set([...(saved.allowedWhatsappNumbers || []), ...envWa])
        ),
        logs: Array.isArray(saved.logs) ? saved.logs.slice(0, 60) : [],
      };
      return state;
    }
  } catch {
    // fallback to defaults
  }

  state = defaults;
  persistState();
  return state;
}

export function updateBridgeConfig(
  patch: Partial<
    Pick<
      MobileBridgeConfig,
      | 'telegramEnabled'
      | 'whatsappEnabled'
      | 'whatsappMode'
      | 'whatsappGatewayUrl'
      | 'whatsappGatewayInstance'
      | 'whatsappPhoneNumberId'
      | 'replyVoiceOnVoiceInput'
      | 'alwaysReplyVoice'
      | 'voiceEngine'
      | 'elevenLabsVoiceId'
      | 'elevenLabsVoiceUrl'
      | 'aiStudioVoiceName'
    >
  >
): MobileBridgeConfig {
  const cur = getBridgeState();
  if (patch.telegramEnabled !== undefined) cur.telegramEnabled = Boolean(patch.telegramEnabled);
  if (patch.whatsappEnabled !== undefined) cur.whatsappEnabled = Boolean(patch.whatsappEnabled);
  if (patch.whatsappMode === 'qr_gateway' || patch.whatsappMode === 'meta_cloud') {
    cur.whatsappMode = patch.whatsappMode;
  }
  if (patch.whatsappGatewayUrl !== undefined) {
    cur.whatsappGatewayUrl = patch.whatsappGatewayUrl.trim().slice(0, 240);
  }
  if (patch.whatsappGatewayInstance !== undefined) {
    cur.whatsappGatewayInstance = patch.whatsappGatewayInstance.trim().slice(0, 80) || 'adflow';
  }
  if (patch.whatsappPhoneNumberId !== undefined) {
    cur.whatsappPhoneNumberId = patch.whatsappPhoneNumberId.trim().slice(0, 80);
  }
  if (patch.replyVoiceOnVoiceInput !== undefined) {
    cur.replyVoiceOnVoiceInput = Boolean(patch.replyVoiceOnVoiceInput);
  }
  if (patch.alwaysReplyVoice !== undefined) {
    cur.alwaysReplyVoice = Boolean(patch.alwaysReplyVoice);
  }
  if (patch.voiceEngine === 'elevenlabs' || patch.voiceEngine === 'aistudio') {
    cur.voiceEngine = patch.voiceEngine;
  }
  if (patch.elevenLabsVoiceId !== undefined) {
    const cleanId = patch.elevenLabsVoiceId.trim().slice(0, 80);
    if (cleanId) {
      cur.elevenLabsVoiceId = cleanId;
      cur.elevenLabsVoiceUrl = `https://elevenlabs.io/voices/${cleanId}`;
    }
  }
  if (patch.elevenLabsVoiceUrl !== undefined && patch.elevenLabsVoiceUrl.trim()) {
    const raw = patch.elevenLabsVoiceUrl.trim();
    const m = raw.match(/elevenlabs\.io\/(?:app\/voice-library|voices)\/([A-Za-z0-9_-]{8,40})/i);
    const extracted = m ? m[1] : /^[A-Za-z0-9_-]{8,40}$/.test(raw) ? raw : null;
    if (extracted) {
      cur.elevenLabsVoiceId = extracted;
      cur.elevenLabsVoiceUrl = `https://elevenlabs.io/voices/${extracted}`;
    }
  }
  if (patch.aiStudioVoiceName !== undefined && patch.aiStudioVoiceName.trim()) {
    cur.aiStudioVoiceName = patch.aiStudioVoiceName.trim();
  }

  persistState();
  return cur;
}

export function regeneratePairingCode(): string {
  const cur = getBridgeState();
  cur.pairingCode = generatePairingCode();
  persistState();
  return cur.pairingCode;
}

export function isSenderAuthorized(channel: MobileChannel, rawSenderId: string): boolean {
  const cur = getBridgeState();
  const normalized = normalizeSender(channel, rawSenderId);
  if (!normalized) return false;
  if (channel === 'telegram') {
    return cur.allowedTelegramChatIds.includes(normalized);
  }
  return cur.allowedWhatsappNumbers.includes(normalized);
}

/**
 * Checks if incoming text is a valid `/pair PAIR-XXXXXX` command.
 * If valid, whitelists the sender persistently and rotates or keeps code cleanly.
 */
export function tryPairSender(
  channel: MobileChannel,
  rawSenderId: string,
  text: string
): { attempted: boolean; paired: boolean; message: string } {
  const trimmed = (text || '').trim();
  const match = trimmed.match(/^\/pair\s+([A-Za-z0-9-]+)$/i);
  if (!match) {
    return { attempted: false, paired: false, message: '' };
  }

  const submittedCode = match[1].trim().toUpperCase();
  const cur = getBridgeState();
  const normalized = normalizeSender(channel, rawSenderId);

  if (!normalized) {
    return { attempted: true, paired: false, message: 'Identifiant expéditeur invalide.' };
  }

  if (submittedCode !== cur.pairingCode.toUpperCase()) {
    appendBridgeLog({
      channel,
      senderId: normalized,
      inputType: 'text',
      inputText: '/pair ***',
      status: 'blocked',
      replyPreview: 'Code d’appairage invalide — accès refusé.',
    });
    return {
      attempted: true,
      paired: false,
      message: 'Code d’appairage invalide. Vérifiez le code affiché dans AdFlow Master.',
    };
  }

  if (channel === 'telegram') {
    if (!cur.allowedTelegramChatIds.includes(normalized)) {
      cur.allowedTelegramChatIds.push(normalized);
    }
  } else {
    if (!cur.allowedWhatsappNumbers.includes(normalized)) {
      cur.allowedWhatsappNumbers.push(normalized);
    }
  }
  persistState();

  const okMsg = `Appairage réussi ! Votre ${
    channel === 'telegram' ? `chat Telegram (${normalized})` : `numéro WhatsApp (${normalized})`
  } est maintenant autorisé à piloter l’Agent AdFlow Master à la voix ou par texte.`;

  appendBridgeLog({
    channel,
    senderId: normalized,
    inputType: 'text',
    inputText: `/pair ${submittedCode}`,
    status: 'paired',
    replyPreview: okMsg,
  });

  return { attempted: true, paired: true, message: okMsg };
}

export function removeAuthorizedSender(channel: MobileChannel, rawSenderId: string): boolean {
  const cur = getBridgeState();
  const normalized = normalizeSender(channel, rawSenderId);
  if (channel === 'telegram') {
    const before = cur.allowedTelegramChatIds.length;
    cur.allowedTelegramChatIds = cur.allowedTelegramChatIds.filter((id) => id !== normalized);
    persistState();
    return cur.allowedTelegramChatIds.length < before;
  }
  const before = cur.allowedWhatsappNumbers.length;
  cur.allowedWhatsappNumbers = cur.allowedWhatsappNumbers.filter((id) => id !== normalized);
  persistState();
  return cur.allowedWhatsappNumbers.length < before;
}

export function appendBridgeLog(entry: Omit<MobileBridgeLogEntry, 'id' | 'timestamp'>): MobileBridgeLogEntry {
  const cur = getBridgeState();
  const full: MobileBridgeLogEntry = {
    id: `mblog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  cur.logs = [full, ...cur.logs].slice(0, 60);
  persistState();
  return full;
}

export function getBridgeSecretFlags() {
  return {
    telegramTokenConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    whatsappMetaTokenConfigured: Boolean(
      process.env.WHATSAPP_ACCESS_TOKEN?.trim() || process.env.WHATSAPP_CLOUD_TOKEN?.trim()
    ),
    whatsappVerifyTokenConfigured: Boolean(process.env.WHATSAPP_VERIFY_TOKEN?.trim()),
    elevenLabsKeyConfigured: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
    geminiKeyConfigured: Boolean(
      process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ),
  };
}
