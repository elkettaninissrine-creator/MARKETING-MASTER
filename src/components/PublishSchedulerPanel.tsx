import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Plus,
  Power,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  autoPlanAndScheduleApi,
  CampaignObjectiveId,
  createScheduledPublicationApi,
  deleteScheduledPublicationApi,
  fetchPublishSchedule,
  FreeProviderId,
  PublishFrequency,
  PublishPlatformId,
  PublishScheduleMode,
  publishScheduledNowApi,
  ScheduledPublication,
  updateScheduledPublicationApi,
} from '../services/studioApi';
import { AdLanguage, CampaignProject } from '../types/campaign';

interface PublishSchedulerPanelProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  defaultCaption: string;
  defaultHeadline: string;
  defaultHashtags: string;
  refreshTrigger?: number;
}

interface PlacementOption {
  id: string;
  label: string;
  ratio: string;
}

interface PlatformCatalogItem {
  id: PublishPlatformId;
  label: string;
  short: string;
  placements: PlacementOption[];
  defaultPlacements: string[];
}

const PLATFORM_CATALOG: PlatformCatalogItem[] = [
  {
    id: 'facebook',
    label: 'Facebook',
    short: 'FB',
    defaultPlacements: ['reel', 'story', 'pub'],
    placements: [
      { id: 'reel', label: 'Reel', ratio: '9:16' },
      { id: 'story', label: 'Story', ratio: '9:16' },
      { id: 'pub', label: 'Pub / Ads', ratio: '4:5 / 9:16' },
      { id: 'feed', label: 'Post Feed', ratio: '1:1' },
      { id: 'carousel', label: 'Carrousel', ratio: '1:1' },
    ],
  },
  {
    id: 'instagram',
    label: 'Instagram',
    short: 'IG',
    defaultPlacements: ['reel', 'story'],
    placements: [
      { id: 'reel', label: 'Reel', ratio: '9:16' },
      { id: 'story', label: 'Story', ratio: '9:16' },
      { id: 'feed', label: 'Post Feed', ratio: '4:5' },
      { id: 'carousel', label: 'Carrousel', ratio: '4:5' },
      { id: 'pub', label: 'Instagram Ads', ratio: '9:16' },
    ],
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    short: 'TT',
    defaultPlacements: ['video', 'spark_ads'],
    placements: [
      { id: 'video', label: 'Vidéo TikTok', ratio: '9:16' },
      { id: 'story', label: 'Story TikTok', ratio: '9:16' },
      { id: 'photo_mode', label: 'Carrousel Photo', ratio: '9:16' },
      { id: 'spark_ads', label: 'Spark Ads / Pub', ratio: '9:16' },
    ],
  },
  {
    id: 'youtube',
    label: 'YouTube',
    short: 'YT',
    defaultPlacements: ['shorts'],
    placements: [
      { id: 'shorts', label: 'YouTube Shorts', ratio: '9:16' },
      { id: 'video_16_9', label: 'Vidéo 16:9', ratio: '16:9' },
      { id: 'community', label: 'Post Communauté', ratio: '1:1' },
      { id: 'pub', label: 'YouTube Ads', ratio: '16:9' },
    ],
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    short: 'WA',
    defaultPlacements: ['status', 'broadcast'],
    placements: [
      { id: 'status', label: 'Statut', ratio: '9:16' },
      { id: 'broadcast', label: 'Broadcast', ratio: '1:1' },
      { id: 'catalog', label: 'Catalogue Produit', ratio: '1:1' },
      { id: 'channel', label: 'Chaîne', ratio: '9:16' },
    ],
  },
  {
    id: 'snapchat',
    label: 'Snapchat',
    short: 'SC',
    defaultPlacements: ['spotlight', 'story'],
    placements: [
      { id: 'spotlight', label: 'Spotlight', ratio: '9:16' },
      { id: 'story', label: 'Story Publique', ratio: '9:16' },
      { id: 'pub', label: 'Snap Ads / Pub', ratio: '9:16' },
    ],
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    short: 'IN',
    defaultPlacements: ['video_post'],
    placements: [
      { id: 'video_post', label: 'Post Vidéo', ratio: '1:1 / 9:16' },
      { id: 'carousel_pdf', label: 'Carrousel PDF', ratio: '4:5' },
      { id: 'text_post', label: 'Post Texte', ratio: 'Texte' },
      { id: 'pub', label: 'LinkedIn Ads', ratio: '1:1' },
    ],
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    short: 'X',
    defaultPlacements: ['video_post'],
    placements: [
      { id: 'video_post', label: 'Post Vidéo', ratio: '16:9 / 9:16' },
      { id: 'thread', label: 'Thread Viral', ratio: 'Texte' },
      { id: 'pub', label: 'X Ads / Pub', ratio: '16:9' },
    ],
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    short: 'PIN',
    defaultPlacements: ['video_pin'],
    placements: [
      { id: 'video_pin', label: 'Épingle Vidéo', ratio: '9:16' },
      { id: 'idea_pin', label: 'Épingle Idée', ratio: '9:16' },
      { id: 'pub', label: 'Pinterest Ads', ratio: '2:3' },
    ],
  },
  {
    id: 'telegram',
    label: 'Telegram',
    short: 'TG',
    defaultPlacements: ['channel_post'],
    placements: [
      { id: 'channel_post', label: 'Canal Vidéo', ratio: '9:16' },
      { id: 'story', label: 'Story Telegram', ratio: '9:16' },
      { id: 'bot_broadcast', label: 'Broadcast Bot', ratio: '1:1' },
    ],
  },
];

const FREQUENCY_OPTIONS: Array<{ id: PublishFrequency; label: string }> = [
  { id: 'daily', label: 'Tous les jours (Auto)' },
  { id: 'every_6h', label: 'Toutes les 6 heures' },
  { id: 'every_12h', label: 'Toutes les 12 heures' },
  { id: '3x_week', label: '3 fois par semaine' },
  { id: 'weekly', label: 'Chaque semaine' },
];

const OBJECTIVE_OPTIONS: Array<{ id: CampaignObjectiveId; label: string }> = [
  { id: 'sales', label: 'Ventes & Conversions' },
  { id: 'awareness', label: 'Notoriété & Vues Virales' },
  { id: 'messages', label: 'Messages WhatsApp / DM' },
  { id: 'traffic', label: 'Trafic Site / Boutique' },
];

function defaultLocalDatetime(hoursAhead = 1): string {
  const d = new Date(Date.now() + hoursAhead * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getPlacementLabel(platform: PublishPlatformId, placementId: string): string {
  const cat = PLATFORM_CATALOG.find((c) => c.id === platform);
  const found = cat?.placements.find((p) => p.id === placementId);
  return found ? found.label : placementId;
}

function buildInitialPlacements(): Partial<Record<PublishPlatformId, string[]>> {
  const map: Partial<Record<PublishPlatformId, string[]>> = {};
  for (const item of PLATFORM_CATALOG) {
    map[item.id] = [...item.defaultPlacements];
  }
  return map;
}

export function PublishSchedulerPanel({
  project,
  selectedProvider,
  defaultCaption,
  defaultHeadline,
  defaultHashtags,
  refreshTrigger = 0,
}: PublishSchedulerPanelProps) {
  const [mode, setMode] = useState<'manual' | 'auto' | 'ai-autonomous'>('manual');
  const [publications, setPublications] = useState<ScheduledPublication[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [autoPlanning, setAutoPlanning] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Shared Form State
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState(project.brief.productName || '');
  const [platforms, setPlatforms] = useState<PublishPlatformId[]>([
    'facebook',
    'instagram',
    'tiktok',
    'youtube',
  ]);
  const [platformPlacements, setPlatformPlacements] = useState<
    Partial<Record<PublishPlatformId, string[]>>
  >(buildInitialPlacements);
  const [activeConfigPlatform, setActiveConfigPlatform] = useState<PublishPlatformId>('facebook');
  const [campaignObjective, setCampaignObjective] = useState<CampaignObjectiveId>('sales');
  const [autoGeneratePerPlacement, setAutoGeneratePerPlacement] = useState(true);
  const [publishFirstNow, setPublishFirstNow] = useState(false);
  const [scheduledAtLocal, setScheduledAtLocal] = useState(() => defaultLocalDatetime(1));
  const [frequency, setFrequency] = useState<PublishFrequency>('daily');
  const [language, setLanguage] = useState<AdLanguage>(project.language);
  const [headline, setHeadline] = useState(defaultHeadline);
  const [caption, setCaption] = useState(defaultCaption);
  const [hashtags, setHashtags] = useState(defaultHashtags);
  const [webhookUrl, setWebhookUrl] = useState('');

  useEffect(() => {
    if (!topic && project.brief.productName) setTopic(project.brief.productName);
  }, [project.brief.productName, topic]);

  const loadList = useCallback(async () => {
    try {
      const res = await fetchPublishSchedule();
      setPublications(res.publications);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur chargement planificateur.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList, refreshTrigger]);

  // Poll every 12s so automatic publications update live
  useEffect(() => {
    const timer = setInterval(() => void loadList(), 12000);
    return () => clearInterval(timer);
  }, [loadList]);

  // Clicking a platform button:
  // - If not selected: activates it AND opens its format/placement options right below
  // - If already selected & not focused: focuses its format/placement options
  // - If already selected & focused: deactivates it (keeping at least 1 platform)
  const handlePlatformClick = (id: PublishPlatformId) => {
    const isSelected = platforms.includes(id);
    if (!isSelected) {
      setPlatforms((prev) => [...prev, id]);
      setActiveConfigPlatform(id);
      setPlatformPlacements((prev) => {
        if (prev[id] && prev[id]!.length > 0) return prev;
        const cat = PLATFORM_CATALOG.find((c) => c.id === id);
        return { ...prev, [id]: cat ? [...cat.defaultPlacements] : ['post'] };
      });
    } else if (activeConfigPlatform !== id) {
      setActiveConfigPlatform(id);
    } else if (platforms.length > 1) {
      const remaining = platforms.filter((p) => p !== id);
      setPlatforms(remaining);
      setActiveConfigPlatform(remaining[0]);
    }
  };

  const togglePlacement = (platformId: PublishPlatformId, placementId: string) => {
    setPlatformPlacements((prev) => {
      const current = prev[platformId] || [];
      const exists = current.includes(placementId);
      const next = exists
        ? current.length > 1
          ? current.filter((x) => x !== placementId)
          : current
        : [...current, placementId];
      return { ...prev, [platformId]: next };
    });
  };

  const applyQuickPack = (pack: 'all' | 'reels_stories' | 'ads' | 'ecom') => {
    if (pack === 'all') {
      setPlatforms(PLATFORM_CATALOG.map((p) => p.id));
      setPlatformPlacements(buildInitialPlacements());
    } else if (pack === 'reels_stories') {
      setPlatforms(['facebook', 'instagram', 'tiktok', 'youtube', 'snapchat', 'whatsapp']);
      setPlatformPlacements((prev) => ({
        ...prev,
        facebook: ['reel', 'story'],
        instagram: ['reel', 'story'],
        tiktok: ['video', 'story'],
        youtube: ['shorts'],
        snapchat: ['spotlight', 'story'],
        whatsapp: ['status'],
      }));
      setActiveConfigPlatform('facebook');
    } else if (pack === 'ads') {
      setPlatforms(['facebook', 'instagram', 'tiktok', 'youtube', 'snapchat', 'linkedin']);
      setPlatformPlacements((prev) => ({
        ...prev,
        facebook: ['pub', 'reel'],
        instagram: ['pub', 'reel', 'story'],
        tiktok: ['spark_ads', 'video'],
        youtube: ['pub', 'shorts'],
        snapchat: ['pub'],
        linkedin: ['pub'],
      }));
      setActiveConfigPlatform('facebook');
    } else {
      setPlatforms(['facebook', 'instagram', 'tiktok', 'whatsapp', 'youtube']);
      setPlatformPlacements((prev) => ({
        ...prev,
        facebook: ['reel', 'story', 'pub'],
        instagram: ['reel', 'story', 'pub'],
        tiktok: ['video', 'spark_ads'],
        whatsapp: ['status', 'broadcast', 'catalog'],
        youtube: ['shorts'],
      }));
      setActiveConfigPlatform('facebook');
    }
  };

  const totalSelectedPlacements = platforms.reduce(
    (sum, p) => sum + (platformPlacements[p]?.length || 1),
    0
  );

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === 'ai-autonomous') {
      await handleFullAutonomousAiPlan();
      return;
    }

    if (mode === 'auto' && !topic.trim()) {
      setErrorMsg('Indiquez le produit ou sujet pour la publication automatique IA.');
      return;
    }

    setSubmitting(true);
    try {
      const isoDate = scheduledAtLocal ? new Date(scheduledAtLocal).toISOString() : new Date().toISOString();
      const filteredPlacements: Partial<Record<PublishPlatformId, string[]>> = {};
      for (const p of platforms) {
        filteredPlacements[p] = platformPlacements[p] || ['post'];
      }

      const scheduleMode: PublishScheduleMode = mode === 'auto' ? 'auto' : 'manual';
      const res = await createScheduledPublicationApi({
        mode: scheduleMode,
        title:
          title.trim() ||
          `${scheduleMode === 'auto' ? 'Auto-Pub' : 'Pub'} · ${topic.trim() || project.name || 'Campagne'}`,
        platforms,
        platformPlacements: filteredPlacements,
        campaignObjective,
        autoGeneratePerPlacement,
        scheduledAt: isoDate,
        frequency: scheduleMode === 'manual' ? 'once' : frequency,
        enabled: true,
        topic: topic.trim() || project.brief.productName || project.name,
        brandName: project.brief.brandName,
        heroPrice: project.brief.heroPrice,
        language,
        headline: scheduleMode === 'manual' ? headline : '',
        caption: scheduleMode === 'manual' ? caption : '',
        hashtags: scheduleMode === 'manual' ? hashtags : '',
        webhookUrl: webhookUrl.trim(),
      });
      setPublications((prev) => [res.publication, ...prev]);
      setTitle('');
      setSuccessMsg(
        scheduleMode === 'auto'
          ? `Planification auto activée (${platforms.length} plateformes · ${totalSelectedPlacements} formats).`
          : `Publication programmée (${platforms.length} plateformes · ${totalSelectedPlacements} formats).`
      );
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la programmation.');
    } finally {
      setSubmitting(false);
    }
  };

  // 100% Autonomous AI Auto-Pilot: App chooses platforms, formats (Reel/Story/Pub), times, copy & schedules automatically!
  const handleFullAutonomousAiPlan = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setAutoPlanning(true);
    try {
      const targetTopic =
        topic.trim() || project.brief.productName || project.name || 'Campagne Produit Viral';
      const res = await autoPlanAndScheduleApi({
        topic: targetTopic,
        brandName: project.brief.brandName,
        heroPrice: project.brief.heroPrice,
        language,
        objective: campaignObjective,
        frequency,
        webhookUrl: webhookUrl.trim(),
        publishFirstNow,
        provider: selectedProvider,
      });

      setPublications((prev) => [res.publication, ...prev]);
      // Reflect AI choices into form state so user sees what AI picked
      setPlatforms(res.publication.platforms);
      if (res.publication.platformPlacements) {
        setPlatformPlacements((prev) => ({ ...prev, ...res.publication.platformPlacements }));
        setActiveConfigPlatform(res.publication.platforms[0] || 'facebook');
      }
      setSuccessMsg(
        `Autopilote IA activé (${res.providerName}) : ${res.strategySummary}`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erreur lors de la planification autonome IA.'
      );
    } finally {
      setAutoPlanning(false);
    }
  };

  const handlePublishNow = async (id: string) => {
    setPublishingId(id);
    setErrorMsg(null);
    try {
      const res = await publishScheduledNowApi(id, selectedProvider);
      setPublications((prev) => prev.map((p) => (p.id === id ? res.publication : p)));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Échec de publication immédiate.');
    } finally {
      setPublishingId(null);
    }
  };

  const handleToggleEnabled = async (item: ScheduledPublication) => {
    try {
      const res = await updateScheduledPublicationApi(item.id, { enabled: !item.enabled });
      setPublications((prev) => prev.map((p) => (p.id === item.id ? res.publication : p)));
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteScheduledPublicationApi(id);
      setPublications((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // ignore
    }
  };

  const manualCount = publications.filter((p) => p.mode === 'manual').length;
  const autoCount = publications.filter((p) => p.mode === 'auto' && p.enabled).length;
  const activePlatformCatalog =
    PLATFORM_CATALOG.find((c) => c.id === activeConfigPlatform) || PLATFORM_CATALOG[0];

  return (
    <section className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1 tabular-nums">
            Planificateur Multi-Plateformes (10 Réseaux · Reels, Stories & Pubs) · {manualCount} manuelle(s) · {autoCount} auto active(s)
          </p>
          <h2 className="font-display text-2xl font-semibold text-white">
            Programmer vos publicités (Manuel, Automatique & 100 % Autonome IA)
          </h2>
        </div>

        {/* 3-Mode Switcher: Manual | Auto Recurring | 100% Autonomous AI */}
        <div className="inline-flex flex-wrap rounded-lg border border-white/10 bg-[#0D0B0E] p-1 gap-1">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'manual' ? 'bg-[#E11D64] text-white' : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Manuel</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('auto')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'auto' ? 'bg-[#E11D64] text-white' : 'text-[#A896A0] hover:text-white'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Auto Récurrent</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('ai-autonomous')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'ai-autonomous'
                ? 'bg-emerald-600 text-white'
                : 'text-[#E7C796] hover:text-white'
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            <span>100 % Autonome IA</span>
          </button>
        </div>
      </div>

      {/* 1-Click Autonomous Banner visible in all modes */}
      <div className="rounded-xl border border-[#E7C796]/30 bg-[#181216] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-white">
            Laisser l’application tout faire toute seule (Choix plateformes + Reels / Stories / Pubs + Horaires + Textes)
          </p>
          <p className="text-[11px] text-[#B7A6AF] mt-0.5">
            En 1 clic, l’IA sélectionne les meilleurs réseaux parmi les 10 plateformes, choisit les formats optimaux (Reel, Story, Pub Ads, Shorts, Statut), rédige une copie dédiée par placement et programme la diffusion automatique.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleFullAutonomousAiPlan()}
          disabled={autoPlanning}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
        >
          {autoPlanning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>L’IA planifie tout...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Tout Programmer Automatiquement (IA)</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Enhanced Scheduler Form */}
        <form
          onSubmit={handleScheduleSubmit}
          className="lg:col-span-7 rounded-xl bg-[#0D0B0E] border border-white/8 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">
              {mode === 'ai-autonomous'
                ? 'Mode 100 % Autonome — L’app décide et programme tout toute seule'
                : mode === 'auto'
                ? 'Nouvelle règle automatique récurrente (10 plateformes & formats)'
                : 'Nouvelle publication manuelle (10 plateformes · Reel / Story / Pub)'}
            </h3>
            <span className="text-[11px] font-mono text-[#E7C796] tabular-nums">
              {platforms.length} réseau(x) · {totalSelectedPlacements} format(s)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#C7B6BF] mb-1">Titre de la campagne</label>
              <input
                type="text"
                dir="auto"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  mode === 'ai-autonomous'
                    ? 'Optionnel — l’IA choisit le titre'
                    : 'Ex : Lancement Promo Vendredi'
                }
                className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#C7B6BF] mb-1">Produit / Sujet</label>
              <input
                type="text"
                dir="auto"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex : Parfum Oud, Abaya, Montre..."
                className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            </div>
          </div>

          {/* Objective + Quick Platform Presets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#C7B6BF] mb-1">Objectif de diffusion</label>
              <select
                value={campaignObjective}
                onChange={(e) => setCampaignObjective(e.target.value as CampaignObjectiveId)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {OBJECTIVE_OPTIONS.map((obj) => (
                  <option key={obj.id} value={obj.id} className="bg-[#140F12]">
                    {obj.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#C7B6BF] mb-1">Langue des publications</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as AdLanguage)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                <option value="french" className="bg-[#140F12]">Français</option>
                <option value="darija" className="bg-[#140F12]">الدارجة المغربية</option>
                <option value="bilingual" className="bg-[#140F12]">Darija + FR</option>
                <option value="english" className="bg-[#140F12]">English</option>
              </select>
            </div>
          </div>

          {/* ALL 10 PLATFORMS + INTERACTIVE FORMAT SUB-PICKER (REEL / STORY / PUB / FEED...) */}
          {mode !== 'ai-autonomous' && (
            <div className="space-y-3 rounded-xl border border-white/8 bg-[#140F12] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-white">
                  Toutes les plateformes ({platforms.length}/10) — Cliquez pour choisir Reel / Story / Pub :
                </label>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => applyQuickPack('all')}
                    className="rounded border border-white/12 bg-[#0D0B0E] px-2 py-1 text-[#E7C796] hover:border-[#E7C796] cursor-pointer"
                  >
                    Toutes (10)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickPack('reels_stories')}
                    className="rounded border border-white/12 bg-[#0D0B0E] px-2 py-1 text-[#D6C6CE] hover:text-white cursor-pointer"
                  >
                    Reels & Stories
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickPack('ads')}
                    className="rounded border border-white/12 bg-[#0D0B0E] px-2 py-1 text-[#D6C6CE] hover:text-white cursor-pointer"
                  >
                    Pubs / Ads
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickPack('ecom')}
                    className="rounded border border-white/12 bg-[#0D0B0E] px-2 py-1 text-[#D6C6CE] hover:text-white cursor-pointer"
                  >
                    Pack E-Com
                  </button>
                </div>
              </div>

              {/* 10 Platform Selector Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {PLATFORM_CATALOG.map((pl) => {
                  const isSelected = platforms.includes(pl.id);
                  const isFocused = activeConfigPlatform === pl.id && isSelected;
                  const count = platformPlacements[pl.id]?.length || 0;
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => handlePlatformClick(pl.id)}
                      className={`flex items-center justify-between gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        isFocused
                          ? 'border-[#E11D64] bg-[#E11D64] text-white'
                          : isSelected
                          ? 'border-[#E11D64]/65 bg-[#E11D64]/20 text-white hover:border-[#E11D64]'
                          : 'border-white/10 bg-[#0D0B0E] text-[#A896A0] hover:text-white hover:border-white/25'
                      }`}
                    >
                      <span className="truncate">{pl.label}</span>
                      {isSelected && (
                        <span className="text-[10px] font-mono tabular-nums opacity-90 shrink-0">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Sub-Options Panel for the Clicked Platform (e.g. Facebook -> Reel / Story / Pub / Feed / Carrousel) */}
              {platforms.includes(activePlatformCatalog.id) && (
                <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Layers className="h-3.5 w-3.5 text-[#E7C796]" />
                      <span className="font-semibold text-white">
                        Formats pour {activePlatformCatalog.label} :
                      </span>
                      <span className="text-[11px] text-[#9B8992]">
                        Choisissez 1 ou plusieurs placements
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPlatformPlacements((prev) => ({
                          ...prev,
                          [activePlatformCatalog.id]: activePlatformCatalog.placements.map((p) => p.id),
                        }))
                      }
                      className="text-[11px] font-semibold text-[#E7C796] hover:underline cursor-pointer"
                    >
                      Tout cocher sur {activePlatformCatalog.label}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {activePlatformCatalog.placements.map((opt) => {
                      const active = (platformPlacements[activePlatformCatalog.id] || []).includes(
                        opt.id
                      );
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => togglePlacement(activePlatformCatalog.id, opt.id)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#E7C796] bg-[#E7C796]/15 text-white'
                              : 'border-white/10 bg-[#140F12] text-[#A896A0] hover:text-white'
                          }`}
                        >
                          {active && <Check className="h-3 w-3 text-[#E7C796]" />}
                          <span>{opt.label}</span>
                          <span className="text-[10px] font-mono text-[#9B8992]">{opt.ratio}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Active Platforms + Placements Summary */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#B7A6AF] pt-0.5">
                {platforms.map((pl) => {
                  const cat = PLATFORM_CATALOG.find((c) => c.id === pl);
                  const chosen = (platformPlacements[pl] || []).map((id) =>
                    getPlacementLabel(pl, id)
                  );
                  return (
                    <button
                      key={pl}
                      type="button"
                      onClick={() => setActiveConfigPlatform(pl)}
                      className="text-left hover:text-white cursor-pointer"
                    >
                      <strong className="text-white">{cat?.label || pl}</strong> :{' '}
                      <span className="text-[#E7C796]">{chosen.join(' · ')}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Timing & Frequency */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mode !== 'ai-autonomous' && (
              <div>
                <label className="block text-xs text-[#C7B6BF] mb-1">
                  {mode === 'manual' ? 'Date et heure de publication' : 'Première exécution'}
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAtLocal}
                  onChange={(e) => setScheduledAtLocal(e.target.value)}
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            )}

            {mode !== 'manual' && (
              <div className={mode === 'ai-autonomous' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs text-[#C7B6BF] mb-1">Fréquence automatique</label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as PublishFrequency)}
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                >
                  {FREQUENCY_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id} className="bg-[#140F12]">
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Automation Checkboxes */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#D6C6CE]">
            {mode !== 'ai-autonomous' ? (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoGeneratePerPlacement}
                  onChange={(e) => setAutoGeneratePerPlacement(e.target.checked)}
                  className="accent-[#E11D64]"
                />
                <span>Adapter automatiquement le texte IA pour chaque format (Reel vs Story vs Pub)</span>
              </label>
            ) : (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={publishFirstNow}
                  onChange={(e) => setPublishFirstNow(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Publier & archiver la 1re vague immédiatement dès l’activation</span>
              </label>
            )}
          </div>

          {mode === 'manual' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#C7B6BF] mb-1">Texte / Légende principale</label>
                <textarea
                  rows={2}
                  dir="auto"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Collez ou personnalisez votre texte publicitaire (laissez vide pour génération IA auto)..."
                  className="w-full rounded-lg border border-white/12 bg-[#140F12] p-2.5 text-xs text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#C7B6BF] mb-1">Titre / Accroche</label>
                  <input
                    type="text"
                    dir="auto"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white font-arabic"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#C7B6BF] mb-1">Hashtags</label>
                  <input
                    type="text"
                    value={hashtags}
                    onChange={(e) => setHashtags(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs text-[#C7B6BF] mb-1">
              Webhook global de diffusion (optionnel : Make / Metricool / Zapier / n8n — en plus des réseaux connectés dans 7. API)
            </label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hook.eu2.make.com/..."
              className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
          {successMsg && <p className="text-xs text-emerald-400">{successMsg}</p>}

          <button
            type="submit"
            disabled={submitting || autoPlanning}
            className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer ${
              mode === 'ai-autonomous'
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-[#E11D64] hover:bg-[#C81757]'
            }`}
          >
            {submitting || autoPlanning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === 'ai-autonomous' ? (
              <Bot className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>
              {mode === 'ai-autonomous'
                ? 'Lancer l’Autopilote 100 % Autonome IA (Plateformes + Formats + Horaires)'
                : mode === 'auto'
                ? `Activer l’auto-publication (${platforms.length} réseaux · ${totalSelectedPlacements} formats)`
                : `Programmer (${platforms.length} réseaux · ${totalSelectedPlacements} formats)`}
            </span>
          </button>
        </form>

        {/* Right: Scheduled Publications Calendar Queue */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Calendrier & File de Publications ({publications.length})
            </h3>
            <button
              type="button"
              onClick={() => void loadList()}
              className="text-xs text-[#E7C796] hover:underline cursor-pointer"
            >
              Actualiser
            </button>
          </div>

          {loading ? (
            <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-8 text-center text-xs text-[#9B8992]">
              Chargement du planificateur...
            </div>
          ) : publications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/12 bg-[#0D0B0E] p-8 text-center text-xs text-[#9B8992] space-y-2">
              <p>
                Aucune publication programmée pour le moment. Choisissez vos plateformes + formats à gauche ou cliquez sur <strong>Tout Programmer Automatiquement (IA)</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
              {publications.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-white/8 bg-[#0D0B0E] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9B8992]">
                        <span
                          className={
                            item.autoPlannedByAi
                              ? 'text-emerald-400 font-semibold'
                              : item.mode === 'auto'
                              ? 'text-[#E7C796] font-semibold'
                              : 'text-sky-300 font-semibold'
                          }
                        >
                          {item.autoPlannedByAi
                            ? 'AUTOPILOTE IA'
                            : item.mode === 'auto'
                            ? 'AUTO'
                            : 'MANUEL'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {new Date(item.scheduledAt).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {item.mode === 'auto' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.frequency}</span>
                          </>
                        )}
                      </div>
                      <p dir="auto" className="text-sm font-bold text-white truncate mt-0.5 font-arabic">
                        {item.title}
                      </p>
                      <div className="mt-1 space-y-0.5 text-[11px] text-[#A896A0]">
                        {item.platforms.map((pl) => {
                          const cat = PLATFORM_CATALOG.find((c) => c.id === pl);
                          const formats = (item.platformPlacements?.[pl] || []).map((f) =>
                            getPlacementLabel(pl, f)
                          );
                          return (
                            <p key={pl} className="truncate">
                              <span className="text-white font-medium">{cat?.label || pl}</span>
                              {formats.length > 0 && (
                                <span className="text-[#E7C796]"> · {formats.join(', ')}</span>
                              )}
                            </p>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleEnabled(item)}
                        title={item.enabled ? 'Mettre en pause' : 'Réactiver'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-md border cursor-pointer ${
                          item.enabled
                            ? 'border-emerald-400/40 text-emerald-400 bg-emerald-500/10'
                            : 'border-white/10 text-[#8F7D86]'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handlePublishNow(item.id)}
                        disabled={publishingId === item.id}
                        title="Publier & exporter maintenant"
                        className="inline-flex h-8 items-center gap-1 rounded-md bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
                      >
                        {publishingId === item.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Send className="h-3 w-3" />
                        )}
                        <span>Publier</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        title="Supprimer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#9B8992] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {item.aiStrategyNote && (
                    <p className="text-[11px] text-emerald-300/90 border-t border-white/6 pt-2">
                      {item.aiStrategyNote}
                    </p>
                  )}

                  {item.caption && (
                    <p dir="auto" className="text-xs text-[#D6C6CE] line-clamp-2 font-arabic">
                      {item.caption}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/6 pt-2 text-[11px] text-[#9B8992]">
                    <span className="inline-flex items-center gap-1">
                      {item.status === 'published' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : item.status === 'publishing' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-[#E7C796]" />
                      )}
                      <span className="tabular-nums">
                        Statut : <strong className="text-white">{item.status}</strong> · {item.publishCount} diffusion(s)
                      </span>
                    </span>
                    {item.exportFileUrl && (
                      <a
                        href={item.exportFileUrl}
                        download
                        className="text-[#E7C796] underline hover:text-white"
                      >
                        Export 06_exports/
                      </a>
                    )}
                    {item.lastError && <span className="text-rose-400">{item.lastError}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
