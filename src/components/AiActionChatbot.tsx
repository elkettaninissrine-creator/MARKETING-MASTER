import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  Film,
  FolderKanban,
  Headphones,
  Loader2,
  Megaphone,
  Mic,
  MicOff,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {
  AgentRoleId,
  ChatClientDirectives,
  executeAiChatCommand,
  ExecutedActionResult,
  FreeProviderId,
  GuidanceStep,
} from '../services/studioApi';
import { CampaignProject } from '../types/campaign';

interface AiActionChatbotProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  onApplyDirectives: (directives: ChatClientDirectives) => void;
  /** 'floating' = bottom-right launcher + drawer; 'embedded' = full executive command center */
  variant?: 'floating' | 'embedded';
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: ExecutedActionResult[];
  guidanceSteps?: GuidanceStep[];
  meta?: string;
}

const CHAT_HISTORY_KEY = 'heydern_agent_chat_v1';
const LEGACY_CHAT_HISTORY_KEY = 'boss4life_v35_agent_chat_v1';

const AGENT_PERSONAS: Array<{
  id: AgentRoleId;
  shortLabel: string;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'ceo',
    shortLabel: 'CEO Master',
    title: 'Directeur Général & Orchestrateur Tout-en-Un',
    desc: 'Chaîne jusqu’à 12 actions : vidéos, voix, 10 réseaux, n8n & 12 dossiers',
    icon: Briefcase,
  },
  {
    id: 'video_director',
    shortLabel: 'Réalisateur Vidéo',
    title: 'Usine Vidéo Illimitée & Montage Pro',
    desc: 'Génère des lots illimités, durées libres & ouvre Éditeur / Éditeur Pro',
    icon: Film,
  },
  {
    id: 'copywriter',
    shortLabel: 'Copywriter Pub',
    title: 'Directeur Créatif & Scripts Viraux',
    desc: 'Hooks 0-3s, scripts FR/Darija/EN/AR & packs marketing conversion',
    icon: PenTool,
  },
  {
    id: 'voice_producer',
    shortLabel: 'Studio Voix',
    title: 'Producteur Voix-Off & Clonage ElevenLabs',
    desc: 'Synthèse ElevenLabs (ukQHnED2bxj4q088aPco) & Google AI Studio Free',
    icon: Mic,
  },
  {
    id: 'media_buyer',
    shortLabel: 'Media Buyer 10R',
    title: 'Stratège & Publieur 10 Réseaux Sociaux',
    desc: 'Auto-planifie Reels, Stories, Shorts, Pubs & posts sur les 10 réseaux',
    icon: Megaphone,
  },
  {
    id: 'file_architect',
    shortLabel: 'Architecte Dossiers',
    title: 'Gestionnaire des 12 Dossiers & Projets',
    desc: 'Organise, sauvegarde projets, templates & synchronise les workflows',
    icon: FolderKanban,
  },
];

const EXECUTIVE_MISSIONS: Array<{
  title: string;
  subtitle: string;
  role: AgentRoleId;
  command: string;
}> = [
  {
    title: 'Usine Vidéo Illimitée (Lot Auto)',
    subtitle: 'Génère 4 vidéos différentes + voix-off + file d’export auto',
    role: 'video_director',
    command:
      'Lance l’Usine Vidéo Illimitée : génère 4 variations vidéo publicitaires pour mon produit, crée la voix-off et mets les 4 vidéos dans la file d’export automatique.',
  },
  {
    title: 'Campagne Complète + Voix Clonée',
    subtitle: '5 Scripts + Voix ElevenLabs/IA + Chargement Éditeur',
    role: 'ceo',
    command:
      'Génère 5 scripts publicitaires pour mon produit, crée la voix-off avec ma voix clonée (ou voix IA) et charge tout dans l’Éditeur Vidéo.',
  },
  {
    title: 'Auto-Plan 10 Réseaux (Reels/Stories/Pubs)',
    subtitle: 'Planifie automatiquement les 10 plateformes avec formats adaptés',
    role: 'media_buyer',
    command:
      'Lance l’Auto-Planification intelligente sur les 10 réseaux sociaux (Facebook Reels/Story/Pub, Instagram, TikTok, YouTube Shorts, WhatsApp, Snapchat, LinkedIn, X, Pinterest, Telegram) pour ma campagne.',
  },
  {
    title: 'Pipeline Autopilote n8n + Sync Dossiers',
    subtitle: 'Crée & lance un workflow nodal + archive dans 07_workflows',
    role: 'ceo',
    command:
      'Crée un workflow n8n complet (Trigger, 5 Scripts, Voix-Off, Pack Multi-Plateformes, Export), exécute-le maintenant et synchronise les workflows dans 07_workflows.',
  },
  {
    title: 'Sauver Projet & Organiser 12 Dossiers',
    subtitle: 'Snapshot 08_projets + Audit complet LLM, Voix & 12 Dossiers',
    role: 'file_architect',
    command:
      'Sauvegarde mon projet actuel dans 08_projets, vérifie et organise les 12 dossiers de HEYDERN, puis fais un audit complet de mes LLM, voix et réseaux.',
  },
];

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function speakTextAloud(text: string, lang: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 420));
    utter.lang = lang === 'english' ? 'en-US' : 'fr-FR';
    utter.rate = 1.04;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech synthesis restrictions
  }
}

function getDefaultWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome-exec',
    role: 'assistant',
    content:
      'Bienvenue dans HEYDERN ! Choisissez un agent spécialiste ci-dessus ou parlez directement au CEO Master : 21 outils live, jusqu’à 12 actions chaînées, Usine Vidéo Illimitée, Voix ElevenLabs/IA, 10 réseaux sociaux et gestion complète de vos 12 dossiers.',
    guidanceSteps: [
      {
        label: 'Lancer l’Usine Vidéo Illimitée',
        description: 'Génère un lot de vidéos publicitaires + voix-off et démarre l’export en chaîne.',
        command:
          'Génère un lot de 3 vidéos publicitaires différentes avec voix-off et mets-les dans la file d’export automatique.',
      },
      {
        label: 'Audit 12 Dossiers, LLM & 10 Réseaux',
        description: 'Vérifie vos 15 moteurs LLM, voix ElevenLabs, 10 réseaux et 12 dossiers.',
        command:
          'Vérifie mes 12 dossiers, mes 15 moteurs LLM, mes voix clonées et mes 10 réseaux sociaux, puis guide-moi.',
      },
    ],
  };
}

function loadSavedMessages(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_HISTORY_KEY) || localStorage.getItem(LEGACY_CHAT_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChatMessage[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.slice(-30);
      }
    }
  } catch {
    // ignore storage errors
  }
  return [getDefaultWelcomeMessage()];
}

export function AiActionChatbot({
  project,
  selectedProvider,
  onApplyDirectives,
  variant = 'floating',
  externalOpen,
  onExternalOpenChange,
}: AiActionChatbotProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onExternalOpenChange?.(next);
  };

  const [agentRole, setAgentRole] = useState<AgentRoleId>('ceo');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceReplyOn, setVoiceReplyOn] = useState(false);
  const [voiceConversationActive, setVoiceConversationActive] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(loadSavedMessages);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const activePersona = AGENT_PERSONAS.find((p) => p.id === agentRole) || AGENT_PERSONAS[0];

  const handleResetChat = () => {
    const fresh = [getDefaultWelcomeMessage()];
    setMessages(fresh);
    try {
      localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setAttachedFiles((prev) => [...prev, ...newFiles]);
      setMessages((prev) => [
        ...prev,
        {
          id: `att-${Date.now()}`,
          role: 'assistant',
          content: `📎 Fichier(s) joint(s) avec succès : ${newFiles.map((f) => f.name).join(', ')}. Ils seront analysés par ${activePersona.shortLabel} lors de votre prochaine instruction.`,
        },
      ]);
    }
    if (e.target) e.target.value = '';
  };

  const handleToggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'La dictée vocale n’est pas disponible sur ce navigateur — saisissez directement votre instruction ci-dessous.',
        },
      ]);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = project.language === 'english' ? 'en-US' : 'fr-FR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setInput(transcript.trim());
        void handleSend(transcript.trim());
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleToggleVoiceConversation = () => {
    const next = !voiceConversationActive;
    setVoiceConversationActive(next);
    if (next) {
      speakTextAloud(
        `Mode conversation vocale activé avec ${activePersona.shortLabel}. Je suis à votre écoute, parlez ou dictez votre instruction.`,
        project.language
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `voice-conv-${Date.now()}`,
          role: 'assistant',
          content: `🎧 Mode Conversation Vocale Live activé. Le Super-Agent vous écoute et vous répondra vocalement à chaque message.`,
        },
      ]);
      setVoiceReplyOn(true);
      handleToggleVoiceInput();
    } else {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `voice-conv-off-${Date.now()}`,
          role: 'assistant',
          content: `🎧 Mode Conversation Vocale Live désactivé.`,
        },
      ]);
    }
  };

  const handleGuidanceClick = (stepItem: GuidanceStep) => {
    if (stepItem.command) {
      void handleSend(stepItem.command);
    } else if (stepItem.navigateTo) {
      onApplyDirectives({ navigateTo: stepItem.navigateTo });
    }
  };

  const handleSend = async (overrideText?: string, overrideRole?: AgentRoleId) => {
    let text = (overrideText ?? input).trim();
    if (!text && attachedFiles.length === 0 && !overrideText) return;

    if (attachedFiles.length > 0) {
      const fileNames = attachedFiles.map((f) => f.name).join(', ');
      text = `[Fichiers attachés : ${fileNames}] ${text}`;
      setAttachedFiles([]);
    }

    const effectiveRole = overrideRole || agentRole;
    if (overrideRole) setAgentRole(overrideRole);

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setSending(true);

    try {
      const history = messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));
      const res = await executeAiChatCommand({
        message: text,
        history,
        preferredProvider: selectedProvider,
        agentRole: effectiveRole,
        activeProject: {
          name: project.name,
          format: project.format,
          language: project.language,
          brief: {
            ...project.brief,
            ...(project.businessProfile
              ? {
                  businessCategory: project.businessProfile.title,
                  businessObjective: project.businessProfile.objective,
                  marketingTone: project.businessProfile.marketingTone,
                  copilotDirective: project.businessProfile.copilotDirective,
                }
              : {}),
          },
          script: { ...project.script },
        },
      });

      const resolvedPersona =
        AGENT_PERSONAS.find((p) => p.id === (res.agentRole || effectiveRole)) || activePersona;
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        actions: res.executedActions,
        guidanceSteps: res.guidanceSteps,
        meta: `${resolvedPersona.shortLabel} · ${res.meta.providerName} · ${res.meta.latencyMs} ms`,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (voiceReplyOn || voiceConversationActive) {
        speakTextAloud(res.reply, project.language);
      }

      if (res.clientDirectives && Object.keys(res.clientDirectives).length > 0) {
        onApplyDirectives(res.clientDirectives);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? `Erreur d’exécution : ${err.message}`
              : 'Impossible d’exécuter cette mission pour le moment.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const renderMessageBlock = (m: ChatMessage) => (
    <div
      key={m.id}
      className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
    >
      <div
        dir="auto"
        className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed font-arabic ${
          m.role === 'user'
            ? 'bg-[#E11D64] text-white'
            : 'bg-[#1D161A] border border-white/8 text-[#F2EAEE]'
        }`}
      >
        {m.content}
      </div>

      {m.actions && m.actions.length > 0 && (
        <div className="mt-1.5 w-[92%] space-y-1">
          {m.actions.map((act, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-lg border border-white/8 bg-[#0D0B0E] px-2.5 py-2 text-[11px]"
            >
              {act.status === 'success' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="font-mono text-[10px] text-[#E7C796]">{act.action}</p>
                <p className="text-[#D6C6CE]">{act.summary}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {m.guidanceSteps && m.guidanceSteps.length > 0 && (
        <div className="mt-2 w-[92%] space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#E7C796]">
            <Compass className="h-3 w-3" />
            <span>Direction & prochaines étapes :</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {m.guidanceSteps.map((stepItem, idx) => (
              <button
                key={idx}
                type="button"
                disabled={sending}
                onClick={() => handleGuidanceClick(stepItem)}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#E7C796]/25 bg-[#120D10] px-2.5 py-2 text-left transition-colors hover:border-[#E11D64] hover:bg-[#1B1418] cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-white truncate">{stepItem.label}</p>
                  <p className="text-[10px] text-[#9B8992] line-clamp-2">{stepItem.description}</p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#E7C796] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {m.meta && (
        <span className="mt-1 text-[10px] text-[#8F7D86] tabular-nums">{m.meta}</span>
      )}
    </div>
  );

  // EMBEDDED FULL-WIDTH EXECUTIVE COMMAND CENTER
  if (variant === 'embedded') {
    return (
      <div className="space-y-4">
        {/* 6 Specialist Agent Persona Selector Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {AGENT_PERSONAS.map((persona) => {
            const Icon = persona.icon;
            const active = agentRole === persona.id;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => setAgentRole(persona.id)}
                className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                    : 'border-white/8 bg-[#140F12] text-[#B7A6AF] hover:border-white/25 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#E7C796]' : 'text-[#9B8992]'}`} />
                  <span className="text-xs font-bold truncate">{persona.shortLabel}</span>
                </div>
                <p className="mt-1 text-[10px] text-[#9B8992] line-clamp-2 leading-snug">
                  {persona.desc}
                </p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 1-Click Executive Missions */}
          <div className="lg:col-span-5 space-y-3">
            <div>
              <p className="text-xs font-medium text-[#E7C796] mb-1">
                HEYDERN · Suite Multi-Agents (21 Outils Live)
              </p>
              <h2 className="text-xl font-bold text-white">{activePersona.title}</h2>
              <p className="text-xs text-[#A896A0] mt-1">
                Parlez ou cliquez une mission : vos 6 agents spécialistes enchaînent jusqu’à 12 actions (vidéos illimitées, voix ElevenLabs/IA, 10 réseaux, n8n et 12 dossiers).
              </p>
            </div>

            <div className="space-y-2">
              {EXECUTIVE_MISSIONS.map((m) => (
                <button
                  key={m.title}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSend(m.command, m.role)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#140F12] p-3.5 text-left transition-colors hover:border-[#E11D64] disabled:opacity-60 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">{m.title}</p>
                    <p className="text-[11px] text-[#9B8992] mt-0.5">{m.subtitle}</p>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E11D64]/20 text-[#E11D64]">
                    <Play className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Live Executive Console & Voice/Text Prompt */}
          <div className="lg:col-span-7 flex h-[500px] flex-col rounded-xl border border-white/10 bg-[#140F12] overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/8 bg-[#0D0B0E] px-4 py-3">
              <div className="flex items-center gap-2 min-w-0">
                <Briefcase className="h-4 w-4 text-[#E7C796] shrink-0" />
                <span className="text-xs font-bold text-white truncate">
                  Agent actif : {activePersona.shortLabel}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Nouvelle session de conversation"
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-white/10 bg-[#140F12] px-2 text-[11px] text-[#9B8992] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span className="hidden sm:inline">Vider</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !voiceReplyOn;
                    setVoiceReplyOn(next);
                    if (!next && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      window.speechSynthesis.cancel();
                    }
                  }}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold cursor-pointer ${
                    voiceReplyOn
                      ? 'border-[#E7C796]/60 bg-[#E7C796]/15 text-[#E7C796]'
                      : 'border-white/10 bg-[#140F12] text-[#9B8992] hover:text-white'
                  }`}
                  title="Activer ou couper la réponse vocale de l’agent"
                >
                  {voiceReplyOn ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  <span>{voiceReplyOn ? 'Voix ON' : 'Voix OFF'}</span>
                </button>
                <span className="text-[11px] text-emerald-400 font-semibold whitespace-nowrap">
                  21 Outils Live
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => renderMessageBlock(m))}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-[#E7C796]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{activePersona.shortLabel} exécute vos actions en chaîne...</span>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {attachedFiles.length > 0 && (
              <div className="flex items-center gap-2 bg-[#1B1418] px-3 py-1.5 border-t border-white/10 text-[11px] text-[#E7C796]">
                <span>📎 Fichiers joints ({attachedFiles.length}):</span>
                <span className="truncate flex-1">{attachedFiles.map((f) => f.name).join(', ')}</span>
                <button
                  type="button"
                  onClick={() => setAttachedFiles([])}
                  className="text-rose-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="m-3 flex flex-col rounded-2xl border border-white/15 bg-[#171216] p-2.5 shadow-xl transition-all focus-within:border-[#E11D64]"
            >
              <div className="flex items-center justify-between border-b border-white/8 pb-2 mb-1.5 px-1 text-[11px] text-[#A896A0]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-bold text-[#E7C796] truncate">CEO Master ➔</span>
                  <select
                    value={agentRole}
                    onChange={(e) => setAgentRole(e.target.value as AgentRoleId)}
                    className="rounded bg-[#120D10] border border-white/10 px-1.5 py-0.5 text-[11px] text-white focus:outline-none focus:border-[#E11D64] cursor-pointer truncate max-w-[160px]"
                  >
                    {AGENT_PERSONAS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-[10px] text-emerald-400 font-mono whitespace-nowrap">
                  {selectedProvider || 'Default'}
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileAttach}
              />
              <textarea
                dir="auto"
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  listening ? 'Je vous écoute...' : 'Make changes, add new features, ask for anything...'
                }
                className="w-full resize-none border-0 bg-transparent px-2.5 py-1.5 text-xs sm:text-sm text-white font-arabic placeholder:text-[#8F7D86] focus:outline-none"
              />
              <div className="flex items-center justify-between border-t border-white/8 pt-2 mt-1 px-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Ajouter des fichiers (+)"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-white hover:bg-white/15 cursor-pointer transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleVoiceConversation}
                    title="Mode Conversation Vocale Live"
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      voiceConversationActive
                        ? 'bg-emerald-600 text-white animate-pulse'
                        : 'bg-white/8 text-emerald-400 hover:bg-white/15'
                    }`}
                  >
                    <Headphones className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleVoiceInput}
                    title="Dictée vocale (Micro)"
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      listening
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-white/8 text-[#E7C796] hover:bg-white/15'
                    }`}
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-[#9B8992] px-2 py-1 rounded-md bg-white/5 border border-white/8">
                    {selectedProvider || 'Default'}
                  </span>
                  <button
                    type="submit"
                    disabled={sending || (!input.trim() && attachedFiles.length === 0)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-black hover:bg-[#E7C796] disabled:opacity-30 disabled:hover:bg-white cursor-pointer transition-colors"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // FLOATING GLOBAL EXECUTIVE AGENT LAUNCHER & DRAWER
  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2.5 rounded-xl bg-[#E11D64] px-4 text-xs sm:text-sm font-bold text-white shadow-[0_12px_32px_rgba(225,29,100,0.45)] transition-transform hover:scale-[1.02] hover:bg-[#C81757] cursor-pointer"
        >
          <Bot className="h-5 w-5" />
          <span>Multi-Agents HEYDERN</span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-4 right-4 z-50 flex h-[640px] max-h-[88vh] w-[450px] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-white/14 bg-[#140F12] shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0D0B0E] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E11D64]/20 text-[#E11D64]">
                <Briefcase className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white leading-tight truncate">
                  HEYDERN Multi-Agents Studio
                </h3>
                <p className="text-[11px] text-[#E7C796] truncate">
                  {activePersona.shortLabel} · 21 outils live
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                className="rounded-lg p-1.5 text-[#8F7D86] hover:text-white cursor-pointer"
                title="Réinitialiser la discussion"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setVoiceReplyOn((v) => !v)}
                className={`rounded-lg p-1.5 cursor-pointer ${
                  voiceReplyOn ? 'text-[#E7C796]' : 'text-[#8F7D86] hover:text-white'
                }`}
                title="Activer / couper la réponse vocale"
              >
                {voiceReplyOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[#A896A0] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Compact Persona Switcher in Floating Drawer */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-white/8 bg-[#120D10] px-3 py-2">
            {AGENT_PERSONAS.map((persona) => {
              const active = agentRole === persona.id;
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => setAgentRole(persona.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#E11D64] text-white'
                      : 'bg-[#1B1418] text-[#B7A6AF] hover:text-white'
                  }`}
                >
                  {persona.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m) => renderMessageBlock(m))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-[#E7C796]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{activePersona.shortLabel} exécute vos actions...</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {messages.length <= 2 && (
            <div className="border-t border-white/8 bg-[#120D10] px-3 py-2 grid grid-cols-2 gap-1.5">
              {EXECUTIVE_MISSIONS.slice(0, 4).map((m) => (
                <button
                  key={m.title}
                  type="button"
                  onClick={() => void handleSend(m.command, m.role)}
                  disabled={sending}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#1B1418] px-2.5 py-1.5 text-[11px] font-medium text-[#E6DCE0] hover:border-[#E11D64] hover:text-white cursor-pointer text-left truncate"
                >
                  <Sparkles className="h-3 w-3 text-[#E7C796] shrink-0" />
                  <span className="truncate">{m.title}</span>
                </button>
              ))}
            </div>
          )}

          {attachedFiles.length > 0 && (
            <div className="flex items-center gap-2 bg-[#1B1418] px-3 py-1.5 border-t border-white/10 text-[11px] text-[#E7C796]">
              <span>📎 Fichiers joints ({attachedFiles.length}):</span>
              <span className="truncate flex-1">{attachedFiles.map((f) => f.name).join(', ')}</span>
              <button
                type="button"
                onClick={() => setAttachedFiles([])}
                className="text-rose-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="m-3 flex flex-col rounded-2xl border border-white/15 bg-[#171216] p-2.5 shadow-xl transition-all focus-within:border-[#E11D64]"
          >
            <div className="flex items-center justify-between border-b border-white/8 pb-2 mb-1.5 px-1 text-[11px] text-[#A896A0]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-bold text-[#E7C796] truncate">CEO Master ➔</span>
                <select
                  value={agentRole}
                  onChange={(e) => setAgentRole(e.target.value as AgentRoleId)}
                  className="rounded bg-[#120D10] border border-white/10 px-1.5 py-0.5 text-[11px] text-white focus:outline-none focus:border-[#E11D64] cursor-pointer truncate max-w-[160px]"
                >
                  {AGENT_PERSONAS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-[10px] text-emerald-400 font-mono whitespace-nowrap">
                {selectedProvider || 'Default'}
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileAttach}
            />
            <textarea
              dir="auto"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening ? 'Je vous écoute...' : 'Make changes, add new features, ask for anything...'
              }
              className="w-full resize-none border-0 bg-transparent px-2.5 py-1.5 text-xs sm:text-sm text-white font-arabic placeholder:text-[#8F7D86] focus:outline-none"
            />
            <div className="flex items-center justify-between border-t border-white/8 pt-2 mt-1 px-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Ajouter des fichiers (+)"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-white hover:bg-white/15 cursor-pointer transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleVoiceConversation}
                  title="Mode Conversation Vocale Live"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    voiceConversationActive
                      ? 'bg-emerald-600 text-white animate-pulse'
                      : 'bg-white/8 text-emerald-400 hover:bg-white/15'
                  }`}
                >
                  <Headphones className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleVoiceInput}
                  title="Dictée vocale (Micro)"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    listening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-white/8 text-[#E7C796] hover:bg-white/15'
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-[#9B8992] px-2 py-1 rounded-md bg-white/5 border border-white/8">
                  {selectedProvider || 'Default'}
                </span>
                <button
                  type="submit"
                  disabled={sending || (!input.trim() && attachedFiles.length === 0)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-black hover:bg-[#E7C796] disabled:opacity-30 disabled:hover:bg-white cursor-pointer transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

