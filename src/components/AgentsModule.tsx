import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Cpu,
  Edit3,
  Globe,
  Link2,
  Loader2,
  Play,
  Plus,
  Power,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CampaignProject } from '../types/campaign';
import {
  AdminAgent,
  AdminSkill,
  createAdminAgentApi,
  deleteAdminAgentApi,
  executeMarketingSkillsMainApi,
  fetchAdminAgents,
  fetchAdminSkills,
  fetchMarketingSkillsMainStateApi,
  MarketingSkillsMainState,
  runAdminAgentApi,
  updateAdminAgentApi,
} from '../services/studioApi';
import { AgentsNeedRecommenderPanel } from './AgentsNeedRecommenderPanel';

interface AgentsModuleProps {
  project?: CampaignProject;
}

const PROVIDER_OPTIONS = [
  { id: 'auto', label: 'Auto (Meilleur LLM gratuit disponible)' },
  { id: 'gemini', label: 'Google AI Studio · Gemini Flash' },
  { id: 'groq', label: 'Groq Free · Llama 3.3 70B' },
  { id: 'openrouter', label: 'OpenRouter Free / GitHub Copilot Bridge' },
  { id: 'mistral', label: 'Mistral Free' },
  { id: 'sambanova', label: 'SambaNova Free' },
  { id: 'huggingface', label: 'HuggingFace Inference' },
  { id: 'ollama', label: 'Ollama Local (Hermes 3 / Instinct / Qwen)' },
];

const EXTERNAL_TYPES = [
  { id: 'webhook', label: 'Webhook JSON (n8n-master / Make / Zapier / Serveur)' },
  { id: 'openai-compatible', label: 'API OpenAI-Compatible (GitHub Copilot / Bionic / Groq / OpenRouter)' },
  { id: 'n8n', label: 'Agent IA n8n-master Local / Externe' },
  { id: 'dify', label: 'Dify / Flowise / LangChain Endpoint' },
  { id: 'custom', label: 'API REST Externe Personnalisée' },
] as const;

export function AgentsModule({ project }: AgentsModuleProps) {
  const [agents, setAgents] = useState<AdminAgent[]>([]);
  const [skills, setSkills] = useState<AdminSkill[]>([]);
  const [msState, setMsState] = useState<MarketingSkillsMainState | null>(null);
  const [msSelectedFramework, setMsSelectedFramework] = useState<string>('paid-ads');
  const [msPrompt, setMsPrompt] = useState<string>('');
  const [msRunning, setMsRunning] = useState(false);
  const [msOutput, setMsOutput] = useState<{
    frameworkTitle: string;
    output: string;
    savedPath: string;
    providerName: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'all' | 'internal' | 'external'>('all');

  // Create Internal Agent form
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newProvider, setNewProvider] = useState('auto');
  const [newModel, setNewModel] = useState('gemini-2.5-flash');
  const [newSystemPrompt, setNewSystemPrompt] = useState('');
  const [addingInternal, setAddingInternal] = useState(false);

  // Create External Agent form
  const [extName, setExtName] = useState('');
  const [extRole, setExtRole] = useState('');
  const [extType, setExtType] = useState<NonNullable<AdminAgent['externalType']>>('webhook');
  const [extEndpoint, setExtEndpoint] = useState('');
  const [extModel, setExtModel] = useState('gpt-4o-mini');
  const [extAuthHeader, setExtAuthHeader] = useState('Authorization');
  const [extAuthToken, setExtAuthToken] = useState('');
  const [extPrompt, setExtPrompt] = useState('');
  const [addingExternal, setAddingExternal] = useState(false);

  // Editing system prompt
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPromptText, setEditPromptText] = useState('');
  const [editProvider, setEditProvider] = useState('auto');
  const [editEndpointUrl, setEditEndpointUrl] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Live Runner
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const [runPrompt, setRunPrompt] = useState('');
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<{
    agentName: string;
    scope: string;
    output: string;
    providerName: string;
    model: string;
    latencyMs: number;
  } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [agentsRes, skillsRes, msRes] = await Promise.all([
        fetchAdminAgents(),
        fetchAdminSkills(),
        fetchMarketingSkillsMainStateApi().catch(() => null),
      ]);
      setAgents(agentsRes.agents);
      setSkills(skillsRes.skills);
      if (msRes) {
        setMsState(msRes.state);
      }
      if (!selectedAgentId && agentsRes.agents[0]) {
        setSelectedAgentId(agentsRes.agents[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement agents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const internalAgents = useMemo(
    () => agents.filter((a) => (a.scope || 'internal') === 'internal'),
    [agents]
  );
  const externalAgents = useMemo(
    () => agents.filter((a) => a.scope === 'external'),
    [agents]
  );

  const handleAddInternalAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newRole.trim()) return;
    setAddingInternal(true);
    setError(null);
    setNotice(null);
    try {
      const res = await createAdminAgentApi({
        scope: 'internal',
        name: newName.trim(),
        role: newRole.trim(),
        provider: newProvider,
        model: newModel.trim() || 'auto',
        systemPrompt: newSystemPrompt.trim(),
        active: true,
      });
      setAgents(res.agents);
      setSelectedAgentId(res.agent.id);
      setNewName('');
      setNewRole('');
      setNewSystemPrompt('');
      setNotice(`Agent interne "${res.agent.name}" ajouté et prêt à exécuter en direct !`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création agent interne.');
    } finally {
      setAddingInternal(false);
    }
  };

  const handleAddExternalAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extName.trim() || !extEndpoint.trim()) return;
    setAddingExternal(true);
    setError(null);
    setNotice(null);
    try {
      const res = await createAdminAgentApi({
        scope: 'external',
        name: extName.trim(),
        role: extRole.trim() || 'Agent Externe Connecté',
        provider: 'external-api',
        externalType: extType,
        endpointUrl: extEndpoint.trim(),
        model: extModel.trim() || extType,
        authHeaderName: extAuthHeader.trim() || 'Authorization',
        authToken: extAuthToken.trim() || undefined,
        systemPrompt: extPrompt.trim(),
        active: true,
      });
      setAgents(res.agents);
      setSelectedAgentId(res.agent.id);
      setExtName('');
      setExtRole('');
      setExtEndpoint('');
      setExtAuthToken('');
      setExtPrompt('');
      setNotice(`Agent externe "${res.agent.name}" connecté via ${extType} !`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur connexion agent externe.');
    } finally {
      setAddingExternal(false);
    }
  };

  const handleToggleActive = async (agent: AdminAgent) => {
    try {
      const res = await updateAdminAgentApi(agent.id, { active: !agent.active });
      setAgents(res.agents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur mise à jour agent.');
    }
  };

  const handleSaveEdit = async (agent: AdminAgent) => {
    setSavingEdit(true);
    setError(null);
    try {
      const patch: Partial<AdminAgent> = {
        systemPrompt: editPromptText,
        provider: editProvider,
      };
      if (agent.scope === 'external' && editEndpointUrl.trim()) {
        patch.endpointUrl = editEndpointUrl.trim();
      }
      const res = await updateAdminAgentApi(agent.id, patch);
      setAgents(res.agents);
      setEditingId(null);
      setNotice('Paramètres de l’agent enregistrés.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur sauvegarde agent.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteAgent = async (id: string) => {
    try {
      const res = await deleteAdminAgentApi(id);
      setAgents(res.agents);
      if (selectedAgentId === id) {
        setSelectedAgentId(res.agents[0]?.id || '');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression agent.');
    }
  };

  const handleRunAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    const agent = agents.find((a) => a.id === selectedAgentId);
    if (!agent || !runPrompt.trim()) return;
    setRunning(true);
    setError(null);
    try {
      const activeSkillNames = skills
        .filter((s) => s.active)
        .map((s) => `${s.name}${s.promptSnippet ? `: ${s.promptSnippet}` : ''}`);
      const categoryContext = project?.businessProfile
        ? `${project.businessProfile.title} — Objectif: ${project.businessProfile.objective} — Ton: ${project.businessProfile.marketingTone}`
        : `${project?.brief.productName || 'Campagne HEYDERN'}`;

      const res = await runAdminAgentApi(agent.id, {
        prompt: runPrompt.trim(),
        categoryContext,
        activeSkills: activeSkillNames,
      });
      setRunResult({
        agentName: agent.name,
        scope: agent.scope === 'external' ? 'Externe' : 'Interne',
        output: res.output,
        providerName: res.providerName,
        model: res.model,
        latencyMs: res.latencyMs,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Échec exécution agent.');
    } finally {
      setRunning(false);
    }
  };

  const activeSkillsCount = skills.filter((s) => s.active).length;

  const renderAgentCard = (agent: AdminAgent) => {
    const isEditing = editingId === agent.id;
    const isExternal = agent.scope === 'external';
    return (
      <div
        key={agent.id}
        className={`rounded-2xl border p-5 space-y-3 transition-colors ${
          agent.active
            ? isExternal
              ? 'border-[#E7C796]/35 bg-[#140F12]'
              : 'border-white/10 bg-[#140F12]'
            : 'border-white/6 bg-[#100C0E] opacity-70'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isExternal
                  ? 'bg-[#E7C796]/20 text-[#E7C796]'
                  : 'bg-[#E11D64]/20 text-[#E11D64]'
              }`}
            >
              {isExternal ? <Globe className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-white truncate">{agent.name}</h3>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                    isExternal
                      ? 'bg-[#E7C796]/15 text-[#E7C796]'
                      : 'bg-[#E11D64]/15 text-[#E11D64]'
                  }`}
                >
                  {isExternal ? 'Externe' : 'Interne'}
                </span>
              </div>
              <p className="text-[11px] text-[#E7C796] truncate">{agent.role}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void handleToggleActive(agent)}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer ${
                agent.active
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/10 bg-white/5 text-[#8F7D86]'
              }`}
              title={agent.active ? 'Désactiver' : 'Activer'}
            >
              <Power className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingId(isEditing ? null : agent.id);
                setEditPromptText(agent.systemPrompt || '');
                setEditProvider(agent.provider || 'auto');
                setEditEndpointUrl(agent.endpointUrl || '');
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#D6C6CE] hover:text-white cursor-pointer"
              title="Éditer cet agent"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteAgent(agent.id)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
              title="Supprimer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] text-[#9B8992] bg-[#0D0B0E] px-2.5 py-1.5 rounded-lg gap-2">
          <span className="truncate">
            {isExternal ? `Type : ${agent.externalType || 'webhook'}` : `Provider : ${agent.provider || 'auto'}`}
          </span>
          <span className="truncate max-w-[160px]" title={agent.endpointUrl || agent.model}>
            {isExternal ? agent.endpointUrl : agent.model}
          </span>
        </div>

        {isEditing ? (
          <div className="space-y-2 pt-1">
            {isExternal ? (
              <input
                type="url"
                value={editEndpointUrl}
                onChange={(e) => setEditEndpointUrl(e.target.value)}
                placeholder="https://votre-agent-externe/webhook"
                className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
              />
            ) : (
              <select
                value={editProvider}
                onChange={(e) => setEditProvider(e.target.value)}
                className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
              >
                {PROVIDER_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            )}
            <textarea
              rows={3}
              value={editPromptText}
              onChange={(e) => setEditPromptText(e.target.value)}
              placeholder="Prompt système personnalisé..."
              className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleSaveEdit(agent)}
              disabled={savingEdit}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              {savingEdit ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
              <span>Enregistrer</span>
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-[#B7A6AF] line-clamp-3 min-h-[42px]">
            {agent.systemPrompt || 'Prompt système automatique basé sur le rôle et la catégorie métier.'}
          </p>
        )}

        <button
          type="button"
          onClick={() => {
            setSelectedAgentId(agent.id);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1418] text-[11px] font-semibold text-[#E7C796] hover:border-[#E7C796]/45 cursor-pointer"
        >
          <Play className="h-3 w-3" />
          <span>Sélectionner pour exécuter</span>
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-[1340px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Orchestration Multi-Agents Réelle (Internes & Externes) — Catégorie :{' '}
            {project?.businessProfile?.title || 'Standard'}
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Agents Internes de l’App & Agents Externes Connectés
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Pilotez les <strong className="text-white">{internalAgents.length} Agents Internes</strong> natifs de HEYDERN et connectez vos{' '}
            <strong className="text-[#E7C796]">{externalAgents.length} Agents Externes</strong> (n8n, Make, OpenAI API, Dify, Flowise, Webhooks) avec{' '}
            <strong className="text-emerald-400">{activeSkillsCount} skills actifs</strong>.
          </p>
        </div>

        {/* Section Switcher */}
        <div className="inline-flex rounded-xl border border-white/10 bg-[#140F12] p-1 text-xs">
          {(
            [
              { id: 'all', label: `Vue Complète (${agents.length})` },
              { id: 'internal', label: `Agents Internes (${internalAgents.length})` },
              { id: 'external', label: `Agents Externes (${externalAgents.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveSection(t.id)}
              className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                activeSection === t.id ? 'bg-[#E11D64] text-white' : 'text-[#A896A0] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/20 p-3.5 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* Live Agent Execution Console (Works for BOTH Internal & External Agents!) */}
      <div className="rounded-2xl border border-[#E11D64]/35 bg-[#140F12] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E7C796]" />
            <h2 className="text-sm font-bold text-white">
              Console d’Exécution Directe (Agents Internes & Externes)
            </h2>
          </div>
          <span className="text-[11px] text-[#A896A0]">
            Contexte injecté :{' '}
            <strong className="text-white">{project?.businessProfile?.title || project?.name || 'Campagne'}</strong> •{' '}
            {activeSkillsCount} skills actifs
          </span>
        </div>

        <form onSubmit={handleRunAgent} className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Agent cible</label>
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            >
              <optgroup label="Agents Internes HEYDERN">
                {internalAgents.map((a) => (
                  <option key={a.id} value={a.id}>
                    [Interne] {a.name} — {a.role}
                  </option>
                ))}
              </optgroup>
              {externalAgents.length > 0 && (
                <optgroup label="Agents Externes Connectés">
                  {externalAgents.map((a) => (
                    <option key={a.id} value={a.id}>
                      [Externe] {a.name} ({a.externalType || 'webhook'})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
          <div className="lg:col-span-6">
            <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Mission à exécuter</label>
            <input
              type="text"
              required
              value={runPrompt}
              onChange={(e) => setRunPrompt(e.target.value)}
              placeholder="Ex : Écris 5 hooks viraux TikTok 9:16 ou appelle mon agent externe n8n..."
              className="h-10 w-full rounded-xl border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={running || !selectedAgentId || !runPrompt.trim()}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              <span>Exécuter</span>
            </button>
          </div>
        </form>

        {runResult && (
          <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9B8992] border-b border-white/8 pb-2">
              <span className="font-semibold text-[#E7C796]">
                {runResult.agentName} ({runResult.scope})
              </span>
              <span>
                {runResult.providerName} • <code>{runResult.model}</code> • {runResult.latencyMs} ms
              </span>
            </div>
            <pre className="text-xs text-[#F1E8EC] whitespace-pre-wrap font-sans leading-relaxed max-h-80 overflow-y-auto">
              {runResult.output}
            </pre>
          </div>
        )}
      </div>

      {/* DEDICATED MARKETINGSKILLS-MAIN AGENT & 8 FRAMEWORKS COMMAND DECK */}
      {msState && (
        <section className="rounded-2xl border border-[#E7C796]/40 bg-[#140F12] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 rounded-md border border-[#E11D64]/45 bg-[#E11D64]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                  Agent Intégré · marketingskills-main
                </span>
                <span className="font-mono text-[11px] text-[#E7C796] bg-[#0D0B0E] px-2.5 py-0.5 rounded border border-white/10">
                  {msState.localSourcePath}
                </span>
              </div>
              <h2 className="font-display text-xl font-bold text-white">
                Agent MarketingSkills-Main — Frameworks CRO, Copywriting, Paid Ads & Programmatic SEO
              </h2>
              <p className="text-xs text-[#A896A0] mt-0.5">
                Exécutez directement les frameworks officiels du dépôt local{' '}
                <code className="text-[#E7C796]">marketingskills-main</code> ou sélectionnez les agents{' '}
                <strong className="text-white">GitHub Copilot</strong>,{' '}
                <strong className="text-white">n8n-master Architect</strong>,{' '}
                <strong className="text-white">DaVinci Resolve 19</strong> et{' '}
                <strong className="text-white">Agent Gaming & OBS Master</strong> dans la console ci-dessus.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'marketingskills_main_agent', label: 'Activer Agent MarketingSkills' },
                { id: 'github_copilot_agent', label: 'Activer Agent GitHub Copilot' },
                { id: 'n8n_master_agent', label: 'Activer Agent n8n-master' },
                { id: 'davinci_resolve_agent', label: 'Activer Agent DaVinci Resolve 19' },
                { id: 'gaming_obs_master', label: 'Activer Agent Gaming & OBS' },
              ].map((quick) => (
                <button
                  key={quick.id}
                  type="button"
                  onClick={() => {
                    setSelectedAgentId(quick.id);
                    setNotice(`Agent "${quick.label.replace('Activer ', '')}" sélectionné dans la console !`);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-[11px] font-semibold text-[#E7C796] hover:border-[#E11D64] hover:text-white cursor-pointer"
                >
                  <Bot className="h-3.5 w-3.5 text-[#E11D64]" />
                  <span>{quick.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {msState.skills.map((fw) => {
              const isSel = msSelectedFramework === fw.id;
              return (
                <button
                  key={fw.id}
                  type="button"
                  onClick={() => setMsSelectedFramework(fw.id)}
                  className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    isSel
                      ? 'border-[#E11D64] bg-[#E11D64]/15'
                      : 'border-white/10 bg-[#0D0B0E] hover:border-[#E7C796]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#E7C796]">
                      {fw.category}
                    </span>
                    <span className="font-mono text-[10px] text-[#8F7D86]">/{fw.id}</span>
                  </div>
                  <p className="text-xs font-bold text-white mt-1 truncate">{fw.title}</p>
                  <p className="text-[11px] text-[#A896A0] line-clamp-2 mt-0.5">{fw.description}</p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <input
              type="text"
              value={msPrompt}
              onChange={(e) => setMsPrompt(e.target.value)}
              placeholder={`Brief optionnel pour ${msSelectedFramework} (ex: ${
                project?.brief.productName || 'Offre E-Commerce COD / SaaS / Gaming'
              } — Prix ${project?.brief.heroPrice || '299 DH'})...`}
              className="flex-1 h-10 rounded-xl border border-white/12 bg-[#0D0B0E] px-3.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
            <button
              type="button"
              disabled={msRunning}
              onClick={async () => {
                setMsRunning(true);
                setError(null);
                try {
                  const chosenSkill = msState.skills.find((s) => s.id === msSelectedFramework) || msState.skills[0];
                  const res = await executeMarketingSkillsMainApi({
                    skillId: msSelectedFramework,
                    productContext: `${project?.brief.productName || 'HEYDERN'} (${
                      project?.brief.heroPrice || '299 DH'
                    }) — ${project?.businessProfile?.title || 'Marketer ROAS'}`,
                    prompt:
                      msPrompt.trim() ||
                      `Applique le framework complet ${msSelectedFramework} avec livrables prêts à copier-coller.`,
                  });
                  setMsState(res.state);
                  setMsOutput({
                    frameworkTitle: chosenSkill?.title || msSelectedFramework,
                    output: res.output,
                    savedPath: res.savedFile,
                    providerName: `${res.providerName} · ${res.model}`,
                  });
                  setNotice(
                    `Playbook marketingskills-main "${chosenSkill?.title || msSelectedFramework}" généré (${res.savedFile}) !`
                  );
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : 'Erreur exécution marketingskills-main.'
                  );
                } finally {
                  setMsRunning(false);
                }
              }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {msRunning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>Exécuter Framework ({msSelectedFramework})</span>
            </button>
          </div>

          {msOutput && (
            <div className="rounded-xl border border-[#E7C796]/35 bg-[#0D0B0E] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] border-b border-white/10 pb-2">
                <span className="font-bold text-[#E7C796]">
                  {msOutput.frameworkTitle} — ({msOutput.savedPath})
                </span>
                <span className="font-mono text-[#9B8992]">{msOutput.providerName}</span>
              </div>
              <pre className="text-xs text-[#F1E8EC] whitespace-pre-wrap font-sans leading-relaxed max-h-80 overflow-y-auto">
                {msOutput.output}
              </pre>
            </div>
          )}
        </section>
      )}

      {/* RADAR INTELLIGENT: AGENTS, SKILLS, APIS & WORKFLOWS A AJOUTER + LIENS DIRECTS */}
      <AgentsNeedRecommenderPanel
        onAddQuickAgent={async (preset) => {
          await createAdminAgentApi({
            name: preset.name,
            role: preset.role,
            provider: preset.provider,
            model: preset.model,
            systemPrompt: preset.systemPrompt,
            scope: 'internal',
          });
          setNotice(`Agent "${preset.name}" ajouté à vos Agents Internes HIDERN V1 !`);
          await loadAll();
        }}
      />

      {/* SECTION 1: AGENTS INTERNES DE L'APP */}
      {(activeSection === 'all' || activeSection === 'internal') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-[#E11D64]" />
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  1. Agents Internes de l’Application ({internalAgents.length})
                </h2>
                <p className="text-[11px] text-[#A896A0]">
                  Agents natifs intégrés au moteur HIDERN V1 (CEO Master, Réalisateur, Copywriter, Closer CRM, Streamer, Model...).
                </p>
              </div>
            </div>
          </div>

          {/* Create Internal Agent Form */}
          <form
            onSubmit={handleAddInternalAgent}
            className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
          >
            <p className="text-xs font-bold text-white">Créer un Agent Interne Spécialisé</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nom (ex : Agent Twitch Clips)"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <input
                type="text"
                required
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                placeholder="Rôle / Mission"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <select
                value={newProvider}
                onChange={(e) => setNewProvider(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {PROVIDER_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newModel}
                onChange={(e) => setNewModel(e.target.value)}
                placeholder="Modèle (gemini-2.5-flash)"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={newSystemPrompt}
                onChange={(e) => setNewSystemPrompt(e.target.value)}
                placeholder="Prompt Système de cet agent interne..."
                className="flex-1 h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <button
                type="submit"
                disabled={addingInternal}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {addingInternal ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                <span>Ajouter Agent Interne</span>
              </button>
            </div>
          </form>

          {loading ? (
            <p className="text-xs text-[#9B8992] py-6 text-center">Chargement des agents internes...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {internalAgents.map(renderAgentCard)}
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: AGENTS EXTERNES (AJOUTER & CONNECTER) */}
      {(activeSection === 'all' || activeSection === 'external') && (
        <section className="space-y-4 pt-4">
          <div className="flex items-center justify-between border-b border-[#E7C796]/25 pb-2.5">
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-[#E7C796]" />
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  2. Agents Externes — Ajouter & Connecter vos Agents ({externalAgents.length})
                </h2>
                <p className="text-[11px] text-[#A896A0]">
                  Connectez vos propres agents externes (Webhooks n8n, Make, Zapier, Dify, Flowise, LangChain ou API OpenAI-compatible) pour les piloter directement depuis HEYDERN.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleAddExternalAgent}
            className="rounded-2xl border border-[#E7C796]/30 bg-[#140F12] p-5 space-y-3"
          >
            <p className="text-xs font-bold text-[#E7C796] flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" />
              Connecter un Nouvel Agent Externe (HTTP / Webhook / API)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={extName}
                onChange={(e) => setExtName(e.target.value)}
                placeholder="Nom (ex : Mon Agent n8n Ventes)"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E7C796] focus:outline-none"
              />
              <input
                type="text"
                value={extRole}
                onChange={(e) => setExtRole(e.target.value)}
                placeholder="Rôle (ex : Closer WhatsApp Externe)"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E7C796] focus:outline-none"
              />
              <select
                value={extType}
                onChange={(e) => setExtType(e.target.value as NonNullable<AdminAgent['externalType']>)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E7C796] focus:outline-none"
              >
                {EXTERNAL_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={extModel}
                onChange={(e) => setExtModel(e.target.value)}
                placeholder="Modèle / Tag (ex : gpt-4o-mini)"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E7C796] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="url"
                required
                value={extEndpoint}
                onChange={(e) => setExtEndpoint(e.target.value)}
                placeholder="URL Endpoint HTTPS (ex : https://hook.eu2.make.com/...)"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E7C796] focus:outline-none"
              />
              <input
                type="text"
                value={extAuthHeader}
                onChange={(e) => setExtAuthHeader(e.target.value)}
                placeholder="Header Auth (Authorization ou X-API-Key)"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E7C796] focus:outline-none"
              />
              <input
                type="password"
                value={extAuthToken}
                onChange={(e) => setExtAuthToken(e.target.value)}
                placeholder="Clé / Bearer Token (optionnel)"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E7C796] focus:outline-none"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={extPrompt}
                onChange={(e) => setExtPrompt(e.target.value)}
                placeholder="Instructions système ou contexte transmis à l’agent externe..."
                className="flex-1 h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E7C796] focus:outline-none"
              />
              <button
                type="submit"
                disabled={addingExternal}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#E7C796] px-4 text-xs font-bold text-[#0D0B0E] hover:bg-[#F3D7AC] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {addingExternal ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                <span>Connecter Agent Externe</span>
              </button>
            </div>
          </form>

          {externalAgents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E7C796]/30 bg-[#140F12]/60 p-6 text-center text-xs text-[#A896A0]">
              Aucun agent externe connecté pour l’instant. Collez l’URL de votre agent n8n, Make, Dify ou API OpenAI-compatible ci-dessus pour l’exécuter en direct depuis HEYDERN.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {externalAgents.map(renderAgentCard)}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
