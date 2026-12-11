import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Kanban,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Table2,
  Trash2,
} from 'lucide-react';
import { CampaignProject } from '../types/campaign';
import {
  createCrmLeadApi,
  CrmLead,
  deleteCrmLeadApi,
  exportDocxApi,
  exportXlsxApi,
  fetchCrmLeads,
  updateCrmLeadApi,
} from '../services/studioApi';

interface CRMModuleProps {
  project?: CampaignProject;
}

const STATUS_COLUMNS: Array<{ id: CrmLead['status']; label: string; color: string; badge: string }> = [
  { id: 'new', label: 'Nouveaux', color: 'border-blue-500/40 text-blue-300', badge: 'bg-blue-500/15 text-blue-300' },
  { id: 'contacted', label: 'Contactés', color: 'border-amber-500/40 text-amber-300', badge: 'bg-amber-500/15 text-amber-300' },
  { id: 'qualified', label: 'Qualifiés', color: 'border-purple-500/40 text-purple-300', badge: 'bg-purple-500/15 text-purple-300' },
  { id: 'won', label: 'Convertis (Gagné)', color: 'border-emerald-500/40 text-emerald-300', badge: 'bg-emerald-500/15 text-emerald-300' },
  { id: 'lost', label: 'Perdus', color: 'border-rose-500/40 text-rose-300', badge: 'bg-rose-500/15 text-rose-300' },
];

export function CRMModule({ project }: CRMModuleProps) {
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; downloadUrl?: string; filename?: string } | null>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CrmLead['status']>('all');
  const [exportingLeadId, setExportingLeadId] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newStatus, setNewStatus] = useState<CrmLead['status']>('new');
  const [newValue, setNewValue] = useState('1,500 MAD');
  const [newNotes, setNewNotes] = useState('');
  const [adding, setAdding] = useState(false);

  const activeCategoryLabel = project?.businessProfile?.title || 'Général';

  const loadLeads = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCrmLeads();
      setLeads(res.leads);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement CRM.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLeads();
  }, []);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        (lead.category || '').toLowerCase().includes(q) ||
        lead.notes.toLowerCase().includes(q)
      );
    });
  }, [leads, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = leads.length;
    const won = leads.filter((l) => l.status === 'won').length;
    const qualified = leads.filter((l) => l.status === 'qualified' || l.status === 'won').length;
    const rate = total > 0 ? Math.round((won / total) * 100) : 0;
    return { total, won, qualified, rate };
  }, [leads]);

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    setError(null);
    try {
      const res = await createCrmLeadApi({
        name: newName.trim(),
        phone: newPhone.trim(),
        email: newEmail.trim(),
        status: newStatus,
        value: newValue.trim(),
        category: activeCategoryLabel,
        notes: newNotes.trim(),
      });
      setLeads(res.leads);
      setNewName('');
      setNewPhone('');
      setNewEmail('');
      setNewNotes('');
      setNotice({ text: `Prospect ajouté au pipeline CRM (${activeCategoryLabel}) !` });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur ajout lead.');
    } finally {
      setAdding(false);
    }
  };

  const handleStatusChange = async (id: string, status: CrmLead['status']) => {
    try {
      const res = await updateCrmLeadApi(id, { status });
      setLeads(res.leads);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur mise à jour statut.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await deleteCrmLeadApi(id);
      setLeads(res.leads);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression.');
    }
  };

  const handleExportCrmExcel = async () => {
    setError(null);
    try {
      const rows = filteredLeads.map((l) => ({
        Nom: l.name,
        Catégorie: l.category || activeCategoryLabel,
        Téléphone: l.phone,
        Email: l.email,
        Statut: l.status,
        Valeur: l.value,
        Notes: l.notes,
        CrééLe: l.createdAt || '',
      }));
      const res = await exportXlsxApi({
        sheetName: 'CRM Prospects',
        filePrefix: 'crm_pipeline',
        rows: rows.length > 0 ? rows : [{ Info: 'Aucun prospect dans le filtre actuel' }],
      });
      setNotice({ text: res.message, downloadUrl: res.downloadUrl, filename: res.filename });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur export Excel.');
    }
  };

  const handleExportCrmWord = async () => {
    setError(null);
    try {
      const content = filteredLeads
        .map(
          (l, i) =>
            `## ${i + 1}. ${l.name} — ${l.status.toUpperCase()}\n- Secteur : ${l.category || activeCategoryLabel}\n- Téléphone : ${l.phone || '—'}\n- Email : ${l.email || '—'}\n- Valeur Estimée : ${l.value || '—'}\n- Notes : ${l.notes || 'Aucune note'}\n`
        )
        .join('\n');
      const res = await exportDocxApi({
        title: `Rapport Pipeline CRM — ${activeCategoryLabel}`,
        subtitle: `${filteredLeads.length} prospects • Taux de conversion : ${stats.rate}%`,
        content: content || 'Aucun prospect enregistré.',
        author: project?.brief.brandName || 'HEYDERN',
      });
      setNotice({ text: res.message, downloadUrl: res.downloadUrl, filename: res.filename });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur export Word.');
    }
  };

  const handleExportLeadProposalDocx = async (lead: CrmLead) => {
    setExportingLeadId(lead.id);
    setError(null);
    try {
      const content = `## Destinataire
Client / Prospect : ${lead.name}
Téléphone : ${lead.phone || '—'}
Email : ${lead.email || '—'}
Catégorie / Secteur : ${lead.category || activeCategoryLabel}

## Offre Commerciale Recommandée
Marque : ${project?.brief.brandName || 'HEYDERN STUDIO'}
Solution / Produit : ${project?.brief.productName || 'Pack Production & Croissance'}
Budget / Valeur Estimée : ${lead.value || project?.brief.heroPrice || 'Sur devis'}
Format Social Cible : ${project?.format || '9:16'}

## Notes & Objectifs Client
${lead.notes || 'Accompagnement complet création vidéo, hooks conversion et diffusion multi-réseaux.'}

## Prochaines Étapes
- Validation du brief créatif et des livrables
- Production des vidéos optimisées par plateforme
- Mise en ligne & suivi KPI hebdomadaire`;

      const res = await exportDocxApi({
        title: `Proposition Commerciale - ${lead.name}`,
        subtitle: `${project?.brief.brandName || 'HEYDERN'} • ${lead.category || activeCategoryLabel}`,
        content,
        author: project?.brief.brandName || 'HEYDERN',
      });
      setNotice({
        text: `Proposition Word (.docx) générée pour ${lead.name} !`,
        downloadUrl: res.downloadUrl,
        filename: res.filename,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur génération proposition Word.');
    } finally {
      setExportingLeadId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Module CRM & Pipeline de Conversion — Contexte : {activeCategoryLabel}
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            CRM HEYDERN (Leads, Propositions & Exports Office)
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            {project?.businessProfile?.crmFocus ||
              'Suivez vos prospects en Kanban ou Tableau, générez une proposition Word (.docx) par client et exportez votre pipeline en Excel (.xlsx).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-white/12 bg-[#140F12] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium cursor-pointer ${
                viewMode === 'kanban' ? 'bg-[#E11D64] text-white' : 'text-[#A896A0] hover:text-white'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium cursor-pointer ${
                viewMode === 'table' ? 'bg-[#E11D64] text-white' : 'text-[#A896A0] hover:text-white'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>Tableau</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void loadLeads()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs text-white hover:border-[#E7C796]/50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#E7C796]" />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportCrmExcel()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Export Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportCrmWord()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Rapport Word (.docx)</span>
          </button>
        </div>
      </div>

      {/* KPI Strip + Search */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#140F12] p-3.5">
          <p className="text-[11px] text-[#9B8992]">Total Leads</p>
          <p className="text-xl font-bold text-white font-mono mt-0.5">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#140F12] p-3.5">
          <p className="text-[11px] text-[#9B8992]">Qualifiés + Gagnés</p>
          <p className="text-xl font-bold text-purple-300 font-mono mt-0.5">{stats.qualified}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#140F12] p-3.5">
          <p className="text-[11px] text-[#9B8992]">Convertis</p>
          <p className="text-xl font-bold text-emerald-400 font-mono mt-0.5">{stats.won}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#140F12] p-3.5">
          <p className="text-[11px] text-[#9B8992]">Taux Conversion</p>
          <p className="text-xl font-bold text-[#E7C796] font-mono mt-0.5">{stats.rate}%</p>
        </div>
        <div className="col-span-2 rounded-xl border border-white/10 bg-[#140F12] p-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="h-3.5 w-3.5 text-[#8F7D86] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher nom, téléphone, notes..."
              className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] pl-8 pr-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filtrer par statut"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | CrmLead['status'])}
            className="h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          >
            <option value="all">Tous</option>
            {STATUS_COLUMNS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
          <span>{notice.text}</span>
          {notice.downloadUrl && (
            <a
              href={notice.downloadUrl}
              download={notice.filename || true}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Télécharger {notice.filename || 'le fichier'}</span>
            </a>
          )}
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* Add Lead Quick Bar */}
      <form
        onSubmit={handleAddLead}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 rounded-2xl border border-white/10 bg-[#140F12] p-4 items-end"
      >
        <div>
          <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Nom du Prospect</label>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ex : Karim B."
            className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Téléphone / WhatsApp</label>
          <input
            type="text"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="+212 6..."
            className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Email</label>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="contact@..."
            className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Valeur estimée</label>
          <input
            type="text"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="1,500 MAD"
            className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Statut</label>
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as CrmLead['status'])}
            className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          >
            {STATUS_COLUMNS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Notes</label>
          <input
            type="text"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="Sponsor, pack pubs, booking..."
            className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
        </div>
        <div>
          <button
            type="submit"
            disabled={adding}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
          >
            {adding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Ajouter Lead</span>
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-xs text-[#9B8992] py-12 text-center">Chargement du pipeline CRM...</p>
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-start">
          {STATUS_COLUMNS.map((col) => {
            const colLeads = filteredLeads.filter((l) => l.status === col.id);
            return (
              <div
                key={col.id}
                className="rounded-2xl border border-white/10 bg-[#140F12] p-4 min-h-[380px] flex flex-col"
              >
                <div className={`flex items-center justify-between border-b pb-2.5 ${col.color}`}>
                  <span className="text-xs font-bold uppercase tracking-wider">{col.label}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-mono tabular-nums">
                    {colLeads.length}
                  </span>
                </div>

                <div className="mt-3 space-y-2.5 flex-1">
                  {colLeads.length === 0 ? (
                    <p className="text-[11px] text-[#8F7D86] py-8 text-center italic">Aucun prospect</p>
                  ) : (
                    colLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white truncate">{lead.name}</span>
                          <span className="font-mono text-[11px] text-[#E7C796] tabular-nums shrink-0">
                            {lead.value}
                          </span>
                        </div>

                        {lead.category && (
                          <span className="inline-flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-[#D6C6CE]">
                            <Sparkles className="h-2.5 w-2.5 text-[#E7C796]" />
                            {lead.category}
                          </span>
                        )}
                        {lead.phone && <p className="text-[11px] text-[#A896A0]">{lead.phone}</p>}
                        {lead.notes && <p className="text-[11px] text-[#B7A6AF] line-clamp-2">{lead.notes}</p>}

                        <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-white/6 text-[10px]">
                          <select
                            aria-label={`Modifier le statut de ${lead.name}`}
                            value={lead.status}
                            onChange={(e) => void handleStatusChange(lead.id, e.target.value as CrmLead['status'])}
                            className="rounded border border-white/10 bg-[#1B1418] px-1 py-0.5 text-[10px] text-white focus:outline-none"
                          >
                            {STATUS_COLUMNS.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleExportLeadProposalDocx(lead)}
                              disabled={exportingLeadId === lead.id}
                              className="inline-flex items-center gap-1 rounded border border-[#E7C796]/35 bg-[#1B1418] px-1.5 py-0.5 text-[10px] text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
                              title="Générer une proposition Word (.docx)"
                            >
                              {exportingLeadId === lead.id ? (
                                <Loader2 className="h-2.5 w-2.5 animate-spin" />
                              ) : (
                                <FileText className="h-2.5 w-2.5" />
                              )}
                              <span>.docx</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(lead.id)}
                              className="text-[#8F7D86] hover:text-rose-400 cursor-pointer p-1"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#9B8992]">
                <th className="px-4 py-3">Prospect</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Valeur</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#8F7D86]">
                    Aucun prospect ne correspond à votre filtre.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-semibold text-white">{lead.name}</td>
                    <td className="px-4 py-3 text-[#D6C6CE]">{lead.category || activeCategoryLabel}</td>
                    <td className="px-4 py-3 text-[#A896A0]">
                      <div>{lead.phone || '—'}</div>
                      <div className="text-[11px] text-[#8F7D86]">{lead.email}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#E7C796]">{lead.value}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Statut ${lead.name}`}
                        value={lead.status}
                        onChange={(e) => void handleStatusChange(lead.id, e.target.value as CrmLead['status'])}
                        className="rounded-lg border border-white/12 bg-[#0D0B0E] px-2 py-1 text-xs text-white focus:outline-none"
                      >
                        {STATUS_COLUMNS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-[#B7A6AF] max-w-[260px] truncate">{lead.notes || '—'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleExportLeadProposalDocx(lead)}
                        disabled={exportingLeadId === lead.id}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E7C796]/35 bg-[#1B1418] px-2 text-[11px] text-[#E7C796] hover:bg-[#E7C796]/15 mr-2 cursor-pointer"
                      >
                        <FileText className="h-3 w-3" />
                        <span>Proposition .docx</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(lead.id)}
                        className="inline-flex h-7 items-center justify-center rounded-md border border-white/10 px-2 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
