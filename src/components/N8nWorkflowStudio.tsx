import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addEdge,
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  Handle,
  MiniMap,
  Node,
  NodeProps,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Film,
  FolderInput,
  FolderOutput,
  Globe,
  Hourglass,
  LayoutGrid,
  Loader2,
  MessageSquare,
  Mic,
  Play,
  Plus,
  Power,
  Save,
  Scissors,
  Search,
  Send,
  Share2,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  addTopicsToQueueApi,
  deleteTopicFromQueueApi,
  deleteWorkflowApi,
  fetchTopicQueue,
  fetchWorkflowRuns,
  fetchWorkflows,
  FreeProviderId,
  runWorkflowApi,
  saveWorkflowApi,
  toggleWorkflowAutopilotApi,
  TopicQueueItem,
  WorkflowDefinition,
  WorkflowGraphNode,
  WorkflowNodeConfig,
  WorkflowNodeKind,
  WorkflowNodeLog,
  WorkflowRunRecord,
  WorkspaceFolderKey,
} from '../services/studioApi';
import { AdLanguage, CampaignProject } from '../types/campaign';

interface N8nWorkflowStudioProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  onLoadWorkflowRunToEditor: (run: WorkflowRunRecord, autoExport: boolean) => void;
}

interface CustomNodeData extends Record<string, unknown> {
  kind: WorkflowNodeKind;
  config: WorkflowNodeConfig;
  runStatus?: 'pending' | 'running' | 'success' | 'error';
  durationMs?: number;
  onQuickAddFrom?: (sourceNodeId: string) => void;
  onDuplicateNode?: (nodeId: string) => void;
  onDeleteNode?: (nodeId: string) => void;
}

type NodeCategory = 'triggers' | 'ai' | 'media' | 'logic';

interface NodeCatalogEntry {
  kind: WorkflowNodeKind;
  category: NodeCategory;
  title: string;
  subtitle: string;
  accent: string;
  defaultConfig: WorkflowNodeConfig;
}

const CATEGORY_LABELS: Record<NodeCategory, string> = {
  triggers: 'Déclencheurs',
  ai: 'IA & Contenu (Gratuit)',
  media: 'Médias & Sous-Dossiers',
  logic: 'Logique & Intégrations',
};

const NODE_CATALOG: NodeCatalogEntry[] = [
  {
    kind: 'trigger',
    category: 'triggers',
    title: 'Trigger · Cron / Queue',
    subtitle: 'Manuel, intervalle ou Topic Queue',
    accent: '#E7C796',
    defaultConfig: {
      label: 'Trigger · Cron / Queue',
      triggerMode: 'topic_queue',
      intervalHours: 6,
      topic: '',
      language: 'french',
    },
  },
  {
    kind: 'prompt_ai',
    category: 'ai',
    title: 'Prompt Libre IA',
    subtitle: 'Instruction libre → 04_prompts/',
    accent: '#06B6D4',
    defaultConfig: {
      label: 'Prompt Libre IA',
      provider: 'auto',
      language: 'french',
      customPrompt: 'Écris 5 accroches vidéo virales pour {{topic}} ({{brand}}).',
    },
  },
  {
    kind: 'scripts',
    category: 'ai',
    title: '5 Scripts (Free LLM)',
    subtitle: 'Lot 5 scripts → 03_scripts/',
    accent: '#E11D64',
    defaultConfig: {
      label: '5 Scripts (Free LLM)',
      provider: 'auto',
      language: 'french',
    },
  },
  {
    kind: 'shorts',
    category: 'ai',
    title: 'Shorts Splitter (3 Cuts)',
    subtitle: 'Hooks 0-3s → 03_scripts/',
    accent: '#F59E0B',
    defaultConfig: {
      label: 'Shorts Splitter (3 Cuts)',
      provider: 'auto',
    },
  },
  {
    kind: 'voiceover',
    category: 'ai',
    title: 'Voice Over IA (WAV)',
    subtitle: 'TTS gratuit → 05_audio/',
    accent: '#38BDF8',
    defaultConfig: {
      label: 'Voice Over IA (WAV)',
      voiceName: 'Kore',
      voiceStyle: 'Energetic, persuasive commercial narrator',
    },
  },
  {
    kind: 'marketing',
    category: 'ai',
    title: 'Pack 6 Plateformes',
    subtitle: 'TikTok, IG, FB, WA, YT, Snap',
    accent: '#A855F7',
    defaultConfig: {
      label: 'Pack 6 Plateformes',
      provider: 'auto',
    },
  },
  {
    kind: 'media_loader',
    category: 'media',
    title: 'Charger Médias Dossier',
    subtitle: 'Importer 01_images ou 02_videos',
    accent: '#14B8A6',
    defaultConfig: {
      label: 'Charger Médias (01_images)',
      sourceFolder: '01_images',
    },
  },
  {
    kind: 'save_folder',
    category: 'media',
    title: 'Archiver Sous-Dossier',
    subtitle: 'Enregistrer fichier dans 01→06',
    accent: '#84CC16',
    defaultConfig: {
      label: 'Archiver (06_exports)',
      targetFolder: '06_exports',
      fileNameTemplate: 'sortie_{{topic}}.json',
    },
  },
  {
    kind: 'editor_prep',
    category: 'media',
    title: 'Assemblage Vidéo',
    subtitle: 'Scènes 9:16 / 4:5 / 1:1 / 16:9',
    accent: '#10B981',
    defaultConfig: {
      label: 'Assemblage Vidéo 9:16',
      format: '9:16',
    },
  },
  {
    kind: 'delay',
    category: 'logic',
    title: 'Temporisation (Wait)',
    subtitle: 'Pause contrôlée entre étapes',
    accent: '#F97316',
    defaultConfig: {
      label: 'Pause 2s',
      delaySeconds: 2,
    },
  },
  {
    kind: 'http_request',
    category: 'logic',
    title: 'Requête HTTP / API',
    subtitle: 'Appeler Make, n8n, Zapier ou API',
    accent: '#6366F1',
    defaultConfig: {
      label: 'Requête HTTP',
      httpMethod: 'POST',
      httpUrl: '',
      httpBodyTemplate: '{"topic":"{{topic}}","hook":"{{hook}}"}',
    },
  },
  {
    kind: 'publish',
    category: 'logic',
    title: 'Export & Webhook',
    subtitle: '06_exports/ + Webhook final',
    accent: '#EC4899',
    defaultConfig: {
      label: 'Export & Webhook',
      webhookUrl: '',
    },
  },
];

function getNodeIcon(kind: WorkflowNodeKind) {
  switch (kind) {
    case 'trigger':
      return Clock;
    case 'prompt_ai':
      return MessageSquare;
    case 'scripts':
      return Sparkles;
    case 'shorts':
      return Scissors;
    case 'voiceover':
      return Mic;
    case 'marketing':
      return Share2;
    case 'media_loader':
      return FolderInput;
    case 'save_folder':
      return FolderOutput;
    case 'editor_prep':
      return Film;
    case 'delay':
      return Hourglass;
    case 'http_request':
      return Globe;
    case 'publish':
      return Send;
  }
}

function getNodeAccent(kind: WorkflowNodeKind): string {
  return NODE_CATALOG.find((c) => c.kind === kind)?.accent || '#E11D64';
}

function getNodeSubtitle(data: CustomNodeData): string {
  switch (data.kind) {
    case 'trigger':
      return data.config.topic || `Mode : ${data.config.triggerMode || 'queue'}`;
    case 'prompt_ai':
      return (data.config.customPrompt || 'Prompt libre').slice(0, 32);
    case 'scripts':
    case 'marketing':
    case 'shorts':
      return `LLM : ${data.config.provider || 'auto'}`;
    case 'voiceover':
      return `Voix : ${data.config.voiceName || 'Kore'}`;
    case 'media_loader':
      return `Source : ${data.config.sourceFolder || '01_images'}/`;
    case 'save_folder':
      return `Vers : ${data.config.targetFolder || '06_exports'}/`;
    case 'editor_prep':
      return `Format : ${data.config.format || '9:16'}`;
    case 'delay':
      return `Pause : ${data.config.delaySeconds || 2}s`;
    case 'http_request':
      return data.config.httpUrl
        ? `${data.config.httpMethod || 'POST'} · actif`
        : `${data.config.httpMethod || 'POST'} · URL à définir`;
    case 'publish':
      return data.config.webhookUrl ? 'Webhook actif' : 'Export 06_exports/';
  }
}

function N8nFlowNode({ id, data, selected }: NodeProps<Node<CustomNodeData>>) {
  const Icon = getNodeIcon(data.kind);
  const accent = getNodeAccent(data.kind);
  const status = data.runStatus;

  const borderClass =
    status === 'running'
      ? 'border-sky-400 shadow-[0_0_22px_rgba(56,189,248,0.45)]'
      : status === 'success'
      ? 'border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.28)]'
      : status === 'error'
      ? 'border-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.35)]'
      : selected
      ? 'border-[#E7C796] shadow-[0_0_14px_rgba(231,199,150,0.22)]'
      : 'border-white/15 hover:border-white/30';

  return (
    <div
      className={`group relative min-w-[220px] max-w-[250px] rounded-xl border bg-[#141013] px-3.5 py-3 text-left transition-all ${borderClass}`}
      style={{ borderLeftWidth: '4px', borderLeftColor: accent }}
    >
      {/* Quick hover toolbar (n8n-style duplicate / delete) */}
      <div className="nodrag absolute -top-7 right-1 hidden group-hover:flex items-center gap-1 rounded-md border border-white/12 bg-[#140F12] px-1 py-0.5 shadow-md">
        <button
          type="button"
          title="Dupliquer le nœud"
          onClick={(e) => {
            e.stopPropagation();
            data.onDuplicateNode?.(id);
          }}
          className="p-1 text-[#A896A0] hover:text-white cursor-pointer"
        >
          <Copy className="h-3 w-3" />
        </button>
        <button
          type="button"
          title="Supprimer le nœud"
          onClick={(e) => {
            e.stopPropagation();
            data.onDeleteNode?.(id);
          }}
          className="p-1 text-[#A896A0] hover:text-rose-400 cursor-pointer"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>

      {data.kind !== 'trigger' && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-3 !w-3 !border-2 !border-[#09090B] !bg-[#E7C796]"
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${accent}22`, color: accent }}
          >
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">
              {data.config.label || data.kind}
            </p>
            <p className="text-[10px] text-[#A896A0] truncate">{getNodeSubtitle(data)}</p>
          </div>
        </div>

        <div className="shrink-0">
          {status === 'running' && <Loader2 className="h-4 w-4 animate-spin text-sky-400" />}
          {status === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
          {status === 'error' && <XCircle className="h-4 w-4 text-rose-400" />}
        </div>
      </div>

      {typeof data.durationMs === 'number' && data.durationMs > 0 && (
        <p className="mt-1.5 text-[10px] font-mono text-[#9B8992] tabular-nums">
          {(data.durationMs / 1000).toFixed(1)} s
        </p>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-[#09090B] !bg-[#E11D64]"
      />

      {/* Signature n8n '+' quick-add button attached to node right side */}
      <button
        type="button"
        title="Ajouter un nœud connecté à la suite"
        onClick={(e) => {
          e.stopPropagation();
          data.onQuickAddFrom?.(id);
        }}
        className="nodrag absolute -right-7 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-md border border-white/20 bg-[#1B1418] text-[#E7C796] opacity-80 transition-all hover:opacity-100 hover:scale-110 hover:border-[#E11D64] hover:bg-[#E11D64] hover:text-white cursor-pointer"
      >
        <Plus className="h-3 w-3" />
      </button>
    </div>
  );
}

const NODE_TYPES = { n8nNode: N8nFlowNode };

function N8nWorkflowStudioInner({
  project,
  selectedProvider,
  onLoadWorkflowRunToEditor,
}: N8nWorkflowStudioProps) {
  const reactFlow = useReactFlow();
  const canvasWrapperRef = useRef<HTMLDivElement | null>(null);

  const [workflows, setWorkflows] = useState<WorkflowDefinition[]>([]);
  const [activeWfId, setActiveWfId] = useState<string>('');
  const [wfName, setWfName] = useState('Usine à Shorts 100 % Autonome');
  const [intervalHours, setIntervalHours] = useState(6);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<CustomNodeData>>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // n8n-style Add Node Drawer state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSourceNodeId, setPickerSourceNodeId] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCategory, setPickerCategory] = useState<NodeCategory | 'all'>('all');

  const [runs, setRuns] = useState<WorkflowRunRecord[]>([]);
  const [queue, setQueue] = useState<TopicQueueItem[]>([]);
  const [queueInput, setQueueInput] = useState('');
  const [quickTopic, setQuickTopic] = useState(project.brief.productName || '');

  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeWf = useMemo(
    () => workflows.find((w) => w.id === activeWfId) || workflows[0] || null,
    [workflows, activeWfId]
  );

  const latestRun = useMemo(
    () => runs.find((r) => r.workflowId === activeWf?.id) || runs[0] || null,
    [runs, activeWf]
  );

  const openPickerForSource = useCallback((sourceId: string | null) => {
    setPickerSourceNodeId(sourceId);
    setPickerSearch('');
    setPickerCategory('all');
    setPickerOpen(true);
  }, []);

  const handleDeleteNodeById = useCallback(
    (nodeId: string) => {
      setNodes((prev) => prev.filter((n) => n.id !== nodeId));
      setEdges((prev) => prev.filter((e) => e.source !== nodeId && e.target !== nodeId));
      setSelectedNodeId((curr) => (curr === nodeId ? null : curr));
    },
    [setEdges, setNodes]
  );

  const handleDuplicateNodeById = useCallback(
    (nodeId: string) => {
      setNodes((prev) => {
        const orig = prev.find((n) => n.id === nodeId);
        if (!orig) return prev;
        const copyId = `node_${orig.data.kind}_${Date.now().toString(36)}`;
        const copyNode: Node<CustomNodeData> = {
          ...orig,
          id: copyId,
          position: { x: orig.position.x + 40, y: orig.position.y + 90 },
          selected: true,
          data: {
            ...orig.data,
            config: {
              ...orig.data.config,
              label: `${orig.data.config.label || orig.data.kind} (copie)`,
            },
            runStatus: undefined,
            durationMs: undefined,
          },
        };
        setSelectedNodeId(copyId);
        return [...prev.map((n) => ({ ...n, selected: false })), copyNode];
      });
    },
    [setNodes]
  );

  const attachNodeCallbacks = useCallback(
    (list: Node<CustomNodeData>[]): Node<CustomNodeData>[] =>
      list.map((n) => ({
        ...n,
        data: {
          ...n.data,
          onQuickAddFrom: openPickerForSource,
          onDuplicateNode: handleDuplicateNodeById,
          onDeleteNode: handleDeleteNodeById,
        },
      })),
    [handleDeleteNodeById, handleDuplicateNodeById, openPickerForSource]
  );

  const loadWorkflowGraphIntoCanvas = useCallback(
    (wf: WorkflowDefinition, run?: WorkflowRunRecord | null) => {
      setActiveWfId(wf.id);
      setWfName(wf.name);
      setIntervalHours(wf.intervalHours || 6);
      const rfNodes: Node<CustomNodeData>[] = wf.nodes.map((n) => {
        const log = run?.nodeLogs.find((l) => l.nodeId === n.id);
        return {
          id: n.id,
          type: 'n8nNode',
          position: n.position,
          data: {
            kind: n.kind,
            config: n.config,
            runStatus: log?.status,
            durationMs: log?.durationMs,
            onQuickAddFrom: openPickerForSource,
            onDuplicateNode: handleDuplicateNodeById,
            onDeleteNode: handleDeleteNodeById,
          },
        };
      });
      const rfEdges: Edge[] = wf.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        animated: true,
        style: {
          stroke: run?.status === 'running' ? '#38BDF8' : '#E7C796',
          strokeWidth: 2,
        },
      }));
      setNodes(rfNodes);
      setEdges(rfEdges);
      setSelectedNodeId(wf.nodes[0]?.id || null);
      setTimeout(() => {
        try {
          reactFlow.fitView({ padding: 0.2, duration: 250 });
        } catch {
          // ignore
        }
      }, 60);
    },
    [handleDeleteNodeById, handleDuplicateNodeById, openPickerForSource, reactFlow, setEdges, setNodes]
  );

  // Initial load
  useEffect(() => {
    Promise.all([fetchWorkflows(), fetchWorkflowRuns(), fetchTopicQueue()])
      .then(([wfRes, runRes, qRes]) => {
        setWorkflows(wfRes.workflows);
        setRuns(runRes.runs);
        setQueue(qRes.queue);
        if (wfRes.workflows.length > 0) {
          const first = wfRes.workflows[0];
          const firstRun = runRes.runs.find((r) => r.workflowId === first.id) || null;
          loadWorkflowGraphIntoCanvas(first, firstRun);
        }
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Erreur de chargement du studio n8n.');
      });
  }, [loadWorkflowGraphIntoCanvas]);

  // Live poll runs & queue every 2.5s so nodes glow live during execution
  useEffect(() => {
    const timer = setInterval(() => {
      Promise.all([fetchWorkflowRuns(activeWf?.id), fetchTopicQueue(), fetchWorkflows()])
        .then(([runRes, qRes, wfRes]) => {
          setRuns(runRes.runs);
          setQueue(qRes.queue);
          setWorkflows(wfRes.workflows);
          const currentRun = runRes.runs[0];
          if (currentRun) {
            setRunning(currentRun.status === 'running');
            setNodes((prev) =>
              prev.map((n) => {
                const log = currentRun.nodeLogs.find((l) => l.nodeId === n.id);
                if (!log) return n;
                if (n.data.runStatus === log.status && n.data.durationMs === log.durationMs) {
                  return n;
                }
                return {
                  ...n,
                  data: { ...n.data, runStatus: log.status, durationMs: log.durationMs },
                };
              })
            );
          }
        })
        .catch(() => {});
    }, 2500);
    return () => clearInterval(timer);
  }, [activeWf?.id, setNodes]);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            animated: true,
            style: { stroke: '#E7C796', strokeWidth: 2 },
          },
          eds
        )
      );
    },
    [setEdges]
  );

  // Add node — auto-connects to sourceNodeId (or currently selected node if requested)
  const addNodeToCanvas = useCallback(
    (
      kind: WorkflowNodeKind,
      options?: { connectFromId?: string | null; position?: { x: number; y: number } }
    ) => {
      const meta = NODE_CATALOG.find((c) => c.kind === kind)!;
      const newId = `node_${kind}_${Date.now().toString(36)}`;
      const sourceId = options?.connectFromId || null;
      const sourceNode = sourceId ? nodes.find((n) => n.id === sourceId) : null;

      let pos = options?.position;
      if (!pos) {
        if (sourceNode) {
          // Place cleanly to the right of the parent node; offset Y if siblings already exist
          const siblingCount = edges.filter((e) => e.source === sourceNode.id).length;
          pos = {
            x: sourceNode.position.x + 290,
            y: sourceNode.position.y + siblingCount * 110,
          };
        } else if (nodes.length > 0) {
          const rightmost = nodes.reduce((a, b) => (b.position.x > a.position.x ? b : a), nodes[0]);
          pos = { x: rightmost.position.x + 280, y: rightmost.position.y };
        } else {
          pos = { x: 80, y: 150 };
        }
      }

      const newNode: Node<CustomNodeData> = {
        id: newId,
        type: 'n8nNode',
        position: pos,
        data: {
          kind,
          config: {
            ...meta.defaultConfig,
            provider: selectedProvider,
            language: project.language,
          },
          onQuickAddFrom: openPickerForSource,
          onDuplicateNode: handleDuplicateNodeById,
          onDeleteNode: handleDeleteNodeById,
        },
      };

      setNodes((prev) => attachNodeCallbacks([...prev, newNode]));
      if (sourceNode) {
        setEdges((eds) =>
          addEdge(
            {
              id: `e_${sourceNode.id}_${newId}`,
              source: sourceNode.id,
              target: newId,
              animated: true,
              style: { stroke: '#E7C796', strokeWidth: 2 },
            },
            eds
          )
        );
      }
      setSelectedNodeId(newId);
      setPickerOpen(false);
      setPickerSourceNodeId(null);
      setStatusMessage(`Nœud « ${meta.title} » ajouté.`);
      setTimeout(() => setStatusMessage(null), 2000);
    },
    [
      attachNodeCallbacks,
      edges,
      handleDeleteNodeById,
      handleDuplicateNodeById,
      nodes,
      openPickerForSource,
      project.language,
      selectedProvider,
      setEdges,
      setNodes,
    ]
  );

  // Drag & Drop from Left Palette directly onto the ReactFlow canvas
  const onPaletteDragStart = (event: React.DragEvent, kind: WorkflowNodeKind) => {
    event.dataTransfer.setData('application/adflow-n8n-node', kind);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onCanvasDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onCanvasDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData('application/adflow-n8n-node') as WorkflowNodeKind;
      if (!kind || !NODE_CATALOG.some((c) => c.kind === kind)) return;
      const position = reactFlow.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      addNodeToCanvas(kind, { position });
    },
    [addNodeToCanvas, reactFlow]
  );

  // n8n "Tidy Up" auto-layout left-to-right
  const handleAutoArrange = () => {
    const inDeg = new Map<string, number>();
    const adj = new Map<string, string[]>();
    nodes.forEach((n) => {
      inDeg.set(n.id, 0);
      adj.set(n.id, []);
    });
    edges.forEach((e) => {
      if (adj.has(e.source) && inDeg.has(e.target)) {
        adj.get(e.source)!.push(e.target);
        inDeg.set(e.target, (inDeg.get(e.target) || 0) + 1);
      }
    });

    const depth = new Map<string, number>();
    const queueIds: string[] = [];
    inDeg.forEach((deg, id) => {
      if (deg === 0) {
        depth.set(id, 0);
        queueIds.push(id);
      }
    });
    while (queueIds.length > 0) {
      const curr = queueIds.shift()!;
      const d = depth.get(curr) || 0;
      for (const next of adj.get(curr) || []) {
        depth.set(next, Math.max(depth.get(next) || 0, d + 1));
        queueIds.push(next);
      }
    }

    const columns = new Map<number, string[]>();
    nodes.forEach((n) => {
      const col = depth.get(n.id) ?? 0;
      if (!columns.has(col)) columns.set(col, []);
      columns.get(col)!.push(n.id);
    });

    setNodes((prev) =>
      prev.map((n) => {
        const col = depth.get(n.id) ?? 0;
        const list = columns.get(col) || [n.id];
        const row = list.indexOf(n.id);
        return {
          ...n,
          position: { x: 50 + col * 290, y: 80 + row * 130 },
        };
      })
    );
    setTimeout(() => reactFlow.fitView({ padding: 0.2, duration: 250 }), 60);
  };

  // Create a brand new blank workflow (with 1 ready Trigger node)
  const handleCreateNewWorkflow = async () => {
    setErrorMsg(null);
    const triggerId = `node_trigger_${Date.now().toString(36)}`;
    const newName = `Mon Workflow #${workflows.length + 1}`;
    try {
      const res = await saveWorkflowApi({
        name: newName,
        description: 'Workflow personnalisé créé dans le studio n8n',
        intervalHours: 6,
        isActive: false,
        nodes: [
          {
            id: triggerId,
            kind: 'trigger',
            position: { x: 80, y: 150 },
            config: {
              label: 'Trigger · Départ',
              triggerMode: 'manual',
              intervalHours: 6,
              topic: project.brief.productName || '',
              language: project.language,
            },
          },
        ],
        edges: [],
      });
      setWorkflows((prev) => [res.workflow, ...prev]);
      loadWorkflowGraphIntoCanvas(res.workflow, null);
      setStatusMessage('Nouveau workflow vierge créé — cliquez sur + pour ajouter vos étapes.');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de créer le workflow.');
    }
  };

  const handleDeleteCurrentWorkflow = async () => {
    if (!activeWf || workflows.length <= 1) return;
    try {
      await deleteWorkflowApi(activeWf.id);
      const remaining = workflows.filter((w) => w.id !== activeWf.id);
      setWorkflows(remaining);
      if (remaining[0]) {
        const foundRun = runs.find((r) => r.workflowId === remaining[0].id) || null;
        loadWorkflowGraphIntoCanvas(remaining[0], foundRun);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de supprimer ce workflow.');
    }
  };

  const updateSelectedNodeConfig = (patch: Partial<WorkflowNodeConfig>) => {
    if (!selectedNodeId) return;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === selectedNodeId
          ? { ...n, data: { ...n.data, config: { ...n.data.config, ...patch } } }
          : n
      )
    );
  };

  const persistCurrentWorkflow = async (): Promise<WorkflowDefinition> => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const payloadNodes: WorkflowGraphNode[] = nodes.map((n) => ({
        id: n.id,
        kind: n.data.kind,
        position: n.position,
        config: n.data.config,
      }));
      const payloadEdges = edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
      }));
      const res = await saveWorkflowApi({
        id: activeWf?.id,
        name: wfName,
        intervalHours,
        nodes: payloadNodes,
        edges: payloadEdges,
        isActive: activeWf?.isActive ?? false,
      });
      setWorkflows((prev) => {
        const exists = prev.some((w) => w.id === res.workflow.id);
        return exists
          ? prev.map((w) => (w.id === res.workflow.id ? res.workflow : w))
          : [res.workflow, ...prev];
      });
      setActiveWfId(res.workflow.id);
      setStatusMessage('Workflow sauvegardé.');
      setTimeout(() => setStatusMessage(null), 2000);
      return res.workflow;
    } finally {
      setSaving(false);
    }
  };

  const handleRunWorkflow = async () => {
    setErrorMsg(null);
    try {
      const saved = await persistCurrentWorkflow();
      const triggerNode = saved.nodes.find((n) => n.kind === 'trigger');
      const topicToUse =
        quickTopic.trim() ||
        triggerNode?.config.topic?.trim() ||
        project.brief.productName.trim() ||
        queue.find((q) => q.status === 'queued')?.topic ||
        '';

      const needsTopic = saved.nodes.some((n) =>
        ['trigger', 'scripts', 'shorts', 'marketing'].includes(n.kind)
      );
      if (needsTopic && !topicToUse) {
        setErrorMsg(
          'Indiquez un sujet rapide en haut (ou ajoutez un sujet dans la Topic Queue) avant d’exécuter le workflow.'
        );
        return;
      }

      setRunning(true);
      await runWorkflowApi(saved.id, {
        topic: topicToUse,
        brandName: project.brief.brandName || triggerNode?.config.brandName || '',
        heroPrice: project.brief.heroPrice || triggerNode?.config.heroPrice || '',
        language: project.language,
        provider: selectedProvider,
      });
      const r = await fetchWorkflowRuns(saved.id);
      setRuns(r.runs);
    } catch (err) {
      setRunning(false);
      setErrorMsg(err instanceof Error ? err.message : 'Erreur d’exécution du workflow.');
    }
  };

  const handleToggleAutopilot = async () => {
    if (!activeWf) return;
    try {
      const saved = await persistCurrentWorkflow();
      const res = await toggleWorkflowAutopilotApi(saved.id, !saved.isActive);
      setWorkflows((prev) => prev.map((w) => (w.id === res.workflow.id ? res.workflow : w)));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de basculer l’autopilote.');
    }
  };

  const handleAddQueueTopics = async () => {
    const lines = queueInput
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    try {
      const res = await addTopicsToQueueApi(
        lines.map((topic) => ({
          topic,
          brandName: project.brief.brandName,
          heroPrice: project.brief.heroPrice,
          language: project.language,
        }))
      );
      setQueue(res.queue);
      setQueueInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur ajout Topic Queue.');
    }
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedNodeLog = latestRun?.nodeLogs.find((l) => l.nodeId === selectedNodeId) || null;
  const totalProduced = workflows.reduce((acc, w) => acc + (w.runCount || 0), 0);

  const filteredCatalog = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return NODE_CATALOG.filter((item) => {
      const matchCat = pickerCategory === 'all' || item.category === pickerCategory;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.kind.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [pickerCategory, pickerSearch]);

  const pickerSourceNode = pickerSourceNodeId
    ? nodes.find((n) => n.id === pickerSourceNodeId)
    : null;

  return (
    <div className="space-y-6">
      {/* Top Autopilot & Workflow Control Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Studio Nodal façon n8n · {nodes.length} nœud(s) · {totalProduced} exécution(s) autonome(s)
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
            Autopilote & Workflows Nodal (n8n)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openPickerForSource(selectedNodeId)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E7C796]/50 bg-[#1F161B] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter un nœud</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAutopilot}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeWf?.isActive
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                : 'border-white/12 bg-[#1B1418] text-[#B7A6AF] hover:text-white'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>AUTOPILOTE : {activeWf?.isActive ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => void persistCurrentWorkflow()}
            disabled={saving}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3.5 text-xs font-semibold text-white hover:border-[#E7C796]/50 cursor-pointer whitespace-nowrap"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5 text-[#E7C796]" />
            )}
            <span>Sauvegarder</span>
          </button>

          <button
            type="button"
            onClick={handleRunWorkflow}
            disabled={running}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            <span>{running ? 'Pipeline en cours...' : 'Exécuter le Workflow'}</span>
          </button>
        </div>
      </div>

      {/* Workflow Switcher, + Nouveau Workflow, Tidy Up & Quick Topic Bar */}
      <div className="rounded-xl bg-[#140F12] border border-white/8 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            id="wf-select"
            aria-label="Sélectionner un workflow"
            value={activeWf?.id || ''}
            onChange={(e) => {
              const found = workflows.find((w) => w.id === e.target.value);
              if (found) {
                const foundRun = runs.find((r) => r.workflowId === found.id) || null;
                loadWorkflowGraphIntoCanvas(found, foundRun);
              }
            }}
            className="h-9 max-w-[230px] rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white"
          >
            {workflows.map((wf) => (
              <option key={wf.id} value={wf.id} className="bg-[#140F12]">
                {wf.name} {wf.isActive ? '(ON)' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCreateNewWorkflow}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796]/60 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nouveau workflow</span>
          </button>

          <input
            type="text"
            value={wfName}
            onChange={(e) => setWfName(e.target.value)}
            aria-label="Nom du workflow"
            className="h-9 w-48 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />

          <button
            type="button"
            onClick={handleAutoArrange}
            title="Aligner automatiquement les nœuds"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1418] px-2.5 text-xs text-[#C7B6BF] hover:text-white cursor-pointer whitespace-nowrap"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Réorganiser</span>
          </button>

          {workflows.length > 1 && (
            <button
              type="button"
              onClick={handleDeleteCurrentWorkflow}
              title="Supprimer ce workflow"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#9B8992] hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[240px]">
          <input
            type="text"
            dir="auto"
            value={quickTopic}
            onChange={(e) => setQuickTopic(e.target.value)}
            placeholder="Sujet / Produit à exécuter..."
            className="h-9 flex-1 max-w-sm rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white font-arabic focus:border-[#E11D64] focus:outline-none"
          />
          {statusMessage && <span className="text-xs text-emerald-400">{statusMessage}</span>}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* 3-Column n8n Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: Draggable Node Palette + Topic Queue */}
        <aside className="xl:col-span-3 flex flex-col gap-4">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#E7C796]">
                Nœuds n8n (glisser ou cliquer)
              </h2>
              <button
                type="button"
                onClick={() => openPickerForSource(selectedNodeId)}
                className="text-[11px] font-semibold text-[#E11D64] hover:underline cursor-pointer"
              >
                Catalogue ({NODE_CATALOG.length})
              </button>
            </div>
            <div className="max-h-[290px] overflow-y-auto space-y-1.5 pr-1">
              {NODE_CATALOG.map((item) => {
                const Icon = getNodeIcon(item.kind);
                return (
                  <button
                    key={item.kind}
                    type="button"
                    draggable
                    onDragStart={(e) => onPaletteDragStart(e, item.kind)}
                    onClick={() =>
                      addNodeToCanvas(item.kind, {
                        connectFromId: selectedNodeId,
                      })
                    }
                    className="flex w-full items-center gap-2.5 rounded-lg border border-white/8 bg-[#1B1418] px-3 py-2 text-left transition-colors hover:border-[#E11D64]/60 cursor-grab active:cursor-grabbing"
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                      style={{ backgroundColor: `${item.accent}22`, color: item.accent }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                      <p className="text-[10px] text-[#9B8992] truncate">{item.subtitle}</p>
                    </div>
                    <Plus className="h-3.5 w-3.5 text-[#9B8992] shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Topic Queue for Continuous 100% Autonomous Mode */}
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-4 space-y-3 flex-1">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#E7C796]">File de Sujets (Topic Queue)</h2>
              <span className="text-[11px] font-mono text-[#9B8992] tabular-nums">
                {queue.filter((q) => q.status === 'queued').length} en attente
              </span>
            </div>

            <textarea
              rows={3}
              dir="auto"
              value={queueInput}
              onChange={(e) => setQueueInput(e.target.value)}
              placeholder="Un sujet par ligne pour la production à la chaîne..."
              className="w-full rounded-lg border border-white/10 bg-[#0D0B0E] p-2.5 text-xs text-white font-arabic focus:border-[#E11D64] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddQueueTopics}
              className="w-full h-8 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
            >
              + Ajouter à la file autonome
            </button>

            {queue.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1.5 pt-1">
                {queue.slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-md bg-[#0D0B0E] px-2.5 py-1.5 text-[11px]"
                  >
                    <span dir="auto" className="truncate text-[#E6DCE0] font-arabic">
                      {item.topic}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={
                          item.status === 'done'
                            ? 'text-emerald-400'
                            : item.status === 'processing'
                            ? 'text-sky-400'
                            : item.status === 'error'
                            ? 'text-rose-400'
                            : 'text-[#E7C796]'
                        }
                      >
                        {item.status}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteTopicFromQueueApi(item.id);
                          setQueue((prev) => prev.filter((q) => q.id !== item.id));
                        }}
                        className="text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER: Interactive n8n Canvas with Drop Zone + Floating Add Node Button + Drawer */}
        <div
          ref={canvasWrapperRef}
          onDragOver={onCanvasDragOver}
          onDrop={onCanvasDrop}
          className="xl:col-span-6 h-[580px] rounded-xl border border-white/10 bg-[#09090B] overflow-hidden relative"
        >
          {/* Floating Top-Right n8n '+' Button */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
            <button
              type="button"
              onClick={() => openPickerForSource(selectedNodeId)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white shadow-lg hover:bg-[#C81757] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>+ Nœud</span>
            </button>
          </div>

          {/* Empty Canvas Prompt */}
          {nodes.length === 0 && (
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
              <button
                type="button"
                onClick={() => openPickerForSource(null)}
                className="pointer-events-auto flex flex-col items-center gap-2 rounded-xl border border-dashed border-white/25 bg-[#140F12]/90 px-8 py-6 text-center hover:border-[#E11D64] cursor-pointer"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E11D64]/20 text-[#E11D64]">
                  <Plus className="h-6 w-6" />
                </span>
                <span className="text-sm font-bold text-white">Ajouter le premier nœud</span>
                <span className="text-xs text-[#A896A0]">
                  Cliquez ici ou glissez un nœud depuis la palette de gauche
                </span>
              </button>
            </div>
          )}

          {/* Subtle n8n Canvas Hint Bar */}
          <div className="absolute bottom-3 left-14 z-10 pointer-events-none hidden sm:block text-[11px] text-[#8F7D86]">
            Cliquez sur <strong className="text-[#E7C796]">+</strong> à droite d’un nœud pour enchaîner · Glissez depuis la palette · Touche Suppr sur un câble pour déconnecter
          </div>

          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_e, node) => setSelectedNodeId(node.id)}
            deleteKeyCode={['Backspace', 'Delete']}
            fitView
            className="dark bg-[#09090B]"
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#2B2328" />
            <Controls className="!bg-[#140F12] !border-white/10" />
            <MiniMap
              nodeColor={(n) => getNodeAccent((n.data as CustomNodeData).kind)}
              maskColor="rgba(9,9,11,0.75)"
              className="!bg-[#140F12] !border !border-white/10"
            />
          </ReactFlow>

          {/* Authentic n8n Slide-Over Node Picker Drawer inside the Canvas */}
          {pickerOpen && (
            <div className="absolute inset-y-0 right-0 z-30 w-80 max-w-full border-l border-white/12 bg-[#140F12]/98 backdrop-blur-md p-4 flex flex-col gap-3 shadow-2xl">
              <div className="flex items-start justify-between gap-2 border-b border-white/8 pb-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white">Ajouter un nœud</h3>
                  <p className="text-[11px] text-[#E7C796] truncate">
                    {pickerSourceNode
                      ? `Connecté après : ${pickerSourceNode.data.config.label || pickerSourceNode.data.kind}`
                      : 'Placé librement sur le canevas'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="rounded-md p-1 text-[#A896A0] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8F7D86]" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Rechercher un nœud (Prompt, HTTP, Voix...)"
                  className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] pl-8 pr-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              {/* Category Filter Buttons */}
              <div className="flex flex-wrap gap-1">
                {(['all', 'triggers', 'ai', 'media', 'logic'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPickerCategory(cat)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                      pickerCategory === cat
                        ? 'bg-[#E11D64] text-white'
                        : 'bg-[#1B1418] text-[#A896A0] hover:text-white'
                    }`}
                  >
                    {cat === 'all' ? 'Tous' : CATEGORY_LABELS[cat].split(' ')[0]}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                {filteredCatalog.map((item) => {
                  const Icon = getNodeIcon(item.kind);
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() =>
                        addNodeToCanvas(item.kind, {
                          connectFromId: pickerSourceNodeId,
                        })
                      }
                      className="flex w-full items-center gap-2.5 rounded-lg border border-white/8 bg-[#1B1418] p-2.5 text-left transition-colors hover:border-[#E11D64] cursor-pointer"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${item.accent}22`, color: item.accent }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-white truncate">{item.title}</p>
                        <p className="text-[11px] text-[#A896A0] truncate">{item.subtitle}</p>
                      </div>
                      <Plus className="h-4 w-4 text-[#E7C796] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Node Parameters & Live Input/Output JSON Inspector */}
        <aside className="xl:col-span-3 rounded-xl bg-[#140F12] border border-white/8 p-4 flex flex-col gap-4">
          {selectedNode ? (
            <>
              <div className="flex items-center justify-between border-b border-white/8 pb-3">
                <div>
                  <p className="text-[11px] font-mono text-[#E7C796]">{selectedNode.data.kind}</p>
                  <h3 className="text-sm font-bold text-white">Inspecteur de Nœud</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openPickerForSource(selectedNode.id)}
                    title="Ajouter un nœud après celui-ci"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#E7C796] hover:border-[#E11D64] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNodeById(selectedNode.id)}
                    title="Supprimer ce nœud"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#9B8992] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs overflow-y-auto max-h-[290px] pr-1">
                <div>
                  <label className="block text-[#C7B6BF] mb-1">Nom du nœud</label>
                  <input
                    type="text"
                    value={selectedNode.data.config.label || ''}
                    onChange={(e) => updateSelectedNodeConfig({ label: e.target.value })}
                    className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                  />
                </div>

                {selectedNode.data.kind === 'trigger' && (
                  <>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Mode de déclenchement</label>
                      <select
                        value={selectedNode.data.config.triggerMode || 'topic_queue'}
                        onChange={(e) =>
                          updateSelectedNodeConfig({
                            triggerMode: e.target.value as 'manual' | 'interval' | 'topic_queue',
                          })
                        }
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                      >
                        <option value="topic_queue" className="bg-[#140F12]">
                          File de sujets (Topic Queue)
                        </option>
                        <option value="interval" className="bg-[#140F12]">
                          Planification (toutes les X h)
                        </option>
                        <option value="manual" className="bg-[#140F12]">
                          Manuel uniquement
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Cadence Cron (heures)</label>
                      <input
                        type="number"
                        min={1}
                        max={168}
                        value={intervalHours}
                        onChange={(e) => {
                          const v = Math.max(1, Number(e.target.value) || 6);
                          setIntervalHours(v);
                          updateSelectedNodeConfig({ intervalHours: v });
                        }}
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Sujet par défaut</label>
                      <input
                        type="text"
                        dir="auto"
                        value={selectedNode.data.config.topic || ''}
                        onChange={(e) => updateSelectedNodeConfig({ topic: e.target.value })}
                        placeholder="Optionnel si Topic Queue utilisée"
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white font-arabic"
                      />
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'prompt_ai' && (
                  <>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">
                        Prompt (variables : {'{{topic}}'}, {'{{brand}}'}, {'{{hook}}'})
                      </label>
                      <textarea
                        rows={4}
                        dir="auto"
                        value={selectedNode.data.config.customPrompt || ''}
                        onChange={(e) => updateSelectedNodeConfig({ customPrompt: e.target.value })}
                        className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-2.5 text-white font-arabic"
                      />
                    </div>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Fournisseur Free LLM</label>
                      <select
                        value={selectedNode.data.config.provider || 'auto'}
                        onChange={(e) =>
                          updateSelectedNodeConfig({ provider: e.target.value as FreeProviderId })
                        }
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                      >
                        <option value="auto" className="bg-[#140F12]">Auto Free Fallback</option>
                        <option value="gemini" className="bg-[#140F12]">Google AI Studio Flash</option>
                        <option value="gemini-lite" className="bg-[#140F12]">Google AI Studio Lite</option>
                        <option value="groq" className="bg-[#140F12]">Groq Free</option>
                        <option value="openrouter" className="bg-[#140F12]">OpenRouter :free</option>
                        <option value="huggingface" className="bg-[#140F12]">Hugging Face Free</option>
                        <option value="ollama" className="bg-[#140F12]">Ollama Local</option>
                      </select>
                    </div>
                  </>
                )}

                {(selectedNode.data.kind === 'scripts' ||
                  selectedNode.data.kind === 'shorts' ||
                  selectedNode.data.kind === 'marketing') && (
                  <>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Fournisseur Free LLM</label>
                      <select
                        value={selectedNode.data.config.provider || 'auto'}
                        onChange={(e) =>
                          updateSelectedNodeConfig({ provider: e.target.value as FreeProviderId })
                        }
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                      >
                        <option value="auto" className="bg-[#140F12]">Auto Free Fallback</option>
                        <option value="gemini" className="bg-[#140F12]">Google AI Studio Flash</option>
                        <option value="gemini-lite" className="bg-[#140F12]">Google AI Studio Lite</option>
                        <option value="groq" className="bg-[#140F12]">Groq Free</option>
                        <option value="openrouter" className="bg-[#140F12]">OpenRouter :free</option>
                        <option value="huggingface" className="bg-[#140F12]">Hugging Face Free</option>
                        <option value="ollama" className="bg-[#140F12]">Ollama Local</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Langue</label>
                      <select
                        value={selectedNode.data.config.language || 'french'}
                        onChange={(e) =>
                          updateSelectedNodeConfig({ language: e.target.value as AdLanguage })
                        }
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                      >
                        <option value="french" className="bg-[#140F12]">Français</option>
                        <option value="darija" className="bg-[#140F12]">الدارجة المغربية</option>
                        <option value="bilingual" className="bg-[#140F12]">Darija + FR</option>
                        <option value="english" className="bg-[#140F12]">English</option>
                      </select>
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'voiceover' && (
                  <div>
                    <label className="block text-[#C7B6BF] mb-1">Voix IA Gratuite</label>
                    <select
                      value={selectedNode.data.config.voiceName || 'Kore'}
                      onChange={(e) => updateSelectedNodeConfig({ voiceName: e.target.value })}
                      className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                    >
                      <option value="Kore" className="bg-[#140F12]">Kore (Claire)</option>
                      <option value="Zephyr" className="bg-[#140F12]">Zephyr (Luxe)</option>
                      <option value="Puck" className="bg-[#140F12]">Puck (Dynamique)</option>
                      <option value="Charon" className="bg-[#140F12]">Charon (Posée)</option>
                      <option value="Fenrir" className="bg-[#140F12]">Fenrir (Pub)</option>
                    </select>
                  </div>
                )}

                {selectedNode.data.kind === 'media_loader' && (
                  <div>
                    <label className="block text-[#C7B6BF] mb-1">Sous-dossier source</label>
                    <select
                      value={selectedNode.data.config.sourceFolder || '01_images'}
                      onChange={(e) =>
                        updateSelectedNodeConfig({
                          sourceFolder: e.target.value as WorkspaceFolderKey,
                        })
                      }
                      className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                    >
                      <option value="01_images" className="bg-[#140F12]">01_images (Photos produit)</option>
                      <option value="02_videos" className="bg-[#140F12]">02_videos (Rushs vidéo)</option>
                      <option value="05_audio" className="bg-[#140F12]">05_audio (Musiques / Voix)</option>
                    </select>
                  </div>
                )}

                {selectedNode.data.kind === 'save_folder' && (
                  <>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Dossier de destination</label>
                      <select
                        value={selectedNode.data.config.targetFolder || '06_exports'}
                        onChange={(e) =>
                          updateSelectedNodeConfig({
                            targetFolder: e.target.value as WorkspaceFolderKey,
                          })
                        }
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                      >
                        <option value="03_scripts" className="bg-[#140F12]">03_scripts</option>
                        <option value="04_prompts" className="bg-[#140F12]">04_prompts</option>
                        <option value="06_exports" className="bg-[#140F12]">06_exports</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Nom du fichier</label>
                      <input
                        type="text"
                        value={selectedNode.data.config.fileNameTemplate || ''}
                        onChange={(e) =>
                          updateSelectedNodeConfig({ fileNameTemplate: e.target.value })
                        }
                        placeholder="sortie_{{topic}}.txt"
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                      />
                    </div>
                  </>
                )}

                {selectedNode.data.kind === 'delay' && (
                  <div>
                    <label className="block text-[#C7B6BF] mb-1">Durée de la pause (1 à 30 sec)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={selectedNode.data.config.delaySeconds ?? 2}
                      onChange={(e) =>
                        updateSelectedNodeConfig({
                          delaySeconds: Math.min(30, Math.max(1, Number(e.target.value) || 2)),
                        })
                      }
                      className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white tabular-nums"
                    />
                  </div>
                )}

                {selectedNode.data.kind === 'http_request' && (
                  <>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">Méthode HTTP</label>
                      <select
                        value={selectedNode.data.config.httpMethod || 'POST'}
                        onChange={(e) =>
                          updateSelectedNodeConfig({
                            httpMethod: e.target.value as 'GET' | 'POST',
                          })
                        }
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                      >
                        <option value="POST" className="bg-[#140F12]">POST (JSON)</option>
                        <option value="GET" className="bg-[#140F12]">GET</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#C7B6BF] mb-1">URL API / Webhook</label>
                      <input
                        type="url"
                        value={selectedNode.data.config.httpUrl || ''}
                        onChange={(e) => updateSelectedNodeConfig({ httpUrl: e.target.value })}
                        placeholder="https://hook.eu2.make.com/..."
                        className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                      />
                    </div>
                    {(selectedNode.data.config.httpMethod || 'POST') === 'POST' && (
                      <div>
                        <label className="block text-[#C7B6BF] mb-1">Corps JSON</label>
                        <textarea
                          rows={3}
                          value={selectedNode.data.config.httpBodyTemplate || ''}
                          onChange={(e) =>
                            updateSelectedNodeConfig({ httpBodyTemplate: e.target.value })
                          }
                          className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-2 font-mono text-[11px] text-white"
                        />
                      </div>
                    )}
                  </>
                )}

                {selectedNode.data.kind === 'editor_prep' && (
                  <div>
                    <label className="block text-[#C7B6BF] mb-1">Format vidéo cible</label>
                    <select
                      value={selectedNode.data.config.format || '9:16'}
                      onChange={(e) =>
                        updateSelectedNodeConfig({
                          format: e.target.value as '9:16' | '4:5' | '1:1' | '16:9',
                        })
                      }
                      className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                    >
                      <option value="9:16" className="bg-[#140F12]">9:16 · TikTok / Reels / Shorts</option>
                      <option value="4:5" className="bg-[#140F12]">4:5 · Feed Instagram / Meta</option>
                      <option value="1:1" className="bg-[#140F12]">1:1 · Carré Universel</option>
                      <option value="16:9" className="bg-[#140F12]">16:9 · YouTube Paysage</option>
                    </select>
                  </div>
                )}

                {selectedNode.data.kind === 'publish' && (
                  <div>
                    <label className="block text-[#C7B6BF] mb-1">Webhook externe (optionnel)</label>
                    <input
                      type="url"
                      value={selectedNode.data.config.webhookUrl || ''}
                      onChange={(e) => updateSelectedNodeConfig({ webhookUrl: e.target.value })}
                      placeholder="https://hook.eu2.make.com/..."
                      className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
                    />
                  </div>
                )}
              </div>

              {/* Real Output JSON of last execution */}
              <div className="border-t border-white/8 pt-3 space-y-2 flex-1 min-h-0 flex flex-col">
                <span className="text-[11px] font-semibold text-[#E7C796]">
                  Output JSON réel (dernière exécution)
                </span>
                <pre className="flex-1 max-h-48 overflow-auto rounded-lg bg-[#0D0B0E] border border-white/6 p-2.5 font-mono text-[10px] text-[#D6C6CE]">
                  {selectedNodeLog
                    ? JSON.stringify(
                        selectedNodeLog.error
                          ? { status: selectedNodeLog.status, error: selectedNodeLog.error }
                          : {
                              status: selectedNodeLog.status,
                              durationMs: selectedNodeLog.durationMs,
                              output: selectedNodeLog.output || {},
                            },
                        null,
                        2
                      )
                    : '// Exécutez le workflow pour inspecter la sortie JSON réelle de ce nœud.'}
                </pre>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#9B8992] my-auto text-center">
              Cliquez sur un nœud du canevas pour éditer ses paramètres ou sur + pour ajouter une étape.
            </p>
          )}
        </aside>
      </div>

      {/* Bottom Live Execution Console & Artifact Actions */}
      {latestRun && (
        <section className="rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-3">
            <div>
              <p className="text-xs font-semibold text-white">
                Console d’exécution : <span className="text-[#E7C796]">{latestRun.workflowName}</span>
              </p>
              <p className="text-[11px] text-[#9B8992] tabular-nums">
                Statut :{' '}
                <strong
                  className={
                    latestRun.status === 'success'
                      ? 'text-emerald-400'
                      : latestRun.status === 'running'
                      ? 'text-sky-400'
                      : 'text-rose-400'
                  }
                >
                  {latestRun.status.toUpperCase()}
                </strong>{' '}
                · Durée : {(latestRun.durationMs / 1000).toFixed(1)}s · Déclencheur : {latestRun.triggeredBy}
              </p>
            </div>

            {latestRun.status === 'success' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLoadWorkflowRunToEditor(latestRun, false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#1B1418] px-3.5 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
                >
                  <Film className="h-3.5 w-3.5 text-[#E7C796]" />
                  <span>Ouvrir dans l’Éditeur</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLoadWorkflowRunToEditor(latestRun, true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Charger + Exporter la vidéo</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {latestRun.nodeLogs.map((log) => (
              <div
                key={log.nodeId}
                onClick={() => setSelectedNodeId(log.nodeId)}
                className="rounded-lg border border-white/8 bg-[#0D0B0E] px-3 py-2.5 text-xs cursor-pointer hover:border-white/20"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white truncate">{log.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      log.status === 'success'
                        ? 'text-emerald-400'
                        : log.status === 'running'
                        ? 'text-sky-400'
                        : log.status === 'error'
                        ? 'text-rose-400'
                        : 'text-[#8F7D86]'
                    }`}
                  >
                    {log.status} {log.durationMs > 0 ? `· ${(log.durationMs / 1000).toFixed(1)}s` : ''}
                  </span>
                </div>
                {log.error && <p className="mt-1 text-[11px] text-rose-400 truncate">{log.error}</p>}
              </div>
            ))}
          </div>

          {(latestRun.finalArtifacts?.audioFileUrl || latestRun.finalArtifacts?.exportFileUrl) && (
            <div className="flex flex-wrap items-center gap-4 border-t border-white/8 pt-3 text-xs">
              {latestRun.finalArtifacts.audioFileUrl && (
                <>
                  <span className="text-[#E7C796] font-semibold">Voix-off (05_audio/) :</span>
                  <audio
                    src={latestRun.finalArtifacts.audioFileUrl}
                    controls
                    className="h-8 flex-1 max-w-md"
                  />
                </>
              )}
              {latestRun.finalArtifacts.exportFileUrl && (
                <a
                  href={latestRun.finalArtifacts.exportFileUrl}
                  download
                  className="text-[#E7C796] underline hover:text-white"
                >
                  Télécharger l’export (06_exports/)
                </a>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export function N8nWorkflowStudio(props: N8nWorkflowStudioProps) {
  return (
    <ReactFlowProvider>
      <N8nWorkflowStudioInner {...props} />
    </ReactFlowProvider>
  );
}
