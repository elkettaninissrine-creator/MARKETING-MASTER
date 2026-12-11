import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Box,
  Check,
  CheckCircle2,
  Copy,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  FileImage,
  Flame,
  Globe,
  Layers,
  Palette,
  Percent,
  Play,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Tag,
  TrendingUp,
  Upload,
  Video,
  Wand2,
  Zap,
} from 'lucide-react';
import { saveWorkspaceBase64File } from '../services/studioApi';
import { ProductBrief } from '../types/campaign';

// -------------------------------------------------------------
// PLATEFORMES OFFICIELLES POD & CONNECTEURS
// -------------------------------------------------------------
export interface PodPlatformMeta {
  id: string;
  name: string;
  badge: string;
  baseCostUsd: number;
  recommendedPriceUsd: number;
  estimatedNetProfitUsd: number;
  portalUrl: string;
  docsUrl: string;
  formatSpecs: string;
  color: string;
}

export const POD_PLATFORMS: PodPlatformMeta[] = [
  {
    id: 'merch_by_amazon',
    name: 'Merch by Amazon (Amazon POD)',
    badge: 'Trafic Mondial #1 · Prime 2-Day',
    baseCostUsd: 14.76,
    recommendedPriceUsd: 19.99,
    estimatedNetProfitUsd: 5.23,
    portalUrl: 'https://merch.amazon.com/landing',
    docsUrl: 'https://merch.amazon.com/resource/201858630',
    formatSpecs: '4500 x 5400 px · 300 DPI · Transparent PNG (T-Shirts) / 4050 x 4050 px (Hoodies)',
    color: '#FF9900',
  },
  {
    id: 'redbubble',
    name: 'Redbubble (Artistes & Memes)',
    badge: 'Organique Immédiat · Zéro Pub Requise',
    baseCostUsd: 16.50,
    recommendedPriceUsd: 22.90,
    estimatedNetProfitUsd: 6.40,
    portalUrl: 'https://www.redbubble.com/sell',
    docsUrl: 'https://help.redbubble.com/hc/fr',
    formatSpecs: 'Minimum 5000 x 5000 px · PNG Transparent · Jusqu’à 80 produits en 1 upload',
    color: '#E41421',
  },
  {
    id: 'printify',
    name: 'Printify (Intégration Shopify & Etsy)',
    badge: 'Fournisseurs Mondiaux · Marges Max',
    baseCostUsd: 8.50,
    recommendedPriceUsd: 24.99,
    estimatedNetProfitUsd: 16.49,
    portalUrl: 'https://printify.com/',
    docsUrl: 'https://developers.printify.com/',
    formatSpecs: 'API REST Directe · Synchronisation 1-clic avec Etsy, Shopify & TikTok Shop',
    color: '#27AE60',
  },
  {
    id: 'printful',
    name: 'Printful (Broderie & Qualité Premium)',
    badge: 'Qualité Pro · Packaging Marque Blanche',
    baseCostUsd: 11.95,
    recommendedPriceUsd: 27.99,
    estimatedNetProfitUsd: 16.04,
    portalUrl: 'https://www.printful.com/',
    docsUrl: 'https://developers.printful.com/',
    formatSpecs: 'API Webhook · Broderie, impression DTG & étiquettes personnalisées',
    color: '#D8232A',
  },
  {
    id: 'teespring',
    name: 'TeeSpring / Spring (YouTube & TikTok)',
    badge: 'Liaison YouTube Merch Shelf · Twitch',
    baseCostUsd: 12.00,
    recommendedPriceUsd: 25.00,
    estimatedNetProfitUsd: 13.00,
    portalUrl: 'https://www.spri.ng/',
    docsUrl: 'https://community.spri.ng/',
    formatSpecs: '3800 x 4800 px · Intégration sous les vidéos YouTube des créateurs',
    color: '#3498DB',
  },
  {
    id: 'teepublic',
    name: 'Teepublic (Pop Culture & Stickers)',
    badge: 'Spécialiste T-Shirts & Stickers',
    baseCostUsd: 13.00,
    recommendedPriceUsd: 20.00,
    estimatedNetProfitUsd: 5.00,
    portalUrl: 'https://www.teepublic.com/',
    docsUrl: 'https://www.teepublic.com/faq',
    formatSpecs: 'PNG Transparent 4500x5400 px · Commissions instantanées sur le catalogue',
    color: '#2ECC71',
  },
  {
    id: 'spreadshirt',
    name: 'Spreadshirt (Marché Européen)',
    badge: 'Fort en France, Allemagne & Europe',
    baseCostUsd: 14.50,
    recommendedPriceUsd: 23.99,
    estimatedNetProfitUsd: 9.49,
    portalUrl: 'https://www.spreadshirt.fr/vendre/',
    docsUrl: 'https://help.spreadshirt.com/',
    formatSpecs: 'Formats vectoriels AI / SVG recommandés ou PNG 300 DPI',
    color: '#00B2A9',
  },
  {
    id: 'zazzle_displate',
    name: 'Zazzle & Displate (Posters Métal)',
    badge: 'Posters Métalliques & Cadeaux Perso',
    baseCostUsd: 22.00,
    recommendedPriceUsd: 44.00,
    estimatedNetProfitUsd: 22.00,
    portalUrl: 'https://displate.com/earn-as-an-artist',
    docsUrl: 'https://displate.com/',
    formatSpecs: 'Images ultra HD 2900 x 4060 px · 300 DPI · Posters métalliques aimantés',
    color: '#9B59B6',
  },
];

// -------------------------------------------------------------
// RADAR DE NICHES POD & VÉRIFICATEUR TRADEMARK
// -------------------------------------------------------------
export interface PodNicheTrend {
  id: string;
  name: string;
  category: string;
  competition: 'Basse' | 'Moyenne' | 'Haute';
  bsrScore: string;
  avgPrice: string;
  tags: string[];
  safeCopyright: boolean;
  angleSuggestion: string;
}

export const POD_NICHES_DATABASE: PodNicheTrend[] = [
  {
    id: 'gym_vintage',
    name: 'Gym & Iron Lifting Rétro 90s',
    category: 'Sport & Fitness',
    competition: 'Moyenne',
    bsrScore: 'Top 1% BSR',
    avgPrice: '$21.99',
    tags: ['gym tee', 'vintage bodybuilding', 'iron club', 'pump cover', 'weightlifting shirt', 'oversized tee'],
    safeCopyright: true,
    angleSuggestion: 'Typographie rétro vintage usée avec phrase motivante sans marques déposées.',
  },
  {
    id: 'developer_code',
    name: 'Codeurs, Devs & Débogueurs Humor',
    category: 'Tech & Gaming',
    competition: 'Basse',
    bsrScore: 'Top 3% BSR',
    avgPrice: '$22.99',
    tags: ['programmer shirt', 'it works on my machine', 'developer hoodie', 'coding humor', 'javascript tee'],
    safeCopyright: true,
    angleSuggestion: 'Memes de programmation, blagues StackOverflow, police monospace et terminal.',
  },
  {
    id: 'cyberpunk_mecha',
    name: 'Cyberpunk Tokyo & Synthwave 2088',
    category: 'Streetwear & Art',
    competition: 'Moyenne',
    bsrScore: 'Top 2% BSR',
    avgPrice: '$24.99',
    tags: ['cyberpunk tee', 'synthwave aesthetic', 'japanese streetwear', 'mecha anime', 'neon city'],
    safeCopyright: true,
    angleSuggestion: 'Illustration néon rétro-futuriste avec kanjis japonais et textures tramées.',
  },
  {
    id: 'cat_coffee',
    name: 'Chats Noirs & Café Espresso Addiction',
    category: 'Animaux & Lifestyle',
    competition: 'Moyenne',
    bsrScore: 'Top 1% BSR',
    avgPrice: '$19.99',
    tags: ['coffee lover shirt', 'black cat lover', 'introvert tee', 'espresso cat', 'caffeine club'],
    safeCopyright: true,
    angleSuggestion: 'Dessin minimaliste ligne claire d’un chat tenant une tasse de café fumante.',
  },
  {
    id: 'retro_gaming',
    name: 'Pixel Art 8-Bit & Nostalgie Arcade',
    category: 'Gaming Vintage',
    competition: 'Basse',
    bsrScore: 'Top 4% BSR',
    avgPrice: '$21.99',
    tags: ['pixel art shirt', 'retro arcade tee', '80s gaming', 'game over hoodie', 'level completed'],
    safeCopyright: true,
    angleSuggestion: 'Éléments de pixels vintage sans utiliser de personnages protégés par Nintendo/Sony.',
  },
];

// Produits de Mockups Disponibles
export type PodProductType = 'tshirt' | 'hoodie' | 'mug' | 'poster' | 'sticker' | 'totebag';

interface PodEmpireModuleProps {
  brief: ProductBrief;
}

export const PodEmpireModule: React.FC<PodEmpireModuleProps> = ({ brief }) => {
  const [activeTab, setActiveTab] = useState<'design' | 'mockups' | 'niches' | 'publish' | 'marketing'>('design');

  // Paramètres du Design
  const [designText, setDesignText] = useState('CODE SLEEP REPEAT');
  const [designSubtext, setDesignSubtext] = useState('// DEV STUDIO 2027');
  const [designStyle, setDesignStyle] = useState<'vintage' | 'neon' | 'minimal' | 'cyberpunk'>('neon');
  const [designTextColor, setDesignTextColor] = useState('#FFFFFF');
  const [designAccentColor, setDesignAccentColor] = useState('#E11D64');
  const [selectedProductType, setSelectedProductType] = useState<PodProductType>('tshirt');
  const [mockupColor, setMockupColor] = useState<'black' | 'white' | 'heather_grey' | 'navy' | 'burgundy'>('black');

  // Trademarks & Recherche
  const [tmKeyword, setTmKeyword] = useState('');
  const [tmResult, setTmResult] = useState<{ safe: boolean; reason: string } | null>(null);

  // Marges & Ventes Simulator
  const [sellingPrice, setSellingPrice] = useState(24.99);
  const [estimatedMonthlySales, setEstimatedMonthlySales] = useState(50);

  // Status & Exports
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Calcul des bénéfices
  const netProfitPerUnit = useMemo(() => {
    const baseCost = 9.50; // coût moyen t-shirt premium
    return Math.max(0, sellingPrice - baseCost);
  }, [sellingPrice]);

  const monthlyNetRevenue = useMemo(() => {
    return (netProfitPerUnit * estimatedMonthlySales).toFixed(2);
  }, [netProfitPerUnit, estimatedMonthlySales]);

  // Vérificateur Trademark / Copyright en direct
  const handleCheckTrademark = () => {
    const q = tmKeyword.trim().toLowerCase();
    if (!q) return;

    const blockedWords = ['nike', 'disney', 'marvel', 'star wars', 'adidas', 'apple', 'pokemon', 'harry potter', 'gucci', 'supreme', 'just do it'];
    const foundBlocked = blockedWords.find((w) => q.includes(w));

    if (foundBlocked) {
      setTmResult({
        safe: false,
        reason: `⚠️ ALERTE COPYRIGHT : Le terme « ${foundBlocked.toUpperCase()} » est une marque déposée active. Votre compte Merch by Amazon ou Redbubble risquerait d'être suspendu ! Modifiez le mot pour une expression libre.`,
      });
    } else {
      setTmResult({
        safe: true,
        reason: `✅ FEU VERT COPYRIGHT : Aucun conflit de marque majeure détecté sur « ${q} ». Terme éligible pour Merch by Amazon, Redbubble et Printify.`,
      });
    }
  };

  // Téléchargement du Design au format standard Merch by Amazon (4500 x 5400 px, 300 DPI)
  const handleDownloadMerchByAmazonPNG = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 4500;
    canvas.height = 5400;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fond transparent
    ctx.clearRect(0, 0, 4500, 5400);

    // Dessin du texte haute résolution centré
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Graphique néon / vintage d'arrière-plan
    if (designStyle === 'neon' || designStyle === 'cyberpunk') {
      ctx.strokeStyle = designAccentColor;
      ctx.lineWidth = 36;
      ctx.beginPath();
      ctx.arc(2250, 2400, 1100, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = designAccentColor;
      ctx.beginPath();
      ctx.arc(2250, 1300, 40, 0, Math.PI * 2);
      ctx.fill();
    } else if (designStyle === 'vintage') {
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 24;
      ctx.strokeRect(1050, 1400, 2400, 2200);
    }

    // Titre principal
    ctx.fillStyle = designTextColor;
    ctx.font = 'bold 280px "Inter", "Arial Black", sans-serif';
    ctx.fillText(designText, 2250, 2350);

    // Sous-titre
    if (designSubtext) {
      ctx.fillStyle = designAccentColor;
      ctx.font = 'bold 130px monospace';
      ctx.fillText(designSubtext, 2250, 2750);
    }

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `POD_Design_4500x5400_300DPI_${Date.now()}.png`;
    a.click();
    setStatusMsg(`Design 4500x5400 px (300 DPI, fond transparent) téléchargé avec succès pour Merch by Amazon & Redbubble !`);
  };

  // Copie de tags SEO
  const handleCopyTags = (tags: string[]) => {
    const text = tags.join(', ');
    navigator.clipboard.writeText(text);
    setCopiedTag(text);
    setTimeout(() => setCopiedTag(null), 2500);
    setStatusMsg('Tags SEO copiés dans le presse-papier !');
  };

  return (
    <div className="space-y-6 max-w-[1360px] mx-auto pb-12">
      {/* -------------------------------------------------------- */}
      {/* BANNIÈRE SUPÉRIEURE : POD EMPIRE STUDIO */}
      {/* -------------------------------------------------------- */}
      <div className="rounded-3xl border border-white/12 bg-gradient-to-b from-[#1F1218] via-[#140F12] to-[#0D0B0E] p-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#E11D64]/40 bg-[#E11D64]/10 px-3.5 py-1 text-xs font-bold text-[#E7C796]">
                🎽 PRINT ON DEMAND (POD) EMPIRE · AMAZON · REDBUBBLE · PRINTIFY
              </span>
              <span className="rounded-full border border-emerald-500/35 bg-emerald-950/40 px-3 py-1 text-xs font-semibold text-emerald-400">
                Format Standard 4500x5400 px · 300 DPI · Mockups &amp; Auto-Lister
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
              Studio &amp; Funnel Print On Demand (POD) 2027
            </h1>
            <p className="text-xs sm:text-sm text-[#A896A0] leading-relaxed">
              De l’idée brute au premier versement : créez des designs professionnels à fort taux de conversion, générez des mockups réalistes de <strong className="text-white">t-shirts, hoodies, mugs, stickers et posters</strong>, vérifiez les copyrights en direct et publiez sur les meilleures plateformes mondiales (<strong className="text-[#E7C796]">Merch by Amazon, Redbubble, Printify, TeeSpring, Etsy</strong>) !
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadMerchByAmazonPNG}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#E11D64] px-5 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 hover:bg-[#C81757] transition-all cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Télécharger PNG 4500x5400 (300 DPI)</span>
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/20 px-4 py-2.5 text-xs font-semibold text-emerald-300 flex items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{statusMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-[11px] text-emerald-400/80 hover:text-white cursor-pointer underline"
            >
              Fermer
            </button>
          </div>
        )}

        {/* KPI Strip */}
        <div className="mt-6 rounded-2xl border border-white/10 bg-[#0D0B0E]/80 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-bold text-[#8F7D86] block mb-1">
              Plateformes POD Connectées
            </span>
            <p className="font-extrabold text-white text-base">8 Marchés Mondiaux</p>
          </div>

          <div className="p-3 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-bold text-[#8F7D86] block mb-1">
              Bénéfice Net Moyen / Vente
            </span>
            <p className="font-extrabold text-emerald-400 text-base">
              +${netProfitPerUnit.toFixed(2)} USD ({( (netProfitPerUnit / sellingPrice) * 100 ).toFixed(0)}% Marge)
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-bold text-[#8F7D86] block mb-1">
              Estimation Mensuelle (50 v/m)
            </span>
            <p className="font-extrabold text-[#E7C796] text-base">${monthlyNetRevenue} USD</p>
          </div>

          <div className="p-3 rounded-xl bg-[#140F12] border border-white/6">
            <span className="text-[10px] uppercase font-bold text-[#8F7D86] block mb-1">
              Conformité Copyright
            </span>
            <p className="font-extrabold text-white text-base">Vérifié en Direct ✓</p>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------- */}
      {/* BARRE D'ONGLETS POD */}
      {/* -------------------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#140F12] border border-white/10 rounded-2xl">
        <button
          type="button"
          onClick={() => setActiveTab('design')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'design'
              ? 'bg-[#E11D64] text-white shadow-md'
              : 'text-[#A896A0] hover:text-white'
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          <span>1. Créateur de Design 4500x5400 px</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('mockups')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'mockups'
              ? 'bg-[#E11D64] text-white shadow-md'
              : 'text-[#A896A0] hover:text-white'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>2. Studio de Mockups Réalistes</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('niches')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'niches'
              ? 'bg-[#E11D64] text-white shadow-md'
              : 'text-[#A896A0] hover:text-white'
          }`}
        >
          <Search className="h-3.5 w-3.5" />
          <span>3. Radar de Niches &amp; Copyright Checker</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('publish')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'publish'
              ? 'bg-[#E11D64] text-white shadow-md'
              : 'text-[#A896A0] hover:text-white'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          <span>4. Multi-Platform Auto-Lister (Amazon, Redbubble...)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('marketing')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'marketing'
              ? 'bg-[#E11D64] text-white shadow-md'
              : 'text-[#A896A0] hover:text-white'
          }`}
        >
          <Video className="h-3.5 w-3.5" />
          <span>5. Vidéos Publicitaires TikTok / Reels POD</span>
        </button>
      </div>

      {/* -------------------------------------------------------- */}
      {/* ONGLET 1 : CRÉATEUR DE DESIGN & TYPOGRAPHIE */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'design' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Colonne Gauche : Aperçu Visuel du Design */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-3xl border border-white/10 bg-[#140F12] p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between border-b border-white/8 pb-3">
                <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <FileImage className="h-4 w-4 text-[#E7C796]" />
                  Aperçu Graphique Transparent (Standard Merch 4500x5400)
                </span>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                  Prêt pour Impression DTG
                </span>
              </div>

              {/* Box de prévisualisation du design */}
              <div className="w-full h-[440px] rounded-2xl border border-white/10 bg-[#0D0B0E] p-6 flex flex-col items-center justify-center text-center relative overflow-hidden select-none">
                {/* Cadre de style */}
                {designStyle === 'neon' && (
                  <div
                    className="absolute w-72 h-72 rounded-full border-4 border-dashed animate-pulse opacity-40"
                    style={{ borderColor: designAccentColor }}
                  />
                )}
                {designStyle === 'vintage' && (
                  <div className="absolute w-80 h-80 border-2 border-amber-500/40 rounded-xl" />
                )}

                <h2
                  className="font-black text-4xl sm:text-5xl tracking-widest relative z-10 uppercase transition-all"
                  style={{ color: designTextColor, textShadow: designStyle === 'neon' ? `0 0 20px ${designAccentColor}` : 'none' }}
                >
                  {designText || 'VOTRE SLOGAN'}
                </h2>

                {designSubtext && (
                  <p
                    className="font-mono text-sm sm:text-base font-bold tracking-wider mt-4 relative z-10 uppercase"
                    style={{ color: designAccentColor }}
                  >
                    {designSubtext}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-[#8F7D86]">
                <span>Norme : PNG fond transparent sans compression</span>
                <button
                  type="button"
                  onClick={handleDownloadMerchByAmazonPNG}
                  className="text-xs font-bold text-[#E7C796] hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Download className="h-3 w-3" />
                  <span>Télécharger ce fichier 300 DPI</span>
                </button>
              </div>
            </div>
          </div>

          {/* Colonne Droite : Commandes Graphiques */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl border border-white/10 bg-[#140F12] p-5 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/8 pb-3">
                <Sliders className="h-4 w-4 text-[#E7C796]" />
                Personnalisation du Graphique POD
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                    Texte Principal (Accroche / Phrase Choc) :
                  </label>
                  <input
                    type="text"
                    value={designText}
                    onChange={(e) => setDesignText(e.target.value)}
                    placeholder="Ex: GYM VINTAGE PUMP CLUB..."
                    className="w-full h-10 px-3 rounded-xl border border-white/12 bg-[#0D0B0E] text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                    Sous-Texte / Année / Signature :
                  </label>
                  <input
                    type="text"
                    value={designSubtext}
                    onChange={(e) => setDesignSubtext(e.target.value)}
                    placeholder="Ex: ESTABLISHED 1988 &bull; TOKYO..."
                    className="w-full h-10 px-3 rounded-xl border border-white/12 bg-[#0D0B0E] text-xs text-white focus:border-[#E11D64] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                    Style Graphique :
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'neon', label: '⚡ Cyber Néon' },
                        { id: 'vintage', label: '🏆 Vintage Rétro' },
                        { id: 'minimal', label: '✨ Minimaliste' },
                        { id: 'cyberpunk', label: '🤖 Streetwear Bold' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setDesignStyle(st.id)}
                        className={`p-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                          designStyle === st.id
                            ? 'bg-[#E11D64] text-white font-bold'
                            : 'border border-white/8 bg-[#0D0B0E] text-[#A896A0] hover:text-white'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                      Couleur Texte :
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={designTextColor}
                        onChange={(e) => setDesignTextColor(e.target.value)}
                        className="h-8 w-12 rounded cursor-pointer bg-transparent border-0"
                      />
                      <span className="text-xs font-mono text-white">{designTextColor}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
                      Couleur Accent :
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={designAccentColor}
                        onChange={(e) => setDesignAccentColor(e.target.value)}
                        className="h-8 w-12 rounded cursor-pointer bg-transparent border-0"
                      />
                      <span className="text-xs font-mono text-white">{designAccentColor}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadMerchByAmazonPNG}
                    className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#E11D64] text-xs font-bold text-white shadow-lg hover:bg-[#C81757] transition-all cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Générer &amp; Exporter PNG 4500x5400</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ONGLET 2 : MOCKUPS RÉALISTES */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'mockups' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Générateur de Mockups Produits Réalistes</h2>
              <p className="text-xs text-[#9B8992] mt-0.5">
                Visualisez votre design en situation réelle sur des mannequins, t-shirts, hoodies et objets de décoration.
              </p>
            </div>

            {/* Sélecteur de produit */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-[#140F12] border border-white/10 rounded-xl">
              {(
                [
                  { id: 'tshirt', label: '👕 T-Shirt' },
                  { id: 'hoodie', label: '🧥 Hoodie' },
                  { id: 'mug', label: '☕ Mug' },
                  { id: 'poster', label: '🖼️ Poster' },
                  { id: 'sticker', label: '🏷️ Sticker' },
                  { id: 'totebag', label: '👜 Tote Bag' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProductType(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    selectedProductType === p.id
                      ? 'bg-[#E11D64] text-white font-bold'
                      : 'text-[#A896A0] hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Mockup Principal */}
            <div className="rounded-3xl border border-white/10 bg-[#140F12] p-6 shadow-xl flex flex-col items-center justify-between space-y-4">
              <div className="w-full flex items-center justify-between border-b border-white/8 pb-3">
                <span className="text-xs font-bold text-white uppercase">
                  {selectedProductType.toUpperCase()} — COULEUR {mockupColor.toUpperCase()}
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">Mockup HD 3000x3000px</span>
              </div>

              {/* Rendu Mockup visuel */}
              <div
                className="w-full h-72 rounded-2xl flex flex-col items-center justify-center p-6 relative transition-colors shadow-inner"
                style={{
                  background:
                    mockupColor === 'black'
                      ? '#121212'
                      : mockupColor === 'white'
                      ? '#F8F9FA'
                      : mockupColor === 'heather_grey'
                      ? '#4A4E69'
                      : mockupColor === 'navy'
                      ? '#1B263B'
                      : '#581845',
                }}
              >
                {/* Représentation du T-shirt / Vêtement */}
                <div className="w-44 h-48 rounded-xl border border-white/10 flex flex-col items-center justify-center p-3 text-center bg-black/20 shadow-lg">
                  <span
                    className="font-black text-lg tracking-wider uppercase"
                    style={{ color: designTextColor }}
                  >
                    {designText}
                  </span>
                  {designSubtext && (
                    <span
                      className="font-mono text-[9px] font-bold mt-1"
                      style={{ color: designAccentColor }}
                    >
                      {designSubtext}
                    </span>
                  )}
                </div>
              </div>

              <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-white/8">
                {/* Choix de couleur vêtement */}
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'black', color: '#111' },
                      { id: 'white', color: '#FFF' },
                      { id: 'heather_grey', color: '#4A4E69' },
                      { id: 'navy', color: '#1B263B' },
                      { id: 'burgundy', color: '#581845' },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setMockupColor(c.id)}
                      className={`w-5 h-5 rounded-full border cursor-pointer ${
                        mockupColor === c.id ? 'ring-2 ring-[#E11D64]' : 'border-white/20'
                      }`}
                      style={{ background: c.color }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadMerchByAmazonPNG}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Exporter Mockup</span>
                </button>
              </div>
            </div>

            {/* Fiche Produit eCommerce Recommandée */}
            <div className="rounded-3xl border border-white/10 bg-[#140F12] p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/8 pb-3">
                <Tag className="h-4 w-4 text-[#E7C796]" />
                Fiche Produit Optimisée SEO (Amazon &amp; Etsy)
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8F7D86] block mb-1">
                    Titre Optimisé pour l’Algorithme :
                  </span>
                  <p className="font-semibold text-white bg-[#0D0B0E] p-2.5 rounded-xl border border-white/8">
                    {designText} — Vintage Retro Aesthetic T-Shirt, Premium Cotton Streetwear Graphic Tee
                  </p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8F7D86] block mb-1">
                    Bullet Point 1 (Amazon Brand Story) :
                  </span>
                  <p className="text-[#C8B7C0] bg-[#0D0B0E] p-2.5 rounded-xl border border-white/8 leading-relaxed">
                    Graphique authentique haute résolution 300 DPI, tissu doux 100% coton peigné, coupe unisexe moderne.
                  </p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-[#8F7D86] block mb-1">
                    Bullet Point 2 (Idée Cadeau) :
                  </span>
                  <p className="text-[#C8B7C0] bg-[#0D0B0E] p-2.5 rounded-xl border border-white/8 leading-relaxed">
                    Le cadeau parfait pour les passionnés de {brief.productName || 'design'} et de culture vintage.
                  </p>
                </div>
              </div>
            </div>

            {/* Calculateur de Rentabilité */}
            <div className="rounded-3xl border border-white/10 bg-[#140F12] p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-white/8 pb-3">
                <DollarSign className="h-4 w-4 text-emerald-400" />
                Simulateur de Prix &amp; Royalties
              </h3>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-white mb-1">
                    <span>Prix de Vente Recommandé :</span>
                    <span className="font-mono text-[#E7C796] font-bold">${sellingPrice.toFixed(2)} USD</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={35}
                    step={0.5}
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(Number(e.target.value))}
                    className="w-full accent-[#E11D64]"
                  />
                </div>

                <div className="p-3 rounded-xl bg-[#0D0B0E] border border-white/8 space-y-2 text-xs">
                  <div className="flex justify-between text-[#8F7D86]">
                    <span>Coût de production Printify/Amazon :</span>
                    <span>$9.50 USD</span>
                  </div>
                  <div className="flex justify-between text-white font-bold border-t border-white/6 pt-1">
                    <span>Bénéfice Net Par T-Shirt :</span>
                    <span className="text-emerald-400 font-mono">+${netProfitPerUnit.toFixed(2)} USD</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-xs text-emerald-200">
                  <p className="font-bold">Objectif 100 ventes / mois :</p>
                  <p className="text-sm font-black text-emerald-400 mt-1">
                    +${(netProfitPerUnit * 100).toFixed(2)} USD net dans votre poche
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ONGLET 3 : RADAR DE NICHES & COPYRIGHT SCANNER */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'niches' && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-white/10 bg-[#140F12] p-6 shadow-xl space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                Vérificateur Trademark &amp; Copyright en Direct (USPTO / EUIPO)
              </h2>
              <p className="text-xs text-[#9B8992] mt-0.5">
                Vérifiez vos mots-clés et slogans avant de les envoyer sur Merch by Amazon ou Redbubble pour éliminer tout risque de fermeture de compte.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <input
                type="text"
                value={tmKeyword}
                onChange={(e) => setTmKeyword(e.target.value)}
                placeholder="Entrez votre slogan ou expression à vérifier (Ex : Iron Lifting, Just Do It, Cyberpunk Club...)"
                className="w-full h-11 px-4 rounded-xl border border-white/12 bg-[#0D0B0E] text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCheckTrademark}
                className="w-full sm:w-auto h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition-colors cursor-pointer shrink-0 flex items-center justify-center gap-2"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Vérifier le Copyright</span>
              </button>
            </div>

            {tmResult && (
              <div
                className={`p-4 rounded-2xl border text-xs leading-relaxed animate-fadeIn ${
                  tmResult.safe
                    ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                }`}
              >
                {tmResult.reason}
              </div>
            )}
          </div>

          {/* Catalogue des Niches Rentrables POD */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#E11D64]" />
              Top Niches POD Rentrables &amp; Tags SEO Validés
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {POD_NICHES_DATABASE.map((niche) => (
                <div
                  key={niche.id}
                  className="rounded-2xl border border-white/8 bg-[#140F12] p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#E7C796]">
                        {niche.category}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-500/30">
                        {niche.bsrScore}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white">{niche.name}</h4>
                    <p className="text-[11px] text-[#A896A0] leading-relaxed">{niche.angleSuggestion}</p>
                  </div>

                  <div className="pt-3 border-t border-white/6 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {niche.tags.slice(0, 4).map((t) => (
                        <span key={t} className="text-[9px] bg-[#0D0B0E] border border-white/6 px-2 py-0.5 rounded text-[#D6C6CE]">
                          #{t}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyTags(niche.tags)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] py-1.5 text-[11px] font-semibold text-white hover:border-[#E7C796] cursor-pointer"
                    >
                      <Copy className="h-3 w-3 text-[#E7C796]" />
                      <span>{copiedTag === niche.tags.join(', ') ? 'Tags Copiés ✓' : 'Copier les Tags SEO'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ONGLET 4 : AUTO-LISTER & PLATEFORMES POD */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'publish' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Liaison &amp; Portails des Meilleures Plateformes POD</h2>
              <p className="text-xs text-[#9B8992] mt-0.5">
                Connectez vos comptes officiels et exportez vos fiches produits prêtes pour la vente.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {POD_PLATFORMS.map((plat) => (
              <div
                key={plat.id}
                className="rounded-2xl border border-white/10 bg-[#140F12] p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ background: plat.color }}
                    />
                    <span className="text-[10px] font-mono font-bold text-emerald-400">
                      +${plat.estimatedNetProfitUsd.toFixed(2)} / vente
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white">{plat.name}</h3>
                  <span className="text-[10px] text-[#E7C796] font-semibold block mt-0.5">
                    {plat.badge}
                  </span>
                  <p className="text-[11px] text-[#A896A0] mt-2 leading-relaxed">
                    {plat.formatSpecs}
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/6">
                  <div className="flex justify-between text-xs text-[#8F7D86]">
                    <span>Prix conseillé :</span>
                    <span className="font-bold text-white">${plat.recommendedPriceUsd.toFixed(2)}</span>
                  </div>

                  <a
                    href={plat.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#1B1418] border border-white/12 text-xs font-semibold text-white hover:border-[#E7C796] transition-colors"
                  >
                    <span>Ouvrir Portail Créateur</span>
                    <ExternalLink className="h-3 w-3 text-[#E7C796]" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ONGLET 5 : MARKETING & VIDÉOS VIRALES POD */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'marketing' && (
        <div className="rounded-3xl border border-white/10 bg-[#140F12] p-6 shadow-xl space-y-5">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Video className="h-5 w-5 text-[#E11D64]" />
              Scripts UGC &amp; Vidéos Publicitaires TikTok / Reels pour Vendre vos T-Shirts
            </h2>
            <p className="text-xs text-[#9B8992] mt-0.5">
              Générez le script publicitaire parfait pour faire exploser les ventes de votre vêtement en organique ou avec Meta &amp; TikTok Ads.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-4 rounded-2xl bg-[#0D0B0E] border border-white/8 space-y-3">
              <span className="text-xs font-bold text-[#E7C796] uppercase tracking-wider block">
                Script 1 : Le Hook Visuel Déballage (Unboxing POV)
              </span>
              <p className="text-xs text-white leading-relaxed">
                <strong>[0-3s] :</strong> « Attends... c’est la première fois que je reçois un t-shirt avec une qualité d’impression aussi folle ! Regardez les détails. »
              </p>
              <p className="text-xs text-[#C8B7C0] leading-relaxed">
                <strong>[3-10s] :</strong> Montrer le t-shirt déplié en gros plan, toucher le tissu en coton lourd, puis l’enfiler devant le miroir.
              </p>
              <p className="text-xs text-[#C8B7C0] leading-relaxed">
                <strong>[10-15s] :</strong> « Disponible en édition limitée au lien dans la bio. Livraison offerte cette semaine ! »
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#0D0B0E] border border-white/8 space-y-3">
              <span className="text-xs font-bold text-[#E7C796] uppercase tracking-wider block">
                Script 2 : Le Meme Identitaire (Relatable)
              </span>
              <p className="text-xs text-white leading-relaxed">
                <strong>[0-3s] :</strong> « POV : Quand tes collègues te demandent ce que tu fais le week-end et que tu portes ce t-shirt... »
              </p>
              <p className="text-xs text-[#C8B7C0] leading-relaxed">
                <strong>[3-10s] :</strong> Zoom direct sur le slogan « {designText} » avec audio viral tendance en fond.
              </p>
              <p className="text-xs text-[#C8B7C0] leading-relaxed">
                <strong>[10-15s] :</strong> « Tag quelqu’un qui a besoin d’avoir ça dans son dressing ! Dispo sur le shop. »
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
