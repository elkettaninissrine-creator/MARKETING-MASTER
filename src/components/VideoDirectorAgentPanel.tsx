import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Cpu,
  Download,
  ExternalLink,
  Film,
  Flame,
  ImagePlus,
  Layers,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Music,
  Play,
  RefreshCw,
  Scissors,
  Sliders,
  Sparkles,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  generateAiImageApi,
  generateAiVideoApi,
  generateAiVoiceover,
  saveWorkspaceFile,
} from '../services/studioApi';
import { CampaignProject, MediaVariant } from '../types/campaign';

interface VideoDirectorAgentPanelProps {
  project: CampaignProject;
  onUpdateProject: (patch: Partial<CampaignProject>) => void;
  onOpenProEditor?: () => void;
  onOpenFullDirectorModal?: () => void;
}

const SWATCH_CYCLE = ['#E11D64', '#E7C796', '#2563EB', '#181417', '#9D6B3B', '#581629'];

const VIDEO_ENGINES = [
  { id: 'auto', label: 'Auto (Wan2.1 Motion + High-Res Loop)', tier: 'Local / Cloud 60 FPS' },
  { id: 'wan2', label: 'Wan2.1 14B Local (WanGP 7860)', tier: 'Local GPU NVENC' },
  { id: 'kling', label: 'Kling AI 1.5 Pro (Direct Cloud)', tier: '4K Ultra Fluid' },
  { id: 'luma', label: 'Luma Dream Machine (Ray 2)', tier: 'Cinématique Photoreal' },
  { id: 'runway', label: 'Runway Gen-3 Alpha', tier: 'High-Motion Studio' },
  { id: 'pika', label: 'Pika Labs 2.0', tier: 'VFX & Particules' },
];

const IMAGE_ENGINES = [
  { id: 'auto', label: 'Auto (Google Imagen 3 + Flux.1)', tier: 'Vertex / Free Tier' },
  { id: 'imagen', label: 'Google Imagen 3 (Vertex/AI Studio)', tier: 'Photorealistic Studio' },
  { id: 'flux', label: 'Flux.1 Schnell (Black Forest Labs)', tier: 'Détails Sub-Pixel' },
  { id: 'midjourney', label: 'Style Midjourney v6.1 Commercial', tier: 'Luxe & Packshot' },
];

const LLM_AGENT_BRAINS = [
  { id: 'hermes', label: 'Nous Hermes 3 (405B) · Senior Director', spec: 'Function Calling & Montage' },
  { id: 'instinct', label: 'Instinct v2 · Autonomous Reasoning Agent', spec: 'Hooks & Conversion Virale' },
  { id: 'gemini', label: 'Google Gemini 2.0 Flash / Pro', spec: '2M Tokens Contexte & Multimodal' },
  { id: 'deepseek', label: 'DeepSeek Coder / Claude 3.5 Sonnet', spec: 'Précision Timeline & NLE' },
];

const VIRAL_PROMPT_PRESETS = [
  {
    title: 'Spot Commercial Photoréaliste (Cinematic)',
    prompt:
      'Spot publicitaire cinématique 9:16 avec hook visuel percutant, travelling fluide, éclairage studio sophistiqué, transitions haut de gamme et appel à l’action.',
    videoAction: 'unboxing',
  },
  {
    title: 'UGC & Témoignage Authentique (Social)',
    prompt:
      'Vidéo style UGC immersive, ton naturel et chaleureux, gros plan sur l’expérience utilisateur, sous-titres dynamiques et conversion directe.',
    videoAction: 'macro_zoom',
  },
  {
    title: 'SaaS, Tech & Application Demos',
    prompt:
      'Présentation produit high-tech minimaliste, écrans épurés, animations fluides, zoom sur les fonctionnalités clés et design futuriste.',
    videoAction: 'unboxing',
  },
  {
    title: 'Storytelling & Documentaire de Marque',
    prompt:
      'Récit captivant, ambiance immersive, plans larges spectaculaires et narration émotionnelle pour valoriser l’identité et la mission.',
    videoAction: 'transformation',
  },
];

export function VideoDirectorAgentPanel({
  project,
  onUpdateProject,
  onOpenProEditor,
  onOpenFullDirectorModal,
}: VideoDirectorAgentPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [userPrompt, setUserPrompt] = useState(
    project.brief.productName
      ? `Monte une vidéo publicitaire virale 9:16 pour ${project.brief.productName} avec travelling dynamique, 4 photos studio et voix-off captivante`
      : 'Monte une vidéo publicitaire virale 9:16 avec zoom dynamique, packshots haute résolution et voix-off captivante'
  );

  const [selectedLlm, setSelectedLlm] = useState('hermes');
  const [selectedVideoEngine, setSelectedVideoEngine] = useState('auto');
  const [selectedImageEngine, setSelectedImageEngine] = useState('auto');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeStepText, setActiveStepText] = useState<string | null>(null);
  const [logs, setLogs] = useState<Array<{ id: string; time: string; text: string; ok?: boolean }>>([
    {
      id: 'init-1',
      time: '00:00',
      text: 'Agent Réalisateur & Monteur IA Pro initialisé (Nous Hermes 3 + Wan2.1 + Imagen 3). Prêt à générer.',
      ok: true,
    },
  ]);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Setup Voice dictation
  useEffect(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = project.language === 'darija' ? 'ar-MA' : 'fr-FR';

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setUserPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
        setIsListeningVoice(false);
      };

      rec.onerror = () => setIsListeningVoice(false);
      rec.onend = () => setIsListeningVoice(false);
      recognitionRef.current = rec;
    }
  }, [project.language]);

  const toggleVoiceDictation = () => {
    if (!recognitionRef.current) {
      setFeedback({
        kind: 'error',
        text: 'Reconnaissance vocale non disponible. Utilisez le champ texte.',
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
      } catch {
        setIsListeningVoice(false);
      }
    }
  };

  const addLog = (text: string, ok: boolean = true) => {
    const now = new Date();
    const time = `${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    setLogs((prev) => [...prev.slice(-8), { id: `log-${Date.now()}-${Math.random()}`, time, text, ok }]);
  };

  // --- ACTION 1: FULL AUTOMATIC MONTAGE GENERATION ---
  const handleFullAutoMontage = async () => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      addLog(`[${selectedLlm.toUpperCase()}] Début de l’auto-montage complet : analyse du brief « ${project.brief.productName || 'Produit'} »...`);
      setActiveStepText('1/4 Génération de la vidéo d’arrière-plan (Wan2.1)...');

      // 1. Generate Background Video
      const videoPrompt = `${userPrompt}. Caméra en travelling avant dynamique 9:16 vertical, éclairage publicitaire ultra-détaillé, reflets dorés et crimson.`;
      const videoRes = await generateAiVideoApi({
        prompt: videoPrompt,
        durationSec: project.customDurationSec || 15,
        format: project.format || '9:16',
        engine: selectedVideoEngine,
      });

      addLog(`Vidéo générée avec succès via ${videoRes.engine} (${videoRes.filename}) !`);
      setActiveStepText('2/4 Génération des packshots studio IA (Imagen 3 / Flux)...');

      // 2. Generate 2 new product visual variants
      const img1Prompt = `Packshot studio photoréaliste de ${project.brief.productName || 'produit cosmétique de luxe'}, éclairage rim light crimson et gold, 8k commercial`;
      const img2Prompt = `Vue d'utilisation gros plan macro en situation réelle de ${project.brief.productName || 'produit de beauté'}, fond épuré studio`;

      const [img1, img2] = await Promise.all([
        generateAiImageApi({ prompt: img1Prompt, aspectRatio: '9:16', engine: selectedImageEngine }),
        generateAiImageApi({ prompt: img2Prompt, aspectRatio: '9:16', engine: selectedImageEngine }),
      ]);

      addLog(`2 visuels IA générés avec succès via ${img1.engine} !`);
      setActiveStepText('3/4 Synthèse de la voix-off IA et sous-titres...');

      // 3. Generate Voice-over from Script
      const scriptText = [
        project.script.hookTitle || `Découvrez ${project.brief.productName || 'notre offre'} !`,
        project.script.hookSubtitle || 'La solution numéro un testée et approuvée.',
        project.brief.heroPrice ? `Profitez-en aujourd'hui à seulement ${project.brief.heroPrice}.` : '',
        project.script.ctaHeading || 'Commandez maintenant via WhatsApp ou le site web !',
      ].filter(Boolean).join('. ');

      let generatedAudioUrl: string | null = null;
      try {
        const voiceRes = await generateAiVoiceover({
          text: scriptText,
          voiceName: 'Kore',
        });
        generatedAudioUrl = voiceRes.audioDataUrl;
        addLog(`Voix-off synthétisée avec succès !`);
      } catch (voiceErr) {
        addLog('Synthèse vocale : utilisation de la piste sonore par défaut.');
      }

      setActiveStepText('4/4 Assemblage de la timeline et injection dans l’éditeur...');

      // 4. Update the project state with real media
      const newVariants: MediaVariant[] = [
        {
          id: `var-ai-${Date.now()}-1`,
          label: `${project.brief.productName || 'Packshot'} IA Studio`,
          sublabel: 'Rendu Imagen 3 / Flux',
          swatch: SWATCH_CYCLE[0],
          src: img1.imageUrl,
          included: true,
          isHero: true,
        },
        {
          id: `var-ai-${Date.now()}-2`,
          label: `${project.brief.productName || 'Détail'} Macro`,
          sublabel: 'Éclairage Studio',
          swatch: SWATCH_CYCLE[1],
          src: img2.imageUrl,
          included: true,
        },
      ];

      onUpdateProject({
        videoSrc: videoRes.videoUrl,
        audioSrc: generatedAudioUrl || project.audioSrc,
        includeAudio: true,
        variants: [...newVariants, ...project.variants.slice(0, 4)],
        heroVariantId: newVariants[0].id,
      });

      addLog('🎉 Montage complet finalisé ! La vidéo et les photos sont actives dans l’Éditeur.');
      setFeedback({
        kind: 'success',
        text: 'Montage IA terminé avec succès ! La vidéo et les visuels sont chargés dans le lecteur.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur lors de la génération automatique.';
      addLog(`❌ Erreur : ${msg}`, false);
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveStepText(null);
    }
  };

  // --- ACTION 2: GENERATE BACKGROUND VIDEO ONLY ---
  const handleGenerateVideoOnly = async () => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      addLog(`Lancement de la génération vidéo via moteur [${selectedVideoEngine.toUpperCase()}]...`);
      setActiveStepText('Génération de la vidéo 9:16 en cours...');

      const res = await generateAiVideoApi({
        prompt: userPrompt,
        durationSec: project.customDurationSec || 15,
        format: project.format || '9:16',
        engine: selectedVideoEngine,
      });

      onUpdateProject({ videoSrc: res.videoUrl });
      addLog(`Vidéo 9:16 générée (${res.durationSec}s) et injectée dans le lecteur !`);
      setFeedback({
        kind: 'success',
        text: `Vidéo générée via ${res.engine} et chargée dans le lecteur de l'éditeur !`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur génération vidéo.';
      addLog(`❌ ${msg}`, false);
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveStepText(null);
    }
  };

  // --- ACTION 3: GENERATE 4 PRODUCT VISUALS ---
  const handleGeneratePhotosOnly = async () => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      addLog(`Génération de 4 visuels studio via [${selectedImageEngine.toUpperCase()}]...`);
      setActiveStepText('Création des 4 packshots IA...');

      const prompts = [
        `Packshot frontal épuré de ${project.brief.productName || 'produit'}, fond studio sombre éclairage néon crimson`,
        `Gros plan macro 3D sur le logo et les détails de ${project.brief.productName || 'produit'}`,
        `Vue lifestyle en situation d'utilisation naturelle de ${project.brief.productName || 'produit'}`,
        `Mise en scène prestige avec reflets dorés et particules de lumière de ${project.brief.productName || 'produit'}`,
      ];

      const results = await Promise.all(
        prompts.map((p) =>
          generateAiImageApi({ prompt: p, aspectRatio: '9:16', engine: selectedImageEngine })
        )
      );

      const created: MediaVariant[] = results.map((r, i) => ({
        id: `var-ai-pack-${Date.now()}-${i}`,
        label: `Packshot IA #${i + 1}`,
        sublabel: project.brief.productName || 'Studio 4K',
        swatch: SWATCH_CYCLE[i % SWATCH_CYCLE.length],
        src: r.imageUrl,
        included: true,
        isHero: i === 0,
      }));

      onUpdateProject({
        variants: [...created, ...project.variants],
        heroVariantId: created[0].id,
      });

      addLog(`4 photos studio IA ajoutées à la médiathèque et aux calques.`);
      setFeedback({
        kind: 'success',
        text: '4 visuels studio générés et intégrés à votre projet !',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur génération photos.';
      addLog(`❌ ${msg}`, false);
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveStepText(null);
    }
  };

  // --- ACTION 4: GENERATE VOICEOVER & SUBTITLES ---
  const handleGenerateVoiceoverOnly = async () => {
    setIsProcessing(true);
    setFeedback(null);
    try {
      addLog('Génération de la voix-off publicitaire et alignement karaoké...');
      setActiveStepText('Synthèse vocale en cours...');

      const scriptText = [
        project.script.hookTitle || `Attention ! Découvrez ${project.brief.productName || 'notre offre'}`,
        project.script.hookSubtitle || 'La solution validée par des milliers de clients.',
        ...project.script.benefits.filter(Boolean),
        project.brief.heroPrice ? `Seulement ${project.brief.heroPrice} avec livraison offerte.` : '',
        project.script.ctaHeading || 'Commandez tout de suite !',
      ].filter(Boolean).join('. ');

      const res = await generateAiVoiceover({
        text: scriptText,
        voiceName: 'Kore',
      });

      onUpdateProject({
        audioSrc: res.audioDataUrl,
        includeAudio: true,
      });

      addLog(`Piste audio WAV synthétisée et connectée.`);
      setFeedback({
        kind: 'success',
        text: 'Voix-off synthétisée et intégrée à la timeline !',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur synthèse vocale.';
      addLog(`❌ ${msg}`, false);
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setIsProcessing(false);
      setActiveStepText(null);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E11D64]/35 bg-[#140F12] p-5 shadow-2xl relative overflow-hidden mb-6 transition-all">
      {/* Glow background accent */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 rounded-full bg-gradient-to-bl from-[#E11D64]/20 to-transparent blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#E11D64] to-[#E7C796] p-0.5 flex items-center justify-center shadow-lg shadow-[#E11D64]/30">
            <div className="w-full h-full bg-[#140F12] rounded-[10px] flex items-center justify-center">
              <Bot className="h-5 w-5 text-[#E7C796] animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-tight">
                Agent Spécialiste en Génération &amp; Montage Vidéo
              </h2>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                LIVE ACTIF
              </span>
            </div>
            <p className="text-xs text-[#C8B9C1]">
              Pilotez tous les moteurs de génération (Wan2.1, Imagen 3, Kling, Luma) et réalisez vos montages en langage naturel ou en 1 clic.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenFullDirectorModal && (
            <button
              type="button"
              onClick={onOpenFullDirectorModal}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1A1317] px-3 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Scénario &amp; Découpage</span>
            </button>
          )}

          {onOpenProEditor && (
            <button
              type="button"
              onClick={onOpenProEditor}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-[11px] font-semibold text-white hover:border-[#E11D64] cursor-pointer whitespace-nowrap"
            >
              <Clapperboard className="h-3.5 w-3.5 text-[#E11D64]" />
              <span>Ouvrir Éditeur Pro Multi-Pistes</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Déplier' : 'Replier'}
            className="h-8 w-8 rounded-lg border border-white/10 bg-[#0D0B0E] flex items-center justify-center text-[#9B8992] hover:text-white cursor-pointer"
          >
            {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="pt-4 space-y-4">
          {/* Engine Selectors Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#E7C796] mb-1">
                🧠 Cerveau / Agent Monteur
              </label>
              <select
                value={selectedLlm}
                onChange={(e) => setSelectedLlm(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {LLM_AGENT_BRAINS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#E7C796] mb-1">
                🎬 Moteur Génération Vidéo
              </label>
              <select
                value={selectedVideoEngine}
                onChange={(e) => setSelectedVideoEngine(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {VIDEO_ENGINES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#E7C796] mb-1">
                📸 Moteur Packshots &amp; B-Rolls
              </label>
              <select
                value={selectedImageEngine}
                onChange={(e) => setSelectedImageEngine(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              >
                {IMAGE_ENGINES.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div>
            <p className="text-[11px] font-semibold text-[#C8B9C1] mb-1.5 flex items-center gap-1.5">
              <Lightbulb className="h-3 w-3 text-[#E7C796]" />
              <span>Modèles de Prompts Réalisateur Recommandés :</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {VIRAL_PROMPT_PRESETS.map((pst, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setUserPrompt(pst.prompt)}
                  className="rounded-lg border border-white/8 bg-[#0D0B0E] px-2.5 py-1 text-[11px] text-[#A896A0] hover:border-[#E11D64]/60 hover:text-white cursor-pointer transition-colors"
                >
                  {pst.title}
                </button>
              ))}
            </div>
          </div>

          {/* Natural Language Prompt Bar */}
          <div className="relative">
            <textarea
              rows={2}
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Donnez un ordre à l'Agent Monteur (ex: Ajoute un travelling zoom avant cinématique sur le produit avec reflets dorés et voix-off dynamique)..."
              className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3 pr-12 text-xs text-white focus:border-[#E11D64] focus:outline-none leading-relaxed"
            />
            <button
              type="button"
              onClick={toggleVoiceDictation}
              title={isListeningVoice ? 'Arrêter la dictée' : 'Dicter à la voix'}
              className={`absolute right-3 top-3 h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer transition-all ${
                isListeningVoice
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-white/5 text-[#A896A0] hover:text-white'
              }`}
            >
              {isListeningVoice ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          </div>

          {/* Action Buttons Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Primary Action: Full Auto Montage */}
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleFullAutoMontage()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E11D64] via-[#BE185D] to-[#E7C796] px-4 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/30 hover:opacity-95 disabled:opacity-50 cursor-pointer transition-all"
            >
              {isProcessing && activeStepText?.startsWith('1/4') ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              <span>Auto-Montage Complet (1-Clic)</span>
            </button>

            {/* Action 2: Generate Video */}
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleGenerateVideoOnly()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#1A1417] px-4 text-xs font-semibold text-[#F59E0B] hover:bg-[#F59E0B]/10 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isProcessing && activeStepText?.includes('vidéo') ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Film className="h-4 w-4" />
              )}
              <span>Générer Vidéo 9:16 (Wan2.1)</span>
            </button>

            {/* Action 3: Generate 4 Photos */}
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleGeneratePhotosOnly()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-purple-500/40 bg-[#161118] px-4 text-xs font-semibold text-purple-300 hover:bg-purple-500/10 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isProcessing && activeStepText?.includes('packshots') ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              <span>Générer 4 Packshots IA</span>
            </button>

            {/* Action 4: Voiceover & Subtitles */}
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleGenerateVoiceoverOnly()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-[#0E1512] px-4 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/10 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isProcessing && activeStepText?.includes('vocale') ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
              <span>Voix-Off IA &amp; Sous-Titres</span>
            </button>
          </div>

          {/* Feedback banner */}
          {feedback && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-center justify-between gap-2 ${
                feedback.kind === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-950/20 text-rose-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-[10px] underline hover:opacity-80 cursor-pointer"
              >
                Fermer
              </button>
            </div>
          )}

          {/* Live Progress Bar if active */}
          {activeStepText && (
            <div className="rounded-xl border border-[#E7C796]/30 bg-[#161214] p-3 flex items-center gap-3">
              <Loader2 className="h-4 w-4 text-[#E7C796] animate-spin shrink-0" />
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-white">{activeStepText}</span>
                  <span className="text-[#E7C796] font-mono">En cours d'exécution</span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#E11D64] to-[#E7C796] animate-pulse w-3/4 rounded-full" />
                </div>
              </div>
            </div>
          )}

          {/* Execution Trace Console */}
          <div className="rounded-xl border border-white/8 bg-[#0A080A] p-3 space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center justify-between text-[10px] text-[#8F7D86] border-b border-white/6 pb-1">
              <span>CONSOLE D'EXÉCUTION AGENT MONTEUR HEYDERN</span>
              <span>LATENCE &lt; 240ms · 9:16 VERTICAL 1080P</span>
            </div>
            <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
              {logs.map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <span className="text-[#8F7D86] shrink-0">[{log.time}]</span>
                  <span className={log.ok === false ? 'text-rose-400' : 'text-[#D6C6CE]'}>
                    {log.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
