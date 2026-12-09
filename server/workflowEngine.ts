import fs from 'fs';
import path from 'path';
import {
  extractJsonSafely,
  FreeProviderId,
  generateFreeVoiceover,
  generateWithFreeRouter,
} from './freeLlmRouter.ts';
import {
  ensureWorkspaceFolders,
  listWorkspaceFiles,
  saveBase64ToWorkspaceFolder,
  saveTextToWorkspaceFolder,
  WorkspaceFolderKey,
} from './workspaceFolders.ts';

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
  language?: 'darija' | 'french' | 'bilingual' | 'english';
  provider?: FreeProviderId;
  voiceName?: string;
  voiceStyle?: string;
  format?: '9:16' | '4:5' | '1:1' | '16:9';
  webhookUrl?: string;
  // Extended n8n-style node params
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
    audioFileUrl?: string;
    audioDataUrl?: string;
    exportFileUrl?: string;
    promptFileUrl?: string;
    mediaImageUrls?: string[];
    mediaVideoUrl?: string;
    winningScript?: Record<string, unknown>;
    brief?: Record<string, string>;
    format?: '9:16' | '4:5' | '1:1' | '16:9';
    language?: 'darija' | 'french' | 'bilingual' | 'english';
  };
  error?: string;
}

export interface TopicQueueItem {
  id: string;
  topic: string;
  brandName: string;
  heroPrice: string;
  language: 'darija' | 'french' | 'bilingual' | 'english';
  status: 'queued' | 'processing' | 'done' | 'error';
  createdAt: string;
  processedAt?: string;
  runId?: string;
}

const WORKFLOWS_FILE = path.resolve(process.cwd(), '.adflow-workflows.json');
const RUNS_FILE = path.resolve(process.cwd(), '.adflow-workflow-runs.json');
const QUEUE_FILE = path.resolve(process.cwd(), '.adflow-topic-queue.json');

let workflows: WorkflowDefinition[] = [];
let runs: WorkflowRunRecord[] = [];
let topicQueue: TopicQueueItem[] = [];
const activeRunWorkflowIds = new Set<string>();
let autopilotLoopStarted = false;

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

export function createDefaultWorkflowTemplates(): WorkflowDefinition[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'tpl-shorts-factory',
      name: 'Usine à Shorts 100 % Autonome',
      description: 'Topic Queue → 5 Scripts (Free LLM) → Voice Over WAV → Pack 6 Plateformes → Montage 9:16 → Publish',
      isActive: false,
      intervalHours: 6,
      nodes: [
        {
          id: 'node_trigger',
          kind: 'trigger',
          position: { x: 40, y: 140 },
          config: {
            label: 'Trigger · Cron / Queue',
            triggerMode: 'topic_queue',
            intervalHours: 6,
            topic: '',
            brandName: '',
            heroPrice: '',
            language: 'french',
          },
        },
        {
          id: 'node_scripts',
          kind: 'scripts',
          position: { x: 310, y: 140 },
          config: {
            label: '5 Scripts (Free LLM)',
            provider: 'auto',
            language: 'french',
          },
        },
        {
          id: 'node_voice',
          kind: 'voiceover',
          position: { x: 580, y: 60 },
          config: {
            label: 'Voice Over IA (WAV)',
            voiceName: 'Kore',
            voiceStyle: 'Energetic, persuasive commercial narrator',
          },
        },
        {
          id: 'node_marketing',
          kind: 'marketing',
          position: { x: 580, y: 230 },
          config: {
            label: 'Pack 6 Plateformes',
            provider: 'auto',
          },
        },
        {
          id: 'node_editor',
          kind: 'editor_prep',
          position: { x: 860, y: 140 },
          config: {
            label: 'Assemblage Vidéo 9:16',
            format: '9:16',
          },
        },
        {
          id: 'node_publish',
          kind: 'publish',
          position: { x: 1130, y: 140 },
          config: {
            label: 'Export & Webhook',
            webhookUrl: '',
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'node_trigger', target: 'node_scripts' },
        { id: 'e2', source: 'node_scripts', target: 'node_voice' },
        { id: 'e3', source: 'node_scripts', target: 'node_marketing' },
        { id: 'e4', source: 'node_voice', target: 'node_editor' },
        { id: 'e5', source: 'node_marketing', target: 'node_editor' },
        { id: 'e6', source: 'node_editor', target: 'node_publish' },
      ],
      lastRunAt: null,
      nextRunAt: null,
      runCount: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl-shorts-splitter',
      name: 'Recyclage Concept → 3 Shorts Viraux',
      description: 'Trigger → Déconstruction & 3 Shorts → Voix-Off WAV → Pack 6 Plateformes → Export',
      isActive: false,
      intervalHours: 12,
      nodes: [
        {
          id: 'node_trigger',
          kind: 'trigger',
          position: { x: 40, y: 140 },
          config: {
            label: 'Trigger · Concept',
            triggerMode: 'manual',
            intervalHours: 12,
            topic: '',
            language: 'french',
          },
        },
        {
          id: 'node_shorts',
          kind: 'shorts',
          position: { x: 320, y: 140 },
          config: {
            label: 'Shorts Splitter (3 Cuts)',
            provider: 'auto',
          },
        },
        {
          id: 'node_voice',
          kind: 'voiceover',
          position: { x: 600, y: 140 },
          config: {
            label: 'Voice Over IA (WAV)',
            voiceName: 'Puck',
          },
        },
        {
          id: 'node_publish',
          kind: 'publish',
          position: { x: 880, y: 140 },
          config: {
            label: 'Export & Webhook',
            webhookUrl: '',
          },
        },
      ],
      edges: [
        { id: 'es1', source: 'node_trigger', target: 'node_shorts' },
        { id: 'es2', source: 'node_shorts', target: 'node_voice' },
        { id: 'es3', source: 'node_voice', target: 'node_publish' },
      ],
      lastRunAt: null,
      nextRunAt: null,
      runCount: 0,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function loadState(): void {
  ensureWorkspaceFolders();
  try {
    if (fs.existsSync(WORKFLOWS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(WORKFLOWS_FILE, 'utf-8')) as WorkflowDefinition[];
      if (Array.isArray(parsed) && parsed.length > 0) workflows = parsed;
    }
  } catch {
    // ignore
  }
  if (workflows.length === 0) {
    workflows = createDefaultWorkflowTemplates();
    saveWorkflows();
  }

  try {
    if (fs.existsSync(RUNS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RUNS_FILE, 'utf-8')) as WorkflowRunRecord[];
      if (Array.isArray(parsed)) runs = parsed.slice(0, 40);
    }
  } catch {
    runs = [];
  }

  try {
    if (fs.existsSync(QUEUE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf-8')) as TopicQueueItem[];
      if (Array.isArray(parsed)) topicQueue = parsed;
    }
  } catch {
    topicQueue = [];
  }
}

function saveWorkflows(): void {
  try {
    fs.writeFileSync(WORKFLOWS_FILE, JSON.stringify(workflows, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed saving workflows:', err);
  }
}

function saveRuns(): void {
  try {
    // Strip giant base64 audioDataUrl from older runs beyond top 5 to keep disk lean
    const slim = runs.slice(0, 30).map((r, idx) =>
      idx >= 5 && r.finalArtifacts?.audioDataUrl
        ? { ...r, finalArtifacts: { ...r.finalArtifacts, audioDataUrl: undefined } }
        : r
    );
    fs.writeFileSync(RUNS_FILE, JSON.stringify(slim, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed saving runs:', err);
  }
}

function saveQueue(): void {
  try {
    fs.writeFileSync(QUEUE_FILE, JSON.stringify(topicQueue, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed saving queue:', err);
  }
}

// Topological sort for DAG execution
function sortNodesTopologically(
  nodes: WorkflowGraphNode[],
  edges: WorkflowGraphEdge[]
): WorkflowGraphNode[] {
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  const nodeMap = new Map<string, WorkflowGraphNode>();

  for (const n of nodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
    nodeMap.set(n.id, n);
  }
  for (const e of edges) {
    if (nodeMap.has(e.source) && nodeMap.has(e.target)) {
      adj.get(e.source)!.push(e.target);
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const ordered: WorkflowGraphNode[] = [];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const node = nodeMap.get(curr);
    if (node) ordered.push(node);
    for (const next of adj.get(curr) || []) {
      const nextDeg = (inDegree.get(next) || 1) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  // Include any disconnected nodes gracefully
  for (const n of nodes) {
    if (!ordered.find((o) => o.id === n.id)) ordered.push(n);
  }
  return ordered;
}

export function listWorkflows(): WorkflowDefinition[] {
  return workflows;
}

export function upsertWorkflow(
  payload: Partial<WorkflowDefinition> & { name: string; nodes: WorkflowGraphNode[]; edges: WorkflowGraphEdge[] }
): WorkflowDefinition {
  const now = new Date().toISOString();
  const existingIdx = payload.id ? workflows.findIndex((w) => w.id === payload.id) : -1;

  if (existingIdx >= 0) {
    const prev = workflows[existingIdx];
    const updated: WorkflowDefinition = {
      ...prev,
      name: payload.name.trim() || prev.name,
      description: payload.description ?? prev.description,
      intervalHours: payload.intervalHours ?? prev.intervalHours,
      nodes: payload.nodes,
      edges: payload.edges,
      updatedAt: now,
    };
    workflows[existingIdx] = updated;
    saveWorkflows();
    return updated;
  }

  const created: WorkflowDefinition = {
    id: payload.id || `wf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: payload.name.trim() || 'Nouveau Workflow',
    description: payload.description || '',
    isActive: Boolean(payload.isActive),
    intervalHours: payload.intervalHours || 6,
    nodes: payload.nodes,
    edges: payload.edges,
    lastRunAt: null,
    nextRunAt: payload.isActive
      ? new Date(Date.now() + (payload.intervalHours || 6) * 3600 * 1000).toISOString()
      : null,
    runCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  workflows = [created, ...workflows];
  saveWorkflows();
  return created;
}

export function deleteWorkflow(id: string): boolean {
  const before = workflows.length;
  workflows = workflows.filter((w) => w.id !== id);
  saveWorkflows();
  return workflows.length < before;
}

export function toggleWorkflowAutopilot(id: string, active?: boolean): WorkflowDefinition {
  const wf = workflows.find((w) => w.id === id);
  if (!wf) throw new Error('Workflow introuvable.');
  wf.isActive = active !== undefined ? active : !wf.isActive;
  wf.nextRunAt = wf.isActive
    ? new Date(Date.now() + Math.max(1, wf.intervalHours || 6) * 3600 * 1000).toISOString()
    : null;
  wf.updatedAt = new Date().toISOString();
  saveWorkflows();
  return wf;
}

export function listWorkflowRuns(workflowId?: string): WorkflowRunRecord[] {
  return workflowId ? runs.filter((r) => r.workflowId === workflowId) : runs;
}

export function listTopicQueue(): TopicQueueItem[] {
  return topicQueue;
}

export function addTopicsToQueue(
  items: Array<{
    topic: string;
    brandName?: string;
    heroPrice?: string;
    language?: 'darija' | 'french' | 'bilingual' | 'english';
  }>
): TopicQueueItem[] {
  const now = new Date().toISOString();
  const added: TopicQueueItem[] = items
    .filter((i) => i.topic && i.topic.trim())
    .map((i, idx) => ({
      id: `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      topic: i.topic.trim(),
      brandName: (i.brandName || '').trim(),
      heroPrice: (i.heroPrice || '').trim(),
      language: i.language || 'french',
      status: 'queued',
      createdAt: now,
    }));

  topicQueue = [...topicQueue, ...added];
  saveQueue();
  return added;
}

export function deleteTopicFromQueue(id: string): boolean {
  const before = topicQueue.length;
  topicQueue = topicQueue.filter((t) => t.id !== id);
  saveQueue();
  return topicQueue.length < before;
}

export async function runWorkflowById(
  workflowId: string,
  options?: {
    triggeredBy?: 'manual' | 'autopilot_cron' | 'topic_queue';
    overrideTopic?: string;
    overrideBrandName?: string;
    overrideHeroPrice?: string;
    overrideLanguage?: 'darija' | 'french' | 'bilingual' | 'english';
    overrideProvider?: FreeProviderId;
    queueItemId?: string;
  }
): Promise<WorkflowRunRecord> {
  const wf = workflows.find((w) => w.id === workflowId);
  if (!wf) throw new Error('Workflow introuvable.');
  if (activeRunWorkflowIds.has(workflowId)) {
    const existing = runs.find((r) => r.workflowId === workflowId && r.status === 'running');
    if (existing) return existing;
  }

  activeRunWorkflowIds.add(workflowId);
  const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  const startedMs = Date.now();

  const orderedNodes = sortNodesTopologically(wf.nodes, wf.edges);

  const runRecord: WorkflowRunRecord = {
    id: runId,
    workflowId: wf.id,
    workflowName: wf.name,
    status: 'running',
    startedAt: new Date(startedMs).toISOString(),
    finishedAt: null,
    durationMs: 0,
    triggeredBy: options?.triggeredBy || 'manual',
    nodeLogs: orderedNodes.map((n) => ({
      nodeId: n.id,
      kind: n.kind,
      label: n.config.label || n.kind,
      status: 'pending',
      startedAt: '',
      durationMs: 0,
      input: {},
    })),
    finalArtifacts: {},
  };

  runs = [runRecord, ...runs].slice(0, 35);
  saveRuns();

  // Shared DAG context passed node-to-node
  const context: {
    topic: string;
    brandName: string;
    heroPrice: string;
    heroOfferLabel: string;
    cityOrZone: string;
    contactValue: string;
    language: 'darija' | 'french' | 'bilingual' | 'english';
    provider: FreeProviderId;
    format: '9:16' | '4:5' | '1:1' | '16:9';
    scripts: Array<Record<string, unknown>>;
    winningScript: Record<string, unknown> | null;
    shorts: Array<Record<string, unknown>>;
    marketing: Record<string, unknown> | null;
    audioFileUrl: string | null;
    audioDataUrl: string | null;
    scriptsFileUrl: string | null;
    promptFileUrl: string | null;
    exportFileUrl: string | null;
    mediaImageUrls: string[];
    mediaVideoUrl: string | null;
    lastTextOutput: string;
    nodeOutputs: Record<string, Record<string, unknown>>;
  } = {
    topic: options?.overrideTopic || '',
    brandName: options?.overrideBrandName || '',
    heroPrice: options?.overrideHeroPrice || '',
    heroOfferLabel: '',
    cityOrZone: '',
    contactValue: '',
    language: options?.overrideLanguage || 'french',
    provider: options?.overrideProvider || 'auto',
    format: '9:16',
    scripts: [],
    winningScript: null,
    shorts: [],
    marketing: null,
    audioFileUrl: null,
    audioDataUrl: null,
    scriptsFileUrl: null,
    promptFileUrl: null,
    exportFileUrl: null,
    mediaImageUrls: [],
    mediaVideoUrl: null,
    lastTextOutput: '',
    nodeOutputs: {},
  };

  const interpolateVars = (tpl: string): string =>
    tpl
      .replace(/\{\{\s*topic\s*\}\}/gi, context.topic || '')
      .replace(/\{\{\s*brand\s*\}\}/gi, context.brandName || '')
      .replace(/\{\{\s*price\s*\}\}/gi, context.heroPrice || '')
      .replace(/\{\{\s*hook\s*\}\}/gi, String(context.winningScript?.hookTitle || ''))
      .replace(/\{\{\s*voiceover\s*\}\}/gi, String(context.winningScript?.voiceover || ''))
      .replace(/\{\{\s*lastOutput\s*\}\}/gi, context.lastTextOutput || '');

  const langLabels: Record<string, string> = {
    darija: 'Moroccan Darija in natural Arabic script (الدارجة المغربية الاحترافية)',
    french: 'Persuasive direct-response French (Français marketing)',
    bilingual: 'Chic bilingual Moroccan Darija + French',
    english: 'Crisp high-converting English',
  };

  const queueItem = options?.queueItemId
    ? topicQueue.find((q) => q.id === options.queueItemId)
    : undefined;
  if (queueItem) {
    queueItem.status = 'processing';
    queueItem.runId = runId;
    saveQueue();
  }

  try {
    for (let i = 0; i < orderedNodes.length; i++) {
      const node = orderedNodes[i];
      const log = runRecord.nodeLogs[i];
      const nodeStart = Date.now();
      log.status = 'running';
      log.startedAt = new Date(nodeStart).toISOString();
      saveRuns();

      const nodeProvider = (node.config.provider || context.provider || 'auto') as FreeProviderId;
      const nodeLang = node.config.language || context.language || 'french';
      const langPrompt = langLabels[nodeLang] || langLabels.french;

      try {
        if (node.kind === 'trigger') {
          let chosenTopic = options?.overrideTopic || node.config.topic || '';
          let chosenBrand = options?.overrideBrandName || node.config.brandName || '';
          let chosenPrice = options?.overrideHeroPrice || node.config.heroPrice || '';

          if (!chosenTopic && node.config.triggerMode === 'topic_queue') {
            const nextQueued = topicQueue.find((t) => t.status === 'queued');
            if (nextQueued) {
              chosenTopic = nextQueued.topic;
              chosenBrand = chosenBrand || nextQueued.brandName;
              chosenPrice = chosenPrice || nextQueued.heroPrice;
              nextQueued.status = 'processing';
              nextQueued.runId = runId;
              saveQueue();
            }
          }

          if (!chosenTopic.trim()) {
            throw new Error(
              'Aucun sujet défini. Ajoutez un sujet dans la Topic Queue ou dans les paramètres du nœud Trigger.'
            );
          }

          context.topic = chosenTopic.trim();
          context.brandName = chosenBrand.trim();
          context.heroPrice = chosenPrice.trim();
          context.heroOfferLabel = (node.config.heroOfferLabel || '').trim();
          context.cityOrZone = (node.config.cityOrZone || '').trim();
          context.contactValue = (node.config.contactValue || '').trim();
          context.language = nodeLang;

          log.input = { triggerMode: node.config.triggerMode || 'manual' };
          log.output = {
            topic: context.topic,
            brandName: context.brandName,
            heroPrice: context.heroPrice,
            language: context.language,
          };
        } else if (node.kind === 'scripts') {
          if (!context.topic) throw new Error('Sujet manquant pour générer les 5 scripts.');
          log.input = { topic: context.topic, provider: nodeProvider, language: nodeLang };

          const sys = `You are a senior direct-response video creative director.
Return STRICT valid JSON only:
{
  "scripts": [
    {
      "id": "script-1",
      "angle": "Angle label",
      "hookTitle": "Punchy max 9-word hook",
      "hookSubtitle": "Short supporting sub-line",
      "showcaseHeading": "Headline for visuals",
      "showcaseSubheading": "Sub-line for visuals",
      "benefitsHeading": "Benefits headline",
      "benefits": ["Benefit 1", "Benefit 2", "Benefit 3", "Benefit 4"],
      "offerBadge": "Short scarcity label",
      "ctaHeading": "Clear CTA button",
      "ctaSubheading": "Delivery reassurance",
      "tagline": "Brand signature",
      "voiceover": "Complete 15-20s spoken voiceover"
    }
  ]
}
Produce 5 distinct marketing scripts in: ${langPrompt}.`;

          const res = await generateWithFreeRouter({
            prompt: `Product/Topic: ${context.topic}\nBrand: ${context.brandName || 'Ma Marque'}\nPrice: ${context.heroPrice || 'Offre Spéciale'}\nZone: ${context.cityOrZone || ''}\nContact: ${context.contactValue || ''}`,
            systemInstruction: sys,
            preferredProvider: nodeProvider,
            expectJson: true,
          });

          const parsed = extractJsonSafely<{ scripts?: Array<Record<string, unknown>> }>(res.text);
          const list = (parsed.scripts || []).slice(0, 5);
          if (list.length === 0) throw new Error('Aucun script renvoyé par le modèle.');

          context.scripts = list;
          context.winningScript = list[0];

          const saved = saveTextToWorkspaceFolder(
            '03_scripts',
            `scripts_${runId}.json`,
            JSON.stringify(
              {
                runId,
                topic: context.topic,
                provider: res.providerName,
                model: res.model,
                scripts: list,
              },
              null,
              2
            )
          );
          context.scriptsFileUrl = saved.url;

          log.output = {
            providerUsed: res.providerName,
            model: res.model,
            scriptsCount: list.length,
            winningHook: String(list[0].hookTitle || ''),
            savedFile: saved.url,
          };
        } else if (node.kind === 'shorts') {
          if (!context.topic) throw new Error('Sujet manquant pour le Shorts Splitter.');
          log.input = { topic: context.topic, provider: nodeProvider };

          const sys = `You are a viral short-form video strategist. Return STRICT valid JSON only:
{
  "summary": "1-sentence viral strategy",
  "cuts": [
    {
      "id": "short-1",
      "title": "Short title",
      "duration": "15s",
      "platform": "TikTok / Reels / Shorts",
      "hook3s": "Exact 0-3s hook",
      "visualDirection": "Visual framing & B-roll",
      "spokenScript": "Punchy spoken script",
      "cta": "Closing CTA"
    }
  ]
}
Create 3 viral Shorts cuts in: ${langPrompt}.`;

          const res = await generateWithFreeRouter({
            prompt: `Topic: ${context.topic}\nBase script: ${String(context.winningScript?.voiceover || context.topic)}`,
            systemInstruction: sys,
            preferredProvider: nodeProvider,
            expectJson: true,
          });
          const parsed = extractJsonSafely<{ summary?: string; cuts?: Array<Record<string, unknown>> }>(
            res.text
          );
          context.shorts = Array.isArray(parsed.cuts) ? parsed.cuts : [];
          if (!context.winningScript && context.shorts[0]) {
            context.winningScript = {
              hookTitle: context.shorts[0].hook3s,
              hookSubtitle: context.shorts[0].title,
              showcaseHeading: context.topic,
              showcaseSubheading: context.shorts[0].platform || 'Reels & Shorts',
              benefitsHeading: 'Points forts',
              benefits: ['Rapide', 'Efficace', 'Qualité garantie', 'Offre limitée'],
              offerBadge: 'Offre Spéciale',
              ctaHeading: context.shorts[0].cta || 'Commandez maintenant',
              ctaSubheading: context.cityOrZone || 'Livraison rapide',
              tagline: context.brandName || 'AdFlow Master',
              voiceover: context.shorts[0].spokenScript,
            };
          }

          const saved = saveTextToWorkspaceFolder(
            '03_scripts',
            `shorts_${runId}.json`,
            JSON.stringify({ runId, topic: context.topic, ...parsed }, null, 2)
          );
          context.scriptsFileUrl = context.scriptsFileUrl || saved.url;

          log.output = {
            providerUsed: res.providerName,
            shortsCount: context.shorts.length,
            summary: parsed.summary || '',
            savedFile: saved.url,
          };
        } else if (node.kind === 'voiceover') {
          const spokenText = String(
            context.winningScript?.voiceover ||
              context.shorts[0]?.spokenScript ||
              context.topic ||
              ''
          ).trim();
          if (!spokenText) throw new Error('Aucun texte disponible pour générer la voix-off.');

          const voiceName = node.config.voiceName || 'Kore';
          log.input = { voiceName, characters: spokenText.length };

          const tts = await generateFreeVoiceover({
            text: spokenText,
            voiceName,
            style: node.config.voiceStyle || 'Warm, energetic commercial narrator with clear diction',
          });

          const savedAudio = saveBase64ToWorkspaceFolder(
            '05_audio',
            `voiceover_${runId}.wav`,
            tts.audioDataUrl
          );
          context.audioFileUrl = savedAudio.url;
          context.audioDataUrl = tts.audioDataUrl;

          log.output = {
            model: tts.model,
            voiceName: tts.voiceName,
            savedAudioFile: savedAudio.url,
            sizeBytes: savedAudio.sizeBytes,
          };
        } else if (node.kind === 'marketing') {
          if (!context.topic) throw new Error('Sujet manquant pour le pack 6 plateformes.');
          log.input = { topic: context.topic, provider: nodeProvider };

          const sys = `You are an omnichannel growth marketer. Return STRICT valid JSON only:
{
  "tiktok": { "caption": "...", "hashtags": "..." },
  "instagram": { "caption": "...", "hashtags": "..." },
  "facebook": { "headline": "...", "caption": "...", "hashtags": "..." },
  "whatsapp": { "caption": "...", "quickReply": "..." },
  "youtube": { "headline": "...", "caption": "...", "hashtags": "..." },
  "snapchat": { "headline": "...", "caption": "...", "hashtags": "..." }
}
Write native high-CTR copy for all 6 platforms in: ${langPrompt}.`;

          const res = await generateWithFreeRouter({
            prompt: `Product: ${context.topic}\nBrand: ${context.brandName}\nPrice: ${context.heroPrice}\nHook: ${String(context.winningScript?.hookTitle || '')}`,
            systemInstruction: sys,
            preferredProvider: nodeProvider,
            expectJson: true,
          });
          context.marketing = extractJsonSafely<Record<string, unknown>>(res.text);

          log.output = {
            providerUsed: res.providerName,
            platformsGenerated: Object.keys(context.marketing).length,
          };
        } else if (node.kind === 'prompt_ai') {
          const rawPrompt = (node.config.customPrompt || '').trim() || 'Rédige une accroche virale et un plan vidéo pour {{topic}}.';
          const resolvedPrompt = interpolateVars(rawPrompt);
          const sys = (node.config.systemPrompt || '').trim() || `You are a senior video & marketing strategist. Respond clearly in: ${langPrompt}.`;
          log.input = { prompt: resolvedPrompt, provider: nodeProvider, language: nodeLang };

          const res = await generateWithFreeRouter({
            prompt: resolvedPrompt,
            systemInstruction: sys,
            preferredProvider: nodeProvider,
          });
          context.lastTextOutput = res.text;

          const savedPrompt = saveTextToWorkspaceFolder(
            '04_prompts',
            `prompt_${runId}_${node.id.slice(-4)}.txt`,
            `# PROMPT\n${resolvedPrompt}\n\n# RÉPONSE (${res.providerName} · ${res.model})\n${res.text}`
          );
          context.promptFileUrl = savedPrompt.url;

          log.output = {
            providerUsed: res.providerName,
            model: res.model,
            savedFile: savedPrompt.url,
            preview: res.text.slice(0, 320),
          };
        } else if (node.kind === 'media_loader') {
          const folder: WorkspaceFolderKey = node.config.sourceFolder || '01_images';
          const files = listWorkspaceFiles(folder);
          const urls = files.map((f) => f.url);
          if (folder === '01_images') {
            context.mediaImageUrls = Array.from(new Set([...context.mediaImageUrls, ...urls]));
          } else if (folder === '02_videos' && urls[0]) {
            context.mediaVideoUrl = urls[0];
          } else if (folder === '05_audio' && urls[0]) {
            context.audioFileUrl = context.audioFileUrl || urls[0];
          }
          log.input = { sourceFolder: folder };
          log.output = {
            folder,
            filesFound: files.length,
            files: files.slice(0, 10).map((f) => ({ name: f.name, url: f.url })),
          };
        } else if (node.kind === 'delay') {
          const secs = Math.min(30, Math.max(1, Number(node.config.delaySeconds) || 2));
          log.input = { delaySeconds: secs };
          await new Promise((resolve) => setTimeout(resolve, secs * 1000));
          log.output = { waitedSeconds: secs, resumedAt: new Date().toISOString() };
        } else if (node.kind === 'http_request') {
          const url = interpolateVars((node.config.httpUrl || '').trim());
          const method = node.config.httpMethod === 'GET' ? 'GET' : 'POST';
          if (!url || !isSafeWebhookUrl(url)) {
            throw new Error('URL HTTP publique valide requise (ex: https://hook.eu2.make.com/...).');
          }
          const bodyStr =
            method === 'POST'
              ? interpolateVars(
                  (node.config.httpBodyTemplate || '').trim() ||
                    JSON.stringify({
                      runId,
                      topic: context.topic,
                      brandName: context.brandName,
                      hook: context.winningScript?.hookTitle || '',
                      lastOutput: context.lastTextOutput,
                    })
                )
              : undefined;

          log.input = { method, url };
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 10000);
          const resp = await fetch(url, {
            method,
            headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
            body: bodyStr,
            signal: controller.signal,
          });
          clearTimeout(timer);
          const respText = await resp.text().catch(() => '');
          context.lastTextOutput = respText.slice(0, 2000);
          log.output = {
            status: resp.status,
            ok: resp.ok,
            responsePreview: respText.slice(0, 300),
          };
        } else if (node.kind === 'save_folder') {
          const targetFolder: WorkspaceFolderKey = node.config.targetFolder || '06_exports';
          const fileName = interpolateVars(
            (node.config.fileNameTemplate || '').trim() || `workflow_${runId}.json`
          );
          const contentToSave =
            context.lastTextOutput && !fileName.endsWith('.json')
              ? context.lastTextOutput
              : JSON.stringify(
                  {
                    runId,
                    topic: context.topic,
                    brandName: context.brandName,
                    winningScript: context.winningScript,
                    lastTextOutput: context.lastTextOutput,
                    marketing: context.marketing,
                    mediaImageUrls: context.mediaImageUrls,
                    mediaVideoUrl: context.mediaVideoUrl,
                  },
                  null,
                  2
                );
          const saved = saveTextToWorkspaceFolder(targetFolder, fileName, contentToSave);
          log.input = { targetFolder, fileName };
          log.output = {
            savedFile: saved.url,
            sizeBytes: saved.sizeBytes,
          };
        } else if (node.kind === 'editor_prep') {
          const fmt = node.config.format || '9:16';
          context.format = fmt;
          log.input = {
            format: fmt,
            hasAudio: Boolean(context.audioFileUrl),
            imagesLoaded: context.mediaImageUrls.length,
          };
          log.output = {
            format: fmt,
            readyForCanvasRender: true,
            scenesConfigured: 5,
            audioAttached: Boolean(context.audioFileUrl),
            imagesAttached: context.mediaImageUrls.length,
            videoAttached: Boolean(context.mediaVideoUrl),
          };
        } else if (node.kind === 'publish') {
          const bundle = {
            runId,
            workflowId: wf.id,
            workflowName: wf.name,
            generatedAt: new Date().toISOString(),
            brief: {
              topic: context.topic,
              brandName: context.brandName,
              heroPrice: context.heroPrice,
              heroOfferLabel: context.heroOfferLabel,
              cityOrZone: context.cityOrZone,
              contactValue: context.contactValue,
            },
            format: context.format,
            winningScript: context.winningScript,
            scriptsFileUrl: context.scriptsFileUrl,
            promptFileUrl: context.promptFileUrl,
            audioFileUrl: context.audioFileUrl,
            mediaImageUrls: context.mediaImageUrls,
            mediaVideoUrl: context.mediaVideoUrl,
            shorts: context.shorts,
            marketing: context.marketing,
            lastTextOutput: context.lastTextOutput || undefined,
          };

          const savedExport = saveTextToWorkspaceFolder(
            '06_exports',
            `campaign_${runId}.json`,
            JSON.stringify(bundle, null, 2)
          );
          context.exportFileUrl = savedExport.url;

          let webhookStatus = 'Dossier 06_exports sauvegardé (aucun Webhook défini)';
          const webhookUrl = (node.config.webhookUrl || '').trim();
          if (webhookUrl) {
            if (!isSafeWebhookUrl(webhookUrl)) {
              throw new Error('URL Webhook non autorisée ou invalide.');
            }
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 10000);
            const wh = await fetch(webhookUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(bundle),
              signal: controller.signal,
            });
            clearTimeout(timer);
            webhookStatus = wh.ok ? `Webhook envoyé (HTTP ${wh.status})` : `Webhook HTTP ${wh.status}`;
          }

          log.input = { webhookConfigured: Boolean(webhookUrl) };
          log.output = {
            savedExportFile: savedExport.url,
            webhookStatus,
          };
        }

        context.nodeOutputs[node.id] = log.output || {};
        log.status = 'success';
        log.finishedAt = new Date().toISOString();
        log.durationMs = Date.now() - nodeStart;
        saveRuns();
      } catch (nodeErr) {
        log.status = 'error';
        log.finishedAt = new Date().toISOString();
        log.durationMs = Date.now() - nodeStart;
        log.error = nodeErr instanceof Error ? nodeErr.message : String(nodeErr);
        saveRuns();
        throw nodeErr;
      }
    }

    runRecord.status = 'success';
    runRecord.finishedAt = new Date().toISOString();
    runRecord.durationMs = Date.now() - startedMs;
    runRecord.finalArtifacts = {
      scriptsFileUrl: context.scriptsFileUrl || undefined,
      promptFileUrl: context.promptFileUrl || undefined,
      audioFileUrl: context.audioFileUrl || undefined,
      audioDataUrl: context.audioDataUrl || undefined,
      exportFileUrl: context.exportFileUrl || undefined,
      mediaImageUrls: context.mediaImageUrls.length > 0 ? context.mediaImageUrls : undefined,
      mediaVideoUrl: context.mediaVideoUrl || undefined,
      winningScript: context.winningScript || undefined,
      brief: {
        productName: context.topic,
        brandName: context.brandName,
        heroPrice: context.heroPrice,
        heroOfferLabel: context.heroOfferLabel,
        cityOrZone: context.cityOrZone,
        contactValue: context.contactValue,
      },
      format: context.format,
      language: context.language,
    };

    wf.lastRunAt = runRecord.finishedAt;
    wf.runCount += 1;
    if (wf.isActive) {
      wf.nextRunAt = new Date(Date.now() + Math.max(1, wf.intervalHours || 6) * 3600 * 1000).toISOString();
    }

    // Mark any processing queue items tied to this run as done
    for (const q of topicQueue) {
      if (q.runId === runId && q.status === 'processing') {
        q.status = 'done';
        q.processedAt = runRecord.finishedAt;
      }
    }

    saveWorkflows();
    saveRuns();
    saveQueue();
    return runRecord;
  } catch (err) {
    runRecord.status = 'error';
    runRecord.finishedAt = new Date().toISOString();
    runRecord.durationMs = Date.now() - startedMs;
    runRecord.error = err instanceof Error ? err.message : String(err);

    for (const q of topicQueue) {
      if (q.runId === runId && q.status === 'processing') {
        q.status = 'error';
        q.processedAt = runRecord.finishedAt;
      }
    }

    saveRuns();
    saveQueue();
    return runRecord;
  } finally {
    activeRunWorkflowIds.delete(workflowId);
  }
}

export function startWorkflowAutopilotLoop(): void {
  if (autopilotLoopStarted) return;
  autopilotLoopStarted = true;
  loadState();

  setInterval(() => {
    const now = Date.now();
    for (const wf of workflows) {
      if (!wf.isActive || activeRunWorkflowIds.has(wf.id)) continue;

      // 1. Check if Topic Queue has a pending item and this workflow uses topic_queue trigger
      const triggerNode = wf.nodes.find((n) => n.kind === 'trigger');
      const queuedTopic = topicQueue.find((t) => t.status === 'queued');
      if (triggerNode?.config.triggerMode === 'topic_queue' && queuedTopic) {
        void runWorkflowById(wf.id, {
          triggeredBy: 'topic_queue',
          overrideTopic: queuedTopic.topic,
          overrideBrandName: queuedTopic.brandName,
          overrideHeroPrice: queuedTopic.heroPrice,
          overrideLanguage: queuedTopic.language,
          queueItemId: queuedTopic.id,
        });
        continue;
      }

      // 2. Otherwise check cron / interval nextRunAt
      if (wf.nextRunAt && new Date(wf.nextRunAt).getTime() <= now) {
        void runWorkflowById(wf.id, { triggeredBy: 'autopilot_cron' });
      }
    }
  }, 15000);
}
