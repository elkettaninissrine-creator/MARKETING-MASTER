import { ArrowRight, RefreshCw, Sparkles } from 'lucide-react';
import { NICHE_OPTIONS } from '../data/presets';
import {
  AdLanguage,
  CampaignProject,
  ConversionChannel,
  ProductBrief,
} from '../types/campaign';

interface StepProductBriefProps {
  project: CampaignProject;
  onChangeBrief: (patch: Partial<ProductBrief>) => void;
  onChangeLanguage: (lang: AdLanguage) => void;
  onRegenerateAndContinue: () => void;
  onOpenApiStudio: () => void;
}

const CHANNEL_OPTIONS: { id: ConversionChannel; label: string; placeholder: string }[] = [
  { id: 'whatsapp', label: 'WhatsApp', placeholder: '06 XX XX XX XX' },
  { id: 'website', label: 'Site Web / Boutique', placeholder: 'www.votre-boutique.com' },
  { id: 'instagram', label: 'Instagram DM', placeholder: '@votre_compte' },
  { id: 'phone', label: 'Appel Direct', placeholder: '+212 6 XX XX XX XX' },
];

export function StepProductBrief({
  project,
  onChangeBrief,
  onChangeLanguage,
  onRegenerateAndContinue,
  onOpenApiStudio,
}: StepProductBriefProps) {
  const { brief, language } = project;
  const activeChannel =
    CHANNEL_OPTIONS.find((c) => c.id === brief.conversionChannel) || CHANNEL_OPTIONS[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1.5">
            Étape 1 · Brief produit vierge · Valable pour tout secteur
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            Décrivez votre produit, offre et canal de vente
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenApiStudio}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#E7C796]/40 bg-[#1A1317] px-4 text-xs sm:text-sm font-semibold text-[#E7C796] transition-colors hover:bg-[#E7C796]/10 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>Générer 5 scripts via API Studio</span>
          </button>

          <button
            type="button"
            onClick={onRegenerateAndContinue}
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#C81757] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Continuer vers le montage</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-white mb-4">01. Identité du produit</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="brief-brand" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Nom de la marque / boutique
                </label>
                <input
                  id="brief-brand"
                  type="text"
                  value={brief.brandName}
                  onChange={(e) => onChangeBrief({ brandName: e.target.value })}
                  placeholder="Entrez votre nom de marque"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="brief-product" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Nom du produit ou service
                </label>
                <input
                  id="brief-product"
                  type="text"
                  dir="auto"
                  value={brief.productName}
                  onChange={(e) => onChangeBrief({ productName: e.target.value })}
                  placeholder="Entrez votre produit ou offre"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="brief-niche" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Catégorie / Secteur
                </label>
                <select
                  id="brief-niche"
                  value={brief.niche}
                  onChange={(e) =>
                    onChangeBrief({ niche: e.target.value as ProductBrief['niche'] })
                  }
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white focus:border-[#E11D64] focus:outline-none"
                >
                  {NICHE_OPTIONS.map((n) => (
                    <option key={n.id} value={n.id} className="bg-[#140F12]">
                      {n.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="brief-spec" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Caractéristique clé / Spécification
                </label>
                <input
                  id="brief-spec"
                  type="text"
                  dir="auto"
                  value={brief.keySpec}
                  onChange={(e) => onChangeBrief({ keySpec: e.target.value })}
                  placeholder="Ex : 100 ml, Garantie 2 ans, Édition 2026..."
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-white/8 pt-6">
            <h2 className="text-sm font-semibold text-white mb-4">02. Offre & prix</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="brief-hero-price" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Prix principal mis en avant
                </label>
                <input
                  id="brief-hero-price"
                  type="text"
                  value={brief.heroPrice}
                  onChange={(e) => onChangeBrief({ heroPrice: e.target.value })}
                  placeholder="Ex : 299 DH ou 39 €"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm font-semibold text-[#E7C796] tabular-nums focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="brief-hero-label" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Détail de l’offre principale
                </label>
                <input
                  id="brief-hero-label"
                  type="text"
                  dir="auto"
                  value={brief.heroOfferLabel}
                  onChange={(e) => onChangeBrief({ heroOfferLabel: e.target.value })}
                  placeholder="Ex : Pack 2 pièces · Livraison offerte"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="brief-sec-price" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Option secondaire (facultatif)
                </label>
                <input
                  id="brief-sec-price"
                  type="text"
                  value={brief.secondaryPrice}
                  onChange={(e) => onChangeBrief({ secondaryPrice: e.target.value })}
                  placeholder="Ex : 199 DH"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="brief-sec-label" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Libellé option secondaire
                </label>
                <input
                  id="brief-sec-label"
                  type="text"
                  dir="auto"
                  value={brief.secondaryOfferLabel}
                  onChange={(e) => onChangeBrief({ secondaryOfferLabel: e.target.value })}
                  placeholder="Ex : Format standard"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-white/8 pt-6">
            <h2 className="text-sm font-semibold text-white mb-4">03. Promesse, zone & contact</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="brief-promise" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Résultat promis au client
                </label>
                <input
                  id="brief-promise"
                  type="text"
                  dir="auto"
                  value={brief.keyPromise}
                  onChange={(e) => onChangeBrief({ keyPromise: e.target.value })}
                  placeholder="Ex : Un résultat pro en 2 minutes"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="brief-city" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Ville / Zone de livraison
                </label>
                <input
                  id="brief-city"
                  type="text"
                  dir="auto"
                  value={brief.cityOrZone}
                  onChange={(e) => onChangeBrief({ cityOrZone: e.target.value })}
                  placeholder="Ex : Casablanca · Livraison partout"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Canal de commande
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {CHANNEL_OPTIONS.map((ch) => {
                    const active = brief.conversionChannel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onChangeBrief({ conversionChannel: ch.id })}
                        className={`h-9 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-[#E11D64] bg-[#E11D64]/18 text-white'
                            : 'border-white/10 bg-[#0D0B0E] text-[#B7A6AF] hover:text-white'
                        }`}
                      >
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="brief-contact" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Numéro / Lien ({activeChannel.label})
                </label>
                <input
                  id="brief-contact"
                  type="text"
                  value={brief.contactValue}
                  onChange={(e) => onChangeBrief({ contactValue: e.target.value })}
                  placeholder={activeChannel.placeholder}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm font-medium text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6">
            <h2 className="text-sm font-semibold text-white mb-1.5">Langue de génération</h2>
            <p className="text-xs text-[#A896A0] mb-4">
              Choisissez la langue utilisée pour votre script vidéo, votre voix-off IA et vos publications sociales.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'french', label: 'Français' },
                  { id: 'darija', label: 'الدارجة المغربية' },
                  { id: 'bilingual', label: 'Darija + FR' },
                  { id: 'english', label: 'English' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLanguage(opt.id)}
                  className={`h-10 rounded-lg border px-3 text-xs font-semibold font-arabic transition-colors cursor-pointer whitespace-nowrap ${
                    language === opt.id
                      ? 'border-[#E11D64] bg-[#E11D64]/18 text-white'
                      : 'border-white/10 bg-[#0D0B0E] text-[#B7A6AF] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRegenerateAndContinue}
              className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E7C796]/40 bg-[#1C1519] text-xs font-semibold text-[#E7C796] transition-colors hover:bg-[#E7C796]/10 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Remplir le storyboard depuis ce brief</span>
            </button>
          </div>

          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-3">
            <h2 className="text-sm font-semibold text-white">Besoin d’idées virales ?</h2>
            <p className="text-xs text-[#A896A0] leading-relaxed">
              Ouvrez l’onglet <strong>API Studio</strong> pour générer automatiquement 5 angles de scripts différents, découper votre contenu en 3 Shorts et créer une voix-off IA gratuite.
            </p>
            <button
              type="button"
              onClick={onOpenApiStudio}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ouvrir API Studio Gratuit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
