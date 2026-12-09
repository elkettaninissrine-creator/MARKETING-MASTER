import { AdLanguage, AdScriptCopy, ProductBrief } from '../types/campaign';

export type FreeProviderId =
  | 'auto'
  | 'gemini'
  | 'gemini-pro'
  | 'gemini-lite'
  | 'gemini-25'
  | 'groq'
  | 'openrouter'
  | 'github'
  | 'huggingface'
  | 'mistral'
  | 'nvidia'
  | 'cohere'
  | 'sambanova'
  | 'deepseek'
  | 'together'
  | 'ollama';

export interface ProviderInfo {
  id: Exclude<FreeProviderId, 'auto'>;
  name: string;
  model: string;
  envVar: string;
  configured: boolean;
  tier: string;
  apiBaseUrl: string;
  apiDocsUrl: string;
}

export interface GeneratedBatchScript extends AdScriptCopy {
  id: string;
  angle: string;
  voiceover: string;
}

export interface DeconstructedCut {
  id: string;
  title: string;
  duration: string;
  platform: string;
  hook3s: string;
  visualDirection: string;
  spokenScript: string;
  cta: string;
}

export interface RouterMeta {
  providerUsed: string;
  providerName: string;
  model: string;
  latencyMs: number;
  fallbackChain?: string[];
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Erreur serveur (${res.status})`);
  }
  return data;
}

export async function fetchFreeProviders(): Promise<{
  defaultMode: string;
  providers: ProviderInfo[];
}> {
  const res = await fetch('/api/llm/providers');
  if (!res.ok) throw new Error('Impossible de charger les fournisseurs LLM gratuits.');
  return (await res.json()) as { defaultMode: string; providers: ProviderInfo[] };
}

export async function testFreeProvider(
  provider: FreeProviderId,
  strict = false
): Promise<{
  ok: boolean;
  reply: string;
  providerUsed: string;
  providerName: string;
  model: string;
  latencyMs: number;
  fallbackChain: string[];
}> {
  return postJson('/api/llm/test', { provider, strict });
}

export async function runFreeLlmPrompt(payload: {
  prompt: string;
  systemInstruction?: string;
  provider: FreeProviderId;
  language: AdLanguage;
}): Promise<{ text: string; meta: RouterMeta }> {
  return postJson('/api/llm/generate', payload);
}

export async function generateFiveScripts(payload: {
  topic: string;
  brandName?: string;
  heroPrice?: string;
  heroOfferLabel?: string;
  secondaryPrice?: string;
  cityOrZone?: string;
  contactValue?: string;
  language: AdLanguage;
  provider: FreeProviderId;
  count?: number;
}): Promise<{ scripts: GeneratedBatchScript[]; meta: RouterMeta }> {
  return postJson('/api/ai/batch-scripts', payload);
}

export async function deconstructToShorts(payload: {
  sourceText: string;
  productName?: string;
  language: AdLanguage;
  provider: FreeProviderId;
}): Promise<{ summary: string; cuts: DeconstructedCut[]; meta: RouterMeta }> {
  return postJson('/api/ai/deconstruct', payload);
}

export async function generateAiMarketingPack(payload: {
  brief: ProductBrief;
  script: AdScriptCopy;
  language: AdLanguage;
  provider: FreeProviderId;
}): Promise<{
  marketing: Record<
    string,
    { headline?: string; caption?: string; hashtags?: string; quickReply?: string }
  >;
  meta: RouterMeta;
}> {
  return postJson('/api/ai/marketing', payload);
}

export async function generateAiVoiceover(payload: {
  text: string;
  voiceName: string;
  style?: string;
}): Promise<{ audioDataUrl: string; voiceName: string; model: string }> {
  return postJson('/api/ai/voiceover', payload);
}

export type ScheduleFrequency = 'once' | 'daily' | 'weekly' | 'every_6h' | 'every_12h';
export type JobStatus = 'scheduled' | 'running' | 'completed' | 'paused' | 'failed';

export interface AutopilotRunOutput {
  ranAt: string;
  providerName: string;
  model: string;
  totalLatencyMs: number;
  scripts: GeneratedBatchScript[];
  shortsSummary: string;
  shorts: DeconstructedCut[];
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
  language: AdLanguage;
  provider: FreeProviderId;
  frequency: ScheduleFrequency;
  scheduledAt: string;
  nextRunAt: string | null;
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

export async function fetchAutopilotJobs(): Promise<{
  serverTime: string;
  jobs: AutopilotJob[];
}> {
  const res = await fetch('/api/autopilot/jobs');
  if (!res.ok) throw new Error('Impossible de charger les tâches programmées.');
  return (await res.json()) as { serverTime: string; jobs: AutopilotJob[] };
}

export async function createAutopilotJobApi(payload: {
  name?: string;
  topic: string;
  brandName?: string;
  keySpec?: string;
  heroPrice?: string;
  heroOfferLabel?: string;
  secondaryPrice?: string;
  cityOrZone?: string;
  contactValue?: string;
  language: AdLanguage;
  provider: FreeProviderId;
  frequency: ScheduleFrequency;
  scheduledAt: string;
  includeVoiceover: boolean;
  voiceName: string;
  autoExportInBrowser: boolean;
  webhookUrl?: string;
  runImmediately?: boolean;
}): Promise<{ job: AutopilotJob }> {
  return postJson('/api/autopilot/jobs', payload);
}

export async function updateAutopilotJobApi(
  id: string,
  patch: Partial<Pick<AutopilotJob, 'enabled' | 'frequency' | 'scheduledAt' | 'autoExportInBrowser'>>
): Promise<{ job: AutopilotJob }> {
  const res = await fetch(`/api/autopilot/jobs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const data = (await res.json().catch(() => ({}))) as { job: AutopilotJob; error?: string };
  if (!res.ok) throw new Error(data.error || `Erreur serveur (${res.status})`);
  return data;
}

export async function deleteAutopilotJobApi(id: string): Promise<void> {
  const res = await fetch(`/api/autopilot/jobs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Impossible de supprimer cette tâche.');
}

export async function triggerAutopilotJobApi(id: string): Promise<{ ok: boolean }> {
  return postJson(`/api/autopilot/jobs/${encodeURIComponent(id)}/run`, {});
}

// =========================================================================
// STRUCTURED APP SUBFOLDERS (12 AUTO-CREATED FOLDERS: 01_images -> 12_imports_pc)
// =========================================================================
export type WorkspaceFolderKey =
  | '01_images'
  | '02_videos'
  | '03_scripts'
  | '04_prompts'
  | '05_audio'
  | '06_exports'
  | '07_workflows'
  | '08_projets'
  | '09_voix_clones'
  | '10_campagnes'
  | '11_templates'
  | '12_imports_pc';

export interface WorkspaceFolderMeta {
  key: WorkspaceFolderKey;
  order: number;
  label: string;
  description: string;
  relativePath: string;
  absolutePath?: string;
  fileCount: number;
  totalBytes?: number;
}

export interface WorkspaceFileEntry {
  folder: WorkspaceFolderKey;
  name: string;
  sizeBytes: number;
  updatedAt: string;
  url: string;
  isText: boolean;
}

export async function fetchWorkspaceFolders(): Promise<{
  app?: string;
  rootPath?: string;
  folders: WorkspaceFolderMeta[];
}> {
  const res = await fetch('/api/workspace/folders');
  if (!res.ok) throw new Error('Impossible de charger les sous-dossiers.');
  return (await res.json()) as { app?: string; rootPath?: string; folders: WorkspaceFolderMeta[] };
}

export async function initWorkspaceFoldersApi(): Promise<{
  ok: boolean;
  app: string;
  rootPath: string;
  createdCount: number;
  folders: WorkspaceFolderMeta[];
}> {
  return postJson('/api/workspace/init', {});
}

export async function moveOrCopyWorkspaceFileApi(payload: {
  sourceFolder: WorkspaceFolderKey;
  targetFolder: WorkspaceFolderKey;
  filename: string;
  mode: 'move' | 'copy';
}): Promise<{ ok: boolean; file: WorkspaceFileEntry }> {
  return postJson('/api/workspace/move', payload);
}

export async function saveProjectToWorkspaceApi(payload: {
  project: unknown;
  filename?: string;
}): Promise<{ ok: boolean; file: WorkspaceFileEntry }> {
  return postJson('/api/workspace/save-project', payload);
}

export function getWorkspaceExportBundleUrl(folder?: WorkspaceFolderKey): string {
  return folder
    ? `/api/workspace/export-bundle?folder=${encodeURIComponent(folder)}`
    : '/api/workspace/export-bundle';
}

export async function fetchWorkspaceFiles(
  folder: WorkspaceFolderKey
): Promise<{ folder: WorkspaceFolderKey; files: WorkspaceFileEntry[] }> {
  const res = await fetch(`/api/workspace/files/${encodeURIComponent(folder)}`);
  if (!res.ok) throw new Error('Impossible de lire le dossier.');
  return (await res.json()) as { folder: WorkspaceFolderKey; files: WorkspaceFileEntry[] };
}

export async function readWorkspaceFileContent(
  folder: WorkspaceFolderKey,
  name: string
): Promise<{ content: string }> {
  const res = await fetch(
    `/api/workspace/files/${encodeURIComponent(folder)}/${encodeURIComponent(name)}/content`
  );
  if (!res.ok) throw new Error('Impossible de lire ce fichier.');
  return (await res.json()) as { content: string };
}

export async function saveWorkspaceFile(payload: {
  folder: WorkspaceFolderKey;
  filename: string;
  content?: string;
  base64?: string;
}): Promise<{ file: WorkspaceFileEntry }> {
  return postJson('/api/workspace/save', payload);
}

export async function deleteWorkspaceFileApi(
  folder: WorkspaceFolderKey,
  name: string
): Promise<void> {
  const res = await fetch(
    `/api/workspace/files/${encodeURIComponent(folder)}/${encodeURIComponent(name)}`,
    { method: 'DELETE' }
  );
  if (!res.ok) throw new Error('Impossible de supprimer ce fichier.');
}

// =========================================================================
// VISUAL N8N WORKFLOW ENGINE & TOPIC QUEUE
// =========================================================================
export type WorkflowNodeKind =
  | 'trigger'
  | 'prompt_ai'
  | 'scripts'
  | 'voiceover'
  | 'shorts'
  | 'media_loader'
  | 'marketing'
  | 'delay'
  | 'http_request'
  | 'save_folder'
  | 'editor_prep'
  | 'publish';

export interface WorkflowNodeConfig {
  label?: string;
  triggerMode?: 'manual' | 'interval' | 'topic_queue';
  intervalHours?: number;
  topic?: string;
  brandName?: string;
  heroPrice?: string;
  heroOfferLabel?: string;
  cityOrZone?: string;
  contactValue?: string;
  language?: AdLanguage;
  provider?: FreeProviderId;
  voiceName?: string;
  voiceStyle?: string;
  format?: '9:16' | '4:5' | '1:1' | '16:9';
  webhookUrl?: string;
  customPrompt?: string;
  systemPrompt?: string;
  sourceFolder?: WorkspaceFolderKey;
  targetFolder?: WorkspaceFolderKey;
  fileNameTemplate?: string;
  delaySeconds?: number;
  httpMethod?: 'GET' | 'POST';
  httpUrl?: string;
  httpBodyTemplate?: string;
}

export interface WorkflowGraphNode {
  id: string;
  kind: WorkflowNodeKind;
  position: { x: number; y: number };
  config: WorkflowNodeConfig;
}

export interface WorkflowGraphEdge {
  id: string;
  source: string;
  target: string;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  intervalHours: number;
  nodes: WorkflowGraphNode[];
  edges: WorkflowGraphEdge[];
  lastRunAt: string | null;
  nextRunAt: string | null;
  runCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowNodeLog {
  nodeId: string;
  kind: WorkflowNodeKind;
  label: string;
  status: 'pending' | 'running' | 'success' | 'error';
  startedAt: string;
  finishedAt?: string;
  durationMs: number;
  input: Record<string, unknown>;
  output?: Record<string, unknown>;
  error?: string;
}

export interface WorkflowRunRecord {
  id: string;
  workflowId: string;
  workflowName: string;
  status: 'running' | 'success' | 'error';
  startedAt: string;
  finishedAt: string | null;
  durationMs: number;
  triggeredBy: 'manual' | 'autopilot_cron' | 'topic_queue';
  nodeLogs: WorkflowNodeLog[];
  finalArtifacts: {
    scriptsFileUrl?: string;
    promptFileUrl?: string;
    audioFileUrl?: string;
    audioDataUrl?: string;
    exportFileUrl?: string;
    mediaImageUrls?: string[];
    mediaVideoUrl?: string;
    winningScript?: Partial<GeneratedBatchScript>;
    brief?: Record<string, string>;
    format?: '9:16' | '4:5' | '1:1' | '16:9';
    language?: AdLanguage;
  };
  error?: string;
}

export interface TopicQueueItem {
  id: string;
  topic: string;
  brandName: string;
  heroPrice: string;
  language: AdLanguage;
  status: 'queued' | 'processing' | 'done' | 'error';
  createdAt: string;
  processedAt?: string;
  runId?: string;
}

export async function fetchWorkflows(): Promise<{ workflows: WorkflowDefinition[] }> {
  const res = await fetch('/api/workflows');
  if (!res.ok) throw new Error('Impossible de charger les workflows.');
  return (await res.json()) as { workflows: WorkflowDefinition[] };
}

export async function saveWorkflowApi(
  payload: Partial<WorkflowDefinition> & {
    name: string;
    nodes: WorkflowGraphNode[];
    edges: WorkflowGraphEdge[];
  }
): Promise<{ workflow: WorkflowDefinition }> {
  return postJson('/api/workflows', payload);
}

export async function deleteWorkflowApi(id: string): Promise<void> {
  const res = await fetch(`/api/workflows/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer ce workflow.');
}

export async function toggleWorkflowAutopilotApi(
  id: string,
  isActive?: boolean
): Promise<{ workflow: WorkflowDefinition }> {
  return postJson(`/api/workflows/${encodeURIComponent(id)}/toggle-autopilot`, { isActive });
}

export async function runWorkflowApi(
  id: string,
  payload?: {
    sync?: boolean;
    topic?: string;
    brandName?: string;
    heroPrice?: string;
    language?: AdLanguage;
    provider?: FreeProviderId;
  }
): Promise<{ started?: boolean; run: WorkflowRunRecord | null }> {
  return postJson(`/api/workflows/${encodeURIComponent(id)}/run`, payload || {});
}

export async function fetchWorkflowRuns(workflowId?: string): Promise<{ runs: WorkflowRunRecord[] }> {
  const url = workflowId
    ? `/api/workflows/runs?workflowId=${encodeURIComponent(workflowId)}`
    : '/api/workflows/runs';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Impossible de charger les exécutions.');
  return (await res.json()) as { runs: WorkflowRunRecord[] };
}

export async function fetchTopicQueue(): Promise<{ queue: TopicQueueItem[] }> {
  const res = await fetch('/api/autopilot/queue');
  if (!res.ok) throw new Error('Impossible de charger la file de sujets.');
  return (await res.json()) as { queue: TopicQueueItem[] };
}

export async function addTopicsToQueueApi(
  items: Array<{ topic: string; brandName?: string; heroPrice?: string; language?: AdLanguage }>
): Promise<{ added: TopicQueueItem[]; queue: TopicQueueItem[] }> {
  return postJson('/api/autopilot/queue', { items });
}

export async function deleteTopicFromQueueApi(id: string): Promise<void> {
  const res = await fetch(`/api/autopilot/queue/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de retirer ce sujet.');
}

// =========================================================================
// ALL FREE AI CAPABILITIES + VOICE CLONING (AI STUDIO & ELEVENLABS)
// =========================================================================
export type VoiceEngineId = 'aistudio' | 'elevenlabs';

export interface FreeAiCapability {
  id: string;
  category: string;
  name: string;
  model: string;
  envVar: string;
  active: boolean;
  tier: string;
  apiBaseUrl: string;
  apiDocsUrl: string;
}

export interface VoiceEngineStatus {
  id: VoiceEngineId;
  name: string;
  envVar: string;
  configured: boolean;
  tier: string;
  apiBaseUrl: string;
  apiDocsUrl: string;
  defaultVoiceId?: string;
  defaultVoiceUrl?: string;
}

export interface ClonedVoiceProfile {
  id: string;
  name: string;
  engine: VoiceEngineId;
  description: string;
  baseVoiceName: string;
  voiceDnaStyle: string;
  elevenLabsVoiceId?: string;
  elevenLabsVoiceUrl?: string;
  sampleUrl?: string;
  createdAt: string;
}

export async function fetchFreeAiCapabilities(): Promise<{
  capabilities: FreeAiCapability[];
  voiceEngines: { aistudio: VoiceEngineStatus; elevenlabs: VoiceEngineStatus };
}> {
  const res = await fetch('/api/ai/capabilities');
  if (!res.ok) throw new Error('Impossible de charger les options IA gratuites.');
  return (await res.json()) as {
    capabilities: FreeAiCapability[];
    voiceEngines: { aistudio: VoiceEngineStatus; elevenlabs: VoiceEngineStatus };
  };
}

export async function testAiCapabilityApi(capabilityId: string): Promise<{
  ok: boolean;
  message: string;
  latencyMs: number;
}> {
  return postJson('/api/ai/capabilities/test', { capabilityId });
}

export async function fetchVoiceCloneStatus(): Promise<{
  engines: { aistudio: VoiceEngineStatus; elevenlabs: VoiceEngineStatus };
  localVoices: ClonedVoiceProfile[];
  elevenLabsVoices: Array<{ voice_id: string; name: string; category: string }>;
}> {
  const res = await fetch('/api/voice/status');
  if (!res.ok) throw new Error('Impossible de charger le studio de clonage vocal.');
  return (await res.json()) as {
    engines: { aistudio: VoiceEngineStatus; elevenlabs: VoiceEngineStatus };
    localVoices: ClonedVoiceProfile[];
    elevenLabsVoices: Array<{ voice_id: string; name: string; category: string }>;
  };
}

export async function cloneVoiceApi(payload: {
  name: string;
  engine: VoiceEngineId;
  audioBase64: string;
  mimeType: string;
  description?: string;
}): Promise<{ voice: ClonedVoiceProfile }> {
  return postJson('/api/voice/clone', payload);
}

export async function synthesizeVoiceApi(payload: {
  text: string;
  engine: VoiceEngineId;
  clonedVoiceId?: string;
  elevenLabsVoiceId?: string;
  voiceName?: string;
  style?: string;
}): Promise<{
  audioDataUrl: string;
  savedFileUrl: string;
  engineUsed: VoiceEngineId;
  voiceLabel: string;
  model: string;
}> {
  return postJson('/api/voice/synthesize', payload);
}

export async function deleteClonedVoiceApi(id: string): Promise<void> {
  const res = await fetch(`/api/voice/clones/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer cette voix clonée.');
}

export async function addElevenLabsVoiceApi(payload: {
  urlOrId: string;
  name?: string;
  description?: string;
}): Promise<{ voice: ClonedVoiceProfile }> {
  return postJson('/api/voice/elevenlabs/add', payload);
}

export async function testElevenLabsApi(voiceIdOrUrl?: string): Promise<{
  ok: boolean;
  message: string;
  voiceId: string;
  voiceName?: string;
  previewUrl?: string;
  latencyMs: number;
  apiBaseUrl: string;
  voiceUrl: string;
}> {
  return postJson('/api/voice/elevenlabs/test', { voiceIdOrUrl });
}

export async function transcribeAudioFreeApi(payload: {
  audioBase64: string;
  mimeType: string;
  language: AdLanguage;
}): Promise<{ transcript: string; srt: string; model: string; savedFile: WorkspaceFileEntry }> {
  return postJson('/api/ai/transcribe', payload);
}

export async function analyzeProductImageFreeApi(payload: {
  imageBase64: string;
  mimeType: string;
  language: AdLanguage;
}): Promise<{
  productName: string;
  category: string;
  visualHighlights: string[];
  recommendedHooks: string[];
  suggestedScript: string;
  model: string;
}> {
  return postJson('/api/ai/analyze-image', payload);
}

// =========================================================================
// MANUAL & AUTOMATIC AD PUBLICATION SCHEDULER (4. PUBLIER)
// =========================================================================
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

export interface ScheduledPublication {
  id: string;
  title: string;
  mode: PublishScheduleMode;
  platforms: PublishPlatformId[];
  platformPlacements?: Partial<Record<PublishPlatformId, string[]>>;
  campaignObjective?: CampaignObjectiveId;
  autoGeneratePerPlacement?: boolean;
  autoPlannedByAi?: boolean;
  aiStrategyNote?: string;
  scheduledAt: string;
  frequency: PublishFrequency;
  enabled: boolean;
  status: 'scheduled' | 'publishing' | 'published' | 'error';
  topic: string;
  brandName: string;
  heroPrice: string;
  language: AdLanguage;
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

export async function fetchPublishSchedule(): Promise<{ publications: ScheduledPublication[] }> {
  const res = await fetch('/api/publish/schedule');
  if (!res.ok) throw new Error('Impossible de charger le planificateur de publications.');
  return (await res.json()) as { publications: ScheduledPublication[] };
}

export async function createScheduledPublicationApi(
  payload: Partial<ScheduledPublication> & {
    mode: PublishScheduleMode;
    platforms: PublishPlatformId[];
  }
): Promise<{ publication: ScheduledPublication }> {
  return postJson('/api/publish/schedule', payload);
}

export async function autoPlanAndScheduleApi(payload: {
  topic: string;
  brandName?: string;
  heroPrice?: string;
  language: AdLanguage;
  objective: CampaignObjectiveId;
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
  return postJson('/api/publish/auto-plan', payload);
}

export async function updateScheduledPublicationApi(
  id: string,
  patch: Partial<ScheduledPublication>
): Promise<{ publication: ScheduledPublication }> {
  const res = await fetch(`/api/publish/schedule/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Impossible de modifier cette publication.');
  return (await res.json()) as { publication: ScheduledPublication };
}

export async function publishScheduledNowApi(
  id: string,
  provider: FreeProviderId = 'auto'
): Promise<{ publication: ScheduledPublication }> {
  return postJson(`/api/publish/schedule/${encodeURIComponent(id)}/publish-now`, { provider });
}

export async function deleteScheduledPublicationApi(id: string): Promise<void> {
  const res = await fetch(`/api/publish/schedule/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Impossible de supprimer cette publication.');
}

// =========================================================================
// ACTION-EXECUTING MULTI-AGENT SUITE ("JE LUI PARLE, IL EXÉCUTE")
// =========================================================================
export type AgentRoleId =
  | 'ceo'
  | 'video_director'
  | 'copywriter'
  | 'voice_producer'
  | 'media_buyer'
  | 'file_architect';

export interface BatchVideoVariation {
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
  format?: '9:16' | '4:5' | '1:1' | '16:9';
}

export interface ExecutedActionResult {
  action: string;
  status: 'success' | 'error';
  summary: string;
  data?: Record<string, unknown>;
}

export interface GuidanceStep {
  label: string;
  description: string;
  command?: string;
  navigateTo?: 'copilot' | 'product' | 'script' | 'studio' | 'pro-editor' | 'autopilot' | 'publish' | 'api';
}

export interface ChatClientDirectives {
  navigateTo?: 'copilot' | 'product' | 'script' | 'studio' | 'pro-editor' | 'autopilot' | 'publish' | 'api';
  updateBrief?: {
    productName?: string;
    brandName?: string;
    heroPrice?: string;
    heroOfferLabel?: string;
    cityOrZone?: string;
    contactValue?: string;
  };
  setFormat?: '9:16' | '4:5' | '1:1' | '16:9';
  setLanguage?: AdLanguage;
  setCustomDurationSec?: number;
  applyScript?: Partial<GeneratedBatchScript>;
  applyAudioUrl?: string;
  triggerVideoExport?: boolean;
  queueBatchVideos?: BatchVideoVariation[];
  refreshPublishSchedule?: boolean;
  refreshWorkflows?: boolean;
}

export async function executeAiChatCommand(payload: {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  activeProject?: {
    name?: string;
    format?: string;
    language?: string;
    brief?: Record<string, string>;
    script?: Record<string, unknown>;
  };
  preferredProvider?: FreeProviderId;
  agentRole?: AgentRoleId;
}): Promise<{
  reply: string;
  executedActions: ExecutedActionResult[];
  guidanceSteps: GuidanceStep[];
  clientDirectives: ChatClientDirectives;
  agentRole?: AgentRoleId;
  meta: { providerName: string; model: string; latencyMs: number };
}> {
  return postJson('/api/assistant/execute', payload);
}

// =========================================================================
// SOCIAL NETWORKS CONNECTIONS (6 PLATFORMS)
// =========================================================================
export interface SocialAccountConfig {
  platform: PublishPlatformId;
  label: string;
  envVar: string;
  secretConfigured: boolean;
  handle: string;
  accountId: string;
  webhookUrl: string;
  autoPublishEnabled: boolean;
  connected: boolean;
  lastTestedAt: string | null;
  lastTestStatus: string | null;
}

export async function fetchSocialConnections(): Promise<{ connections: SocialAccountConfig[] }> {
  const res = await fetch('/api/social/connections');
  if (!res.ok) throw new Error('Impossible de charger les réseaux sociaux.');
  return (await res.json()) as { connections: SocialAccountConfig[] };
}

export async function updateSocialConnectionApi(
  platform: PublishPlatformId,
  patch: {
    handle?: string;
    accountId?: string;
    webhookUrl?: string;
    autoPublishEnabled?: boolean;
  }
): Promise<{ connection: SocialAccountConfig }> {
  const res = await fetch(`/api/social/connections/${encodeURIComponent(platform)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Erreur sauvegarde réseau social.');
  }
  return (await res.json()) as { connection: SocialAccountConfig };
}

export async function testSocialConnectionApi(
  platform: PublishPlatformId
): Promise<{ ok: boolean; message: string; account: SocialAccountConfig }> {
  return postJson(`/api/social/connections/${encodeURIComponent(platform)}/test`, {});
}




