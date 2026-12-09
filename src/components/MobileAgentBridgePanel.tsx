import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  Mic,
  Phone,
  Power,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Volume2,
  Zap,
} from 'lucide-react';
import { synthesizeVoiceApi, testElevenLabsApi } from '../services/studioApi';

interface BridgeLog {
  id: string;
  timestamp: string;
  channel: 'telegram' | 'whatsapp';
  senderId: string;
  inputType: 'text' | 'voice' | 'file';
  inputText: string;
  status: 'blocked' | 'paired' | 'executed' | 'error';
  replyPreview: string;
  voiceAudioUrl?: string;
  voiceEngineUsed?: string;
  attachedFiles?: string[];
}

interface BridgeConfig {
  pairingCode: string;
  allowedTelegramChatIds: string[];
  allowedWhatsappNumbers: string[];
  telegramEnabled: boolean;
  whatsappEnabled: boolean;
  whatsappMode: 'qr_gateway' | 'meta_cloud';
  whatsappGatewayUrl: string;
  whatsappGatewayInstance: string;
  whatsappPhoneNumberId: string;
  replyVoiceOnVoiceInput: boolean;
  alwaysReplyVoice: boolean;
  voiceEngine: 'elevenlabs' | 'aistudio';
  elevenLabsVoiceId: string;
  elevenLabsVoiceUrl: string;
  aiStudioVoiceName: string;
  logs: BridgeLog[];
}

interface BridgeSecrets {
  telegramTokenConfigured: boolean;
  whatsappMetaTokenConfigured: boolean;
  whatsappVerifyTokenConfigured: boolean;
  elevenLabsKeyConfigured: boolean;
  geminiKeyConfigured: boolean;
}

export function MobileAgentBridgePanel() {
  const [config, setConfig] = useState<BridgeConfig | null>(null);
  const [secrets, setSecrets] = useState<BridgeSecrets | null>(null);
  const [tgRuntime, setTgRuntime] = useState<{
    running: boolean;
    botUsername: string | null;
    lastPollError: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Editable non-secret drafts
  const [waGatewayUrl, setWaGatewayUrl] = useState('');
  const [waGatewayInstance, setWaGatewayInstance] = useState('adflow');
  const [waPhoneNumberId, setWaPhoneNumberId] = useState('');
  const [elVoiceInput, setElVoiceInput] = useState(
    'https://elevenlabs.io/voices/ukQHnED2bxj4q088aPco'
  );
  const [aiVoiceName, setAiVoiceName] = useState('Kore');

  // ElevenLabs voice live tester
  const [testingElVoice, setTestingElVoice] = useState(false);
  const [synthPreviewing, setSynthPreviewing] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);

  // Direct bridge live test bar
  const [testChannel, setTestChannel] = useState<'telegram' | 'whatsapp'>('telegram');
  const [testSenderId, setTestSenderId] = useState('99887766');
  const [testText, setTestText] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/mobile-bridge/status');
      if (!res.ok) return;
      const data = (await res.json()) as {
        config: BridgeConfig;
        secrets: BridgeSecrets;
        telegramRuntime: {
          running: boolean;
          botUsername: string | null;
          lastPollError: string | null;
        };
      };
      setConfig(data.config);
      setSecrets(data.secrets);
      setTgRuntime(data.telegramRuntime);
      setWaGatewayUrl(data.config.whatsappGatewayUrl || '');
      setWaGatewayInstance(data.config.whatsappGatewayInstance || 'adflow');
      setWaPhoneNumberId(data.config.whatsappPhoneNumberId || '');
      setElVoiceInput(
        data.config.elevenLabsVoiceUrl ||
          `https://elevenlabs.io/voices/${data.config.elevenLabsVoiceId || 'ukQHnED2bxj4q088aPco'}`
      );
      setAiVoiceName(data.config.aiStudioVoiceName || 'Kore');
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
    const timer = setInterval(() => void loadStatus(), 15000);
    return () => clearInterval(timer);
  }, [loadStatus]);

  const patchConfig = async (patch: Record<string, unknown>, toast?: string) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/mobile-bridge/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as {
        config?: BridgeConfig;
        secrets?: BridgeSecrets;
        telegramRuntime?: {
          running: boolean;
          botUsername: string | null;
          lastPollError: string | null;
        };
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Erreur sauvegarde.');
      if (data.config) setConfig(data.config);
      if (data.secrets) setSecrets(data.secrets);
      if (data.telegramRuntime) setTgRuntime(data.telegramRuntime);
      if (toast) setFeedback({ ok: true, msg: toast });
    } catch (err) {
      setFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : 'Erreur de mise à jour.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateCode = async () => {
    try {
      const res = await fetch('/api/mobile-bridge/pair/regenerate', { method: 'POST' });
      const data = (await res.json()) as { pairingCode?: string };
      if (data.pairingCode) {
        setConfig((prev) => (prev ? { ...prev, pairingCode: data.pairingCode! } : prev));
        setFeedback({ ok: true, msg: `Nouveau code généré : /pair ${data.pairingCode}` });
      }
    } catch {
      // ignore
    }
  };

  const handleRemoveDevice = async (channel: 'telegram' | 'whatsapp', senderId: string) => {
    try {
      const res = await fetch(
        `/api/mobile-bridge/whitelist/${channel}/${encodeURIComponent(senderId)}`,
        { method: 'DELETE' }
      );
      const data = (await res.json()) as { config?: BridgeConfig };
      if (data.config) setConfig(data.config);
    } catch {
      // ignore
    }
  };

  const handleTestElevenLabsBridgeVoice = async () => {
    setTestingElVoice(true);
    setVoiceFeedback(null);
    try {
      await patchConfig({ elevenLabsVoiceUrl: elVoiceInput, voiceEngine: 'elevenlabs' });
      const res = await testElevenLabsApi(elVoiceInput);
      setVoiceFeedback({
        ok: res.ok,
        msg: `${res.message} (${res.latencyMs} ms)`,
      });
    } catch (err) {
      setVoiceFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : 'Erreur test ElevenLabs.',
      });
    } finally {
      setTestingElVoice(false);
    }
  };

  const handlePreviewVoiceReply = async () => {
    if (!config) return;
    setSynthPreviewing(true);
    setVoiceFeedback(null);
    setPreviewAudioUrl(null);
    try {
      const res = await synthesizeVoiceApi({
        text: 'Bonjour ! Votre télécommande vocale Telegram et WhatsApp AdFlow Master est prête à exécuter vos ordres.',
        engine: config.voiceEngine,
        elevenLabsVoiceId: config.elevenLabsVoiceId,
        voiceName: aiVoiceName,
      });
      setPreviewAudioUrl(res.audioDataUrl);
      setVoiceFeedback({
        ok: true,
        msg: `Aperçu généré via ${res.engineUsed} (${res.voiceLabel})`,
      });
    } catch (err) {
      setVoiceFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : 'Échec synthèse vocale.',
      });
    } finally {
      setSynthPreviewing(false);
    }
  };

  const handleSendTestMessage = async (overrideText?: string) => {
    const msg = (overrideText ?? testText).trim();
    if (!msg || !testSenderId.trim()) return;
    setSendingTest(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/mobile-bridge/test-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: testChannel,
          senderId: testSenderId.trim(),
          text: msg,
        }),
      });
      const data = (await res.json()) as {
        authorized?: boolean;
        pairedNow?: boolean;
        blocked?: boolean;
        replyText?: string;
        config?: BridgeConfig;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Erreur test.');
      if (data.config) setConfig(data.config);
      setFeedback({
        ok: Boolean(data.authorized),
        msg: data.replyText || 'Réponse reçue.',
      });
      if (!overrideText) setTestText('');
    } catch (err) {
      setFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : 'Erreur test mobile.',
      });
    } finally {
      setSendingTest(false);
    }
  };

  const webhookFullUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/webhooks/whatsapp`
      : '/api/webhooks/whatsapp';

  if (loading || !config || !secrets) {
    return (
      <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 text-xs text-[#9B8992]">
        Chargement de la Télécommande Vocale Telegram & WhatsApp...
      </div>
    );
  }

  return (
    <section className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/8 pb-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Module Isolé · Contrôle Vocal & Textuel depuis votre Téléphone + Voix ElevenLabs
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            Télécommande Vocale Telegram & WhatsApp
          </h2>
          <p className="text-xs text-[#A896A0] mt-1 max-w-3xl">
            Envoyez une note vocale (FR / Darija / EN) ou un message sur Telegram ou WhatsApp pour piloter votre Agent AdFlow Master à distance. Tout expéditeur inconnu est bloqué jusqu’à l’appairage par code unique.
          </p>
        </div>

        {/* Pairing Code Box */}
        <div className="rounded-lg border border-[#E7C796]/40 bg-[#0D0B0E] px-4 py-3 space-y-1.5 shrink-0">
          <p className="text-[11px] text-[#9B8992]">Code d’appairage unique à envoyer depuis votre téléphone :</p>
          <div className="flex items-center gap-2">
            <code className="text-sm font-mono font-bold text-[#E7C796] tabular-nums">
              /pair {config.pairingCode}
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(`/pair ${config.pairingCode}`);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1800);
              }}
              className="inline-flex h-7 items-center gap-1 rounded border border-white/12 bg-[#1B1418] px-2 text-[11px] font-semibold text-white hover:border-[#E11D64] cursor-pointer"
            >
              {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              <span>{copiedCode ? 'Copié' : 'Copier'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleRegenerateCode()}
              title="Régénérer un nouveau code"
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-white/12 bg-[#1B1418] text-[#A896A0] hover:text-white cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* 2-Column Connectors: Telegram | WhatsApp */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* TELEGRAM CONNECTOR */}
        <div className="rounded-xl bg-[#0D0B0E] border border-white/8 p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-sky-400" />
              <h3 className="text-sm font-bold text-white">Telegram (Long-Polling Automatique)</h3>
            </div>

            <button
              type="button"
              onClick={() =>
                void patchConfig(
                  { telegramEnabled: !config.telegramEnabled },
                  !config.telegramEnabled ? 'Telegram activé.' : 'Telegram désactivé.'
                )
              }
              disabled={saving}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                config.telegramEnabled
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/12 bg-[#140F12] text-[#9B8992]'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              <span>Telegram : {config.telegramEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#140F12] p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[#E7C796]">TELEGRAM_BOT_TOKEN</span>
              <span
                className={`font-semibold ${
                  secrets.telegramTokenConfigured ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {secrets.telegramTokenConfigured
                  ? tgRuntime?.botUsername
                    ? `Actif (@${tgRuntime.botUsername})`
                    : 'Configuré (Secrets)'
                  : 'À ajouter dans Settings > Secrets'}
              </span>
            </div>
            <p className="text-[11px] text-[#9B8992]">
              Créez votre bot sur{' '}
              <a
                href="https://t.me/BotFather"
                target="_blank"
                rel="noreferrer"
                className="text-[#E7C796] underline inline-flex items-center gap-0.5"
              >
                @BotFather <ExternalLink className="h-2.5 w-2.5" />
              </a>{' '}
              et ajoutez <span className="font-mono text-white">TELEGRAM_BOT_TOKEN</span> dans{' '}
              <strong>Settings &gt; Secrets</strong>. Sans IP publique requise · Commandes :{' '}
              <span className="font-mono text-white">/pair · /status · /stop</span>.
            </p>
            {tgRuntime?.lastPollError && (
              <p className="text-[11px] text-rose-400">Polling : {tgRuntime.lastPollError}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#C7B6BF]">
              Chats Telegram autorisés ({config.allowedTelegramChatIds.length}) :
            </p>
            {config.allowedTelegramChatIds.length === 0 ? (
              <p className="text-[11px] text-[#8F7D86]">
                Aucun appareil appairé. Envoyez <span className="font-mono text-[#E7C796]">/pair {config.pairingCode}</span> à votre bot.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {config.allowedTelegramChatIds.map((id) => (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#140F12] px-2.5 py-1 text-[11px] font-mono text-white"
                  >
                    <ShieldCheck className="h-3 w-3 text-emerald-400" />
                    <span>{id}</span>
                    <button
                      type="button"
                      onClick={() => void handleRemoveDevice('telegram', id)}
                      title="Révoquer cet appareil"
                      className="text-[#9B8992] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* WHATSAPP DUAL-MODE CONNECTOR */}
        <div className="rounded-xl bg-[#0D0B0E] border border-white/8 p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">WhatsApp (Dual-Mode QR & Meta API)</h3>
            </div>

            <button
              type="button"
              onClick={() =>
                void patchConfig(
                  { whatsappEnabled: !config.whatsappEnabled },
                  !config.whatsappEnabled ? 'WhatsApp activé.' : 'WhatsApp désactivé.'
                )
              }
              disabled={saving}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                config.whatsappEnabled
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/12 bg-[#140F12] text-[#9B8992]'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              <span>WhatsApp : {config.whatsappEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* Dual Mode Selector */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#140F12] border border-white/8">
            <button
              type="button"
              onClick={() => void patchConfig({ whatsappMode: 'qr_gateway' })}
              className={`rounded-md py-1.5 text-xs font-semibold cursor-pointer ${
                config.whatsappMode === 'qr_gateway'
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#A896A0] hover:text-white'
              }`}
            >
              Passerelle QR Locale (Evolution)
            </button>
            <button
              type="button"
              onClick={() => void patchConfig({ whatsappMode: 'meta_cloud' })}
              className={`rounded-md py-1.5 text-xs font-semibold cursor-pointer ${
                config.whatsappMode === 'meta_cloud'
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#A896A0] hover:text-white'
              }`}
            >
              Meta Cloud API Officielle
            </button>
          </div>

          {config.whatsappMode === 'qr_gateway' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[#C7B6BF] mb-1">WHATSAPP_GATEWAY_URL</label>
                <input
                  type="url"
                  value={waGatewayUrl}
                  onChange={(e) => setWaGatewayUrl(e.target.value)}
                  placeholder="http://127.0.0.1:8080"
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-2.5 text-white font-mono focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#C7B6BF] mb-1">Instance</label>
                <input
                  type="text"
                  value={waGatewayInstance}
                  onChange={(e) => setWaGatewayInstance(e.target.value)}
                  placeholder="adflow"
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-2.5 text-white font-mono focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#C7B6BF] mb-1">WHATSAPP_PHONE_NUMBER_ID</label>
                  <input
                    type="text"
                    value={waPhoneNumberId}
                    onChange={(e) => setWaPhoneNumberId(e.target.value)}
                    placeholder="Ex : 109283746501"
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-2.5 text-white font-mono focus:border-[#E11D64] focus:outline-none"
                  />
                </div>
                <div className="rounded-lg border border-white/8 bg-[#140F12] px-2.5 py-1.5 flex flex-col justify-center">
                  <span className="text-[10px] font-mono text-[#E7C796]">WHATSAPP_ACCESS_TOKEN</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      secrets.whatsappMetaTokenConfigured ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {secrets.whatsappMetaTokenConfigured ? 'Actif (Secrets)' : 'Optionnel (Settings > Secrets)'}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-white/8 bg-[#140F12] px-2.5 py-2">
                <span className="font-mono text-[11px] text-[#D6C6CE] truncate">
                  Webhook : {webhookFullUrl}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(webhookFullUrl);
                    setCopiedWebhook(true);
                    setTimeout(() => setCopiedWebhook(false), 1800);
                  }}
                  className="text-[11px] font-semibold text-[#E7C796] hover:underline shrink-0 cursor-pointer"
                >
                  {copiedWebhook ? 'Copié' : 'Copier URL'}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {config.allowedWhatsappNumbers.length === 0 ? (
                <span className="text-[11px] text-[#8F7D86]">Aucun numéro appairé</span>
              ) : (
                config.allowedWhatsappNumbers.map((num) => (
                  <span
                    key={num}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#140F12] px-2 py-1 text-[11px] font-mono text-white"
                  >
                    <ShieldCheck className="h-3 w-3 text-emerald-400" />
                    <span>+{num}</span>
                    <button
                      type="button"
                      onClick={() => void handleRemoveDevice('whatsapp', num)}
                      className="text-[#9B8992] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                void patchConfig(
                  {
                    whatsappGatewayUrl: waGatewayUrl,
                    whatsappGatewayInstance: waGatewayInstance,
                    whatsappPhoneNumberId: waPhoneNumberId,
                  },
                  'Configuration WhatsApp enregistrée.'
                )
              }
              disabled={saving}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer shrink-0"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Sauvegarder</span>
            </button>
          </div>
        </div>
      </div>

      {/* VOICE RESPONSE & ELEVENLABS INTEGRATION PANEL */}
      <div className="rounded-xl bg-[#0D0B0E] border border-[#E7C796]/30 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-[#E7C796]" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Intégration Voix de Réponse — ElevenLabs & Google AI Studio
              </h3>
              <p className="text-[11px] text-[#A896A0]">
                Choisissez la voix utilisée par l’agent pour vous répondre en note vocale sur Telegram & WhatsApp (bascule auto sur Google AI Studio Gratuit si ElevenLabs n’a pas encore la permission TTS).
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-white/10 bg-[#140F12] p-1">
            <button
              type="button"
              onClick={() => void patchConfig({ voiceEngine: 'elevenlabs' })}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                config.voiceEngine === 'elevenlabs'
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#A896A0] hover:text-white'
              }`}
            >
              ElevenLabs (Voix Pro)
            </button>
            <button
              type="button"
              onClick={() => void patchConfig({ voiceEngine: 'aistudio' })}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                config.voiceEngine === 'aistudio'
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#A896A0] hover:text-white'
              }`}
            >
              Google AI Studio (Gratuit)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end text-xs">
          {config.voiceEngine === 'elevenlabs' ? (
            <>
              <div className="lg:col-span-6">
                <label className="block text-[11px] text-[#C7B6BF] mb-1">
                  Lien ou ID de Voix ElevenLabs (pré-chargée : ukQHnED2bxj4q088aPco)
                </label>
                <input
                  type="text"
                  value={elVoiceInput}
                  onChange={(e) => setElVoiceInput(e.target.value)}
                  placeholder="https://elevenlabs.io/voices/ukQHnED2bxj4q088aPco"
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-white font-mono focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div className="lg:col-span-6 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void patchConfig(
                      { elevenLabsVoiceUrl: elVoiceInput, voiceEngine: 'elevenlabs' },
                      'Voix ElevenLabs enregistrée pour Telegram & WhatsApp.'
                    )
                  }
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Enregistrer Voix</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleTestElevenLabsBridgeVoice()}
                  disabled={testingElVoice}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796] cursor-pointer"
                >
                  {testingElVoice ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Zap className="h-3.5 w-3.5" />
                  )}
                  <span>Tester ElevenLabs</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePreviewVoiceReply()}
                  disabled={synthPreviewing}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
                >
                  {synthPreviewing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mic className="h-3.5 w-3.5 text-[#E7C796]" />
                  )}
                  <span>Écouter</span>
                </button>
                <a
                  href="https://elevenlabs.io/app/settings/api-keys"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1 text-[11px] font-semibold text-[#E7C796] hover:underline"
                >
                  <span>API Key ({secrets.elevenLabsKeyConfigured ? 'Actif' : 'Secrets'})</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </>
          ) : (
            <>
              <div className="lg:col-span-5">
                <label className="block text-[11px] text-[#C7B6BF] mb-1">
                  Voix Google AI Studio Free TTS (gemini-3.8-flash-lite-tts)
                </label>
                <select
                  value={aiVoiceName}
                  onChange={(e) => {
                    setAiVoiceName(e.target.value);
                    void patchConfig({ aiStudioVoiceName: e.target.value, voiceEngine: 'aistudio' });
                  }}
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-white"
                >
                  <option value="Kore" className="bg-[#140F12]">Kore (Chaleureuse & Claire)</option>
                  <option value="Zephyr" className="bg-[#140F12]">Zephyr (Dynamique & Moderne)</option>
                  <option value="Puck" className="bg-[#140F12]">Puck (Énergique Commerciale)</option>
                  <option value="Charon" className="bg-[#140F12]">Charon (Grave & Executive)</option>
                  <option value="Fenrir" className="bg-[#140F12]">Fenrir (Puissante & Directe)</option>
                </select>
              </div>
              <div className="lg:col-span-7 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handlePreviewVoiceReply()}
                  disabled={synthPreviewing}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  {synthPreviewing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" />
                  )}
                  <span>Tester cette voix gratuite</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Voice Reply Checkboxes */}
        <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-white/8 text-xs text-[#D6C6CE]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.replyVoiceOnVoiceInput}
              onChange={(e) =>
                void patchConfig({ replyVoiceOnVoiceInput: e.target.checked })
              }
              className="accent-[#E11D64]"
            />
            <span className="font-medium text-white">
              Répondre en note vocale quand je parle en vocal
            </span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={config.alwaysReplyVoice}
              onChange={(e) => void patchConfig({ alwaysReplyVoice: e.target.checked })}
              className="accent-[#E11D64]"
            />
            <span>Toujours joindre une note vocale (même sur message texte)</span>
          </label>
        </div>

        {voiceFeedback && (
          <p className={`text-xs ${voiceFeedback.ok ? 'text-emerald-400' : 'text-amber-300'}`}>
            {voiceFeedback.msg}
          </p>
        )}
        {previewAudioUrl && <audio controls src={previewAudioUrl} className="h-9 w-full" />}
      </div>

      {/* LIVE TEST BAR + LIVE LOGS */}
      <div className="rounded-xl bg-[#0D0B0E] border border-white/8 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">
            Journal Live des Ordres Mobiles ({config.logs.length})
          </h3>
          <button
            type="button"
            onClick={() => void loadStatus()}
            className="text-xs text-[#E7C796] hover:underline cursor-pointer"
          >
            Actualiser le journal
          </button>
        </div>

        {/* Interactive Bridge Tester */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-[#140F12] p-3 text-xs">
          <select
            value={testChannel}
            onChange={(e) => setTestChannel(e.target.value as 'telegram' | 'whatsapp')}
            className="h-8 rounded-md border border-white/12 bg-[#0D0B0E] px-2 text-white"
          >
            <option value="telegram" className="bg-[#140F12]">Telegram</option>
            <option value="whatsapp" className="bg-[#140F12]">WhatsApp</option>
          </select>
          <input
            type="text"
            value={testSenderId}
            onChange={(e) => setTestSenderId(e.target.value)}
            placeholder="Chat ID ou N° WhatsApp"
            className="h-8 w-36 rounded-md border border-white/12 bg-[#0D0B0E] px-2.5 text-white font-mono"
          />
          <input
            type="text"
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            placeholder={`Ex : /pair ${config.pairingCode} ou "Crée une pub Parfum Oud"`}
            className="h-8 flex-1 min-w-[200px] rounded-md border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
          />
          <button
            type="button"
            onClick={() => void handleSendTestMessage(`/pair ${config.pairingCode}`)}
            disabled={sendingTest}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E7C796]/45 bg-[#1B1418] px-2.5 font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer whitespace-nowrap"
          >
            <span>Tester /pair</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSendTestMessage()}
            disabled={sendingTest || !testText.trim()}
            className="inline-flex h-8 items-center gap-1 rounded-md bg-[#E11D64] px-3 font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {sendingTest ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Envoyer</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs ${
              feedback.ok
                ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
                : 'border-amber-500/40 bg-amber-950/25 text-amber-200'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {config.logs.length === 0 ? (
          <p className="text-xs text-[#8F7D86] py-3 text-center">
            Aucun ordre reçu pour le moment. Envoyez un message ou une note vocale depuis Telegram / WhatsApp (ou utilisez la barre de test ci-dessus).
          </p>
        ) : (
          <div className="max-h-64 overflow-y-auto divide-y divide-white/6 rounded-lg border border-white/8 bg-[#140F12]">
            {config.logs.slice(0, 15).map((log) => (
              <div key={log.id} className="p-3 space-y-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9B8992]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white uppercase">{log.channel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#D6C6CE]">{log.senderId}</span>
                    <span aria-hidden="true">·</span>
                    <span>{log.inputType === 'voice' ? 'Note Vocale' : log.inputType === 'file' ? 'Fichier' : 'Texte'}</span>
                    {log.voiceEngineUsed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#E7C796]">{log.voiceEngineUsed}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        log.status === 'executed'
                          ? 'text-emerald-400'
                          : log.status === 'paired'
                          ? 'text-[#E7C796]'
                          : log.status === 'blocked'
                          ? 'text-rose-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {log.status === 'blocked' ? (
                        <ShieldOff className="h-3 w-3" />
                      ) : (
                        <CheckCircle2 className="h-3 w-3" />
                      )}
                      <span>{log.status}</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(log.timestamp).toLocaleTimeString('fr-FR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
                <p className="text-white font-medium">{log.inputText}</p>
                <p className="text-[#A896A0] line-clamp-2">{log.replyPreview}</p>
                {log.voiceAudioUrl && (
                  <audio controls src={log.voiceAudioUrl} className="h-8 w-full max-w-md mt-1" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
