import React, { useEffect, useState } from 'react';
import {
  Rocket,
  TrendingUp,
  Search,
  Globe,
  BarChart3,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  Play,
  Pause,
  RefreshCw,
  FileSpreadsheet,
} from 'lucide-react';
import { ProductBrief } from '../types/campaign';
import {
  MediaBuyingState,
  MediaBuyingCampaignItem,
  MarketIntelReportItem,
  fetchMediaBuyingStateApi,
  saveMediaBuyingStateApi,
  autoLaunchMediaBuyingCampaignApi,
  runMarketIntelligenceWebSearchApi,
} from '../services/studioApi';

interface MediaBuyingMarketIntelModuleProps {
  brief: ProductBrief;
  onStatus?: (msg: string) => void;
}

const ALL_PLATFORMS: MediaBuyingCampaignItem['platform'][] = [
  'Meta Ads (FB & IG Reels)',
  'TikTok Ads Business',
  'Google Ads & YouTube Shorts',
  'Snapchat Ads',
  'LinkedIn & X Ads',
];

const MARKET_DOMAINS: MarketIntelReportItem['domain'][] = [
  'Marketing & Publicité',
  'Finance & Trading Macro',
  'Analyse Concurrents & Offres',
  'Tendances Produits Gagnants',
  'Web Search Libre',
];

export const MediaBuyingMarketIntelModule: React.FC<MediaBuyingMarketIntelModuleProps> = ({
  brief,
  onStatus,
}) => {
  const [state, setState] = useState<MediaBuyingState | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'campaigns' | 'web-search' | 'accounts'>('campaigns');

  // Auto-Launch Campaign form state
  const [productName, setProductName] = useState(brief.productName || 'Offre VIP HEYDERN');
  const [niche] = useState<string>(brief.niche || 'beaute');
  const [targetZone, setTargetZone] = useState(brief.cityOrZone || 'Maroc, France & Europe');
  const [offerLabel, setOfferLabel] = useState(brief.heroOfferLabel || 'Pack VIP -30% + Livraison Gratuite');
  const [selectedPlatforms, setSelectedPlatforms] = useState<MediaBuyingCampaignItem['platform'][]>([
    'Meta Ads (FB & IG Reels)',
    'TikTok Ads Business',
    'Google Ads & YouTube Shorts',
  ]);
  const [dailyBudgetEur, setDailyBudgetEur] = useState(150);
  const [objective, setObjective] = useState<MediaBuyingCampaignItem['objective']>('Messages WhatsApp & COD');
  const [budgetMode, setBudgetMode] = useState<MediaBuyingCampaignItem['budgetMode']>('CBO (Advantage+)');
  const [launching, setLaunching] = useState(false);
  const [lastBlueprint, setLastBlueprint] = useState<string>('');
  const [lastExcelFile, setLastExcelFile] = useState<string>('');

  // Live Market Intelligence & Web Search state
  const [searchDomain, setSearchDomain] = useState<MarketIntelReportItem['domain']>('Marketing & Publicité');
  const [searchQuery, setSearchQuery] = useState(
    `Analyse du marché ${brief.productName || 'E-Commerce & Reels 9:16'} (${brief.cityOrZone || 'Maroc & Europe'}) : coûts CPM/CPA Meta & TikTok Ads, angles créatifs gagnants et tendances financières`
  );
  const [searchingWeb, setSearchingWeb] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchMediaBuyingStateApi()
      .then((res) => {
        if (mounted) {
          setState(res.state);
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const togglePlatform = (plat: MediaBuyingCampaignItem['platform']) => {
    setSelectedPlatforms((prev) =>
      prev.includes(plat) ? prev.filter((p) => p !== plat) : [...prev, plat]
    );
  };

  const handleAutoLaunch = async () => {
    if (selectedPlatforms.length === 0) {
      onStatus?.('Sélectionnez au moins une plateforme publicitaire.');
      return;
    }
    setLaunching(true);
    try {
      const res = await autoLaunchMediaBuyingCampaignApi({
        productName,
        niche,
        targetZone,
        offerLabel,
        platforms: selectedPlatforms,
        dailyBudgetEur,
        objective,
        budgetMode,
      });
      setState(res.state);
      setLastBlueprint(res.strategyBlueprint);
      setLastExcelFile(res.excelFile);
      onStatus?.(
        `🚀 ${res.createdCampaigns.length} campagnes publicitaires lancées automatiquement (${res.excelFile}) !`
      );
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur lancement Media Buying');
    } finally {
      setLaunching(false);
    }
  };

  const handleToggleCampaignStatus = async (campaignId: string) => {
    if (!state) return;
    const updatedCampaigns = state.campaigns.map((c) => {
      if (c.id !== campaignId) return c;
      const nextStatus: MediaBuyingCampaignItem['status'] =
        c.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      return { ...c, status: nextStatus };
    });
    const res = await saveMediaBuyingStateApi({ campaigns: updatedCampaigns });
    setState(res.state);
    onStatus?.('Statut de la campagne mis à jour.');
  };

  const handleScaleCampaign = async (campaignId: string) => {
    if (!state) return;
    const updatedCampaigns = state.campaigns.map((c) => {
      if (c.id !== campaignId) return c;
      const scaledBudget = Math.round(c.dailyBudgetEur * 1.25);
      return {
        ...c,
        dailyBudgetEur: scaledBudget,
        status: 'SCALING' as const,
      };
    });
    const res = await saveMediaBuyingStateApi({ campaigns: updatedCampaigns });
    setState(res.state);
    onStatus?.('📈 Budget scalé de +25% (Auto-Scale ROAS Winner) !');
  };

  const handleRunWebSearch = async (presetQuery?: string, presetDomain?: MarketIntelReportItem['domain']) => {
    const q = presetQuery || searchQuery;
    const d = presetDomain || searchDomain;
    if (!q.trim()) return;
    setSearchingWeb(true);
    try {
      const res = await runMarketIntelligenceWebSearchApi({
        domain: d,
        query: q,
      });
      setState(res.state);
      onStatus?.(`🌐 Analyse de marché & Web Search terminée via ${res.report.providerName}`);
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur Web Search');
    } finally {
      setSearchingWeb(false);
    }
  };

  if (loading || !state) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#140F12] p-8 text-center text-sm text-[#C8B9C1]">
        Chargement du moteur Media Buying Autonome &amp; Web Search IA...
      </div>
    );
  }

  const totalDailyBudget = state.campaigns
    .filter((c) => c.status !== 'PAUSED')
    .reduce((acc, c) => acc + c.dailyBudgetEur, 0);
  const totalSpend = state.campaigns.reduce((acc, c) => acc + c.spendEur, 0);
  const totalRevenue = state.campaigns.reduce((acc, c) => acc + c.revenueEur, 0);
  const avgRoas = totalSpend > 0 ? (totalRevenue / totalSpend).toFixed(2) : state.targetRoas.toFixed(2);

  return (
    <div className="space-y-6">
      {/* Top Executive Banner */}
      <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#E11D64]/35 bg-[#E11D64]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#E7C796]">
              <Rocket className="h-3.5 w-3.5 text-[#E11D64]" />
              MEDIA BUYING AUTONOME IA · META / TIKTOK / GOOGLE / SNAP + LIVE WEB SEARCH
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold text-white">
              Pilote Publicitaire Automatique &amp; Intelligence de Marché (Marketing + Finance)
            </h2>
            <p className="mt-1 text-xs text-[#A896A0]">
              L’application configure, optimise et lance vos campagnes publicitaires 9:16 à votre place (CBO/ABO, Stop-Loss, Auto-Scale ROAS) et analyse les marchés Marketing &amp; Finance en direct via Google Web Search.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('campaigns')}
              className={`rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                activeTab === 'campaigns'
                  ? 'bg-[#E11D64] text-white shadow-lg shadow-[#E11D64]/25'
                  : 'border border-white/12 bg-[#0D0B0E] text-[#C8B9C1] hover:bg-[#1B1418] hover:text-white'
              }`}
            >
              🚀 Auto-Lanceur de Campagnes ({state.campaigns.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('web-search')}
              className={`rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                activeTab === 'web-search'
                  ? 'bg-[#E11D64] text-white shadow-lg shadow-[#E11D64]/25'
                  : 'border border-white/12 bg-[#0D0B0E] text-[#C8B9C1] hover:bg-[#1B1418] hover:text-white'
              }`}
            >
              🌐 Analyse Marché Marketing/Finance &amp; Web Search ({state.marketReports.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('accounts')}
              className={`rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                activeTab === 'accounts'
                  ? 'bg-[#E11D64] text-white shadow-lg shadow-[#E11D64]/25'
                  : 'border border-white/12 bg-[#0D0B0E] text-[#C8B9C1] hover:bg-[#1B1418] hover:text-white'
              }`}
            >
              🔗 Comptes Ads &amp; Pixels CAPI ({state.connectedAdAccounts.length})
            </button>
          </div>
        </div>

        {/* Live KPI Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3.5">
            <div className="text-[11px] font-bold text-[#9B8992]">BUDGET QUOTIDIEN ACTIF</div>
            <div className="mt-1 text-xl font-black text-white">{totalDailyBudget} € / jour</div>
            <div className="text-[10px] text-emerald-400">Autopilote CBO/ABO activé</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3.5">
            <div className="text-[11px] font-bold text-[#9B8992]">ROAS MOYEN CONSOLIDÉ</div>
            <div className="mt-1 text-xl font-black text-[#E7C796]">{avgRoas}x</div>
            <div className="text-[10px] text-[#9B8992]">Cible min : {state.targetRoas}x</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3.5">
            <div className="text-[11px] font-bold text-[#9B8992]">REVENUS GÉNÉRÉS (ADS)</div>
            <div className="mt-1 text-xl font-black text-emerald-400">{totalRevenue} €</div>
            <div className="text-[10px] text-[#9B8992]">Dépense : {totalSpend} €</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3.5">
            <div className="text-[11px] font-bold text-[#9B8992]">PROTECTION STOP-LOSS IA</div>
            <div className="mt-1 text-xl font-black text-[#E11D64]">ACTIVE 24/7</div>
            <div className="text-[10px] text-[#9B8992]">Coupe auto si CPA &gt; {state.maxCpaEur}€</div>
          </div>
        </div>
      </div>

      {/* TAB 1: AUTO-LAUNCH CAMPAIGNS */}
      {activeTab === 'campaigns' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: 1-Click Campaign Launcher */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#E11D64]" />
                  Lancer les Campagnes à ma place (1-Clic)
                </h3>
                <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-400">
                  AUTO-BUYER IA
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold text-[#C8B9C1]">Produit / Offre à propulser</label>
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0D0B0E] px-3 py-2 text-xs text-white focus:border-[#E11D64]/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#C8B9C1]">Zone géographique ciblée</label>
                  <input
                    type="text"
                    value={targetZone}
                    onChange={(e) => setTargetZone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0D0B0E] px-3 py-2 text-xs text-white focus:border-[#E11D64]/50 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold text-[#C8B9C1]">Promesse &amp; Offre Irrésistible</label>
                  <input
                    type="text"
                    value={offerLabel}
                    onChange={(e) => setOfferLabel(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0D0B0E] px-3 py-2 text-xs text-white focus:border-[#E11D64]/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#C8B9C1]">Budget Total Quotidien (€)</label>
                  <input
                    type="number"
                    min={20}
                    max={10000}
                    value={dailyBudgetEur}
                    onChange={(e) => setDailyBudgetEur(Number(e.target.value) || 50)}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0D0B0E] px-3 py-2 text-xs text-white focus:border-[#E11D64]/50 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold text-[#C8B9C1]">Objectif d’Optimisation</label>
                  <select
                    value={objective}
                    onChange={(e) => setObjective(e.target.value as MediaBuyingCampaignItem['objective'])}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0D0B0E] px-3 py-2 text-xs text-white focus:border-[#E11D64]/50 focus:outline-none"
                  >
                    <option value="Messages WhatsApp & COD">Messages WhatsApp &amp; COD</option>
                    <option value="Conversions / Achat Direct">Conversions / Achat Direct</option>
                    <option value="Génération de Leads B2B">Génération de Leads B2B</option>
                    <option value="Trafic & Vues Vidéo 9:16">Trafic &amp; Vues Vidéo 9:16</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#C8B9C1]">Architecture Budget</label>
                  <select
                    value={budgetMode}
                    onChange={(e) => setBudgetMode(e.target.value as MediaBuyingCampaignItem['budgetMode'])}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#0D0B0E] px-3 py-2 text-xs text-white focus:border-[#E11D64]/50 focus:outline-none"
                  >
                    <option value="CBO (Advantage+)">CBO (Advantage+ Auto-Optimization)</option>
                    <option value="ABO (Test Créatif)">ABO (Test Créatif Multi-Hooks 9:16)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#C8B9C1]">
                  Plateformes Publicitaires à activer simultanément
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_PLATFORMS.map((plat) => {
                    const active = selectedPlatforms.includes(plat);
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => togglePlatform(plat)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-[#E11D64] text-white shadow'
                            : 'border border-white/10 bg-[#0D0B0E] text-[#9B8992] hover:bg-[#1B1418] hover:text-white'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {plat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled={launching}
                onClick={handleAutoLaunch}
                className="w-full rounded-xl bg-[#E11D64] hover:bg-[#C81757] px-5 py-3.5 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 transition-colors"
              >
                {launching ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Configuration &amp; Lancement IA en cours...
                  </>
                ) : (
                  <>
                    <Rocket className="h-4 w-4" />
                    🚀 LANCER LES CAMPAGNES PUBLICITAIRES À MA PLACE
                  </>
                )}
              </button>

              {lastExcelFile && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 shrink-0" />
                  <span>
                    Plan Media Buying Excel généré automatiquement dans <code>{lastExcelFile}</code>
                  </span>
                </div>
              )}

              {lastBlueprint && (
                <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-2 max-h-72 overflow-y-auto">
                  <div className="text-xs font-bold text-[#E7C796]">
                    📋 STRATÉGIE MEDIA BUYING GÉNÉRÉE PAR L’AGENT :
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs text-[#C8B9C1] leading-relaxed">
                    {lastBlueprint}
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* Right: Active Campaigns & Auto-Rules */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#E7C796]" />
                  Campagnes Publicitaires en Cours &amp; Règles Auto-Scale / Stop-Loss
                </h3>
                <span className="text-xs text-[#9B8992]">{state.campaigns.length} campagnes actives</span>
              </div>

              <div className="space-y-3">
                {state.campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="rounded-xl border border-white/8 bg-[#0D0B0E] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              camp.status === 'SCALING'
                                ? 'bg-[#E7C796]/15 text-[#E7C796] border border-[#E7C796]/40'
                                : camp.status === 'ACTIVE'
                                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                                  : 'bg-[#1B1418] text-[#9B8992] border border-white/10'
                            }`}
                          >
                            {camp.status}
                          </span>
                          <span className="text-xs font-bold text-[#E11D64]">{camp.platform}</span>
                          <span className="text-[11px] text-[#9B8992]">· {camp.budgetMode}</span>
                        </div>
                        <h4 className="mt-1 text-sm font-bold text-white">{camp.name}</h4>
                        <p className="text-[11px] text-[#9B8992]">{camp.targetingSummary}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleScaleCampaign(camp.id)}
                          className="rounded-xl bg-[#E7C796]/15 border border-[#E7C796]/40 px-3 py-1.5 text-[11px] font-bold text-[#E7C796] hover:bg-[#E7C796]/25 cursor-pointer flex items-center gap-1"
                        >
                          <TrendingUp className="h-3.5 w-3.5" />
                          Scaler +25%
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleCampaignStatus(camp.id)}
                          className="rounded-xl border border-white/12 bg-[#140F12] px-3 py-1.5 text-[11px] font-semibold text-[#C8B9C1] hover:bg-[#1B1418] hover:text-white cursor-pointer flex items-center gap-1"
                        >
                          {camp.status === 'PAUSED' ? (
                            <>
                              <Play className="h-3.5 w-3.5 text-emerald-400" /> Relancer
                            </>
                          ) : (
                            <>
                              <Pause className="h-3.5 w-3.5 text-[#E11D64]" /> Pause
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 rounded-xl border border-white/6 bg-[#140F12] p-2.5 text-center">
                      <div>
                        <div className="text-[10px] text-[#9B8992]">BUDGET/J</div>
                        <div className="text-xs font-black text-white">{camp.dailyBudgetEur} €</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#9B8992]">ROAS</div>
                        <div className="text-xs font-black text-emerald-400">{camp.roas}x</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#9B8992]">CPA</div>
                        <div className="text-xs font-black text-[#E7C796]">{camp.cpaEur.toFixed(2)} €</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#9B8992]">CTR 9:16</div>
                        <div className="text-xs font-black text-white">{camp.ctrPct}%</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#9B8992]">CPM</div>
                        <div className="text-xs font-black text-[#C8B9C1]">{camp.cpmEur} €</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#9B8992]">VENTES/LEADS</div>
                        <div className="text-xs font-black text-[#E11D64]">{camp.conversions}</div>
                      </div>
                    </div>

                    {/* Creatives */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {camp.creatives.map((cr) => (
                        <div
                          key={cr.id}
                          className="rounded-lg border border-white/10 bg-[#140F12] px-2.5 py-1 text-[11px] text-[#C8B9C1] flex items-center gap-1.5"
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              cr.status === 'WINNER' ? 'bg-emerald-400' : 'bg-[#E7C796]'
                            }`}
                          />
                          <span className="font-bold text-white">{cr.hookName}</span>
                          <span className="text-[#9B8992]">({cr.format})</span>
                          <span className="text-emerald-400 font-bold">CTR {cr.ctrPct}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LIVE MARKET ANALYSIS (MARKETING & FINANCE) + WEB SEARCH */}
      {activeTab === 'web-search' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Globe className="h-5 w-5 text-[#E7C796]" />
                  Moteur Web Search Temps Réel &amp; Analyse des Marchés (Marketing + Finance)
                </h3>
                <p className="text-xs text-[#A896A0]">
                  Propulsé par Google Search Grounding (`googleSearch`) + Routeur Multi-LLM pour analyser en direct les marchés publicitaires, les concurrents, les produits gagnants et les marchés financiers.
                </p>
              </div>
            </div>

            {/* Domain Selector */}
            <div className="flex flex-wrap gap-2">
              {MARKET_DOMAINS.map((dom) => (
                <button
                  key={dom}
                  type="button"
                  onClick={() => setSearchDomain(dom)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    searchDomain === dom
                      ? 'bg-[#E11D64] text-white shadow'
                      : 'border border-white/10 bg-[#0D0B0E] text-[#C8B9C1] hover:bg-[#1B1418] hover:text-white'
                  }`}
                >
                  {dom}
                </button>
              ))}
            </div>

            {/* Quick 1-Click Market Analysis Presets */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  handleRunWebSearch(
                    `Analyse les benchmarks actuels Meta Ads & TikTok Ads (CPM, CPC, ROAS, Hooks 9:16 gagnants) pour la niche ${brief.niche || 'E-Commerce'} en ${brief.cityOrZone || 'France & Maroc'}.`,
                    'Marketing & Publicité'
                  )
                }
                className="rounded-xl border border-[#E11D64]/40 bg-[#E11D64]/10 px-3 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-[#E11D64]/20 cursor-pointer"
              >
                ⚡ Benchmark Meta &amp; TikTok Ads 2026
              </button>
              <button
                type="button"
                onClick={() =>
                  handleRunWebSearch(
                    'Analyse macro-financière en direct : Bitcoin (BTC/USDT), Or (XAU/USD), NASDAQ 100, EUR/USD, sentiment institutionnel et catalyseurs majeurs de la semaine.',
                    'Finance & Trading Macro'
                  )
                }
                className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                📈 Flash Marchés Finance (BTC, Or, NASDAQ, Forex)
              </button>
              <button
                type="button"
                onClick={() =>
                  handleRunWebSearch(
                    `Quels sont les produits gagnants et offres virales TikTok Shop / Reels 9:16 du moment dans la catégorie ${brief.productName || brief.niche} ?`,
                    'Tendances Produits Gagnants'
                  )
                }
                className="rounded-xl border border-[#E7C796]/40 bg-[#E7C796]/10 px-3 py-1.5 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/20 cursor-pointer"
              >
                🔥 Radar Produits Gagnants &amp; TikTok Viral
              </button>
            </div>

            {/* Search Input Bar */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ex: Analyse du marché cosmétique bio au Maroc, coûts publicitaires Meta Ads, ou analyse Or XAU/USD..."
                className="flex-1 rounded-xl border border-white/10 bg-[#0D0B0E] px-4 py-3 text-xs text-white focus:border-[#E11D64]/50 focus:outline-none"
              />
              <button
                type="button"
                disabled={searchingWeb}
                onClick={() => handleRunWebSearch()}
                className="rounded-xl bg-[#E11D64] hover:bg-[#C81757] px-6 py-3 text-xs font-bold text-white disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                {searchingWeb ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Recherche Web &amp; Analyse IA...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    Lancer le Web Search &amp; Analyse Marché
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Market Reports List */}
          <div className="space-y-4">
            {state.marketReports.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#140F12] p-8 text-center text-xs text-[#9B8992]">
                Cliquez sur « Lancer le Web Search &amp; Analyse Marché » ou sur un bouton rapide ci-dessus pour interroger le Web en direct.
              </div>
            ) : (
              state.marketReports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
                    <div>
                      <span className="rounded-lg border border-[#E7C796]/35 bg-[#E7C796]/15 px-2.5 py-1 text-[10px] font-bold text-[#E7C796]">
                        {rep.domain}
                      </span>
                      <h4 className="mt-1.5 text-sm font-bold text-white">{rep.query}</h4>
                    </div>
                    <div className="text-right text-[11px] text-[#9B8992]">
                      <div className="font-bold text-emerald-400">{rep.providerName}</div>
                      <div>{new Date(rep.at).toLocaleString('fr-FR')}</div>
                    </div>
                  </div>

                  <pre className="whitespace-pre-wrap font-sans text-xs text-[#C8B9C1] leading-relaxed">
                    {rep.summaryMarkdown}
                  </pre>

                  {rep.sources && rep.sources.length > 0 && (
                    <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3.5 space-y-2">
                      <div className="text-[11px] font-bold text-[#E7C796]">
                        🌐 SOURCES WEB VÉRIFIÉES (GOOGLE SEARCH GROUNDING) :
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {rep.sources.map((src, idx) => (
                          <a
                            key={`${src.uri}-${idx}`}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#140F12] px-3 py-1.5 text-[11px] font-semibold text-[#E7C796] hover:border-[#E7C796]/60"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span className="truncate max-w-xs">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AD ACCOUNTS & PIXELS CAPI */}
      {activeTab === 'accounts' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {state.connectedAdAccounts.map((acc) => (
            <div
              key={acc.id}
              className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-white">{acc.platform}</h4>
                <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> CONNECTÉ
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-2.5">
                  <div className="text-[10px] text-[#9B8992]">AD ACCOUNT ID</div>
                  <div className="font-mono font-bold text-white">{acc.accountId}</div>
                </div>
                <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-2.5">
                  <div className="text-[10px] text-[#9B8992]">PIXEL / CONVERSIONS API</div>
                  <div className="font-mono font-bold text-emerald-400">{acc.pixelOrCapiId}</div>
                </div>
              </div>
              <a
                href={acc.apiPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E11D64] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Portail Officiel API &amp; Clés Marketing
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
