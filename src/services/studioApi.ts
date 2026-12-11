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
  | 'ollama'
  | 'uni';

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

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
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
export type AgentRoleId = string;

export interface UnifiedAgentRegistryItem {
  id: string;
  name: string;
  shortLabel: string;
  role: string;
  category: string;
  provider: FreeProviderId;
  model: string;
  allowedTools: string[];
  systemPrompt: string;
  active: boolean;
  scope?: 'internal' | 'external';
  externalType?: string;
  endpointUrl?: string;
  isBuiltin?: boolean;
}

export async function fetchAgentRegistryApi(): Promise<{
  total: number;
  activeCount: number;
  categories: string[];
  agents: UnifiedAgentRegistryItem[];
}> {
  const res = await fetch('/api/agents/registry');
  if (!res.ok) throw new Error('Impossible de charger le registre central des agents.');
  return (await res.json()) as {
    total: number;
    activeCount: number;
    categories: string[];
    agents: UnifiedAgentRegistryItem[];
  };
}

export interface UnifiedModelEngineItem {
  id: string;
  label: string;
  shortLabel: string;
  group: 'auto' | 'llm' | 'media';
  providerId: FreeProviderId;
  mediaEngine?: string;
  modelName: string;
  description: string;
  status: 'available' | 'local' | 'fallback';
  statusLabel: 'Disponible' | 'Local' | 'Fallback';
  endpointUrl?: string;
}

export interface UnifiedSkillCatalogItem {
  id: string;
  name: string;
  category: string;
  description: string;
  promptSnippet: string;
  source: 'preset' | 'studio' | 'external' | 'workflow';
  active: boolean;
}

export interface CommandBarRegistryResponse {
  agents: UnifiedAgentRegistryItem[];
  models: UnifiedModelEngineItem[];
  skills: UnifiedSkillCatalogItem[];
  discovery: {
    ollamaOnline: boolean;
    ollamaModels: string[];
    comfyUiOnline: boolean;
    comfyUiUrl: string;
    ffmpegAvailable: boolean;
    localReposDir: string;
    discoveredRepos: string[];
    reelsFactoryDir: string;
    reelsFactoryExists: boolean;
    discoveredWorkflows: string[];
  };
  counts: {
    agentsTotal: number;
    agentsActive: number;
    modelsTotal: number;
    skillsTotal: number;
  };
}

export async function fetchCommandBarRegistryApi(): Promise<CommandBarRegistryResponse> {
  const res = await fetch('/api/command-bar/registry');
  if (!res.ok) throw new Error('Impossible de charger le registre unifié de la barre de commande.');
  return (await res.json()) as CommandBarRegistryResponse;
}

export async function toggleRegistryAgentApi(
  id: string,
  active?: boolean
): Promise<{ ok: boolean; agent: UnifiedAgentRegistryItem; agents: UnifiedAgentRegistryItem[] }> {
  const res = await fetch(`/api/agents/registry/${encodeURIComponent(id)}/toggle`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(typeof active === 'boolean' ? { active } : {}),
  });
  if (!res.ok) throw new Error('Impossible de modifier le statut de cet agent.');
  return (await res.json()) as {
    ok: boolean;
    agent: UnifiedAgentRegistryItem;
    agents: UnifiedAgentRegistryItem[];
  };
}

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
  applyVideoSrc?: string;
  triggerVideoExport?: boolean;
  queueBatchVideos?: BatchVideoVariation[];
  refreshPublishSchedule?: boolean;
  refreshWorkflows?: boolean;
}

export interface RecommendedResourceItem {
  id: string;
  type: 'agent' | 'skill' | 'api' | 'workflow';
  domain: string;
  name: string;
  reason: string;
  url: string;
  envVar?: string;
  cloneCmd?: string;
  status: 'active' | 'missing' | 'recommended';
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
  selectedModelId?: string;
  selectedMediaEngine?: string;
  activeSkills?: string[];
  agentRole?: AgentRoleId;
}): Promise<{
  reply: string;
  executedActions: ExecutedActionResult[];
  guidanceSteps: GuidanceStep[];
  clientDirectives: ChatClientDirectives;
  agentRole?: AgentRoleId;
  meta: {
    providerName: string;
    model: string;
    latencyMs: number;
    agentName?: string;
    agentCategory?: string;
    selectedModelId?: string;
    selectedMediaEngine?: string;
    fallbackChain?: string[];
    activatedSkills?: string[];
    recommendedResources?: RecommendedResourceItem[];
  };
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





// =========================================================================
// OFFICE HUB & BUREAUCRATIC CONNECTORS (REAL WORD .DOCX, EXCEL .XLSX, GOOGLE DRIVE/SHEETS/DOCS)
// =========================================================================
export async function exportDocxApi(payload: {
  title: string;
  content: string;
  author?: string;
  subtitle?: string;
}): Promise<{ ok: boolean; message: string; filename?: string; sizeBytes?: number; downloadUrl: string }> {
  return postJson('/api/office/export-docx', payload);
}

export async function exportXlsxApi(payload: {
  sheetName?: string;
  filePrefix?: string;
  rows: Array<Record<string, unknown>>;
}): Promise<{ ok: boolean; message: string; filename?: string; sizeBytes?: number; downloadUrl: string }> {
  return postJson('/api/office/export-xlsx', payload);
}

export interface GoogleDriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
  size?: string;
}

export async function verifyGoogleWorkspaceTokenApi(accessToken: string): Promise<{
  ok: boolean;
  email?: string;
  scope?: string;
  expiresIn?: number;
  error?: string;
}> {
  const res = await fetch('/api/google-workspace/verify', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return (await res.json()) as {
    ok: boolean;
    email?: string;
    scope?: string;
    expiresIn?: number;
    error?: string;
  };
}

export async function listGoogleDriveFilesApi(
  accessToken: string,
  query = ''
): Promise<{ files: GoogleDriveFileItem[] }> {
  const res = await fetch(`/api/google-workspace/drive/files?q=${encodeURIComponent(query)}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Impossible de lister Google Drive.');
  return data as { files: GoogleDriveFileItem[] };
}

export async function createGoogleSheetApi(
  accessToken: string,
  payload: { title: string; sheetName?: string; rows: Array<Record<string, unknown>> }
): Promise<{ ok: boolean; spreadsheetId: string; spreadsheetUrl: string; message: string }> {
  const res = await fetch('/api/google-workspace/sheets/create', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Erreur création Google Sheets.');
  return data as { ok: boolean; spreadsheetId: string; spreadsheetUrl: string; message: string };
}

export async function createGoogleDocApi(
  accessToken: string,
  payload: { title: string; content: string }
): Promise<{ ok: boolean; documentId: string; documentUrl: string; message: string }> {
  const res = await fetch('/api/google-workspace/docs/create', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Erreur création Google Docs.');
  return data as { ok: boolean; documentId: string; documentUrl: string; message: string };
}

export async function uploadWorkspaceFileToDriveApi(
  accessToken: string,
  payload: { folder: WorkspaceFolderKey; filename: string }
): Promise<{ ok: boolean; fileId: string; name: string; webViewLink: string; message: string }> {
  const res = await fetch('/api/google-workspace/drive/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Erreur upload vers Google Drive.');
  return data as { ok: boolean; fileId: string; name: string; webViewLink: string; message: string };
}

// =========================================================================
// CRM PIPELINE & LEADS API
// =========================================================================
export interface CrmLead {
  id: string;
  name: string;
  phone: string;
  email: string;
  status: 'new' | 'contacted' | 'qualified' | 'won' | 'lost';
  value: string;
  category?: string;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export async function fetchCrmLeads(): Promise<{ leads: CrmLead[] }> {
  const res = await fetch('/api/crm/leads');
  if (!res.ok) throw new Error('Impossible de charger les leads CRM.');
  return (await res.json()) as { leads: CrmLead[] };
}

export async function createCrmLeadApi(payload: Partial<CrmLead>): Promise<{ lead: CrmLead; leads: CrmLead[] }> {
  return postJson('/api/crm/leads', payload);
}

export async function updateCrmLeadApi(id: string, patch: Partial<CrmLead>): Promise<{ lead: CrmLead; leads: CrmLead[] }> {
  const res = await fetch(`/api/crm/leads/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Impossible de mettre à jour ce lead.');
  return (await res.json()) as { lead: CrmLead; leads: CrmLead[] };
}

export async function deleteCrmLeadApi(id: string): Promise<{ ok: boolean; leads: CrmLead[] }> {
  const res = await fetch(`/api/crm/leads/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer ce lead.');
  return (await res.json()) as { ok: boolean; leads: CrmLead[] };
}

// =========================================================================
// ADMIN AGENTS, SKILLS & SYSTEM STATS API
// =========================================================================
export interface AdminAgent {
  id: string;
  scope?: 'internal' | 'external';
  name: string;
  role: string;
  provider?: string;
  model: string;
  systemPrompt?: string;
  externalType?: 'webhook' | 'openai-compatible' | 'n8n' | 'make' | 'dify' | 'custom';
  endpointUrl?: string;
  authHeaderName?: string;
  authToken?: string;
  active: boolean;
}

export interface AdminSkill {
  id: string;
  name: string;
  category: string;
  description?: string;
  promptSnippet?: string;
  active: boolean;
}

export async function fetchAdminAgents(): Promise<{ agents: AdminAgent[] }> {
  const res = await fetch('/api/admin/agents');
  if (!res.ok) throw new Error('Impossible de charger les agents.');
  return (await res.json()) as { agents: AdminAgent[] };
}

export async function createAdminAgentApi(payload: Partial<AdminAgent>): Promise<{ agent: AdminAgent; agents: AdminAgent[] }> {
  return postJson('/api/admin/agents', payload);
}

export async function updateAdminAgentApi(id: string, patch: Partial<AdminAgent>): Promise<{ agent: AdminAgent; agents: AdminAgent[] }> {
  const res = await fetch(`/api/admin/agents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Impossible de modifier cet agent.');
  return (await res.json()) as { agent: AdminAgent; agents: AdminAgent[] };
}

export async function deleteAdminAgentApi(id: string): Promise<{ ok: boolean; agents: AdminAgent[] }> {
  const res = await fetch(`/api/admin/agents/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer cet agent.');
  return (await res.json()) as { ok: boolean; agents: AdminAgent[] };
}

export async function runAdminAgentApi(
  id: string,
  payload: { prompt: string; categoryContext?: string; activeSkills?: string[] }
): Promise<{ ok: boolean; output: string; providerName: string; model: string; latencyMs: number }> {
  return postJson(`/api/admin/agents/${encodeURIComponent(id)}/run`, payload);
}

export async function fetchAdminSkills(): Promise<{ skills: AdminSkill[] }> {
  const res = await fetch('/api/admin/skills');
  if (!res.ok) throw new Error('Impossible de charger les skills.');
  return (await res.json()) as { skills: AdminSkill[] };
}

export async function createAdminSkillApi(payload: Partial<AdminSkill>): Promise<{ skill: AdminSkill; skills: AdminSkill[] }> {
  return postJson('/api/admin/skills', payload);
}

export async function updateAdminSkillApi(id: string, patch: Partial<AdminSkill>): Promise<{ skill: AdminSkill; skills: AdminSkill[] }> {
  const res = await fetch(`/api/admin/skills/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Impossible de modifier ce skill.');
  return (await res.json()) as { skill: AdminSkill; skills: AdminSkill[] };
}

export async function deleteAdminSkillApi(id: string): Promise<{ ok: boolean; skills: AdminSkill[] }> {
  const res = await fetch(`/api/admin/skills/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer ce skill.');
  return (await res.json()) as { ok: boolean; skills: AdminSkill[] };
}

export async function seedProSkillsPackApi(): Promise<{ ok: boolean; addedCount: number; skills: AdminSkill[] }> {
  return postJson('/api/admin/skills/seed-pro-pack', {});
}

export async function importAdminSkillsApi(payload: {
  skills?: Array<Partial<AdminSkill>>;
  rawText?: string;
  defaultCategory?: string;
}): Promise<{ ok: boolean; importedCount: number; skills: AdminSkill[] }> {
  return postJson('/api/admin/skills/import', payload);
}

export async function syncExternalSkillsFolderApi(payload?: {
  folderPath?: string;
  uploadedFiles?: Array<{ name: string; relativePath?: string; content: string }>;
}): Promise<{
  ok: boolean;
  mode: 'local-fs' | 'browser-upload';
  scannedPath: string;
  pathExists: boolean;
  addedCount: number;
  updatedCount: number;
  zipArchivesDetected?: string[];
  externalSkillsCount: number;
  skills: AdminSkill[];
}> {
  return postJson('/api/skills/sync-folder', payload || {});
}

// =========================================================================
// BACKEND ADMIN APP BUILDER API
// =========================================================================
export interface BuilderFileEntry {
  relPath: string;
  area: 'workspace' | 'source';
  writable: boolean;
  sizeBytes: number;
}

export async function fetchBuilderConfigApi(): Promise<{
  config: import('../types/campaign').AppBuilderConfig;
}> {
  const res = await fetch('/api/admin/builder/config');
  if (!res.ok) throw new Error('Impossible de charger la configuration App Builder.');
  return (await res.json()) as { config: import('../types/campaign').AppBuilderConfig };
}

export async function saveBuilderConfigApi(
  patch: Partial<import('../types/campaign').AppBuilderConfig>
): Promise<{ ok: boolean; config: import('../types/campaign').AppBuilderConfig }> {
  const res = await fetch('/api/admin/builder/config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Erreur sauvegarde Builder.');
  return data as { ok: boolean; config: import('../types/campaign').AppBuilderConfig };
}

export async function addBuilderModuleApi(
  payload: Partial<import('../types/campaign').CustomAppModule>
): Promise<{
  ok: boolean;
  module: import('../types/campaign').CustomAppModule;
  config: import('../types/campaign').AppBuilderConfig;
}> {
  return postJson('/api/admin/builder/modules', payload);
}

export async function deleteBuilderModuleApi(
  id: string
): Promise<{ ok: boolean; config: import('../types/campaign').AppBuilderConfig }> {
  const res = await fetch(`/api/admin/builder/modules/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer ce module.');
  return (await res.json()) as { ok: boolean; config: import('../types/campaign').AppBuilderConfig };
}

export async function aiGenerateBuilderAssetApi(payload: {
  prompt: string;
  target: 'module' | 'skill';
}): Promise<{ ok: boolean; raw: string; providerName: string; model: string }> {
  return postJson('/api/admin/builder/ai-generate', payload);
}

export async function listBuilderFilesApi(): Promise<{ files: BuilderFileEntry[] }> {
  const res = await fetch('/api/admin/builder/files');
  if (!res.ok) throw new Error('Impossible de lister les fichiers.');
  return (await res.json()) as { files: BuilderFileEntry[] };
}

export async function readBuilderFileApi(
  relPath: string
): Promise<{ relPath: string; writable: boolean; content: string }> {
  const res = await fetch(`/api/admin/builder/file?rel=${encodeURIComponent(relPath)}`);
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Impossible de lire ce fichier.');
  return data as { relPath: string; writable: boolean; content: string };
}

export async function writeBuilderFileApi(
  relPath: string,
  content: string
): Promise<{ ok: boolean; relPath: string; sizeBytes: number }> {
  return postJson('/api/admin/builder/file', { relPath, content });
}

export interface BackendSystemStats {
  app: string;
  version: string;
  nodeVersion?: string;
  platform?: string;
  uptimeSec: number;
  memoryUsage: Record<string, number>;
  ffmpegAvailable: boolean;
  ffmpegVersion?: string;
  ffprobeAvailable?: boolean;
  ffprobeVersion?: string;
  sqliteWal: boolean;
  activeWorkspace: string;
  workspaceFoldersCount?: number;
  workspaceTotalFiles?: number;
  workspaceTotalBytes?: number;
  configuredLlmProviders?: number;
  totalLlmProviders?: number;
  crmLeadsCount?: number;
  agentsCount?: number;
  skillsCount?: number;
  recentLogs?: Array<{ ts: string; level: 'info' | 'warn' | 'error'; scope: string; message: string }>;
}

export async function fetchSystemStats(): Promise<BackendSystemStats> {
  const res = await fetch('/api/admin/system-stats');
  if (!res.ok) throw new Error('Impossible de charger les stats système.');
  return (await res.json()) as BackendSystemStats;
}

// =========================================================================
// AUTOMATION ENGINE API
// =========================================================================
export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  platform: string;
  condition: string;
  actionType: 'ai_reply' | 'crm_lead' | 'webhook' | 'content_batch' | 'callcenter_funnel';
  actionPrompt: string;
  webhookUrl?: string;
  active: boolean;
  runCount: number;
  lastRunAt: string | null;
  lastResult?: string;
}

export async function fetchAutomationsApi(): Promise<{ rules: AutomationRule[] }> {
  const res = await fetch('/api/automations');
  if (!res.ok) throw new Error('Impossible de charger les automations.');
  return (await res.json()) as { rules: AutomationRule[] };
}

export async function createAutomationApi(
  payload: Partial<AutomationRule>
): Promise<{ ok: boolean; rule: AutomationRule; rules: AutomationRule[] }> {
  return postJson('/api/automations', payload);
}

export async function updateAutomationApi(
  id: string,
  patch: Partial<AutomationRule>
): Promise<{ ok: boolean; rule: AutomationRule; rules: AutomationRule[] }> {
  const res = await fetch(`/api/automations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Impossible de modifier cette automation.');
  return (await res.json()) as { ok: boolean; rule: AutomationRule; rules: AutomationRule[] };
}

export async function deleteAutomationApi(id: string): Promise<{ ok: boolean; rules: AutomationRule[] }> {
  const res = await fetch(`/api/automations/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer cette automation.');
  return (await res.json()) as { ok: boolean; rules: AutomationRule[] };
}

export async function runAutomationApi(
  id: string,
  context?: string
): Promise<{ ok: boolean; output: string; rule: AutomationRule; rules: AutomationRule[] }> {
  return postJson(`/api/automations/${encodeURIComponent(id)}/run`, { context });
}

// =========================================================================
// CALL CENTER MANAGER + ADAPTIVE ML ENGINE API
// =========================================================================
export interface CallCenterCatalogItem {
  id: string;
  name: string;
  price: string;
  description: string;
  mediaType: 'image' | 'video' | 'audio' | 'catalog';
  mediaUrl: string;
  linkUrl?: string;
  tags: string[];
}

export interface CallCenterMessageLog {
  id: string;
  ts: string;
  platform: string;
  clientName: string;
  clientMessage: string;
  detectedBehaviour: string;
  funnelStage: string;
  leadScore: number;
  aiTextReply: string;
  voiceAudioUrl?: string;
  attachedMedia: Array<{ name: string; mediaType: string; mediaUrl: string; price?: string }>;
  feedback?: 'up' | 'down' | null;
}

export interface CallCenterState {
  config: {
    businessName: string;
    businessDescription: string;
    tone: string;
    language: string;
    autoReplyEnabled: boolean;
    autoVoiceReply: boolean;
    voiceName: string;
    autoCreateCrmLead: boolean;
    enabledPlatforms: string[];
    funnelStages: string[];
  };
  mlMemory: {
    totalInteractions: number;
    positiveReinforcements: number;
    correctionsCount: number;
    adaptationScore: number;
    learnedPatterns: Array<{
      id: string;
      trigger: string;
      winningResponse: string;
      behaviour: string;
      weight: number;
    }>;
    behaviourDistribution: Record<string, number>;
  };
  catalog: CallCenterCatalogItem[];
  conversations: CallCenterMessageLog[];
}

export interface WorkspaceMediaItem {
  folder: string;
  name: string;
  url: string;
  mediaType: 'image' | 'video' | 'audio';
}

export async function fetchCallCenterStateApi(): Promise<{
  state: CallCenterState;
  workspaceMedia: WorkspaceMediaItem[];
}> {
  const res = await fetch('/api/callcenter/state');
  if (!res.ok) throw new Error('Impossible de charger Call Center ML.');
  return (await res.json()) as { state: CallCenterState; workspaceMedia: WorkspaceMediaItem[] };
}

export async function saveCallCenterConfigApi(
  patch: Partial<CallCenterState['config']>
): Promise<{ ok: boolean; state: CallCenterState }> {
  const res = await fetch('/api/callcenter/config', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde Call Center.');
  return (await res.json()) as { ok: boolean; state: CallCenterState };
}

export async function addCallCenterCatalogApi(
  payload: Partial<CallCenterCatalogItem>
): Promise<{ ok: boolean; item: CallCenterCatalogItem; state: CallCenterState }> {
  return postJson('/api/callcenter/catalog', payload);
}

export async function deleteCallCenterCatalogApi(
  id: string
): Promise<{ ok: boolean; state: CallCenterState }> {
  const res = await fetch(`/api/callcenter/catalog/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Erreur suppression produit.');
  return (await res.json()) as { ok: boolean; state: CallCenterState };
}

export async function handleCallCenterMessageApi(payload: {
  platform: string;
  clientName: string;
  clientMessage: string;
  includeVoice?: boolean;
}): Promise<{ ok: boolean; record: CallCenterMessageLog; state: CallCenterState; providerName: string }> {
  return postJson('/api/callcenter/handle-message', payload);
}

export async function sendCallCenterFeedbackApi(payload: {
  conversationId: string;
  rating: 'up' | 'down';
  improvedRule?: string;
}): Promise<{ ok: boolean; state: CallCenterState }> {
  return postJson('/api/callcenter/feedback', payload);
}

// =========================================================================
// WEBSITES INTEGRATION API
// =========================================================================
export interface IntegratedWebsite {
  id: string;
  name: string;
  url: string;
  cms: string;
  webhookSecret: string;
  status: 'unknown' | 'online' | 'error';
  httpStatus?: number;
  latencyMs?: number;
  pageTitle?: string;
  metaDescription?: string;
  lastCheckedAt?: string;
  aiAudit?: string;
}

export async function fetchWebsitesApi(): Promise<{ websites: IntegratedWebsite[] }> {
  const res = await fetch('/api/websites');
  if (!res.ok) throw new Error('Impossible de charger les sites web.');
  return (await res.json()) as { websites: IntegratedWebsite[] };
}

export async function addWebsiteApi(payload: {
  name: string;
  url: string;
  cms: string;
}): Promise<{ ok: boolean; site: IntegratedWebsite; websites: IntegratedWebsite[] }> {
  return postJson('/api/websites', payload);
}

export async function deleteWebsiteApi(id: string): Promise<{ ok: boolean; websites: IntegratedWebsite[] }> {
  const res = await fetch(`/api/websites/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Erreur suppression site web.');
  return (await res.json()) as { ok: boolean; websites: IntegratedWebsite[] };
}

export async function probeWebsiteApi(
  id: string
): Promise<{ ok: boolean; site: IntegratedWebsite; websites: IntegratedWebsite[] }> {
  return postJson(`/api/websites/${encodeURIComponent(id)}/probe`, {});
}

export async function aiAuditWebsiteApi(
  id: string
): Promise<{ ok: boolean; audit: string; site: IntegratedWebsite; websites: IntegratedWebsite[] }> {
  return postJson(`/api/websites/${encodeURIComponent(id)}/ai-audit`, {});
}

// =========================================================================
// BUSINESS OS INTEGRATION API
// =========================================================================
export interface IntegratedBusiness {
  id: string;
  name: string;
  sector: string;
  offer: string;
  pricing: string;
  targetAudience: string;
  websiteUrl?: string;
  socialChannels: string[];
  monthlyRevenueGoal: string;
  assignedAgents: string[];
  aiOpsPlan?: string;
  active: boolean;
  createdAt: string;
}

export async function fetchBusinessesApi(): Promise<{ businesses: IntegratedBusiness[] }> {
  const res = await fetch('/api/businesses');
  if (!res.ok) throw new Error('Impossible de charger les business.');
  return (await res.json()) as { businesses: IntegratedBusiness[] };
}

export async function addBusinessApi(
  payload: Partial<IntegratedBusiness>
): Promise<{ ok: boolean; business: IntegratedBusiness; businesses: IntegratedBusiness[] }> {
  return postJson('/api/businesses', payload);
}

export async function updateBusinessApi(
  id: string,
  patch: Partial<IntegratedBusiness>
): Promise<{ ok: boolean; business: IntegratedBusiness; businesses: IntegratedBusiness[] }> {
  const res = await fetch(`/api/businesses/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Impossible de modifier ce business.');
  return (await res.json()) as { ok: boolean; business: IntegratedBusiness; businesses: IntegratedBusiness[] };
}

export async function deleteBusinessApi(id: string): Promise<{ ok: boolean; businesses: IntegratedBusiness[] }> {
  const res = await fetch(`/api/businesses/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer ce business.');
  return (await res.json()) as { ok: boolean; businesses: IntegratedBusiness[] };
}

export async function generateBusinessOpsPlanApi(
  id: string
): Promise<{ ok: boolean; plan: string; business: IntegratedBusiness; businesses: IntegratedBusiness[]; providerName: string }> {
  return postJson(`/api/businesses/${encodeURIComponent(id)}/ai-ops-plan`, {});
}

// =========================================================================
// DEV STUDIO AI CODE GENERATOR API
// =========================================================================
export async function generateDevCodeApi(payload: {
  prompt: string;
  stack: string;
}): Promise<{ ok: boolean; code: string; providerName: string; model: string }> {
  return postJson('/api/dev/generate-code', payload);
}

export interface DevApiKeysStatus {
  gemini: boolean;
  groq: boolean;
  openrouter: boolean;
  deepseek: boolean;
  mistral: boolean;
  huggingface: boolean;
  elevenlabs: boolean;
  binance: boolean;
  kucoin: boolean;
  bybit: boolean;
  okx: boolean;
  cmc: boolean;
  alphaVantage: boolean;
  metaAds: boolean;
  whatsapp: boolean;
  telegram: boolean;
  googleMaps: boolean;
  ollama: boolean;
}

export async function fetchDevApiKeysStatus(): Promise<{ ok: boolean; keys: DevApiKeysStatus }> {
  return fetchJson('/api/dev/api-keys/status');
}

export async function saveDevApiKeys(keys: Record<string, string>): Promise<{ ok: boolean; message: string }> {
  return postJson('/api/dev/api-keys/save', keys);
}

export interface OpenSourceTestResult {
  ok: boolean;
  target: string;
  port: number;
  connected: boolean;
  latencyMs: number;
  statusDetail: string;
  endpoint: string;
}

export async function testOpenSourceAppConnection(
  target: string,
  port: number,
  host = '127.0.0.1'
): Promise<OpenSourceTestResult> {
  return postJson('/api/dev/open-source/test-connection', { target, port, host });
}

// =========================================================================
// MASTER SETTINGS (ALL APP + STREAMING/OBS/CAM/MIC + INTEGRATIONS)
// =========================================================================
export interface MasterSettingsData {
  general: {
    localPath: string;
    defaultLang: string;
    voiceEngine: string;
    themePreset: string;
    autoSaveWorkspace: boolean;
    defaultLlmProvider: string;
    defaultExportFormat: '9:16' | '16:9' | '1:1' | '4:5';
    defaultExportQuality: '720p' | '1080p' | '1440p' | '4k';
    autoArchiveRecordings: boolean;
    enableCallCenterAutoLearn: boolean;
    enableDesktopNotifications: boolean;
  };
  streaming: {
    presetProfile: 'low-latency-kick' | 'ultra-hd-60' | 'balanced-1080p' | 'podcast-audio';
    resolution: '1280x720' | '1920x1080' | '2560x1440' | '3840x2160';
    fps: 30 | 60;
    videoBitrateKbps: number;
    audioBitrateKbps: number;
    audioSampleRate: 44100 | 48000;
    encoder: 'nvenc' | 'x264' | 'vp9' | 'av1';
    rateControl: 'CBR' | 'VBR';
    keyframeIntervalSec: number;
    lowLatencyMode: boolean;
    noiseSuppression: boolean;
    echoCancellation: boolean;
    autoGainControl: boolean;
    preferredCameraId: string;
    preferredMicId: string;
    obsWebsocketUrl: string;
    obsDefaultScene: string;
    obsProfileName: string;
    obsAutoRecordOnLive: boolean;
  };
  platforms: Record<
    string,
    {
      enabled: boolean;
      handle: string;
      rtmpUrl?: string;
      webhookUrl?: string;
      notes?: string;
    }
  >;
  tools: Record<
    string,
    {
      enabled: boolean;
      endpoint?: string;
      notes?: string;
    }
  >;
  updatedAt: string;
}

export async function fetchMasterSettingsApi(): Promise<{ settings: MasterSettingsData }> {
  const res = await fetch('/api/settings/master');
  if (!res.ok) throw new Error('Impossible de charger les paramètres master.');
  return (await res.json()) as { settings: MasterSettingsData };
}

export async function saveMasterSettingsApi(
  payload: Partial<MasterSettingsData>
): Promise<{ ok: boolean; settings: MasterSettingsData }> {
  const res = await fetch('/api/settings/master', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Erreur sauvegarde paramètres.');
  return data as { ok: boolean; settings: MasterSettingsData };
}

// =========================================================================
// ULTRA-SENIOR MULTI-BRAIN COPILOT API
// =========================================================================
export type MultiBrainId =
  | 'ceo_businessman'
  | 'ops_manager'
  | 'media_buyer'
  | 'automator'
  | 'senior_dev'
  | 'art_designer'
  | 'sales_advisor'
  | 'viral_director'
  | 'streamer_model'
  | 'exec_assistant';

export interface MultiBrainInsight {
  brainId: MultiBrainId;
  title: string;
  role: string;
  analysis: string;
  providerName: string;
  model: string;
  latencyMs: number;
}

export interface MultiBrainResponse {
  ok: boolean;
  brainCount: number;
  totalLatencyMs: number;
  synthesisProvider: string;
  masterSynthesis: string;
  brains: MultiBrainInsight[];
  savedFilePath?: string;
}

export async function runMultiBrainCopilotApi(payload: {
  prompt: string;
  brainIds: MultiBrainId[];
  provider?: FreeProviderId;
  saveToWorkspace?: boolean;
  projectContext?: {
    categoryTitle?: string;
    categoryObjective?: string;
    brandName?: string;
    productName?: string;
    heroPrice?: string;
    language?: string;
  };
}): Promise<MultiBrainResponse> {
  return postJson('/api/copilot/multi-brain', payload);
}

// =========================================================================
// HUMAN RESOURCES (RH) API
// =========================================================================
export interface HrMember {
  id: string;
  fullName: string;
  role: 'Confirmatrice' | 'Manager' | 'Closer' | 'Media Buyer' | 'Monteur Vidéo' | 'Développeur' | 'Admin';
  department: 'Call Center' | 'Direction' | 'Marketing' | 'Production' | 'Tech';
  email: string;
  phone: string;
  shift: string;
  status: 'active' | 'paused' | 'onboarding';
  dailyTarget: number;
  confirmedCount: number;
  callsHandled: number;
  tasksCompleted: number;
  baseSalary: number;
  bonusPerConfirmation: number;
  permissions: string[];
  onboardingSteps: Array<{ label: string; done: boolean }>;
  createdAt: string;
}

export async function fetchHrMembersApi(): Promise<{ members: HrMember[] }> {
  const res = await fetch('/api/hr/members');
  if (!res.ok) throw new Error('Impossible de charger les membres RH.');
  return (await res.json()) as { members: HrMember[] };
}

export async function addHrMemberApi(payload: Partial<HrMember>): Promise<{ ok: boolean; member: HrMember; members: HrMember[] }> {
  return postJson('/api/hr/members', payload);
}

export async function updateHrMemberApi(id: string, patch: Partial<HrMember>): Promise<{ ok: boolean; member: HrMember; members: HrMember[] }> {
  const res = await fetch(`/api/hr/members/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Impossible de modifier ce membre RH.');
  return (await res.json()) as { ok: boolean; member: HrMember; members: HrMember[] };
}

export async function deleteHrMemberApi(id: string): Promise<{ ok: boolean; members: HrMember[] }> {
  const res = await fetch(`/api/hr/members/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Impossible de supprimer ce membre RH.');
  return (await res.json()) as { ok: boolean; members: HrMember[] };
}

// =========================================================================
// CLICKUP CLONE WORKSPACE API
// =========================================================================
export interface ClickUpSpace {
  id: string;
  name: string;
  color: string;
  lists: string[];
}

export interface ClickUpTask {
  id: string;
  spaceId: string;
  listName: string;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'urgent' | 'high' | 'normal' | 'low';
  assigneeType: 'human' | 'ai_agent';
  assigneeId: string;
  assigneeName: string;
  dueDate: string;
  trackedSeconds: number;
  subtasks: Array<{ id: string; title: string; done: boolean }>;
  comments: Array<{ id: string; author: string; text: string; at: string }>;
  aiOutput?: string;
  createdAt: string;
}

export async function fetchClickUpStateApi(): Promise<{ spaces: ClickUpSpace[]; tasks: ClickUpTask[]; hrMembers: HrMember[] }> {
  const res = await fetch('/api/clickup/state');
  if (!res.ok) throw new Error('Impossible de charger ClickUp Workspace.');
  return (await res.json()) as { spaces: ClickUpSpace[]; tasks: ClickUpTask[]; hrMembers: HrMember[] };
}

export async function createClickUpSpaceApi(payload: { name: string; color: string; lists: string[] }): Promise<{ ok: boolean; space: ClickUpSpace; spaces: ClickUpSpace[]; tasks: ClickUpTask[] }> {
  return postJson('/api/clickup/spaces', payload);
}

export async function createClickUpTaskApi(payload: Partial<ClickUpTask>): Promise<{ ok: boolean; task: ClickUpTask; spaces: ClickUpSpace[]; tasks: ClickUpTask[] }> {
  return postJson('/api/clickup/tasks', payload);
}

export async function updateClickUpTaskApi(id: string, patch: Partial<ClickUpTask>): Promise<{ ok: boolean; task: ClickUpTask; spaces: ClickUpSpace[]; tasks: ClickUpTask[] }> {
  const res = await fetch(`/api/clickup/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur mise à jour tâche ClickUp.');
  return (await res.json()) as { ok: boolean; task: ClickUpTask; spaces: ClickUpSpace[]; tasks: ClickUpTask[] };
}

export async function deleteClickUpTaskApi(id: string): Promise<{ ok: boolean; spaces: ClickUpSpace[]; tasks: ClickUpTask[] }> {
  const res = await fetch(`/api/clickup/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Erreur suppression tâche ClickUp.');
  return (await res.json()) as { ok: boolean; spaces: ClickUpSpace[]; tasks: ClickUpTask[] };
}

export async function aiExecuteClickUpTaskApi(id: string): Promise<{ ok: boolean; task: ClickUpTask; output: string; spaces: ClickUpSpace[]; tasks: ClickUpTask[] }> {
  return postJson(`/api/clickup/tasks/${encodeURIComponent(id)}/ai-execute`, {});
}

// =========================================================================
// CALL CENTER HYBRID (SCRIPTS, ORDERS HUMAN/AI, AUTOMATIONS) API
// =========================================================================
export interface CallCenterScript {
  id: string;
  title: string;
  productName: string;
  stage: 'Accueil' | 'Qualification' | 'Objections' | 'Upsell' | 'Confirmation COD';
  language: string;
  content: string;
  usedBy: 'both' | 'human' | 'ai';
  createdAt: string;
}

export interface CallCenterOrderLead {
  id: string;
  customerName: string;
  contact: string;
  channel: string;
  productName: string;
  price: string;
  city: string;
  status: 'pending' | 'confirmed' | 'callback' | 'cancelled' | 'delivered';
  handlerType: 'human' | 'ai_agent';
  handlerId: string;
  handlerName: string;
  notes: string;
  lastAiAction?: string;
  updatedAt: string;
}

export interface CallCenterAutoRule {
  id: string;
  name: string;
  trigger: 'new_order' | 'no_answer' | 'confirmed' | 'price_objection';
  action: string;
  active: boolean;
  runs: number;
}

export async function fetchCallCenterHybridApi(): Promise<{
  scripts: CallCenterScript[];
  orders: CallCenterOrderLead[];
  automations: CallCenterAutoRule[];
  hrOperators: HrMember[];
}> {
  const res = await fetch('/api/callcenter/hybrid');
  if (!res.ok) throw new Error('Impossible de charger le Call Center Hybride.');
  return (await res.json()) as {
    scripts: CallCenterScript[];
    orders: CallCenterOrderLead[];
    automations: CallCenterAutoRule[];
    hrOperators: HrMember[];
  };
}

export async function addCallCenterScriptApi(
  payload: Partial<CallCenterScript>
): Promise<{ ok: boolean; script: CallCenterScript; scripts: CallCenterScript[] }> {
  return postJson('/api/callcenter/scripts', payload);
}

export async function deleteCallCenterScriptApi(
  id: string
): Promise<{ ok: boolean; scripts: CallCenterScript[] }> {
  const res = await fetch(`/api/callcenter/scripts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Erreur suppression script.');
  return (await res.json()) as { ok: boolean; scripts: CallCenterScript[] };
}

export async function addCallCenterOrderApi(
  payload: Partial<CallCenterOrderLead>
): Promise<{ ok: boolean; order: CallCenterOrderLead; orders: CallCenterOrderLead[] }> {
  return postJson('/api/callcenter/orders', payload);
}

export async function updateCallCenterOrderApi(
  id: string,
  patch: Partial<CallCenterOrderLead>
): Promise<{ ok: boolean; order: CallCenterOrderLead; orders: CallCenterOrderLead[]; hrOperators?: HrMember[] }> {
  const res = await fetch(`/api/callcenter/orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur mise à jour commande.');
  return (await res.json()) as {
    ok: boolean;
    order: CallCenterOrderLead;
    orders: CallCenterOrderLead[];
    hrOperators?: HrMember[];
  };
}

export async function aiHandleCallCenterOrderApi(
  id: string
): Promise<{ ok: boolean; order: CallCenterOrderLead; reply: string; orders: CallCenterOrderLead[] }> {
  return postJson(`/api/callcenter/orders/${encodeURIComponent(id)}/ai-handle`, {});
}

export async function addCallCenterAutoRuleApi(
  payload: Partial<CallCenterAutoRule>
): Promise<{ ok: boolean; rule: CallCenterAutoRule; automations: CallCenterAutoRule[] }> {
  return postJson('/api/callcenter/automations', payload);
}

export async function updateCallCenterAutoRuleApi(
  id: string,
  patch: Partial<CallCenterAutoRule>
): Promise<{ ok: boolean; automations: CallCenterAutoRule[] }> {
  const res = await fetch(`/api/callcenter/automations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur mise à jour règle Call Center.');
  return (await res.json()) as { ok: boolean; automations: CallCenterAutoRule[] };
}

// =========================================================================
// OPEN-SOURCE MODELS & EXTERNAL SPECIALIST AGENTS (INSTINCT, HERMES, BIONIC, WANGP, COMFYUI...)
// =========================================================================
export interface OpenSourceModelRecord {
  id: string;
  name: string;
  engine:
    | 'ollama'
    | 'bionic'
    | 'wangp'
    | 'comfyui'
    | 'lmstudio'
    | 'vllm'
    | 'jan'
    | 'gpt4all'
    | 'koboldcpp'
    | 'llamacpp'
    | 'openrouter'
    | 'huggingface'
    | 'groq'
    | 'cerebras'
    | 'nvidia'
    | 'sambanova'
    | 'deepseek'
    | 'mistral'
    | 'github'
    | 'cloudflare'
    | 'custom';
  mode: 'local' | 'cloud';
  modelId: string;
  endpointUrl: string;
  contextWindow: string;
  active: boolean;
  notes: string;
}

export interface ExternalSpecialistAgent {
  id: string;
  name: string;
  preset:
    | 'instinct'
    | 'hermes'
    | 'bionic_agent'
    | 'wangp_video'
    | 'comfyui_workflow'
    | 'gaming_agent'
    | 'obs_master_agent'
    | 'openhands'
    | 'crewai'
    | 'langgraph'
    | 'n8n_agent'
    | 'custom';
  mode: 'local' | 'cloud';
  endpointUrl: string;
  modelName: string;
  capabilities: string[];
  active: boolean;
  description: string;
}

export async function fetchOpenEcosystemApi(): Promise<{
  models: OpenSourceModelRecord[];
  externalAgents: ExternalSpecialistAgent[];
}> {
  const res = await fetch('/api/open-ecosystem');
  if (!res.ok) throw new Error('Impossible de charger l’écosystème Open-Source.');
  return (await res.json()) as {
    models: OpenSourceModelRecord[];
    externalAgents: ExternalSpecialistAgent[];
  };
}

export async function addOpenSourceModelApi(
  payload: Partial<OpenSourceModelRecord>
): Promise<{ ok: boolean; model: OpenSourceModelRecord; models: OpenSourceModelRecord[] }> {
  return postJson('/api/open-ecosystem/models', payload);
}

export async function deleteOpenSourceModelApi(
  id: string
): Promise<{ ok: boolean; models: OpenSourceModelRecord[] }> {
  const res = await fetch(`/api/open-ecosystem/models/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Erreur suppression modèle.');
  return (await res.json()) as { ok: boolean; models: OpenSourceModelRecord[] };
}

export async function addExternalSpecialistAgentApi(
  payload: Partial<ExternalSpecialistAgent>
): Promise<{ ok: boolean; agent: ExternalSpecialistAgent; externalAgents: ExternalSpecialistAgent[] }> {
  return postJson('/api/open-ecosystem/agents', payload);
}

export async function deleteExternalSpecialistAgentApi(
  id: string
): Promise<{ ok: boolean; externalAgents: ExternalSpecialistAgent[] }> {
  const res = await fetch(`/api/open-ecosystem/agents/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Erreur suppression agent externe.');
  return (await res.json()) as { ok: boolean; externalAgents: ExternalSpecialistAgent[] };
}

export async function testOpenEcosystemCloudApi(payload: {
  prompt: string;
  name: string;
  modelId?: string;
  providerHint?: string;
}): Promise<{ ok: boolean; output: string; providerName: string; model: string }> {
  return postJson('/api/open-ecosystem/test-cloud', payload);
}

export async function generateOpenEcosystemWorkflowApi(payload: {
  engine: 'comfyui' | 'wangp' | 'bionic' | string;
  prompt: string;
}): Promise<{
  ok: boolean;
  engine: string;
  filename: string;
  savedPath: string;
  workflow: Record<string, unknown>;
}> {
  return postJson('/api/open-ecosystem/generate-workflow', payload);
}

// =========================================================================
// PERSONAL ADAPTIVE MACHINE LEARNING BRAIN API
// =========================================================================
export interface PersonalMlRule {
  id: string;
  category: string;
  patternText: string;
  actionDirective: string;
  confidence: number;
  active: boolean;
  source: 'observed' | 'manual' | 'ml_synthesized';
  createdAt: string;
}

export interface PersonalMlState {
  ownerStyleSummary: string;
  autonomyLevel: 'assist' | 'copilot' | 'autopilot';
  events: Array<{ id: string; module: string; action: string; detail: string; at: string }>;
  learnedRules: PersonalMlRule[];
  proactiveSuggestions: Array<{ id: string; title: string; reason: string; targetModule: string; prompt: string }>;
  lastTrainedAt: string | null;
}

export async function fetchPersonalMlApi(): Promise<{ state: PersonalMlState }> {
  const res = await fetch('/api/personal-ml');
  if (!res.ok) throw new Error('Impossible de charger le Cerveau ML Personnel.');
  return (await res.json()) as { state: PersonalMlState };
}

export async function observePersonalMlApi(payload: {
  module?: string;
  action?: string;
  detail?: string;
  autonomyLevel?: 'assist' | 'copilot' | 'autopilot';
  ownerStyleSummary?: string;
}): Promise<{ ok: boolean; state: PersonalMlState }> {
  return postJson('/api/personal-ml/observe', payload);
}

export async function addPersonalMlRuleApi(payload: Partial<PersonalMlRule>): Promise<{ ok: boolean; rule: PersonalMlRule; state: PersonalMlState }> {
  return postJson('/api/personal-ml/rules', payload);
}

export async function updatePersonalMlRuleApi(id: string, patch: Partial<PersonalMlRule>): Promise<{ ok: boolean; state: PersonalMlState }> {
  const res = await fetch(`/api/personal-ml/rules/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur modification règle ML.');
  return (await res.json()) as { ok: boolean; state: PersonalMlState };
}

export async function deletePersonalMlRuleApi(id: string): Promise<{ ok: boolean; state: PersonalMlState }> {
  const res = await fetch(`/api/personal-ml/rules/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Erreur suppression règle ML.');
  return (await res.json()) as { ok: boolean; state: PersonalMlState };
}

export async function synthesizePersonalMlApi(note?: string): Promise<{ ok: boolean; state: PersonalMlState; providerName: string }> {
  return postJson('/api/personal-ml/synthesize', { note: note || '' });
}

// =========================================================================
// DEV STUDIO UNIVERSAL IMPORT / EXPORT BUNDLE API
// =========================================================================
export async function exportUniversalDevBundleApi(scopes: string[] = ['all']): Promise<{ ok: boolean; bundle: Record<string, unknown> }> {
  const res = await fetch(`/api/dev/bundle/export?scopes=${encodeURIComponent(scopes.join(','))}`);
  if (!res.ok) throw new Error('Impossible d’exporter le bundle universel.');
  return (await res.json()) as { ok: boolean; bundle: Record<string, unknown> };
}

export async function importUniversalDevBundleApi(bundle: Record<string, unknown>): Promise<{ ok: boolean; imported: Record<string, number> }> {
  return postJson('/api/dev/bundle/import', { bundle });
}

// =========================================================================
// GAMING HUB, DEDICATED GAMING AGENT & OBS-STUDIO-MASTER INTEGRATION API
// =========================================================================
export interface GamingPlatformRecord {
  id: string;
  name: string;
  category: 'stream' | 'launcher' | 'community' | 'cloud';
  connected: boolean;
  handle: string;
  endpointOrRtmp: string;
  streamKeyOrToken: string;
  autoClipHighlights: boolean;
  portalUrl: string;
  notes: string;
}

export interface ObsMasterSceneRecord {
  id: string;
  name: string;
  resolution: '1920x1080' | '1080x1920' | '2560x1440';
  sources: string[];
  hotkey: string;
  active: boolean;
}

export interface GamingHubState {
  obsStudioMaster: {
    enabledAsOption: boolean;
    localSourcePath: string;
    executablePath: string;
    buildPreset: 'cmake-vs2022-release' | 'portable-bin-64bit' | 'custom-fork';
    websocketUrl: string;
    websocketPassword: string;
    activeProfile: string;
    activeSceneCollection: string;
    replayBufferSec: number;
    vertical916Simulcast: boolean;
    nvencAv1Enabled: boolean;
    audioTrackSplit: boolean;
    targetFps: 60 | 120 | 144 | 240;
    activeGameTitle: string;
    scenes: ObsMasterSceneRecord[];
  };
  platforms: GamingPlatformRecord[];
  agentHistory: Array<{
    id: string;
    at: string;
    prompt: string;
    reply: string;
    providerName: string;
  }>;
  updatedAt: string;
}

export async function fetchGamingStateApi(): Promise<{ state: GamingHubState }> {
  const res = await fetch('/api/gaming/state');
  if (!res.ok) throw new Error('Impossible de charger l’état Gaming & OBS Studio Master.');
  return (await res.json()) as { state: GamingHubState };
}

export async function saveGamingStateApi(
  patch: Partial<GamingHubState>
): Promise<{ ok: boolean; state: GamingHubState }> {
  const res = await fetch('/api/gaming/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde Gaming & OBS.');
  return (await res.json()) as { ok: boolean; state: GamingHubState };
}

export async function runGamingAgentChatApi(payload: {
  prompt: string;
  gameTitle?: string;
}): Promise<{
  ok: boolean;
  reply: string;
  providerName: string;
  model: string;
  state: GamingHubState;
}> {
  return postJson('/api/gaming/agent-chat', payload);
}

export async function generateObsStudioMasterBundleApi(): Promise<{
  ok: boolean;
  filename: string;
  savedPath: string;
  launcherScript: string;
  collection: Record<string, unknown>;
}> {
  return postJson('/api/gaming/obs-master/generate-bundle', {});
}

// ============================================================================
// N8N-MASTER, MARKETINGSKILLS-MAIN & GITHUB COPILOT
// ============================================================================

export interface N8nMasterIntegrationState {
  enabledAsOption: boolean;
  localSourcePath: string;
  serverUrl: string;
  webhookBaseUrl: string;
  apiKey: string;
  executionMode: 'regular' | 'queue-redis' | 'embedded-cli';
  activePackages: string[];
  autoSyncWorkspaceFolders: boolean;
  customNodesEnabled: boolean;
  aiAgentNodesEnabled: boolean;
  langchainTriggersEnabled: boolean;
  templates: Array<{
    id: string;
    name: string;
    category: string;
    nodesCount: number;
    triggerType: string;
    description: string;
    active: boolean;
  }>;
  updatedAt: string;
}

export interface MarketingSkillItem {
  id: string;
  slug: string;
  title: string;
  category: 'CRO & Landing' | 'Paid Ads & UGC' | 'Copywriting & Hooks' | 'SEO & Content' | 'Email & Lifecycle' | 'Growth & Launch';
  framework: string;
  description: string;
  enabled: boolean;
}

export interface MarketingSkillsMainState {
  enabled: boolean;
  localSourcePath: string;
  agentName: string;
  agentRole: string;
  preferredProvider: string;
  autoInjectIntoBrief: boolean;
  skills: MarketingSkillItem[];
  executionHistory: Array<{
    id: string;
    at: string;
    skillId: string;
    skillTitle: string;
    prompt: string;
    output: string;
    providerName: string;
  }>;
  updatedAt: string;
}

export async function fetchN8nMasterStateApi(): Promise<{ state: N8nMasterIntegrationState }> {
  const res = await fetch('/api/n8n-master/state');
  if (!res.ok) throw new Error('Impossible de charger la configuration n8n-master.');
  return (await res.json()) as { state: N8nMasterIntegrationState };
}

export async function saveN8nMasterStateApi(
  patch: Partial<N8nMasterIntegrationState>
): Promise<{ ok: boolean; state: N8nMasterIntegrationState }> {
  const res = await fetch('/api/n8n-master/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde n8n-master.');
  return (await res.json()) as { ok: boolean; state: N8nMasterIntegrationState };
}

export async function generateN8nMasterBundleApi(templateId?: string): Promise<{
  ok: boolean;
  filename: string;
  savedPath: string;
  launcherScript: string;
  customNodeCode?: string;
  workflowJson: Record<string, unknown>;
}> {
  return postJson('/api/n8n-master/generate-bundle', { templateId });
}

export async function fetchMarketingSkillsMainStateApi(): Promise<{ state: MarketingSkillsMainState }> {
  const res = await fetch('/api/marketingskills-main/state');
  if (!res.ok) throw new Error('Impossible de charger marketingskills-main.');
  return (await res.json()) as { state: MarketingSkillsMainState };
}

export async function saveMarketingSkillsMainStateApi(
  patch: Partial<MarketingSkillsMainState>
): Promise<{ ok: boolean; state: MarketingSkillsMainState }> {
  const res = await fetch('/api/marketingskills-main/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde marketingskills-main.');
  return (await res.json()) as { ok: boolean; state: MarketingSkillsMainState };
}

export async function executeMarketingSkillsMainApi(payload: {
  skillId: string;
  prompt: string;
  productContext?: string;
}): Promise<{
  ok: boolean;
  output: string;
  providerName: string;
  model: string;
  savedFile: string;
  state: MarketingSkillsMainState;
}> {
  return postJson('/api/marketingskills-main/execute', payload);
}

export async function runGitHubCopilotAssistApi(payload: {
  mode: 'n8n-expression' | 'marketing-copy' | 'ffmpeg-command' | 'obs-lua-script' | 'general-code';
  prompt: string;
  contextCode?: string;
}): Promise<{
  ok: boolean;
  suggestion: string;
  providerName: string;
  model: string;
  latencyMs: number;
}> {
  return postJson('/api/copilot/github-assist', payload);
}

// ============================================================================
// DAVINCI RESOLVE STUDIO 19 & MULTI-PLATFORM PACKAGER (.EXE / .APK / WEB PWA)
// ============================================================================

export interface DaVinciResolveState {
  enabled: boolean;
  officialUrl: string;
  installPathWindows: string;
  projectServerHost: string;
  timelineFormat: '9:16-1080x1920' | '16:9-3840x2160-UHD' | '4:5-1080x1350' | '1:1-1080x1080';
  frameRate: 24 | 25 | 30 | 60;
  colorSpace: 'DaVinci YRGB Color Managed' | 'ACEScct' | 'Rec.709-A';
  activePage: 'Cut' | 'Edit' | 'Fusion' | 'Color' | 'Fairlight' | 'Deliver';
  neuralEngineFeatures: {
    magicMaskV2: boolean;
    voiceIsolationFairlight: boolean;
    smartReframe916: boolean;
    ultraNRDenoise: boolean;
    autoSubtitlesTrack: boolean;
    colorSliceGrading: boolean;
    intellitrackPointTracker: boolean;
    musicRemixerFairlight: boolean;
  };
  lutPreset: string;
  deliverPreset: 'TikTok/Reels H.265 Master' | 'YouTube 4K AV1' | 'ProRes 422 HQ' | 'Netflix IMF';
  updatedAt: string;
}

export async function fetchDaVinciResolveStateApi(): Promise<{ state: DaVinciResolveState }> {
  const res = await fetch('/api/davinci-resolve/state');
  if (!res.ok) throw new Error('Impossible de charger DaVinci Resolve Integration.');
  return (await res.json()) as { state: DaVinciResolveState };
}

export async function saveDaVinciResolveStateApi(
  patch: Partial<DaVinciResolveState>
): Promise<{ ok: boolean; state: DaVinciResolveState }> {
  const res = await fetch('/api/davinci-resolve/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde DaVinci Resolve.');
  return (await res.json()) as { ok: boolean; state: DaVinciResolveState };
}

export async function generateDaVinciResolveExportApi(payload: {
  projectName?: string;
  clips?: Array<{ name: string; durationSec: number; folder: string }>;
}): Promise<{
  ok: boolean;
  fcpxmlFile: string;
  pythonScriptFile: string;
  savedFolder: string;
  fcpxmlContent: string;
  pythonContent: string;
}> {
  return postJson('/api/davinci-resolve/generate-export', payload);
}

export async function generateMultiPlatformPackagesApi(payload: {
  target: 'windows-exe' | 'android-apk' | 'webapp-pwa' | 'all';
  appUrl?: string;
}): Promise<{
  ok: boolean;
  savedFolder: string;
  files: Array<{
    platform: string;
    filename: string;
    relativePath: string;
    description: string;
    content: string;
  }>;
}> {
  return postJson('/api/app-distribution/generate-packages', payload);
}

// ============================================================================
// API UNI (CONNECTEUR UNIVERSEL FREE LLM API)
// ============================================================================

export interface CustomUniFreeLlmApi {
  id: string;
  name: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  protocol: 'openai-compatible' | 'ollama-chat' | 'custom-json';
  authHeaderName: string;
  authPrefix: string;
  extraHeadersJson: string;
  enabled: boolean;
  isPrimaryUni: boolean;
  notes: string;
  updatedAt: string;
}

export async function fetchCustomUniApis(): Promise<{ apis: CustomUniFreeLlmApi[] }> {
  const res = await fetch('/api/free-llm/uni-apis');
  if (!res.ok) throw new Error('Impossible de charger les API UNI.');
  return (await res.json()) as { apis: CustomUniFreeLlmApi[] };
}

export async function saveCustomUniApiItem(
  item: Partial<CustomUniFreeLlmApi>
): Promise<{ ok: boolean; apis: CustomUniFreeLlmApi[] }> {
  return postJson('/api/free-llm/uni-apis', item);
}

export async function deleteCustomUniApiItem(
  id: string
): Promise<{ ok: boolean; apis: CustomUniFreeLlmApi[] }> {
  const res = await fetch(`/api/free-llm/uni-apis/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Impossible de supprimer cette API UNI.');
  return (await res.json()) as { ok: boolean; apis: CustomUniFreeLlmApi[] };
}

export async function testCustomUniApiItem(
  id?: string
): Promise<{
  ok: boolean;
  reply: string;
  apiUsed: CustomUniFreeLlmApi;
  latencyMs: number;
}> {
  return postJson('/api/free-llm/uni-apis/test', { id });
}

// ============================================================================
// 1-CLICK WINDOWS PC INSTALLER (E:\ + PONT PC 8765 + OLLAMA QWEN3:8B)
// ============================================================================

export interface PcInstallerVerificationReport {
  ok: boolean;
  checkedAt: string;
  pcBridge8765: {
    connected: boolean;
    url: string;
    token: string;
    drivesDetected: string[];
    latencyMs: number;
    detail: string;
  };
  ollama11434: {
    connected: boolean;
    url: string;
    models: string[];
    qwen3Ready: boolean;
    modelsPath: string;
    latencyMs: number;
    detail: string;
  };
  filmCraftLiteE: {
    detected: boolean;
    path: string;
    studioPath: string;
    bridgePath: string;
    detail: string;
  };
  geminiPcToolsWired: boolean;
}

export async function fetchPcInstallerScriptsApi(): Promise<{
  ok: boolean;
  batFilename: string;
  batContent: string;
  bridgePyFilename: string;
  bridgePyContent: string;
  desktopShortcutBat: string;
  buildAllPlatformsBat: string;
  savedPaths: string[];
}> {
  const res = await fetch('/api/pc-installer/scripts');
  if (!res.ok) throw new Error('Impossible de générer INSTALL_HEYDERN_PC.bat.');
  return (await res.json()) as {
    ok: boolean;
    batFilename: string;
    batContent: string;
    bridgePyFilename: string;
    bridgePyContent: string;
    desktopShortcutBat: string;
    buildAllPlatformsBat: string;
    savedPaths: string[];
  };
}

export async function verifyPcLocalEnvironmentApi(payload?: {
  bridgeUrl?: string;
  ollamaUrl?: string;
  token?: string;
}): Promise<PcInstallerVerificationReport> {
  return postJson('/api/pc-installer/verify', payload || {});
}

export async function executePcBridgeToolViaAgentApi(payload: {
  action: 'list-drives' | 'run-powershell' | 'ffmpeg-version' | 'check-filmcraft' | 'read-dir';
  command?: string;
  targetPath?: string;
}): Promise<{
  ok: boolean;
  action: string;
  executedVia: 'live-pc-bridge-8765' | 'studio-local-workspace';
  output: string;
  timestamp: string;
}> {
  return postJson('/api/pc-installer/execute-tool', payload);
}

// ============================================================================
// SENIOR E2E DIAGNOSTIC & QA SUITE
// ============================================================================

export interface E2eAuditCheckResult {
  id: string;
  missionNumber: number;
  title: string;
  status: 'PASS' | 'WARN' | 'FAIL';
  latencyMs: number;
  summary: string;
  logs: string[];
  artifactsCreated: string[];
}

export interface FullE2eAuditReport {
  ok: boolean;
  runId: string;
  startedAt: string;
  completedAt: string;
  totalDurationMs: number;
  overallStatus: 'PASS' | 'WARN' | 'FAIL';
  passCount: number;
  warnCount: number;
  failCount: number;
  checks: E2eAuditCheckResult[];
}

export async function runFullSeniorE2eAuditApi(): Promise<FullE2eAuditReport> {
  return postJson('/api/qa/run-full-e2e-audit', {});
}

// ============================================================================
// MODULE A — ÉMULATEUR ANDROID & LIAISON TÉLÉPHONE DIRECTE (ADB / SCRCPY / WEBRTC)
// ============================================================================

export interface AndroidPcBridgeConfig {
  pcName: string;
  pcHost: string;
  pcBridgePort: number;
  pcCompanionPort: number;
  pcDiskRoot: string;
  bridgeToken: string;
  paired: boolean;
  allowPhoneToControlPc: boolean;
  allowPcToControlPhone: boolean;
  autoSyncScreen: boolean;
  activeCameraSource: 'phone' | 'pc';
  remoteClipboard: string;
  lastPcCommand: string;
}

export interface AndroidPhoneDeviceState {
  emulatorActive: boolean;
  deviceModel: string;
  androidVersion: string;
  resolution: '1080x2400 (9:16 FHD+)' | '1440x3200 (WQHD+)' | '1080x1920 (TikTok/Reels)';
  connectionMode: 'adb-wifi' | 'adb-usb' | 'webrtc-qr' | 'scrcpy-bridge';
  phoneIpAddress: string;
  adbPort: number;
  pairingCode: string;
  connected: boolean;
  batteryPct: number;
  storageFreeGb: number;
  activeAppOnScreen: 'boss4life-apk' | 'tiktok-preview' | 'instagram-reels' | 'youtube-shorts' | 'whatsapp-remote' | 'camera-live';
  scrcpyBitrateMbps: number;
  scrcpyMaxFps: 60 | 90 | 120;
  autoPushRenderedVideos: boolean;
  autoPullPhoneCameraRoll: boolean;
  pcBridge: AndroidPcBridgeConfig;
  adbLogs: Array<{ id: string; at: string; command: string; output: string; status: 'ok' | 'info' }>;
  syncedMediaFiles: Array<{ id: string; direction: 'PC -> Phone' | 'Phone -> PC'; filename: string; path: string; at: string }>;
  updatedAt: string;
}

export async function fetchAndroidBridgeStateApi(): Promise<{ state: AndroidPhoneDeviceState }> {
  const res = await fetch('/api/android-bridge/state');
  if (!res.ok) throw new Error('Impossible de charger l’état Émulateur Android & Liaison Téléphone.');
  return (await res.json()) as { state: AndroidPhoneDeviceState };
}

export async function saveAndroidBridgeStateApi(
  patch: Partial<Omit<AndroidPhoneDeviceState, 'pcBridge'>> & { pcBridge?: Partial<AndroidPcBridgeConfig> }
): Promise<{ ok: boolean; state: AndroidPhoneDeviceState }> {
  const res = await fetch('/api/android-bridge/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde Android Bridge.');
  return (await res.json()) as { ok: boolean; state: AndroidPhoneDeviceState };
}

export async function runAdbPhoneCommandApi(payload: {
  command: string;
  phoneIp?: string;
  adbPort?: number;
}): Promise<{
  ok: boolean;
  output: string;
  scrcpyBatScript: string;
  state: AndroidPhoneDeviceState;
}> {
  return postJson('/api/android-bridge/adb-command', payload);
}

export async function runPcPhoneBridgeActionApi(payload: {
  action:
    | 'sync_pair'
    | 'sync_clipboard'
    | 'open_pc_filmcraft'
    | 'open_pc_ollama'
    | 'capture_pc_screen'
    | 'trigger_pc_hotkey'
    | 'push_apk_phone';
  payloadText?: string;
  pcHost?: string;
  pcBridgePort?: number;
  pcDiskRoot?: string;
}): Promise<{
  ok: boolean;
  output: string;
  pcPhoneBatScript: string;
  state: AndroidPhoneDeviceState;
}> {
  return postJson('/api/android-bridge/pc-phone-action', payload);
}

export async function syncPhoneMediaWorkspaceApi(payload: {
  direction: 'PC -> Phone' | 'Phone -> PC';
  folder: '01_images' | '02_videos' | '09_exports';
  filename?: string;
}): Promise<{
  ok: boolean;
  syncedFile: string;
  message: string;
  state: AndroidPhoneDeviceState;
}> {
  return postJson('/api/android-bridge/sync-media', payload);
}

// ============================================================================
// MODULE B — FINANCE & TRADING AI TERMINAL
// ============================================================================

export interface TradingPositionRecord {
  id: string;
  symbol: string;
  market: 'Crypto' | 'Forex' | 'Actions & Indices' | 'Matières Premières';
  exchange?: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  leverage: number;
  sizeUsd: number;
  pnlUsd: number;
  pnlPct: number;
  status: 'OPEN' | 'CLOSED_WIN' | 'CLOSED_LOSS';
  strategyNote: string;
  openedAt: string;
}

export interface ExchangeConnectionItem {
  id: string;
  name: string;
  badge: string;
  mode: string;
  connected: boolean;
  markets: string[];
  maxLeverage: number;
  apiBase: string;
  futuresBase: string;
  docsUrl: string;
  lastPingMs: number;
}

export interface AutoBotConfig {
  enabled: boolean;
  mode: 'PAPER_AUTO' | 'LIVE_API_ENV';
  targetExchange: string;
  minConfidencePct: number;
  maxOpenPositions: number;
  riskPerTradePct: number;
  defaultLeverage: number;
  trailingStopPct: number;
  dailyMaxLossPct: number;
  lastScanAt: string;
  lastScanSummary: string;
  totalAutoTrades: number;
}

export interface MarketOpportunityItem {
  symbol: string;
  exchange: string;
  price: number;
  change24hPct: number;
  volume24hUsd: number;
  rsi14: number;
  emaSignal: string;
  scorePct: number;
  action: 'BUY LONG' | 'SELL SHORT' | 'WAIT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  riskReward: string;
  setupReason: string;
}

export interface LiveCryptoTickerItem {
  symbol: string;
  price: number;
  change24hPct: number;
  high24h: number;
  low24h: number;
  volumeUsd: number;
  exchange: string;
}

export interface FinanceTradingState {
  activeSymbol: string;
  activeTimeframe: '1m' | '5m' | '15m' | '1H' | '4H' | '1D';
  capitalUsd: number;
  riskPerTradePct: number;
  exchanges: ExchangeConnectionItem[];
  autoBot: AutoBotConfig;
  marketOpportunities: MarketOpportunityItem[];
  connectedBrokers: Array<{
    id: string;
    name: string;
    category: string;
    apiUrl: string;
    docsUrl: string;
    connected: boolean;
  }>;
  positions: TradingPositionRecord[];
  aiSignalsHistory: Array<{
    id: string;
    at: string;
    symbol: string;
    timeframe: string;
    bias: 'BULLISH (ACHAT / LONG)' | 'BEARISH (VENTE / SHORT)' | 'NEUTRAL (RANGE)';
    confidencePct: number;
    entryZone: string;
    stopLoss: string;
    takeProfit1: string;
    takeProfit2: string;
    riskRewardRatio: string;
    reasoning: string;
    providerName: string;
  }>;
  updatedAt: string;
}

export async function fetchFinanceTradingStateApi(): Promise<{ state: FinanceTradingState }> {
  const res = await fetch('/api/finance/state');
  if (!res.ok) throw new Error('Impossible de charger le module Finance & Trading.');
  return (await res.json()) as { state: FinanceTradingState };
}

export async function saveFinanceTradingStateApi(
  patch: Partial<Omit<FinanceTradingState, 'autoBot'>> & { autoBot?: Partial<AutoBotConfig> }
): Promise<{ ok: boolean; state: FinanceTradingState }> {
  const res = await fetch('/api/finance/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde Finance & Trading.');
  return (await res.json()) as { ok: boolean; state: FinanceTradingState };
}

export async function fetchLiveCryptoMarketApi(): Promise<{
  ok: boolean;
  source: string;
  tickers: LiveCryptoTickerItem[];
  fetchedAt: string;
}> {
  const res = await fetch('/api/finance/live-market');
  if (!res.ok) throw new Error('Impossible de charger le flux marché en direct.');
  return (await res.json()) as {
    ok: boolean;
    source: string;
    tickers: LiveCryptoTickerItem[];
    fetchedAt: string;
  };
}

export interface CryptoBubbleCmcCoin {
  id: string;
  rank: number;
  symbol: string;
  name: string;
  image: string;
  price: number;
  marketCap: number;
  volume24h: number;
  change1h: number;
  change24h: number;
  change7d: number;
  high24h: number;
  low24h: number;
  sparkline7d: number[];
}

export interface CryptoBubblesAndCmcResponse {
  ok: boolean;
  source: string;
  fetchedAt: string;
  globalStats: {
    totalMarketCapUsd: number;
    totalVolume24hUsd: number;
    btcDominancePct: number;
    gainersCount: number;
    losersCount: number;
  };
  coins: CryptoBubbleCmcCoin[];
}

export async function fetchCryptoBubblesAndCmcApi(
  forceRefresh = false
): Promise<CryptoBubblesAndCmcResponse> {
  const res = await fetch(`/api/finance/bubbles-and-cmc${forceRefresh ? '?refresh=1' : ''}`);
  if (!res.ok) throw new Error('Impossible de charger les données CoinMarketCap & Crypto Bubbles.');
  return (await res.json()) as CryptoBubblesAndCmcResponse;
}

export async function syncTradingExchangeApi(exchangeId: string): Promise<{
  ok: boolean;
  exchangeId: string;
  envKeyPresent: boolean;
  pingMs: number;
  message: string;
  state: FinanceTradingState;
}> {
  return postJson('/api/finance/exchange-sync', { exchangeId });
}

export async function runAutoTraderScanAndExecuteApi(payload: {
  targetExchange: string;
  executeBestTrades: boolean;
  minConfidencePct: number;
  riskPerTradePct: number;
  leverage: number;
}): Promise<{
  ok: boolean;
  source: string;
  opportunities: MarketOpportunityItem[];
  executedTrades: TradingPositionRecord[];
  aiSummary: string;
  savedJournalFile: string;
  state: FinanceTradingState;
}> {
  return postJson('/api/finance/auto-agent/scan-and-trade', payload);
}

export async function closeTradingPositionApi(payload: {
  positionId: string;
  exitPrice?: number;
}): Promise<{
  ok: boolean;
  position: TradingPositionRecord;
  state: FinanceTradingState;
}> {
  return postJson('/api/finance/position/close', payload);
}

export async function generateAiTradingSignalApi(payload: {
  symbol: string;
  timeframe: string;
  currentPrice: number;
  rsi: number;
  macdHist: number;
  emaTrend: string;
  customPrompt?: string;
}): Promise<{
  ok: boolean;
  signal: FinanceTradingState['aiSignalsHistory'][0];
  state: FinanceTradingState;
}> {
  return postJson('/api/finance/ai-signal', payload);
}

export async function executePaperTradeOrderApi(payload: {
  symbol: string;
  market: TradingPositionRecord['market'];
  exchange?: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  leverage: number;
  sizeUsd: number;
  strategyNote: string;
}): Promise<{
  ok: boolean;
  position: TradingPositionRecord;
  savedJournalFile: string;
  state: FinanceTradingState;
}> {
  return postJson('/api/finance/trade', payload);
}

// ============================================================================
// MODULE C — STUDIO 3D SPATIAL & WEBGL THREE.JS + AI 3D APIS
// ============================================================================

export interface Studio3DState {
  activePreset: 'cyber-podium' | 'luxury-perfume' | 'mecha-drone' | 'smartphone-rig' | 'neon-monolith';
  aspectRatio: '9:16' | '16:9' | '1:1';
  primaryColor: string;
  accentColor: string;
  metalness: number;
  roughness: number;
  autoRotateSpeed: number;
  lightIntensity: number;
  wireframeMode: boolean;
  showGridHelper: boolean;
  environmentPreset: 'Studio Dark Neon' | 'Cyberpunk Gold' | 'Clean Showroom' | 'Emerald Matrix';
  generated3dPrompts: Array<{
    id: string;
    at: string;
    engine: string;
    userIdea: string;
    optimized3dPrompt: string;
    topologyNotes: string;
    shaderNotes: string;
    savedFile: string;
  }>;
  updatedAt: string;
}

export async function fetchStudio3DStateApi(): Promise<{ state: Studio3DState }> {
  const res = await fetch('/api/studio-3d/state');
  if (!res.ok) throw new Error('Impossible de charger le Studio 3D.');
  return (await res.json()) as { state: Studio3DState };
}

export async function saveStudio3DStateApi(
  patch: Partial<Studio3DState>
): Promise<{ ok: boolean; state: Studio3DState }> {
  const res = await fetch('/api/studio-3d/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde Studio 3D.');
  return (await res.json()) as { ok: boolean; state: Studio3DState };
}

export async function generateAi3DAssetPromptApi(payload: {
  engine: 'Meshy.ai Text-to-3D' | 'Tripo3D API' | 'Luma AI Genie' | 'Blender Python Script' | 'Unreal Engine 5 Material';
  userIdea: string;
  targetUse: string;
}): Promise<{
  ok: boolean;
  record: Studio3DState['generated3dPrompts'][0];
  blenderPythonScript: string;
  state: Studio3DState;
}> {
  return postJson('/api/studio-3d/generate-3d-prompt', payload);
}

export async function saveWorkspaceBase64File(payload: {
  folder: WorkspaceFolderKey;
  filename: string;
  base64Data: string;
}): Promise<{ file: WorkspaceFileEntry }> {
  return saveWorkspaceFile({
    folder: payload.folder,
    filename: payload.filename,
    base64: payload.base64Data,
  });
}

// =========================================================================
// AUTONOMOUS AI MEDIA BUYING, CAMPAIGN AUTO-LAUNCHER & LIVE MARKET WEB SEARCH
// =========================================================================
export interface MediaBuyingCampaignItem {
  id: string;
  name: string;
  platform:
    | 'Meta Ads (FB & IG Reels)'
    | 'TikTok Ads Business'
    | 'Google Ads & YouTube Shorts'
    | 'Snapchat Ads'
    | 'LinkedIn & X Ads';
  objective:
    | 'Conversions / Achat Direct'
    | 'Messages WhatsApp & COD'
    | 'Génération de Leads B2B'
    | 'Trafic & Vues Vidéo 9:16';
  budgetMode: 'CBO (Advantage+)' | 'ABO (Test Créatif)';
  dailyBudgetEur: number;
  status: 'ACTIVE' | 'SCALING' | 'PAUSED' | 'LEARNING';
  spendEur: number;
  revenueEur: number;
  roas: number;
  cpaEur: number;
  ctrPct: number;
  cpmEur: number;
  conversions: number;
  autoRules: {
    stopLossMaxSpendNoSaleEur: number;
    minRoasThreshold: number;
    autoScaleBudgetPct: number;
    enabled: boolean;
  };
  targetingSummary: string;
  creatives: Array<{
    id: string;
    hookName: string;
    format: '9:16' | '4:5' | '1:1' | '16:9';
    ctrPct: number;
    roas: number;
    status: 'WINNER' | 'TESTING' | 'FATIGUED';
  }>;
  launchedAt: string;
}

export interface MarketIntelReportItem {
  id: string;
  at: string;
  domain:
    | 'Marketing & Publicité'
    | 'Finance & Trading Macro'
    | 'Analyse Concurrents & Offres'
    | 'Tendances Produits Gagnants'
    | 'Web Search Libre';
  query: string;
  summaryMarkdown: string;
  providerName: string;
  sources: Array<{ title: string; uri: string }>;
  savedFile: string;
}

export interface MediaBuyingState {
  autopilotEnabled: boolean;
  globalDailyBudgetEur: number;
  targetRoas: number;
  maxCpaEur: number;
  connectedAdAccounts: Array<{
    id: string;
    platform: string;
    accountId: string;
    pixelOrCapiId: string;
    connected: boolean;
    apiPortalUrl: string;
  }>;
  campaigns: MediaBuyingCampaignItem[];
  marketReports: MarketIntelReportItem[];
  updatedAt: string;
}

export async function fetchMediaBuyingStateApi(): Promise<{ state: MediaBuyingState }> {
  const res = await fetch('/api/media-buying/state');
  if (!res.ok) throw new Error('Impossible de charger le module Media Buying.');
  return (await res.json()) as { state: MediaBuyingState };
}

export async function saveMediaBuyingStateApi(
  patch: Partial<MediaBuyingState>
): Promise<{ ok: boolean; state: MediaBuyingState }> {
  const res = await fetch('/api/media-buying/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde Media Buying.');
  return (await res.json()) as { ok: boolean; state: MediaBuyingState };
}

export async function autoLaunchMediaBuyingCampaignApi(payload: {
  productName: string;
  niche: string;
  targetZone: string;
  offerLabel: string;
  platforms: MediaBuyingCampaignItem['platform'][];
  dailyBudgetEur: number;
  objective: MediaBuyingCampaignItem['objective'];
  budgetMode: MediaBuyingCampaignItem['budgetMode'];
}): Promise<{
  ok: boolean;
  createdCampaigns: MediaBuyingCampaignItem[];
  strategyBlueprint: string;
  providerName: string;
  excelFile: string;
  state: MediaBuyingState;
}> {
  return postJson('/api/media-buying/auto-launch', payload);
}

export async function runMarketIntelligenceWebSearchApi(payload: {
  domain: MarketIntelReportItem['domain'];
  query: string;
}): Promise<{
  ok: boolean;
  report: MarketIntelReportItem;
  state: MediaBuyingState;
}> {
  return postJson('/api/media-buying/market-web-search', payload);
}

// =========================================================================
// WA SENDER (BULK WHATSAPP MANAGEMENT) & GOOGLE MAPS PLACES B2B PROSPECTION
// =========================================================================
export interface GoogleMapsPlaceLead {
  placeId: string;
  name: string;
  formattedAddress: string;
  phone: string;
  websiteUri: string;
  rating: number;
  userRatingCount: number;
  googleMapsUri: string;
  primaryType: string;
  businessStatus: string;
  location: { lat: number; lng: number };
  leadStatus: 'NEW' | 'QUALIFIED' | 'WA_QUEUED' | 'CONTACTED' | 'CONVERTED';
  aiPersonalizedPitch?: string;
  fetchedAt: string;
}

export interface WaSenderBulkCampaign {
  id: string;
  name: string;
  templateText: string;
  language: 'fr' | 'darija' | 'bilingual' | 'en';
  minDelaySec: number;
  maxDelaySec: number;
  antiBanSpintax: boolean;
  attachVideo916: boolean;
  totalRecipients: number;
  sentCount: number;
  deliveredCount: number;
  repliedCount: number;
  status: 'READY' | 'RUNNING' | 'COMPLETED';
  createdAt: string;
  recipients: Array<{
    placeId: string;
    businessName: string;
    phone: string;
    personalizedMessage: string;
    waMeUrl: string;
    deliveryStatus: 'SENT' | 'DELIVERED' | 'READY_WAME';
  }>;
}

export interface SocialWebProspectLead {
  id: string;
  segment: 'B2B' | 'B2C';
  source: 'Web Search' | 'Instagram' | 'TikTok' | 'Facebook' | 'LinkedIn' | 'YouTube';
  name: string;
  handleOrDomain: string;
  phone: string;
  email: string;
  city: string;
  url: string;
  pitch: string;
  createdAt: string;
}

export interface WaMediaAttachmentConfig {
  videoUrl: string;
  audioUrl: string;
  imageUrl: string;
  mediaCaption: string;
}

export interface WaWorkspaceMediaItem {
  id: string;
  kind: 'image' | 'video' | 'audio';
  folder: string;
  name: string;
  url: string;
  size: number;
}

export interface WaSenderMapsState {
  whatsappSession: {
    engine: string;
    connectedPhone: string;
    antiBanProtection: boolean;
    minDelaySec: number;
    maxDelaySec: number;
    dailyLimit: number;
    warmUpMode: boolean;
  };
  targetSegment: 'B2B' | 'B2C' | 'MIXED';
  lastSearchQuery: string;
  leads: GoogleMapsPlaceLead[];
  socialLeads: SocialWebProspectLead[];
  webGroundingSources: Array<{ title: string; uri: string }>;
  mediaAttachments: WaMediaAttachmentConfig;
  autoResponderConfig: {
    enabled: boolean;
    segmentMode: 'B2B' | 'B2C' | 'MIXED';
    replyPrompt: string;
    lastReplyPreview: string;
  };
  toolHistory: Array<{
    id: string;
    toolId: string;
    toolName: string;
    summary: string;
    resultCount: number;
    downloadFile?: string;
    at: string;
  }>;
  bulkCampaigns: WaSenderBulkCampaign[];
  updatedAt: string;
}

export async function fetchWaSenderMapsStateApi(): Promise<{ state: WaSenderMapsState }> {
  const res = await fetch('/api/wa-sender-maps/state');
  if (!res.ok) throw new Error('Impossible de charger WA Sender & Google Maps.');
  return (await res.json()) as { state: WaSenderMapsState };
}

export async function saveWaSenderMapsStateApi(
  patch: Partial<WaSenderMapsState>
): Promise<{ ok: boolean; state: WaSenderMapsState }> {
  const res = await fetch('/api/wa-sender-maps/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('Erreur sauvegarde WA Sender & Google Maps.');
  return (await res.json()) as { ok: boolean; state: WaSenderMapsState };
}

export async function fetchWorkspaceMediaForWaApi(): Promise<{ media: WaWorkspaceMediaItem[] }> {
  const res = await fetch('/api/wa-sender-maps/workspace-media');
  if (!res.ok) throw new Error('Impossible de charger les médias du studio.');
  return (await res.json()) as { media: WaWorkspaceMediaItem[] };
}

export async function searchGoogleMapsPlacesB2BApi(payload: {
  textQuery: string;
  minRating?: number;
  openNow?: boolean;
  syncToCrm?: boolean;
  targetSegment?: 'B2B' | 'B2C' | 'MIXED';
}): Promise<{
  ok: boolean;
  foundCount: number;
  syncedCrmCount: number;
  places: GoogleMapsPlaceLead[];
  state: WaSenderMapsState;
}> {
  const res = await fetch('/api/wa-sender-maps/places-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    quotaExceeded?: boolean;
    error?: string;
    foundCount?: number;
    syncedCrmCount?: number;
    places?: GoogleMapsPlaceLead[];
    state?: WaSenderMapsState;
  };
  if (res.status === 429 || data?.quotaExceeded) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    throw new Error(data.error || 'Quota Google Maps Platform atteint.');
  }
  if (!res.ok || !data.state) {
    throw new Error(data.error || `Erreur Places API (${res.status})`);
  }
  return {
    ok: true,
    foundCount: data.foundCount || 0,
    syncedCrmCount: data.syncedCrmCount || 0,
    places: data.places || [],
    state: data.state,
  };
}

export async function prospectWebSocialB2B2CApi(payload: {
  query: string;
  segment: 'B2B' | 'B2C' | 'MIXED';
  city: string;
  networks: string[];
  syncToCrm?: boolean;
}): Promise<{
  ok: boolean;
  foundCount: number;
  syncedCrmCount: number;
  socialLeads: SocialWebProspectLead[];
  groundingUrls: Array<{ title: string; uri: string }>;
  state: WaSenderMapsState;
}> {
  return postJson('/api/wa-sender-maps/web-social-prospect', payload);
}

export async function runWaSenderToolApi(payload: {
  toolId: string;
  toolName: string;
  inputText?: string;
  targetUrl?: string;
  segment?: 'B2B' | 'B2C' | 'MIXED';
}): Promise<{
  ok: boolean;
  toolId: string;
  summary: string;
  outputLines: string[];
  downloadFile?: string;
  csvContent?: string;
  state: WaSenderMapsState;
}> {
  return postJson('/api/wa-sender-maps/run-tool', payload);
}

export async function runWaOmnichannelAgentApi(payload: {
  goal: string;
  segment: 'B2B' | 'B2C' | 'MIXED';
  niche: string;
  city: string;
  mediaAttachments?: WaMediaAttachmentConfig;
}): Promise<{
  ok: boolean;
  planMarkdown: string;
  providerName: string;
  state: WaSenderMapsState;
}> {
  return postJson('/api/wa-sender-maps/ai-agent-autopilot', payload);
}

export async function generateWaSenderAiPitchApi(payload: {
  placeId: string;
  businessName: string;
  primaryType: string;
  address: string;
  rating: number;
  language: string;
  customOffer: string;
  segment?: 'B2B' | 'B2C' | 'MIXED';
}): Promise<{
  ok: boolean;
  pitch: string;
  providerName: string;
  state: WaSenderMapsState;
}> {
  return postJson('/api/wa-sender-maps/ai-pitch', payload);
}

export async function launchWaSenderBulkCampaignApi(payload: {
  campaignName: string;
  templateText: string;
  language: 'fr' | 'darija' | 'bilingual' | 'en';
  minDelaySec: number;
  maxDelaySec: number;
  selectedPlaceIds: string[];
  selectedSocialLeadIds?: string[];
  targetSegment?: 'B2B' | 'B2C' | 'MIXED';
  mediaAttachments?: WaMediaAttachmentConfig;
}): Promise<{
  ok: boolean;
  campaign: WaSenderBulkCampaign;
  excelFile: string;
  state: WaSenderMapsState;
}> {
  return postJson('/api/wa-sender-maps/launch-bulk', payload);
}

// =========================================================================
// MULTI-USER ACCOUNT LOGIN & BUSINESS WORKSPACE SAVE / RESUME
// =========================================================================
export interface UserBusinessAccountSummary {
  loginId: string;
  displayName: string;
  businessName: string;
  role: string;
  activeProjectId: string;
  activeStep: string;
  projectsCount: number;
  updatedAt: string;
}

export async function fetchUserAccountsListApi(): Promise<{
  accounts: UserBusinessAccountSummary[];
}> {
  const res = await fetch('/api/user-accounts/list');
  if (!res.ok) throw new Error('Impossible de charger la liste des comptes.');
  return (await res.json()) as { accounts: UserBusinessAccountSummary[] };
}

export async function loginUserAccountWorkspaceApi(payload: {
  loginId: string;
  displayName?: string;
  businessName?: string;
  pinCode?: string;
  currentProjects?: unknown[];
  currentActiveProjectId?: string;
  currentStep?: string;
}): Promise<{
  ok: boolean;
  account: {
    loginId: string;
    displayName: string;
    businessName: string;
    role: string;
    activeProjectId: string;
    activeStep: string;
    projects: unknown[];
    updatedAt: string;
  };
}> {
  return postJson('/api/user-accounts/login', payload);
}

export async function saveUserAccountWorkInProgressApi(payload: {
  loginId: string;
  displayName?: string;
  businessName?: string;
  projects: unknown[];
  activeProjectId: string;
  activeStep: string;
}): Promise<{
  ok: boolean;
  savedAt: string;
  account: UserBusinessAccountSummary;
}> {
  return postJson('/api/user-accounts/save-work', payload);
}

// ============================================================================
// VÉRIFICATION 3 PLATEFORMES (WEB PWA + WINDOWS .EXE + ANDROID .APK)
// ============================================================================

export interface PlatformVerificationCheck {
  id: string;
  file: string;
  label: string;
  status: 'OK' | 'Corrigé';
  detail: string;
}

export interface PlatformVerificationGroup {
  title: string;
  ready: boolean;
  outputDir: string;
  checks: PlatformVerificationCheck[];
}

export interface ThreePlatformVerificationReport {
  ok: boolean;
  auditedAt: string;
  buildBatFilename: string;
  buildBatContent: string;
  savedBatPath: string;
  platforms: {
    webapp: PlatformVerificationGroup;
    windows: PlatformVerificationGroup;
    android: PlatformVerificationGroup;
  };
}

export async function verifyThreePlatformsApi(): Promise<ThreePlatformVerificationReport> {
  const res = await fetch('/api/release/verify-3-platforms');
  if (!res.ok) throw new Error('Impossible de vérifier les 3 cibles de compilation.');
  return (await res.json()) as ThreePlatformVerificationReport;
}

export async function generateAiImageApi(payload: {
  prompt: string;
  aspectRatio?: '9:16' | '1:1' | '16:9';
  style?: string;
  engine?: string;
}): Promise<{
  ok: boolean;
  imageUrl: string;
  filename: string;
  engine: string;
  prompt: string;
}> {
  return postJson('/api/ai/generate-image', payload);
}

export interface VideoVerificationInfo {
  exists: boolean;
  filePath: string;
  sizeBytes: number;
  durationSec: number;
  width: number;
  height: number;
  videoCodec: string;
  audioCodec: string | null;
  hasAudio: boolean;
}

export interface VideoPipelineHealthResponse {
  ok: boolean;
  ffmpeg: { available: boolean; version: string };
  ffprobe: { available: boolean; version: string };
  comfyui: { url: string; online: boolean; version?: string };
  pexels: { configured: boolean };
  elevenlabs: { configured: boolean };
  exportsDir: { path: string; exists: boolean; mp4Count: number };
  audioDir: { path: string; exists: boolean; fileCount: number };
  localMedia: {
    scannedDirs: Array<{ dir: string; exists: boolean; fileCount: number }>;
    totalVideos: number;
    totalImages: number;
  };
}

export interface GenerateAiVideoResponse {
  ok: boolean;
  videoUrl: string;
  sceneImages?: string[];
  filename: string;
  outputFolder?: '02_videos' | '06_exports';
  engine: string;
  inputMode?: 'idea' | 'image' | 'video';
  sourceBranch?: string;
  prompt: string;
  durationSec: number;
  format?: string;
  exportQuality?: string;
  verification?: VideoVerificationInfo;
  voiceover?: {
    requested: boolean;
    engineUsed: 'elevenlabs' | 'aistudio' | 'none';
    audioUrl?: string;
    detail: string;
  };
  music?: {
    mode: string;
    applied: boolean;
  };
  scenesAssembled?: number;
  transitionsApplied?: number;
  captions?: {
    applied: boolean;
    count: number;
    style: string;
  };
  hookVariationLabel?: string;
  fallbackTrace?: Array<{
    branch: string;
    status: string;
    detail: string;
    latencyMs?: number;
  }>;
}

export interface VideoPipelineScriptPayload {
  hookTitle?: string;
  hookSubtitle?: string;
  showcaseHeading?: string;
  showcaseSubheading?: string;
  benefitsHeading?: string;
  benefits?: string[];
  offerBadge?: string;
  ctaHeading?: string;
  ctaSubheading?: string;
  tagline?: string;
}

export async function fetchVideoPipelineHealthApi(): Promise<VideoPipelineHealthResponse> {
  const res = await fetch('/api/video/pipeline-health');
  if (!res.ok) throw new Error('Diagnostic pipeline vidéo indisponible.');
  return res.json() as Promise<VideoPipelineHealthResponse>;
}

export async function generateAiVideoApi(payload: {
  prompt: string;
  inputMode?: 'idea' | 'image' | 'video';
  stockQuery?: string;
  durationSec?: number;
  format?: string;
  exportQuality?: string;
  engine?: string;
  voiceoverEnabled?: boolean;
  voiceText?: string;
  voiceEngine?: 'elevenlabs' | 'aistudio';
  musicMode?: 'none' | 'luxury' | 'energetic' | 'ambient';
  artDirection?: string;
  sourceImageUrl?: string;
  sourceVideoUrl?: string;
  sceneSources?: string[];
  script?: VideoPipelineScriptPayload;
  sceneCaptions?: Array<{ badge?: string; text: string; style?: 'hook' | 'caption' | 'cta' }>;
  captionsEnabled?: boolean;
  hookVariationLabel?: string;
  clipSeedOffset?: number;
  batchCount?: number;
  outputFolder?: '02_videos' | '06_exports';
  filenamePrefix?: string;
}): Promise<GenerateAiVideoResponse> {
  return postJson('/api/ai/generate-video', payload);
}

export async function generateAiVideoBatchApi(
  items: Array<{
    prompt: string;
    inputMode?: 'idea' | 'image' | 'video';
    stockQuery?: string;
    format?: string;
    exportQuality?: string;
    durationSec?: number;
    engine?: string;
    voiceoverEnabled?: boolean;
    voiceText?: string;
    voiceEngine?: 'elevenlabs' | 'aistudio';
    musicMode?: 'none' | 'luxury' | 'energetic' | 'ambient';
    artDirection?: string;
    sourceImageUrl?: string;
    sourceVideoUrl?: string;
    sceneSources?: string[];
    script?: VideoPipelineScriptPayload;
    sceneCaptions?: Array<{ badge?: string; text: string; style?: 'hook' | 'caption' | 'cta' }>;
    captionsEnabled?: boolean;
    hookVariationLabel?: string;
    clipSeedOffset?: number;
    filenamePrefix?: string;
  }>
): Promise<{
  ok: boolean;
  totalRequested: number;
  succeededCount: number;
  failedCount: number;
  results: Array<
    | { index: number; ok: true; result: GenerateAiVideoResponse }
    | { index: number; ok: false; error: string }
  >;
}> {
  return postJson('/api/ai/generate-video-batch', { items });
}

export async function generateMultimodalStoryboardApi(payload: {
  prompt: string;
  format?: string;
  language?: string;
  inputMode?: 'idea' | 'image' | 'video';
  productName?: string;
  brandName?: string;
}): Promise<{
  ok: boolean;
  provider: string;
  title: string;
  stockQuery: string;
  script: {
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
  };
  sceneVisualPrompts: string[];
}> {
  return postJson('/api/ai/generate-multimodal-storyboard', payload);
}
