import React, { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';

export interface RecommendedNeedItem {
  id: string;
  type: 'agent' | 'skill' | 'api' | 'workflow';
  domain: 'video' | 'trading' | 'social' | 'whatsapp-crm' | 'dev-workflow' | 'streaming-mobile';
  name: string;
  reason: string;
  url: string;
  envVar?: string;
  cloneCmd?: string;
  status: 'active' | 'missing' | 'recommended';
  quickAgentPreset?: {
    name: string;
    role: string;
    provider: string;
    model: string;
    systemPrompt: string;
  };
}

interface AgentsNeedRecommenderPanelProps {
  onAddQuickAgent?: (preset: NonNullable<RecommendedNeedItem['quickAgentPreset']>) => Promise<void>;
}

const DOMAIN_FILTERS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Tous les Besoins' },
  { id: 'video', label: 'Vidéo IA & Voix' },
  { id: 'trading', label: 'Trading & Finance' },
  { id: 'social', label: 'Réseaux & Ads' },
  { id: 'whatsapp-crm', label: 'WhatsApp, Maps & CRM' },
  { id: 'dev-workflow', label: 'Dev, Agents & n8n' },
  { id: 'streaming-mobile', label: 'OBS, Mobile & Local' },
];

const TYPE_BADGES: Record<RecommendedNeedItem['type'], { label: string; cls: string }> = {
  agent: { label: 'AGENT', cls: 'border-[#E11D64]/50 bg-[#E11D64]/15 text-[#F9A8D4]' },
  skill: { label: 'SKILL', cls: 'border-violet-500/40 bg-violet-500/15 text-violet-300' },
  api: { label: 'API', cls: 'border-[#E7C796]/45 bg-[#E7C796]/15 text-[#E7C796]' },
  workflow: { label: 'WORKFLOW', cls: 'border-sky-500/40 bg-sky-500/15 text-sky-300' },
};

export function AgentsNeedRecommenderPanel({ onAddQuickAgent }: AgentsNeedRecommenderPanelProps) {
  const [needQuery, setNeedQuery] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [queryMatches, setQueryMatches] = useState<RecommendedNeedItem[] | null>(null);

  const [catalog, setCatalog] = useState<RecommendedNeedItem[]>([]);
  const [domainFilter, setDomainFilter] = useState('all');
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    void fetch('/api/ecosystem/recommended-agents')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: RecommendedNeedItem[] }) => {
        setCatalog(Array.isArray(d.items) ? d.items : []);
      })
      .catch(() => {});
  }, []);

  const handleAnalyzeNeed = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const q = (overrideText ?? needQuery).trim();
    if (!q) {
      setQueryMatches(null);
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ecosystem/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: RecommendedNeedItem[] };
        setQueryMatches(Array.isArray(data.items) ? data.items : []);
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleQuickAdd = async (item: RecommendedNeedItem) => {
    if (!item.quickAgentPreset || !onAddQuickAgent) return;
    setAddingId(item.id);
    try {
      await onAddQuickAgent(item.quickAgentPreset);
      setAddedIds((prev) => ({ ...prev, [item.id]: true }));
    } finally {
      setAddingId(null);
    }
  };

  const visibleItems =
    queryMatches !== null
      ? queryMatches
      : catalog.filter((item) => domainFilter === 'all' || item.domain === domainFilter);

  return (
    <section className="rounded-2xl border border-[#E7C796]/35 bg-[#140F12] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/8 pb-3.5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Compass className="h-4 w-4 text-[#E7C796]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E7C796]">
              Radar Intelligent HIDERN V1 · Agents, Skills, APIs &amp; Workflows à Ajouter
            </span>
          </div>
          <h2 className="font-display text-xl font-semibold text-white">
            Détecteur de Besoins &amp; Agents Recommandés (avec Liens Directs)
          </h2>
          <p className="text-xs text-[#A896A0] mt-0.5">
            Décrivez n’importe quelle demande ou mission : HIDERN V1 identifie automatiquement les <strong>Agents, Skills, APIs et Workflows</strong> nécessaires avec leur <strong>nom exact</strong>, leur <strong>statut live</strong> et leur <strong>lien direct GitHub / Console</strong>.
          </p>
        </div>
      </div>

      {/* Live Need Detector Bar */}
      <form onSubmit={(e) => void handleAnalyzeNeed(e)} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#E7C796]" />
          <input
            type="text"
            value={needQuery}
            onChange={(e) => setNeedQuery(e.target.value)}
            placeholder="Ex : Je veux automatiser mes vidéos Seedance + publier sur TikTok et WhatsApp + trader sur Bybit..."
            className="h-10 w-full rounded-xl border border-[#E7C796]/35 bg-[#0D0B0E] pl-9 pr-3 text-xs text-white placeholder:text-[#8F7D86] focus:border-[#E11D64] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={analyzing}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>Détecter Agents / APIs / Liens</span>
        </button>
        {queryMatches !== null && (
          <button
            type="button"
            onClick={() => {
              setNeedQuery('');
              setQueryMatches(null);
            }}
            className="h-10 rounded-xl border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-[#C8B9C1] hover:text-white cursor-pointer"
          >
            Voir tout le catalogue
          </button>
        )}
      </form>

      {/* Quick Example Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-semibold text-[#8F7D86]">Tests rapides :</span>
        {[
          'Vidéo IA Seedance & ComfyUI',
          'Bot Trading Binance / Bybit',
          'Prospection Google Maps + WhatsApp',
          'Publier TikTok, Instagram & LinkedIn',
          'Développer un module React + n8n',
          'Live OBS Gaming & Android Scrcpy',
        ].map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => {
              setNeedQuery(ex);
              void handleAnalyzeNeed(undefined, ex);
            }}
            className="rounded-md border border-white/10 bg-[#0D0B0E] px-2 py-1 text-[10px] text-[#C8B9C1] hover:border-[#E7C796]/50 hover:text-white cursor-pointer"
          >
            {ex}
          </button>
        ))}
      </div>

      {/* Domain Filters when viewing full catalog */}
      {queryMatches === null && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {DOMAIN_FILTERS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDomainFilter(d.id)}
              className={`h-8 rounded-lg px-3 text-[11px] font-semibold transition-colors cursor-pointer ${
                domainFilter === d.id
                  ? 'bg-[#E11D64] text-white'
                  : 'border border-white/10 bg-[#0D0B0E] text-[#B7A6AF] hover:border-[#E7C796]/40 hover:text-white'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      )}

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleItems.map((item) => {
          const badge = TYPE_BADGES[item.type];
          const isAdded = addedIds[item.id];
          return (
            <div
              key={item.id}
              className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3.5 flex flex-col justify-between gap-2.5 hover:border-[#E11D64]/45 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase border ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      item.status === 'active'
                        ? 'text-emerald-400'
                        : item.status === 'missing'
                        ? 'text-amber-300'
                        : 'text-[#E7C796]'
                    }`}
                  >
                    {item.status === 'active'
                      ? '● Actif'
                      : item.status === 'missing'
                      ? '● API à connecter'
                      : '● Recommandé'}
                  </span>
                </div>

                <h3 className="text-xs font-bold text-white leading-snug">{item.name}</h3>
                <p className="text-[11px] text-[#A896A0] leading-relaxed">{item.reason}</p>

                {item.envVar && (
                  <p className="font-mono text-[10px] text-[#E7C796]">
                    Variable Secrets : {item.envVar}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/8">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-7 items-center gap-1 rounded-md bg-[#1F151A] border border-[#E7C796]/40 px-2.5 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E11D64] hover:text-white hover:border-[#E11D64] transition-colors"
                >
                  <span>Lien Direct</span>
                  <ExternalLink className="h-3 w-3" />
                </a>

                {item.quickAgentPreset && onAddQuickAgent && (
                  <button
                    type="button"
                    disabled={addingId === item.id || isAdded}
                    onClick={() => void handleQuickAdd(item)}
                    className="inline-flex h-7 items-center gap-1 rounded-md bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
                  >
                    {addingId === item.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : isAdded ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Plus className="h-3 w-3" />
                    )}
                    <span>{isAdded ? 'Ajouté !' : 'Ajouter Agent'}</span>
                  </button>
                )}

                {(item.cloneCmd || item.envVar) && (
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.id, item.cloneCmd || item.envVar!)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-white/10 bg-[#140F12] px-2 text-[10px] text-[#C8B9C1] hover:text-white cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : item.cloneCmd ? (
                      <Terminal className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedId === item.id ? 'Copié' : item.cloneCmd ? 'Clone' : 'Var'}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {visibleItems.length === 0 && (
          <div className="col-span-full rounded-xl border border-white/10 bg-[#0D0B0E] p-5 text-center text-xs text-[#9B8992] flex items-center justify-center gap-2">
            <Bot className="h-4 w-4 text-[#E7C796]" />
            <span>Aucune recommandation spécifique pour cette requête — essayez un mot-clé (vidéo, trading, WhatsApp, n8n, OBS, LinkedIn...).</span>
          </div>
        )}
      </div>
    </section>
  );
}
