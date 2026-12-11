import React, { useEffect, useState } from 'react';
import {
  Bot,
  Briefcase,
  CheckCircle2,
  Loader2,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  addBusinessApi,
  deleteBusinessApi,
  fetchAdminAgents,
  fetchBusinessesApi,
  generateBusinessOpsPlanApi,
  IntegratedBusiness,
  saveCallCenterConfigApi,
  updateBusinessApi,
} from '../services/studioApi';

interface BusinessOsModuleProps {
  onActivateBusinessInApp: (biz: IntegratedBusiness) => void;
}

const CHANNELS = ['TikTok', 'Instagram', 'WhatsApp', 'Facebook', 'YouTube', 'LinkedIn', 'Snapchat', 'Site Web'];

export function BusinessOsModule({ onActivateBusinessInApp }: BusinessOsModuleProps) {
  const [businesses, setBusinesses] = useState<IntegratedBusiness[]>([]);
  const [availableAgents, setAvailableAgents] = useState<Array<{ id: string; name: string; role: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [sector, setSector] = useState('E-Commerce & Produits Physiques');
  const [offer, setOffer] = useState('');
  const [pricing, setPricing] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [monthlyRevenueGoal, setMonthlyRevenueGoal] = useState('');
  const [selectedChannels, setSelectedChannels] = useState<string[]>(['TikTok', 'Instagram', 'WhatsApp']);
  const [adding, setAdding] = useState(false);

  const [planningId, setPlanningId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [bRes, aRes] = await Promise.all([fetchBusinessesApi(), fetchAdminAgents()]);
      setBusinesses(bRes.businesses);
      setAvailableAgents(aRes.agents.map((a) => ({ id: a.id, name: a.name, role: a.role })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement Business OS.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    setError(null);
    setNotice(null);
    try {
      const res = await addBusinessApi({
        name: name.trim(),
        sector: sector.trim(),
        offer: offer.trim(),
        pricing: pricing.trim(),
        targetAudience: targetAudience.trim(),
        websiteUrl: websiteUrl.trim() || undefined,
        monthlyRevenueGoal: monthlyRevenueGoal.trim(),
        socialChannels: selectedChannels,
        assignedAgents: availableAgents.slice(0, 6).map((a) => a.name),
      });
      setBusinesses(res.businesses);
      setName('');
      setOffer('');
      setPricing('');
      setTargetAudience('');
      setWebsiteUrl('');
      setMonthlyRevenueGoal('');
      setNotice(`Business "${res.business.name}" intégré ! Activez-le pour que toute l’app et ses agents le gèrent.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création business.');
    } finally {
      setAdding(false);
    }
  };

  const handleActivate = async (biz: IntegratedBusiness) => {
    setError(null);
    try {
      const res = await updateBusinessApi(biz.id, { active: true });
      setBusinesses(res.businesses);
      onActivateBusinessInApp(res.business);
      // Sync Call Center ML config automatically as well
      await saveCallCenterConfigApi({
        businessName: biz.name,
        businessDescription: `${biz.sector} — Offre : ${biz.offer} (${biz.pricing}). Cible : ${biz.targetAudience}.`,
      }).catch(() => {});
      setNotice(
        `Business "${biz.name}" activé dans toute l’application (Brief, Copilote, Call Center ML & Agents synchronisés) !`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur activation business.');
    }
  };

  const handleGenerateOpsPlan = async (biz: IntegratedBusiness) => {
    setPlanningId(biz.id);
    setError(null);
    try {
      const res = await generateBusinessOpsPlanApi(biz.id);
      setBusinesses(res.businesses);
      setNotice(`Plan de gestion complet par les Agents généré pour "${biz.name}" (${res.providerName}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur génération plan IA.');
    } finally {
      setPlanningId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await deleteBusinessApi(id);
      setBusinesses(res.businesses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression business.');
    }
  };

  return (
    <div className="space-y-6 max-w-[1340px] mx-auto">
      <div>
        <p className="text-xs font-medium text-[#E7C796] mb-1">
          Business OS — Intégrez un Business Entier et Laissez l’Application + Ses Agents le Gérer de A à Z
        </p>
        <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
          Intégration & Pilotage de Business Entiers ({businesses.length})
        </h1>
        <p className="text-xs text-[#A896A0] mt-1">
          Enregistrez votre entreprise, ses offres, prix, cible, site web et canaux sociaux. En un clic, HEYDERN synchronise le Copilote, l’Éditeur, le Call Center ML, le CRM et tous vos Agents sur ce business.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* Add Entire Business Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4"
      >
        <p className="text-xs font-bold text-white flex items-center gap-1.5">
          <Briefcase className="h-4 w-4 text-[#E11D64]" />
          Intégrer un Business Complet
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nom de l’entreprise / Marque"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
          />
          <input
            type="text"
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            placeholder="Secteur (Beauté, E-com, Agence...)"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
          />
          <input
            type="text"
            value={pricing}
            onChange={(e) => setPricing(e.target.value)}
            placeholder="Grille tarifaire / Panier moyen"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
          />
          <input
            type="text"
            value={monthlyRevenueGoal}
            onChange={(e) => setMonthlyRevenueGoal(e.target.value)}
            placeholder="Objectif CA mensuel (ex : 150 000 DH)"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={offer}
            onChange={(e) => setOffer(e.target.value)}
            placeholder="Offre / Produits phares"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
          />
          <input
            type="text"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            placeholder="Clientèle cible (âge, pays, besoins)"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
          />
          <input
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="Site Web (https://... optionnel)"
            className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-[#A896A0]">Canaux gérés :</span>
          {CHANNELS.map((ch) => {
            const on = selectedChannels.includes(ch);
            return (
              <button
                key={ch}
                type="button"
                onClick={() =>
                  setSelectedChannels((prev) =>
                    prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
                  )
                }
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  on
                    ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                    : 'border-white/10 bg-[#0D0B0E] text-[#8F7D86]'
                }`}
              >
                {ch}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={adding}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
        >
          {adding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          <span>Intégrer ce Business Entier</span>
        </button>
      </form>

      {/* Businesses Grid */}
      {loading ? (
        <p className="text-xs text-[#9B8992] py-8 text-center">Chargement des business...</p>
      ) : businesses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#140F12]/60 p-10 text-center text-xs text-[#A896A0]">
          Aucun business intégré pour l’instant. Ajoutez votre entreprise ci-dessus pour confier sa gestion à l’application et à ses agents.
        </div>
      ) : (
        <div className="space-y-4">
          {businesses.map((biz) => (
            <div
              key={biz.id}
              className={`rounded-2xl border p-5 space-y-4 ${
                biz.active ? 'border-[#E7C796]/50 bg-[#140F12]' : 'border-white/10 bg-[#140F12]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-xl font-bold text-white">{biz.name}</h3>
                    {biz.active && (
                      <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                        Business Actif dans l’App
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#E7C796]">
                    {biz.sector} {biz.monthlyRevenueGoal ? `· Objectif : ${biz.monthlyRevenueGoal}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleActivate(biz)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    <span>Activer dans toute l’App</span>
                  </button>

                  <button
                    type="button"
                    disabled={planningId === biz.id}
                    onClick={() => void handleGenerateOpsPlan(biz)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
                  >
                    {planningId === biz.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>Gérer par les Agents (Plan Complet IA)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDelete(biz.id)}
                    className="text-[#8F7D86] hover:text-rose-400 cursor-pointer p-1"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-[#0D0B0E] p-3">
                  <span className="text-[10px] uppercase text-[#8F7D86] block">Offre & Tarifs</span>
                  <p className="text-white mt-0.5">
                    {biz.offer || '—'} {biz.pricing ? `(${biz.pricing})` : ''}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0D0B0E] p-3">
                  <span className="text-[10px] uppercase text-[#8F7D86] block">Cible & Canaux</span>
                  <p className="text-white mt-0.5">
                    {biz.targetAudience || '—'} · {biz.socialChannels.join(', ')}
                  </p>
                </div>
                <div className="rounded-xl bg-[#0D0B0E] p-3">
                  <span className="text-[10px] uppercase text-[#8F7D86] block flex items-center gap-1">
                    <Bot className="h-3 w-3 text-[#E11D64]" /> Agents Assignés
                  </span>
                  <p className="text-[#E7C796] mt-0.5 truncate">
                    {biz.assignedAgents?.length ? biz.assignedAgents.join(', ') : `${availableAgents.length} agents actifs`}
                  </p>
                </div>
              </div>

              {biz.aiOpsPlan && (
                <div className="rounded-xl border border-emerald-500/25 bg-[#0D0B0E] p-4 text-xs text-[#F1E8EC] whitespace-pre-wrap max-h-72 overflow-y-auto leading-relaxed">
                  {biz.aiOpsPlan}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
