import React, { useEffect, useState } from 'react';
import {
  CustomUniFreeLlmApi,
  deleteCustomUniApiItem,
  fetchCustomUniApis,
  saveCustomUniApiItem,
  testCustomUniApiItem,
} from '../services/studioApi';
import { ANDROID_PHONE_API_LINKS } from './AndroidPhoneEmulatorModule';
import { FINANCE_TRADING_API_LINKS } from './FinanceTradingModule';
import { STUDIO_3D_API_LINKS } from './Studio3DModule';

export const MEDIA_WA_MAPS_API_LINKS = [
  {
    id: 'meta-marketing-api',
    name: 'Meta Ads Marketing API & Conversions API (CAPI)',
    category: 'Media Buying',
    description: 'Lancement automatisé de campagnes Facebook & Instagram Reels 9:16, CBO/ABO et suivi serveur CAPI.',
    endpoint: 'https://graph.facebook.com/v21.0/act_{ad_account_id}/campaigns',
    docsUrl: 'https://developers.facebook.com/docs/marketing-apis/',
    apiConsoleUrl: 'https://developers.facebook.com/apps/',
  },
  {
    id: 'tiktok-business-api',
    name: 'TikTok Business Marketing API & Spark Ads',
    category: 'Media Buying',
    description: 'Création et auto-scaling de campagnes TikTok Ads 9:16, Smart Performance et Events API.',
    endpoint: 'https://business-api.tiktok.com/open_api/v1.3/campaign/create/',
    docsUrl: 'https://business-api.tiktok.com/portal/docs',
    apiConsoleUrl: 'https://ads.tiktok.com/',
  },
  {
    id: 'google-ads-youtube-api',
    name: 'Google Ads & YouTube Shorts Marketing API',
    category: 'Media Buying',
    description: 'Pilotage des campagnes YouTube Shorts, Performance Max et Search Ads.',
    endpoint: 'https://googleads.googleapis.com/v18/customers/{customer_id}/campaigns',
    docsUrl: 'https://developers.google.com/google-ads/api/docs/start',
    apiConsoleUrl: 'https://ads.google.com/',
  },
  {
    id: 'whatsapp-cloud-wasender',
    name: 'WhatsApp Business Cloud API & WA Sender Bulk Engine',
    category: 'WA Sender Bulk',
    description: 'Envoi de campagnes WhatsApp Bulk personnalisées, templates B2B, médias 9:16 et webhooks.',
    endpoint: 'https://graph.facebook.com/v21.0/{phone_number_id}/messages',
    docsUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api',
    apiConsoleUrl: 'https://developers.facebook.com/apps/',
  },
  {
    id: 'google-maps-places-new',
    name: 'Google Maps Platform — Places API (New) & Maps JS SDK',
    category: 'Prospection Google Maps',
    description: 'Recherche Text Search B2B, ciblage géolocalisé, fiches établissements et carte interactive @vis.gl/react-google-maps.',
    endpoint: 'https://places.googleapis.com/v1/places:searchText',
    docsUrl: 'https://developers.google.com/maps/documentation/places/web-service/text-search?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
    apiConsoleUrl: 'https://console.cloud.google.com/google/maps-apis/credentials?utm_campaign=gmp_mcp_codeassist_v1_aistudio',
  },
];

export const UniApiAndSpecializedLinksPanel: React.FC = () => {
  const [uniApis, setUniApis] = useState<CustomUniFreeLlmApi[]>([]);
  const [name, setName] = useState('API UNI · Custom Free LLM (OpenAI / Local / Cloud)');
  const [baseUrl, setBaseUrl] = useState('https://api.cerebras.ai/v1/chat/completions');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('llama-3.3-70b');
  const [protocol, setProtocol] = useState<CustomUniFreeLlmApi['protocol']>('openai-compatible');
  const [notes, setNotes] = useState('Connecteur universel API UNI ajouté dans FreeLLMAPI');
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeDirectoryTab, setActiveDirectoryTab] = useState<'android' | 'finance' | '3d' | 'media-wa-maps'>('android');

  useEffect(() => {
    fetchCustomUniApis()
      .then((res) => setUniApis(res.apis || []))
      .catch(() => {});
  }, []);

  const handleAddUniApi = async () => {
    if (!baseUrl.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await saveCustomUniApiItem({
        name,
        baseUrl,
        apiKey,
        model,
        protocol,
        notes,
        enabled: true,
        isPrimaryUni: true,
      });
      setUniApis(res.apis);
      setFeedback(`API UNI "${name}" ajoutée et activée dans FreeLLMAPI !`);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'Erreur ajout API UNI');
    } finally {
      setSaving(false);
    }
  };

  const handleTestUni = async (id?: string) => {
    setTestingId(id || 'primary');
    setFeedback(null);
    try {
      const res = await testCustomUniApiItem(id);
      setFeedback(`✅ Test réussi (${res.apiUsed.name}, ${res.latencyMs}ms) : ${res.reply}`);
    } catch (e) {
      setFeedback(`⚠️ Test API UNI : ${e instanceof Error ? e.message : 'Vérifiez l’URL ou la clé API'}`);
    } finally {
      setTestingId(null);
    }
  };

  const handleDeleteUni = async (id: string) => {
    try {
      const res = await deleteCustomUniApiItem(id);
      setUniApis(res.apis);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. API UNI BUILDER IN FREELLMAPI */}
      <div className="rounded-2xl border border-amber-500/40 bg-[#140F12] p-6 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-black uppercase text-amber-300 border border-amber-500/40">
              NOUVEAU · CONNECTEUR UNIVERSEL « API UNI » DANS FREELLMAPI
            </span>
            <h3 className="mt-2 text-lg font-black text-white">
              Ajouter une API UNI (API Universelle Personnalisée Cloud ou Locale dans FreeLLMAPI)
            </h3>
            <p className="text-xs text-[#A896A0] mt-1">
              Branchez n’importe quelle API LLM gratuite ou locale (Cerebras, Hyperbolic, Chutes.ai, LM Studio, vLLM, LocalAI, Cloudflare Workers AI, Jan.ai) directement dans le routeur <code className="text-amber-300">FreeLLMAPI</code>.
            </p>
          </div>
          <button
            type="button"
            disabled={testingId !== null}
            onClick={() => void handleTestUni()}
            className="rounded-xl bg-[#E11D64] px-4 py-2 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
          >
            {testingId === 'primary' ? '⏳ Test API UNI...' : '⚡ Tester l’API UNI Active'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-white mb-1">
              Nom de votre API UNI
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white mb-1">
              Endpoint URL (OpenAI / Ollama / Custom)
            </label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://.../v1/chat/completions"
              className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-[#E7C796] font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white mb-1">
              ID du Modèle (Model ID)
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="llama-3.3-70b / qwen3:8b / deepseek-r1"
              className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-amber-300 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white mb-1">
              Clé API Bearer (Optionnelle en local)
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-... ou laisser vide"
              className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white mb-1">
              Protocole JSON
            </label>
            <select
              value={protocol}
              onChange={(e) => setProtocol(e.target.value as CustomUniFreeLlmApi['protocol'])}
              className="w-full rounded-xl border border-white/15 bg-[#0D0B0E] px-3 py-2 text-xs text-white"
            >
              <option value="openai-compatible">OpenAI-Compatible (/v1/chat/completions)</option>
              <option value="ollama-chat">Ollama Chat (/api/chat)</option>
              <option value="custom-json">Custom REST JSON</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleAddUniApi()}
              className="w-full rounded-xl bg-[#E11D64] py-2.5 text-xs font-bold text-white shadow hover:bg-[#C81757] cursor-pointer"
            >
              {saving ? '⏳ Enregistrement...' : '➕ Ajouter / Activer cette API UNI dans FreeLLMAPI'}
            </button>
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300">
            {feedback}
          </div>
        )}

        {/* Saved UNI APIs List */}
        {uniApis.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {uniApis.map((api) => (
              <div
                key={api.id}
                className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">{api.name}</span>
                    {api.isPrimaryUni && (
                      <span className="rounded bg-[#E7C796]/15 px-2 py-0.5 text-[10px] font-bold text-[#E7C796]">
                        PRIMAIRE
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[10px] text-[#E7C796] truncate">{api.baseUrl}</div>
                  <div className="text-[10px] text-[#A896A0]">
                    Modèle : <code className="text-amber-200">{api.model}</code> · {api.protocol}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleTestUni(api.id)}
                    className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                  >
                    Tester
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteUni(api.id)}
                    className="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. OFFICIAL API LINKS FOR ANDROID/PHONE BRIDGE, FINANCE/TRADING & 3D STUDIO */}
      <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <span className="rounded-lg border border-[#E7C796]/35 bg-[#E7C796]/10 px-3 py-1 text-[11px] font-bold uppercase text-[#E7C796]">
              ANNUAIRE CENTRAL DES LIENS API : ANDROID &amp; TÉLÉPHONE · FINANCE &amp; TRADING · STUDIO 3D
            </span>
            <h3 className="mt-2 text-lg font-bold text-white">
              Liens API Officiels &amp; Documentation des Outils Nécessaires
            </h3>
            <p className="text-xs text-[#A896A0] mt-1">
              Accès direct aux clés API, documentations et endpoints pour l’Émulateur Android &amp; Liaison Téléphone, le Terminal Finance &amp; Trading et le Studio 3D Spatial.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveDirectoryTab('android')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                activeDirectoryTab === 'android'
                  ? 'bg-[#E11D64] text-white font-bold'
                  : 'bg-[#0D0B0E] text-[#C8B9C1] border border-white/10 hover:bg-[#1B1418]'
              }`}
            >
              📱 API Émulateur Android &amp; Téléphone ({ANDROID_PHONE_API_LINKS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveDirectoryTab('finance')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                activeDirectoryTab === 'finance'
                  ? 'bg-[#E11D64] text-white font-bold'
                  : 'bg-[#0D0B0E] text-[#C8B9C1] border border-white/10 hover:bg-[#1B1418]'
              }`}
            >
              📈 API Finance &amp; Trading ({FINANCE_TRADING_API_LINKS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveDirectoryTab('3d')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                activeDirectoryTab === '3d'
                  ? 'bg-[#E11D64] text-white font-bold'
                  : 'bg-[#0D0B0E] text-[#C8B9C1] border border-white/10 hover:bg-[#1B1418]'
              }`}
            >
              🧊 API Studio 3D &amp; Spatial AI ({STUDIO_3D_API_LINKS.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveDirectoryTab('media-wa-maps')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                activeDirectoryTab === 'media-wa-maps'
                  ? 'bg-[#E11D64] text-white font-bold'
                  : 'bg-[#0D0B0E] text-[#C8B9C1] border border-white/10 hover:bg-[#1B1418]'
              }`}
            >
              🚀 API Media Buying, WA Sender &amp; Google Maps ({MEDIA_WA_MAPS_API_LINKS.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(activeDirectoryTab === 'android'
            ? ANDROID_PHONE_API_LINKS
            : activeDirectoryTab === 'finance'
              ? FINANCE_TRADING_API_LINKS
              : activeDirectoryTab === '3d'
                ? STUDIO_3D_API_LINKS
                : MEDIA_WA_MAPS_API_LINKS
          ).map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{item.name}</span>
                  <span className="rounded bg-[#1B1418] border border-white/10 px-2 py-0.5 text-[10px] font-bold text-[#E7C796]">
                    {item.category}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#A896A0]">{item.description}</p>
                <div className="mt-2 rounded bg-[#140F12] border border-white/8 px-2 py-1 font-mono text-[10px] text-[#E7C796] truncate">
                  {item.endpoint}
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <a
                  href={item.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-white/20"
                >
                  📖 Documentation API
                </a>
                <a
                  href={item.apiConsoleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-[#E11D64]/25 border border-[#E11D64]/50 px-2.5 py-1 text-[10px] font-bold text-[#E7C796] hover:bg-[#E11D64]/40"
                >
                  🔑 Clé API / Console
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
