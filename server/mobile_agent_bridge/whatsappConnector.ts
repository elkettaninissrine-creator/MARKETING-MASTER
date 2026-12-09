import { Request, Response } from 'express';
import { getBridgeState } from './authGuard.ts';
import { dispatchMobileAgentMessage } from './voiceAgentDispatcher.ts';

function getMetaAccessToken(): string {
  return (
    process.env.WHATSAPP_ACCESS_TOKEN?.trim() ||
    process.env.WHATSAPP_CLOUD_TOKEN?.trim() ||
    ''
  );
}

function getMetaVerifyToken(): string {
  return process.env.WHATSAPP_VERIFY_TOKEN?.trim() || 'adflow-whatsapp-verify';
}

function getMetaPhoneNumberId(): string {
  return (
    getBridgeState().whatsappPhoneNumberId?.trim() ||
    process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ||
    ''
  );
}

async function downloadMetaMedia(mediaId: string): Promise<{ buffer: Buffer; mimeType: string }> {
  const token = getMetaAccessToken();
  if (!token) throw new Error('WHATSAPP_ACCESS_TOKEN non configurée');

  const metaRes = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(mediaId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!metaRes.ok) throw new Error(`Meta Media lookup HTTP ${metaRes.status}`);
  const metaJson = (await metaRes.json()) as { url?: string; mime_type?: string };
  if (!metaJson.url) throw new Error('URL média Meta introuvable');

  const binRes = await fetch(metaJson.url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!binRes.ok) throw new Error(`Meta Media download HTTP ${binRes.status}`);
  const ab = await binRes.arrayBuffer();
  return {
    buffer: Buffer.from(ab),
    mimeType: metaJson.mime_type || 'audio/ogg',
  };
}

export async function sendWhatsAppReply(options: {
  to: string;
  text: string;
  audioDataUrl?: string;
}): Promise<void> {
  const cfg = getBridgeState();
  if (!cfg.whatsappEnabled) return;

  // Mode 1: Local QR Code Gateway (Evolution API / WPPConnect compatible)
  if (cfg.whatsappMode === 'qr_gateway') {
    const base = cfg.whatsappGatewayUrl.replace(/\/$/, '');
    if (!base) return;
    const instance = encodeURIComponent(cfg.whatsappGatewayInstance || 'adflow');
    const apiKey = process.env.WHATSAPP_GATEWAY_API_KEY?.trim() || '';
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(apiKey ? { apikey: apiKey, Authorization: `Bearer ${apiKey}` } : {}),
    };

    try {
      await fetch(`${base}/message/sendText/${instance}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          number: options.to,
          text: options.text,
        }),
      });

      if (options.audioDataUrl) {
        const cleanB64 = options.audioDataUrl.replace(/^data:[^;]+;base64,/, '');
        await fetch(`${base}/message/sendWhatsAppAudio/${instance}`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            number: options.to,
            audio: cleanB64,
          }),
        });
      }
    } catch {
      // Non-blocking if local QR gateway is offline
    }
    return;
  }

  // Mode 2: Official Meta WhatsApp Cloud API
  const token = getMetaAccessToken();
  const phoneId = getMetaPhoneNumberId();
  if (!token || !phoneId) return;

  try {
    await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: options.to,
        type: 'text',
        text: { body: options.text.slice(0, 4000) },
      }),
    });
  } catch {
    // Non-blocking outbound error
  }
}

/**
 * GET /api/webhooks/whatsapp — Meta Cloud API webhook verification handshake
 */
export function handleWhatsAppWebhookVerify(req: Request, res: Response): void {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === getMetaVerifyToken()) {
    res.status(200).send(String(challenge || ''));
    return;
  }
  res.status(403).json({ error: 'WHATSAPP_VERIFY_TOKEN invalide.' });
}

/**
 * POST /api/webhooks/whatsapp — Handles BOTH Meta Cloud API webhooks AND Local QR Gateway (Evolution API) webhooks!
 */
export async function handleWhatsAppWebhookInbound(req: Request, res: Response): Promise<void> {
  const cfg = getBridgeState();
  if (!cfg.whatsappEnabled) {
    res.status(200).json({ ignored: true, reason: 'WhatsApp bridge désactivé.' });
    return;
  }

  const body = req.body || {};

  // Case A: Local QR Gateway (Evolution API style payload)
  if (body?.data?.key?.remoteJid || body?.sender || body?.from) {
    const rawJid = String(body?.data?.key?.remoteJid || body?.sender || body?.from || '');
    const sender = rawJid.split('@')[0].replace(/[^\d]/g, '');
    const text =
      body?.data?.message?.conversation ||
      body?.data?.message?.extendedTextMessage?.text ||
      body?.text ||
      '';
    const audioBase64 = body?.data?.message?.audioMessage?.base64 || body?.audioBase64;
    const audioMimeType = body?.data?.message?.audioMessage?.mimetype || body?.audioMimeType || 'audio/ogg';

    if (!sender) {
      res.status(200).json({ ok: true });
      return;
    }

    const result = await dispatchMobileAgentMessage({
      channel: 'whatsapp',
      senderId: sender,
      text: String(text || ''),
      audioBase64: typeof audioBase64 === 'string' ? audioBase64 : undefined,
      audioMimeType: String(audioMimeType),
    });

    if (result.replyText) {
      await sendWhatsAppReply({
        to: sender,
        text: result.replyText,
        audioDataUrl: result.voiceAudioDataUrl,
      });
    }

    res.status(200).json({ ok: true, authorized: result.authorized, pairedNow: result.pairedNow });
    return;
  }

  // Case B: Official Meta WhatsApp Cloud API payload
  const entries = Array.isArray(body?.entry) ? body.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const messages = Array.isArray(change?.value?.messages) ? change.value.messages : [];
      for (const msg of messages) {
        const sender = String(msg?.from || '');
        if (!sender) continue;
        let text = msg?.text?.body || '';
        let audioBuffer: Buffer | undefined;
        let audioMimeType: string | undefined;

        if (msg?.type === 'audio' && msg?.audio?.id) {
          try {
            const dl = await downloadMetaMedia(String(msg.audio.id));
            audioBuffer = dl.buffer;
            audioMimeType = dl.mimeType;
          } catch {
            text = '';
          }
        }

        const result = await dispatchMobileAgentMessage({
          channel: 'whatsapp',
          senderId: sender,
          text,
          audioBuffer,
          audioMimeType,
        });

        if (result.replyText) {
          await sendWhatsAppReply({
            to: sender,
            text: result.replyText,
            audioDataUrl: result.voiceAudioDataUrl,
          });
        }
      }
    }
  }

  res.status(200).json({ ok: true });
}
