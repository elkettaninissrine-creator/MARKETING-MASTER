import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Power,
  Save,
  Zap,
} from 'lucide-react';
import {
  fetchSocialConnections,
  PublishPlatformId,
  SocialAccountConfig,
  testSocialConnectionApi,
  updateSocialConnectionApi,
} from '../services/studioApi';

export const SOCIAL_PLATFORM_META: Record<
  PublishPlatformId,
  {
    shortLabel: string;
    accent: string;
    handlePlaceholder: string;
    idLabel: string;
    apiPortalUrl: string;
    apiPortalLabel: string;
    appUrl: string;
  }
> = {
  tiktok: {
    shortLabel: 'TikTok',
    accent: '#E11D64',
    handlePlaceholder: '@votre_compte_tiktok',
    idLabel: 'TikTok Open ID / Business ID',
    apiPortalUrl: 'https://developers.tiktok.com/',
    apiPortalLabel: 'TikTok API',
    appUrl: 'https://www.tiktok.com/upload',
  },
  instagram: {
    shortLabel: 'Instagram',
    accent: '#EC4899',
    handlePlaceholder: '@votre_compte_instagram',
    idLabel: 'Instagram Business Account ID',
    apiPortalUrl: 'https://developers.facebook.com/docs/instagram-api/',
    apiPortalLabel: 'Instagram API',
    appUrl: 'https://www.instagram.com/',
  },
  facebook: {
    shortLabel: 'Facebook',
    accent: '#3B82F6',
    handlePlaceholder: 'Nom de votre Page Facebook',
    idLabel: 'Facebook Page ID',
    apiPortalUrl: 'https://developers.facebook.com/apps/',
    apiPortalLabel: 'Meta Graph API',
    appUrl: 'https://business.facebook.com/',
  },
  whatsapp: {
    shortLabel: 'WhatsApp',
    accent: '#10B981',
    handlePlaceholder: '+212 6 XX XX XX XX',
    idLabel: 'WhatsApp Phone Number ID',
    apiPortalUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api/',
    apiPortalLabel: 'WhatsApp Cloud API',
    appUrl: 'https://web.whatsapp.com/',
  },
  youtube: {
    shortLabel: 'YouTube',
    accent: '#EF4444',
    handlePlaceholder: '@VotreChaineYouTube',
    idLabel: 'YouTube Channel ID (UC...)',
    apiPortalUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com',
    apiPortalLabel: 'YouTube Data API',
    appUrl: 'https://studio.youtube.com/',
  },
  snapchat: {
    shortLabel: 'Snapchat',
    accent: '#F59E0B',
    handlePlaceholder: '@votre_snapchat',
    idLabel: 'Snapchat Org / Profile ID',
    apiPortalUrl: 'https://developers.snap.com/',
    apiPortalLabel: 'Snap Kit API',
    appUrl: 'https://ads.snapchat.com/',
  },
  linkedin: {
    shortLabel: 'LinkedIn',
    accent: '#0A66C2',
    handlePlaceholder: 'linkedin.com/company/...',
    idLabel: 'LinkedIn Org / Author URN',
    apiPortalUrl: 'https://www.linkedin.com/developers/',
    apiPortalLabel: 'LinkedIn API',
    appUrl: 'https://www.linkedin.com/feed/',
  },
  x: {
    shortLabel: 'X (Twitter)',
    accent: '#94A3B8',
    handlePlaceholder: '@votre_compte_x',
    idLabel: 'X Account / User ID',
    apiPortalUrl: 'https://developer.x.com/',
    apiPortalLabel: 'X Developer API',
    appUrl: 'https://x.com/compose/post',
  },
  pinterest: {
    shortLabel: 'Pinterest',
    accent: '#E60023',
    handlePlaceholder: '@votre_pinterest',
    idLabel: 'Pinterest Board ID',
    apiPortalUrl: 'https://developers.pinterest.com/',
    apiPortalLabel: 'Pinterest API',
    appUrl: 'https://www.pinterest.com/pin-creation-tool/',
  },
  telegram: {
    shortLabel: 'Telegram',
    accent: '#26A5E4',
    handlePlaceholder: '@votre_canal_telegram',
    idLabel: 'Telegram Chat / Channel ID',
    apiPortalUrl: 'https://core.telegram.org/bots/api',
    apiPortalLabel: 'Telegram Bot API',
    appUrl: 'https://web.telegram.org/',
  },
};

interface SocialConnectionsPanelProps {
  focusPlatform?: PublishPlatformId | null;
  onConnectionsLoaded?: (connections: SocialAccountConfig[]) => void;
}

export function SocialConnectionsPanel({
  focusPlatform = null,
  onConnectionsLoaded,
}: SocialConnectionsPanelProps) {
  const [accounts, setAccounts] = useState<SocialAccountConfig[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<PublishPlatformId | null>(focusPlatform);
  const [drafts, setDrafts] = useState<
    Record<string, { handle: string; accountId: string; webhookUrl: string; autoPublishEnabled: boolean }>
  >({});
  const [loading, setLoading] = useState(true);
  const [savingPlatform, setSavingPlatform] = useState<string | null>(null);
  const [testingPlatform, setTestingPlatform] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; msg: string }>>({});

  useEffect(() => {
    if (focusPlatform) {
      setSelectedPlatform(focusPlatform);
      setTimeout(() => {
        const el = document.getElementById(`social-card-${focusPlatform}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }
  }, [focusPlatform]);

  useEffect(() => {
    fetchSocialConnections()
      .then((res) => {
        setAccounts(res.connections);
        onConnectionsLoaded?.(res.connections);
        const init: Record<
          string,
          { handle: string; accountId: string; webhookUrl: string; autoPublishEnabled: boolean }
        > = {};
        for (const c of res.connections) {
          init[c.platform] = {
            handle: c.handle,
            accountId: c.accountId,
            webhookUrl: c.webhookUrl,
            autoPublishEnabled: c.autoPublishEnabled,
          };
        }
        setDrafts(init);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDraft = (
    platform: PublishPlatformId,
    patch: Partial<{ handle: string; accountId: string; webhookUrl: string; autoPublishEnabled: boolean }>
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [platform]: {
        ...(prev[platform] || { handle: '', accountId: '', webhookUrl: '', autoPublishEnabled: false }),
        ...patch,
      },
    }));
  };

  const handleSave = async (platform: PublishPlatformId) => {
    const d = drafts[platform];
    if (!d) return;
    setSavingPlatform(platform);
    try {
      const res = await updateSocialConnectionApi(platform, d);
      setAccounts((prev) => {
        const next = prev.map((a) => (a.platform === platform ? res.connection : a));
        onConnectionsLoaded?.(next);
        return next;
      });
      setFeedback((prev) => ({
        ...prev,
        [platform]: { ok: true, msg: 'Connexion enregistrée.' },
      }));
    } catch (err) {
      setFeedback((prev) => ({
        ...prev,
        [platform]: {
          ok: false,
          msg: err instanceof Error ? err.message : 'Erreur de sauvegarde.',
        },
      }));
    } finally {
      setSavingPlatform(null);
    }
  };

  const handleTest = async (platform: PublishPlatformId) => {
    setTestingPlatform(platform);
    try {
      const d = drafts[platform];
      if (d) {
        await updateSocialConnectionApi(platform, d);
      }
      const res = await testSocialConnectionApi(platform);
      setAccounts((prev) => {
        const next = prev.map((a) => (a.platform === platform ? res.account : a));
        onConnectionsLoaded?.(next);
        return next;
      });
      setFeedback((prev) => ({
        ...prev,
        [platform]: { ok: res.ok, msg: res.message },
      }));
    } catch (err) {
      setFeedback((prev) => ({
        ...prev,
        [platform]: {
          ok: false,
          msg: err instanceof Error ? err.message : 'Échec du test.',
        },
      }));
    } finally {
      setTestingPlatform(null);
    }
  };

  const connectedCount = accounts.filter((a) => a.connected).length;

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#E7C796] mb-1 tabular-nums">
              Hub Connexions Sociales · {connectedCount}/{accounts.length || 6} réseau(x) connecté(s)
            </p>
            <h2 className="text-lg font-bold text-white">
              Connecter tous vos Réseaux Sociaux (API Officielle & Webhooks)
            </h2>
            <p className="text-xs text-[#A896A0] mt-1">
              Cliquez sur un réseau ci-dessous pour configurer son compte, ouvrir son portail API officiel ou tester son webhook de publication directe (Make, n8n, Zapier, Metricool).
            </p>
          </div>
          <Globe className="h-6 w-6 text-[#E7C796] shrink-0" />
        </div>

        {/* Quick Social Buttons Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/8">
          {(Object.keys(SOCIAL_PLATFORM_META) as PublishPlatformId[]).map((platform) => {
            const meta = SOCIAL_PLATFORM_META[platform];
            const acc = accounts.find((a) => a.platform === platform);
            const active = selectedPlatform === platform;
            return (
              <button
                key={platform}
                type="button"
                onClick={() => {
                  setSelectedPlatform(platform);
                  document
                    .getElementById(`social-card-${platform}`)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }}
                className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[#E11D64] bg-[#E11D64] text-white'
                    : acc?.connected
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400'
                    : 'border-white/12 bg-[#0D0B0E] text-white hover:border-[#E7C796]/60'
                }`}
              >
                <span>{meta.shortLabel}</span>
                <span className="text-[10px] opacity-80">
                  · {acc?.connected ? 'Connecté' : 'Configurer'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl bg-[#140F12] border border-white/8 p-8 text-center text-xs text-[#9B8992]">
          Chargement des connexions sociales...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {accounts.map((acc) => {
            const meta = SOCIAL_PLATFORM_META[acc.platform];
            const d = drafts[acc.platform] || {
              handle: acc.handle,
              accountId: acc.accountId,
              webhookUrl: acc.webhookUrl,
              autoPublishEnabled: acc.autoPublishEnabled,
            };
            const fb = feedback[acc.platform];
            const isHighlighted = selectedPlatform === acc.platform;

            return (
              <div
                id={`social-card-${acc.platform}`}
                key={acc.platform}
                className={`rounded-xl bg-[#140F12] border p-5 space-y-3.5 transition-colors ${
                  isHighlighted ? 'border-[#E11D64]' : 'border-white/8'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">{acc.label}</h3>
                    <p className="text-[11px] font-mono text-[#9B8992] mt-0.5">
                      Secret serveur : <span className="text-[#E7C796]">{acc.envVar}</span>{' '}
                      ({acc.secretConfigured ? 'Détecté' : 'Optionnel'})
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-semibold ${
                        acc.connected ? 'text-emerald-400' : 'text-[#8F7D86]'
                      }`}
                    >
                      {acc.connected ? 'Connecté' : 'À connecter'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(acc.platform, { autoPublishEnabled: !d.autoPublishEnabled })
                      }
                      title={
                        d.autoPublishEnabled
                          ? 'Diffusion auto activée'
                          : 'Activer la diffusion auto sur ce réseau'
                      }
                      className={`inline-flex h-8 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold cursor-pointer ${
                        d.autoPublishEnabled
                          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/10 bg-[#0D0B0E] text-[#8F7D86]'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      <span>Auto</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] text-[#C7B6BF] mb-1">Compte / Handle</label>
                    <input
                      type="text"
                      value={d.handle}
                      onChange={(e) => updateDraft(acc.platform, { handle: e.target.value })}
                      placeholder={meta.handlePlaceholder}
                      className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white focus:border-[#E11D64] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#C7B6BF] mb-1">{meta.idLabel}</label>
                    <input
                      type="text"
                      value={d.accountId}
                      onChange={(e) => updateDraft(acc.platform, { accountId: e.target.value })}
                      placeholder="ID public de page / chaîne"
                      className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white focus:border-[#E11D64] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block text-[11px] text-[#C7B6BF] mb-1">
                    Webhook de publication directe (Make / n8n / Zapier / Metricool)
                  </label>
                  <input
                    type="url"
                    value={d.webhookUrl}
                    onChange={(e) => updateDraft(acc.platform, { webhookUrl: e.target.value })}
                    placeholder="https://hook.eu2.make.com/..."
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white focus:border-[#E11D64] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSave(acc.platform)}
                      disabled={savingPlatform === acc.platform}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
                    >
                      {savingPlatform === acc.platform ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      <span>Enregistrer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleTest(acc.platform)}
                      disabled={testingPlatform === acc.platform}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796]/60 disabled:opacity-60 cursor-pointer"
                    >
                      {testingPlatform === acc.platform ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Zap className="h-3.5 w-3.5" />
                      )}
                      <span>Tester</span>
                    </button>

                    <a
                      href={meta.apiPortalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-[11px] font-semibold text-[#D6C6CE] hover:border-[#E7C796]/50 hover:text-white whitespace-nowrap"
                    >
                      <ExternalLink className="h-3 w-3 text-[#E7C796]" />
                      <span>{meta.apiPortalLabel}</span>
                    </a>

                    <a
                      href={meta.appUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-[11px] font-medium text-[#A896A0] hover:text-white whitespace-nowrap"
                    >
                      <span>Ouvrir {meta.shortLabel}</span>
                    </a>
                  </div>

                  {(fb || acc.lastTestStatus) && (
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] truncate max-w-[260px] ${
                        fb ? (fb.ok ? 'text-emerald-400' : 'text-amber-300') : 'text-[#9B8992]'
                      }`}
                    >
                      {fb?.ok && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                      <span className="truncate">{fb ? fb.msg : acc.lastTestStatus}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
