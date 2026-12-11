import React, { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Film,
  Flame,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Music,
  Play,
  Plus,
  RefreshCw,
  Scissors,
  Sliders,
  Sparkles,
  Trash2,
  Tv,
  Upload,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { AdFormat, AdLanguage, AdPacing, CampaignProject, MediaVariant } from '../types/campaign';
import { executeAiChatCommand, generateAiVoiceover } from '../services/studioApi';

interface AiAutoDirectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: CampaignProject;
  onApplyToProject: (updatedProject: Partial<CampaignProject>, triggerExportNow?: boolean, openProEditor?: boolean) => void;
}

interface ImageInputItem {
  id: string;
  name: string;
  src: string;
  sizeKb?: number;
  isPrimaryHook?: boolean;
}

interface GeneratedScenePlan {
  sceneNumber: number;
  timeRange: string;
  type: 'hook' | 'showcase' | 'benefits' | 'offer' | 'cta';
  title: string;
  mediaLabel: string;
  spokenVoice: string;
  overlayText: string;
  effect: string;
}

export function AiAutoDirectorModal({
  isOpen,
  onClose,
  project,
  onApplyToProject,
}: AiAutoDirectorModalProps) {
  // 1. Inputs: Images, Video, Idea/Orders
  const [images, setImages] = useState<ImageInputItem[]>(() => {
    return (project.variants || []).map((v) => ({
      id: v.id,
      name: v.label || 'Image Produit',
      src: v.src,
      isPrimaryHook: v.id === project.heroVariantId,
    }));
  });

  const [videoSrc, setVideoSrc] = useState<string | null>(project.videoSrc);
  const [videoName, setVideoName] = useState<string | null>(project.videoSrc ? 'Vidéo du projet actif' : null);
  const [videoMode, setVideoMode] = useState<'cut_and_captions' | 'mix_images' | 'replace_background'>('cut_and_captions');

  // Idea & Orders
  const [userOrders, setUserOrders] = useState('');
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Directives
  const [format, setFormat] = useState<AdFormat>(project.format || '9:16');
  const [targetDuration, setTargetDuration] = useState<number>(project.customDurationSec || 20);
  const [pacing, setPacing] = useState<AdPacing>(project.pacing || 'fast');
  const [language, setLanguage] = useState<AdLanguage>(project.language || 'french');
  const [voiceGender, setVoiceGender] = useState<'Kore' | 'Fenrir' | 'Aoede' | 'none'>('Kore');
  const [musicStyle, setMusicStyle] = useState<'commercial' | 'electro' | 'lofi' | 'none'>('commercial');

  // Execution states
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressStep, setProgressStep] = useState<string>('');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Result: Generated Director Plan & Script
  const [generatedPlan, setGeneratedPlan] = useState<{
    hookTitle: string;
    hookSubtitle: string;
    showcaseHeading: string;
    showcaseSubheading: string;
    benefits: [string, string, string, string];
    offerBadge: string;
    ctaHeading: string;
    ctaSubheading: string;
    tagline: string;
    spokenScript: string;
    voiceAudioUrl?: string;
    scenes: GeneratedScenePlan[];
  } | null>(null);

  const fileImageInputRef = useRef<HTMLInputElement | null>(null);
  const fileVideoInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize Speech Recognition for Voice Orders
  useEffect(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = language === 'darija' ? 'ar-MA' : language === 'english' ? 'en-US' : 'fr-FR';

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setUserOrders((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
        setIsListeningVoice(false);
      };

      rec.onerror = () => {
        setIsListeningVoice(false);
      };

      rec.onend = () => {
        setIsListeningVoice(false);
      };

      recognitionRef.current = rec;
    }
  }, [language]);

  const toggleVoiceDictation = () => {
    if (!recognitionRef.current) {
      setFeedback({
        kind: 'error',
        text: 'La reconnaissance vocale n’est pas supportée sur ce navigateur. Veuillez taper vos ordres au clavier.',
      });
      return;
    }

    if (isListeningVoice) {
      recognitionRef.current.stop();
      setIsListeningVoice(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListeningVoice(true);
        setFeedback(null);
      } catch {
        setIsListeningVoice(false);
      }
    }
  };

  // Image Upload handler
  const handleUploadImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newItems: ImageInputItem[] = files.map((f, i) => ({
      id: `ai-img-${Date.now()}-${i}`,
      name: f.name.replace(/\.[^/.]+$/, ''),
      src: URL.createObjectURL(f),
      sizeKb: Math.round(f.size / 1024),
      isPrimaryHook: images.length === 0 && i === 0,
    }));

    setImages((prev) => [...prev, ...newItems]);
    if (fileImageInputRef.current) fileImageInputRef.current.value = '';
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleSetPrimaryHook = (id: string) => {
    setImages((prev) =>
      prev.map((img) => ({
        ...img,
        isPrimaryHook: img.id === id,
      }))
    );
  };

  // Video Upload handler
  const handleUploadVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    setVideoSrc(url);
    setVideoName(file.name);
    if (fileVideoInputRef.current) fileVideoInputRef.current.value = '';
  };

  // Preset Orders
  const applyPresetOrder = (preset: string) => {
    if (preset === 'direct_response') {
      setUserOrders(
        'Crée une vidéo publicitaire de vente directe ultra-puissante pour TikTok et Reels. Démarre par un Hook 0-3s choc qui arrête le scroll, présente le produit avec ses 3 avantages majeurs, affiche un compte à rebours avec badge -40% et termine par un appel à l\'action vers WhatsApp.'
      );
    } else if (preset === 'tiktok_fast') {
      setUserOrders(
        'Fais un montage ultra-rythmé style TikTok viral avec des transitions dynamiques, des zooms punch-in sur chaque visuel, des sous-titres animés percutants et une voix-off énergique qui donne envie d\'acheter immédiatement.'
      );
    } else if (preset === 'cinematic_brand') {
      setUserOrders(
        'Réalise un spot publicitaire haut de gamme et cinématique mettant en avant l\'élégance et la qualité premium de la marque. Rythme soigné, typographie dorée, voix posée et slogan mémorable.'
      );
    } else if (preset === 'unboxing') {
      setUserOrders(
        'Crée une vidéo style Unboxing et découverte produit : montrez l\'ouverture, l\'aspect qualitatif du produit, la surprise positive du client et la livraison rapide offerte.'
      );
    } else if (preset === 'before_after') {
      setUserOrders(
        'Monte une vidéo démonstration Avant / Après choc : montre d\'abord la douleur et le problème sans le produit, puis l\'apparition miraculeuse de notre solution avec résultat éclatant.'
      );
    } else if (preset === 'cut_video') {
      setUserOrders(
        'Prends ma vidéo source, découpe les 15 meilleures secondes, ajoute des sous-titres dynamiques synchronisés, applique un zoom sur le point culminant et termine par un bouton d\'achat irrésistible.'
      );
    }
  };

  // Main Execution Function: "EXÉCUTER MES ORDRES & CRÉER LE MONTAGE"
  const handleExecuteOrders = async () => {
    setIsProcessing(true);
    setFeedback(null);
    setProgressStep('Analyse multimodale de vos images, vidéos et ordres...');

    try {
      const primaryImage = images.find((i) => i.isPrimaryHook) || images[0];
      const imageCount = images.length;
      const hasVideo = Boolean(videoSrc);

      const prompt = `Agis en tant que Directeur de Réalisation et Monteur Vidéo Publicitaire Senior de classe mondiale.
L'utilisateur te donne des ordres stricts pour créer ou éditer automatiquement une vidéo publicitaire.

DIRECTIVES & ORDRES DE L'UTILISATEUR :
"${userOrders.trim() || 'Crée une publicité percutante et rentable pour ce produit avec hook accrocheur et offre spéciale.'}"

PARAMÈTRES TECHNIQUES CHOISIS :
- Format Vidéo : ${format}
- Durée Cible : ${targetDuration} secondes
- Rythme : ${pacing}
- Langue : ${language}
- Nombre d'Images Fournies : ${imageCount}
- Vidéo Source Fournie : ${hasVideo ? `Oui (${videoName || 'fichier vidéo'}) - Mode: ${videoMode}` : 'Non (Montage basé sur visuels et animations)'}
- Produit Actif : Nom="${project.brief.productName}", Marque="${project.brief.brandName || 'HEYDERN'}", Prix="${project.brief.heroPrice}", Offre="${project.brief.heroOfferLabel}"

CONSIGNE STRICTE :
Génère STRICTEMENT un objet JSON valide (sans markdown externe) contenant le découpage des 5 scènes (Hook 0-3s, Présentation, Bénéfices, Offre, CTA) et les copies exactes :
{
  "hookTitle": "Titre accrocheur 0-3s (max 6 mots percutants)",
  "hookSubtitle": "Sous-titre d'accroche",
  "showcaseHeading": "Titre de présentation produit",
  "showcaseSubheading": "Sous-titre produit",
  "benefits": ["Avantage 1 choc", "Avantage 2 choc", "Avantage 3 choc", "Avantage 4 choc"],
  "offerBadge": "Badge Promo (ex: -50% AUJOURD'HUI)",
  "ctaHeading": "Appel à l'action final (ex: COMMANDEZ SUR WHATSAPP)",
  "ctaSubheading": "Sous-titre CTA (ex: Livraison Gratuite & Paiement à la réception)",
  "tagline": "Slogan de fin de vidéo",
  "spokenScript": "Texte complet parlé pour la voix-off d'une durée de ${targetDuration} secondes (env. ${Math.round(targetDuration * 2.5)} mots)",
  "scenes": [
    {
      "sceneNumber": 1,
      "timeRange": "00:00 - 00:03",
      "type": "hook",
      "title": "Accroche Scroll-Stopper",
      "mediaLabel": "${primaryImage ? primaryImage.name : 'Visuel 1'}",
      "spokenVoice": "Phrase d'accroche 0-3s",
      "overlayText": "Texte choc à l'écran",
      "effect": "Zoom Punch-In + Flash"
    },
    {
      "sceneNumber": 2,
      "timeRange": "00:03 - 00:08",
      "type": "showcase",
      "title": "Présentation & Démonstration",
      "mediaLabel": "${images[1]?.name || 'Visuel Produit Démonstration'}",
      "spokenVoice": "Explication de la solution",
      "overlayText": "Caractéristiques clés",
      "effect": "Panoramique fluide"
    },
    {
      "sceneNumber": 3,
      "timeRange": "00:08 - 00:14",
      "type": "benefits",
      "title": "Preuves & Avantages Clés",
      "mediaLabel": "${images[2]?.name || 'Visuel Bénéfices'}",
      "spokenVoice": "Bénéfices concrets pour l'utilisateur",
      "overlayText": "3 Puces dynamiques",
      "effect": "Transitions rythmées"
    },
    {
      "sceneNumber": 4,
      "timeRange": "00:14 - 00:17",
      "type": "offer",
      "title": "Offre Irrésistible & Urgence",
      "mediaLabel": "Badge promotionnel animé",
      "spokenVoice": "Annonce du prix et de la remise",
      "overlayText": "Prix cassé + Stock limité",
      "effect": "Pulsation badge promo"
    },
    {
      "sceneNumber": 5,
      "timeRange": "00:17 - ${String(targetDuration).padStart(2, '0')}:00",
      "type": "cta",
      "title": "Appel à l'Action & Conversion",
      "mediaLabel": "Bouton WhatsApp / Commande",
      "spokenVoice": "Passez commande maintenant !",
      "overlayText": "Bouton d'action WhatsApp",
      "effect": "Lueur dorée + Bouton clignotant"
    }
  ]
}`;

      setProgressStep('Génération du storyboard et découpage en 5 scènes...');
      const chatRes = await executeAiChatCommand({
        message: prompt,
        history: [],
      });

      let parsedData: any = null;
      try {
        const rawJson = chatRes.reply.match(/\{[\s\S]*\}/)?.[0] || chatRes.reply;
        parsedData = JSON.parse(rawJson);
      } catch {
        parsedData = {
          hookTitle: `DÉCOUVREZ ${project.brief.productName.toUpperCase()}`,
          hookSubtitle: 'La solution numéro 1 plébiscitée',
          showcaseHeading: project.brief.productName,
          showcaseSubheading: project.brief.keySpec || 'Qualité supérieure certifiée',
          benefits: [
            'Résultats visibles dès la première utilisation',
            'Livraison rapide sécurisée à domicile',
            'Paiement à la livraison 100% garanti',
            'Garantie satisfait ou remboursé',
          ],
          offerBadge: 'OFFRE LIMITÉE -30%',
          ctaHeading: 'COMMANDEZ DIRECTEMENT',
          ctaSubheading: 'Cliquez ci-dessous pour réserver',
          tagline: project.brief.brandName || 'HEYDERN Creative Studio',
          spokenScript: `Voici la solution que vous attendiez. ${project.brief.productName} transforme votre quotidien avec des résultats immédiats. Profitez de notre offre exclusive aujourd'hui seulement avec livraison gratuite. Commandez maintenant sur WhatsApp !`,
          scenes: [
            { sceneNumber: 1, timeRange: '00:00 - 00:03', type: 'hook', title: 'Accroche Choc', mediaLabel: 'Image 1', spokenVoice: 'Regardez ceci avant qu\'il ne soit trop tard !', overlayText: 'STOP SCROLL', effect: 'Zoom' },
            { sceneNumber: 2, timeRange: '00:03 - 00:08', type: 'showcase', title: 'Présentation', mediaLabel: 'Image 2', spokenVoice: project.brief.productName, overlayText: 'Le meilleur choix', effect: 'Slide' },
            { sceneNumber: 3, timeRange: '00:08 - 00:14', type: 'benefits', title: 'Bénéfices', mediaLabel: 'Image 3', spokenVoice: 'Efficace et durable', overlayText: 'Garantie Totale', effect: 'Fade' },
            { sceneNumber: 4, timeRange: '00:14 - 00:17', type: 'offer', title: 'Offre Spéciale', mediaLabel: 'Badge', spokenVoice: 'Profitez de notre remise VIP', overlayText: '-40% Immédiat', effect: 'Pulse' },
            { sceneNumber: 5, timeRange: '00:17 - 00:20', type: 'cta', title: 'Conversion', mediaLabel: 'Bouton', spokenVoice: 'Commandez en 1 clic', overlayText: 'WhatsApp Direct', effect: 'Glow' },
          ],
        };
      }

      // Voiceover Generation
      let voiceAudioUrl: string | undefined = undefined;
      if (voiceGender !== 'none' && parsedData.spokenScript) {
        setProgressStep('Synthèse vocale IA de la voix-off publicitaire...');
        try {
          const vRes = await generateAiVoiceover({
            text: parsedData.spokenScript,
            voiceName: voiceGender,
          });
          if (vRes?.audioDataUrl) {
            voiceAudioUrl = vRes.audioDataUrl;
          }
        } catch {
          // continue without breaking
        }
      }

      setGeneratedPlan({
        ...parsedData,
        voiceAudioUrl,
      });

      setFeedback({
        kind: 'success',
        text: `Vidéo générée avec succès selon vos ordres ! Vous pouvez l'appliquer immédiatement au Studio de Montage.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la génération de la vidéo.',
      });
    } finally {
      setIsProcessing(false);
      setProgressStep('');
    }
  };

  // Apply to project & close
  const handleApply = (triggerExport = false, openProEditor = false) => {
    if (!generatedPlan) return;

    // Convert images to MediaVariant
    const updatedVariants: MediaVariant[] = images.map((img, idx) => ({
      id: img.id,
      label: img.name,
      sublabel: img.sizeKb ? `${img.sizeKb} Ko` : 'Image',
      swatch: '#E11D64',
      src: img.src,
      included: true,
    }));

    const primaryImg = images.find((i) => i.isPrimaryHook) || images[0];

    const patch: Partial<CampaignProject> = {
      format,
      customDurationSec: targetDuration,
      pacing,
      language,
      videoSrc: videoSrc || project.videoSrc,
      variants: updatedVariants.length > 0 ? updatedVariants : project.variants,
      heroVariantId: primaryImg ? primaryImg.id : project.heroVariantId,
      script: {
        hookTitle: generatedPlan.hookTitle,
        hookSubtitle: generatedPlan.hookSubtitle,
        showcaseHeading: generatedPlan.showcaseHeading,
        showcaseSubheading: generatedPlan.showcaseSubheading,
        benefitsHeading: 'Pourquoi nous choisir :',
        benefits: generatedPlan.benefits,
        offerBadge: generatedPlan.offerBadge,
        ctaHeading: generatedPlan.ctaHeading,
        ctaSubheading: generatedPlan.ctaSubheading,
        tagline: generatedPlan.tagline,
      },
      audioSrc: generatedPlan.voiceAudioUrl || project.audioSrc,
      includeAudio: Boolean(generatedPlan.voiceAudioUrl) || project.includeAudio,
    };

    onApplyToProject(patch, triggerExport, openProEditor);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl rounded-3xl border border-white/12 bg-[#0D0B0E] p-6 sm:p-8 text-white shadow-2xl space-y-6 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E11D64] via-purple-600 to-[#E7C796] shadow-lg shadow-[#E11D64]/30 text-white">
              <Wand2 className="h-6 w-6 animate-pulse" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#E11D64]/20 border border-[#E11D64]/40 px-2 py-0.5 text-[10px] font-bold text-[#E11D64] uppercase tracking-wider">
                  IA Auto-Director 2027
                </span>
                <span className="text-xs text-[#E7C796] font-mono">Exécution Autonome Sous Vos Ordres</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-0.5">
                Auto-Créateur &amp; Monteur Vidéo IA
              </h2>
              <p className="text-xs text-[#A896A0] mt-0.5">
                Donnez vos images, votre vidéo et vos ordres : l’IA analyse, découpe, monte et génère la vidéo finale à votre place.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#8F7D86] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Global Feedback */}
        {feedback && (
          <div
            className={`rounded-xl border p-4 text-xs flex items-center gap-2.5 ${
              feedback.kind === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/25 text-rose-200'
            }`}
          >
            {feedback.kind === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span className="font-medium">{feedback.text}</span>
          </div>
        )}

        {/* Main 2-Column Workflow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Column 1: The 3 Inputs (Images, Video, Idea/Orders) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. IMAGES SECTION */}
            <div className="rounded-2xl border border-white/8 bg-[#140F12] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-[#E7C796]" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    1. Vos Images &amp; Visuels Produit ({images.length})
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => fileImageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 py-1 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#E7C796]" />
                  <span>Ajouter Photos</span>
                </button>
                <input
                  ref={fileImageInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleUploadImages}
                  className="hidden"
                />
              </div>

              {images.length === 0 ? (
                <div
                  onClick={() => fileImageInputRef.current?.click()}
                  className="rounded-xl border border-dashed border-white/15 bg-[#0D0B0E] p-6 text-center cursor-pointer hover:border-[#E11D64]/50 transition-colors"
                >
                  <ImagePlus className="h-8 w-8 text-[#8F7D86] mx-auto mb-2 opacity-60" />
                  <p className="text-xs text-white font-medium">Cliquez pour importer vos photos ou visuels produits</p>
                  <p className="text-[11px] text-[#8F7D86] mt-0.5">Glissez-déposez plusieurs photos pour le découpage des scènes</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-40 overflow-y-auto pr-1">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className={`relative group rounded-xl border overflow-hidden p-1 bg-[#0D0B0E] transition-all ${
                        img.isPrimaryHook ? 'border-[#E7C796] ring-1 ring-[#E7C796]' : 'border-white/10'
                      }`}
                    >
                      <img src={img.src} alt={img.name} className="h-20 w-full object-cover rounded-lg" />
                      <div className="mt-1 flex items-center justify-between text-[10px] text-[#A896A0] px-1">
                        <span className="truncate max-w-[65px]">{img.name}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(img.id)}
                          className="text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>

                      {img.isPrimaryHook ? (
                        <span className="absolute top-1.5 left-1.5 rounded bg-[#E7C796] text-black font-bold text-[9px] px-1.5 py-0.5 shadow">
                          Hook 0-3s
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetPrimaryHook(img.id)}
                          className="absolute top-1.5 left-1.5 opacity-0 group-hover:opacity-100 rounded bg-black/80 text-white text-[9px] px-1.5 py-0.5 transition-opacity cursor-pointer"
                        >
                          Mettre en Hook
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. VIDEO SECTION */}
            <div className="rounded-2xl border border-white/8 bg-[#140F12] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Film className="h-4 w-4 text-purple-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    2. Vidéo Existante &amp; Rushes (Optionnel)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => fileVideoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 py-1 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-purple-400" />
                  <span>{videoSrc ? 'Changer Vidéo' : 'Importer Vidéo'}</span>
                </button>
                <input
                  ref={fileVideoInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleUploadVideo}
                  className="hidden"
                />
              </div>

              {videoSrc ? (
                <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <video src={videoSrc} className="h-14 w-20 object-cover rounded-lg border border-white/10" />
                    <div>
                      <p className="font-semibold text-white truncate max-w-xs">{videoName || 'Vidéo chargée'}</p>
                      <p className="text-[11px] text-[#8F7D86]">Prête pour le découpage et le montage IA</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={videoMode}
                      onChange={(e) => setVideoMode(e.target.value as any)}
                      className="h-8 rounded-lg border border-white/10 bg-[#140F12] px-2 text-xs text-[#E7C796] focus:outline-none cursor-pointer"
                    >
                      <option value="cut_and_captions">✂️ Découper &amp; Sous-titrer IA</option>
                      <option value="mix_images">🎬 Mixer Vidéo + Images</option>
                      <option value="replace_background">🔄 Fond animé continu</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setVideoSrc(null);
                        setVideoName(null);
                      }}
                      className="p-1.5 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                      title="Retirer la vidéo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-[#8F7D86] italic">
                  Aucune vidéo sélectionnée. L'IA animera vos photos avec transitions, zooms dynamiques et habillage graphique.
                </p>
              )}
            </div>

            {/* 3. IDEA & USER ORDERS ("SOUS MES ORDRES") */}
            <div className="rounded-2xl border border-white/8 bg-[#140F12] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-[#E11D64]" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    3. Votre Idée &amp; Vos Ordres Exécutifs ("Sous mes ordres")
                  </span>
                </div>

                {/* Voice Dictation Button */}
                <button
                  type="button"
                  onClick={toggleVoiceDictation}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                    isListeningVoice
                      ? 'bg-rose-600 text-white animate-pulse ring-2 ring-rose-400'
                      : 'border border-white/12 bg-[#1B1418] text-[#E7C796] hover:bg-white/10'
                  }`}
                  title="Parler pour dicter vos ordres"
                >
                  {isListeningVoice ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                  <span>{isListeningVoice ? 'Écoute en cours...' : 'Dicter au Micro'}</span>
                </button>
              </div>

              {/* Quick Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#8F7D86]">Ordres rapides :</span>
                {[
                  { id: 'direct_response', label: '🎯 E-Commerce Cash' },
                  { id: 'tiktok_fast', label: '⚡ TikTok Fast-Cuts' },
                  { id: 'cinematic_brand', label: '🎬 Luxe Cinématique' },
                  { id: 'unboxing', label: '📦 Unboxing Déballage' },
                  { id: 'before_after', label: '🧴 Avant / Après Choc' },
                  { id: 'cut_video', label: '✂️ Remontage Vidéo' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPresetOrder(p.id)}
                    className="rounded-md border border-white/10 bg-[#0D0B0E] px-2 py-0.5 text-[10px] text-[#C8B9C1] hover:text-white hover:border-[#E11D64]/60 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Prompt Textarea */}
              <textarea
                value={userOrders}
                onChange={(e) => setUserOrders(e.target.value)}
                placeholder="Décrivez exactement vos ordres de réalisation (ex : Crée une pub TikTok de 20s ultra-rythmée. Démarre sur la photo du produit avec un hook choc, affiche les 3 bénéfices avec zooms, applique un badge -40% et termine par un CTA WhatsApp percutant avec musique dynamique)..."
                rows={4}
                className="w-full rounded-xl border border-white/10 bg-[#0D0B0E] p-3 text-xs text-white focus:border-[#E11D64] focus:outline-none leading-relaxed font-sans"
              />
            </div>
          </div>

          {/* Column 2: Directives & Execution Trigger */}
          <div className="lg:col-span-5 space-y-5">
            {/* Directives Box */}
            <div className="rounded-2xl border border-white/8 bg-[#140F12] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-[#E7C796]" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Directives &amp; Format
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Format Social</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as AdFormat)}
                    className="h-8 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none cursor-pointer"
                  >
                    <option value="9:16">9:16 (TikTok, Reels, Shorts)</option>
                    <option value="16:9">16:9 (YouTube, Desktop)</option>
                    <option value="1:1">1:1 (Carré Feed Instagram)</option>
                    <option value="4:5">4:5 (Portrait Facebook Ads)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Durée Cible</label>
                  <select
                    value={targetDuration}
                    onChange={(e) => setTargetDuration(Number(e.target.value))}
                    className="h-8 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none cursor-pointer"
                  >
                    <option value={15}>15 secondes (Flash Scroll)</option>
                    <option value={20}>20 secondes (Recommandé)</option>
                    <option value={30}>30 secondes (Détaillé)</option>
                    <option value={60}>60 secondes (Long Format)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Voix-Off IA</label>
                  <select
                    value={voiceGender}
                    onChange={(e) => setVoiceGender(e.target.value as any)}
                    className="h-8 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none cursor-pointer"
                  >
                    <option value="Kore">Voix Féminine Solaire</option>
                    <option value="Fenrir">Voix Masculine Punchy</option>
                    <option value="Aoede">Voix Deep Corporate</option>
                    <option value="none">Sans Voix-Off</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Langue</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as AdLanguage)}
                    className="h-8 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none cursor-pointer"
                  >
                    <option value="french">Français</option>
                    <option value="darija">Darija / Arabe Maroc</option>
                    <option value="bilingual">Bilingue Fr/Darija</option>
                    <option value="english">Anglais</option>
                  </select>
                </div>
              </div>

              {/* Big Action Button */}
              <button
                type="button"
                onClick={handleExecuteOrders}
                disabled={isProcessing}
                className="w-full inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D64] via-[#be123c] to-[#E7C796] px-5 text-sm font-bold text-white shadow-xl shadow-[#E11D64]/30 hover:opacity-95 disabled:opacity-50 transition-all cursor-pointer"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>{progressStep || 'Génération en cours sous vos ordres...'}</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-5 w-5" />
                    <span>🚀 EXÉCUTER MES ORDRES &amp; CRÉER LA VIDÉO</span>
                  </>
                )}
              </button>
            </div>

            {/* GENERATED STORYBOARD & RESULT PREVIEW */}
            {generatedPlan && (
              <div className="rounded-2xl border border-emerald-500/30 bg-[#0D0B0E] p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-white/8 pb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Plan Réalisé Sous Vos Ordres (5 Scènes)
                    </span>
                  </div>
                  <span className="text-[11px] text-[#E7C796] font-mono">{targetDuration}s • {format}</span>
                </div>

                {/* Scène preview list */}
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {generatedPlan.scenes.map((sc) => (
                    <div
                      key={sc.sceneNumber}
                      className="rounded-xl border border-white/8 bg-[#140F12] p-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-[#E11D64]/20 text-[#E11D64] px-1.5 py-0.5 text-[9px] font-bold">
                            Scène {sc.sceneNumber}
                          </span>
                          <span className="font-semibold text-white truncate">{sc.title}</span>
                          <span className="text-[10px] text-[#8F7D86] font-mono">({sc.timeRange})</span>
                        </div>
                        <p className="text-[11px] text-[#EAE4E7] mt-1 truncate">
                          <em>"{sc.spokenVoice}"</em>
                        </p>
                      </div>
                      <span className="text-[10px] font-mono text-[#E7C796] shrink-0 border border-[#E7C796]/30 px-2 py-0.5 rounded">
                        {sc.effect}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Apply Buttons */}
                <div className="space-y-2 pt-2 border-t border-white/8">
                  <button
                    type="button"
                    onClick={() => handleApply(false, false)}
                    className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] transition-all cursor-pointer shadow-md shadow-[#E11D64]/20"
                  >
                    <Layers className="h-4 w-4" />
                    <span>Appliquer au Studio &amp; Canvas de Montage</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleApply(true, false)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Rendu MP4 Immédiat</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleApply(false, true)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-purple-400/40 bg-purple-500/15 px-3 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 cursor-pointer"
                    >
                      <Film className="h-3.5 w-3.5" />
                      <span>Ouvrir dans FilmCraft Pro</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
