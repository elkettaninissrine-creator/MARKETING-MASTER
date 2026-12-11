import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  FileText,
  Loader2,
  Mic,
  Play,
  Scissors,
  Sparkles,
} from 'lucide-react';
import {
  deconstructToShorts,
  DeconstructedCut,
  FreeProviderId,
  generateAiVoiceover,
  GeneratedBatchScript,
  generateFiveScripts,
  RouterMeta,
} from '../services/studioApi';
import { AdLanguage, AdScriptCopy, CampaignProject } from '../types/campaign';
import { StepScriptStoryboard } from './StepScriptStoryboard';
import { VoiceClonePanel } from './VoiceClonePanel';
import { FreeAiToolsPanel } from './FreeAiToolsPanel';

interface StepVideoScriptsProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  onChangeLanguage: (lang: AdLanguage) => void;
  onChangeScript: (patch: Partial<AdScriptCopy>) => void;
  onChangeBenefit: (index: number, value: string) => void;
  onResetScriptFromBrief: () => void;
  onApplyScriptToEditor: (script: AdScriptCopy, topicFallback?: string) => void;
  onApplyAudioToEditor: (audioDataUrl: string) => void;
  onGoToEditor: () => void;
  onGoToBrief: () => void;
}

type ScriptToolTab = 'batch' | 'splitter' | 'voiceover' | 'storyboard' | 'free_tools';

const VOICE_OPTIONS = [
  { id: 'Kore', label: 'Kore · Claire & Énergique' },
  { id: 'Zephyr', label: 'Zephyr · Douce & Luxe' },
  { id: 'Puck', label: 'Puck · Dynamique & Jeune' },
  { id: 'Charon', label: 'Charon · Grave & Posée' },
  { id: 'Fenrir', label: 'Fenrir · Impact Publicitaire' },
];

const STYLE_OPTIONS = [
  { id: 'commercial', label: 'Pub dynamique', prompt: 'Energetic, persuasive commercial voiceover with clear rhythm' },
  { id: 'luxury', label: 'Luxe & éditorial', prompt: 'Calm, refined luxury brand narrator with warm elegance' },
  { id: 'friendly', label: 'Naturel & UGC', prompt: 'Friendly, authentic social media creator speaking naturally' },
];

export function StepVideoScripts({
  project,
  selectedProvider,
  onChangeLanguage,
  onChangeScript,
  onChangeBenefit,
  onResetScriptFromBrief,
  onApplyScriptToEditor,
  onApplyAudioToEditor,
  onGoToEditor,
  onGoToBrief,
}: StepVideoScriptsProps) {
  const [activeTab, setActiveTab] = useState<ScriptToolTab>('batch');

  // 5-Script Batch Generator (auto-saves to 03_scripts)
  const [topicInput, setTopicInput] = useState(project.brief.productName || '');
  const [generatingBatch, setGeneratingBatch] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchScripts, setBatchScripts] = useState<GeneratedBatchScript[]>([]);
  const [batchMeta, setBatchMeta] = useState<RouterMeta | null>(null);
  const [appliedScriptId, setAppliedScriptId] = useState<string | null>(null);

  // Shorts Splitter
  const [deconstructInput, setDeconstructInput] = useState('');
  const [deconstructing, setDeconstructing] = useState(false);
  const [deconstructError, setDeconstructError] = useState<string | null>(null);
  const [deconstructSummary, setDeconstructSummary] = useState('');
  const [deconstructCuts, setDeconstructCuts] = useState<DeconstructedCut[]>([]);

  // Voice-Over WAV (auto-saves to 05_audio)
  const defaultVoiceText = [
    project.script.hookTitle,
    project.script.hookSubtitle,
    ...project.script.benefits.filter(Boolean),
    project.brief.heroPrice ? `${project.brief.heroOfferLabel} ${project.brief.heroPrice}` : '',
    project.script.ctaHeading,
  ]
    .filter(Boolean)
    .join('. ');

  const [voiceText, setVoiceText] = useState(defaultVoiceText);
  const [voiceName, setVoiceName] = useState('Kore');
  const [voiceStyleId, setVoiceStyleId] = useState('commercial');
  const [generatingVoice, setGeneratingVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);
  const [audioInjected, setAudioInjected] = useState(false);

  useEffect(() => {
    if (!topicInput && project.brief.productName) {
      setTopicInput(project.brief.productName);
    }
  }, [project.brief.productName, topicInput]);

  const handleGenerateBatch = async () => {
    const subject = topicInput.trim() || project.brief.productName.trim();
    if (!subject) {
      setBatchError('Décrivez votre produit, service ou sujet vidéo pour générer les 5 scripts.');
      return;
    }
    setGeneratingBatch(true);
    setBatchError(null);
    try {
      const res = await generateFiveScripts({
        topic: subject,
        brandName: project.brief.brandName,
        heroPrice: project.brief.heroPrice,
        heroOfferLabel: project.brief.heroOfferLabel,
        secondaryPrice: project.brief.secondaryPrice,
        cityOrZone: project.brief.cityOrZone,
        contactValue: project.brief.contactValue,
        language: project.language,
        provider: selectedProvider,
      });
      setBatchScripts(res.scripts);
      setBatchMeta(res.meta);
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Erreur lors de la génération.');
    } finally {
      setGeneratingBatch(false);
    }
  };

  const handleDeconstruct = async () => {
    if (!deconstructInput.trim()) {
      setDeconstructError('Collez un script ou concept à découper en 3 Shorts.');
      return;
    }
    setDeconstructing(true);
    setDeconstructError(null);
    try {
      const res = await deconstructToShorts({
        sourceText: deconstructInput,
        productName: project.brief.productName || topicInput,
        language: project.language,
        provider: selectedProvider,
      });
      setDeconstructSummary(res.summary);
      setDeconstructCuts(res.cuts);
    } catch (err) {
      setDeconstructError(err instanceof Error ? err.message : 'Erreur lors du découpage Shorts.');
    } finally {
      setDeconstructing(false);
    }
  };

  const handleGenerateVoice = async () => {
    if (!voiceText.trim()) {
      setVoiceError('Saisissez le texte de la voix-off.');
      return;
    }
    setGeneratingVoice(true);
    setVoiceError(null);
    setAudioInjected(false);
    try {
      const styleMeta = STYLE_OPTIONS.find((s) => s.id === voiceStyleId) || STYLE_OPTIONS[0];
      const res = await generateAiVoiceover({
        text: voiceText,
        voiceName,
        style: styleMeta.prompt,
      });
      setGeneratedAudioUrl(res.audioDataUrl);
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'Erreur synthèse vocale.');
    } finally {
      setGeneratingVoice(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1.5">
            Atelier Scripts Vidéo · Archivage auto dans 03_scripts/ &amp; 05_audio/
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            Scripts vidéo, Shorts viraux, Voix-Off & Storyboard
          </h1>
        </div>

        <button
          type="button"
          onClick={onGoToEditor}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-4 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer whitespace-nowrap"
        >
          <span>Ouvrir l’Éditeur Vidéo</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Pure Video Scripting, Voice Clone & Free AI Tools Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#140F12] border border-white/8 rounded-lg w-fit">
        {(
          [
            { id: 'batch', label: '1. Lot de 5 Scripts', icon: Sparkles },
            { id: 'splitter', label: '2. Découpage 3 Shorts', icon: Scissors },
            { id: 'voiceover', label: '3. Clonage Vocal & Voix-Off', icon: Mic },
            { id: 'storyboard', label: '4. Storyboard 5 Scènes', icon: FileText },
            { id: 'free_tools', label: '5. IA Gratuite (SRT & Vision)', icon: Sparkles },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'bg-[#E11D64] text-white' : 'text-[#B7A6AF] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 5 SCRIPTS */}
      {activeTab === 'batch' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-7">
                <label htmlFor="script-topic" className="block text-xs font-semibold text-white mb-1.5">
                  Sujet ou produit de votre vidéo (1 sujet → 5 angles marketing enregistrés dans 03_scripts/)
                </label>
                <input
                  id="script-topic"
                  type="text"
                  dir="auto"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="Ex : Parfum Oud 100ml à 290 DH, Montre connectée, Coaching..."
                  className="h-11 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-4 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div className="lg:col-span-2">
                <label htmlFor="script-lang" className="block text-xs font-semibold text-white mb-1.5">
                  Langue
                </label>
                <select
                  id="script-lang"
                  value={project.language}
                  onChange={(e) => onChangeLanguage(e.target.value as AdLanguage)}
                  className="h-11 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="french" className="bg-[#140F12]">Français</option>
                  <option value="darija" className="bg-[#140F12]">الدارجة المغربية</option>
                  <option value="bilingual" className="bg-[#140F12]">Darija + FR</option>
                  <option value="english" className="bg-[#140F12]">English</option>
                </select>
              </div>

              <div className="lg:col-span-3">
                <button
                  type="button"
                  onClick={handleGenerateBatch}
                  disabled={generatingBatch}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {generatingBatch ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Génération...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Générer 5 scripts</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-[#9B8992] mr-1">Modèles rapides :</span>
              {[
                { label: 'Parfum Oud 290 DH', topic: 'Parfum Oud Royal 100ml à 290 DH avec livraison 24h partout au Maroc' },
                { label: 'Clinique & Beauté', topic: 'Soin visage & blanchiment dentaire clinique esthétique à Casablanca' },
                { label: 'Immobilier Luxe', topic: 'Appartements haut standing vue mer + visite privée 9:16' },
                { label: 'Agence & Offre B2B', topic: 'Création vidéos Reels + tunnel WhatsApp pour multiplier vos clients B2B' },
                { label: 'Gaming & Stream', topic: 'Setup Gaming Pro & clips viraux Twitch/Kick montés en 9:16' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setTopicInput(preset.topic)}
                  className="rounded-md border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[11px] font-medium text-[#C8B9C1] hover:border-[#E11D64]/60 hover:text-white cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {batchError && <p className="text-xs text-rose-400">{batchError}</p>}
            {batchMeta && (
              <p className="text-xs text-[#A896A0] tabular-nums">
                Archivé dans <strong className="text-white">studio-workspace/03_scripts/</strong> · {batchMeta.providerName} · {batchMeta.latencyMs} ms
              </p>
            )}
          </div>

          {batchScripts.length === 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Script Actif du Projet (Édition Directe)</h2>
                    <p className="text-[11px] text-[#9B8992]">Modifiez directement les textes injectés dans la scène vidéo ou régénérez depuis le brief.</p>
                  </div>
                  <button
                    type="button"
                    onClick={onResetScriptFromBrief}
                    className="h-8 rounded-md border border-white/12 px-2.5 text-[11px] font-medium text-[#E7C796] hover:bg-white/5 cursor-pointer"
                  >
                    Synchro Brief
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#9B8992] mb-1">Accroche Principale (Hook 3s)</label>
                    <input
                      type="text"
                      dir="auto"
                      value={project.script.hookTitle}
                      onChange={(e) => onChangeScript({ hookTitle: e.target.value })}
                      className="h-9 w-full rounded-md border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#9B8992] mb-1">Sous-titre Promesse</label>
                    <input
                      type="text"
                      dir="auto"
                      value={project.script.hookSubtitle}
                      onChange={(e) => onChangeScript({ hookSubtitle: e.target.value })}
                      className="h-9 w-full rounded-md border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {project.script.benefits.slice(0, 4).map((b, i) => (
                    <div key={i}>
                      <label className="block text-[11px] text-[#9B8992] mb-1">Preuve / Bénéfice {i + 1}</label>
                      <input
                        type="text"
                        dir="auto"
                        value={b}
                        onChange={(e) => onChangeBenefit(i, e.target.value)}
                        className="h-9 w-full rounded-md border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <input
                    type="text"
                    dir="auto"
                    value={project.script.ctaHeading}
                    onChange={(e) => onChangeScript({ ctaHeading: e.target.value })}
                    placeholder="Appel à l'action final..."
                    className="h-9 flex-1 min-w-[200px] rounded-md border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={onGoToEditor}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                  >
                    <span>Appliquer &amp; Ouvrir Éditeur</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl bg-[#140F12] border border-white/8 p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <h2 className="text-sm font-semibold text-white">Pipeline Script → Audio → Montage</h2>
                  <p className="text-xs text-[#A896A0] leading-relaxed">
                    Générez 5 angles marketing ci-dessus ou passez directement aux outils spécialisés pour préparer votre bande-son et vos scènes.
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('voiceover')}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D0B0E] px-3.5 py-2.5 text-left hover:border-[#E11D64]/50 cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-semibold text-white">Clonage Vocal &amp; Voix-Off Studio</p>
                        <p className="text-[11px] text-[#9B8992]">Synthèse WAV sauvegardée dans 05_audio/</p>
                      </div>
                      <Mic className="h-4 w-4 text-[#E7C796]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('storyboard')}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D0B0E] px-3.5 py-2.5 text-left hover:border-[#E11D64]/50 cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-semibold text-white">Storyboard 5 Scènes 9:16</p>
                        <p className="text-[11px] text-[#9B8992]">Découpage plan par plan prêt pour WanGP &amp; Éditeur Pro</p>
                      </div>
                      <FileText className="h-4 w-4 text-[#E7C796]" />
                    </button>
                    <button
                      type="button"
                      onClick={onGoToBrief}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0D0B0E] px-3.5 py-2.5 text-left hover:border-[#E11D64]/50 cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-semibold text-white">Modifier le Brief Produit</p>
                        <p className="text-[11px] text-[#9B8992]">Prix, ville, contact WhatsApp &amp; promesse offre</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#9B8992]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {batchScripts.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {batchScripts.map((sc, idx) => {
                const isApplied = appliedScriptId === sc.id;
                return (
                  <div
                    key={sc.id || idx}
                    className="flex flex-col justify-between rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between border-b border-white/8 pb-3">
                        <span className="text-xs font-semibold text-[#E7C796]">
                          0{idx + 1}. {sc.angle || `Angle ${idx + 1}`}
                        </span>
                        <span className="text-[11px] text-[#9B8992]">5 séquences</span>
                      </div>

                      <div dir="auto" className="font-arabic space-y-1">
                        <h3 className="text-base font-bold text-white">{sc.hookTitle}</h3>
                        <p className="text-xs text-[#C7B6BF]">{sc.hookSubtitle}</p>
                      </div>

                      <ul dir="auto" className="space-y-1 text-xs text-[#D6C6CE] font-arabic">
                        {(sc.benefits || []).slice(0, 4).map((b, i) => (
                          <li key={i}>• {b}</li>
                        ))}
                      </ul>

                      {sc.voiceover && (
                        <div className="border-t border-white/6 pt-2.5">
                          <span className="block text-[11px] text-[#9B8992] mb-1">Voix-off :</span>
                          <p dir="auto" className="text-xs text-[#E6DCE0] leading-relaxed font-arabic">
                            {sc.voiceover}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-white/8 pt-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          onApplyScriptToEditor(
                            {
                              hookTitle: sc.hookTitle,
                              hookSubtitle: sc.hookSubtitle,
                              showcaseHeading: sc.showcaseHeading,
                              showcaseSubheading: sc.showcaseSubheading,
                              benefitsHeading: sc.benefitsHeading,
                              benefits: [
                                sc.benefits?.[0] || '',
                                sc.benefits?.[1] || '',
                                sc.benefits?.[2] || '',
                                sc.benefits?.[3] || '',
                              ],
                              offerBadge: sc.offerBadge,
                              ctaHeading: sc.ctaHeading,
                              ctaSubheading: sc.ctaSubheading,
                              tagline: sc.tagline,
                            },
                            topicInput
                          );
                          setAppliedScriptId(sc.id);
                          if (sc.voiceover) setVoiceText(sc.voiceover);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                      >
                        {isApplied ? <Check className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                        <span>{isApplied ? 'Chargé dans l’Éditeur' : 'Charger dans l’Éditeur'}</span>
                      </button>

                      {sc.voiceover && (
                        <button
                          type="button"
                          onClick={() => {
                            setVoiceText(sc.voiceover);
                            setActiveTab('voiceover');
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-medium text-[#E7C796] hover:border-[#E7C796]/50 cursor-pointer"
                        >
                          <Mic className="h-3.5 w-3.5" />
                          <span>Voix-Off</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SHORTS SPLITTER */}
      {activeTab === 'splitter' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
            <label htmlFor="shorts-src" className="block text-xs font-semibold text-white">
              Découper une idée longue ou un script en 3 Shorts / Reels viraux (0–3s Hook)
            </label>
            <textarea
              id="shorts-src"
              rows={4}
              dir="auto"
              value={deconstructInput}
              onChange={(e) => setDeconstructInput(e.target.value)}
              placeholder="Collez ici une description produit, un script long ou un témoignage..."
              className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-3">
              {deconstructError ? (
                <span className="text-xs text-rose-400">{deconstructError}</span>
              ) : (
                <span className="text-xs text-[#9B8992]">Optimisé TikTok, Reels & YouTube Shorts.</span>
              )}
              <button
                type="button"
                onClick={handleDeconstruct}
                disabled={deconstructing}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
              >
                {deconstructing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scissors className="h-4 w-4" />}
                <span>Découper en 3 Shorts</span>
              </button>
            </div>
          </div>

          {deconstructSummary && <p className="text-sm text-[#E7C796] font-medium">{deconstructSummary}</p>}

          {deconstructCuts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {deconstructCuts.map((cut, i) => (
                <div
                  key={cut.id || i}
                  className="flex flex-col justify-between rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4"
                >
                  <div className="space-y-2.5 text-xs text-[#D6C6CE]">
                    <div className="flex items-center justify-between border-b border-white/8 pb-2">
                      <span className="font-semibold text-[#E7C796]">Short 0{i + 1} · {cut.duration}</span>
                      <span className="text-[#9B8992]">{cut.platform}</span>
                    </div>
                    <h3 dir="auto" className="text-sm font-bold text-white font-arabic">{cut.title}</h3>
                    <p dir="auto" className="font-arabic"><strong className="text-white">Hook :</strong> {cut.hook3s}</p>
                    <p dir="auto" className="font-arabic"><strong className="text-white">Visuel :</strong> {cut.visualDirection}</p>
                    <p dir="auto" className="font-arabic"><strong className="text-white">Parlé :</strong> {cut.spokenScript}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyScriptToEditor({
                        ...project.script,
                        hookTitle: cut.hook3s,
                        hookSubtitle: cut.title,
                        ctaHeading: cut.cta || project.script.ctaHeading || 'Commandez maintenant',
                      });
                      setVoiceText(cut.spokenScript);
                    }}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    <span>Envoyer au montage</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VOICE CLONING & VOICE-OVER (AI STUDIO FREE + ELEVENLABS) */}
      {activeTab === 'voiceover' && (
        <VoiceClonePanel
          defaultText={voiceText}
          onApplyAudioToEditor={(audioUrl) => {
            onApplyAudioToEditor(audioUrl);
            setAudioInjected(true);
          }}
        />
      )}

      {/* TAB 4: 5-SCENE STORYBOARD EDITOR */}
      {activeTab === 'storyboard' && (
        <StepScriptStoryboard
          project={project}
          onChangeScript={onChangeScript}
          onChangeBenefit={onChangeBenefit}
          onChangeLanguage={onChangeLanguage}
          onResetScriptFromBrief={onResetScriptFromBrief}
          onBack={onGoToBrief}
          onNext={onGoToEditor}
        />
      )}

      {/* TAB 5: FREE AI TOOLS (AUDIO->SRT + PRODUCT VISION) */}
      {activeTab === 'free_tools' && (
        <FreeAiToolsPanel
          language={project.language}
          onUseAnalyzedProduct={(productName, hook, script) => {
            setTopicInput(productName);
            setVoiceText(script);
            onApplyScriptToEditor(
              {
                ...project.script,
                hookTitle: hook,
                showcaseHeading: productName,
              },
              productName
            );
          }}
        />
      )}
    </div>
  );
}
