import fs from 'fs';
import path from 'path';
import { transcribeAudioFree } from '../freeLlmRouter.ts';
import { executeChatCommand } from '../chatExecutor.ts';
import { synthesizeWithVoiceEngine } from '../voiceCloneService.ts';
import { WORKSPACE_ROOT } from '../workspaceFolders.ts';
import {
  appendBridgeLog,
  getBridgeState,
  isSenderAuthorized,
  MobileChannel,
  tryPairSender,
} from './authGuard.ts';

export interface MobileInboundPayload {
  channel: MobileChannel;
  senderId: string;
  text?: string;
  audioBuffer?: Buffer;
  audioBase64?: string;
  audioMimeType?: string;
  fileName?: string;
  savedFilePath?: string;
}

export interface MobileDispatchResponse {
  authorized: boolean;
  pairedNow?: boolean;
  blocked?: boolean;
  transcript?: string;
  replyText: string;
  voiceAudioDataUrl?: string;
  voiceAudioFilePath?: string;
  voiceAudioPublicUrl?: string;
  voiceEngineUsed?: string;
  attachedFiles: Array<{ absolutePath: string; publicUrl: string; fileName: string }>;
  executedActionsCount: number;
}

// Per-sender mobile conversation history (keeps last 10 turns per user)
const conversationHistory = new Map<string, Array<{ role: 'user' | 'assistant'; content: string }>>();
const pausedSenders = new Set<string>();

function getHistoryKey(channel: MobileChannel, senderId: string): string {
  return `${channel}:${senderId}`;
}

function resolveWorkspacePublicUrlToDisk(publicUrl: string): string | null {
  if (!publicUrl || !publicUrl.startsWith('/workspace-files/')) return null;
  const rel = decodeURIComponent(publicUrl.replace('/workspace-files/', ''));
  const resolved = path.resolve(WORKSPACE_ROOT, rel);
  if (!resolved.startsWith(WORKSPACE_ROOT)) return null;
  return fs.existsSync(resolved) ? resolved : null;
}

function collectAttachedFiles(
  executedActions: Array<{ data?: Record<string, unknown> }>
): Array<{ absolutePath: string; publicUrl: string; fileName: string }> {
  const found: Array<{ absolutePath: string; publicUrl: string; fileName: string }> = [];
  const seen = new Set<string>();

  const inspectUrl = (url: unknown) => {
    if (typeof url !== 'string' || !url.startsWith('/workspace-files/') || seen.has(url)) return;
    const diskPath = resolveWorkspacePublicUrlToDisk(url);
    if (diskPath) {
      seen.add(url);
      found.push({
        absolutePath: diskPath,
        publicUrl: url,
        fileName: path.basename(diskPath),
      });
    }
  };

  for (const act of executedActions) {
    const d = act.data;
    if (!d) continue;
    inspectUrl(d.savedFileUrl);
    inspectUrl(d.exportFileUrl);
    inspectUrl(d.fileUrl);
    if (d.savedFile && typeof d.savedFile === 'object') {
      inspectUrl((d.savedFile as { url?: unknown }).url);
    }
  }

  return found;
}

/**
 * Core Mobile Voice & Text Dispatcher:
 * 1. Enforces auth_guard (`/pair PAIR-XXXXXX` or strict whitelist).
 * 2. Handles `/status` & `/stop` / `/start`.
 * 3. Transcribes incoming voice notes (FR / Darija / EN) via existing STT engine.
 * 4. Dispatches directly to existing Copilot Agent (`executeChatCommand`).
 * 5. Synthesizes voice reply via ElevenLabs (chosen voice ukQHnED2bxj4q088aPco) or Google AI Studio Free TTS when voice note was sent.
 * 6. Collects generated files to ship back as mobile attachments.
 */
export async function dispatchMobileAgentMessage(
  payload: MobileInboundPayload
): Promise<MobileDispatchResponse> {
  const cfg = getBridgeState();
  const rawText = (payload.text || '').trim();
  const isVoiceInput = Boolean(payload.audioBuffer?.length || payload.audioBase64);

  // 1. Check `/pair PAIR-XXXXXX` first
  if (rawText) {
    const pairResult = tryPairSender(payload.channel, payload.senderId, rawText);
    if (pairResult.attempted) {
      return {
        authorized: pairResult.paired,
        pairedNow: pairResult.paired,
        blocked: !pairResult.paired,
        replyText: pairResult.message,
        attachedFiles: [],
        executedActionsCount: 0,
      };
    }
  }

  // 2. Strict whitelist enforcement — block any unauthorized sender immediately
  if (!isSenderAuthorized(payload.channel, payload.senderId)) {
    const blockedMsg = `Accès refusé : expéditeur non autorisé. Envoyez /pair <CODE> depuis votre téléphone avec le code affiché dans BOSS4LIFE AD MASTER V3.5.`;
    appendBridgeLog({
      channel: payload.channel,
      senderId: payload.senderId,
      inputType: isVoiceInput ? 'voice' : payload.savedFilePath ? 'file' : 'text',
      inputText: isVoiceInput ? '[Note vocale bloquée]' : rawText.slice(0, 120) || '[Message bloqué]',
      status: 'blocked',
      replyPreview: blockedMsg,
    });
    return {
      authorized: false,
      blocked: true,
      replyText: blockedMsg,
      attachedFiles: [],
      executedActionsCount: 0,
    };
  }

  const hKey = getHistoryKey(payload.channel, payload.senderId);

  // 3. Built-in quick control commands (`/status`, `/stop`, `/start`)
  if (/^\/status$/i.test(rawText)) {
    const statusText = `BOSS4LIFE AD MASTER V3.5 Actif · Telegram: ${cfg.telegramEnabled ? 'ON' : 'OFF'} · WhatsApp: ${
      cfg.whatsappEnabled ? 'ON' : 'OFF'
    } · Voix: ${
      cfg.voiceEngine === 'elevenlabs'
        ? `ElevenLabs (${cfg.elevenLabsVoiceId})`
        : `Google AI Studio (${cfg.aiStudioVoiceName})`
    } · Réponse vocale: ${cfg.replyVoiceOnVoiceInput ? 'Activée' : 'Désactivée'}`;
    appendBridgeLog({
      channel: payload.channel,
      senderId: payload.senderId,
      inputType: 'text',
      inputText: '/status',
      status: 'executed',
      replyPreview: statusText,
    });
    return {
      authorized: true,
      replyText: statusText,
      attachedFiles: [],
      executedActionsCount: 0,
    };
  }

  if (/^\/stop$/i.test(rawText)) {
    pausedSenders.add(hKey);
    const stopMsg = 'Agent mobile mis en pause pour cette conversation. Envoyez /start pour reprendre.';
    appendBridgeLog({
      channel: payload.channel,
      senderId: payload.senderId,
      inputType: 'text',
      inputText: '/stop',
      status: 'executed',
      replyPreview: stopMsg,
    });
    return {
      authorized: true,
      replyText: stopMsg,
      attachedFiles: [],
      executedActionsCount: 0,
    };
  }

  if (/^\/start$/i.test(rawText)) {
    pausedSenders.delete(hKey);
    const startMsg = 'Agent BOSS4LIFE AD MASTER V3.5 prêt ! Envoyez un message texte ou une note vocale (FR / Darija / EN) et j’exécute immédiatement.';
    appendBridgeLog({
      channel: payload.channel,
      senderId: payload.senderId,
      inputType: 'text',
      inputText: '/start',
      status: 'executed',
      replyPreview: startMsg,
    });
    return {
      authorized: true,
      replyText: startMsg,
      attachedFiles: [],
      executedActionsCount: 0,
    };
  }

  if (pausedSenders.has(hKey)) {
    return {
      authorized: true,
      replyText: 'L’agent est en pause (/stop). Envoyez /start pour réactiver les commandes.',
      attachedFiles: [],
      executedActionsCount: 0,
    };
  }

  // 4. Transcribe incoming voice note via existing app STT (FR / Darija / EN)
  let commandText = rawText;
  let transcript: string | undefined;

  if (isVoiceInput) {
    try {
      const b64 = payload.audioBuffer
        ? payload.audioBuffer.toString('base64')
        : (payload.audioBase64 || '').replace(/^data:[^;]+;base64,/, '');
      const stt = await transcribeAudioFree({
        base64Data: b64,
        mimeType: payload.audioMimeType || 'audio/ogg',
        language: 'french, moroccan darija, or english (auto-detect)',
      });
      transcript = stt.transcript.trim();
      commandText = transcript || rawText;
    } catch (err) {
      const errMsg = `Impossible de transcrire la note vocale : ${
        err instanceof Error ? err.message : 'Erreur STT'
      }`;
      appendBridgeLog({
        channel: payload.channel,
        senderId: payload.senderId,
        inputType: 'voice',
        inputText: '[Note vocale]',
        status: 'error',
        replyPreview: errMsg,
      });
      return {
        authorized: true,
        replyText: errMsg,
        attachedFiles: [],
        executedActionsCount: 0,
      };
    }
  } else if (payload.savedFilePath && !commandText) {
    commandText = `Fichier reçu depuis mon téléphone (${payload.fileName || path.basename(payload.savedFilePath)}) sauvegardé dans ${payload.savedFilePath}. Confirme la réception et propose la meilleure action (scripts, montage ou publication).`;
  }

  if (!commandText) {
    return {
      authorized: true,
      replyText: 'Envoyez un texte, une note vocale ou un fichier pour que j’exécute votre demande.',
      attachedFiles: [],
      executedActionsCount: 0,
    };
  }

  // 5. Execute command using the existing Copilot Executive Agent (`executeChatCommand`)
  try {
    const history = conversationHistory.get(hKey) || [];
    const agentRes = await executeChatCommand({
      message: commandText,
      history,
      preferredProvider: 'auto',
    });

    const nextHistory = [
      ...history,
      { role: 'user' as const, content: commandText },
      { role: 'assistant' as const, content: agentRes.reply },
    ].slice(-10);
    conversationHistory.set(hKey, nextHistory);

    const attachedFiles = collectAttachedFiles(agentRes.executedActions);

    // 6. Voice reply synthesis (ElevenLabs chosen voice or Google AI Studio Free TTS with safe fallback)
    let voiceAudioDataUrl: string | undefined;
    let voiceAudioPublicUrl: string | undefined;
    let voiceAudioFilePath: string | undefined;
    let voiceEngineUsed: string | undefined;

    const shouldSpeak =
      (isVoiceInput && cfg.replyVoiceOnVoiceInput) || cfg.alwaysReplyVoice;

    if (shouldSpeak && agentRes.reply) {
      const spokenSummary = agentRes.reply
        .replace(/[#*_`]/g, '')
        .slice(0, 650);

      try {
        const tts = await synthesizeWithVoiceEngine({
          text: spokenSummary,
          engine: cfg.voiceEngine,
          elevenLabsVoiceId: cfg.elevenLabsVoiceId,
          voiceName: cfg.aiStudioVoiceName,
          style: 'Warm, clear, natural personal executive assistant',
        });
        voiceAudioDataUrl = tts.audioDataUrl;
        voiceAudioPublicUrl = tts.savedFileUrl;
        voiceAudioFilePath = resolveWorkspacePublicUrlToDisk(tts.savedFileUrl) || undefined;
        voiceEngineUsed = `${tts.engineUsed} (${tts.voiceLabel})`;
      } catch {
        // Automatic fallback to Google AI Studio Free TTS if ElevenLabs key/permission fails
        if (cfg.voiceEngine === 'elevenlabs') {
          try {
            const fallbackTts = await synthesizeWithVoiceEngine({
              text: spokenSummary,
              engine: 'aistudio',
              voiceName: cfg.aiStudioVoiceName,
              style: 'Warm, clear, natural personal executive assistant',
            });
            voiceAudioDataUrl = fallbackTts.audioDataUrl;
            voiceAudioPublicUrl = fallbackTts.savedFileUrl;
            voiceAudioFilePath =
              resolveWorkspacePublicUrlToDisk(fallbackTts.savedFileUrl) || undefined;
            voiceEngineUsed = `aistudio fallback (${fallbackTts.voiceLabel})`;
          } catch {
            // Keep text reply even if TTS is unavailable
          }
        }
      }
    }

    const actionsSummary =
      agentRes.executedActions.length > 0
        ? `\n\nActions exécutées (${agentRes.executedActions.length}) :\n` +
          agentRes.executedActions
            .map((a) => `• ${a.summary}`)
            .join('\n')
        : '';

    const fullReply = `${transcript ? `🎙️ « ${transcript} »\n\n` : ''}${agentRes.reply}${actionsSummary}`;

    appendBridgeLog({
      channel: payload.channel,
      senderId: payload.senderId,
      inputType: isVoiceInput ? 'voice' : payload.savedFilePath ? 'file' : 'text',
      inputText: commandText.slice(0, 220),
      status: 'executed',
      replyPreview: agentRes.reply.slice(0, 240),
      voiceAudioUrl: voiceAudioPublicUrl,
      voiceEngineUsed,
      attachedFiles: attachedFiles.map((f) => f.fileName),
    });

    return {
      authorized: true,
      transcript,
      replyText: fullReply,
      voiceAudioDataUrl,
      voiceAudioFilePath,
      voiceAudioPublicUrl,
      voiceEngineUsed,
      attachedFiles,
      executedActionsCount: agentRes.executedActions.length,
    };
  } catch (err) {
    const errMsg = `Erreur Agent : ${err instanceof Error ? err.message : 'Échec d’exécution.'}`;
    appendBridgeLog({
      channel: payload.channel,
      senderId: payload.senderId,
      inputType: isVoiceInput ? 'voice' : 'text',
      inputText: commandText.slice(0, 220),
      status: 'error',
      replyPreview: errMsg,
    });
    return {
      authorized: true,
      transcript,
      replyText: errMsg,
      attachedFiles: [],
      executedActionsCount: 0,
    };
  }
}
