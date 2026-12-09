import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import { getSceneSegments, HOOK_FORMULAS } from '../data/presets';
import { AdLanguage, AdScriptCopy, CampaignProject } from '../types/campaign';

interface StepScriptStoryboardProps {
  project: CampaignProject;
  onChangeScript: (patch: Partial<AdScriptCopy>) => void;
  onChangeBenefit: (index: number, value: string) => void;
  onChangeLanguage: (lang: AdLanguage) => void;
  onResetScriptFromBrief: () => void;
  onBack: () => void;
  onNext: () => void;
}

function estimateReadSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1.5, Number((words / 2.6).toFixed(1)));
}

export function StepScriptStoryboard({
  project,
  onChangeScript,
  onChangeBenefit,
  onChangeLanguage,
  onResetScriptFromBrief,
  onBack,
  onNext,
}: StepScriptStoryboardProps) {
  const { brief, script, language, pacing } = project;
  const segments = getSceneSegments(pacing);

  const totalVoiceText = [
    script.hookTitle,
    script.hookSubtitle,
    script.showcaseHeading,
    script.benefitsHeading,
    ...script.benefits,
    script.offerBadge,
    brief.heroPrice,
    brief.heroOfferLabel,
    script.ctaHeading,
    script.tagline,
  ].join(' ');
  const estimatedReadSec = estimateReadSeconds(totalVoiceText);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1.5">
            Étape 2 sur 4 · Storyboard 5 séquences · Lecture estimée {estimatedReadSec}s
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            Affinez votre script scène par scène
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#140F12] px-4 text-xs font-semibold text-[#D6C6CE] transition-colors hover:border-white/25 hover:text-white cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Brief produit</span>
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
          >
            <span>Passer au Studio Vidéo</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Top Toolbar: Language + Hook Formulas */}
      <div className="rounded-xl bg-[#140F12] border border-white/8 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <span className="block text-xs font-semibold text-white mb-2">
            Formules d’accroche haute rétention (Scène 1)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {HOOK_FORMULAS.map((formula) => (
              <button
                key={formula.id}
                type="button"
                onClick={() => {
                  const res = formula.build(brief, language);
                  onChangeScript({ hookTitle: res.title, hookSubtitle: res.subtitle });
                }}
                className="h-9 rounded-lg border border-white/10 bg-[#1B1418] px-3 text-xs font-medium text-[#E6DCE0] transition-colors hover:border-[#E11D64]/60 hover:text-white cursor-pointer whitespace-nowrap"
              >
                {formula.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'darija', label: 'الدارجة' },
              { id: 'french', label: 'Français' },
              { id: 'bilingual', label: 'Darija + FR' },
              { id: 'english', label: 'English' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeLanguage(opt.id)}
              className={`h-9 rounded-lg px-3 text-xs font-semibold font-arabic transition-colors cursor-pointer whitespace-nowrap ${
                language === opt.id
                  ? 'bg-[#E11D64] text-white'
                  : 'border border-white/10 bg-[#0D0B0E] text-[#B7A6AF] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            type="button"
            onClick={onResetScriptFromBrief}
            title="Régénérer tout le script depuis le brief"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs font-medium text-[#E7C796] hover:border-[#E7C796]/50 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Régénérer</span>
          </button>
        </div>
      </div>

      {/* 5-Scene Storyboard Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scene 1: Hook */}
        <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">{segments[0].title}</h2>
              <p className="text-xs text-[#9B8992]">{segments[0].purpose}</p>
            </div>
            <span className="font-mono text-xs text-[#E7C796] tabular-nums">
              {segments[0].start.toFixed(1)}s – {segments[0].end.toFixed(1)}s
            </span>
          </div>

          <div>
            <label htmlFor="sc-hook-title" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
              Phrase d’accroche principale
            </label>
            <input
              id="sc-hook-title"
              type="text"
              dir="auto"
              value={script.hookTitle}
              onChange={(e) => onChangeScript({ hookTitle: e.target.value })}
              className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sc-hook-sub" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
              Sous-titre explicatif
            </label>
            <input
              id="sc-hook-sub"
              type="text"
              dir="auto"
              value={script.hookSubtitle}
              onChange={(e) => onChangeScript({ hookSubtitle: e.target.value })}
              className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
            />
          </div>
        </div>

        {/* Scene 2: Showcase */}
        <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">{segments[1].title}</h2>
              <p className="text-xs text-[#9B8992]">{segments[1].purpose}</p>
            </div>
            <span className="font-mono text-xs text-[#E7C796] tabular-nums">
              {segments[1].start.toFixed(1)}s – {segments[1].end.toFixed(1)}s
            </span>
          </div>

          <div>
            <label htmlFor="sc-show-head" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
              Titre galerie / variantes
            </label>
            <input
              id="sc-show-head"
              type="text"
              dir="auto"
              value={script.showcaseHeading}
              onChange={(e) => onChangeScript({ showcaseHeading: e.target.value })}
              className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sc-show-sub" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
              Légende sous les visuels
            </label>
            <input
              id="sc-show-sub"
              type="text"
              dir="auto"
              value={script.showcaseSubheading}
              onChange={(e) => onChangeScript({ showcaseSubheading: e.target.value })}
              className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
            />
          </div>
        </div>

        {/* Scene 3: Benefits */}
        <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">{segments[2].title}</h2>
              <p className="text-xs text-[#9B8992]">{segments[2].purpose}</p>
            </div>
            <span className="font-mono text-xs text-[#E7C796] tabular-nums">
              {segments[2].start.toFixed(1)}s – {segments[2].end.toFixed(1)}s
            </span>
          </div>

          <div>
            <label htmlFor="sc-ben-head" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
              Titre section avantages
            </label>
            <input
              id="sc-ben-head"
              type="text"
              dir="auto"
              value={script.benefitsHeading}
              onChange={(e) => onChangeScript({ benefitsHeading: e.target.value })}
              className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {script.benefits.map((b, idx) => (
              <input
                key={idx}
                type="text"
                dir="auto"
                aria-label={`Argument ${idx + 1}`}
                value={b}
                onChange={(e) => onChangeBenefit(idx, e.target.value)}
                className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            ))}
          </div>
        </div>

        {/* Scenes 4 & 5: Offer + CTA */}
        <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/8 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {segments[3].title} & {segments[4].title}
              </h2>
              <p className="text-xs text-[#9B8992]">
                Offre {brief.heroPrice} et appel à l’action final ({brief.contactValue})
              </p>
            </div>
            <span className="font-mono text-xs text-[#E7C796] tabular-nums">
              {segments[3].start.toFixed(1)}s – {segments[4].end.toFixed(1)}s
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="sc-offer-badge" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                Mention d’urgence / offre
              </label>
              <input
                id="sc-offer-badge"
                type="text"
                dir="auto"
                value={script.offerBadge}
                onChange={(e) => onChangeScript({ offerBadge: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sc-cta-head" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                Bouton d’action final
              </label>
              <input
                id="sc-cta-head"
                type="text"
                dir="auto"
                value={script.ctaHeading}
                onChange={(e) => onChangeScript({ ctaHeading: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sc-cta-sub" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                Ligne livraison / zone
              </label>
              <input
                id="sc-cta-sub"
                type="text"
                dir="auto"
                value={script.ctaSubheading}
                onChange={(e) => onChangeScript({ ctaSubheading: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sc-tagline" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                Signature de marque
              </label>
              <input
                id="sc-tagline"
                type="text"
                dir="auto"
                value={script.tagline}
                onChange={(e) => onChangeScript({ tagline: e.target.value })}
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
