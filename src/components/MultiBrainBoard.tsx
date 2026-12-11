import React, { useState } from 'react';
import {
  Bot,
  Brain,
  Briefcase,
  Check,
  Code2,
  Copy,
  FileText,
  Film,
  Headphones,
  Layers,
  Loader2,
  Megaphone,
  Palette,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow,
  Zap,
} from 'lucide-react';
import {
  FreeProviderId,
  MultiBrainId,
  MultiBrainResponse,
  runMultiBrainCopilotApi,
} from '../services/studioApi';
import { CampaignProject, FunnelStep } from '../types/campaign';

interface MultiBrainBoardProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  onNavigate?: (target: FunnelStep) => void;
}

const EXPERT_BRAINS: Array<{
  id: MultiBrainId;
  title: string;
  shortRole: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'ceo_businessman', title: 'CEO & Business Man', shortRole: 'Offre, Marges & Scaling CA', icon: Briefcase },
  { id: 'ops_manager', title: 'Manager Opérations', shortRole: 'SOPs, KPIs & Équipe', icon: Layers },
  { id: 'media_buyer', title: 'Media Buyer ROAS', shortRole: 'Meta, TikTok & Google Ads', icon: Megaphone },
  { id: 'automator', title: 'Automateur n8n/IA', shortRole: 'Workflows, CRM & Call Center', icon: Workflow },
  { id: 'senior_dev', title: 'Développeur Senior', shortRole: 'Code, APIs, Tracking & App', icon: Code2 },
  { id: 'art_designer', title: 'Designer & DA', shortRole: 'Branding, UX & Visuels CTR', icon: Palette },
  { id: 'sales_advisor', title: 'Conseiller & Closer', shortRole: 'Closing DM, WhatsApp & Appel', icon: Headphones },
  { id: 'viral_director', title: 'Réalisateur Viral', shortRole: 'Hooks 0-3s & Scripts Vidéo', icon: Film },
  { id: 'streamer_model', title: 'Coach Streamer & Model', shortRole: 'OBS/Kick/Twitch & Sponsors', icon: Radio },
  { id: 'exec_assistant', title: 'Assistant Exécutif', shortRole: 'Plan 7-30j & 12 Dossiers', icon: UserCheck },
];

const BOARD_COMBOS: Array<{ label: string; brains: MultiBrainId[] }> = [
  {
    label: 'Board Business & Ads (4)',
    brains: ['ceo_businessman', 'ops_manager', 'media_buyer', 'sales_advisor'],
  },
  {
    label: 'Board Automation & Dev (4)',
    brains: ['automator', 'senior_dev', 'art_designer', 'exec_assistant'],
  },
  {
    label: 'Campagne Virale 360° (4)',
    brains: ['media_buyer', 'viral_director', 'art_designer', 'sales_advisor'],
  },
  {
    label: 'Streamer / Model Growth (4)',
    brains: ['streamer_model', 'art_designer', 'viral_director', 'ceo_businessman'],
  },
  {
    label: 'Comité Suprême (6)',
    brains: ['ceo_businessman', 'ops_manager', 'media_buyer', 'automator', 'senior_dev', 'art_designer'],
  },
];

export function MultiBrainBoard({ project, selectedProvider, onNavigate }: MultiBrainBoardProps) {
  const [selectedBrains, setSelectedBrains] = useState<MultiBrainId[]>([
    'ceo_businessman',
    'media_buyer',
    'automator',
    'sales_advisor',
  ]);
  const [prompt, setPrompt] = useState('');
  const [saveToWorkspace, setSaveToWorkspace] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MultiBrainResponse | null>(null);
  const [activeBrainTab, setActiveBrainTab] = useState<string>('synthesis');
  const [copied, setCopied] = useState(false);

  const toggleBrain = (id: MultiBrainId) => {
    setSelectedBrains((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 6) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const productLabel = project.brief.productName || project.businessProfile?.title || 'mon business';

  const SENIOR_PLAYBOOKS = [
    {
      label: 'Audit Business & Scaling 360°',
      brains: ['ceo_businessman', 'ops_manager', 'media_buyer', 'sales_advisor'] as MultiBrainId[],
      text: `Fais un audit stratégique complet pour ${productLabel} : structure une offre irrésistible, un plan Media Buying ROAS (Meta/TikTok), les SOPs de gestion quotidienne et les scripts de closing WhatsApp/Call Center pour doubler le chiffre d’affaires en 30 jours.`,
    },
    {
      label: 'Architecture Automation + Call Center + Dev',
      brains: ['automator', 'senior_dev', 'art_designer', 'exec_assistant'] as MultiBrainId[],
      text: `Conçois l’architecture technique et d’automatisation complète pour ${productLabel} : tunnel d’acquisition, connexion site web/Pixel/CAPI, workflows n8n, réponses automatiques Call Center ML (écrit + vocal + catalogue) et dashboard UX/UI.`,
    },
    {
      label: 'Lancement Pub Virale + Design + Closing',
      brains: ['media_buyer', 'viral_director', 'art_designer', 'sales_advisor'] as MultiBrainId[],
      text: `Prépare le lancement publicitaire complet de ${productLabel} : 3 angles créatifs avec hooks 0-3s, direction artistique & visuels à fort CTR, structure de campagne CBO/ABO et séquence de relance des prospects intéressés.`,
    },
    {
      label: 'Stratégie Streamer / Model & Monétisation',
      brains: ['streamer_model', 'ceo_businessman', 'art_designer', 'viral_director'] as MultiBrainId[],
      text: `Construis un plan de croissance et de monétisation ultra-pro pour ${productLabel} : réglages live Kick/Twitch/OBS, identité visuelle & lookbook, machine à clips Shorts/Reels/TikTok et négociation sponsors/partenariats.`,
    },
  ];

  const handleRunMultiBrain = async (customPrompt?: string, customBrains?: MultiBrainId[]) => {
    const finalPrompt = (customPrompt ?? prompt).trim();
    const finalBrains = customBrains ?? selectedBrains;
    if (!finalPrompt) {
      setError('Décrivez votre objectif business, marketing, tech, design ou automation.');
      return;
    }

    setRunning(true);
    setError(null);
    try {
      const res = await runMultiBrainCopilotApi({
        prompt: finalPrompt,
        brainIds: finalBrains,
        provider: selectedProvider,
        saveToWorkspace,
        projectContext: {
          categoryTitle: project.businessProfile?.title,
          categoryObjective: project.businessProfile?.objective,
          brandName: project.brief.brandName,
          productName: project.brief.productName,
          heroPrice: project.brief.heroPrice,
          language: project.language,
        },
      });
      setResult(res);
      setActiveBrainTab('synthesis');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’exécution du Conseil Multi-Cerveaux.');
    } finally {
      setRunning(false);
    }
  };

  const handleCopySynthesis = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.masterSynthesis);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <section className="rounded-2xl border border-[#E7C796]/35 bg-gradient-to-b from-[#171015] to-[#120D10] p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#E7C796]">
            <Brain className="h-4 w-4 text-[#E11D64]" />
            <span>COPILOTE ULTRA-SENIOR MULTI-AGENTS & MULTI-CERVEAUX (10 EXPERTS PARALLÈLES)</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
            Conseil Exécutif Multi-Cerveaux (Business Man · Manager · Media Buyer · Automateur · Dev · Designer)
          </h2>
          <p className="text-xs text-[#A896A0] max-w-3xl">
            Sélectionnez de 1 à 6 cerveaux experts simultanément : chaque spécialiste analyse votre contexte réel (Catégorie Métier, Business OS & Skills actifs) en parallèle, puis le Super-Cerveau CEO fusionne leurs recommandations en un Plan d’Action Maître.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {BOARD_COMBOS.map((combo) => (
            <button
              key={combo.label}
              type="button"
              onClick={() => setSelectedBrains(combo.brains)}
              className="rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 py-1.5 text-[11px] font-semibold text-[#D6C6CE] hover:border-[#E7C796]/50 hover:text-[#E7C796] cursor-pointer"
            >
              {combo.label}
            </button>
          ))}
        </div>
      </div>

      {/* 10 Expert Brains Multi-Select Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {EXPERT_BRAINS.map((brain) => {
          const Icon = brain.icon;
          const active = selectedBrains.includes(brain.id);
          return (
            <button
              key={brain.id}
              type="button"
              onClick={() => toggleBrain(brain.id)}
              className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                active
                  ? 'border-[#E11D64] bg-[#E11D64]/15 shadow-[0_0_20px_rgba(225,29,100,0.14)]'
                  : 'border-white/8 bg-[#0D0B0E] hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Icon className={`h-4 w-4 ${active ? 'text-[#E7C796]' : 'text-[#8F7D86]'}`} />
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    active ? 'bg-[#E11D64] text-white' : 'bg-white/6 text-[#8F7D86]'
                  }`}
                >
                  {active ? 'ACTIF' : '+'}
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-white leading-tight">{brain.title}</p>
              <p className="mt-0.5 text-[10px] text-[#A896A0] leading-snug">{brain.shortRole}</p>
            </button>
          );
        })}
      </div>

      {/* 1-Click Senior Executive Playbooks */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold text-[#E7C796] flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Playbooks Exécutifs 1-Clic (lance immédiatement le comité d’experts) :</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {SENIOR_PLAYBOOKS.map((pb) => (
            <button
              key={pb.label}
              type="button"
              disabled={running}
              onClick={() => {
                setSelectedBrains(pb.brains);
                setPrompt(pb.text);
                void handleRunMultiBrain(pb.text, pb.brains);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7C796]/35 bg-[#1B1418] px-3 py-1.5 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-50 cursor-pointer"
            >
              <Zap className="h-3 w-3" />
              <span>{pb.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Prompt Input & Launch Bar */}
      <div className="space-y-3">
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ex : Construis un plan complet pour scaler mon business à 50k€/mois : offre irrésistible, campagnes Meta/TikTok Ads, automation n8n + Call Center ML, landing page haute conversion et direction artistique vidéo..."
          className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3.5 text-xs text-white placeholder-[#7D6C75] focus:border-[#E11D64] focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-[#D6C6CE] cursor-pointer">
            <input
              type="checkbox"
              checked={saveToWorkspace}
              onChange={(e) => setSaveToWorkspace(e.target.checked)}
              className="accent-[#E11D64]"
            />
            <span>Archiver automatiquement le rapport Multi-Cerveaux (.md) dans 03_scripts/</span>
          </label>

          <button
            type="button"
            disabled={running}
            onClick={() => void handleRunMultiBrain()}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E11D64] px-5 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
          >
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Réunion des {selectedBrains.length} cerveaux en cours…</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Lancer le Conseil Multi-Cerveaux ({selectedBrains.length} experts)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/45 bg-rose-950/25 p-3.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Multi-Brain Output & Individual Expert Tabs */}
      {result && (
        <div className="rounded-2xl border border-white/12 bg-[#0D0B0E] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveBrainTab('synthesis')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  activeBrainTab === 'synthesis'
                    ? 'bg-[#E11D64] text-white'
                    : 'bg-[#181216] text-[#E7C796] hover:bg-white/10'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Synthèse Maître CEO ({result.brainCount} cerveaux)</span>
              </button>

              {result.brains.map((b) => (
                <button
                  key={b.brainId}
                  type="button"
                  onClick={() => setActiveBrainTab(b.brainId)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    activeBrainTab === b.brainId
                      ? 'bg-[#E7C796] text-[#0D0B0E]'
                      : 'bg-[#181216] text-[#B7A6AF] hover:text-white'
                  }`}
                >
                  {b.title}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#9B8992]">
              <span className="font-mono text-[#E7C796]">{(result.totalLatencyMs / 1000).toFixed(1)}s</span>
              <button
                type="button"
                onClick={() => void handleCopySynthesis()}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-white/12 bg-[#181216] px-2.5 text-[11px] text-white hover:border-[#E7C796] cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? 'Copié' : 'Copier'}</span>
              </button>
            </div>
          </div>

          {activeBrainTab === 'synthesis' ? (
            <div className="space-y-4">
              <div className="whitespace-pre-wrap text-xs leading-relaxed text-[#EFE7EB] bg-[#140F12] border border-[#E7C796]/25 rounded-xl p-4">
                {result.masterSynthesis}
              </div>

              {result.savedFilePath && (
                <p className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Rapport archivé dans votre workspace : </span>
                  <a
                    href={result.savedFilePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-mono text-[#E7C796]"
                  >
                    {result.savedFilePath}
                  </a>
                </p>
              )}

              {/* Direct Execution Handoff Buttons into BOSS4LIFE Modules */}
              {onNavigate && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/8">
                  <span className="text-[11px] font-semibold text-[#A896A0]">Exécuter maintenant dans :</span>
                  {(
                    [
                      { step: 'studio', label: 'Éditeur Vidéo' },
                      { step: 'publish', label: 'Publier 10 Réseaux' },
                      { step: 'automation', label: 'Automation' },
                      { step: 'call-center', label: 'Call Center ML' },
                      { step: 'business', label: 'Business OS' },
                      { step: 'dev-studio', label: 'Dev Studio' },
                      { step: 'streaming', label: 'Studio Live OBS' },
                    ] as Array<{ step: FunnelStep; label: string }>
                  ).map((btn) => (
                    <button
                      key={btn.step}
                      type="button"
                      onClick={() => onNavigate(btn.step)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/12 bg-[#1B1418] px-2.5 text-[11px] font-semibold text-white hover:border-[#E11D64] cursor-pointer"
                    >
                      <Bot className="h-3 w-3 text-[#E7C796]" />
                      <span>{btn.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            (() => {
              const activeBrain = result.brains.find((b) => b.brainId === activeBrainTab);
              if (!activeBrain) return null;
              return (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-white">{activeBrain.title}</p>
                      <p className="text-[11px] text-[#E7C796]">{activeBrain.role}</p>
                    </div>
                    <span className="font-mono text-[10px] text-[#9B8992]">
                      {activeBrain.providerName} · {activeBrain.model} · {activeBrain.latencyMs}ms
                    </span>
                  </div>
                  <div className="whitespace-pre-wrap text-xs leading-relaxed text-[#EFE7EB] bg-[#140F12] border border-white/10 rounded-xl p-4">
                    {activeBrain.analysis}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}
    </section>
  );
}
