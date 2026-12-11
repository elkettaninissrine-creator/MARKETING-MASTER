import React, { useEffect, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Film,
  Headphones,
  Image as ImageIcon,
  Layers,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Package,
  Plus,
  Save,
  Send,
  Settings2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
} from 'lucide-react';
import { CampaignProject } from '../types/campaign';
import {
  addCallCenterAutoRuleApi,
  addCallCenterCatalogApi,
  addCallCenterOrderApi,
  addCallCenterScriptApi,
  aiHandleCallCenterOrderApi,
  CallCenterAutoRule,
  CallCenterCatalogItem,
  CallCenterOrderLead,
  CallCenterScript,
  CallCenterState,
  deleteCallCenterCatalogApi,
  deleteCallCenterScriptApi,
  fetchCallCenterHybridApi,
  fetchCallCenterStateApi,
  handleCallCenterMessageApi,
  HrMember,
  saveCallCenterConfigApi,
  sendCallCenterFeedbackApi,
  updateCallCenterAutoRuleApi,
  updateCallCenterOrderApi,
  WorkspaceMediaItem,
} from '../services/studioApi';

interface CallCenterModuleProps {
  project: CampaignProject;
}

const ALL_SOCIAL_PLATFORMS = [
  'WhatsApp',
  'Instagram DM',
  'Facebook Messenger',
  'TikTok DM',
  'Telegram',
  'YouTube',
  'LinkedIn',
  'Snapchat',
  'Site Web',
  'Téléphone',
];

const VOICE_OPTIONS = ['Kore', 'Aoede', 'Puck', 'Charon', 'Fenrir'];

export function CallCenterModule({ project }: CallCenterModuleProps) {
  const [state, setState] = useState<CallCenterState | null>(null);
  const [workspaceMedia, setWorkspaceMedia] = useState<WorkspaceMediaItem[]>([]);
  const [tab, setTab] = useState<
    'console' | 'orders' | 'scripts' | 'automations' | 'catalog' | 'ml' | 'settings'
  >('console');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Hybrid Call Center State (Orders, Scripts, Automations, HR Operators)
  const [scripts, setScripts] = useState<CallCenterScript[]>([]);
  const [orders, setOrders] = useState<CallCenterOrderLead[]>([]);
  const [automations, setAutomations] = useState<CallCenterAutoRule[]>([]);
  const [hrOperators, setHrOperators] = useState<HrMember[]>([]);
  const [aiHandlingOrderId, setAiHandlingOrderId] = useState<string | null>(null);

  // New Order Form
  const [orderCustomer, setOrderCustomer] = useState('');
  const [orderContact, setOrderContact] = useState('');
  const [orderChannel, setOrderChannel] = useState('WhatsApp');
  const [orderProduct, setOrderProduct] = useState('');
  const [orderPrice, setOrderPrice] = useState('299 MAD');
  const [orderCity, setOrderCity] = useState('Casablanca');
  const [orderHandlerKey, setOrderHandlerKey] = useState('ai_agent:agent_callcenter');

  // New Script Form
  const [scriptTitle, setScriptTitle] = useState('');
  const [scriptProduct, setScriptProduct] = useState('');
  const [scriptStage, setScriptStage] = useState<CallCenterScript['stage']>('Confirmation COD');
  const [scriptLang, setScriptLang] = useState('Français / Darija');
  const [scriptContent, setScriptContent] = useState('');

  // New Automation Form
  const [autoName, setAutoName] = useState('');
  const [autoTrigger, setAutoTrigger] = useState<CallCenterAutoRule['trigger']>('new_order');
  const [autoAction, setAutoAction] = useState('');

  // Live Omnichannel Console
  const [platform, setPlatform] = useState('WhatsApp');
  const [clientName, setClientName] = useState('Client Prospect');
  const [clientMessage, setClientMessage] = useState('');
  const [includeVoice, setIncludeVoice] = useState(true);
  const [sending, setSending] = useState(false);
  const [listeningMic, setListeningMic] = useState(false);

  // Correction ML inline
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  const [correctionText, setCorrectionText] = useState('');

  // Catalog form
  const [catName, setCatName] = useState('');
  const [catPrice, setCatPrice] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catMediaType, setCatMediaType] = useState<CallCenterCatalogItem['mediaType']>('image');
  const [catMediaUrl, setCatMediaUrl] = useState('');
  const [catTags, setCatTags] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  // Saving config
  const [savingConfig, setSavingConfig] = useState(false);

  const loadState = async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, hyb] = await Promise.all([
        fetchCallCenterStateApi(),
        fetchCallCenterHybridApi().catch(() => null),
      ]);
      setState(res.state);
      setWorkspaceMedia(res.workspaceMedia);
      setIncludeVoice(res.state.config.autoVoiceReply);
      if (hyb) {
        setScripts(hyb.scripts || []);
        setOrders(hyb.orders || []);
        setAutomations(hyb.automations || []);
        setHrOperators(hyb.hrOperators || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement Call Center ML.');
    } finally {
      setLoading(false);
    }
  };

  const resolveOrderHandler = (key: string) => {
    const [type, id] = key.split(':');
    if (type === 'human') {
      const op = hrOperators.find((m) => m.id === id);
      return {
        handlerType: 'human' as const,
        handlerId: id,
        handlerName: op ? `${op.fullName} (${op.role})` : 'Confirmatrice RH',
      };
    }
    return {
      handlerType: 'ai_agent' as const,
      handlerId: id || 'agent_callcenter',
      handlerName: 'Agent IA Call Center',
    };
  };

  const handleCreateOrderLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderCustomer.trim()) return;
    try {
      const handler = resolveOrderHandler(orderHandlerKey);
      const res = await addCallCenterOrderApi({
        customerName: orderCustomer.trim(),
        contact: orderContact.trim() || '+212 600-000000',
        channel: orderChannel,
        productName: orderProduct.trim() || project.brief.productName || 'Offre Phare',
        price: orderPrice.trim() || project.brief.heroPrice || '299 MAD',
        city: orderCity.trim() || 'Casablanca',
        status: 'pending',
        ...handler,
      });
      setOrders(res.orders);
      setOrderCustomer('');
      setOrderContact('');
      setNotice(`Commande de ${res.order.customerName} ajoutée et assignée à ${res.order.handlerName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création commande.');
    }
  };

  const handleUpdateOrderLead = async (id: string, patch: Partial<CallCenterOrderLead>) => {
    try {
      const res = await updateCallCenterOrderApi(id, patch);
      setOrders(res.orders);
      if (res.hrOperators) setHrOperators(res.hrOperators);
      if (patch.status === 'confirmed') {
        setNotice('Commande confirmée ! KPI RH de la confirmatrice mis à jour automatiquement.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur mise à jour commande.');
    }
  };

  const handleAiConfirmOrder = async (id: string) => {
    setAiHandlingOrderId(id);
    try {
      const res = await aiHandleCallCenterOrderApi(id);
      setOrders(res.orders);
      setNotice('Agent IA Call Center a traité et confirmé la commande avec script produit.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur confirmation IA.');
    } finally {
      setAiHandlingOrderId(null);
    }
  };

  const handleCreateCallScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scriptTitle.trim() || !scriptContent.trim()) return;
    try {
      const res = await addCallCenterScriptApi({
        title: scriptTitle.trim(),
        productName: scriptProduct.trim() || project.brief.productName || 'Tous produits',
        stage: scriptStage,
        language: scriptLang,
        content: scriptContent.trim(),
        usedBy: 'both',
      });
      setScripts(res.scripts);
      setScriptTitle('');
      setScriptContent('');
      setNotice(`Script produit "${res.script.title}" enregistré pour les confirmatrices RH et l'Agent IA.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur ajout script.');
    }
  };

  const handleCreateAutomationRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoName.trim() || !autoAction.trim()) return;
    try {
      const res = await addCallCenterAutoRuleApi({
        name: autoName.trim(),
        trigger: autoTrigger,
        action: autoAction.trim(),
        active: true,
      });
      setAutomations(res.automations);
      setAutoName('');
      setAutoAction('');
      setNotice(`Règle d'automatisation "${res.rule.name}" activée.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création automation.');
    }
  };

  useEffect(() => {
    void loadState();
  }, []);

  const handleStartVoiceDictation = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setError('Reconnaissance vocale navigateur indisponible sur cet appareil.');
      return;
    }
    const rec = new SR();
    rec.lang = 'fr-FR';
    setListeningMic(true);
    rec.onresult = (ev) => {
      const text = ev.results[0]?.[0]?.transcript || '';
      if (text) setClientMessage((prev) => (prev ? `${prev} ${text}` : text));
    };
    rec.onend = () => setListeningMic(false);
    rec.onerror = () => setListeningMic(false);
    rec.start();
  };

  const handleSendClientMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientMessage.trim()) return;
    setSending(true);
    setError(null);
    setNotice(null);
    try {
      const res = await handleCallCenterMessageApi({
        platform,
        clientName: clientName.trim() || 'Client',
        clientMessage: clientMessage.trim(),
        includeVoice,
      });
      setState(res.state);
      setClientMessage('');
      setNotice(
        `Réponse ${platform} générée (${res.record.detectedBehaviour} · Score ${res.record.leadScore}/100 · ${res.record.funnelStage}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur traitement message.');
    } finally {
      setSending(false);
    }
  };

  const handleFeedback = async (convId: string, rating: 'up' | 'down', rule?: string) => {
    try {
      const res = await sendCallCenterFeedbackApi({
        conversationId: convId,
        rating,
        improvedRule: rule,
      });
      setState(res.state);
      setCorrectingId(null);
      setCorrectionText('');
      setNotice(
        rating === 'up'
          ? 'Renforcement ML enregistré : le modèle mémorise cette réponse gagnante !'
          : 'Correction ML enregistrée : les futures réponses appliqueront votre nouvelle règle.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur apprentissage ML.');
    }
  };

  const handleAddCatalogItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setAddingCat(true);
    setError(null);
    try {
      const res = await addCallCenterCatalogApi({
        name: catName.trim(),
        price: catPrice.trim(),
        description: catDesc.trim(),
        mediaType: catMediaType,
        mediaUrl: catMediaUrl.trim(),
        tags: catTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setState(res.state);
      setCatName('');
      setCatPrice('');
      setCatDesc('');
      setCatMediaUrl('');
      setCatTags('');
      setNotice(`Produit "${res.item.name}" ajouté au catalogue Call Center.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur ajout catalogue.');
    } finally {
      setAddingCat(false);
    }
  };

  const handleDeleteCatalogItem = async (id: string) => {
    try {
      const res = await deleteCallCenterCatalogApi(id);
      setState(res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression produit.');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state) return;
    setSavingConfig(true);
    setError(null);
    setNotice(null);
    try {
      const res = await saveCallCenterConfigApi(state.config);
      setState(res.state);
      setNotice('Configuration Business, Funnel & Plateformes Call Center sauvegardée.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur sauvegarde configuration.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSyncWithActiveProject = async () => {
    if (!state) return;
    const nextCfg = {
      ...state.config,
      businessName: project.brief.brandName || project.name || state.config.businessName,
      businessDescription: [
        project.businessProfile ? `Secteur : ${project.businessProfile.title}. ${project.businessProfile.objective}.` : '',
        project.brief.productName ? `Offre phare : ${project.brief.productName} (${project.brief.heroPrice || ''}).` : '',
        project.brief.keyPromise || '',
      ]
        .filter(Boolean)
        .join(' '),
      tone: project.businessProfile?.marketingTone || state.config.tone,
    };
    const res = await saveCallCenterConfigApi(nextCfg);
    setState(res.state);
    setNotice('Call Center ML synchronisé avec votre Projet & Catégorie Métier actifs !');
  };

  if (loading || !state) {
    return <p className="text-xs text-[#9B8992] py-16 text-center">Chargement du Call Center ML...</p>;
  }

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto">
      {/* Header + Live ML Telemetry */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Répondeur Omnicanal & Assistant Manager IA · Machine Learning Comportemental + Funnel + Vocal + Catalogue
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Call Center IA & ML — {state.config.businessName}
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Accueille vos prospects sur tous les réseaux sociaux, analyse leur comportement, répond par écrit & vocal et envoie automatiquement vos images, vidéos, vocaux et fiches catalogue.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSyncWithActiveProject()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Synchroniser avec le Projet actif</span>
        </button>
      </div>

      {/* ML KPIs Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[#E11D64]/35 bg-[#140F12] p-4">
          <p className="text-[11px] text-[#A896A0]">Adaptation Machine Learning</p>
          <p className="font-display text-2xl font-bold text-[#E7C796] mt-0.5 tabular-nums">
            {state.mlMemory.adaptationScore}%
          </p>
          <p className="text-[10px] text-emerald-400">
            {state.mlMemory.learnedPatterns.length} règles comportementales apprises
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-4">
          <p className="text-[11px] text-[#A896A0]">Interactions Traitées</p>
          <p className="font-display text-2xl font-bold text-white mt-0.5 tabular-nums">
            {state.mlMemory.totalInteractions}
          </p>
          <p className="text-[10px] text-[#9B8992]">
            {state.mlMemory.positiveReinforcements} validées · {state.mlMemory.correctionsCount} corrigées
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-4">
          <p className="text-[11px] text-[#A896A0]">Catalogue & Médias Prêts</p>
          <p className="font-display text-2xl font-bold text-white mt-0.5 tabular-nums">
            {state.catalog.length} produits
          </p>
          <p className="text-[10px] text-[#9B8992]">+ {workspaceMedia.length} médias workspace détectés</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-4">
          <p className="text-[11px] text-[#A896A0]">Réseaux Connectés</p>
          <p className="font-display text-2xl font-bold text-emerald-400 mt-0.5 tabular-nums">
            {state.config.enabledPlatforms.length} canaux
          </p>
          <p className="text-[10px] text-[#9B8992]">Écrit + Vocal + Auto-Sync CRM</p>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#140F12] p-1.5">
        {(
          [
            { id: 'console', label: '1. Console Omnicanale (Écrit + Vocal)', icon: Headphones },
            { id: 'orders', label: `2. Commandes & Confirmations RH / IA (${orders.length})`, icon: CheckCircle2 },
            { id: 'scripts', label: `3. Scripts Produits COD (${scripts.length})`, icon: MessageSquare },
            { id: 'automations', label: `4. Automations Call Center (${automations.length})`, icon: Sparkles },
            { id: 'catalog', label: `5. Catalogue Médias (${state.catalog.length})`, icon: Package },
            { id: 'ml', label: `6. Cerveau ML (${state.mlMemory.learnedPatterns.length})`, icon: Brain },
            { id: 'settings', label: '7. Business & Funnel', icon: Settings2 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                tab === t.id ? 'bg-[#E11D64] text-white' : 'text-[#A896A0] hover:text-white'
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

      {/* TAB 1: LIVE OMNICHANNEL CALL CENTER CONSOLE */}
      {tab === 'console' && (
        <div className="space-y-5">
          {/* 6-Step Funnel Ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {state.config.funnelStages.map((stage, i) => (
              <div
                key={stage}
                className="rounded-xl border border-white/10 bg-[#140F12] px-3 py-2 text-[11px]"
              >
                <span className="font-mono text-[10px] text-[#E7C796]">FUNNEL 0{i + 1}</span>
                <p className="font-semibold text-white truncate">{stage.replace(/^\d+\.\s*/, '')}</p>
              </div>
            ))}
          </div>

          {/* Incoming Message Processor */}
          <form
            onSubmit={handleSendClientMessage}
            className="rounded-2xl border border-[#E11D64]/35 bg-[#140F12] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-white flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#E11D64]" />
                Réception & Traitement Client en Direct (Écrit + Vocal + Catalogue)
              </span>
              <label className="inline-flex items-center gap-2 text-xs text-[#E7C796] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeVoice}
                  onChange={(e) => setIncludeVoice(e.target.checked)}
                  className="accent-[#E11D64]"
                />
                <span>Générer aussi la Note Vocale IA (Audio)</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[#A896A0] mb-1">Plateforme Sociale</label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  {state.config.enabledPlatforms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-[#A896A0] mb-1">Nom / Téléphone / Pseudo Client</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ex : Salma @salma_beauty ou +212 6..."
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                required
                value={clientMessage}
                onChange={(e) => setClientMessage(e.target.value)}
                placeholder="Message ou question vocale du client (ex : Bonjour, quel est le prix et vous avez des photos/vidéos ?)"
                className="flex-1 h-10 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleStartVoiceDictation}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                  listeningMic
                    ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                    : 'border-white/12 bg-[#1B1418] text-[#E7C796]'
                }`}
                title="Dicter le message vocal du client au micro"
              >
                {listeningMic ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>{listeningMic ? 'Écoute...' : 'Vocal'}</span>
              </button>
              <button
                type="submit"
                disabled={sending || !clientMessage.trim()}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>Traiter & Répondre</span>
              </button>
            </div>
          </form>

          {/* Conversations Feed */}
          <div className="space-y-3">
            {state.conversations.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#140F12] p-8 text-center text-xs text-[#A896A0]">
                Testez votre Assistant Call Center ML ci-dessus avec un message client (WhatsApp, Instagram, TikTok...) pour voir la détection comportementale, l’étape funnel, la réponse écrite, la note vocale et les médias catalogue joints.
              </div>
            ) : (
              state.conversations.map((conv) => (
                <div
                  key={conv.id}
                  className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#E11D64]/20 px-2 py-0.5 font-semibold text-[#E11D64]">
                        {conv.platform}
                      </span>
                      <strong className="text-white">{conv.clientName}</strong>
                      <span className="rounded-md border border-[#E7C796]/35 bg-[#E7C796]/10 px-2 py-0.5 text-[11px] text-[#E7C796]">
                        {conv.detectedBehaviour} · Score {conv.leadScore}/100
                      </span>
                      <span className="text-[11px] text-emerald-400">{conv.funnelStage}</span>
                    </div>
                    <span className="text-[10px] text-[#8F7D86]">
                      {new Date(conv.ts).toLocaleString()}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#0D0B0E] p-3 text-xs text-[#D6C6CE]">
                    <span className="text-[10px] font-bold uppercase text-[#8F7D86] block mb-1">
                      Client :
                    </span>
                    {conv.clientMessage}
                  </div>

                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3.5 space-y-2.5">
                    <span className="text-[10px] font-bold uppercase text-emerald-400 block">
                      Réponse Assistant Manager Call Center IA :
                    </span>
                    <p className="text-xs text-white whitespace-pre-wrap leading-relaxed">
                      {conv.aiTextReply}
                    </p>

                    {conv.voiceAudioUrl && (
                      <div className="flex items-center gap-2 pt-1">
                        <Volume2 className="h-4 w-4 text-[#E7C796] shrink-0" />
                        <audio src={conv.voiceAudioUrl} controls className="h-8 w-full max-w-md" />
                      </div>
                    )}

                    {conv.attachedMedia && conv.attachedMedia.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {conv.attachedMedia.map((m, idx) => (
                          <div
                            key={`${conv.id}-m-${idx}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 py-1 text-[11px] text-[#E7C796]"
                          >
                            {m.mediaType === 'image' ? (
                              <ImageIcon className="h-3.5 w-3.5" />
                            ) : m.mediaType === 'video' ? (
                              <Film className="h-3.5 w-3.5" />
                            ) : m.mediaType === 'audio' ? (
                              <Volume2 className="h-3.5 w-3.5" />
                            ) : (
                              <Layers className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {m.name} {m.price ? `(${m.price})` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Adaptive ML Reinforcement Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleFeedback(conv.id, 'up')}
                        className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                          conv.feedback === 'up'
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                            : 'border-white/10 bg-[#0D0B0E] text-[#A896A0] hover:text-emerald-300'
                        }`}
                      >
                        <ThumbsUp className="h-3 w-3" />
                        <span>Apprendre cette réponse (ML+)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCorrectingId(correctingId === conv.id ? null : conv.id)}
                        className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                          conv.feedback === 'down'
                            ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                            : 'border-white/10 bg-[#0D0B0E] text-[#A896A0] hover:text-amber-300'
                        }`}
                      >
                        <ThumbsDown className="h-3 w-3" />
                        <span>Corriger & Entraîner ML</span>
                      </button>
                    </div>
                  </div>

                  {correctingId === conv.id && (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={correctionText}
                        onChange={(e) => setCorrectionText(e.target.value)}
                        placeholder="Indiquez la règle ou réponse exacte que le ML devra appliquer la prochaine fois..."
                        className="flex-1 h-8 rounded-lg border border-amber-400/40 bg-[#0D0B0E] px-2.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleFeedback(conv.id, 'down', correctionText)}
                        className="h-8 rounded-lg bg-amber-500 px-3 text-xs font-bold text-black cursor-pointer"
                      >
                        Enregistrer Règle ML
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CATALOGUE PRODUITS & MÉDIAS (IMAGES, VIDÉOS, VOCAUX) */}
      {tab === 'catalog' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddCatalogItem}
            className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
          >
            <p className="text-xs font-bold text-white">
              Ajouter un Produit / Média (Image, Vidéo, Vocal, Catalogue) à envoyer automatiquement aux clients
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Nom produit / offre"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <input
                type="text"
                value={catPrice}
                onChange={(e) => setCatPrice(e.target.value)}
                placeholder="Prix (ex : 299 DH / 49€)"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <select
                value={catMediaType}
                onChange={(e) => setCatMediaType(e.target.value as CallCenterCatalogItem['mediaType'])}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
              >
                <option value="image">Image Produit</option>
                <option value="video">Vidéo Démo</option>
                <option value="audio">Vocal / Note Audio</option>
                <option value="catalog">Fiche Catalogue</option>
              </select>
              <input
                type="text"
                value={catTags}
                onChange={(e) => setCatTags(e.target.value)}
                placeholder="Mots-clés (ex : promo, pack, livraison)"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Description détaillée & arguments de vente..."
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <input
                type="text"
                value={catMediaUrl}
                onChange={(e) => setCatMediaUrl(e.target.value)}
                placeholder="URL média ou cliquez un fichier workspace ci-dessous"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white"
              />
            </div>

            {workspaceMedia.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-[#A896A0]">Sélection rapide depuis vos dossiers :</span>
                {workspaceMedia.slice(0, 8).map((wm) => (
                  <button
                    key={wm.url}
                    type="button"
                    onClick={() => {
                      setCatMediaUrl(wm.url);
                      setCatMediaType(wm.mediaType);
                      if (!catName) setCatName(wm.name.replace(/\.[^/.]+$/, ''));
                    }}
                    className="rounded-md border border-white/10 bg-[#0D0B0E] px-2 py-0.5 text-[10px] text-[#E7C796] hover:border-[#E11D64] cursor-pointer"
                  >
                    {wm.folder}/{wm.name}
                  </button>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={addingCat}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              {addingCat ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              <span>Ajouter au Catalogue Call Center</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.catalog.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-white/10 bg-[#140F12] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">{item.name}</h3>
                    <p className="text-xs font-semibold text-[#E7C796]">{item.price || 'Sur devis'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCatalogItem(item.id)}
                    className="text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs text-[#A896A0]">{item.description}</p>
                <span className="inline-flex rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] text-[#E7C796]">
                  Type : {item.mediaType}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CERVEAU ML & COMPORTEMENTS */}
      {tab === 'ml' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Brain className="h-4 w-4 text-[#E11D64]" />
              Distribution Comportementale Client (ML)
            </h3>
            <div className="space-y-3">
              {Object.entries(state.mlMemory.behaviourDistribution).map(([label, count]) => {
                const max = Math.max(1, ...Object.values(state.mlMemory.behaviourDistribution));
                const width = Math.round((count / max) * 100);
                return (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-white font-medium">{label}</span>
                      <span className="text-[#E7C796] tabular-nums">{count} client(s)</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#E11D64] to-[#E7C796]"
                        style={{ width: `${Math.max(6, width)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">
              Règles & Patterns Gagnants Appris ({state.mlMemory.learnedPatterns.length})
            </h3>
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {state.mlMemory.learnedPatterns.map((pat) => (
                <div
                  key={pat.id}
                  className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#E7C796]">{pat.behaviour}</span>
                    <span className="font-mono text-[10px] text-emerald-400">
                      Poids ML : {pat.weight.toFixed(1)}x
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9B8992]">Signal : {pat.trigger}</p>
                  <p className="text-xs text-white">{pat.winningResponse}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BUSINESS, FUNNEL & PLATFORMS CONFIG */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveConfig}
          className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Nom du Business</label>
              <input
                type="text"
                value={state.config.businessName}
                onChange={(e) =>
                  setState({ ...state, config: { ...state.config, businessName: e.target.value } })
                }
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-white mb-1">Voix IA pour Réponses Vocales</label>
              <select
                value={state.config.voiceName}
                onChange={(e) =>
                  setState({ ...state, config: { ...state.config, voiceName: e.target.value } })
                }
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-white mb-1">
                Description du Business, Produits & Promesse
              </label>
              <textarea
                rows={3}
                value={state.config.businessDescription}
                onChange={(e) =>
                  setState({
                    ...state,
                    config: { ...state.config, businessDescription: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-2.5 text-xs text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-white mb-1">Ton & Style du Répondeur</label>
              <input
                type="text"
                value={state.config.tone}
                onChange={(e) =>
                  setState({ ...state, config: { ...state.config, tone: e.target.value } })
                }
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-white">Plateformes Sociales Actives</p>
            <div className="flex flex-wrap gap-2">
              {ALL_SOCIAL_PLATFORMS.map((p) => {
                const active = state.config.enabledPlatforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? state.config.enabledPlatforms.filter((x) => x !== p)
                        : [...state.config.enabledPlatforms, p];
                      setState({ ...state, config: { ...state.config, enabledPlatforms: next } });
                    }}
                    className={`rounded-lg border px-3 py-1 text-xs font-semibold cursor-pointer ${
                      active
                        ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                        : 'border-white/10 bg-[#0D0B0E] text-[#8F7D86]'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs text-white">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.config.autoVoiceReply}
                onChange={(e) =>
                  setState({
                    ...state,
                    config: { ...state.config, autoVoiceReply: e.target.checked },
                  })
                }
                className="accent-[#E11D64]"
              />
              <span>Activer réponse vocale automatique</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={state.config.autoCreateCrmLead}
                onChange={(e) =>
                  setState({
                    ...state,
                    config: { ...state.config, autoCreateCrmLead: e.target.checked },
                  })
                }
                className="accent-[#E11D64]"
              />
              <span>Synchroniser automatiquement les prospects chauds dans le CRM</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
          >
            {savingConfig ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Enregistrer la Configuration Call Center ML</span>
          </button>
        </form>
      )}

      {/* TAB ORDERS: HYBRID HUMAN HR CONFIRMATRICES + AI AGENT ORDER QUEUE */}
      {tab === 'orders' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateOrderLead}
            className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                Ajouter une Commande / Prospect à Confirmer (Géré par Employé RH ou Agent IA)
              </h2>
              <span className="text-[11px] text-[#E7C796]">
                Chaque confirmation incrémente automatiquement les KPIs & Primes dans Human Resources (RH)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <input
                type="text"
                required
                value={orderCustomer}
                onChange={(e) => setOrderCustomer(e.target.value)}
                placeholder="Nom client..."
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <input
                type="text"
                value={orderContact}
                onChange={(e) => setOrderContact(e.target.value)}
                placeholder="+212 6..."
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <input
                type="text"
                value={orderProduct}
                onChange={(e) => setOrderProduct(e.target.value)}
                placeholder="Produit / Pack..."
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <input
                type="text"
                value={orderPrice}
                onChange={(e) => setOrderPrice(e.target.value)}
                placeholder="Prix (ex: 299 MAD)"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white tabular-nums"
              />
              <input
                type="text"
                value={orderCity}
                onChange={(e) => setOrderCity(e.target.value)}
                placeholder="Ville..."
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <select
                value={orderHandlerKey}
                onChange={(e) => setOrderHandlerKey(e.target.value)}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
              >
                <option value="ai_agent:agent_callcenter">🤖 Agent IA Call Center</option>
                {hrOperators.map((op) => (
                  <option key={op.id} value={`human:${op.id}`}>
                    👤 {op.fullName} ({op.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ajouter à la file de confirmation</span>
            </button>
          </form>

          <div className="space-y-3">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{ord.customerName}</span>
                      <span className="text-xs text-[#E7C796]">· {ord.productName} ({ord.price})</span>
                    </div>
                    <p className="text-[11px] text-[#9B8992]">
                      {ord.channel} · {ord.contact} · {ord.city} · Assigné à :{' '}
                      <strong className="text-white">{ord.handlerName}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={`${ord.handlerType}:${ord.handlerId}`}
                      onChange={(e) => {
                        const nextH = resolveOrderHandler(e.target.value);
                        void handleUpdateOrderLead(ord.id, nextH);
                      }}
                      className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                    >
                      <option value="ai_agent:agent_callcenter">🤖 Agent IA Call Center</option>
                      {hrOperators.map((op) => (
                        <option key={op.id} value={`human:${op.id}`}>
                          👤 {op.fullName} ({op.role})
                        </option>
                      ))}
                    </select>

                    <select
                      value={ord.status}
                      onChange={(e) =>
                        void handleUpdateOrderLead(ord.id, {
                          status: e.target.value as CallCenterOrderLead['status'],
                        })
                      }
                      className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs font-semibold text-emerald-400"
                    >
                      <option value="pending">En attente</option>
                      <option value="confirmed">Confirmée (+1 KPI RH)</option>
                      <option value="callback">À rappeler</option>
                      <option value="delivered">Livrée</option>
                      <option value="cancelled">Annulée</option>
                    </select>

                    <button
                      type="button"
                      disabled={aiHandlingOrderId === ord.id}
                      onClick={() => void handleAiConfirmOrder(ord.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {aiHandlingOrderId === ord.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>Confirmer par Agent IA</span>
                    </button>
                  </div>
                </div>

                {ord.lastAiAction && (
                  <div className="rounded-lg border border-emerald-500/30 bg-[#0D0B0E] p-3 text-xs text-emerald-300 whitespace-pre-wrap">
                    <span className="font-bold text-[10px] uppercase block mb-1">
                      Message de confirmation généré par l’Agent IA Call Center :
                    </span>
                    {ord.lastAiAction}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB SCRIPTS: PRODUCT SCRIPTS FOR HUMAN HR & AI AGENTS */}
      {tab === 'scripts' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateCallScript}
            className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-white">
              Créer un Script Produit Call Center (Utilisé par les Confirmatrices RH & l’Agent IA)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={scriptTitle}
                onChange={(e) => setScriptTitle(e.target.value)}
                placeholder="Titre du script..."
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <input
                type="text"
                value={scriptProduct}
                onChange={(e) => setScriptProduct(e.target.value)}
                placeholder="Produit associé..."
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <select
                value={scriptStage}
                onChange={(e) => setScriptStage(e.target.value as CallCenterScript['stage'])}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
              >
                <option value="Accueil">Accueil</option>
                <option value="Qualification">Qualification</option>
                <option value="Objections">Objections Prix/Confiance</option>
                <option value="Upsell">Upsell Pack 2 Pièces</option>
                <option value="Confirmation COD">Confirmation COD</option>
              </select>
              <input
                type="text"
                value={scriptLang}
                onChange={(e) => setScriptLang(e.target.value)}
                placeholder="Langue (Français / Darija)"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
            </div>
            <textarea
              rows={3}
              required
              value={scriptContent}
              onChange={(e) => setScriptContent(e.target.value)}
              placeholder="Texte du script avec variables [NOM], [PRODUIT], [PRIX], [VILLE]..."
              className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-3 text-xs text-white"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Enregistrer le Script Produit</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scripts.map((sc) => (
              <div
                key={sc.id}
                className="rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#E7C796]">
                      {sc.stage} · {sc.language}
                    </span>
                    <h3 className="text-sm font-bold text-white">{sc.title}</h3>
                    <p className="text-[11px] text-[#9B8992]">Produit : {sc.productName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await deleteCallCenterScriptApi(sc.id);
                      setScripts(res.scripts);
                    }}
                    className="text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="rounded-lg bg-[#0D0B0E] p-3 text-xs text-[#F6F1F3] whitespace-pre-wrap">
                  {sc.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB AUTOMATIONS: CALL CENTER AUTO-RULES */}
      {tab === 'automations' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateAutomationRule}
            className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-white">
              Nouvelle Automation Call Center (Produits · Scripts · Relances)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={autoName}
                onChange={(e) => setAutoName(e.target.value)}
                placeholder="Nom de la règle..."
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <select
                value={autoTrigger}
                onChange={(e) => setAutoTrigger(e.target.value as CallCenterAutoRule['trigger'])}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
              >
                <option value="new_order">Déclencheur : Nouvelle commande reçue</option>
                <option value="no_answer">Déclencheur : Appel sans réponse (NRP)</option>
                <option value="price_objection">Déclencheur : Objection Prix détectée</option>
                <option value="confirmed">Déclencheur : Commande confirmée</option>
              </select>
              <input
                type="text"
                required
                value={autoAction}
                onChange={(e) => setAutoAction(e.target.value)}
                placeholder="Action automatique (ex: Envoyer vocal WhatsApp + créer tâche ClickUp)"
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Activer l’Automation</span>
            </button>
          </form>

          <div className="space-y-2.5">
            {automations.map((rule) => (
              <div
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#140F12] p-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{rule.name}</span>
                    <span className="font-mono text-[11px] text-[#E7C796] tabular-nums">
                      · {rule.runs} exécutions
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9B8992] mt-0.5">{rule.action}</p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rule.active}
                    onChange={async (e) => {
                      const res = await updateCallCenterAutoRuleApi(rule.id, {
                        active: e.target.checked,
                      });
                      setAutomations(res.automations);
                    }}
                    className="accent-[#E11D64]"
                  />
                  <span className={rule.active ? 'text-emerald-400 font-semibold' : 'text-[#8F7D86]'}>
                    {rule.active ? 'Active' : 'Pause'}
                  </span>
                </label>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
