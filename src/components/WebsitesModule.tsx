import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Code,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  addWebsiteApi,
  aiAuditWebsiteApi,
  deleteWebsiteApi,
  fetchWebsitesApi,
  IntegratedWebsite,
  probeWebsiteApi,
} from '../services/studioApi';

const CMS_OPTIONS = [
  'Shopify',
  'WooCommerce / WordPress',
  'YouCan / COD Network',
  'Wix / Webflow',
  'React / Next.js / Custom',
  'Tunnel de Vente (Systeme.io / ClickFunnels)',
];

export function WebsitesModule() {
  const [websites, setWebsites] = useState<IntegratedWebsite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [cms, setCms] = useState(CMS_OPTIONS[0]);
  const [adding, setAdding] = useState(false);

  const [probingId, setProbingId] = useState<string | null>(null);
  const [auditingId, setAuditingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadSites = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWebsitesApi();
      setWebsites(res.websites);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement sites web.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSites();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setAdding(true);
    setError(null);
    setNotice(null);
    try {
      const res = await addWebsiteApi({ name: name.trim(), url: url.trim(), cms });
      setWebsites(res.websites);
      setName('');
      setUrl('');
      setNotice(`Site "${res.site.name}" intégré et prêt à être sondé / connecté.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur ajout site web.');
    } finally {
      setAdding(false);
    }
  };

  const handleProbe = async (id: string) => {
    setProbingId(id);
    setError(null);
    try {
      const res = await probeWebsiteApi(id);
      setWebsites(res.websites);
      setNotice(
        `Sonde temps réel OK : ${res.site.name} → HTTP ${res.site.httpStatus} (${res.site.latencyMs}ms).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec vérification du site.');
    } finally {
      setProbingId(null);
    }
  };

  const handleAudit = async (id: string) => {
    setAuditingId(id);
    setError(null);
    try {
      const res = await aiAuditWebsiteApi(id);
      setWebsites(res.websites);
      setNotice(`Audit CRO/SEO IA généré pour ${res.site.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur audit IA.');
    } finally {
      setAuditingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await deleteWebsiteApi(id);
      setWebsites(res.websites);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression site.');
    }
  };

  const handleCopySnippet = async (site: IntegratedWebsite) => {
    const origin = window.location.origin;
    const snippet = `<!-- HEYDERN Call Center & CRM Bridge (${site.name}) -->
<script>
window.HEYDERN_SITE = { siteId: "${site.id}", webhook: "${origin}/api/callcenter/handle-message", crm: "${origin}/api/crm/leads" };
</script>`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(site.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 max-w-[1320px] mx-auto">
      <div>
        <p className="text-xs font-medium text-[#E7C796] mb-1">
          Connecteur Sites Web, Boutiques & Tunnels · Sonde HTTP Temps Réel, Audit IA & Bridge CRM / Call Center
        </p>
        <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
          Intégration de Mes Sites Web ({websites.length})
        </h1>
        <p className="text-xs text-[#A896A0] mt-1">
          Connectez vos boutiques Shopify, WordPress, YouCan ou sites sur-mesure : vérifiez leur statut en direct, lancez un audit conversion IA et copiez le bridge CRM/Call Center.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
      >
        <p className="text-xs font-bold text-white flex items-center gap-1.5">
          <Globe className="h-4 w-4 text-[#E11D64]" />
          Intégrer un Nouveau Site Web
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nom (ex : Ma Boutique Beauté)"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
          <input
            type="url"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://mon-site.com"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
          <select
            value={cms}
            onChange={(e) => setCms(e.target.value)}
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
          >
            {CMS_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
          >
            {adding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Connecter le Site</span>
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-xs text-[#9B8992] py-8 text-center">Chargement des sites...</p>
      ) : websites.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#140F12]/60 p-10 text-center text-xs text-[#A896A0]">
          Aucun site web connecté pour le moment. Ajoutez l’URL de votre boutique ou landing page ci-dessus pour l’intégrer à HEYDERN.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {websites.map((site) => (
            <div
              key={site.id}
              className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate">{site.name}</h3>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        site.status === 'online'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : site.status === 'error'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-white/10 text-[#A896A0]'
                      }`}
                    >
                      {site.status === 'online'
                        ? `En ligne (${site.httpStatus} · ${site.latencyMs}ms)`
                        : site.status === 'error'
                          ? `Erreur (${site.httpStatus || 'HTTP'})`
                          : 'Non sondé'}
                    </span>
                  </div>
                  <a
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#E7C796] hover:underline mt-0.5"
                  >
                    <span className="truncate max-w-[320px]">{site.url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  <p className="text-[11px] text-[#8F7D86]">Plateforme : {site.cms}</p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDelete(site.id)}
                  className="text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {site.pageTitle && (
                <div className="rounded-xl bg-[#0D0B0E] p-3 text-[11px] space-y-1">
                  <p className="text-white font-semibold">Titre SEO : {site.pageTitle}</p>
                  {site.metaDescription && <p className="text-[#A896A0]">{site.metaDescription}</p>}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={probingId === site.id}
                  onClick={() => void handleProbe(site.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-emerald-400/50 cursor-pointer"
                >
                  {probingId === site.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                  )}
                  <span>Tester en Direct</span>
                </button>

                <button
                  type="button"
                  disabled={auditingId === site.id}
                  onClick={() => void handleAudit(site.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  {auditingId === site.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Audit CRO & Ads IA</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopySnippet(site)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/35 bg-[#0D0B0E] px-3 text-xs font-semibold text-[#E7C796] cursor-pointer"
                >
                  {copiedId === site.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Code className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedId === site.id ? 'Snippet copié !' : 'Copier Bridge CRM/Call'}</span>
                  <Copy className="h-3 w-3 opacity-70" />
                </button>
              </div>

              {site.aiAudit && (
                <div className="rounded-xl border border-[#E7C796]/25 bg-[#0D0B0E] p-3.5 text-xs text-[#E5DCE1] whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed">
                  {site.aiAudit}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
