import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckSquare,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Plus,
  Save,
  Send,
  Settings2,
  Square,
  Trash2,
} from 'lucide-react';
import {
  AppBuilderConfig,
  CampaignProject,
  CustomAppModule,
} from '../types/campaign';
import {
  FreeProviderId,
  runFreeLlmPrompt,
  saveBuilderConfigApi,
} from '../services/studioApi';

interface CustomBuilderModuleViewProps {
  module: CustomAppModule;
  builderConfig: AppBuilderConfig;
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  onBuilderConfigChange: (next: AppBuilderConfig) => void;
  onOpenBuilderAdmin: () => void;
}

function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function CustomBuilderModuleView({
  module,
  builderConfig,
  project,
  selectedProvider,
  onBuilderConfigChange,
  onOpenBuilderAdmin,
}: CustomBuilderModuleViewProps) {
  // AI Tool state
  const [prompt, setPrompt] = useState('');
  const [aiRunning, setAiRunning] = useState(false);
  const [aiOutput, setAiOutput] = useState<string | null>(null);
  const [aiMeta, setAiMeta] = useState<string | null>(null);

  // Notes state
  const [notesContent, setNotesContent] = useState(module.content || '');
  const [savingNotes, setSavingNotes] = useState(false);

  // Checklist state
  const [newItemText, setNewItemText] = useState('');
  const [savingList, setSavingList] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setNotesContent(module.content || '');
    setAiOutput(null);
    setAiMeta(null);
    setError(null);
    setNotice(null);
  }, [module.id, module.content]);

  const persistModuleUpdate = async (updater: (m: CustomAppModule) => CustomAppModule) => {
    const nextModules = builderConfig.customModules.map((m) =>
      m.id === module.id ? updater(m) : m
    );
    const res = await saveBuilderConfigApi({ customModules: nextModules });
    onBuilderConfigChange(res.config);
  };

  const handleRunAiTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setAiRunning(true);
    setError(null);
    try {
      const catContext = project.businessProfile
        ? `Catégorie métier active : ${project.businessProfile.title} — Objectif : ${project.businessProfile.objective}.`
        : '';
      const res = await runFreeLlmPrompt({
        provider: selectedProvider,
        language: project.language,
        systemInstruction: [
          `Tu exécutes le module personnalisé "${module.label}" dans HEYDERN.`,
          module.systemPrompt || module.description,
          catContext,
          project.brief.productName ? `Produit actif : ${project.brief.productName}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        prompt: prompt.trim(),
      });
      setAiOutput(res.text);
      setAiMeta(`${res.meta.providerName} · ${res.meta.model} · ${res.meta.latencyMs}ms`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur exécution outil IA.');
    } finally {
      setAiRunning(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    setError(null);
    setNotice(null);
    try {
      await persistModuleUpdate((m) => ({ ...m, content: notesContent }));
      setNotice('Notes sauvegardées sur le serveur.');
      window.setTimeout(() => setNotice(null), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur sauvegarde notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    setSavingList(true);
    setError(null);
    try {
      const nextItem = { id: `chk-${Date.now()}`, text: newItemText.trim(), done: false };
      await persistModuleUpdate((m) => ({ ...m, items: [...(m.items || []), nextItem] }));
      setNewItemText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur ajout tâche.');
    } finally {
      setSavingList(false);
    }
  };

  const handleToggleChecklistItem = async (itemId: string) => {
    setSavingList(true);
    try {
      await persistModuleUpdate((m) => ({
        ...m,
        items: (m.items || []).map((it) => (it.id === itemId ? { ...it, done: !it.done } : it)),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur mise à jour.');
    } finally {
      setSavingList(false);
    }
  };

  const handleDeleteChecklistItem = async (itemId: string) => {
    setSavingList(true);
    try {
      await persistModuleUpdate((m) => ({
        ...m,
        items: (m.items || []).filter((it) => it.id !== itemId),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression.');
    } finally {
      setSavingList(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1160px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Module Personnalisé Créé via Backend App Builder · Persistant dans 08_projets/
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            {module.label}
          </h1>
          {module.description && (
            <p className="text-xs text-[#A896A0] mt-1">{module.description}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenBuilderAdmin}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796]/50 cursor-pointer"
        >
          <Settings2 className="h-3.5 w-3.5" />
          <span>Modifier dans Backend Builder</span>
        </button>
      </div>

      {notice && <p className="text-xs text-emerald-400">{notice}</p>}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* KIND: AI TOOL */}
      {module.kind === 'ai-tool' && (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Bot className="h-4 w-4 text-[#E11D64]" />
            <span>Outil IA Spécialisé en Direct</span>
          </div>
          {module.systemPrompt && (
            <p className="rounded-xl bg-[#0D0B0E] border border-white/8 p-3 font-mono text-[11px] text-[#A896A0]">
              Instruction système : {module.systemPrompt}
            </p>
          )}
          <form onSubmit={handleRunAiTool} className="space-y-3">
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Saisissez votre demande pour "${module.label}"...`}
              className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3 text-sm text-white focus:border-[#E11D64] focus:outline-none"
            />
            <button
              type="submit"
              disabled={aiRunning || !prompt.trim()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {aiRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>Exécuter avec le Routeur IA</span>
            </button>
          </form>

          {aiOutput && (
            <div className="rounded-xl border border-emerald-500/30 bg-[#0D0B0E] p-4 space-y-2">
              {aiMeta && <p className="font-mono text-[10px] text-emerald-400">{aiMeta}</p>}
              <div className="text-sm text-[#F6F1F3] whitespace-pre-wrap leading-relaxed">
                {aiOutput}
              </div>
            </div>
          )}
        </div>
      )}

      {/* KIND: CHECKLIST */}
      {module.kind === 'checklist' && (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <CheckSquare className="h-4 w-4 text-[#E7C796]" />
            <span>Checklist Opérationnelle ({(module.items || []).filter((i) => i.done).length}/{(module.items || []).length})</span>
          </div>

          <form onSubmit={handleAddChecklistItem} className="flex gap-2">
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder="Ajouter une étape ou action..."
              className="flex-1 h-10 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingList || !newItemText.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter</span>
            </button>
          </form>

          <div className="space-y-2">
            {(module.items || []).length === 0 ? (
              <p className="text-xs text-[#9B8992] py-4">Aucune étape pour le moment.</p>
            ) : (
              (module.items || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#0D0B0E] px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => void handleToggleChecklistItem(item.id)}
                    className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                  >
                    {item.done ? (
                      <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-[#8F7D86] shrink-0" />
                    )}
                    <span
                      className={`text-xs ${
                        item.done ? 'line-through text-[#8F7D86]' : 'text-white'
                      }`}
                    >
                      {item.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteChecklistItem(item.id)}
                    className="text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                    title="Supprimer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* KIND: NOTES */}
      {module.kind === 'notes' && (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold text-white">
              <FileText className="h-4 w-4 text-[#E7C796]" />
              Bloc-Notes & SOP Persistant
            </span>
            <button
              type="button"
              disabled={savingNotes}
              onClick={() => void handleSaveNotes()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {savingNotes ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>Enregistrer</span>
            </button>
          </div>
          <textarea
            rows={14}
            value={notesContent}
            onChange={(e) => setNotesContent(e.target.value)}
            placeholder="Écrivez vos procédures, scripts, briefings clients ou notes d'équipe..."
            className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-4 text-sm text-white leading-relaxed focus:border-[#E11D64] focus:outline-none"
          />
        </div>
      )}

      {/* KIND: EMBED */}
      {module.kind === 'embed' && (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold text-white">
              <Globe className="h-4 w-4 text-[#E7C796]" />
              Outil Web Intégré
            </span>
            {isSafeHttpUrl(module.url) && (
              <a
                href={module.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 py-1.5 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796]/50"
              >
                <span>Ouvrir dans un nouvel onglet</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          {isSafeHttpUrl(module.url) ? (
            <iframe
              src={module.url}
              title={module.label}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              className="w-full h-[640px] rounded-xl border border-white/10 bg-white"
            />
          ) : (
            <p className="text-xs text-amber-300">
              Aucune URL https:// valide configurée pour ce module. Modifiez-le dans Backend Builder.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
