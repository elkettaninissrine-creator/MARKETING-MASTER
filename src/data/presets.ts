import {
  AdFormat,
  AdLanguage,
  AdPacing,
  AdScriptCopy,
  AdTheme,
  AdThemeId,
  CampaignProject,
  PlatformPost,
  ProductBrief,
  ProductNiche,
  SceneSegment,
} from '../types/campaign';

export const NICHE_OPTIONS: { id: ProductNiche; label: string; defaultHashtags: string[] }[] = [
  { id: 'beaute', label: 'Beauté & Coiffure', defaultHashtags: ['#beaute', '#beauty', '#skincare', '#promo'] },
  { id: 'mode', label: 'Mode & Accessoires', defaultHashtags: ['#mode', '#fashion', '#style', '#shopping'] },
  { id: 'parfum', label: 'Parfums & Cosmétiques', defaultHashtags: ['#parfum', '#fragrance', '#luxe', '#cosmetique'] },
  { id: 'tech', label: 'Tech & Gadgets', defaultHashtags: ['#tech', '#gadget', '#innovation', '#promo'] },
  { id: 'maison', label: 'Maison & Déco', defaultHashtags: ['#deco', '#maison', '#interieur', '#design'] },
  { id: 'food', label: 'Food & Restauration', defaultHashtags: ['#food', '#gourmand', '#livraison', '#fresh'] },
  { id: 'service', label: 'Services & Local', defaultHashtags: ['#service', '#offre', '#qualite', '#contact'] },
];

export const FORMAT_SPECS: Record<
  AdFormat,
  {
    label: string;
    platforms: string;
    width: number;
    height: number;
    aspectClass: string;
    maxPreviewClass: string;
  }
> = {
  '9:16': {
    label: '9:16',
    platforms: 'TikTok · Reels · Shorts · Statut',
    width: 720,
    height: 1280,
    aspectClass: 'aspect-[9/16]',
    maxPreviewClass: 'max-w-[300px] sm:max-w-[325px]',
  },
  '4:5': {
    label: '4:5',
    platforms: 'Instagram Feed · Facebook Ads',
    width: 720,
    height: 900,
    aspectClass: 'aspect-[4/5]',
    maxPreviewClass: 'max-w-[380px] sm:max-w-[410px]',
  },
  '1:1': {
    label: '1:1',
    platforms: 'Carrousel Meta · LinkedIn · Catalogue',
    width: 900,
    height: 900,
    aspectClass: 'aspect-square',
    maxPreviewClass: 'max-w-[420px] sm:max-w-[460px]',
  },
  '16:9': {
    label: '16:9',
    platforms: 'YouTube · Facebook In-Stream · Web',
    width: 1280,
    height: 720,
    aspectClass: 'aspect-video',
    maxPreviewClass: 'max-w-full',
  },
};

export const AD_THEMES: Record<AdThemeId, AdTheme> = {
  'noir-rose': {
    id: 'noir-rose',
    label: 'Noir & Rose Luxe',
    bg: '#070507',
    surface: '#161014',
    accent: '#E11D64',
    accentSoft: 'rgba(225, 29, 100, 0.25)',
    gold: '#E7C796',
    textPrimary: '#FFFFFF',
    textMuted: '#D6C6CE',
    cardBg: 'rgba(18, 12, 16, 0.90)',
    cardBorder: 'rgba(231, 199, 150, 0.34)',
  },
  champagne: {
    id: 'champagne',
    label: 'Or Champagne',
    bg: '#090806',
    surface: '#191511',
    accent: '#C99653',
    accentSoft: 'rgba(201, 150, 83, 0.24)',
    gold: '#F2DCBA',
    textPrimary: '#FFFDF9',
    textMuted: '#D7CBC0',
    cardBg: 'rgba(22, 18, 13, 0.90)',
    cardBorder: 'rgba(242, 220, 186, 0.36)',
  },
  'minimal-light': {
    id: 'minimal-light',
    label: 'Studio Clair',
    isLight: true,
    bg: '#F7F4F1',
    surface: '#FFFFFF',
    accent: '#181417',
    accentSoft: 'rgba(24, 20, 23, 0.08)',
    gold: '#9B6B3B',
    textPrimary: '#151214',
    textMuted: '#5A5056',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    cardBorder: 'rgba(21, 18, 20, 0.14)',
  },
  'cobalt-tech': {
    id: 'cobalt-tech',
    label: 'Cobalt Moderne',
    bg: '#070A12',
    surface: '#111827',
    accent: '#2563EB',
    accentSoft: 'rgba(37, 99, 235, 0.26)',
    gold: '#93C5FD',
    textPrimary: '#F8FAFC',
    textMuted: '#CBD5E1',
    cardBg: 'rgba(15, 23, 42, 0.90)',
    cardBorder: 'rgba(147, 197, 253, 0.30)',
  },
};

export function getRenderDimensions(
  format: AdFormat,
  quality: '720p' | '1080p' | '4k' = '1080p'
): { width: number; height: number } {
  const base = FORMAT_SPECS[format];
  const scale = quality === '4k' ? 2 : quality === '1080p' ? 1.5 : 1;
  return {
    width: Math.round((base.width * scale) / 2) * 2,
    height: Math.round((base.height * scale) / 2) * 2,
  };
}

export function getSceneSegments(pacing: AdPacing, customDurationSec?: number): SceneSegment[] {
  if (pacing === 'custom' && customDurationSec && customDurationSec >= 5) {
    const total = Number(customDurationSec);
    const s1 = Number((total * 0.28).toFixed(2));
    const s2 = Number((total * 0.56).toFixed(2));
    const s3 = Number((total * 0.72).toFixed(2));
    const s4 = Number((total * 0.86).toFixed(2));
    return [
      { id: 'hook', title: '1. Accroche', purpose: 'Capte l’attention', start: 0, end: s1 },
      { id: 'showcase', title: '2. Visuels', purpose: 'Défilement illimité', start: s1, end: s2 },
      { id: 'benefits', title: '3. Preuves', purpose: 'Bénéfices clés', start: s2, end: s3 },
      { id: 'offer', title: '4. Offre Prix', purpose: 'Offre principale', start: s3, end: s4 },
      { id: 'cta', title: '5. Action', purpose: 'Contact & commande', start: s4, end: total },
    ];
  }
  if (pacing === 'extended') {
    return [
      { id: 'hook', title: '1. Accroche', purpose: 'Storytelling & démo', start: 0, end: 8.5 },
      { id: 'showcase', title: '2. Visuels', purpose: 'Galerie complète', start: 8.5, end: 18.0 },
      { id: 'benefits', title: '3. Preuves', purpose: 'Bénéfices détaillés', start: 18.0, end: 22.5 },
      { id: 'offer', title: '4. Offre Prix', purpose: 'Offre irrésistible', start: 22.5, end: 26.5 },
      { id: 'cta', title: '5. Action', purpose: 'Conversion finale', start: 26.5, end: 30.0 },
    ];
  }
  if (pacing === 'fast') {
    return [
      { id: 'hook', title: '1. Accroche', purpose: 'Capte l’attention en 3s', start: 0, end: 4.5 },
      { id: 'showcase', title: '2. Visuels', purpose: 'Montre vos médias', start: 4.5, end: 8.7 },
      { id: 'benefits', title: '3. Preuves', purpose: 'Bénéfices clés', start: 8.7, end: 11.1 },
      { id: 'offer', title: '4. Offre Prix', purpose: 'Déclic achat', start: 11.1, end: 13.3 },
      { id: 'cta', title: '5. Action', purpose: 'Contact & conversion', start: 13.3, end: 15.2 },
    ];
  }
  return [
    { id: 'hook', title: '1. Accroche', purpose: 'Capte l’attention & démo', start: 0, end: 6.2 },
    { id: 'showcase', title: '2. Visuels', purpose: 'Défilement de vos médias', start: 6.2, end: 11.8 },
    { id: 'benefits', title: '3. Preuves', purpose: '4 bénéfices clés', start: 11.8, end: 14.6 },
    { id: 'offer', title: '4. Offre Prix', purpose: 'Offre principale', start: 14.6, end: 17.4 },
    { id: 'cta', title: '5. Action', purpose: 'Contact & commande', start: 17.4, end: 20.2 },
  ];
}

export function getTotalDuration(pacing: AdPacing, customDurationSec?: number): number {
  const segs = getSceneSegments(pacing, customDurationSec);
  return segs[segs.length - 1].end;
}

export interface HookFormula {
  id: string;
  label: string;
  build: (brief: ProductBrief, lang: AdLanguage) => { title: string; subtitle: string };
}

export const HOOK_FORMULAS: HookFormula[] = [
  {
    id: 'desire',
    label: 'Question Désir',
    build: (b, lang) => {
      const target = b.keyPromise || b.productName || 'un résultat immédiat';
      const brand = b.brandName || 'Votre Marque';
      if (lang === 'darija') {
        return {
          title: `باغي/باغية ${target}؟`,
          subtitle: `مع ${brand} — ${b.keySpec || 'جودة ممتازة'}`,
        };
      }
      if (lang === 'english') {
        return {
          title: `Ready for ${target}?`,
          subtitle: `${brand} · ${b.keySpec || 'Premium edition'}`,
        };
      }
      return {
        title: `Envie de ${target} ?`,
        subtitle: `Découvrez ${b.productName || 'notre produit'} par ${brand}`,
      };
    },
  },
  {
    id: 'shock-offer',
    label: 'Offre Choc',
    build: (b, lang) => {
      const price = b.heroPrice || 'Offre Spéciale';
      if (lang === 'darija') {
        return {
          title: `عرض استثنائي: ${price} فقط!`,
          subtitle: `${b.productName || 'المنتج'} (${b.heroOfferLabel || 'عرض محدود'})`,
        };
      }
      if (lang === 'english') {
        return {
          title: `Special Offer: Only ${price}!`,
          subtitle: `${b.productName || 'Featured Product'} · ${b.heroOfferLabel || 'Limited pack'}`,
        };
      }
      return {
        title: `Offre Spéciale : ${price} seulement !`,
        subtitle: `${b.productName || 'Votre produit'} — ${b.heroOfferLabel || 'Pack limité'}`,
      };
    },
  },
  {
    id: 'problem-solution',
    label: 'Problème → Solution',
    build: (b, lang) => {
      if (lang === 'darija') {
        return {
          title: `الحل الأسهل: ${b.productName || 'منتجنا الجديد'}`,
          subtitle: `${b.keySpec || 'نتيجة فورية'} · ${b.brandName || ''}`,
        };
      }
      if (lang === 'english') {
        return {
          title: `The effortless upgrade: ${b.productName || 'New Release'}`,
          subtitle: `${b.keySpec || 'Built to perform'}`,
        };
      }
      return {
        title: `La solution immédiate : ${b.productName || 'Votre produit'}`,
        subtitle: `${b.keySpec || 'Qualité supérieure'} · Résultat dès aujourd’hui`,
      };
    },
  },
  {
    id: 'social-proof',
    label: 'Best-Seller',
    build: (b, lang) => {
      const zone = b.cityOrZone || 'partout';
      if (lang === 'darija') {
        return {
          title: `الأكثر طلباً في ${zone}`,
          subtitle: `${b.productName || 'المنتج'} · ${b.heroPrice || ''}`,
        };
      }
      if (lang === 'english') {
        return {
          title: `Top rated in ${zone}`,
          subtitle: `${b.productName || 'Product'} · ${b.keySpec || ''}`,
        };
      }
      return {
        title: `Notre best-seller (${zone})`,
        subtitle: `${b.productName || 'Votre produit'} · Stock limité`,
      };
    },
  },
];

export function generateScriptsForProduct(brief: ProductBrief, lang: AdLanguage): AdScriptCopy {
  const brand = brief.brandName.trim() || 'VOTRE MARQUE';
  const product = brief.productName.trim() || 'Votre Produit';
  const spec = brief.keySpec.trim() || 'Édition Premium';
  const zone = brief.cityOrZone.trim() || 'Livraison rapide';

  const channelCta: Record<ProductBrief['conversionChannel'], Record<AdLanguage, string>> = {
    whatsapp: {
      darija: 'طلبي دابا عبر واتساب',
      french: 'Commandez sur WhatsApp',
      bilingual: 'Commandez · واتساب',
      english: 'Order on WhatsApp',
    },
    website: {
      darija: 'طلبي الآن من الموقع',
      french: 'Commandez en ligne',
      bilingual: 'Commandez · الموقع',
      english: 'Shop Online Now',
    },
    instagram: {
      darija: 'تواصل معنا في الخاص',
      french: 'Commandez en message privé',
      bilingual: 'DM Instagram · الخاص',
      english: 'DM Us to Order',
    },
    phone: {
      darija: 'اتصل بنا للطلب دابا',
      french: 'Appelez pour commander',
      bilingual: 'Appelez · اتصل دابا',
      english: 'Call Now to Order',
    },
  };

  if (lang === 'darija') {
    return {
      hookTitle: brief.keyPromise ? `باغي/باغية ${brief.keyPromise}؟` : `اكتشف ${product}`,
      hookSubtitle: `${product} (${spec}) من ${brand}`,
      showcaseHeading: 'اكتشف الموديلات المتوفرة',
      showcaseSubheading: `${product} · ${spec}`,
      benefitsHeading: `علاش تختار ${brand}؟`,
      benefits: [
        spec,
        brief.keyPromise || 'جودة ممتازة ونتيجة فورية',
        'تصميم عملي وسهل الاستعمال',
        `توصيل سريع · ${zone}`,
      ],
      offerBadge: brief.urgencyText || 'عرض خاص لفترة محدودة',
      ctaHeading: channelCta[brief.conversionChannel].darija,
      ctaSubheading: `متوفر الآن · ${zone}`,
      tagline: `${brand} · الجودة أولاً`,
    };
  }

  if (lang === 'english') {
    return {
      hookTitle: brief.keyPromise || `Meet ${product}`,
      hookSubtitle: `${spec} · Crafted by ${brand}`,
      showcaseHeading: 'Explore the Collection',
      showcaseSubheading: `${product} · ${spec}`,
      benefitsHeading: `Why Choose ${brand}?`,
      benefits: [
        spec,
        brief.keyPromise || 'Immediate standout results',
        'Designed for everyday reliability',
        `Fast delivery · ${zone}`,
      ],
      offerBadge: brief.urgencyText || 'Limited-Time Offer',
      ctaHeading: channelCta[brief.conversionChannel].english,
      ctaSubheading: `Available now · ${zone}`,
      tagline: `${brand} · Built to impress`,
    };
  }

  if (lang === 'bilingual') {
    return {
      hookTitle: brief.keyPromise || `${product} · ${spec}`,
      hookSubtitle: `${brand} · جودة عالية ونتيجة فورية`,
      showcaseHeading: 'Nos Modèles · الموديلات المتوفرة',
      showcaseSubheading: `${product} · ${spec}`,
      benefitsHeading: `Qualité ${brand}`,
      benefits: [
        spec,
        brief.keyPromise || 'Qualité premium · جودة مضمونة',
        'Simple et rapide à utiliser',
        `${zone} · توصيل سريع`,
      ],
      offerBadge: brief.urgencyText || 'Offre Spéciale · عرض خاص',
      ctaHeading: channelCta[brief.conversionChannel].bilingual,
      ctaSubheading: `${zone}`,
      tagline: `${brand} · Excellence`,
    };
  }

  return {
    hookTitle: brief.keyPromise || `Découvrez ${product}`,
    hookSubtitle: `${product} (${spec}) — par ${brand}`,
    showcaseHeading: 'Découvrez vos visuels',
    showcaseSubheading: `${product} · ${spec}`,
    benefitsHeading: `Pourquoi choisir ${brand} ?`,
    benefits: [
      spec,
      brief.keyPromise || 'Qualité sélectionnée',
      'Simple, rapide et efficace',
      `Livraison · ${zone}`,
    ],
    offerBadge: brief.urgencyText || 'Offre Spéciale Limitée',
    ctaHeading: channelCta[brief.conversionChannel].french,
    ctaSubheading: `Disponible · ${zone}`,
    tagline: `${brand}`,
  };
}

export function createBlankProject(index = 1): CampaignProject {
  const brief: ProductBrief = {
    productName: '',
    brandName: '',
    niche: 'mode',
    cityOrZone: '',
    keySpec: '',
    targetAudience: '',
    conversionChannel: 'whatsapp',
    contactValue: '',
    heroPrice: '',
    heroOfferLabel: '',
    secondaryPrice: '',
    secondaryOfferLabel: '',
    urgencyText: '',
    coreProblem: '',
    keyPromise: '',
  };

  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: index === 1 ? 'Projet vierge' : `Projet ${index}`,
    updatedAt: Date.now(),
    brief,
    script: {
      hookTitle: '',
      hookSubtitle: '',
      showcaseHeading: '',
      showcaseSubheading: '',
      benefitsHeading: '',
      benefits: ['', '', '', ''],
      offerBadge: '',
      ctaHeading: '',
      ctaSubheading: '',
      tagline: '',
    },
    language: 'french',
    format: '9:16',
    themeId: 'noir-rose',
    pacing: 'fast',
    videoSrc: null,
    audioSrc: null,
    logoSrc: null,
    variants: [],
    heroVariantId: '',
    includeAudio: true,
  };
}

function sanitizeWhatsAppPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (digits.startsWith('0') && digits.length === 10) {
    return `212${digits.slice(1)}`;
  }
  return digits;
}

export function buildPlatformPosts(
  project: CampaignProject,
  aiOverrides?: Record<string, { headline?: string; caption?: string; hashtags?: string; quickReply?: string }> | null
): PlatformPost[] {
  const { brief, script, language } = project;
  const brand = brief.brandName.trim() || 'Votre Marque';
  const product = brief.productName.trim() || 'Votre Produit';
  const spec = brief.keySpec.trim() || 'Édition Spéciale';
  const heroPrice = brief.heroPrice.trim() || 'Prix promo';
  const heroLabel = brief.heroOfferLabel.trim() || 'Offre principale';
  const zone = brief.cityOrZone.trim() || 'Livraison rapide';
  const contact = brief.contactValue.trim() || 'Lien en bio / Message privé';

  const nicheMeta = NICHE_OPTIONS.find((n) => n.id === brief.niche) || NICHE_OPTIONS[0];
  const brandTag = `#${brand.replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '') || 'Marque'}`;
  const tags = [brandTag, ...nicheMeta.defaultHashtags].join(' ');
  const isRtl = language === 'darija';

  const activeBenefits = script.benefits.filter((b) => b.trim().length > 0);
  const benefitsBullets =
    activeBenefits.length > 0
      ? activeBenefits.map((b) => `• ${b}`).join('\n')
      : `• ${spec}\n• Qualité garantie\n• Livraison rapide`;

  const priceBlock = brief.secondaryPrice.trim()
    ? `• ${brief.secondaryOfferLabel || 'Standard'} : ${brief.secondaryPrice}\n• ${heroLabel} : ${heroPrice}`
    : `• ${heroLabel} : ${heroPrice}`;

  const waDigits = sanitizeWhatsAppPhone(brief.contactValue);
  const prefilledWaMsg = encodeURIComponent(
    isRtl
      ? `سلام ${brand}، مهتم بالعرض ديال ${product} (${heroPrice})`
      : `Bonjour ${brand}, je souhaite commander ${product} (${heroPrice}).`
  );
  const waUrl = waDigits ? `https://wa.me/${waDigits}?text=${prefilledWaMsg}` : undefined;

  const hook = script.hookTitle.trim() || `Découvrez ${product}`;
  const sub = script.hookSubtitle.trim() || `${spec} par ${brand}`;
  const cta = script.ctaHeading.trim() || 'Commandez maintenant';
  const badge = script.offerBadge.trim() || 'Offre spéciale';

  const fallbackMain = isRtl
    ? `${hook}\n\n${sub}\n\nالمميزات:\n${benefitsBullets}\n\n${badge}:\n${priceBlock}\n\n📍 ${zone}\n📲 ${cta}: ${contact}`
    : `${hook}\n\n${sub}\n\nPoints forts :\n${benefitsBullets}\n\n${badge} :\n${priceBlock}\n\nZone : ${zone}\n${cta} : ${contact}`;

  const fallbackReply = isRtl
    ? `سلام ومرحبا بيك مع ${brand} ❤️\nشكراً على اهتمامك بـ ${product} (${spec}).\n${priceBlock}\nشنو العرض اللي ناسبك؟`
    : `Bonjour et bienvenue chez ${brand} !\nMerci pour votre intérêt pour ${product} (${spec}).\n${priceBlock}\nQuelle option souhaitez-vous réserver ?`;

  return [
    {
      id: 'tiktok',
      platform: 'TikTok',
      recommendedFormat: '9:16',
      aspectHint: 'Vertical 9:16 · 15s · Accroche 0–3s',
      caption: aiOverrides?.tiktok?.caption || `${hook}\n${product} (${spec}) — ${heroPrice}\n${cta} : ${contact}`,
      hashtags: aiOverrides?.tiktok?.hashtags || `${tags} #TikTokShop #PourToi`,
      dir: isRtl ? 'rtl' : 'ltr',
    },
    {
      id: 'instagram',
      platform: 'Instagram Reels & Feed',
      recommendedFormat: '9:16',
      aspectHint: 'Reels 9:16 ou Feed 4:5 · Couverture PNG',
      caption: aiOverrides?.instagram?.caption || fallbackMain,
      hashtags: aiOverrides?.instagram?.hashtags || `${tags} #Reels #Instagram`,
      dir: isRtl ? 'rtl' : 'ltr',
    },
    {
      id: 'facebook',
      platform: 'Facebook & Meta Ads',
      recommendedFormat: '4:5',
      aspectHint: '4:5 ou 1:1 · Prêt Meta Ads Manager',
      headline: aiOverrides?.facebook?.headline || `${product} · ${heroPrice} (${heroLabel})`,
      caption: aiOverrides?.facebook?.caption || fallbackMain,
      hashtags: aiOverrides?.facebook?.hashtags || tags,
      dir: isRtl ? 'rtl' : 'ltr',
    },
    {
      id: 'whatsapp',
      platform: 'WhatsApp Business',
      recommendedFormat: '9:16',
      aspectHint: 'Statut 9:16 + Lien direct + Réponse rapide',
      caption: aiOverrides?.whatsapp?.caption || fallbackMain,
      quickReply: aiOverrides?.whatsapp?.quickReply || fallbackReply,
      hashtags: '',
      actionUrl: waUrl,
      actionLabel: waUrl ? 'Tester le lien WhatsApp' : undefined,
      dir: isRtl ? 'rtl' : 'ltr',
    },
    {
      id: 'youtube',
      platform: 'YouTube Shorts & In-Stream',
      recommendedFormat: '16:9',
      aspectHint: 'Shorts 9:16 ou In-Stream 16:9',
      headline: aiOverrides?.youtube?.headline || `${product} (${spec}) — ${heroPrice} | ${brand}`,
      caption: aiOverrides?.youtube?.caption || `${hook}\n\n${fallbackMain}`,
      hashtags: aiOverrides?.youtube?.hashtags || `${tags} #Shorts`,
      dir: isRtl ? 'rtl' : 'ltr',
    },
    {
      id: 'snapchat',
      platform: 'Snapchat & Pinterest',
      recommendedFormat: '9:16',
      aspectHint: 'Plein écran 9:16 · Lien / Swipe-Up',
      headline: aiOverrides?.snapchat?.headline || `${spec} · ${heroPrice}`,
      caption: aiOverrides?.snapchat?.caption || `${hook}\n${heroLabel} : ${heroPrice}\n${cta} : ${contact}`,
      hashtags: aiOverrides?.snapchat?.hashtags || tags,
      dir: isRtl ? 'rtl' : 'ltr',
    },
  ];
}

export function buildExportPackText(
  project: CampaignProject,
  aiOverrides?: Record<string, { headline?: string; caption?: string; hashtags?: string; quickReply?: string }> | null
): string {
  const posts = buildPlatformPosts(project, aiOverrides);
  const segs = getSceneSegments(project.pacing);

  const lines: string[] = [
    `==========================================================`,
    `PACK CAMPAGNE — ${(project.brief.brandName || 'MA MARQUE').toUpperCase()}`,
    `Produit : ${project.brief.productName || 'Non défini'} (${project.brief.keySpec || '-'})`,
    `Offre : ${project.brief.heroPrice || '-'} (${project.brief.heroOfferLabel || '-'})`,
    `Zone : ${project.brief.cityOrZone || '-'}`,
    `Contact : ${project.brief.contactValue || '-'}`,
    `==========================================================`,
    ``,
    `--- STORYBOARD VIDÉO (${getTotalDuration(project.pacing).toFixed(1)}s) ---`,
    `[${segs[0].start}s–${segs[0].end}s] ACCROCHE : ${project.script.hookTitle} / ${project.script.hookSubtitle}`,
    `[${segs[1].start}s–${segs[1].end}s] VISUELS : ${project.script.showcaseHeading}`,
    `[${segs[2].start}s–${segs[2].end}s] PREUVES : ${project.script.benefits.filter(Boolean).join(' | ')}`,
    `[${segs[3].start}s–${segs[3].end}s] OFFRE : ${project.script.offerBadge} — ${project.brief.heroPrice}`,
    `[${segs[4].start}s–${segs[4].end}s] CTA : ${project.script.ctaHeading} (${project.brief.contactValue})`,
    ``,
  ];

  posts.forEach((p) => {
    lines.push(`--- ${p.platform.toUpperCase()} (${p.recommendedFormat}) ---`);
    if (p.headline) lines.push(`Titre : ${p.headline}`);
    lines.push(p.caption);
    if (p.hashtags) lines.push(p.hashtags);
    if (p.quickReply) lines.push(`\n[Réponse rapide] :\n${p.quickReply}`);
    if (p.actionUrl) lines.push(`Lien direct : ${p.actionUrl}`);
    lines.push(``);
  });

  return lines.join('\n');
}
