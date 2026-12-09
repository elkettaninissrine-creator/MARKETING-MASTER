export type FunnelStep = 'copilot' | 'product' | 'api' | 'autopilot' | 'script' | 'studio' | 'pro-editor' | 'publish';

export type AdFormat = '9:16' | '4:5' | '1:1' | '16:9';
export type AdLanguage = 'darija' | 'french' | 'bilingual' | 'english';
export type AdThemeId = 'noir-rose' | 'champagne' | 'minimal-light' | 'cobalt-tech';
export type AdPacing = 'fast' | 'full' | 'extended' | 'custom';
export type VideoExportQuality = '720p' | '1080p' | '4k';

export type ProductNiche =
  | 'beaute'
  | 'mode'
  | 'parfum'
  | 'tech'
  | 'maison'
  | 'food'
  | 'service';

export type ConversionChannel = 'whatsapp' | 'website' | 'instagram' | 'phone';

export interface MediaVariant {
  id: string;
  label: string;
  sublabel: string;
  swatch: string;
  swatchSecondary?: string;
  src: string;
  included: boolean;
}

export interface ProductBrief {
  productName: string;
  brandName: string;
  niche: ProductNiche;
  cityOrZone: string;
  keySpec: string;
  targetAudience: string;
  conversionChannel: ConversionChannel;
  contactValue: string;
  heroPrice: string;
  heroOfferLabel: string;
  secondaryPrice: string;
  secondaryOfferLabel: string;
  urgencyText: string;
  coreProblem: string;
  keyPromise: string;
}

export interface AdScriptCopy {
  hookTitle: string;
  hookSubtitle: string;
  showcaseHeading: string;
  showcaseSubheading: string;
  benefitsHeading: string;
  benefits: [string, string, string, string];
  offerBadge: string;
  ctaHeading: string;
  ctaSubheading: string;
  tagline: string;
}

export interface AdTheme {
  id: AdThemeId;
  label: string;
  isLight?: boolean;
  bg: string;
  surface: string;
  accent: string;
  accentSoft: string;
  gold: string;
  textPrimary: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
}

export interface SceneSegment {
  id: 'hook' | 'showcase' | 'benefits' | 'offer' | 'cta';
  title: string;
  purpose: string;
  start: number;
  end: number;
}

export interface CampaignProject {
  id: string;
  name: string;
  updatedAt: number;
  brief: ProductBrief;
  script: AdScriptCopy;
  language: AdLanguage;
  format: AdFormat;
  themeId: AdThemeId;
  pacing: AdPacing;
  customDurationSec?: number;
  exportQuality?: VideoExportQuality;
  videoSrc: string | null;
  audioSrc: string | null;
  logoSrc: string | null;
  variants: MediaVariant[];
  heroVariantId: string;
  includeAudio: boolean;
}

export interface PlatformPost {
  id: 'tiktok' | 'instagram' | 'facebook' | 'whatsapp' | 'youtube' | 'snapchat';
  platform: string;
  recommendedFormat: AdFormat;
  aspectHint: string;
  headline?: string;
  caption: string;
  hashtags: string;
  quickReply?: string;
  actionUrl?: string;
  actionLabel?: string;
  dir: 'rtl' | 'ltr';
}
