import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Headphones,
  Loader2,
  PhoneCall,
  Plus,
  ShieldCheck,
  Target,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  addHrMemberApi,
  deleteHrMemberApi,
  fetchHrMembersApi,
  HrMember,
  updateHrMemberApi,
} from '../services/studioApi';
import { FunnelStep } from '../types/campaign';

interface HumanResourcesModuleProps {
  onNavigate?: (step: FunnelStep) => void;
}

const ALL_ROLES: HrMember['role'][] = [
  'Confirmatrice',
  'Manager',
  'Closer',
  'Media Buyer',
  'Monteur Vidéo',
  'Développeur',
  'Admin',
];

const ALL_DEPARTMENTS: HrMember['department'][] = [
  'Call Center',
  'Direction',
  'Marketing',
  'Production',
  'Tech',
];

const PERMISSION_KEYS: Array<{ id: string; label: string }> = [
  { id: 'call-center', label: 'Call Center & Commandes' },
  { id: 'crm', label: 'CRM Leads' },
  { id: 'clickup', label: 'ClickUp Projets' },
  { id: 'studio', label: 'Studio Éditeur' },
  { id: 'publish', label: 'Publication 20 Réseaux' },
  { id: 'agents', label: 'Agents IA & Workflows' },
  { id: 'dev-studio', label: 'Dev Studio' },
  { id: 'all', label: 'Accès Total Admin' },
];

export function HumanResourcesModule({ onNavigate }: HumanResourcesModuleProps) {
  const [members, setMembers] = useState<HrMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState<string>('ALL');

  // New staff form
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<HrMember['role']>('Confirmatrice');
  const [department, setDepartment] = useState<HrMember['department']>('Call Center');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [shift, setShift] = useState('09:00 - 18:00');
  const [dailyTarget, setDailyTarget] = useState(35);
  const [baseSalary, setBaseSalary] = useState(4500);
  const [bonusPerConfirmation, setBonusPerConfirmation] = useState(15);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const res = await fetchHrMembersApi();
      setMembers(res.members || []);
      if (!selectedId && res.members?.length > 0) {
        setSelectedId(res.members[0].id);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur chargement RH.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    setNotice(null);
    try {
      const defaultPerms =
        role === 'Confirmatrice' || role === 'Closer'
          ? ['call-center', 'crm', 'clickup']
          : role === 'Manager' || role === 'Admin'
            ? ['all']
            : ['clickup', 'studio'];
      const res = await addHrMemberApi({
        fullName: fullName.trim(),
        role,
        department,
        email: email.trim() || `${fullName.trim().toLowerCase().replace(/\s+/g, '.')}@heydern.io`,
        phone: phone.trim() || '+212 600-000000',
        shift,
        status: 'active',
        dailyTarget,
        baseSalary,
        bonusPerConfirmation,
        permissions: defaultPerms,
      });
      setMembers(res.members);
      setSelectedId(res.member.id);
      setFullName('');
      setEmail('');
      setPhone('');
      setNotice(`Collaborateur "${res.member.fullName}" (${res.member.role}) intégré aux équipes RH.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur création RH.');
    } finally {
      setSaving(false);
    }
  };

  const handlePatchMember = async (id: string, patch: Partial<HrMember>) => {
    try {
      const res = await updateHrMemberApi(id, patch);
      setMembers(res.members);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur mise à jour RH.');
    }
  };

  const handleDeleteMember = async (id: string) => {
    try {
      const res = await deleteHrMemberApi(id);
      setMembers(res.members);
      if (selectedId === id) {
        setSelectedId(res.members[0]?.id || null);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur suppression RH.');
    }
  };

  const filteredMembers =
    filterRole === 'ALL' ? members : members.filter((m) => m.role === filterRole);
  const selectedMember = members.find((m) => m.id === selectedId) || filteredMembers[0] || null;

  const totalConfirmations = members.reduce((acc, m) => acc + (m.confirmedCount || 0), 0);
  const totalCalls = members.reduce((acc, m) => acc + (m.callsHandled || 0), 0);
  const totalPayroll = members.reduce(
    (acc, m) => acc + (m.baseSalary || 0) + (m.confirmedCount || 0) * (m.bonusPerConfirmation || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E7C796]">
              Human Resources (RH) · Confirmatrices, Managers, Closers & Équipe Hybride
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              Direction des Ressources Humaines & Équipes Call Center
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#B7A6AF]">
              Intégrez vos confirmatrices, managers, closers, media buyers et développeurs. Chaque membre RH est connecté en temps réel au Call Center et à ClickUp Projets.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {onNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('call-center')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E11D64]/45 bg-[#E11D64]/15 px-3 text-xs font-semibold text-white hover:bg-[#E11D64] cursor-pointer whitespace-nowrap"
                >
                  <Headphones className="h-3.5 w-3.5 text-[#E7C796]" />
                  <span>Ouvrir Call Center Hybride</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('clickup')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796]/50 cursor-pointer whitespace-nowrap"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>Assigner dans ClickUp</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* KPI Bar */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#9B8992]">
              <span>Effectif Actif RH</span>
              <Users className="h-4 w-4 text-[#E7C796]" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">
              {members.length}
            </p>
            <p className="text-[11px] text-[#9B8992]">
              {members.filter((m) => m.role === 'Confirmatrice').length} Confirmatrices ·{' '}
              {members.filter((m) => m.role === 'Manager').length} Managers
            </p>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#9B8992]">
              <span>Commandes Confirmées</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-emerald-400 tabular-nums">
              {totalConfirmations}
            </p>
            <p className="text-[11px] text-[#9B8992]">Synchronisées avec Call Center</p>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#9B8992]">
              <span>Appels Traités</span>
              <PhoneCall className="h-4 w-4 text-[#E11D64]" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-white tabular-nums">
              {totalCalls}
            </p>
            <p className="text-[11px] text-[#9B8992]">Appels entrants & sortants COD</p>
          </div>

          <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5">
            <div className="flex items-center justify-between text-xs text-[#9B8992]">
              <span>Masse Salariale + Primes</span>
              <DollarSign className="h-4 w-4 text-[#E7C796]" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold text-[#E7C796] tabular-nums">
              {totalPayroll.toLocaleString('fr-FR')} MAD
            </p>
            <p className="text-[11px] text-[#9B8992]">Fixe + Bonus par confirmation</p>
          </div>
        </div>

        {notice && (
          <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-3.5 py-2 text-xs text-emerald-300">
            {notice}
          </div>
        )}
      </div>

      {/* Add Member Form */}
      <form
        onSubmit={handleCreateMember}
        className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#E11D64]" />
            <span>Intégrer un Nouveau Collaborateur RH (Confirmatrice, Manager, Closer, Media Buyer...)</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
              Nom complet
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex: Salma Benali"
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
              Rôle / Poste RH
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as HrMember['role'])}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
              Département
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as HrMember['department'])}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            >
              {ALL_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
              Téléphone / WhatsApp Pro
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+212 6..."
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
              Email professionnel
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="salma@heydern.io"
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
              Shift / Horaires
            </label>
            <input
              type="text"
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              placeholder="09:00 - 18:00"
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
              Objectif Confirmations / Jour
            </label>
            <input
              type="number"
              min={1}
              value={dailyTarget}
              onChange={(e) => setDailyTarget(Number(e.target.value) || 1)}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
                Salaire Fixe
              </label>
              <input
                type="number"
                min={0}
                value={baseSalary}
                onChange={(e) => setBaseSalary(Number(e.target.value) || 0)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#B7A6AF] mb-1">
                Prime / Conf.
              </label>
              <input
                type="number"
                min={0}
                value={bonusPerConfirmation}
                onChange={(e) => setBonusPerConfirmation(Number(e.target.value) || 0)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Intégrer à l’équipe RH</span>
          </button>
        </div>
      </form>

      {/* Main Grid: Roster + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Staff Roster */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">
              Équipe Humaine ({filteredMembers.length})
            </h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {['ALL', 'Confirmatrice', 'Manager', 'Closer', 'Media Buyer'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setFilterRole(r)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    filterRole === r
                      ? 'bg-[#E11D64] text-white'
                      : 'bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                  }`}
                >
                  {r === 'ALL' ? 'Tous' : r}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-[#A896A0] gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#E11D64]" />
              <span>Chargement des collaborateurs RH...</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredMembers.map((m) => {
                const isSelected = selectedMember?.id === m.id;
                const progressPct = Math.min(
                  100,
                  Math.round(((m.confirmedCount || 0) / Math.max(1, m.dailyTarget)) * 100)
                );
                const totalPay =
                  (m.baseSalary || 0) + (m.confirmedCount || 0) * (m.bonusPerConfirmation || 0);

                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedId(m.id)}
                    className={`rounded-lg border p-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#E11D64] bg-[#1B1317]'
                        : 'border-white/8 bg-[#0D0B0E] hover:border-white/20'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">{m.fullName}</span>
                          <span className="text-xs font-semibold text-[#E7C796]">· {m.role}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#9B8992]">
                          {m.department} · {m.shift} · {m.phone}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-xs tabular-nums">
                        <div className="text-right">
                          <p className="font-semibold text-emerald-400">
                            {m.confirmedCount} / {m.dailyTarget} conf.
                          </p>
                          <p className="text-[11px] text-[#9B8992]">
                            {m.callsHandled} appels · {totalPay.toLocaleString('fr-FR')} MAD
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteMember(m.id);
                          }}
                          title="Retirer de l'équipe"
                          className="rounded-md p-1.5 text-[#9B8992] hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                      <div
                        className="h-full bg-gradient-to-r from-[#E11D64] to-emerald-400"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Detailed Member Inspector */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-5">
          {selectedMember ? (
            <>
              <div className="flex items-start justify-between gap-3 border-b border-white/8 pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E7C796]">
                    Fiche Collaborateur · {selectedMember.department}
                  </span>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-white">
                    {selectedMember.fullName}
                  </h3>
                  <p className="text-xs text-[#9B8992]">
                    {selectedMember.email} · {selectedMember.phone}
                  </p>
                </div>

                <select
                  value={selectedMember.status}
                  onChange={(e) =>
                    void handlePatchMember(selectedMember.id, {
                      status: e.target.value as HrMember['status'],
                    })
                  }
                  className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs font-semibold text-emerald-400"
                >
                  <option value="active">Actif (En poste)</option>
                  <option value="onboarding">Onboarding</option>
                  <option value="paused">En pause</option>
                </select>
              </div>

              {/* Quick KPI Counters */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-[#E11D64]" />
                  <span>Compteurs de Performance Temps Réel</span>
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-2.5 text-center">
                    <p className="text-[11px] text-[#9B8992]">Confirmations</p>
                    <p className="mt-1 text-lg font-bold text-emerald-400 tabular-nums">
                      {selectedMember.confirmedCount}
                    </p>
                    <div className="mt-1.5 flex justify-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void handlePatchMember(selectedMember.id, {
                            confirmedCount: selectedMember.confirmedCount + 1,
                            callsHandled: selectedMember.callsHandled + 1,
                          })
                        }
                        className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/35 cursor-pointer"
                      >
                        +1 Conf.
                      </button>
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-2.5 text-center">
                    <p className="text-[11px] text-[#9B8992]">Appels</p>
                    <p className="mt-1 text-lg font-bold text-white tabular-nums">
                      {selectedMember.callsHandled}
                    </p>
                    <div className="mt-1.5 flex justify-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void handlePatchMember(selectedMember.id, {
                            callsHandled: selectedMember.callsHandled + 1,
                          })
                        }
                        className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-white/20 cursor-pointer"
                      >
                        +1 Appel
                      </button>
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-2.5 text-center">
                    <p className="text-[11px] text-[#9B8992]">Tâches ClickUp</p>
                    <p className="mt-1 text-lg font-bold text-[#E7C796] tabular-nums">
                      {selectedMember.tasksCompleted}
                    </p>
                    <div className="mt-1.5 flex justify-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void handlePatchMember(selectedMember.id, {
                            tasksCompleted: selectedMember.tasksCompleted + 1,
                          })
                        }
                        className="rounded bg-[#E7C796]/20 px-2 py-0.5 text-[11px] font-bold text-[#E7C796] hover:bg-[#E7C796]/35 cursor-pointer"
                      >
                        +1 Tâche
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Permissions */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#E7C796]" />
                  <span>Accès & Permissions Modules HEYDERN</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PERMISSION_KEYS.map((perm) => {
                    const checked = selectedMember.permissions.includes(perm.id);
                    return (
                      <label
                        key={perm.id}
                        className="flex items-center gap-2 rounded-lg border border-white/8 bg-[#0D0B0E] px-2.5 py-1.5 text-xs text-[#F6F1F3] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const nextPerms = checked
                              ? selectedMember.permissions.filter((p) => p !== perm.id)
                              : [...selectedMember.permissions, perm.id];
                            void handlePatchMember(selectedMember.id, { permissions: nextPerms });
                          }}
                          className="accent-[#E11D64]"
                        />
                        <span className="truncate">{perm.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Onboarding checklist */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Checklist d’Intégration RH</span>
                </p>
                <div className="space-y-1.5">
                  {(selectedMember.onboardingSteps || []).map((stepItem, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2.5 rounded-lg border border-white/8 bg-[#0D0B0E] px-3 py-2 text-xs text-white cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={stepItem.done}
                        onChange={() => {
                          const nextSteps = selectedMember.onboardingSteps.map((s, i) =>
                            i === idx ? { ...s, done: !s.done } : s
                          );
                          void handlePatchMember(selectedMember.id, { onboardingSteps: nextSteps });
                        }}
                        className="accent-emerald-500"
                      />
                      <span className={stepItem.done ? 'line-through text-[#9B8992]' : ''}>
                        {stepItem.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#9B8992]">
              Sélectionnez un collaborateur RH pour configurer ses objectifs, primes et permissions.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
