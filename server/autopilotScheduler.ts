import fs from 'fs';
import path from 'path';
import {
  extractJsonSafely,
  FreeProviderId,
  generateFreeVoiceover,
  generateWithFreeRouter,
} from './freeLlmRouter.ts';

export type ScheduleFrequency = 'once' | 'daily' | 'weekly' | 'every_6h' | 'every_12h';
export type JobStatus = 'scheduled' | 'running' | 'completed' | 'paused' | 'failed';

export interface AutopilotScriptItem {
  id: string;
  angle: string;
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
  voiceover: string;
}

export interface AutopilotShortCut {
  id: string;
  title: string;
  duration: string;
  platform: string;
  hook3s: string;
  visualDirection: string;
  spokenScript: string;
  cta: string;
}

export interface AutopilotRunOutput {
  ranAt: string;
  providerName: string;
  model: string;
  totalLatencyMs: number;
  scripts: AutopilotScriptItem[];
  shortsSummary: string;
  shorts: AutopilotShortCut[];
  marketing: Record<
    string,
    { headline?: string; caption?: string; hashtags?: string; quickReply?: string }
  >;
  voiceoverAudioUrl: string | null;
  voiceoverError?: string;
  webhookStatus?: string;
}

export interface AutopilotJob {
  id: string;
  name: string;
  topic: string;
  brandName: string;
  keySpec: string;
  heroPrice: string;
  heroOfferLabel: string;
  secondaryPrice: string;
  cityOrZone: string;
  contactValue: string;
  language: 'darija' | 'french' | 'bilingual' | 'english';
  provider: FreeProviderId;
  frequency: ScheduleFrequency;
  scheduledAt: string; // ISO string
  nextRunAt: string | null; // ISO string
  lastRunAt: string | null;
  runCount: number;
  enabled: boolean;
  includeVoiceover: boolean;
  voiceName: string;
  autoExportInBrowser: boolean;
  webhookUrl: string;
  status: JobStatus;
  currentPhase: string;
  lastError: string | null;
  lastOutput: AutopilotRunOutput | null;
  createdAt: string;
}

const STORE_PATH = path.resolve(process.cwd(), '.adflow-autopilot-jobs.json');

let jobs: AutopilotJob[] = [];
const runningJobIds = new Set<string>();
let tickerStarted = false;

function loadJobsFromDisk(): AutopilotJob[] {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as AutopilotJob[];
      if (Array.isArray(parsed)) {
        return parsed.map((j) =>
          j.status === 'running'
            ? {
                ...j,
                status: j.enabled ? 'scheduled' : 'paused',
                currentPhase: '',
              }
            : j
        );
      }
    }
  } catch {
    // Ignore corrupted cache
  }
  return [];
}

function saveJobsToDisk(): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(jobs, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist autopilot jobs:', err);
  }
}

function isSafeWebhookUrl(urlStr: string): boolean {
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

export function computeNextRunIso(fromDate: Date, frequency: ScheduleFrequency): string | null {
  const next = new Date(fromDate.getTime());
  if (frequency === 'once') return null;
  if (frequency === 'every_6h') {
    next.setHours(next.getHours() + 6);
    return next.toISOString();
  }
  if (frequency === 'every_12h') {
    next.setHours(next.getHours() + 12);
    return next.toISOString();
  }
  if (frequency === 'daily') {
    next.setDate(next.getDate() + 1);
    return next.toISOString();
  }
  if (frequency === 'weekly') {
    next.setDate(next.getDate() + 7);
    return next.toISOString();
  }
  return null;
}

export function listAutopilotJobs(): AutopilotJob[] {
  return [...jobs].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getAutopilotJob(id: string): AutopilotJob | undefined {
  return jobs.find((j) => j.id === id);
}

export function createAutopilotJob(input: {
  name?: string;
  topic: string;
  brandName?: string;
  keySpec?: string;
  heroPrice?: string;
  heroOfferLabel?: string;
  secondaryPrice?: string;
  cityOrZone?: string;
  contactValue?: string;
  language?: 'darija' | 'french' | 'bilingual' | 'english';
  provider?: FreeProviderId;
  frequency?: ScheduleFrequency;
  scheduledAt?: string;
  includeVoiceover?: boolean;
  voiceName?: string;
  autoExportInBrowser?: boolean;
  webhookUrl?: string;
}): AutopilotJob {
  const now = new Date();
  const scheduledDate = input.scheduledAt ? new Date(input.scheduledAt) : now;
  const validScheduledIso = Number.isNaN(scheduledDate.getTime())
    ? now.toISOString()
    : scheduledDate.toISOString();

  const cleanWebhook = (input.webhookUrl || '').trim();
  if (cleanWebhook && !isSafeWebhookUrl(cleanWebhook)) {
    throw new Error('URL Webhook invalide ou adresse locale non autorisée.');
  }

  const job: AutopilotJob = {
    id: `auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: (input.name || '').trim() || input.topic.trim().slice(0, 48),
    topic: input.topic.trim(),
    brandName: (input.brandName || '').trim(),
    keySpec: (input.keySpec || '').trim(),
    heroPrice: (input.heroPrice || '').trim(),
    heroOfferLabel: (input.heroOfferLabel || '').trim(),
    secondaryPrice: (input.secondaryPrice || '').trim(),
    cityOrZone: (input.cityOrZone || '').trim(),
    contactValue: (input.contactValue || '').trim(),
    language: input.language || 'french',
    provider: input.provider || 'auto',
    frequency: input.frequency || 'daily',
    scheduledAt: validScheduledIso,
    nextRunAt: validScheduledIso,
    lastRunAt: null,
    runCount: 0,
    enabled: true,
    includeVoiceover: input.includeVoiceover !== false,
    voiceName: input.voiceName || 'Kore',
    autoExportInBrowser: Boolean(input.autoExportInBrowser),
    webhookUrl: cleanWebhook,
    status: 'scheduled',
    currentPhase: '',
    lastError: null,
    lastOutput: null,
    createdAt: now.toISOString(),
  };

  jobs = [job, ...jobs];
  saveJobsToDisk();
  return job;
}

export function updateAutopilotJob(
  id: string,
  patch: Partial<
    Pick<
      AutopilotJob,
      'enabled' | 'frequency' | 'scheduledAt' | 'nextRunAt' | 'autoExportInBrowser' | 'includeVoiceover'
    >
  >
): AutopilotJob {
  const idx = jobs.findIndex((j) => j.id === id);
  if (idx === -1) throw new Error('Tâche programmée introuvable.');
  const current = jobs[idx];

  const nextEnabled = patch.enabled !== undefined ? patch.enabled : current.enabled;
  let nextStatus: JobStatus = current.status;
  let nextRunAt = patch.nextRunAt !== undefined ? patch.nextRunAt : current.nextRunAt;

  if (patch.scheduledAt) {
    const d = new Date(patch.scheduledAt);
    if (!Number.isNaN(d.getTime())) {
      nextRunAt = d.toISOString();
    }
  }

  if (current.status !== 'running') {
    if (!nextEnabled) {
      nextStatus = 'paused';
    } else {
      nextStatus = nextRunAt ? 'scheduled' : 'completed';
    }
  }

  const updated: AutopilotJob = {
    ...current,
    ...patch,
    enabled: nextEnabled,
    nextRunAt,
    status: nextStatus,
  };
  jobs[idx] = updated;
  saveJobsToDisk();
  return updated;
}

export function deleteAutopilotJob(id: string): boolean {
  const before = jobs.length;
  jobs = jobs.filter((j) => j.id !== id);
  saveJobsToDisk();
  return jobs.length < before;
}

function setJobPhase(id: string, phase: string): void {
  const job = jobs.find((j) => j.id === id);
  if (job) {
    job.currentPhase = phase;
    saveJobsToDisk();
  }
}

export async function executeAutopilotJob(id: string): Promise<AutopilotJob> {
  const job = jobs.find((j) => j.id === id);
  if (!job) throw new Error('Tâche programmée introuvable.');
  if (runningJobIds.has(id)) return job;

  runningJobIds.add(id);
  const startedAt = Date.now();
  job.status = 'running';
  job.lastError = null;
  job.currentPhase = '1/4 · Génération des 5 scripts marketing (Free LLM)...';
  saveJobsToDisk();

  const langLabels: Record<string, string> = {
    darija: 'Moroccan Darija written in natural Arabic script (الدارجة المغربية الاحترافية)',
    french: 'Modern persuasive French (Français marketing direct-response)',
    bilingual: 'Chic bilingual Moroccan Darija (Arabic script) + French',
    english: 'Crisp high-converting English',
  };
  const langInstruction = langLabels[job.language] || langLabels.french;

  try {
    // PHASE 1: Generate 5 scripts + select primary angle
    const scriptsSystem = `You are an autonomous performance-marketing creative director.
Return STRICT valid JSON only with this exact schema:
{
  "scripts": [
    {
      "id": "script-1",
      "angle": "Angle label",
      "hookTitle": "Max 9 words punchy hook",
      "hookSubtitle": "Short sub-line",
      "showcaseHeading": "Headline for product visuals",
      "showcaseSubheading": "Sub-line for visuals",
      "benefitsHeading": "Benefits headline",
      "benefits": ["Benefit 1", "Benefit 2", "Benefit 3", "Benefit 4"],
      "offerBadge": "Short urgency label",
      "ctaHeading": "Clear CTA button line",
      "ctaSubheading": "Delivery / reassurance",
      "tagline": "Memorable brand tagline",
      "voiceover": "Complete 15-20s spoken commercial voiceover"
    }
  ]
}
Produce 5 distinct marketing scripts in: ${langInstruction}.`;

    const briefContext = `Product / Topic: ${job.topic}
Brand: ${job.brandName || 'Ma Marque'}
Key Spec: ${job.keySpec || 'Qualité Premium'}
Main Offer: ${job.heroPrice || 'Offre Spéciale'} (${job.heroOfferLabel || 'Pack principal'})
Secondary Option: ${job.secondaryPrice || 'Option découverte'}
City / Delivery: ${job.cityOrZone || 'Livraison rapide'}
Order Contact: ${job.contactValue || 'WhatsApp / Lien en bio'}`;

    const scriptsRes = await generateWithFreeRouter({
      prompt: briefContext,
      systemInstruction: scriptsSystem,
      preferredProvider: job.provider,
      expectJson: true,
    });

    const parsedScripts = extractJsonSafely<{ scripts?: AutopilotScriptItem[] }>(scriptsRes.text);
    const scriptsList = (parsedScripts.scripts || []).slice(0, 5).map((s, idx) => ({
      ...s,
      id: s.id || `script-${idx + 1}`,
      benefits: [
        s.benefits?.[0] || '',
        s.benefits?.[1] || '',
        s.benefits?.[2] || '',
        s.benefits?.[3] || '',
      ] as [string, string, string, string],
    }));
    const winningScript = scriptsList[0];

    // PHASE 2: Viral 3-Shorts Splitter + 6-Platform Marketing Pack in parallel!
    setJobPhase(id, '2/4 · Découpage en 3 Shorts viraux + Pack 6 plateformes...');

    const shortsSystem = `You are a viral short-form video strategist. Return STRICT valid JSON only:
{
  "summary": "1-sentence viral hook insight",
  "cuts": [
    {
      "id": "short-1",
      "title": "Short title",
      "duration": "15s",
      "platform": "TikTok / Reels",
      "hook3s": "Exact 0-3s hook",
      "visualDirection": "B-roll & framing",
      "spokenScript": "Spoken lines",
      "cta": "Closing CTA"
    }
  ]
}
Produce 3 Shorts in: ${langInstruction}.`;

    const marketingSystem = `You are an omnichannel growth marketer. Return STRICT valid JSON only:
{
  "tiktok": { "caption": "...", "hashtags": "..." },
  "instagram": { "caption": "...", "hashtags": "..." },
  "facebook": { "headline": "...", "caption": "...", "hashtags": "..." },
  "whatsapp": { "caption": "...", "quickReply": "..." },
  "youtube": { "headline": "...", "caption": "...", "hashtags": "..." },
  "snapchat": { "headline": "...", "caption": "...", "hashtags": "..." }
}
Write native high-CTR copy for all 6 platforms in: ${langInstruction}.`;

    const [shortsRes, marketingRes] = await Promise.all([
      generateWithFreeRouter({
        prompt: `${briefContext}\nMain voiceover concept: ${winningScript?.voiceover || job.topic}`,
        systemInstruction: shortsSystem,
        preferredProvider: job.provider,
        expectJson: true,
      }),
      generateWithFreeRouter({
        prompt: `${briefContext}\nHook: ${winningScript?.hookTitle || ''}\nBenefits: ${(winningScript?.benefits || []).join(' | ')}`,
        systemInstruction: marketingSystem,
        preferredProvider: job.provider,
        expectJson: true,
      }),
    ]);

    const parsedShorts = extractJsonSafely<{ summary?: string; cuts?: AutopilotShortCut[] }>(
      shortsRes.text
    );
    const parsedMarketing = extractJsonSafely<
      Record<string, { headline?: string; caption?: string; hashtags?: string; quickReply?: string }>
    >(marketingRes.text);

    // PHASE 3: Free AI Voiceover (optional, enabled by default)
    let voiceoverAudioUrl: string | null = null;
    let voiceoverError: string | undefined;
    if (job.includeVoiceover && winningScript?.voiceover) {
      setJobPhase(id, '3/4 · Synthèse de la voix-off IA gratuite (WAV)...');
      try {
        const tts = await generateFreeVoiceover({
          text: winningScript.voiceover,
          voiceName: job.voiceName || 'Kore',
          style: 'Energetic, persuasive commercial narrator with clear diction',
        });
        voiceoverAudioUrl = tts.audioDataUrl;
      } catch (err) {
        voiceoverError = err instanceof Error ? err.message : 'Voix-off ignorée';
      }
    }

    // PHASE 4: Optional external Webhook dispatch (Make / Zapier / n8n / social automation)
    let webhookStatus: string | undefined;
    if (job.webhookUrl && isSafeWebhookUrl(job.webhookUrl)) {
      setJobPhase(id, '4/4 · Envoi automatique vers le Webhook externe...');
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 10000);
        const whRes = await fetch(job.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'adflow.autopilot.completed',
            jobId: job.id,
            jobName: job.name,
            ranAt: new Date().toISOString(),
            brief: {
              topic: job.topic,
              brandName: job.brandName,
              heroPrice: job.heroPrice,
              heroOfferLabel: job.heroOfferLabel,
              cityOrZone: job.cityOrZone,
              contactValue: job.contactValue,
            },
            winningScript,
            shorts: parsedShorts.cuts || [],
            marketing: parsedMarketing,
          }),
          signal: controller.signal,
        });
        clearTimeout(t);
        webhookStatus = whRes.ok ? `Envoyé (HTTP ${whRes.status})` : `Erreur HTTP ${whRes.status}`;
      } catch (err) {
        webhookStatus = `Erreur Webhook: ${err instanceof Error ? err.message : 'timeout'}`;
      }
    }

    const finishedAt = new Date();
    const nextRun = computeNextRunIso(finishedAt, job.frequency);

    job.lastOutput = {
      ranAt: finishedAt.toISOString(),
      providerName: scriptsRes.providerName,
      model: scriptsRes.model,
      totalLatencyMs: Date.now() - startedAt,
      scripts: scriptsList,
      shortsSummary: parsedShorts.summary || '',
      shorts: Array.isArray(parsedShorts.cuts) ? parsedShorts.cuts : [],
      marketing: parsedMarketing,
      voiceoverAudioUrl,
      voiceoverError,
      webhookStatus,
    };
    job.lastRunAt = finishedAt.toISOString();
    job.runCount += 1;
    job.nextRunAt = job.enabled ? nextRun : null;
    job.status = job.enabled && nextRun ? 'scheduled' : 'completed';
    job.currentPhase = '';
    job.lastError = null;
    saveJobsToDisk();
    return job;
  } catch (err) {
    const finishedAt = new Date();
    job.lastError = err instanceof Error ? err.message : 'Erreur lors de l’exécution autonome.';
    job.currentPhase = '';
    job.status = 'failed';
    // If recurring, schedule next attempt automatically instead of dying forever
    if (job.enabled && job.frequency !== 'once') {
      job.nextRunAt = computeNextRunIso(finishedAt, job.frequency);
    }
    saveJobsToDisk();
    return job;
  } finally {
    runningJobIds.delete(id);
  }
}

export function startAutopilotScheduler(): void {
  if (tickerStarted) return;
  tickerStarted = true;
  jobs = loadJobsFromDisk();

  // Check every 15 seconds for due scheduled jobs
  setInterval(() => {
    const nowMs = Date.now();
    for (const job of jobs) {
      if (!job.enabled || runningJobIds.has(job.id) || !job.nextRunAt) continue;
      const dueMs = new Date(job.nextRunAt).getTime();
      if (!Number.isNaN(dueMs) && dueMs <= nowMs) {
        void executeAutopilotJob(job.id);
      }
    }
  }, 15000);
}
