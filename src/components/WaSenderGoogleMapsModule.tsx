import React, { useEffect, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
} from '@vis.gl/react-google-maps';
import {
  Bot,
  CheckSquare,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Film,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  Mic,
  Phone,
  Play,
  RefreshCw,
  Search,
  Send,
  Share2,
  Sparkles,
  Square,
  Star,
  Upload,
  Users,
  Wrench,
} from 'lucide-react';
import { ProductBrief } from '../types/campaign';
import {
  WaSenderMapsState,
  GoogleMapsPlaceLead,
  WaWorkspaceMediaItem,
  fetchWaSenderMapsStateApi,
  fetchWorkspaceMediaForWaApi,
  searchGoogleMapsPlacesB2BApi,
  prospectWebSocialB2B2CApi,
  runWaSenderToolApi,
  runWaOmnichannelAgentApi,
  generateWaSenderAiPitchApi,
  launchWaSenderBulkCampaignApi,
  saveWorkspaceBase64File,
} from '../services/studioApi';

interface WaSenderGoogleMapsModuleProps {
  brief: ProductBrief;
  onStatus?: (msg: string) => void;
}

interface WaToolDefinition {
  id: string;
  name: string;
  category: 'Extraction' | 'Validation & Contacts' | 'Groupes WhatsApp' | 'Automation & Anti-Ban';
  description: string;
  needsUrl?: boolean;
  inputPlaceholder: string;
}

const WASENDER_17_TOOLS: WaToolDefinition[] = [
  {
    id: 'group-members',
    name: '1. Get Group Members',
    category: 'Groupes WhatsApp',
    description: 'Extrait et structure les membres d’un export de groupe WhatsApp.',
    inputPlaceholder: 'Collez ici les lignes ou numéros extraits du groupe...',
  },
  {
    id: 'wa-warmer',
    name: '2. WhatsApp Warmer (Anti-Ban)',
    category: 'Automation & Anti-Ban',
    description: 'Active la montée en charge progressive 14 jours + délais aléatoires.',
    inputPlaceholder: 'Optionnel : note de session ou numéro émetteur...',
  },
  {
    id: 'group-finder',
    name: '3. WhatsApp Group Finder',
    category: 'Extraction',
    description: 'Génère des dorks Google ciblés + scripts d’approche pour groupes B2B/B2C.',
    inputPlaceholder: 'Niche / ville (ex: E-commerce Maroc, Immobilier Casablanca)...',
  },
  {
    id: 'auto-responder-bot',
    name: '4. WA Auto Responder Bot 24/7',
    category: 'Automation & Anti-Ban',
    description: 'Teste et génère des réponses IA automatiques avec média démo.',
    inputPlaceholder: 'Simulez un message client entrant (ex: Bonjour, quel est le prix ?)...',
  },
  {
    id: 'contact-list-grabber',
    name: '5. Grab Contact List',
    category: 'Validation & Contacts',
    description: 'Nettoie et dédoublonne une liste brute de contacts WhatsApp.',
    inputPlaceholder: 'Collez vos contacts bruts (noms, numéros)...',
  },
  {
    id: 'google-map-extractor',
    name: '6. Google Map Data Extractor',
    category: 'Extraction',
    description: 'Lance une extraction directe via Places API New + Sync CRM.',
    inputPlaceholder: 'Requête Google Maps (ex: Hôtels à Marrakech)...',
  },
  {
    id: 'auto-group-joiner',
    name: '7. Auto Group Joiner',
    category: 'Groupes WhatsApp',
    description: 'Prépare la file sécurisée d’adhésion à vos liens chat.whatsapp.com.',
    inputPlaceholder: 'Collez les liens https://chat.whatsapp.com/... (1 par ligne)...',
  },
  {
    id: 'number-filter',
    name: '8. WhatsApp Number Filter',
    category: 'Validation & Contacts',
    description: 'Normalise et filtre vos numéros au format international E.164.',
    inputPlaceholder: '+212600112233, 0661223344, +33612345678 (ou vide pour traiter les leads extraits)',
  },
  {
    id: 'grab-active-members',
    name: '9. Grab Active Group Members',
    category: 'Groupes WhatsApp',
    description: 'Isole les membres les plus actifs d’un historique de discussion.',
    inputPlaceholder: 'Collez un extrait de chat de groupe WhatsApp...',
  },
  {
    id: 'chat-list-grabber',
    name: '10. Grab Chat List',
    category: 'Validation & Contacts',
    description: 'Classe vos conversations récentes pour relance J+1 / J+3.',
    inputPlaceholder: 'Collez vos fils de discussion ou noms de clients...',
  },
  {
    id: 'bulk-add-group',
    name: '11. Bulk Add Group Members',
    category: 'Groupes WhatsApp',
    description: 'Prépare des lots d’invitation sécurisés sans déclencher de blocage.',
    inputPlaceholder: 'Liste des numéros à inviter dans votre communauté VIP...',
  },
  {
    id: 'group-generator',
    name: '12. Group Generator',
    category: 'Groupes WhatsApp',
    description: 'Génère nom, description, règles et message d’accueil pour communauté B2B/B2C.',
    inputPlaceholder: 'Thème de votre nouveau groupe (ex: Club Investisseurs Casablanca)...',
  },
  {
    id: 'website-extractor',
    name: '13. Website Email & Mobile Extractor',
    category: 'Extraction',
    description: 'Analyse réellement le HTML de sites web pour extraire emails, tél & liens WhatsApp.',
    needsUrl: true,
    inputPlaceholder: 'Laissez vide pour scanner les sites des leads Maps, ou entrez une URL ci-dessus.',
  },
  {
    id: 'contacts-csv',
    name: '14. Google Contacts CSV Generator',
    category: 'Validation & Contacts',
    description: 'Exporte tous vos prospects B2B & B2C au format .CSV Google Contacts.',
    inputPlaceholder: 'Prêt à exporter tous les leads Maps + Web/Social en .CSV...',
  },
  {
    id: 'poll-sender',
    name: '15. Bulk Send Polls',
    category: 'Automation & Anti-Ban',
    description: 'Crée des sondages WhatsApp interactifs à fort taux d’engagement.',
    inputPlaceholder: 'Question de sondage + 3 options pour vos prospects...',
  },
  {
    id: 'grab-group-links',
    name: '16. Grab Group Links',
    category: 'Extraction',
    description: 'Détecte les liens chat.whatsapp.com depuis le Web & réseaux sociaux.',
    inputPlaceholder: 'Secteur d’activité ou mot-clé cible...',
  },
  {
    id: 'media-bulk-dispatcher',
    name: '17. Multi-Media Video/Audio/Img Bulk',
    category: 'Automation & Anti-Ban',
    description: 'Vérifie vos pièces jointes Vidéo, Audio & Image prêtes pour le Bulk.',
    inputPlaceholder: 'Message d’accompagnement des médias...',
  },
];

const SOCIAL_NETWORKS_LIST = ['Web Search', 'Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'YouTube'];

export const WaSenderGoogleMapsModule: React.FC<WaSenderGoogleMapsModuleProps> = ({
  brief,
  onStatus,
}) => {
  const [state, setState] = useState<WaSenderMapsState | null>(null);
  const [loading, setLoading] = useState(true);

  // Target Segment & Source Mode
  const [segment, setSegment] = useState<'B2B' | 'B2C' | 'MIXED'>('MIXED');
  const [prospectSourceTab, setProspectSourceTab] = useState<'maps' | 'web_social'>('maps');
  const [searchQuery, setSearchQuery] = useState(
    'Cliniques esthétiques et salons de beauté à Casablanca'
  );
  const [socialCity, setSocialCity] = useState(brief.cityOrZone || 'Casablanca');
  const [selectedNetworks, setSelectedNetworks] = useState<string[]>([
    'Web Search',
    'Instagram',
    'TikTok',
    'Facebook',
    'LinkedIn',
  ]);
  const [minRating, setMinRating] = useState<number>(0);
  const [openNow, setOpenNow] = useState<boolean>(false);
  const [syncToCrm, setSyncToCrm] = useState<boolean>(true);
  const [searchingMaps, setSearchingMaps] = useState(false);
  const [searchingWebSocial, setSearchingWebSocial] = useState(false);

  // Map state
  const [activePlaceId, setActivePlaceId] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: 33.5731,
    lng: -7.5898,
  });

  // Selection states (Maps + Social/Web)
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [selectedSocialIds, setSelectedSocialIds] = useState<Record<string, boolean>>({});
  const [generatingPitchId, setGeneratingPitchId] = useState<string | null>(null);

  // Workspace Media Attachments for WA Bulk
  const [workspaceMedia, setWorkspaceMedia] = useState<WaWorkspaceMediaItem[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [mediaCaption, setMediaCaption] = useState(
    `Démo Vidéo 9:16 + Audio ${brief.productName || 'HEYDERN'}`
  );
  const [uploadingMediaKind, setUploadingMediaKind] = useState<'video' | 'audio' | 'image' | null>(
    null
  );

  // Bulk Campaign state
  const [campaignName, setCampaignName] = useState(
    `WA Sender Prospection B2B/B2C · ${brief.productName || 'Offre Vidéo 9:16'}`
  );
  const [templateText, setTemplateText] = useState(
    'Bonjour *{{business_name}}* 👋\nJ’ai découvert votre profil/établissement ({{rating}}⭐ à {{address}}).\nNous avons conçu une vidéo Reels/TikTok 9:16 + note vocale sur mesure pour multiplier vos clients sur WhatsApp.\nSouhaitez-vous recevoir la démo ?'
  );
  const [language, setLanguage] = useState<'fr' | 'darija' | 'bilingual' | 'en'>('fr');
  const [minDelaySec, setMinDelaySec] = useState(8);
  const [maxDelaySec, setMaxDelaySec] = useState(18);
  const [launchingBulk, setLaunchingBulk] = useState(false);
  const [lastExcelFile, setLastExcelFile] = useState('');

  // 17 Tools Workbench State
  const [activeTool, setActiveTool] = useState<WaToolDefinition>(WASENDER_17_TOOLS[7]); // Number Filter default
  const [toolInputText, setToolInputText] = useState('');
  const [toolTargetUrl, setToolTargetUrl] = useState('');
  const [runningTool, setRunningTool] = useState(false);
  const [toolResult, setToolResult] = useState<{
    summary: string;
    outputLines: string[];
    downloadFile?: string;
    csvContent?: string;
  } | null>(null);

  // Autonomous Omnichannel Agent Runner
  const [agentGoal, setAgentGoal] = useState(
    'Trouver 20 prospects B2B et B2C qualifiés via Maps, Web Search & Instagram/TikTok, filtrer les numéros et envoyer la vidéo 9:16 + audio par WhatsApp.'
  );
  const [runningAgent, setRunningAgent] = useState(false);
  const [agentPlanMarkdown, setAgentPlanMarkdown] = useState('');
  const [agentProviderName, setAgentProviderName] = useState('');

  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchWaSenderMapsStateApi(), fetchWorkspaceMediaForWaApi().catch(() => ({ media: [] }))])
      .then(([res, mediaRes]) => {
        if (!mounted) return;
        setState(res.state);
        setWorkspaceMedia(mediaRes.media || []);
        if (res.state.targetSegment) setSegment(res.state.targetSegment);
        if (res.state.lastSearchQuery) setSearchQuery(res.state.lastSearchQuery);
        if (res.state.mediaAttachments) {
          setVideoUrl(res.state.mediaAttachments.videoUrl || '');
          setAudioUrl(res.state.mediaAttachments.audioUrl || '');
          setImageUrl(res.state.mediaAttachments.imageUrl || '');
          if (res.state.mediaAttachments.mediaCaption) {
            setMediaCaption(res.state.mediaAttachments.mediaCaption);
          }
        }
        if (res.state.leads && res.state.leads.length > 0) {
          const first = res.state.leads[0];
          if (first.location?.lat && first.location?.lng) {
            setMapCenter({ lat: first.location.lat, lng: first.location.lng });
          }
          const initSelected: Record<string, boolean> = {};
          for (const lead of res.state.leads) initSelected[lead.placeId] = true;
          setSelectedIds(initSelected);
        }
        if (res.state.socialLeads && res.state.socialLeads.length > 0) {
          const initSoc: Record<string, boolean> = {};
          for (const s of res.state.socialLeads) initSoc[s.id] = true;
          setSelectedSocialIds(initSoc);
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSearchGoogleMaps = async (customQuery?: string) => {
    const q = (customQuery ?? searchQuery).trim();
    if (!q) return;
    setSearchingMaps(true);
    try {
      const res = await searchGoogleMapsPlacesB2BApi({
        textQuery: q,
        minRating: minRating > 0 ? minRating : undefined,
        openNow,
        syncToCrm,
        targetSegment: segment,
      });
      setState(res.state);
      if (res.places.length > 0) {
        const first = res.places[0];
        setMapCenter({ lat: first.location.lat, lng: first.location.lng });
        setActivePlaceId(first.placeId);
        const nextSel: Record<string, boolean> = { ...selectedIds };
        for (const p of res.places) nextSel[p.placeId] = true;
        setSelectedIds(nextSel);
      }
      onStatus?.(
        `📍 ${res.foundCount} établissements extraits via Google Maps (${segment})${
          res.syncedCrmCount > 0 ? ` · ${res.syncedCrmCount} ajoutés au CRM` : ''
        }`
      );
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur recherche Google Maps Places API');
    } finally {
      setSearchingMaps(false);
    }
  };

  const handleSearchWebSocial = async (customQuery?: string) => {
    const q = (customQuery ?? searchQuery).trim();
    if (!q) return;
    setSearchingWebSocial(true);
    try {
      const res = await prospectWebSocialB2B2CApi({
        query: q,
        segment,
        city: socialCity,
        networks: selectedNetworks.length > 0 ? selectedNetworks : ['Web Search'],
        syncToCrm,
      });
      setState(res.state);
      const nextSoc: Record<string, boolean> = { ...selectedSocialIds };
      for (const s of res.socialLeads) nextSoc[s.id] = true;
      setSelectedSocialIds(nextSoc);
      onStatus?.(
        `🌐 ${res.foundCount} prospects ${segment} extraits (Web Search & Réseaux)${
          res.syncedCrmCount > 0 ? ` · ${res.syncedCrmCount} ajoutés au CRM` : ''
        }`
      );
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur prospection Web Search & Réseaux');
    } finally {
      setSearchingWebSocial(false);
    }
  };

  const handleUploadLocalMedia = async (
    kind: 'video' | 'audio' | 'image',
    file: File | undefined
  ) => {
    if (!file) return;
    setUploadingMediaKind(kind);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Lecture fichier impossible'));
        reader.readAsDataURL(file);
      });
      const folder = kind === 'video' ? '02_videos' : kind === 'audio' ? '05_audio' : '01_images';
      const saved = await saveWorkspaceBase64File({
        folder,
        filename: `wa_bulk_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
        base64Data: base64,
      });
      const url = `/studio-workspace/${folder}/${encodeURIComponent(saved.file.name)}`;
      if (kind === 'video') setVideoUrl(url);
      if (kind === 'audio') setAudioUrl(url);
      if (kind === 'image') setImageUrl(url);
      const refreshed = await fetchWorkspaceMediaForWaApi().catch(() => ({ media: workspaceMedia }));
      setWorkspaceMedia(refreshed.media);
      onStatus?.(`✅ Média ${kind.toUpperCase()} enregistré dans ${folder}/ et prêt pour WA Bulk`);
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur import média');
    } finally {
      setUploadingMediaKind(null);
    }
  };

  const handleGenerateAiPitch = async (lead: GoogleMapsPlaceLead) => {
    setGeneratingPitchId(lead.placeId);
    try {
      const res = await generateWaSenderAiPitchApi({
        placeId: lead.placeId,
        businessName: lead.name,
        primaryType: lead.primaryType,
        address: lead.formattedAddress,
        rating: lead.rating,
        language,
        segment,
        customOffer: `${brief.productName || 'Production Vidéo 9:16'} — ${brief.heroOfferLabel || 'Offre VIP'}`,
      });
      setState(res.state);
      onStatus?.(`✨ Pitch WhatsApp ${segment} généré pour ${lead.name}`);
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur pitch WhatsApp IA');
    } finally {
      setGeneratingPitchId(null);
    }
  };

  const handleLaunchBulkWaSender = async () => {
    if (!state) return;
    const chosenMapsIds = state.leads.filter((l) => selectedIds[l.placeId]).map((l) => l.placeId);
    const chosenSocIds = (state.socialLeads || [])
      .filter((s) => selectedSocialIds[s.id])
      .map((s) => s.id);
    if (chosenMapsIds.length === 0 && chosenSocIds.length === 0) {
      onStatus?.('Sélectionnez au moins un prospect Maps ou Web/Réseaux Sociaux.');
      return;
    }
    setLaunchingBulk(true);
    try {
      const res = await launchWaSenderBulkCampaignApi({
        campaignName,
        templateText,
        language,
        minDelaySec,
        maxDelaySec,
        selectedPlaceIds: chosenMapsIds,
        selectedSocialLeadIds: chosenSocIds,
        targetSegment: segment,
        mediaAttachments: { videoUrl, audioUrl, imageUrl, mediaCaption },
      });
      setState(res.state);
      setLastExcelFile(res.excelFile);
      onStatus?.(
        `🚀 Campagne WA Bulk lancée sur ${res.campaign.totalRecipients} prospects (${segment}) · ${res.excelFile}`
      );
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur campagne WA Sender Bulk');
    } finally {
      setLaunchingBulk(false);
    }
  };

  const handleRunWaTool = async (toolOverride?: WaToolDefinition) => {
    const tool = toolOverride || activeTool;
    if (tool.id === 'google-map-extractor') {
      setProspectSourceTab('maps');
      await handleSearchGoogleMaps(toolInputText.trim() || undefined);
      return;
    }
    setRunningTool(true);
    try {
      const res = await runWaSenderToolApi({
        toolId: tool.id,
        toolName: tool.name,
        inputText: toolInputText,
        targetUrl: toolTargetUrl,
        segment,
      });
      setState(res.state);
      setToolResult({
        summary: res.summary,
        outputLines: res.outputLines,
        downloadFile: res.downloadFile,
        csvContent: res.csvContent,
      });
      onStatus?.(`⚙️ ${res.summary}`);
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur exécution outil WA Sender');
    } finally {
      setRunningTool(false);
    }
  };

  const handleDownloadCsv = (csvText: string, filename = 'google_contacts_heydern.csv') => {
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunOmnichannelAgent = async () => {
    setRunningAgent(true);
    try {
      const res = await runWaOmnichannelAgentApi({
        goal: agentGoal,
        segment,
        niche: searchQuery,
        city: socialCity,
        mediaAttachments: { videoUrl, audioUrl, imageUrl, mediaCaption },
      });
      setState(res.state);
      setAgentPlanMarkdown(res.planMarkdown);
      setAgentProviderName(res.providerName);
      onStatus?.(`🤖 Agent Prospection Omnicanal (${res.providerName}) terminé`);
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur Agent Omnicanal');
    } finally {
      setRunningAgent(false);
    }
  };

  if (loading || !state) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-8 text-center text-xs text-[#C8B9C1]">
        Chargement de WA Sender Pro &amp; Prospection B2B / B2C Omnicanale...
      </div>
    );
  }

  const activeLead = state.leads.find((l) => l.placeId === activePlaceId) || null;
  const selectedMapsCount = state.leads.filter((l) => selectedIds[l.placeId]).length;
  const socialLeads = state.socialLeads || [];
  const selectedSocCount = socialLeads.filter((s) => selectedSocialIds[s.id]).length;
  const totalSelectedCount = selectedMapsCount + selectedSocCount;

  const videoOptions = workspaceMedia.filter((m) => m.kind === 'video');
  const audioOptions = workspaceMedia.filter((m) => m.kind === 'audio');
  const imageOptions = workspaceMedia.filter((m) => m.kind === 'image');

  return (
    <div className="space-y-6">
      {/* Executive Omnichannel Header */}
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              WA Sender Pro (17 Outils) · Google Maps Places API · Gemini Web Search · Réseaux Sociaux B2B &amp; B2C
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Prospection &amp; Traitement Clients B2B / B2C · Bulk Vidéo, Audio &amp; Image
            </h2>
            <p className="text-xs text-[#A896A0]">
              Ciblez des entreprises (B2B) et des acheteurs particuliers (B2C) via Google Maps, Web Search &amp; Réseaux Sociaux, synchronisez dans le CRM et expédiez vos vidéos 9:16, audios et images en masse.
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0 border-l border-white/8 pl-6">
            <div>
              <div className="text-[11px] text-[#9B8992]">Maps + Web/Social</div>
              <div className="text-xl font-bold text-white tabular-nums">
                {state.leads.length} <span className="text-xs text-emerald-400">+ {socialLeads.length}</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#9B8992]">Cibles Bulk WA</div>
              <div className="text-xl font-bold text-amber-400 tabular-nums">{totalSelectedCount}</div>
            </div>
          </div>
        </div>

        {/* Segment Selector + Source Switcher */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#C8B9C1] mr-1">Cible :</span>
            {(
              [
                { id: 'B2B', label: 'B2B Entreprises & Agences' },
                { id: 'B2C', label: 'B2C Consommateurs & Particuliers' },
                { id: 'MIXED', label: 'B2B + B2C Omnicanal' },
              ] as const
            ).map((seg) => (
              <button
                key={seg.id}
                type="button"
                onClick={() => setSegment(seg.id)}
                className={`h-8 rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  segment === seg.id
                    ? 'bg-[#E11D64] text-white'
                    : 'border border-white/10 bg-[#0D0B0E] text-[#B7A6AF] hover:text-white'
                }`}
              >
                {seg.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D0B0E] p-1">
            <button
              type="button"
              onClick={() => setProspectSourceTab('maps')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                prospectSourceTab === 'maps'
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#B7A6AF] hover:text-white'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Google Maps Places</span>
            </button>
            <button
              type="button"
              onClick={() => setProspectSourceTab('web_social')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                prospectSourceTab === 'web_social'
                  ? 'bg-[#E11D64] text-white'
                  : 'text-[#B7A6AF] hover:text-white'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Web Search &amp; Réseaux Sociaux</span>
            </button>
          </div>
        </div>

        {/* Prospection Search Bar */}
        <div className="mt-4 space-y-3 rounded-lg border border-white/8 bg-[#0D0B0E] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#E7C796]">Préréglages :</span>
            {(segment === 'B2C'
              ? [
                  'Acheteurs parfum luxe et cosmétiques à Casablanca',
                  'Communautés fitness & nutrition Maroc Instagram',
                  'Passionnés immobilier & déco intérieure Marrakech',
                  'Parents cherchant soutien scolaire Rabat',
                ]
              : [
                  'Cliniques esthétiques et salons de beauté à Casablanca',
                  'Agences immobilières à Marrakech',
                  'Restaurants gastronomiques à Paris',
                  'Cabinets dentaires et médicaux à Rabat',
                ]
            ).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setSearchQuery(preset);
                  if (prospectSourceTab === 'maps') {
                    void handleSearchGoogleMaps(preset);
                  } else {
                    void handleSearchWebSocial(preset);
                  }
                }}
                className="rounded-md border border-white/10 bg-[#140F12] px-2.5 py-1 text-[11px] font-medium text-[#C8B9C1] hover:border-emerald-400 hover:text-white cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          {prospectSourceTab === 'web_social' && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-semibold text-[#9B8992]">Canaux Web/Sociaux :</span>
              {SOCIAL_NETWORKS_LIST.map((net) => {
                const active = selectedNetworks.includes(net);
                return (
                  <button
                    key={net}
                    type="button"
                    onClick={() =>
                      setSelectedNetworks((prev) =>
                        prev.includes(net) ? prev.filter((n) => n !== net) : [...prev, net]
                      )
                    }
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                      active
                        ? 'border border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                        : 'border border-white/10 bg-[#140F12] text-[#8F7D86]'
                    }`}
                  >
                    {net}
                  </button>
                );
              })}
              <input
                type="text"
                value={socialCity}
                onChange={(e) => setSocialCity(e.target.value)}
                placeholder="Ville / Pays"
                className="h-7 w-36 rounded-md border border-white/10 bg-[#140F12] px-2.5 text-[11px] text-white"
              />
            </div>
          )}

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-emerald-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  prospectSourceTab === 'maps'
                    ? 'Ex: Cliniques dentaires à Casablanca, Restaurants à Lyon...'
                    : 'Ex: Boutiques mode e-commerce, créateurs TikTok, clients B2C...'
                }
                className="w-full rounded-lg border border-white/12 bg-[#140F12] pl-10 pr-4 py-2.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {prospectSourceTab === 'maps' && (
                <>
                  <select
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="h-10 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs text-white"
                  >
                    <option value={0}>Toutes notes ⭐</option>
                    <option value={3.5}>Note ≥ 3.5 ⭐</option>
                    <option value={4.0}>Note ≥ 4.0 ⭐</option>
                    <option value={4.5}>Note ≥ 4.5 ⭐</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#C8B9C1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={openNow}
                      onChange={(e) => setOpenNow(e.target.checked)}
                    />
                    Ouvert
                  </label>
                </>
              )}

              <label className="inline-flex items-center gap-1.5 text-xs text-[#C8B9C1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToCrm}
                  onChange={(e) => setSyncToCrm(e.target.checked)}
                />
                Sync CRM
              </label>

              {prospectSourceTab === 'maps' ? (
                <button
                  type="button"
                  disabled={searchingMaps}
                  onClick={() => void handleSearchGoogleMaps()}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {searchingMaps ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MapPin className="h-4 w-4" />
                  )}
                  <span>{searchingMaps ? 'Extraction Maps...' : 'Extraire via Google Maps'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={searchingWebSocial}
                  onClick={() => void handleSearchWebSocial()}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {searchingWebSocial ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Share2 className="h-4 w-4" />
                  )}
                  <span>
                    {searchingWebSocial ? 'Recherche Web & Sociaux...' : `Prospecter ${segment} Web & Réseaux`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Map + Media Bulk Composer (Left) | Maps & Web/Social Leads (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Interactive Google Map + Multi-Media WA Sender Bulk Composer */}
        <div className="space-y-6 lg:col-span-5">
          {/* Interactive Google Map */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <MapPin className="h-4 w-4 text-emerald-400" />
                Carte Google Maps Platform (Places API New)
              </h3>
              <span className="text-[11px] text-[#9B8992] tabular-nums">
                {state.leads.length} pins
              </span>
            </div>

            <div className="h-[360px] w-full rounded-lg overflow-hidden border border-white/10 bg-[#0D0B0E]">
              {mapsApiKey ? (
                <APIProvider apiKey={mapsApiKey}>
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultZoom={12}
                    center={mapCenter}
                    onCenterChanged={(ev) => setMapCenter(ev.detail.center)}
                    gestureHandling="greedy"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    className="h-full w-full"
                  >
                    {state.leads.map((lead) => (
                      <AdvancedMarker
                        key={lead.placeId}
                        position={lead.location}
                        title={lead.name}
                        onClick={() => setActivePlaceId(lead.placeId)}
                      >
                        <Pin
                          background={selectedIds[lead.placeId] ? '#10b981' : '#64748b'}
                          borderColor="#052e16"
                          glyphColor="#022c22"
                        />
                      </AdvancedMarker>
                    ))}

                    {activeLead && (
                      <InfoWindow
                        position={activeLead.location}
                        onCloseClick={() => setActivePlaceId(null)}
                      >
                        <div className="p-1 text-slate-900 max-w-xs space-y-1">
                          <div className="font-bold text-xs">{activeLead.name}</div>
                          <div className="text-[11px] text-slate-600">{activeLead.formattedAddress}</div>
                          {activeLead.phone && (
                            <div className="text-[11px] font-semibold text-emerald-700">
                              📞 {activeLead.phone}
                            </div>
                          )}
                          <div className="text-[11px] text-amber-600 font-bold">
                            ⭐ {activeLead.rating} ({activeLead.userRatingCount} avis)
                          </div>
                        </div>
                      </InfoWindow>
                    )}
                  </GoogleMap>
                </APIProvider>
              ) : (
                <div className="flex h-full items-center justify-center p-6 text-center text-xs text-[#9B8992]">
                  Clé VITE_GOOGLE_MAPS_API_KEY provisionnée — lancez une recherche Maps pour afficher la carte interactive.
                </div>
              )}
            </div>
          </div>

          {/* WA Sender Pro Bulk Composer + Video / Audio / Image Attachments */}
          <div className="rounded-xl border border-emerald-500/30 bg-[#140F12] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-white/8 pb-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Send className="h-4 w-4 text-emerald-400" />
                WA Sender Bulk — Envoi Messages &amp; Médias
              </h3>
              <span className="text-[11px] font-semibold text-emerald-400">Anti-Ban Actif</span>
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#C8B9C1]">Nom de la Campagne Bulk</label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-[#9B8992]">Langue</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'fr' | 'darija' | 'bilingual' | 'en')}
                  className="mt-1 h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2 text-xs text-white"
                >
                  <option value="fr">Français</option>
                  <option value="darija">Darija</option>
                  <option value="bilingual">FR + Darija</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-[#9B8992]">Délai Min (s)</label>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={minDelaySec}
                  onChange={(e) => setMinDelaySec(Number(e.target.value) || 8)}
                  className="mt-1 h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-xs text-white tabular-nums"
                />
              </div>
              <div>
                <label className="text-[11px] text-[#9B8992]">Délai Max (s)</label>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={maxDelaySec}
                  onChange={(e) => setMaxDelaySec(Number(e.target.value) || 18)}
                  className="mt-1 h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 text-xs text-white tabular-nums"
                />
              </div>
            </div>

            {/* Multi-Media Attachments: Video, Audio, Image */}
            <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#E7C796]">
                  Médias Attachés au Message Bulk (Vidéo · Audio · Image)
                </span>
                <span className="text-[10px] text-[#9B8992]">Studio Workspace ou Upload PC</span>
              </div>

              {/* Video */}
              <div className="flex items-center gap-2">
                <Film className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <select
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="h-8 flex-1 rounded-md border border-white/10 bg-[#140F12] px-2 text-[11px] text-white truncate"
                >
                  <option value="">-- Aucune vidéo jointe --</option>
                  {videoOptions.map((v) => (
                    <option key={v.id} value={v.url}>
                      {v.folder}/{v.name}
                    </option>
                  ))}
                  {videoUrl && !videoOptions.some((v) => v.url === videoUrl) && (
                    <option value={videoUrl}>{videoUrl}</option>
                  )}
                </select>
                <label className="inline-flex h-8 items-center gap-1 rounded-md border border-white/12 bg-[#140F12] px-2 text-[11px] text-[#C8B9C1] hover:text-white cursor-pointer shrink-0">
                  <Upload className="h-3 w-3" />
                  <span>{uploadingMediaKind === 'video' ? '...' : 'Vidéo'}</span>
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => void handleUploadLocalMedia('video', e.target.files?.[0])}
                  />
                </label>
              </div>

              {/* Audio */}
              <div className="flex items-center gap-2">
                <Mic className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <select
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  className="h-8 flex-1 rounded-md border border-white/10 bg-[#140F12] px-2 text-[11px] text-white truncate"
                >
                  <option value="">-- Aucun audio / note vocale --</option>
                  {audioOptions.map((a) => (
                    <option key={a.id} value={a.url}>
                      {a.folder}/{a.name}
                    </option>
                  ))}
                  {audioUrl && !audioOptions.some((a) => a.url === audioUrl) && (
                    <option value={audioUrl}>{audioUrl}</option>
                  )}
                </select>
                <label className="inline-flex h-8 items-center gap-1 rounded-md border border-white/12 bg-[#140F12] px-2 text-[11px] text-[#C8B9C1] hover:text-white cursor-pointer shrink-0">
                  <Upload className="h-3 w-3" />
                  <span>{uploadingMediaKind === 'audio' ? '...' : 'Audio'}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => void handleUploadLocalMedia('audio', e.target.files?.[0])}
                  />
                </label>
              </div>

              {/* Image */}
              <div className="flex items-center gap-2">
                <ImageIcon className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <select
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="h-8 flex-1 rounded-md border border-white/10 bg-[#140F12] px-2 text-[11px] text-white truncate"
                >
                  <option value="">-- Aucune image / visuel produit --</option>
                  {imageOptions.map((img) => (
                    <option key={img.id} value={img.url}>
                      {img.folder}/{img.name}
                    </option>
                  ))}
                  {imageUrl && !imageOptions.some((img) => img.url === imageUrl) && (
                    <option value={imageUrl}>{imageUrl}</option>
                  )}
                </select>
                <label className="inline-flex h-8 items-center gap-1 rounded-md border border-white/12 bg-[#140F12] px-2 text-[11px] text-[#C8B9C1] hover:text-white cursor-pointer shrink-0">
                  <Upload className="h-3 w-3" />
                  <span>{uploadingMediaKind === 'image' ? '...' : 'Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleUploadLocalMedia('image', e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#C8B9C1]">
                Template WhatsApp ({'{{business_name}}'}, {'{{address}}'}, {'{{rating}}'}, {'{{category}}'})
              </label>
              <textarea
                rows={4}
                value={templateText}
                onChange={(e) => setTemplateText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/10 bg-[#0D0B0E] p-3 text-xs text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={launchingBulk}
              onClick={() => void handleLaunchBulkWaSender()}
              className="w-full h-11 rounded-lg bg-[#E11D64] px-5 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              {launchingBulk ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Envoi WA Sender Bulk...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>
                    Lancer Bulk WA ({totalSelectedCount} cibles · Médias + Excel)
                  </span>
                </>
              )}
            </button>

            {lastExcelFile && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300 flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 shrink-0" />
                <span>
                  Rapport sauvegardé : <code>{lastExcelFile}</code>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Maps Leads + Web/Social B2B/B2C Leads + Bulk History */}
        <div className="space-y-5 lg:col-span-7">
          {/* Google Maps Places Leads */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-400" />
                  Prospects Google Maps Places ({state.leads.length})
                </h3>
                <p className="text-[11px] text-[#9B8992]">
                  Générez un pitch IA personnalisé ou lancez la conversation WhatsApp avec médias en 1 clic.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, boolean> = {};
                    state.leads.forEach((l) => (next[l.placeId] = true));
                    setSelectedIds(next);
                  }}
                  className="rounded-md border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[11px] text-[#C8B9C1] hover:text-white cursor-pointer"
                >
                  Tout cocher
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds({})}
                  className="rounded-md border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[11px] text-[#C8B9C1] hover:text-white cursor-pointer"
                >
                  Décocher
                </button>
              </div>
            </div>

            {state.leads.length === 0 ? (
              <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-6 text-center space-y-2">
                <MapPin className="mx-auto h-6 w-6 text-emerald-400" />
                <div className="text-xs font-semibold text-white">
                  Aucun prospect Maps extrait pour cette requête
                </div>
                <p className="text-[11px] text-[#9B8992]">
                  Cliquez sur « Extraire via Google Maps » ci-dessus pour interroger Places API (New).
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {state.leads.map((lead) => {
                  const isChecked = Boolean(selectedIds[lead.placeId]);
                  const cleanPhone = (lead.phone || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
                  const messageToUse =
                    lead.aiPersonalizedPitch ||
                    templateText
                      .replace(/\{\{business_name\}\}/gi, lead.name)
                      .replace(/\{\{address\}\}/gi, lead.formattedAddress || '')
                      .replace(/\{\{rating\}\}/gi, String(lead.rating || '4.8'))
                      .replace(/\{\{category\}\}/gi, lead.primaryType || '');
                  const directWaUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageToUse)}`;

                  return (
                    <div
                      key={lead.placeId}
                      className={`rounded-lg border p-3.5 space-y-2.5 ${
                        isChecked
                          ? 'border-emerald-500/40 bg-[#0D0B0E]'
                          : 'border-white/8 bg-[#0D0B0E]/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedIds((prev) => ({ ...prev, [lead.placeId]: !prev[lead.placeId] }))
                            }
                            className="mt-0.5 text-emerald-400 cursor-pointer"
                          >
                            {isChecked ? (
                              <CheckSquare className="h-4 w-4" />
                            ) : (
                              <Square className="h-4 w-4 text-[#9B8992]" />
                            )}
                          </button>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePlaceId(lead.placeId);
                                  setMapCenter(lead.location);
                                }}
                                className="text-left text-xs font-bold text-white hover:text-emerald-400 cursor-pointer"
                              >
                                {lead.name}
                              </button>
                              <span className="text-[11px] text-[#9B8992]">{lead.primaryType}</span>
                              {lead.rating > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-400 tabular-nums">
                                  <Star className="h-3 w-3 fill-amber-400" />
                                  {lead.rating} ({lead.userRatingCount})
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#9B8992]">{lead.formattedAddress}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px]">
                              {lead.phone && (
                                <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-400">
                                  <Phone className="h-3 w-3" /> {lead.phone}
                                </span>
                              )}
                              {lead.websiteUri && (
                                <a
                                  href={lead.websiteUri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#C8B9C1] hover:text-white hover:underline"
                                >
                                  <Globe className="h-3 w-3" /> Site web
                                </a>
                              )}
                              {lead.googleMapsUri && (
                                <a
                                  href={lead.googleMapsUri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#E7C796] hover:underline"
                                >
                                  <ExternalLink className="h-3 w-3" /> Maps
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={generatingPitchId === lead.placeId}
                            onClick={() => void handleGenerateAiPitch(lead)}
                            className="h-7 rounded-md border border-[#E7C796]/40 bg-[#1B1418] px-2.5 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer flex items-center gap-1"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>{generatingPitchId === lead.placeId ? '...' : 'Pitch IA'}</span>
                          </button>

                          <a
                            href={directWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-7 rounded-md bg-emerald-500/20 border border-emerald-500/40 px-2.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30 flex items-center gap-1"
                          >
                            <Send className="h-3 w-3" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>

                      {lead.aiPersonalizedPitch && (
                        <div className="rounded-md border border-emerald-500/25 bg-[#140F12] p-2.5 text-[11px] text-[#C8B9C1] whitespace-pre-wrap">
                          {lead.aiPersonalizedPitch}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Web Search & Social Network B2B/B2C Leads */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Share2 className="h-4 w-4 text-[#E11D64]" />
                  Prospects Web Search &amp; Réseaux Sociaux ({socialLeads.length})
                </h3>
                <p className="text-[11px] text-[#9B8992]">
                  Cibles B2B &amp; B2C trouvées sur Google Search, Instagram, TikTok, Facebook, LinkedIn &amp; YouTube.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const allChecked = socialLeads.every((s) => selectedSocialIds[s.id]);
                  const next: Record<string, boolean> = {};
                  if (!allChecked) socialLeads.forEach((s) => (next[s.id] = true));
                  setSelectedSocialIds(next);
                }}
                className="rounded-md border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[11px] text-[#C8B9C1] hover:text-white cursor-pointer"
              >
                Tout basculer
              </button>
            </div>

            {socialLeads.length === 0 ? (
              <p className="text-xs text-[#9B8992]">
                Passez sur l’onglet « Web Search &amp; Réseaux Sociaux » ci-dessus pour extraire des prospects B2B/B2C depuis Google, Instagram, TikTok, Facebook et LinkedIn.
              </p>
            ) : (
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {socialLeads.map((s) => {
                  const checked = Boolean(selectedSocialIds[s.id]);
                  const cleanPhone = (s.phone || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
                  const waHref = cleanPhone
                    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(s.pitch || templateText)}`
                    : s.url || `https://wa.me/?text=${encodeURIComponent(s.pitch || templateText)}`;
                  return (
                    <div
                      key={s.id}
                      className={`rounded-lg border p-3 flex flex-wrap items-start justify-between gap-2 ${
                        checked ? 'border-[#E11D64]/45 bg-[#0D0B0E]' : 'border-white/8 bg-[#0D0B0E]/60'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedSocialIds((prev) => ({ ...prev, [s.id]: !prev[s.id] }))
                          }
                          className="mt-0.5 text-[#E11D64] cursor-pointer"
                        >
                          {checked ? (
                            <CheckSquare className="h-4 w-4" />
                          ) : (
                            <Square className="h-4 w-4 text-[#9B8992]" />
                          )}
                        </button>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-white">{s.name}</span>
                            <span className="text-[11px] font-semibold text-[#E7C796]">
                              {s.segment} · {s.source}
                            </span>
                            {s.handleOrDomain && (
                              <span className="text-[11px] text-[#9B8992]">{s.handleOrDomain}</span>
                            )}
                          </div>
                          {s.pitch && (
                            <p className="text-[11px] text-[#C8B9C1] line-clamp-2">{s.pitch}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-3 text-[11px]">
                            {s.phone && <span className="font-mono text-emerald-400">{s.phone}</span>}
                            {s.email && <span className="text-[#E7C796]">{s.email}</span>}
                            {s.url && (
                              <a
                                href={s.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#C8B9C1] hover:text-white hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" /> Source
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-7 rounded-md bg-emerald-500/20 border border-emerald-500/40 px-2.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30 inline-flex items-center gap-1 shrink-0"
                      >
                        <Send className="h-3 w-3" />
                        <span>Traiter</span>
                      </a>
                    </div>
                  );
                })}
              </div>
            )}

            {(state.webGroundingSources || []).length > 0 && (
              <div className="border-t border-white/8 pt-2.5">
                <p className="text-[11px] font-semibold text-[#9B8992] mb-1.5">
                  Sources Web Vérifiées (Google Search Grounding) :
                </p>
                <div className="flex flex-wrap gap-2">
                  {(state.webGroundingSources || []).slice(0, 8).map((src, i) => (
                    <a
                      key={`${src.uri}-${i}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0D0B0E] px-2 py-1 text-[10px] text-[#E7C796] hover:underline max-w-[220px] truncate"
                    >
                      <Globe className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{src.title}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION BAS : BOÎTE À OUTILS WA SENDER PRO (17 OUTILS COMPLETS & OPÉRATIONNELS) */}
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E7C796]">
              Suite Complète WaSender Pro Integrée
            </p>
            <h3 className="text-lg font-bold text-white flex items-center gap-2 mt-0.5">
              <Wrench className="h-4 w-4 text-emerald-400" />
              Les 17 Outils d’Extraction, Filtrage, Groupes &amp; Auto-Responder WhatsApp
            </h3>
          </div>
          <span className="text-xs text-[#9B8992] tabular-nums">
            {state.toolHistory?.length || 0} exécution(s) enregistrée(s)
          </span>
        </div>

        {/* 17 Tools Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {WASENDER_17_TOOLS.map((tool) => {
            const isSelected = activeTool.id === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setActiveTool(tool);
                  setToolResult(null);
                }}
                className={`rounded-lg border p-3 text-left transition-colors cursor-pointer space-y-1 ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-500/10'
                    : 'border-white/8 bg-[#0D0B0E] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{tool.name}</span>
                  <Play className={`h-3 w-3 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-[#8F7D86]'}`} />
                </div>
                <p className="text-[11px] text-[#9B8992] line-clamp-2">{tool.description}</p>
              </button>
            );
          })}
        </div>

        {/* Active Tool Execution Workbench */}
        <div className="rounded-lg border border-emerald-500/30 bg-[#0D0B0E] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold text-emerald-400">{activeTool.category}</span>
              <h4 className="text-sm font-bold text-white">{activeTool.name}</h4>
              <p className="text-xs text-[#9B8992]">{activeTool.description}</p>
            </div>
            <button
              type="button"
              disabled={runningTool}
              onClick={() => void handleRunWaTool()}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {runningTool ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              <span>{runningTool ? 'Traitement...' : `Exécuter ${activeTool.name}`}</span>
            </button>
          </div>

          {activeTool.needsUrl && (
            <input
              type="url"
              value={toolTargetUrl}
              onChange={(e) => setToolTargetUrl(e.target.value)}
              placeholder="URL cible à scanner (ex: https://monclient.ma) — optionnel si des fiches Maps ont un site"
              className="h-9 w-full rounded-md border border-white/12 bg-[#140F12] px-3 text-xs text-white"
            />
          )}

          <textarea
            rows={3}
            value={toolInputText}
            onChange={(e) => setToolInputText(e.target.value)}
            placeholder={activeTool.inputPlaceholder}
            className="w-full rounded-md border border-white/12 bg-[#140F12] p-3 text-xs text-white focus:border-emerald-400 focus:outline-none"
          />

          {toolResult && (
            <div className="rounded-lg border border-white/10 bg-[#140F12] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-400">{toolResult.summary}</span>
                {toolResult.csvContent && (
                  <button
                    type="button"
                    onClick={() => handleDownloadCsv(toolResult.csvContent!)}
                    className="inline-flex h-7 items-center gap-1 rounded-md bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>Télécharger Google Contacts .CSV</span>
                  </button>
                )}
              </div>
              <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap text-[11px] font-mono text-[#C8B9C1] leading-relaxed">
                {toolResult.outputLines.join('\n')}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* SECTION AGENT AUTONOME & STACK LLMs / SKILLS / AGENTS RECOMMANDÉS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Bot className="h-4 w-4 text-[#E11D64]" />
                Agent Autonome Prospection B2B / B2C &amp; Bulk Média
              </h3>
              <p className="text-[11px] text-[#9B8992]">
                Génère et prépare la séquence complète Maps + Web Search + Réseaux + Vidéo/Audio/Image.
              </p>
            </div>
            <button
              type="button"
              disabled={runningAgent}
              onClick={() => void handleRunOmnichannelAgent()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {runningAgent ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>{runningAgent ? 'Analyse Agent...' : 'Lancer Agent Omnicanal'}</span>
            </button>
          </div>

          <textarea
            rows={2}
            value={agentGoal}
            onChange={(e) => setAgentGoal(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-[#0D0B0E] p-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />

          {agentPlanMarkdown && (
            <div className="rounded-lg border border-white/10 bg-[#0D0B0E] p-3.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#E7C796]">
                Plan d’Exécution Agent ({agentProviderName})
              </div>
              <div className="max-h-64 overflow-y-auto whitespace-pre-wrap text-xs text-[#E6DCE0] leading-relaxed">
                {agentPlanMarkdown}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/8 pb-2.5">
            <Layers className="h-4 w-4 text-[#E7C796]" />
            LLMs, Skills &amp; Agents Intégrés &amp; Recommandés
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3">
              <div className="font-semibold text-emerald-400">LLMs Recommandés (Actifs dans FreeLLMAPI)</div>
              <p className="text-[11px] text-[#C8B9C1] mt-1 leading-relaxed">
                • <strong>Gemini 4 Hydrogen</strong> (Web Search Grounding en temps réel B2B/B2C) ·{' '}
                <strong>Groq Llama 3.3 70B</strong> (Pitch &amp; Auto-Responder ultra rapide) ·{' '}
                <strong>Ollama Qwen3:8b (E:\)</strong> (Spintax Bulk privé 100% local) ·{' '}
                <strong>DeepSeek / Mistral</strong> (Closing B2B structuré).
              </p>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3">
              <div className="font-semibold text-[#E7C796]">Skills Prospection &amp; Médias Activés</div>
              <p className="text-[11px] text-[#C8B9C1] mt-1 leading-relaxed">
                • <code>b2b-b2c-omnichannel-prospecting</code> ·{' '}
                <code>wa-bulk-multimedia-closer</code> ·{' '}
                <code>maps-web-contact-extractor</code> ·{' '}
                <code>wa-antiban-warmer-groups</code> (disponibles dans l’onglet <strong>Skills</strong>).
              </p>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3">
              <div className="font-semibold text-[#E11D64]">Agents Dédiés Provisionnés</div>
              <p className="text-[11px] text-[#C8B9C1] mt-1 leading-relaxed">
                • <strong>Agent Chasseur Omnicanal B2B &amp; B2C</strong> (Maps + Web + IG/TikTok/FB/LinkedIn) ·{' '}
                <strong>Agent Closer WA Bulk Multimédia &amp; Auto-Responder 24/7</strong> (onglet <strong>Agents</strong>).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
