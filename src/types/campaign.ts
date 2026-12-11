export type FunnelStep =
  | 'category'
  | 'copilot'
  | 'product'
  | 'api'
  | 'autopilot'
  | 'workflows-app'
  | 'script'
  | 'studio'
  | 'pro-editor'
  | 'publish'
  | 'office'
  | 'crm'
  | 'streaming'
  | 'agents'
  | 'skills'
  | 'automation'
  | 'pc-access'
  | 'call-center'
  | 'websites'
  | 'business'
  | 'dev-studio'
  | 'hr'
  | 'clickup'
  | 'ml-brain'
  | 'gaming'
  | 'android-bridge'
  | 'finance-trading'
  | 'studio-3d'
  | 'pod'
  | 'media-buying'
  | 'wa-sender-maps'
  | 'account'
  | 'admin'
  | 'settings'
  | 'custom-module';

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
  isHero?: boolean;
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

export interface BusinessCategoryProfile {
  key: string;
  title: string;
  objective: string;
  marketingTone: string;
  recommendedFormat: AdFormat;
  recommendedTheme: AdThemeId;
  recommendedPlatforms: string[];
  hookTemplates: string[];
  copilotDirective: string;
  crmFocus: string;
  // Dimensions de Style & Personnalisation avancée 2027
  styleVibe?: string;
  targetAudience?: string;
  editingPacing?: AdPacing;
  automationLevel?: 'auto' | 'hybrid' | 'pro';
  accentColor?: string;
  voiceStyle?: string;
  socialPriority?: string;
  selectedPersonaLabel?: string;
}

export interface CampaignProject {
  id: string;
  name: string;
  updatedAt: number;
  businessProfile?: BusinessCategoryProfile;
  brief: ProductBrief;
  script: AdScriptCopy;
  language: AdLanguage;
  format: AdFormat;
  themeId: AdThemeId;
  pacing: AdPacing;
  customDurationSec?: number;
  exportQuality?: VideoExportQuality;
  voiceEngine?: 'elevenlabs' | 'aistudio';
  musicMode?: 'none' | 'luxury' | 'energetic' | 'ambient';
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

export interface CustomAppModule {
  id: string;
  label: string;
  kind: 'ai-tool' | 'checklist' | 'notes' | 'embed';
  description: string;
  systemPrompt?: string;
  items?: Array<{ id: string; text: string; done: boolean }>;
  content?: string;
  url?: string;
  createdAt?: string;
}

export interface AppBuilderConfig {
  appName: string;
  tagline: string;
  accentColor: string;
  goldColor: string;
  announcementBanner: string;
  hiddenTabs: string[];
  customModules: CustomAppModule[];
  updatedAt?: string;
}
