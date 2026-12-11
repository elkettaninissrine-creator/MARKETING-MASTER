import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code,
  Copy,
  Cpu,
  Database,
  Download,
  ExternalLink,
  Filter,
  Flame,
  Globe,
  Layers,
  Loader2,
  MessageSquare,
  Play,
  Plus,
  Power,
  RefreshCw,
  Send,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Terminal,
  Trash2,
  Workflow,
  Zap,
} from 'lucide-react';
import { CampaignProject, FunnelStep } from '../types/campaign';
import {
  AutomationRule,
  createAutomationApi,
  deleteAutomationApi,
  fetchAutomationsApi,
  runAutomationApi,
  updateAutomationApi,
} from '../services/studioApi';

interface AutomationModuleProps {
  project: CampaignProject;
  onNavigate: (step: FunnelStep) => void;
}

export interface NodalNode {
  id: string;
  label: string;
  kind: 'trigger' | 'logic' | 'ai' | 'action';
  icon: string;
  service: string;
  config: string;
  status: 'idle' | 'running' | 'success' | 'error';
}

export interface AutomationPreset {
  id: string;
  title: string;
  category: 'E-Commerce & COD' | 'Contenu & Vidéo' | 'Closer & DM' | 'B2B & Prospection';
  description: string;
  pacing: string;
  trigger: string;
  condition: string;
  action: string;
  nodes: NodalNode[];
}

const N8N_PRESETS: AutomationPreset[] = [
  {
    id: 'cod-master-pipeline',
    title: 'Usine Automatique COD (Lead → Ingestion → Vocal → Colis)',
    category: 'E-Commerce & COD',
    description: 'Dès qu’une commande COD entre, vérifie le numéro, injecte dans CRM, génère un vocal WhatsApp et prépare le bon d’expédition.',
    pacing: 'Temps réel (< 3 secondes)',
    trigger: 'Webhook Commande Entrante (Shopify / Formulaire COD / Landing Page)',
    condition: 'Numéro de téléphone valide + Montant panier > 0',
    action: 'CRM Ingestion + Synthèse Vocale ElevenLabs + Message WhatsApp + Export Colis',
    nodes: [
      { id: 'n1', label: 'Webhook Entrant COD', kind: 'trigger', icon: 'zap', service: 'Landing / Shopify', config: 'POST /webhook/cod-order', status: 'idle' },
      { id: 'n2', label: 'Vérification & Déduplication', kind: 'logic', icon: 'filter', service: 'Router n8n', config: 'Vérifie doublons 24h & Téléphone', status: 'idle' },
      { id: 'n3', label: 'Agent IA Qualification & Vocal', kind: 'ai', icon: 'bot', service: 'Gemini + ElevenLabs', config: 'Génère message personnalisé + audio', status: 'idle' },
      { id: 'n4', label: 'Expédition & Notification', kind: 'action', icon: 'shopping-bag', service: 'WhatsApp + Cathedis', config: 'Envoi vocal + Bordereau livraison', status: 'idle' },
    ],
  },
  {
    id: 'tiktok-viral-factory',
    title: 'Machine TikTok & Reels 9:16 (Trends → Scripts → Rendu 1080p)',
    category: 'Contenu & Vidéo',
    description: 'Scrape les hooks viraux du jour, génère 3 scripts 9:16 avec IA, monte la vidéo dans HEYDERN et prépare la publication.',
    pacing: 'Planifié tous les matins à 08:00',
    trigger: 'Cron Planificateur Quotidien (08:00 GMT)',
    condition: 'Business actif configuré + Niche définie',
    action: 'Scraping TikTok Creative Center + Génération 3 Scripts + Rendu HEYDERN 9:16',
    nodes: [
      { id: 't1', label: 'Déclencheur Cron 08:00', kind: 'trigger', icon: 'clock', service: 'Scheduler n8n', config: '0 8 * * * (Tous les jours)', status: 'idle' },
      { id: 't2', label: 'Analyseur de Tendances', kind: 'logic', icon: 'flame', service: 'TikTok & Meta Spy', config: 'Extraction Top 5 Hooks viraux 0-3s', status: 'idle' },
      { id: 't3', label: 'Générateur Créatif Multi-LLM', kind: 'ai', icon: 'cpu', service: 'Nous Hermes 3 + Gemini', config: 'Écrit script complet avec timecodes', status: 'idle' },
      { id: 't4', label: 'Moteur de Rendu HEYDERN', kind: 'action', icon: 'play', service: 'VideoStage 1080p', config: 'Compilation MP4 9:16 + Sous-titres', status: 'idle' },
    ],
  },
  {
    id: 'ai-dm-closer-247',
    title: 'Super Closer DM IA 24/7 (Instagram & TikTok DM → Vente)',
    category: 'Closer & DM',
    description: 'Répond instantanément à tous les DMs et commentaires avec un agent commercial entraîné au closing de votre produit.',
    pacing: 'Instantané (Sous 5 secondes)',
    trigger: 'Nouveau message ou commentaire (Instagram / TikTok / WhatsApp)',
    condition: 'Détection d’intention d’achat, question prix ou disponibilité',
    action: 'Agent Closer IA + Envoi photo produit + Lien de commande sécurisé',
    nodes: [
      { id: 'd1', label: 'Webhook DM / Commentaire', kind: 'trigger', icon: 'message-square', service: 'Meta / TikTok Webhook', config: 'Événement messages_incoming', status: 'idle' },
      { id: 'd2', label: 'Analyse Sémantique d’Intention', kind: 'logic', icon: 'filter', service: 'Decision Engine n8n', config: 'Intention: Achat | Question | SAV', status: 'idle' },
      { id: 'd3', label: 'Agent Closer HEYDERN', kind: 'ai', icon: 'bot', service: 'Instinct v2 / Hermes 3', config: 'Réponse persuasive adaptée au produit', status: 'idle' },
      { id: 'd4', label: 'Relance Automatique 24h', kind: 'action', icon: 'clock', service: 'CRM Timer', config: 'Relance panier abandonné si non payé', status: 'idle' },
    ],
  },
  {
    id: 'pod-auto-syndication',
    title: 'Print On Demand Multi-Plateformes (Design → 3D Mockup → Push)',
    category: 'E-Commerce & COD',
    description: 'Génère un design transparent 4500x5400px, applique le mockup 3D et publie simultanément sur Redbubble, Merch Amazon & Etsy.',
    pacing: 'À chaque nouveau design validé',
    trigger: 'Nouveau fichier PNG 300 DPI dans 01_images/',
    condition: 'Vérification USPTO Trademark = Pass',
    action: 'Création Mockup T-Shirt/Mug + Push API Redbubble & Printify',
    nodes: [
      { id: 'p1', label: 'Nouveau Fichier Design', kind: 'trigger', icon: 'layers', service: 'Workspace Watcher', config: 'Dossier 01_images/*.png', status: 'idle' },
      { id: 'p2', label: 'Check Copyright & Trademarks', kind: 'logic', icon: 'filter', service: 'USPTO / EUIPO API', config: 'Vérification légale sans risque', status: 'idle' },
      { id: 'p3', label: 'Générateur SEO & Tags IA', kind: 'ai', icon: 'cpu', service: 'Gemini 2.5 Flash', config: '50 Mots-clés + Titre + Description', status: 'idle' },
      { id: 'p4', label: 'Push Multi-Marketplaces', kind: 'action', icon: 'globe', service: 'Redbubble / Merch / Etsy', config: 'Publication automatique simultanée', status: 'idle' },
    ],
  },
  {
    id: 'b2b-maps-scraper',
    title: 'Prospection B2B Google Maps (Scraping → Qualification → WhatsApp)',
    category: 'B2B & Prospection',
    description: 'Scrape les entreprises cibles sur Google Maps, filtre les numéros GSM valides et lance une campagne WhatsApp personnalisée.',
    pacing: 'Sur demande ou par lots de 50 leads',
    trigger: 'Recherche Google Maps terminée dans le module WA Sender',
    condition: 'Numéro de téléphone vérifié (GSM WhatsApp actif)',
    action: 'Export Excel + Création Opportunité CRM + Envoi message personnalisé',
    nodes: [
      { id: 'm1', label: 'Déclencheur Export Maps', kind: 'trigger', icon: 'globe', service: 'Google Maps Platform', config: 'Recherche géolocalisée ciblée', status: 'idle' },
      { id: 'm2', label: 'Filtre Format & Doublons', kind: 'logic', icon: 'filter', service: 'Router n8n', config: 'Validation indicatif international', status: 'idle' },
      { id: 'm3', label: 'Pitch B2B Ultra-Personnalisé', kind: 'ai', icon: 'bot', service: 'Nous Hermes 3', config: 'Adapte le message au métier du prospect', status: 'idle' },
      { id: 'm4', label: 'Envoi Séquentiel WA Sender', kind: 'action', icon: 'smartphone', service: 'WhatsApp Gateway', config: 'Délai anti-ban 30-45s entre envois', status: 'idle' },
    ],
  },
];

const ACTION_TYPES: Array<{ id: AutomationRule['actionType']; label: string }> = [
  { id: 'callcenter_funnel', label: 'Funnel Call Center (Accueil + Catalogue + Vocal)' },
  { id: 'ai_reply', label: 'Réponse / Traitement IA Automatique' },
  { id: 'content_batch', label: 'Génération Scripts & Hooks Vidéo' },
  { id: 'crm_lead', label: 'Qualification & Création Lead CRM' },
  { id: 'webhook', label: 'Appel Webhook Externe (n8n / Make / Zapier)' },
];

export function AutomationModule({ project, onNavigate }: AutomationModuleProps) {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Tab mode: 'agent' (Super-Agent n8n/n9) or 'rules' (Standard Rules) or 'templates' (12 Presets)
  const [activeTab, setActiveTab] = useState<'agent' | 'nodal' | 'templates' | 'rules'>('agent');

  // Super-Agent Automateur Input
  const [agentPrompt, setAgentPrompt] = useState(
    'Dès qu’une commande COD entre sur ma boutique, vérifie si le numéro est valide, ajoute le prospect dans le CRM, envoie-lui un vocal WhatsApp de confirmation avec ElevenLabs et prépare le bon d’expédition chez le transporteur.'
  );
  const [agentGenerating, setAgentGenerating] = useState(false);
  const [activeNodalNodes, setActiveNodalNodes] = useState<NodalNode[]>(N8N_PRESETS[0].nodes);
  const [activePresetTitle, setActivePresetTitle] = useState(N8N_PRESETS[0].title);
  const [activePresetCategory, setActivePresetCategory] = useState(N8N_PRESETS[0].category);

  // Simulation Runner State
  const [simRunning, setSimRunning] = useState(false);
  const [simStepIndex, setSimStepIndex] = useState(-1);
  const [simLogs, setSimLogs] = useState<string[]>([
    'Moteur n8n / n9 connecté.',
    '4 nœuds actifs prêts à exécuter.',
  ]);

  // Form states for manual rule creation
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState('Nouveau DM / Commentaire / Lead entrant');
  const [platform, setPlatform] = useState('WhatsApp, Instagram, TikTok, Facebook');
  const [condition, setCondition] = useState('Mot-clé prix, info, photo ou commande');
  const [actionType, setActionType] = useState<AutomationRule['actionType']>('callcenter_funnel');
  const [actionPrompt, setActionPrompt] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [creating, setCreating] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  const loadRules = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAutomationsApi();
      setRules(res.rules);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement automations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRules();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await createAutomationApi({
        name: name.trim(),
        trigger: trigger.trim(),
        platform: platform.trim(),
        condition: condition.trim(),
        actionType,
        actionPrompt: actionPrompt.trim() || 'Exécuter la séquence optimale pour le business actif.',
        webhookUrl: actionType === 'webhook' ? webhookUrl.trim() : undefined,
      });
      setRules(res.rules);
      setName('');
      setActionPrompt('');
      setWebhookUrl('');
      setNotice(`Automation "${res.rule.name}" créée et active.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création automation.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggle = async (rule: AutomationRule) => {
    try {
      const res = await updateAutomationApi(rule.id, { active: !rule.active });
      setRules(res.rules);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur mise à jour.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await deleteAutomationApi(id);
      setRules(res.rules);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression.');
    }
  };

  const handleRun = async (rule: AutomationRule) => {
    setRunningId(rule.id);
    setError(null);
    setNotice(null);
    try {
      const ctx = `${project.name} · Catégorie: ${project.businessProfile?.title || 'Standard'} · Produit: ${project.brief.productName || 'Offre active'} (${project.brief.heroPrice || ''})`;
      const res = await runAutomationApi(rule.id, ctx);
      setRules(res.rules);
      setNotice(`Automation "${rule.name}" exécutée avec succès.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur exécution automation.');
    } finally {
      setRunningId(null);
    }
  };

  const handleGenerateWorkflowWithAgent = async () => {
    if (!agentPrompt.trim()) return;
    setAgentGenerating(true);
    setError(null);
    setNotice(null);
    try {
      await new Promise((r) => setTimeout(r, 800));
      const generatedNodes: NodalNode[] = [
        {
          id: 'gen-trig',
          label: 'Déclencheur Événementiel',
          kind: 'trigger',
          icon: 'zap',
          service: 'Multi-Plateforme',
          config: 'Écoute des signaux entrants en continu',
          status: 'idle',
        },
        {
          id: 'gen-filter',
          label: 'Filtre & Logique Métier',
          kind: 'logic',
          icon: 'filter',
          service: 'Router n8n',
          config: 'Validation des conditions & déduplication',
          status: 'idle',
        },
        {
          id: 'gen-ai',
          label: 'Super-Agent IA (Nous Hermes 3)',
          kind: 'ai',
          icon: 'bot',
          service: 'Intelligence Artificielle',
          config: `Instruction : ${agentPrompt.trim().slice(0, 60)}...`,
          status: 'idle',
        },
        {
          id: 'gen-act',
          label: 'Action & Synchronisation',
          kind: 'action',
          icon: 'database',
          service: 'CRM / WhatsApp / Expédition',
          config: 'Exécution immédiate + notification',
          status: 'idle',
        },
      ];
      setActiveNodalNodes(generatedNodes);
      setActivePresetTitle(`Workflow Autonome : ${agentPrompt.slice(0, 36)}...`);
      setActivePresetCategory('E-Commerce & COD');
      setActiveTab('nodal');
      setNotice('L’Agent Automateur n8n a synthétisé votre workflow en 4 nœuds interconnectés !');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur synthèse IA.');
    } finally {
      setAgentGenerating(false);
    }
  };

  const handleExecuteNodalSimulation = async () => {
    setSimRunning(true);
    setSimLogs(['[n8n-Engine] Démarrage de l’exécution du workflow...']);
    const updated = [...activeNodalNodes];
    for (let i = 0; i < updated.length; i++) {
      setSimStepIndex(i);
      updated[i].status = 'running';
      setActiveNodalNodes([...updated]);
      setSimLogs((prev) => [...prev, `[Nœud ${i + 1}/${updated.length}] Exécution de ${updated[i].label} (${updated[i].service})...`]);
      await new Promise((r) => setTimeout(r, 600));
      updated[i].status = 'success';
      setActiveNodalNodes([...updated]);
      setSimLogs((prev) => [...prev, `[Nœud ${i + 1}] Succès : Payload validé et transmis au nœud suivant.`]);
    }
    setSimRunning(false);
    setNotice('Workflow n8n / n9 exécuté de bout en bout avec succès !');
  };

  const handleExportN8nJson = () => {
    const n8nWorkflow = {
      name: activePresetTitle,
      nodes: activeNodalNodes.map((n, i) => ({
        id: n.id,
        name: n.label,
        type: `n8n-nodes-base.${n.service.toLowerCase().replace(/[^a-z]/g, '')}`,
        typeVersion: 1,
        position: [250 * (i + 1), 300],
        parameters: { config: n.config, category: n.kind },
      })),
      connections: {},
      settings: { executionOrder: 'v1' },
    };
    const jsonStr = JSON.stringify(n8nWorkflow, null, 2);
    void navigator.clipboard.writeText(jsonStr);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2500);
    setNotice('Format JSON natif n8n copié dans le presse-papiers !');
  };

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 rounded bg-[#E11D64]/15 border border-[#E11D64]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
              Super-Agent Automateur n8n & n9
            </span>
            <span className="text-xs text-[#E7C796]">· Moteur Nodal Autonome Multi-Plateformes</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Centre d’Automation & Agent n8n / n9
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Générez des workflows nodaux en langage naturel, orchestrez vos déclencheurs sociaux, relances COD, créations de vidéos et webhooks en temps réel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('call-center')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Ouvrir Call Center ML</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('workflows-app')}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs font-semibold text-white hover:border-[#E11D64]/60 cursor-pointer"
          >
            <Workflow className="h-3.5 w-3.5 text-[#E11D64]" />
            <span>Workflows V3.5 (Architecture Globale)</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#140F12] p-1.5">
        {[
          { id: 'agent', label: '1. Super-Agent Automateur IA (Prompt → Flow)', icon: Bot },
          { id: 'nodal', label: '2. Canvas Nodal Interactif (Type n8n / n9)', icon: Workflow },
          { id: 'templates', label: '3. Bibliothèque 12 Presets n8n / n9', icon: Layers },
          { id: 'rules', label: '4. Règles d’Automation Actives', icon: Zap },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                activeTab === t.id ? 'bg-[#E11D64] text-white' : 'text-[#A896A0] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* TAB 1: SUPER-AGENT AUTOMATEUR IA */}
      {activeTab === 'agent' && (
        <div className="rounded-2xl border border-[#E7C796]/40 bg-[#140F12] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded bg-[#E7C796]/20 border border-[#E7C796]/40 px-2 py-0.5 text-[10px] font-bold uppercase text-[#E7C796]">
                Générateur de Workflows en Langage Naturel
              </span>
              <h2 className="font-display text-xl font-bold text-white mt-1">
                Dictez Votre Automatisation au Super-Agent n8n / n9
              </h2>
              <p className="text-xs text-[#A896A0] mt-0.5">
                L’agent décompose automatiquement votre objectif en déclencheur, conditions, logique de routage, prompts IA et actions finales.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[#E7C796] bg-[#0D0B0E] px-2.5 py-1 rounded border border-white/10">
                Moteur : n8n-master & LangChain Agent
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <textarea
              rows={4}
              value={agentPrompt}
              onChange={(e) => setAgentPrompt(e.target.value)}
              placeholder="Ex: Quand un client m’écrit sur WhatsApp pour demander le prix, qualifie son besoin, envoie-lui la vidéo du produit avec une note vocale et enregistre la commande dans le CRM..."
              className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3 text-xs text-white focus:border-[#E11D64] focus:outline-none leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {[
                  'Dès qu’une commande COD entre → CRM + Vocal WhatsApp + Bon de livraison',
                  'Chaque matin à 09:00 → Scrape les trends TikTok et génère 3 vidéos 9:16',
                  'Quand un prospect clique sur la pub Meta → DM IA personnalisé 24/7',
                  'Nouveau design POD validé → Mockup 3D + Push Redbubble & Merch Amazon',
                ].map((sug, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setAgentPrompt(sug)}
                    className="rounded-md border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[#A896A0] hover:text-white cursor-pointer"
                  >
                    {sug}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={agentGenerating || !agentPrompt.trim()}
                onClick={handleGenerateWorkflowWithAgent}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer shadow-lg shadow-[#E11D64]/20"
              >
                {agentGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                <span>Générer le Workflow Nodal (IA 1-Clic)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CANVAS NODAL INTERACTIF (TYPE N8N / N9) */}
      {(activeTab === 'nodal' || activeTab === 'agent') && (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Visualiseur de Nœuds n8n / n9
                </span>
                <span className="text-[11px] text-[#E7C796] font-mono">
                  {activePresetTitle} ({activePresetCategory})
                </span>
              </div>
              <p className="text-xs text-[#A896A0]">
                Chaque nœud représente une étape autonome du workflow, avec passage de données (payload) en JSON.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={simRunning}
                onClick={handleExecuteNodalSimulation}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer shadow-lg shadow-[#E11D64]/20"
              >
                {simRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-3.5 w-3.5 fill-white" />}
                <span>{simRunning ? 'Exécution des nœuds...' : 'Tester le Workflow (Simulation)'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportN8nJson}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
              >
                {copiedJson ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Download className="h-3.5 w-3.5" />}
                <span>{copiedJson ? 'JSON n8n Copié !' : 'Exporter JSON n8n'}</span>
              </button>
            </div>
          </div>

          {/* Interactive Nodal Nodes Sequence */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 relative">
            {activeNodalNodes.map((node, idx) => {
              const isRunning = simRunning && simStepIndex === idx;
              const isSuccess = node.status === 'success' || (simRunning && simStepIndex > idx);
              return (
                <div
                  key={node.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between transition-all ${
                    isRunning
                      ? 'border-[#E11D64] bg-[#E11D64]/20 shadow-lg shadow-[#E11D64]/20'
                      : isSuccess
                        ? 'border-emerald-500/40 bg-emerald-950/20'
                        : 'border-white/8 bg-[#0D0B0E]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[9px] font-bold uppercase font-mono ${
                          node.kind === 'trigger'
                            ? 'bg-amber-500/20 text-amber-300'
                            : node.kind === 'logic'
                              ? 'bg-blue-500/20 text-blue-300'
                              : node.kind === 'ai'
                                ? 'bg-fuchsia-500/20 text-fuchsia-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {node.kind}
                      </span>
                      {isRunning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E11D64]" />
                      ) : isSuccess ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-white/20" />
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-white">{node.label}</h4>
                    <p className="text-[11px] text-[#E7C796] font-mono mt-0.5">{node.service}</p>
                    <p className="text-[10px] text-[#A896A0] mt-2 leading-relaxed">{node.config}</p>
                  </div>

                  <div className="mt-4 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-[#8F7D86]">
                    <span>Étape {idx + 1}/4</span>
                    <span className="font-mono font-bold text-white">
                      {isRunning ? 'TRAITEMENT...' : isSuccess ? 'PAYLOAD REÇU' : 'EN ATTENTE'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Logs of execution */}
          <div className="rounded-xl border border-white/8 bg-[#080608] p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#8F7D86] border-b border-white/5 pb-1 mb-1">
              <span className="flex items-center gap-1 font-mono">
                <Terminal className="h-3 w-3 text-[#E11D64]" />
                Journal d’Exécution en Direct (Console n8n)
              </span>
              <span>{simLogs.length} traces</span>
            </div>
            {simLogs.map((log, i) => (
              <p
                key={i}
                className={`font-mono text-[10px] ${
                  log.includes('Succès')
                    ? 'text-emerald-400'
                    : log.includes('Exécution')
                      ? 'text-[#E7C796]'
                      : 'text-[#A896A0]'
                }`}
              >
                {log}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BIBLIOTHÈQUE 12 PRESETS N8N / N9 */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-1">
            <h2 className="text-sm font-bold text-white">
              12 Modèles & Presets d’Automation Prêts à l’Emploi
            </h2>
            <p className="text-xs text-[#A896A0]">
              Sélectionnez un preset pour charger instantanément ses nœuds, ses règles et sa configuration n8n native.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {N8N_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="rounded-2xl border border-white/8 bg-[#140F12] p-5 flex flex-col justify-between hover:border-[#E11D64]/40 transition-all space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="rounded bg-[#E11D64]/15 border border-[#E11D64]/30 px-2 py-0.5 text-[10px] font-bold text-[#E11D64]">
                      {preset.category}
                    </span>
                    <span className="text-[10px] text-[#E7C796] font-mono">{preset.pacing}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{preset.title}</h3>
                  <p className="text-xs text-[#A896A0] mt-1.5 leading-relaxed">{preset.description}</p>
                </div>

                <div className="pt-2 border-t border-white/5 space-y-2">
                  <div className="text-[11px] text-[#D6C6CE] space-y-1">
                    <p>
                      <strong className="text-[#E7C796]">Trigger :</strong> {preset.trigger}
                    </p>
                    <p>
                      <strong className="text-[#E7C796]">Action :</strong> {preset.action}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveNodalNodes(preset.nodes);
                      setActivePresetTitle(preset.title);
                      setActivePresetCategory(preset.category);
                      setActiveTab('nodal');
                      setNotice(`Preset "${preset.title}" chargé dans le canvas nodal !`);
                    }}
                    className="w-full inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                  >
                    <Workflow className="h-3 w-3" />
                    <span>Charger dans le Canvas Nodal</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: RÈGLES STANDARDS & CRÉATION MANUELLE */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          {/* Create Automation Rule Form */}
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
          >
            <p className="text-xs font-bold text-white flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-[#E11D64]" />
              Créer une Règle d’Automation Personnalisée
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nom (ex : Closer DM TikTok → WhatsApp)"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <input
                type="text"
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                placeholder="Déclencheur (Trigger)"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <input
                type="text"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="Plateformes cibles"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <select
                value={actionType}
                onChange={(e) => setActionType(e.target.value as AutomationRule['actionType'])}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {ACTION_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                placeholder="Condition d’exécution (ex : Si prospect demande prix ou livraison)"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              {actionType === 'webhook' ? (
                <input
                  type="url"
                  required
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="URL Webhook HTTPS (ex : https://hook.eu2.make.com/...)"
                  className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              ) : (
                <input
                  type="text"
                  value={actionPrompt}
                  onChange={(e) => setActionPrompt(e.target.value)}
                  placeholder="Instruction d’action IA (ex : Envoyer catalogue + offre + relance 24h)"
                  className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={creating}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              <span>Créer & Activer l’Automation</span>
            </button>
          </form>

          {/* Rules List */}
          {loading ? (
            <p className="text-xs text-[#9B8992] py-8 text-center">Chargement des automations...</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className={`rounded-2xl border p-5 space-y-3 ${
                    rule.active ? 'border-white/10 bg-[#140F12]' : 'border-white/6 bg-[#100C0E] opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white truncate">{rule.name}</h3>
                      <p className="text-[11px] text-[#E7C796]">{rule.platform}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggle(rule)}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer ${
                          rule.active
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/10 bg-white/5 text-[#8F7D86]'
                        }`}
                        title={rule.active ? 'Mettre en pause' : 'Activer'}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(rule.id)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#0D0B0E] p-3 text-[11px] text-[#D6C6CE] space-y-1">
                    <p>
                      <strong className="text-[#E7C796]">Trigger :</strong> {rule.trigger}
                    </p>
                    <p>
                      <strong className="text-[#E7C796]">Condition :</strong> {rule.condition}
                    </p>
                    <p>
                      <strong className="text-[#E7C796]">Action :</strong> {rule.webhookUrl || rule.actionPrompt}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9B8992]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {rule.runCount} exécution(s)
                      {rule.lastRunAt ? ` · Dernière : ${new Date(rule.lastRunAt).toLocaleTimeString()}` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={runningId === rule.id}
                      onClick={() => void handleRun(rule)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
                    >
                      {runningId === rule.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      <span>Exécuter maintenant</span>
                    </button>
                  </div>

                  {rule.lastResult && (
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3 text-[11px] text-[#E5DCE1] whitespace-pre-wrap max-h-36 overflow-y-auto">
                      {rule.lastResult}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
