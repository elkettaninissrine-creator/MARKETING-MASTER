import fs from 'fs';
import path from 'path';
import { extractJsonSafely, FreeProviderId, generateWithFreeRouter } from './freeLlmRouter.ts';
import { saveTextToWorkspaceFolder } from './workspaceFolders.ts';
import { getSocialWebhooksForPlatforms } from './socialConnections.ts';

export type PublishPlatformId =
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'whatsapp'
  | 'snapchat'
  | 'linkedin'
  | 'x'
  | 'pinterest'
  | 'telegram';

export type PublishScheduleMode = 'manual' | 'auto';
export type PublishFrequency = 'once' | 'every_6h' | 'every_12h' | 'daily' | '3x_week' | 'weekly';
export type CampaignObjectiveId = 'sales' | 'awareness' | 'messages' | 'traffic';

export const DEFAULT_PLATFORM_PLACEMENTS: Record<PublishPlatformId, string[]> = {
  facebook: ['reel', 'story', 'pub'],
  instagram: ['reel', 'story'],
  tiktok: ['video', 'spark_ads'],
  youtube: ['shorts'],
  whatsapp: ['status', 'broadcast'],
  snapchat: ['spotlight', 'story'],
  linkedin: ['video_post'],
  x: ['video_post'],
  pinterest: ['video_pin'],
  telegram: ['channel_post'],
};

export const VALID_PLATFORMS: PublishPlatformId[] = [
  'facebook',
  'instagram',
  'tiktok',
  'youtube',
  'whatsapp',
  'snapchat',
  'linkedin',
  'x',
  'pinterest',
  'telegram',
];

export interface ScheduledPublication {
  id: string;
  title: string;
  mode: PublishScheduleMode;
  platforms: PublishPlatformId[];
  platformPlacements: Partial<Record<PublishPlatformId, string[]>>;
  campaignObjective: CampaignObjectiveId;
  autoGeneratePerPlacement: boolean;
  autoPlannedByAi?: boolean;
  aiStrategyNote?: string;
  scheduledAt: string;
  frequency: PublishFrequency;
  enabled: boolean;
  status: 'scheduled' | 'publishing' | 'published' | 'error';
  topic: string;
  brandName: string;
  heroPrice: string;
  language: 'darija' | 'french' | 'bilingual' | 'english';
  headline: string;
  caption: string;
  hashtags: string;
  placementCopies?: Record<string, { headline: string; caption: string; hashtags: string }>;
  webhookUrl: string;
  exportFileUrl?: string;
  publishCount: number;
  lastPublishedAt: string | null;
  lastError: string | null;
  createdAt: string;
}

const SCHEDULE_FILE = path.resolve(process.cwd(), '.adflow-publish-schedule.json');
let publications: ScheduledPublication[] = [];
let loopStarted = false;
const activePublishIds = new Set<string>();

function isSafeWebhook(urlStr: string): boolean {
  if (!urlStr) return false;
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('169.254.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function normalizePlacements(
  platforms: PublishPlatformId[],
  raw?: Partial<Record<PublishPlatformId, string[]>>
): Partial<Record<PublishPlatformId, string[]>> {
  const result: Partial<Record<PublishPlatformId, string[]>> = {};
  for (const p of platforms) {
    const list = raw?.[p];
    if (Array.isArray(list) && list.length > 0) {
      result[p] = list.map((s) => String(s).trim()).filter(Boolean);
    } else {
      result[p] = [...(DEFAULT_PLATFORM_PLACEMENTS[p] || ['post'])];
    }
  }
  return result;
}

function loadSchedule(): void {
  try {
    if (fs.existsSync(SCHEDULE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SCHEDULE_FILE, 'utf-8')) as ScheduledPublication[];
      if (Array.isArray(parsed)) {
        publications = parsed.map((item) => ({
          ...item,
          platformPlacements: normalizePlacements(item.platforms || ['tiktok'], item.platformPlacements),
          campaignObjective: item.campaignObjective || 'sales',
          autoGeneratePerPlacement:
            item.autoGeneratePerPlacement !== undefined ? item.autoGeneratePerPlacement : item.mode === 'auto',
        }));
      }
    }
  } catch {
    publications = [];
  }
}

function saveSchedule(): void {
  try {
    fs.writeFileSync(SCHEDULE_FILE, JSON.stringify(publications, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed saving publish schedule:', err);
  }
}

function computeNextTime(currentIso: string, freq: PublishFrequency): string | null {
  if (freq === 'once') return null;
  const base = Math.max(Date.now(), new Date(currentIso).getTime() || Date.now());
  const d = new Date(base);
  if (freq === 'every_6h') d.setHours(d.getHours() + 6);
  else if (freq === 'every_12h') d.setHours(d.getHours() + 12);
  else if (freq === 'daily') d.setDate(d.getDate() + 1);
  else if (freq === '3x_week') d.setDate(d.getDate() + 2);
  else if (freq === 'weekly') d.setDate(d.getDate() + 7);
  return d.toISOString();
}

export function listScheduledPublications(): ScheduledPublication[] {
  return publications;
}

export function createScheduledPublication(
  input: Partial<ScheduledPublication> & {
    title?: string;
    mode: PublishScheduleMode;
    platforms: PublishPlatformId[];
  }
): ScheduledPublication {
  const nowIso = new Date().toISOString();
  const mode: PublishScheduleMode = input.mode === 'auto' ? 'auto' : 'manual';
  const defaultDate = new Date(Date.now() + 3600 * 1000).toISOString();
  const filteredPlatforms = (Array.isArray(input.platforms) ? input.platforms : []).filter((p) =>
    VALID_PLATFORMS.includes(p)
  );
  const validPlatforms: PublishPlatformId[] =
    filteredPlatforms.length > 0 ? filteredPlatforms : ['facebook', 'instagram', 'tiktok'];

  const record: ScheduledPublication = {
    id: `pub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title:
      (input.title || '').trim() ||
      (input.topic ? `${mode === 'auto' ? 'Auto' : 'Pub'} · ${input.topic}` : 'Campagne Programmée'),
    mode,
    platforms: validPlatforms,
    platformPlacements: normalizePlacements(validPlatforms, input.platformPlacements),
    campaignObjective: input.campaignObjective || 'sales',
    autoGeneratePerPlacement:
      input.autoGeneratePerPlacement !== undefined ? Boolean(input.autoGeneratePerPlacement) : mode === 'auto',
    autoPlannedByAi: Boolean(input.autoPlannedByAi),
    aiStrategyNote: input.aiStrategyNote,
    scheduledAt: input.scheduledAt || defaultDate,
    frequency: input.frequency || (mode === 'auto' ? 'daily' : 'once'),
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
    status: 'scheduled',
    topic: (input.topic || '').trim(),
    brandName: (input.brandName || '').trim(),
    heroPrice: (input.heroPrice || '').trim(),
    language: input.language || 'french',
    headline: (input.headline || '').trim(),
    caption: (input.caption || '').trim(),
    hashtags: (input.hashtags || '').trim(),
    placementCopies: input.placementCopies,
    webhookUrl: (input.webhookUrl || '').trim(),
    publishCount: 0,
    lastPublishedAt: null,
    lastError: null,
    createdAt: nowIso,
  };

  publications = [record, ...publications];
  saveSchedule();
  return record;
}

export function updateScheduledPublication(
  id: string,
  patch: Partial<ScheduledPublication>
): ScheduledPublication {
  const idx = publications.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error('Publication programmée introuvable.');
  const nextPlatforms = patch.platforms || publications[idx].platforms;
  publications[idx] = {
    ...publications[idx],
    ...patch,
    id,
    platformPlacements: normalizePlacements(
      nextPlatforms,
      patch.platformPlacements || publications[idx].platformPlacements
    ),
  };
  saveSchedule();
  return publications[idx];
}

export function deleteScheduledPublication(id: string): boolean {
  const before = publications.length;
  publications = publications.filter((p) => p.id !== id);
  saveSchedule();
  return publications.length < before;
}

/**
 * 100% Autonomous AI Auto-Planner:
 * Analyzes the product/topic, automatically picks the highest-ROI platforms AND exact placements
 * (e.g., Facebook Reel + Story + Pub, Instagram Reel + Story, TikTok Vidéo + Spark Ads, YouTube Shorts, WhatsApp Statut...),
 * determines optimal schedule & recurrence, writes tailored copy per platform/placement, and activates the schedule immediately!
 */
export async function autoPlanAndScheduleCampaign(options: {
  topic: string;
  brandName?: string;
  heroPrice?: string;
  language?: 'darija' | 'french' | 'bilingual' | 'english';
  objective?: CampaignObjectiveId;
  frequency?: PublishFrequency;
  webhookUrl?: string;
  publishFirstNow?: boolean;
  provider?: FreeProviderId;
}): Promise<{
  publication: ScheduledPublication;
  strategySummary: string;
  providerName: string;
  model: string;
}> {
  const topic = options.topic.trim() || 'Campagne Produit Viral';
  const language = options.language || 'french';
  const objective = options.objective || 'sales';
  const provider = options.provider || 'auto';

  const langPrompt =
    language === 'darija'
      ? 'Moroccan Darija in natural Arabic script'
      : language === 'bilingual'
      ? 'Moroccan Darija + French'
      : language === 'english'
      ? 'High-converting English'
      : 'Persuasive French';

  const systemInstruction = `You are an autonomous omnichannel media buyer and social media director.
Given a product/topic and objective, autonomously decide:
1. The best platforms (choose 4 to 7 from: facebook, instagram, tiktok, youtube, whatsapp, snapchat, linkedin, x, pinterest, telegram)
2. For EACH chosen platform, the exact placements/formats to publish (e.g. facebook: ["reel","story","pub"], instagram: ["reel","story","feed"], tiktok: ["video","spark_ads"], youtube: ["shorts"], whatsapp: ["status","broadcast"], snapchat: ["spotlight","story"], linkedin: ["video_post"], x: ["video_post"], pinterest: ["video_pin"], telegram: ["channel_post"])
3. Optimal recurrence frequency ("daily", "every_12h", "every_6h", or "3x_week") and optimal peak hour offset in hours (1 to 6)
4. A punchy main headline, conversion caption, hashtags, AND placement-specific micro-copies.

Return STRICT valid JSON only:
{
  "campaignTitle": "Short punchy campaign title",
  "strategySummary": "1-2 French sentences explaining why these platforms, placements and schedule maximize ROI",
  "platforms": ["facebook", "instagram", "tiktok", "whatsapp", "youtube"],
  "platformPlacements": {
    "facebook": ["reel", "story", "pub"],
    "instagram": ["reel", "story"],
    "tiktok": ["video", "spark_ads"],
    "whatsapp": ["status"],
    "youtube": ["shorts"]
  },
  "frequency": "daily",
  "hoursAhead": 1,
  "headline": "Main hook headline",
  "caption": "Main conversion caption with CTA",
  "hashtags": "#tag1 #tag2 #tag3 #tag4 #tag5",
  "placementCopies": {
    "facebook:reel": { "headline": "...", "caption": "...", "hashtags": "..." },
    "facebook:pub": { "headline": "...", "caption": "...", "hashtags": "..." }
  }
}
Write campaign text in: ${langPrompt}.`;

  const llmRes = await generateWithFreeRouter({
    preferredProvider: provider,
    expectJson: true,
    systemInstruction,
    prompt: `Product / Topic: ${topic}
Brand: ${options.brandName || 'Ma Marque'}
Offer / Price: ${options.heroPrice || 'Offre spéciale'}
Objective: ${objective}
Preferred cadence hint: ${options.frequency || 'auto (best for conversions)'}`,
  });

  const parsed = extractJsonSafely<{
    campaignTitle?: string;
    strategySummary?: string;
    platforms?: string[];
    platformPlacements?: Partial<Record<PublishPlatformId, string[]>>;
    frequency?: PublishFrequency;
    hoursAhead?: number;
    headline?: string;
    caption?: string;
    hashtags?: string;
    placementCopies?: Record<string, { headline: string; caption: string; hashtags: string }>;
  }>(llmRes.text);

  const chosenPlatforms = (parsed.platforms || [])
    .map((p) => String(p).toLowerCase() as PublishPlatformId)
    .filter((p) => VALID_PLATFORMS.includes(p));

  const finalPlatforms: PublishPlatformId[] =
    chosenPlatforms.length > 0
      ? chosenPlatforms
      : ['facebook', 'instagram', 'tiktok', 'whatsapp', 'youtube'];

  const validFreqs: PublishFrequency[] = ['every_6h', 'every_12h', 'daily', '3x_week', 'weekly'];
  const finalFreq: PublishFrequency =
    options.frequency && options.frequency !== 'once'
      ? options.frequency
      : parsed.frequency && validFreqs.includes(parsed.frequency)
      ? parsed.frequency
      : 'daily';

  const hoursAhead =
    typeof parsed.hoursAhead === 'number' && parsed.hoursAhead >= 0.25 && parsed.hoursAhead <= 24
      ? parsed.hoursAhead
      : 1;
  const scheduledAt = new Date(Date.now() + hoursAhead * 3600 * 1000).toISOString();

  const strategySummary =
    parsed.strategySummary ||
    `Autopilote IA activé sur ${finalPlatforms.length} plateformes avec formats adaptés (Reels, Stories, Pubs).`;

  let created = createScheduledPublication({
    mode: 'auto',
    title: parsed.campaignTitle || `Autopilote IA · ${topic}`,
    platforms: finalPlatforms,
    platformPlacements: normalizePlacements(finalPlatforms, parsed.platformPlacements),
    campaignObjective: objective,
    autoGeneratePerPlacement: true,
    autoPlannedByAi: true,
    aiStrategyNote: strategySummary,
    scheduledAt,
    frequency: finalFreq,
    enabled: true,
    topic,
    brandName: options.brandName || '',
    heroPrice: options.heroPrice || '',
    language,
    headline: parsed.headline || topic,
    caption: parsed.caption || '',
    hashtags: parsed.hashtags || '#pub #reel #promo',
    placementCopies: parsed.placementCopies,
    webhookUrl: options.webhookUrl || '',
  });

  if (options.publishFirstNow) {
    created = await executeScheduledPublication(created.id, provider);
  }

  return {
    publication: created,
    strategySummary,
    providerName: llmRes.providerName,
    model: llmRes.model,
  };
}

export async function executeScheduledPublication(
  id: string,
  provider: FreeProviderId = 'auto'
): Promise<ScheduledPublication> {
  const item = publications.find((p) => p.id === id);
  if (!item) throw new Error('Publication introuvable.');
  if (activePublishIds.has(id)) return item;

  activePublishIds.add(id);
  item.status = 'publishing';
  item.lastError = null;
  saveSchedule();

  try {
    let headline = item.headline;
    let caption = item.caption;
    let hashtags = item.hashtags;
    let placementCopies = item.placementCopies || {};

    const placementsDescription = item.platforms
      .map((pl) => `${pl}: [${(item.platformPlacements?.[pl] || ['post']).join(', ')}]`)
      .join(' | ');

    // In Auto mode (or when autoGeneratePerPlacement / empty copy), generate fresh AI copy per placement!
    if (item.mode === 'auto' || item.autoGeneratePerPlacement || (!caption && item.topic)) {
      const langPrompt =
        item.language === 'darija'
          ? 'Moroccan Darija in natural Arabic script'
          : item.language === 'bilingual'
          ? 'Moroccan Darija + French'
          : item.language === 'english'
          ? 'High-converting English'
          : 'Persuasive French';

      const aiRes = await generateWithFreeRouter({
        preferredProvider: provider,
        expectJson: true,
        systemInstruction: `You are a social media ad publisher creating placement-specific creatives (Reel vs Story vs Paid Pub/Ads vs Feed). Return STRICT valid JSON only:
{
  "headline": "Main punchy headline",
  "caption": "Main conversion caption with CTA",
  "hashtags": "#tag1 #tag2 #tag3 #tag4 #tag5",
  "placementCopies": {
    "platform:format": { "headline": "Format-specific hook", "caption": "Tailored copy for this placement", "hashtags": "#tags" }
  }
}
Write in: ${langPrompt}.`,
        prompt: `Objective: ${item.campaignObjective || 'sales'}
Platforms & Placements: ${placementsDescription}
Product/Topic: ${item.topic || item.title}
Brand: ${item.brandName || 'Ma Marque'}
Price: ${item.heroPrice || ''}
Publish cycle #${item.publishCount + 1}`,
      });
      const parsed = extractJsonSafely<{
        headline?: string;
        caption?: string;
        hashtags?: string;
        placementCopies?: Record<string, { headline: string; caption: string; hashtags: string }>;
      }>(aiRes.text);
      headline = parsed.headline || headline || item.title;
      caption = parsed.caption || caption || item.topic;
      hashtags = parsed.hashtags || hashtags || '#pub #marketing #offre';
      if (parsed.placementCopies && typeof parsed.placementCopies === 'object') {
        placementCopies = { ...placementCopies, ...parsed.placementCopies };
      }
      item.headline = headline;
      item.caption = caption;
      item.hashtags = hashtags;
      item.placementCopies = placementCopies;
    }

    const payload = {
      publicationId: item.id,
      title: item.title,
      mode: item.mode,
      campaignObjective: item.campaignObjective,
      platforms: item.platforms,
      platformPlacements: item.platformPlacements,
      publishedAt: new Date().toISOString(),
      cycle: item.publishCount + 1,
      brandName: item.brandName,
      topic: item.topic,
      heroPrice: item.heroPrice,
      headline,
      caption,
      hashtags,
      placementCopies,
    };

    // Archive publication bundle in studio-workspace/06_exports/
    const saved = saveTextToWorkspaceFolder(
      '06_exports',
      `publish_${item.mode}_${Date.now()}.json`,
      JSON.stringify(payload, null, 2)
    );
    item.exportFileUrl = saved.url;

    // Fire webhook if configured (Make / Zapier / n8n / Metricool / Buffer)
    if (item.webhookUrl) {
      if (!isSafeWebhook(item.webhookUrl)) {
        throw new Error('URL Webhook non autorisée.');
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(item.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) {
        throw new Error(`Webhook HTTP ${res.status}`);
      }
    }

    // Dispatch automatically to any connected Social Network webhooks configured in 7. API & Dossiers
    const socialTargets = getSocialWebhooksForPlatforms(item.platforms);
    for (const target of socialTargets) {
      if (target.webhookUrl === item.webhookUrl || !isSafeWebhook(target.webhookUrl)) continue;
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 8000);
        await fetch(target.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            targetPlatform: target.platform,
            targetPlacements: item.platformPlacements?.[target.platform] || ['post'],
            handle: target.handle,
          }),
          signal: ctrl.signal,
        });
        clearTimeout(t);
      } catch {
        // Non-blocking per-platform dispatch
      }
    }

    item.publishCount += 1;
    item.lastPublishedAt = new Date().toISOString();

    const nextSlot = computeNextTime(item.scheduledAt, item.frequency);
    if (item.mode === 'auto' && nextSlot && item.enabled) {
      item.scheduledAt = nextSlot;
      item.status = 'scheduled';
    } else {
      item.status = 'published';
    }

    saveSchedule();
    return item;
  } catch (err) {
    item.status = 'error';
    item.lastError = err instanceof Error ? err.message : 'Erreur de publication.';
    saveSchedule();
    return item;
  } finally {
    activePublishIds.delete(id);
  }
}

export function startPublishSchedulerLoop(): void {
  if (loopStarted) return;
  loopStarted = true;
  loadSchedule();

  setInterval(() => {
    const now = Date.now();
    for (const item of publications) {
      if (!item.enabled || item.status !== 'scheduled' || activePublishIds.has(item.id)) continue;
      const due = new Date(item.scheduledAt).getTime();
      if (!Number.isNaN(due) && due <= now) {
        void executeScheduledPublication(item.id);
      }
    }
  }, 20000);
}
