import express from 'express';
import {
  getBridgeSecretFlags,
  getBridgeState,
  MobileChannel,
  regeneratePairingCode,
  removeAuthorizedSender,
  updateBridgeConfig,
} from './authGuard.ts';
import {
  getTelegramConnectorRuntime,
  startTelegramLongPolling,
} from './telegramConnector.ts';
import { dispatchMobileAgentMessage } from './voiceAgentDispatcher.ts';
import {
  handleWhatsAppWebhookInbound,
  handleWhatsAppWebhookVerify,
} from './whatsappConnector.ts';

export function initMobileAgentBridge(): void {
  getBridgeState();
  startTelegramLongPolling();
}

export function createMobileBridgeRouter(): express.Router {
  const router = express.Router();

  router.get('/status', (_req, res) => {
    const config = getBridgeState();
    res.json({
      config,
      secrets: getBridgeSecretFlags(),
      telegramRuntime: getTelegramConnectorRuntime(),
      whatsappWebhookPath: '/api/webhooks/whatsapp',
    });
  });

  router.put('/config', (req, res) => {
    try {
      const updated = updateBridgeConfig(req.body || {});
      res.json({
        config: updated,
        secrets: getBridgeSecretFlags(),
        telegramRuntime: getTelegramConnectorRuntime(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Erreur mise à jour passerelle mobile.',
      });
    }
  });

  router.post('/pair/regenerate', (_req, res) => {
    const code = regeneratePairingCode();
    res.json({ pairingCode: code });
  });

  router.delete('/whitelist/:channel/:senderId', (req, res) => {
    const channel = req.params.channel as MobileChannel;
    if (channel !== 'telegram' && channel !== 'whatsapp') {
      res.status(400).json({ error: 'Canal invalide.' });
      return;
    }
    const ok = removeAuthorizedSender(channel, req.params.senderId);
    res.json({ ok, config: getBridgeState() });
  });

  // Live non-simulated dispatch test endpoint (enforces real authGuard + real Agent + real Voice)
  router.post('/test-message', async (req, res) => {
    try {
      const body = req.body || {};
      const channel: MobileChannel = body.channel === 'whatsapp' ? 'whatsapp' : 'telegram';
      const senderId = String(body.senderId || '').trim();
      if (!senderId) {
        res.status(400).json({ error: 'senderId requis.' });
        return;
      }
      const result = await dispatchMobileAgentMessage({
        channel,
        senderId,
        text: typeof body.text === 'string' ? body.text : '',
        audioBase64: typeof body.audioBase64 === 'string' ? body.audioBase64 : undefined,
        audioMimeType: typeof body.audioMimeType === 'string' ? body.audioMimeType : undefined,
      });
      res.json({
        ...result,
        config: getBridgeState(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erreur dispatch mobile.',
      });
    }
  });

  return router;
}

export function createWhatsAppWebhookRouter(): express.Router {
  const router = express.Router();
  router.get('/', handleWhatsAppWebhookVerify);
  router.post('/', (req, res) => {
    void handleWhatsAppWebhookInbound(req, res);
  });
  return router;
}
