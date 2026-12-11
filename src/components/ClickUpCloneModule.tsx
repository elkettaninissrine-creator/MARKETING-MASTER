import React, { useEffect, useState } from 'react';
import {
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  LayoutList,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  aiExecuteClickUpTaskApi,
  ClickUpSpace,
  ClickUpTask,
  createClickUpSpaceApi,
  createClickUpTaskApi,
  deleteClickUpTaskApi,
  fetchClickUpStateApi,
  HrMember,
  updateClickUpTaskApi,
} from '../services/studioApi';

const AI_AGENT_ROSTER: Array<{ id: string; name: string; specialty: string }> = [
  { id: 'agent_ceo', name: 'Agent CEO Master', specialty: 'Stratégie & Décisions' },
  { id: 'agent_callcenter', name: 'Agent IA Call Center', specialty: 'Confirmation COD & Relances' },
  { id: 'agent_copywriter', name: 'Agent Copywriter Pub', specialty: 'Scripts & Angles Marketing' },
  { id: 'agent_media_buyer', name: 'Agent Media Buyer ROI', specialty: 'Campagnes Meta/TikTok Ads' },
  { id: 'agent_automator', name: 'Agent Automator n8n', specialty: 'Workflows & Webhooks' },
  { id: 'agent_dev', name: 'Agent Senior Developer', specialty: 'Code, Landing Pages & APIs' },
];

const STATUS_COLUMNS: Array<{ id: ClickUpTask['status']; label: string; color: string }> = [
  { id: 'todo', label: 'À Faire (To Do)', color: 'border-white/15 text-[#B7A6AF]' },
  { id: 'in_progress', label: 'En Cours', color: 'border-sky-500/40 text-sky-300' },
  { id: 'review', label: 'En Revue / QA', color: 'border-amber-500/40 text-amber-300' },
  { id: 'done', label: 'Terminé', color: 'border-emerald-500/40 text-emerald-300' },
];

function formatDuration(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = sec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ClickUpCloneModule() {
  const [spaces, setSpaces] = useState<ClickUpSpace[]>([]);
  const [tasks, setTasks] = useState<ClickUpTask[]>([]);
  const [hrMembers, setHrMembers] = useState<HrMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSpaceId, setActiveSpaceId] = useState<string>('ALL');
  const [activeView, setActiveView] = useState<'list' | 'board' | 'calendar' | 'workload'>('board');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [executingTaskId, setExecutingTaskId] = useState<string | null>(null);
  const [activeTimerTaskId, setActiveTimerTaskId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // New task form
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPriority, setNewPriority] = useState<ClickUpTask['priority']>('high');
  const [newAssigneeKey, setNewAssigneeKey] = useState<string>('ai_agent:agent_callcenter');
  const [newDueDate, setNewDueDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  // New space form
  const [newSpaceName, setNewSpaceName] = useState('');
  const [subtaskInput, setSubtaskInput] = useState('');

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const res = await fetchClickUpStateApi();
      setSpaces(res.spaces || []);
      setTasks(res.tasks || []);
      setHrMembers(res.hrMembers || []);
      if (!selectedTaskId && res.tasks?.length > 0) {
        setSelectedTaskId(res.tasks[0].id);
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur chargement ClickUp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live stopwatch timer for activeTimerTaskId
  useEffect(() => {
    if (!activeTimerTaskId) return;
    const interval = window.setInterval(() => {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === activeTimerTaskId ? { ...t, trackedSeconds: (t.trackedSeconds || 0) + 1 } : t
        )
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeTimerTaskId]);

  const resolveAssigneeFromKey = (key: string): {
    assigneeType: 'human' | 'ai_agent';
    assigneeId: string;
    assigneeName: string;
  } => {
    const [type, id] = key.split(':');
    if (type === 'human') {
      const found = hrMembers.find((m) => m.id === id);
      return {
        assigneeType: 'human',
        assigneeId: id,
        assigneeName: found ? `${found.fullName} (${found.role})` : 'Membre RH',
      };
    }
    const agent = AI_AGENT_ROSTER.find((a) => a.id === id) || AI_AGENT_ROSTER[0];
    return {
      assigneeType: 'ai_agent',
      assigneeId: agent.id,
      assigneeName: agent.name,
    };
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const targetSpace =
      spaces.find((s) => s.id === activeSpaceId) || spaces[0] || {
        id: 'space_ecom',
        lists: ['Général'],
      };
    const assignee = resolveAssigneeFromKey(newAssigneeKey);
    try {
      const res = await createClickUpTaskApi({
        spaceId: targetSpace.id,
        listName: targetSpace.lists[0] || 'Général',
        title: newTitle.trim(),
        description: newDescription.trim(),
        priority: newPriority,
        status: 'todo',
        dueDate: newDueDate,
        ...assignee,
      });
      setTasks(res.tasks);
      setSelectedTaskId(res.task.id);
      setNewTitle('');
      setNewDescription('');
      setNotice(`Tâche "${res.task.title}" créée et assignée à ${res.task.assigneeName}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur création tâche.');
    }
  };

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpaceName.trim()) return;
    try {
      const res = await createClickUpSpaceApi({
        name: newSpaceName.trim(),
        color: '#E11D64',
        lists: ['Sprint Actif', 'Backlog'],
      });
      setSpaces(res.spaces);
      setActiveSpaceId(res.space.id);
      setNewSpaceName('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur création Space.');
    }
  };

  const handlePatchTask = async (id: string, patch: Partial<ClickUpTask>) => {
    try {
      const res = await updateClickUpTaskApi(id, patch);
      setTasks(res.tasks);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur modification tâche.');
    }
  };

  const handleAiExecuteTask = async (taskId: string) => {
    setExecutingTaskId(taskId);
    setNotice(null);
    try {
      const res = await aiExecuteClickUpTaskApi(taskId);
      setTasks(res.tasks);
      setSelectedTaskId(taskId);
      setNotice(`Agent IA a exécuté et livré la tâche "${res.task.title}".`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erreur exécution IA.');
    } finally {
      setExecutingTaskId(null);
    }
  };

  const handleToggleTimer = async (task: ClickUpTask) => {
    if (activeTimerTaskId === task.id) {
      setActiveTimerTaskId(null);
      await handlePatchTask(task.id, { trackedSeconds: task.trackedSeconds });
    } else {
      setActiveTimerTaskId(task.id);
    }
  };

  const filteredTasks =
    activeSpaceId === 'ALL' ? tasks : tasks.filter((t) => t.spaceId === activeSpaceId);
  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || filteredTasks[0] || null;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E7C796]">
              HEYDERN ClickUp Clone · Gestion de Projets Hybride (Humains RH + Agents IA)
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white">
              ClickUp Projets, Kanban, Time-Tracker & Exécution IA
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#B7A6AF]">
              Organisez vos Spaces, Listes, sous-tâches et chronomètres. Assignez chaque mission soit à un collaborateur RH (Confirmatrice, Manager, Monteur) soit à un Agent IA qui l’exécute à votre place.
            </p>
          </div>

          {/* View Switcher */}
          <div className="inline-flex rounded-lg border border-white/10 bg-[#0D0B0E] p-1">
            {[
              { id: 'board', label: 'Kanban Board', icon: FolderKanban },
              { id: 'list', label: 'Vue Liste', icon: LayoutList },
              { id: 'calendar', label: 'Calendrier', icon: Calendar },
              { id: 'workload', label: 'Charge RH & IA', icon: Users },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveView(v.id as typeof activeView)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeView === v.id
                      ? 'bg-[#E11D64] text-white'
                      : 'text-[#A896A0] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{v.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {notice && (
          <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-3.5 py-2 text-xs text-emerald-300">
            {notice}
          </div>
        )}
      </div>

      {/* Main Layout: Sidebar Spaces + Main View + Task Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Spaces Sidebar */}
        <div className="lg:col-span-3 rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
            Spaces & Départements
          </h2>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setActiveSpaceId('ALL')}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
                activeSpaceId === 'ALL'
                  ? 'bg-[#E11D64] text-white'
                  : 'bg-[#0D0B0E] text-[#B7A6AF] hover:text-white'
              }`}
            >
              <span>Tous les Spaces</span>
              <span className="tabular-nums">{tasks.length}</span>
            </button>

            {spaces.map((sp) => {
              const count = tasks.filter((t) => t.spaceId === sp.id).length;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setActiveSpaceId(sp.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer ${
                    activeSpaceId === sp.id
                      ? 'bg-[#E11D64] text-white'
                      : 'bg-[#0D0B0E] text-[#B7A6AF] hover:text-white'
                  }`}
                >
                  <span className="truncate">{sp.name}</span>
                  <span className="tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleCreateSpace} className="pt-2 border-t border-white/8 space-y-2">
            <label className="block text-[11px] text-[#9B8992]">Nouveau Space ClickUp</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newSpaceName}
                onChange={(e) => setNewSpaceName(e.target.value)}
                placeholder="Ex: Lancement Produit..."
                className="h-8 flex-1 rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-8 items-center justify-center rounded-lg bg-[#E11D64] px-2.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          {/* Quick Create Task Form */}
          <form onSubmit={handleCreateTask} className="pt-3 border-t border-white/8 space-y-2.5">
            <p className="text-xs font-bold text-white">Créer une Tâche Hybride</p>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Titre de la tâche..."
              className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
            <textarea
              rows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Instructions pour l'employé RH ou l'Agent IA..."
              className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as ClickUpTask['priority'])}
                className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
              >
                <option value="urgent">Urgent</option>
                <option value="high">Haute</option>
                <option value="normal">Normale</option>
                <option value="low">Basse</option>
              </select>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-[#9B8992] mb-1">
                Assigner à (Employé RH ou Agent IA)
              </label>
              <select
                value={newAssigneeKey}
                onChange={(e) => setNewAssigneeKey(e.target.value)}
                className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
              >
                <optgroup label="Agents IA Autonomes HEYDERN">
                  {AI_AGENT_ROSTER.map((a) => (
                    <option key={a.id} value={`ai_agent:${a.id}`}>
                      🤖 {a.name} ({a.specialty})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Équipe Humaine RH">
                  {hrMembers.map((m) => (
                    <option key={m.id} value={`human:${m.id}`}>
                      👤 {m.fullName} ({m.role})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ajouter la tâche</span>
            </button>
          </form>
        </div>

        {/* Center Board / List / Calendar / Workload */}
        <div className="lg:col-span-6 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-xs text-[#A896A0] gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-[#E11D64]" />
              <span>Chargement du workspace ClickUp...</span>
            </div>
          ) : activeView === 'board' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {STATUS_COLUMNS.map((col) => {
                const colTasks = filteredTasks.filter((t) => t.status === col.id);
                return (
                  <div
                    key={col.id}
                    className="rounded-xl border border-white/10 bg-[#140F12] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-white/8 pb-2">
                      <span className={`text-xs font-bold ${col.color}`}>{col.label}</span>
                      <span className="text-xs font-mono text-[#9B8992] tabular-nums">
                        {colTasks.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {colTasks.map((t) => {
                        const isSelected = selectedTask?.id === t.id;
                        const isRunningTimer = activeTimerTaskId === t.id;
                        return (
                          <div
                            key={t.id}
                            onClick={() => setSelectedTaskId(t.id)}
                            className={`rounded-lg border p-3 transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[#E11D64] bg-[#1B1317]'
                                : 'border-white/8 bg-[#0D0B0E] hover:border-white/20'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold text-white leading-snug">{t.title}</p>
                              <span className="text-[10px] font-semibold uppercase text-[#E7C796] shrink-0">
                                {t.priority}
                              </span>
                            </div>

                            <p className="mt-1 text-[11px] text-[#9B8992] flex items-center gap-1.5">
                              {t.assigneeType === 'ai_agent' ? (
                                <Bot className="h-3 w-3 text-[#E11D64]" />
                              ) : (
                                <User className="h-3 w-3 text-emerald-400" />
                              )}
                              <span className="truncate">{t.assigneeName}</span>
                              <span>·</span>
                              <span className="tabular-nums">{t.dueDate}</span>
                            </p>

                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/6">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleToggleTimer(t);
                                }}
                                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-mono tabular-nums cursor-pointer ${
                                  isRunningTimer
                                    ? 'bg-[#E11D64] text-white'
                                    : 'bg-white/8 text-[#B7A6AF] hover:text-white'
                                }`}
                              >
                                {isRunningTimer ? (
                                  <Square className="h-2.5 w-2.5" />
                                ) : (
                                  <Play className="h-2.5 w-2.5" />
                                )}
                                <span>{formatDuration(t.trackedSeconds || 0)}</span>
                              </button>

                              <button
                                type="button"
                                disabled={executingTaskId === t.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleAiExecuteTask(t.id);
                                }}
                                className="inline-flex items-center gap-1 rounded bg-[#E7C796]/15 px-2 py-0.5 text-[11px] font-semibold text-[#E7C796] hover:bg-[#E7C796]/30 cursor-pointer"
                              >
                                {executingTaskId === t.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Sparkles className="h-3 w-3" />
                                )}
                                <span>Exécuter IA</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : activeView === 'list' ? (
            <div className="rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-2">
              {filteredTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#0D0B0E] p-3 hover:border-[#E11D64]/50 cursor-pointer"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{t.title}</p>
                    <p className="text-[11px] text-[#9B8992]">
                      {t.listName} · {t.assigneeName} · Échéance {t.dueDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={t.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        void handlePatchTask(t.id, {
                          status: e.target.value as ClickUpTask['status'],
                        })
                      }
                      className="h-7 rounded border border-white/12 bg-[#140F12] px-2 text-[11px] text-white"
                    >
                      {STATUS_COLUMNS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleAiExecuteTask(t.id);
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded bg-[#E11D64] px-2.5 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>IA</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : activeView === 'calendar' ? (
            <div className="rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
                Planning Chronologique par Échéance
              </h3>
              {filteredTasks
                .slice()
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                .map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTaskId(t.id)}
                    className="flex items-center justify-between rounded-lg border border-white/8 bg-[#0D0B0E] px-3.5 py-2.5 text-xs cursor-pointer"
                  >
                    <div>
                      <span className="font-mono text-[#E7C796] tabular-nums mr-2">
                        [{t.dueDate}]
                      </span>
                      <span className="font-semibold text-white">{t.title}</span>
                    </div>
                    <span className="text-[11px] text-[#9B8992]">{t.assigneeName}</span>
                  </div>
                ))}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#E7C796]">
                Répartition de Charge : Humains RH vs Agents IA
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5">
                  <p className="text-xs font-bold text-emerald-400">
                    👤 Collaborateurs Humains RH
                  </p>
                  <p className="mt-1 text-2xl font-bold text-white tabular-nums">
                    {filteredTasks.filter((t) => t.assigneeType === 'human').length} tâches
                  </p>
                </div>
                <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5">
                  <p className="text-xs font-bold text-[#E11D64]">
                    🤖 Agents IA Autonomes
                  </p>
                  <p className="mt-1 text-2xl font-bold text-white tabular-nums">
                    {filteredTasks.filter((t) => t.assigneeType === 'ai_agent').length} tâches
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Task Detail & AI Execution Output */}
        <div className="lg:col-span-3 rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-4">
          {selectedTask ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-white/8 pb-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E7C796]">
                    {selectedTask.listName}
                  </span>
                  <h3 className="mt-0.5 text-sm font-bold text-white">{selectedTask.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await deleteClickUpTaskApi(selectedTask.id);
                    setTasks(res.tasks);
                    setSelectedTaskId(res.tasks[0]?.id || null);
                  }}
                  className="rounded p-1 text-[#9B8992] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <label className="block text-[11px] text-[#9B8992]">Statut</label>
                <select
                  value={selectedTask.status}
                  onChange={(e) =>
                    void handlePatchTask(selectedTask.id, {
                      status: e.target.value as ClickUpTask['status'],
                    })
                  }
                  className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  {STATUS_COLUMNS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>

                <label className="block text-[11px] text-[#9B8992] pt-1">
                  Réassigner (Humain RH ou Agent IA)
                </label>
                <select
                  value={`${selectedTask.assigneeType}:${selectedTask.assigneeId}`}
                  onChange={(e) => {
                    const nextAssignee = resolveAssigneeFromKey(e.target.value);
                    void handlePatchTask(selectedTask.id, nextAssignee);
                  }}
                  className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                >
                  <optgroup label="Agents IA Autonomes">
                    {AI_AGENT_ROSTER.map((a) => (
                      <option key={a.id} value={`ai_agent:${a.id}`}>
                        🤖 {a.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Équipe Humaine RH">
                    {hrMembers.map((m) => (
                      <option key={m.id} value={`human:${m.id}`}>
                        👤 {m.fullName} ({m.role})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* Subtasks */}
              <div className="space-y-2 pt-2 border-t border-white/8">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Sous-tâches ({selectedTask.subtasks?.length || 0})</span>
                </p>
                <div className="space-y-1">
                  {(selectedTask.subtasks || []).map((st) => (
                    <label
                      key={st.id}
                      className="flex items-center gap-2 rounded bg-[#0D0B0E] px-2.5 py-1.5 text-xs text-white cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={st.done}
                        onChange={() => {
                          const nextSub = selectedTask.subtasks.map((s) =>
                            s.id === st.id ? { ...s, done: !s.done } : s
                          );
                          void handlePatchTask(selectedTask.id, { subtasks: nextSub });
                        }}
                        className="accent-emerald-500"
                      />
                      <span className={st.done ? 'line-through text-[#9B8992]' : ''}>
                        {st.title}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={subtaskInput}
                    onChange={(e) => setSubtaskInput(e.target.value)}
                    placeholder="Ajouter sous-tâche..."
                    className="h-7 flex-1 rounded border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!subtaskInput.trim()) return;
                      const nextSub = [
                        ...(selectedTask.subtasks || []),
                        { id: `sub_${Date.now()}`, title: subtaskInput.trim(), done: false },
                      ];
                      setSubtaskInput('');
                      void handlePatchTask(selectedTask.id, { subtasks: nextSub });
                    }}
                    className="rounded bg-white/10 px-2 text-xs text-white hover:bg-white/20 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* 1-Click AI Agent Execution */}
              <div className="pt-2 border-t border-white/8 space-y-2">
                <button
                  type="button"
                  disabled={executingTaskId === selectedTask.id}
                  onClick={() => void handleAiExecuteTask(selectedTask.id)}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
                >
                  {executingTaskId === selectedTask.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Bot className="h-3.5 w-3.5 text-[#E7C796]" />
                  )}
                  <span>Faire travailler l’Agent IA</span>
                </button>

                {selectedTask.aiOutput && (
                  <div className="rounded-lg border border-[#E7C796]/30 bg-[#0D0B0E] p-3 text-xs text-[#F6F1F3] max-h-60 overflow-y-auto whitespace-pre-wrap">
                    <p className="text-[10px] font-bold uppercase text-[#E7C796] mb-1">
                      Livrable généré par l’Agent IA :
                    </p>
                    {selectedTask.aiOutput}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-white/8 flex items-center justify-between text-[11px] text-[#9B8992]">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>Temps suivi :</span>
                </span>
                <span className="font-mono text-white tabular-nums">
                  {formatDuration(selectedTask.trackedSeconds || 0)}
                </span>
              </div>
            </>
          ) : (
            <p className="text-xs text-[#9B8992]">
              Sélectionnez une tâche ClickUp pour voir ses sous-tâches, lancer le chronomètre ou déléguer son exécution à un Agent IA.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
