import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  FolderGit2,
  Loader2,
  Play,
  Save,
  Terminal,
  Wifi,
} from 'lucide-react';
import {
  fetchN8nMasterStateApi,
  generateN8nMasterBundleApi,
  N8nMasterIntegrationState,
  saveN8nMasterStateApi,
} from '../services/studioApi';

interface N8nMasterIntegrationPanelProps {
  onImportGeneratedWorkflow?: (rawJson: string) => void;
}

export function N8nMasterIntegrationPanel({
  onImportGeneratedWorkflow,
}: N8nMasterIntegrationPanelProps) {
  const [state, setState] = useState<N8nMasterIntegrationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [pingStatus, setPingStatus] = useState<'idle' | 'testing' | 'online' | 'standby'>('idle');
  const [notice, setNotice] = useState<string | null>(null);
  const [bundleOutput, setBundleOutput] = useState<{
    savedPath: string;
    customNodeCode: string;
    launcherScript: string;
    n8nWorkflowJson: Record<string, unknown>;
  } | null>(null);
  const [activeCodeView, setActiveCodeView] = useState<'launcher' | 'custom-node' | 'workflow-json'>('launcher');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchN8nMasterStateApi()
      .then((res) => setState(res.state))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading || !state) return null;

  const handleSave = async (next?: N8nMasterIntegrationState, customMsg?: string) => {
    const target = next || state;
    setSaving(true);
    try {
      const res = await saveN8nMasterStateApi(target);
      setState(res.state);
      setNotice(customMsg || `Configuration n8n-master (${res.state.localSourcePath}) sauvegardée !`);
    } finally {
      setSaving(false);
    }
  };

  const handlePingLocalN8n = async () => {
    setPingStatus('testing');
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1600);
      const res = await fetch(`${state.serverUrl.replace(/\/$/, '')}/healthz`, {
        signal: controller.signal,
      }).catch(() => null);
      clearTimeout(timer);
      if (res && res.ok) {
        setPingStatus('online');
        setNotice(`Serveur n8n-master détecté en direct sur ${state.serverUrl} !`);
      } else {
        setPingStatus('standby');
        setNotice(
          `Pont n8n-master configuré sur ${state.localSourcePath} (${state.serverUrl}). Utilisez le script PowerShell ci-dessous pour démarrer n8n-master localement.`
        );
      }
    } catch {
      setPingStatus('standby');
    }
  };

  const handleGenerateBundle = async () => {
    setGenerating(true);
    try {
      await saveN8nMasterStateApi(state);
      const res = await generateN8nMasterBundleApi(state.templates[0]?.id);
      setBundleOutput({
        savedPath: res.savedPath,
        customNodeCode:
          res.customNodeCode ||
          `// Custom Node TypeScript Boss4LifeMaster.node.ts\nexport class Boss4LifeMaster { /* n8n-master connected */ }`,
        launcherScript: res.launcherScript,
        n8nWorkflowJson: res.workflowJson,
      });
      setNotice(
        `Bundle intégral n8n-master (Script PowerShell + Custom Node TypeScript Boss4LifeMaster.node.ts + Workflow JSON) généré dans ${res.savedPath} !`
      );
    } finally {
      setGenerating(false);
    }
  };

  const displayedCode =
    !bundleOutput
      ? ''
      : activeCodeView === 'launcher'
        ? bundleOutput.launcherScript
        : activeCodeView === 'custom-node'
          ? bundleOutput.customNodeCode
          : JSON.stringify(bundleOutput.n8nWorkflowJson, null, 2);

  return (
    <section className="rounded-2xl border border-[#E11D64]/45 bg-[#140F12] p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E7C796]">
            <FolderGit2 className="h-4 w-4 text-[#E11D64]" />
            <span>
              INTÉGRATION INTÉGRALE N8N-MASTER (MONOREPO LOCAL, @N8N/NODES-LANGCHAIN, CUSTOM NODES & WEBHOOKS)
            </span>
          </div>
          <h2 className="text-xl font-bold text-white">
            Moteur Complet <code className="text-[#E7C796]">n8n-master</code> Intégré à HEYDERN
          </h2>
          <p className="font-mono text-xs text-[#E7C796] bg-[#0D0B0E] px-2.5 py-1 rounded border border-white/10 inline-block">
            {state.localSourcePath}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePingLocalN8n}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#0D0B0E] px-3.5 text-xs font-semibold text-white hover:border-[#E7C796] cursor-pointer"
          >
            <Wifi className="h-3.5 w-3.5 text-[#E7C796]" />
            <span>
              Ping Local 5678 ({pingStatus === 'online' ? 'EN LIGNE' : pingStatus === 'testing' ? 'TEST...' : 'PRÊT'})
            </span>
          </button>

          <button
            type="button"
            onClick={handleGenerateBundle}
            disabled={generating}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
          >
            {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Terminal className="h-3.5 w-3.5" />}
            <span>Générer Custom Node TS + Script Lancement n8n-master</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] cursor-pointer"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>Sauvegarder</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-300">
          {notice}
        </div>
      )}

      {/* Editable Monorepo Paths & Server Config */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-white mb-1">
            Chemin Monorepo Local <code className="text-[#E7C796]">n8n-master</code>
          </label>
          <input
            type="text"
            value={state.localSourcePath}
            onChange={(e) => setState({ ...state, localSourcePath: e.target.value })}
            className="h-9 w-full rounded-lg border border-white/14 bg-[#0D0B0E] px-3 font-mono text-xs text-[#E7C796]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-white mb-1">
            Serveur Local n8n Editor & REST API (<code className="text-[#E7C796]">/api/v1</code>)
          </label>
          <input
            type="text"
            value={state.serverUrl}
            onChange={(e) => setState({ ...state, serverUrl: e.target.value })}
            className="h-9 w-full rounded-lg border border-white/14 bg-[#0D0B0E] px-3 font-mono text-xs text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-white mb-1">
            Mode d’Exécution <code className="text-[#E7C796]">n8n-master</code>
          </label>
          <select
            value={state.executionMode}
            onChange={(e) =>
              setState({
                ...state,
                executionMode: e.target.value as N8nMasterIntegrationState['executionMode'],
              })
            }
            className="h-9 w-full rounded-lg border border-white/14 bg-[#0D0B0E] px-3 text-xs text-white"
          >
            <option value="regular">Mode Local Direct (pnpm start · SQLite)</option>
            <option value="queue-redis">Mode Enterprise Queue (BullMQ Redis + PostgreSQL)</option>
            <option value="embedded-cli">Mode CLI Intégré (n8n-core / CLI)</option>
          </select>
        </div>
      </div>

      {/* 6 Core Monorepo Packages Grid */}
      <div>
        <p className="text-xs font-bold text-white mb-2">
          Packages du Monorepo <code className="text-[#E7C796]">n8n-master</code> Connectés ({state.activePackages.length}) :
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {state.activePackages.map((pkgLabel, idx) => (
            <div
              key={`${pkgLabel}-${idx}`}
              className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold text-[#E7C796]">
                  packages/{pkgLabel.split(' ')[0]}
                </span>
                <span className="text-[10px] font-bold uppercase text-emerald-400">
                  HEYDERN LINKED
                </span>
              </div>
              <p className="text-xs font-bold text-white">{pkgLabel}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Pre-wired Enterprise n8n-master Workflows */}
      <div>
        <p className="text-xs font-bold text-white mb-2">
          Pipelines Pré-câblés <code className="text-[#E7C796]">n8n-master</code> ({state.templates.length}) :
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {state.templates.map((wf) => (
            <div
              key={wf.id}
              className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3.5 flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase text-[#E7C796] bg-[#140F12] px-2 py-0.5 rounded border border-white/10">
                    {wf.category} · {wf.nodesCount} nœuds
                  </span>
                  <span className="font-mono text-[10px] text-emerald-400">{wf.triggerType}</span>
                </div>
                <h4 className="text-xs font-bold text-white">{wf.name}</h4>
                <p className="text-[11px] text-[#A896A0]">{wf.description}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const updated = state.templates.map((item) =>
                    item.id === wf.id ? { ...item, active: !item.active } : item
                  );
                  const next = { ...state, templates: updated };
                  setState(next);
                  void handleSave(
                    next,
                    `Pipeline n8n-master « ${wf.name} » ${!wf.active ? 'activé' : 'mis en pause'}.`
                  );
                }}
                className={`h-7 rounded px-2.5 text-[11px] font-semibold shrink-0 cursor-pointer ${
                  wf.active ? 'bg-emerald-600 text-white' : 'bg-[#1B1418] text-[#9B8992] border border-white/10'
                }`}
              >
                {wf.active ? 'Actif' : 'Activer'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Generated Bundle Viewer */}
      {bundleOutput && (
        <div className="rounded-xl border border-[#E7C796]/40 bg-[#0D0B0E] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'launcher', label: '1. Script Lanceur n8n-master' },
                  { id: 'custom-node', label: '2. Custom Node TypeScript (Boss4LifeMaster.node.ts)' },
                  { id: 'workflow-json', label: '3. Workflow JSON n8n v1' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCodeView(tab.id)}
                  className={`h-8 rounded-md px-3 text-xs font-semibold cursor-pointer ${
                    activeCodeView === tab.id
                      ? 'bg-[#E11D64] text-white'
                      : 'bg-[#140F12] text-[#B7A6AF] border border-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {onImportGeneratedWorkflow && (
                <button
                  type="button"
                  onClick={() =>
                    onImportGeneratedWorkflow(JSON.stringify(bundleOutput.n8nWorkflowJson, null, 2))
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded bg-emerald-600 px-3 text-xs font-semibold text-white cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Charger sur le Canvas Nodal</span>
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(displayedCode);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-white/15 bg-[#140F12] px-3 text-xs font-semibold text-white cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copié' : 'Copier'}</span>
              </button>
            </div>
          </div>

          <pre className="rounded-lg bg-[#140F12] p-3.5 font-mono text-[11px] text-[#E7C796] max-h-64 overflow-y-auto whitespace-pre-wrap">
            {displayedCode}
          </pre>
        </div>
      )}
    </section>
  );
}
