import fs from 'fs';
import path from 'path';
import { saveBase64ToWorkspaceFolder } from '../workspaceFolders.ts';
import { getBridgeState } from './authGuard.ts';
import { dispatchMobileAgentMessage } from './voiceAgentDispatcher.ts';

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    chat: { id: number };
    text?: string;
    caption?: string;
    voice?: { file_id: string; mime_type?: string };
    audio?: { file_id: string; mime_type?: string; file_name?: string };
    video?: { file_id: string; file_name?: string; mime_type?: string };
    document?: { file_id: string; file_name?: string; mime_type?: string };
    photo?: Array<{ file_id: string }>;
  };
}

let pollingActive = false;
let lastUpdateId = 0;
let pollTimer: NodeJS.Timeout | null = null;
let lastPollError: string | null = null;
let botUsername: string | null = null;

function getTelegramToken(): string {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
}

async function telegramApi<T>(method: string, body?: Record<string, unknown>): Promise<T> {
  const token = getTelegramToken();
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN non configurée');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = (await res.json()) as { ok: boolean; result?: T; description?: string };
    if (!data.ok) throw new Error(data.description || `Telegram HTTP ${res.status}`);
    return data.result as T;
  } finally {
    clearTimeout(timer);
  }
}

async function downloadTelegramFile(fileId: string): Promise<{ buffer: Buffer; filePath: string }> {
  const token = getTelegramToken();
  const info = await telegramApi<{ file_path: string }>('getFile', { file_id: fileId });
  const res = await fetch(`https://api.telegram.org/file/bot${token}/${info.file_path}`);
  if (!res.ok) throw new Error(`Téléchargement fichier Telegram HTTP ${res.status}`);
  const ab = await res.arrayBuffer();
  return { buffer: Buffer.from(ab), filePath: info.file_path };
}

async function sendTelegramText(chatId: string, text: string): Promise<void> {
  const chunks = text.match(/[\s\S]{1,3900}/g) || [text];
  for (const chunk of chunks) {
    await telegramApi('sendMessage', {
      chat_id: chatId,
      text: chunk,
    });
  }
}

async function sendTelegramFile(
  chatId: string,
  absolutePath: string,
  method: 'sendAudio' | 'sendDocument' | 'sendVideo',
  fieldName: 'audio' | 'document' | 'video'
): Promise<void> {
  const token = getTelegramToken();
  if (!token || !fs.existsSync(absolutePath)) return;

  const fileBytes = fs.readFileSync(absolutePath);
  const fileName = path.basename(absolutePath);
  const form = new FormData();
  form.append('chat_id', chatId);
  form.append(fieldName, new Blob([fileBytes]), fileName);

  await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    body: form,
  });
}

async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
  const msg = update.message;
  if (!msg?.chat?.id) return;
  const chatId = String(msg.chat.id);

  let audioBuffer: Buffer | undefined;
  let audioMimeType: string | undefined;
  let savedFilePath: string | undefined;
  let fileName: string | undefined;

  try {
    if (msg.voice?.file_id) {
      const dl = await downloadTelegramFile(msg.voice.file_id);
      audioBuffer = dl.buffer;
      audioMimeType = msg.voice.mime_type || 'audio/ogg';
    } else if (msg.audio?.file_id) {
      const dl = await downloadTelegramFile(msg.audio.file_id);
      audioBuffer = dl.buffer;
      audioMimeType = msg.audio.mime_type || 'audio/mpeg';
    } else if (msg.video?.file_id) {
      const dl = await downloadTelegramFile(msg.video.file_id);
      fileName = msg.video.file_name || `tg_video_${Date.now()}.mp4`;
      const saved = saveBase64ToWorkspaceFolder('02_videos', fileName, dl.buffer.toString('base64'));
      savedFilePath = saved.url;
    } else if (msg.photo && msg.photo.length > 0) {
      const largest = msg.photo[msg.photo.length - 1];
      const dl = await downloadTelegramFile(largest.file_id);
      fileName = `tg_photo_${Date.now()}.jpg`;
      const saved = saveBase64ToWorkspaceFolder('01_images', fileName, dl.buffer.toString('base64'));
      savedFilePath = saved.url;
    } else if (msg.document?.file_id) {
      const dl = await downloadTelegramFile(msg.document.file_id);
      fileName = msg.document.file_name || `tg_doc_${Date.now()}`;
      const folder = /\.(mp4|mov|webm)$/i.test(fileName)
        ? '02_videos'
        : /\.(png|jpe?g|webp)$/i.test(fileName)
        ? '01_images'
        : /\.(mp3|wav|ogg|m4a)$/i.test(fileName)
        ? '05_audio'
        : '03_scripts';
      const saved = saveBase64ToWorkspaceFolder(folder, fileName, dl.buffer.toString('base64'));
      savedFilePath = saved.url;
    }
  } catch (err) {
    await sendTelegramText(
      chatId,
      `Erreur réception média Telegram : ${err instanceof Error ? err.message : 'Erreur'}`
    ).catch(() => {});
    return;
  }

  const result = await dispatchMobileAgentMessage({
    channel: 'telegram',
    senderId: chatId,
    text: msg.text || msg.caption || '',
    audioBuffer,
    audioMimeType,
    fileName,
    savedFilePath,
  });

  // Only reply to blocked users when they attempted `/pair` or explicitly sent a message
  if (result.replyText) {
    await sendTelegramText(chatId, result.replyText).catch(() => {});
  }

  if (result.authorized && result.voiceAudioFilePath) {
    await sendTelegramFile(chatId, result.voiceAudioFilePath, 'sendAudio', 'audio').catch(() => {});
  }

  if (result.authorized && result.attachedFiles.length > 0) {
    for (const file of result.attachedFiles.slice(0, 3)) {
      const isVid = /\.(mp4|webm|mov)$/i.test(file.fileName);
      const isAud = /\.(mp3|wav|ogg)$/i.test(file.fileName);
      if (isAud && file.absolutePath === result.voiceAudioFilePath) continue;
      await sendTelegramFile(
        chatId,
        file.absolutePath,
        isVid ? 'sendVideo' : isAud ? 'sendAudio' : 'sendDocument',
        isVid ? 'video' : isAud ? 'audio' : 'document'
      ).catch(() => {});
    }
  }
}

async function pollOnce(): Promise<void> {
  if (!pollingActive) return;
  const cfg = getBridgeState();
  const token = getTelegramToken();

  if (!cfg.telegramEnabled || !token) {
    pollTimer = setTimeout(() => void pollOnce(), 6000);
    return;
  }

  try {
    if (!botUsername) {
      const me = await telegramApi<{ username?: string }>('getMe');
      botUsername = me?.username || null;
    }
    const updates = await telegramApi<TelegramUpdate[]>('getUpdates', {
      offset: lastUpdateId + 1,
      timeout: 10,
      allowed_updates: ['message'],
    });
    lastPollError = null;
    for (const upd of updates || []) {
      lastUpdateId = Math.max(lastUpdateId, upd.update_id);
      await handleTelegramUpdate(upd);
    }
    pollTimer = setTimeout(() => void pollOnce(), 1200);
  } catch (err) {
    lastPollError = err instanceof Error ? err.message : 'Erreur polling Telegram';
    pollTimer = setTimeout(() => void pollOnce(), 12000);
  }
}

export function startTelegramLongPolling(): void {
  if (pollingActive) return;
  pollingActive = true;
  if (getTelegramToken() && getBridgeState().telegramEnabled) {
    void pollOnce();
  } else {
    pollTimer = setTimeout(() => void pollOnce(), 8000);
  }
}

export function getTelegramConnectorRuntime() {
  return {
    running: pollingActive && getBridgeState().telegramEnabled && Boolean(getTelegramToken()),
    botUsername,
    lastPollError,
  };
}
