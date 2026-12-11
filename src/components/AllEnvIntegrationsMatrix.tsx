import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';

type EnvCategory =
  | 'all'
  | 'missing'
  | 'active'
  | 'llms-maps'
  | 'video-cloud'
  | 'local-pc'
  | 'social-bots'
  | 'whatsapp'
  | 'trading-finance'
  | 'skills'
  | 'workflows'
  | 'agents';

interface EnvMatrixRow {
  id: string;
  name: string;
  subtitle: string;
  category:
    | 'llms-maps'
    | 'video-cloud'
    | 'local-pc'
    | 'social-bots'
    | 'whatsapp'
    | 'trading-finance'
    | 'skills'
    | 'workflows'
    | 'agents';
  envVar: string;
  expectedFormat: string;
  consoleUrl: string;
  consoleLabel: string;
  apiBaseUrl: string;
  configured: boolean;
  kind?: 'env' | 'github';
  githubRepo?: string;
  cloneCmd?: string;
}

interface EnvMatrixSummary {
  total: number;
  active: number;
  missing: number;
  githubCount: number;
}

const CATEGORY_FILTERS: Array<{ id: EnvCategory; label: string }> = [
  { id: 'all', label: 'Tout (APIs + GitHub)' },
  { id: 'missing', label: 'APIs Manquantes' },
  { id: 'active', label: 'APIs Actives' },
  { id: 'llms-maps', label: 'LLMs, Voix & Maps' },
  { id: 'video-cloud', label: 'Vidéo Cloud & Stock' },
  { id: 'local-pc', label: 'Locaux & Pont PC' },
  { id: 'social-bots', label: 'Réseaux & Ads' },
  { id: 'whatsapp', label: 'WhatsApp Cloud/GW' },
  { id: 'trading-finance', label: 'Trading & Finance' },
  { id: 'skills', label: 'Skills (GitHub)' },
  { id: 'workflows', label: 'Workflows (GitHub)' },
  { id: 'agents', label: 'Agents (GitHub)' },
];

export function AllEnvIntegrationsMatrix() {
  const [rows, setRows] = useState<EnvMatrixRow[]>([]);
  const [summary, setSummary] = useState<EnvMatrixSummary>({
    total: 0,
    active: 0,
    missing: 0,
    githubCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<EnvCategory>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [testingVar, setTestingVar] = useState<string | null>(null);
  const [testingBatch, setTestingBatch] = useState(false);
  const [testResults, setTestResults] = useState<
    Record<string, { ok: boolean; text: string }>
  >({});

  const loadMatrix = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/integrations/env-matrix');
      if (res.ok) {
        const data = (await res.json()) as {
          items?: EnvMatrixRow[];
          summary?: EnvMatrixSummary;
        };
        setRows(Array.isArray(data.items) ? data.items : []);
        if (data.summary) setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMatrix();
  }, []);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleTestSingle = async (envVar: string) => {
    setTestingVar(envVar);
    try {
      const res = await fetch('/api/integrations/test-env', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ envVar }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; configured?: boolean };
      setTestResults((prev) => ({
        ...prev,
        [envVar]: {
          ok: Boolean(data.ok),
          text: data.message || (data.ok ? 'Connecté' : 'Échec du test'),
        },
      }));
      if (typeof data.configured === 'boolean') {
        setRows((prev) =>
          prev.map((row) =>
            row.envVar === envVar && row.kind !== 'github'
              ? { ...row, configured: data.configured! }
              : row
          )
        );
      }
    } catch {
      setTestResults((prev) => ({
        ...prev,
        [envVar]: { ok: false, text: 'Erreur réseau lors du test' },
      }));
    } finally {
      setTestingVar(null);
    }
  };

  const handleTestAllConfigured = async () => {
    const targets = rows.filter((r) => r.kind !== 'github' && r.configured);
    if (targets.length === 0) return;
    setTestingBatch(true);
    try {
      for (const row of targets) {
        await handleTestSingle(row.envVar);
      }
    } finally {
      setTestingBatch(false);
    }
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === 'missing' && (row.kind === 'github' || row.configured)) return false;
      if (filter === 'active' && (row.kind === 'github' || !row.configured)) return false;
      if (
        filter !== 'all' &&
        filter !== 'missing' &&
        filter !== 'active' &&
        row.category !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.envVar.toLowerCase().includes(q) ||
        row.subtitle.toLowerCase().includes(q) ||
        (row.githubRepo && row.githubRepo.toLowerCase().includes(q))
      );
    });
  }, [rows, filter, search]);

  return (
    <div className="rounded-xl bg-[#140F12] border border-[#E7C796]/30 p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/8 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="h-4 w-4 text-[#E7C796]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
              Annuaire Complet · APIs, Skills, Workflows &amp; Agents GitHub · HIDERN V1
            </span>
          </div>
          <h3 className="text-base font-semibold text-white">
            Toutes les API ({summary.active} actives · {summary.missing} manquantes) + {summary.githubCount} Dépôts GitHub (Skills · Workflows · Agents)
          </h3>
          <p className="text-xs text-[#A896A0] mt-1">
            Cliquez sur <strong className="text-[#E7C796]">Ouvrir Console API / GitHub</strong> pour accéder directement à chaque clé ou dépôt, copiez la variable ou la commande <code className="font-mono text-white">git clone</code>, puis cliquez sur <strong className="text-white">Tester</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadMatrix()}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#0D0B0E] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={() => void handleTestAllConfigured()}
            disabled={testingBatch || summary.active === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer disabled:opacity-50"
          >
            {testingBatch ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )}
            <span>Tester les API Actives ({summary.active})</span>
          </button>
        </div>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORY_FILTERS.map((cat) => {
            const active = filter === cat.id;
            const isGithubTab =
              cat.id === 'skills' || cat.id === 'workflows' || cat.id === 'agents';
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`h-8 rounded-lg px-3 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E11D64] text-white'
                    : isGithubTab
                    ? 'border border-[#E7C796]/35 bg-[#1B1418] text-[#E7C796] hover:border-[#E11D64] hover:text-white'
                    : 'border border-white/10 bg-[#0D0B0E] text-[#B7A6AF] hover:border-[#E7C796]/40 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8F7D86]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer (ex: BYBIT, N8N, VIMAX, SKILL)..."
            className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] pl-8 pr-3 text-xs text-white placeholder:text-[#7F6E77] focus:border-[#E11D64] focus:outline-none"
          />
        </div>
      </div>

      {/* Unified Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/8 text-[#9B8992]">
              <th className="py-2.5 pr-3 font-medium">Fournisseur / Dépôt</th>
              <th className="py-2.5 px-3 font-medium">Format / Usage</th>
              <th className="py-2.5 px-3 font-medium">Variable Secrets / Clone</th>
              <th className="py-2.5 px-3 font-medium">Lien Direct</th>
              <th className="py-2.5 px-3 font-medium">Statut</th>
              <th className="py-2.5 pl-3 font-medium text-right">Test Live</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/6">
            {filteredRows.map((row) => {
              const isTesting = testingVar === row.envVar;
              const testRes = testResults[row.envVar];
              const isGitHub = row.kind === 'github';
              const copyTarget = isGitHub && row.cloneCmd ? row.cloneCmd : row.envVar;
              const copyLabel = isGitHub ? 'Copier git clone' : row.envVar;
              return (
                <tr key={row.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-white">{row.name}</p>
                    <p className="text-[11px] text-[#9B8992]">{row.subtitle}</p>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-[#D6C6CE]">
                    {row.expectedFormat}
                  </td>
                  <td className="py-3 px-3">
                    <div className="inline-flex items-center gap-1.5">
                      <span className="font-mono text-[11px] text-[#E7C796] max-w-[180px] truncate">
                        {isGitHub ? row.githubRepo || 'GitHub Search' : row.envVar}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(row.id, copyTarget)}
                        title={`Copier ${copyLabel}`}
                        className="inline-flex h-6 items-center gap-1 rounded border border-white/10 bg-[#0D0B0E] px-1.5 text-[10px] text-[#A896A0] hover:border-[#E7C796]/50 hover:text-white cursor-pointer"
                      >
                        {copiedId === row.id ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : isGitHub ? (
                          <Terminal className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {isGitHub && <span>{copiedId === row.id ? 'Copié' : 'Clone'}</span>}
                      </button>
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex flex-col gap-0.5">
                      <a
                        href={row.consoleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#E7C796] hover:underline whitespace-nowrap"
                      >
                        <span>{row.consoleLabel}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                      <span className="font-mono text-[10px] text-[#8F7D86] truncate max-w-[200px]">
                        {row.apiBaseUrl}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-semibold whitespace-nowrap">
                    {isGitHub ? (
                      <span className="text-[#E7C796]">GitHub</span>
                    ) : (
                      <span className={row.configured ? 'text-emerald-400' : 'text-amber-300/90'}>
                        {row.configured ? 'Actif' : 'Manquant'}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <div className="inline-flex flex-col items-end gap-1">
                      <button
                        type="button"
                        onClick={() => void handleTestSingle(row.envVar)}
                        disabled={isTesting}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/14 bg-[#1B1418] px-3 text-[11px] font-semibold text-white hover:border-[#E11D64] hover:bg-[#E11D64]/15 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        {isTesting ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Zap className="h-3 w-3 text-[#E7C796]" />
                        )}
                        <span>Tester</span>
                      </button>
                      {testRes && (
                        <span
                          className={`text-[10px] font-mono max-w-[220px] truncate ${
                            testRes.ok ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                          title={testRes.text}
                        >
                          {testRes.text}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}

            {!loading && filteredRows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-6 text-center text-xs text-[#8F7D86]">
                  Aucune entrée ne correspond à ce filtre.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
