import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileUp,
  FolderOpen,
  Loader2,
  Play,
  Plus,
  Power,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AdminSkill,
  createAdminSkillApi,
  deleteAdminSkillApi,
  fetchAdminSkills,
  importAdminSkillsApi,
  runFreeLlmPrompt,
  seedProSkillsPackApi,
  syncExternalSkillsFolderApi,
  updateAdminSkillApi,
} from '../services/studioApi';

const CATEGORIES = [
  'Tous',
  'Copywriting',
  'Montage',
  'Voix IA',
  'Streaming',
  'Marketing',
  'CRM',
  'Bureautique',
  'Custom',
];

export function SkillsModule() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [skills, setSkills] = useState<AdminSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedCat, setSelectedCat] = useState('Tous');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Copywriting');
  const [newDescription, setNewDescription] = useState('');
  const [newSnippet, setNewSnippet] = useState('');
  const [adding, setAdding] = useState(false);

  // Import & Pro Pack states
  const [seedingPack, setSeedingPack] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importDefaultCat, setImportDefaultCat] = useState('Voix IA');
  const [importing, setImporting] = useState(false);

  // External SKILLLS folder sync state
  const [skillsFolderPath, setSkillsFolderPath] = useState(
    'C:\\Users\\jjqlql\\Desktop\\REELS FACTORY\\SKILLLS'
  );
  const [syncingFolder, setSyncingFolder] = useState(false);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDesc, setEditDesc] = useState('');
  const [editSnippet, setEditSnippet] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Quick live AI test per skill
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { text: string; provider: string }>>({});

  const loadSkills = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminSkills();
      setSkills(res.skills);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement skills.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSkills();
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Tous: skills.length };
    for (const cat of CATEGORIES) {
      if (cat === 'Tous') continue;
      counts[cat] = skills.filter((s) => s.category.toLowerCase() === cat.toLowerCase()).length;
    }
    return counts;
  }, [skills]);

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return skills.filter((s) => {
      const catOk =
        selectedCat === 'Tous' || s.category.toLowerCase() === selectedCat.toLowerCase();
      if (!catOk) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        (s.promptSnippet || '').toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [skills, selectedCat, searchQuery]);

  const handleCreateSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    setError(null);
    setNotice(null);
    try {
      const res = await createAdminSkillApi({
        name: newName.trim(),
        category: newCategory,
        description: newDescription.trim(),
        promptSnippet: newSnippet.trim(),
        active: true,
      });
      setSkills(res.skills);
      setNewName('');
      setNewDescription('');
      setNewSnippet('');
      setNotice(`Skill "${res.skill.name}" ajouté dans ${res.skill.category}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création skill.');
    } finally {
      setAdding(false);
    }
  };

  const handleSeedProPack = async () => {
    setSeedingPack(true);
    setError(null);
    setNotice(null);
    try {
      const res = await seedProSkillsPackApi();
      setSkills(res.skills);
      setNotice(
        res.addedCount > 0
          ? `Pack Pro chargé : +${res.addedCount} skill(s) ajouté(s) (${res.skills.length} au total).`
          : `Pack Pro déjà complet (${res.skills.length} skills optimisés actifs).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement Pack Pro.');
    } finally {
      setSeedingPack(false);
    }
  };

  const handleSyncExternalSkillsFolder = async () => {
    setSyncingFolder(true);
    setError(null);
    setNotice(null);
    try {
      const res = await syncExternalSkillsFolderApi({ folderPath: skillsFolderPath.trim() });
      setSkills(res.skills);
      if (res.pathExists) {
        setNotice(
          `Dossier SKILLLS synchronisé (${res.scannedPath}) : +${res.addedCount} nouveau(x), ${res.updatedCount} mis à jour (${res.externalSkillsCount} skills externes actifs pour le Copilote).`
        );
      } else {
        setNotice(
          `Chemin Windows local non accessible depuis le cloud (${res.scannedPath}). Cliquez sur "Importer Dossier SKILLLS (Navigateur)" juste à côté pour charger vos fichiers immédiatement, ou lancez HEYDERN sur votre PC !`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur synchronisation dossier SKILLLS.');
    } finally {
      setSyncingFolder(false);
    }
  };

  const handleBrowserFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;
    setSyncingFolder(true);
    setError(null);
    setNotice(null);
    try {
      const supported = fileList.filter((f) =>
        /\.(md|txt|json|yaml|yml|py|ts|js|mjs|cjs|prompt)$/i.test(f.name) && f.size <= 512 * 1024
      );
      const payloadFiles = await Promise.all(
        supported.slice(0, 120).map(async (f) => ({
          name: f.name,
          relativePath: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
          content: await f.text(),
        }))
      );
      if (payloadFiles.length === 0) {
        setError('Aucun fichier skill compatible (.md, .json, .yaml, .txt, .py, .ts) détecté dans ce dossier.');
        return;
      }
      const res = await syncExternalSkillsFolderApi({
        folderPath: skillsFolderPath,
        uploadedFiles: payloadFiles,
      });
      setSkills(res.skills);
      setNotice(
        `${payloadFiles.length} fichier(s) SKILLLS analysé(s) : +${res.addedCount} ajouté(s), ${res.updatedCount} mis à jour et injectés automatiquement dans le Super-Agent Copilote !`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur import dossier SKILLLS.');
    } finally {
      setSyncingFolder(false);
      e.target.value = '';
    }
  };

  const runImportFromText = async (raw: string, fallbackCat: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setImporting(true);
    setError(null);
    setNotice(null);
    try {
      let payload: Parameters<typeof importAdminSkillsApi>[0];
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        try {
          const parsed = JSON.parse(trimmed) as unknown;
          const arr = Array.isArray(parsed)
            ? parsed
            : Array.isArray((parsed as { skills?: unknown }).skills)
              ? (parsed as { skills: unknown[] }).skills
              : [parsed];
          payload = {
            skills: arr as Array<Partial<AdminSkill>>,
            defaultCategory: fallbackCat,
          };
        } catch {
          payload = { rawText: trimmed, defaultCategory: fallbackCat };
        }
      } else {
        payload = { rawText: trimmed, defaultCategory: fallbackCat };
      }

      const res = await importAdminSkillsApi(payload);
      setSkills(res.skills);
      setImportText('');
      setImportOpen(false);
      setNotice(
        `${res.importedCount} skill(s) importé(s) et persisté(s) (${res.skills.length} skills au total).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur importation skills.');
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      await runImportFromText(content, selectedCat === 'Tous' ? importDefaultCat : selectedCat);
    } finally {
      e.target.value = '';
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(skills, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `heydern-skills-${skills.length}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleToggleSkill = async (skill: AdminSkill) => {
    try {
      const res = await updateAdminSkillApi(skill.id, { active: !skill.active });
      setSkills(res.skills);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur mise à jour skill.');
    }
  };

  const handleSaveEdit = async (skillId: string) => {
    setSavingEdit(true);
    setError(null);
    try {
      const res = await updateAdminSkillApi(skillId, {
        description: editDesc.trim(),
        promptSnippet: editSnippet.trim(),
      });
      setSkills(res.skills);
      setEditingId(null);
      setNotice('Skill mis à jour.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur modification skill.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteSkill = async (id: string) => {
    try {
      const res = await deleteAdminSkillApi(id);
      setSkills(res.skills);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur suppression skill.');
    }
  };

  const handleCopySnippet = async (skill: AdminSkill) => {
    const text = skill.promptSnippet || `${skill.name}: ${skill.description || ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(skill.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleTestSkillWithAi = async (skill: AdminSkill) => {
    setTestingId(skill.id);
    setError(null);
    try {
      const res = await runFreeLlmPrompt({
        provider: 'auto',
        language: 'french',
        systemInstruction: `Tu appliques strictement le skill HEYDERN "${skill.name}" (${skill.category}). Instruction : ${skill.promptSnippet || skill.description || skill.name}. Réponds de façon concise, structurée et immédiatement actionnable (max 8 lignes).`,
        prompt: `Génère un exemple concret prêt à l'emploi qui démontre le skill "${skill.name}".`,
      });
      setTestResults((prev) => ({
        ...prev,
        [skill.id]: { text: res.text, provider: `${res.meta.providerName} · ${res.meta.model}` },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur test IA du skill.');
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-[1320px] mx-auto">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.md,.txt,application/json,text/plain,text/markdown"
        onChange={(e) => void handleFileUpload(e)}
        className="hidden"
      />

      {/* Header + Import / Pro Pack / Export */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Bibliothèque de Compétences & Skills IA — Injectés automatiquement dans vos Agents actifs
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Catalogue & Studio des Skills IA ({skills.length} Skills)
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Activez, importez (.json / .md / .txt), éditez ou testez en direct vos skills optimisés sur les 8 catégories (y compris Voix IA, Streaming, Marketing, Montage et Bureautique).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSeedProPack()}
            disabled={seedingPack}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
          >
            {seedingPack ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Charger Pack Pro (24 Skills)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 disabled:opacity-50 cursor-pointer"
          >
            {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            <span>Importer (.json / .md)</span>
          </button>

          <button
            type="button"
            onClick={() => setImportOpen((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs font-semibold text-white hover:border-white/30 cursor-pointer"
          >
            <FileUp className="h-3.5 w-3.5 text-[#E7C796]" />
            <span>Coller Skills</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs font-semibold text-[#D6C6CE] hover:text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#E7C796]" />
            <span>Exporter .json</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && <p className="text-xs text-rose-400">{error}</p>}

      {/* Integrated marketingskills-main Local Repository Banner */}
      <div className="rounded-2xl border border-[#E7C796]/35 bg-[#140F12] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded bg-[#E11D64]/20 border border-[#E11D64]/45 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
              marketingskills-main Intégré
            </span>
            <span className="font-mono text-[11px] text-[#E7C796]">
              C:\Users\jjqlql\Desktop\REELS FACTORY\VIDEO EDITING AND GENERATION APPS CODE SOURCES\marketingskills-main
            </span>
          </div>
          <p className="text-xs text-[#D6C6CE]">
            Les 8 frameworks <strong className="text-white">marketingskills-main</strong> (Page CRO, Copywriting Direct-Response, Paid Ads Meta/TikTok/Google, Programmatic SEO, Pricing Psychology, Email/WhatsApp Lifecycle, Competitor Teardown, Launch Playbook) sont pré-intégrés et injectés dans l’agent dédié <strong className="text-[#E7C796]">Agent MarketingSkills-Main</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedCat('Marketing');
            setSearchQuery('marketingskills-main');
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E11D64] hover:text-white cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Filtrer les 8 Skills marketingskills-main</span>
        </button>
      </div>

      {/* External REELS FACTORY SKILLLS Folder Auto-Importer & Copilot Injector */}
      <div className="rounded-2xl border border-[#E11D64]/35 bg-[#140F12] p-4 space-y-3">
        <input
          ref={folderInputRef}
          type="file"
          multiple
          webkitdirectory=""
          onChange={(e) => void handleBrowserFolderUpload(e)}
          className="hidden"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded bg-emerald-500/15 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                Auto-Injector Copilote Actif
              </span>
              <span className="text-xs font-bold text-white">
                Synchronisation Dossier Externe SKILLLS (.md, .json, .yaml, .txt, .py, .ts)
              </span>
            </div>
            <p className="text-xs text-[#A896A0]">
              Scanne récursivement votre dossier local <code className="text-[#E7C796]">SKILLLS</code> vers <code className="text-[#E7C796]">modules/skills-registry/custom_reels_factory_skills.json</code> et injecte automatiquement les 1 à 3 skills les plus pertinents dans chaque réponse du Copilote.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncingFolder}
              onClick={() => void handleSyncExternalSkillsFolder()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {syncingFolder ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              <span>Synchroniser le dossier SKILLLS</span>
            </button>
            <button
              type="button"
              disabled={syncingFolder}
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 disabled:opacity-50 cursor-pointer"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Importer Dossier SKILLLS (Navigateur)</span>
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={skillsFolderPath}
            onChange={(e) => setSkillsFolderPath(e.target.value)}
            placeholder="C:\Users\jjqlql\Desktop\REELS FACTORY\SKILLLS"
            className="h-9 flex-1 min-w-[260px] rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-[#E7C796] focus:border-[#E11D64] focus:outline-none"
          />
        </div>
      </div>

      {/* Paste / Bulk Import Drawer */}
      {importOpen && (
        <div className="rounded-2xl border border-[#E7C796]/35 bg-[#140F12] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-white">
              Importer des Skills en masse (JSON, Markdown <code className="text-[#E7C796]">## Titre</code> ou lignes <code className="text-[#E7C796]">Nom : instruction</code>)
            </p>
            <select
              value={importDefaultCat}
              onChange={(e) => setImportDefaultCat(e.target.value)}
              className="h-8 rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            >
              {CATEGORIES.filter((c) => c !== 'Tous').map((c) => (
                <option key={c} value={c}>
                  Catégorie par défaut : {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={5}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={`Exemple JSON : [{"name":"Voix Radio Pro","category":"Voix IA","promptSnippet":"Pauses 0.4s et intonation chaude."}]\nou Markdown :\n## Hook Streamer 2s\nOuvre chaque clip sur l'action maximale avec sous-titres dynamiques.`}
            className="w-full rounded-xl border border-white/12 bg-[#0D0B0E] p-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="h-9 rounded-lg border border-white/10 px-3 text-xs text-[#A896A0] hover:text-white cursor-pointer"
            >
              Fermer
            </button>
            <button
              type="button"
              disabled={!importText.trim() || importing}
              onClick={() => void runImportFromText(importText, importDefaultCat)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              <span>Importer dans la base</span>
            </button>
          </div>
        </div>
      )}

      {/* Add Custom Skill Form */}
      <form
        onSubmit={handleCreateSkill}
        className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-3"
      >
        <p className="text-xs font-bold text-white">Créer un Skill Personnalisé</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Nom du Skill</label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex : Hooks Streamer Twitch Viral"
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Catégorie</label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            >
              {CATEGORIES.filter((c) => c !== 'Tous').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">Description courte</label>
            <input
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Transforme un extrait live en Short viral"
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full">
            <label className="block text-[11px] font-semibold text-[#A896A0] mb-1">
              Instruction / Prompt Snippet (injecté dans les Agents)
            </label>
            <input
              type="text"
              value={newSnippet}
              onChange={(e) => setNewSnippet(e.target.value)}
              placeholder="Ex : Utilise toujours un hook visuel < 2s, des chiffres concrets et un CTA direct."
              className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {adding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Ajouter Skill</span>
          </button>
        </div>
      </form>

      {/* Search + Filter Bar with Counts */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => {
            const count = categoryCounts[cat] ?? 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                  selectedCat === cat
                    ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                    : 'border-white/10 bg-[#140F12] text-[#A896A0] hover:text-white'
                }`}
              >
                {cat} <span className="text-[10px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="h-3.5 w-3.5 text-[#8F7D86] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un skill..."
            className="h-9 w-full rounded-lg border border-white/12 bg-[#140F12] pl-8 pr-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-[#9B8992] py-8 text-center">Chargement des skills...</p>
      ) : filteredSkills.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#140F12] p-8 text-center space-y-3">
          <p className="text-xs text-[#A896A0]">
            Aucun skill dans cette sélection. Cliquez ci-dessous pour charger les 24 Skills Pro optimisés.
          </p>
          <button
            type="button"
            onClick={() => void handleSeedProPack()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Charger le Pack Pro (24 Skills)</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSkills.map((skill) => {
            const isEditing = editingId === skill.id;
            const testOut = testResults[skill.id];
            return (
              <div
                key={skill.id}
                className={`rounded-2xl border p-5 space-y-3 transition-colors flex flex-col justify-between ${
                  skill.active
                    ? 'border-white/10 bg-[#140F12]'
                    : 'border-white/6 bg-[#100C0E] opacity-65'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E7C796]/20 text-[#E7C796]">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-white truncate">{skill.name}</h3>
                        <p className="text-[11px] text-[#E7C796]">{skill.category}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleSkill(skill)}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer ${
                          skill.active
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/10 bg-white/5 text-[#8F7D86]'
                        }`}
                        title={skill.active ? 'Skill actif (cliquer pour désactiver)' : 'Activer ce skill'}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingId(null);
                          } else {
                            setEditingId(skill.id);
                            setEditDesc(skill.description || '');
                            setEditSnippet(skill.promptSnippet || '');
                          }
                        }}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#D6C6CE] hover:text-[#E7C796] cursor-pointer"
                        title="Modifier ce skill"
                      >
                        {isEditing ? <X className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopySnippet(skill)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#D6C6CE] hover:text-white cursor-pointer"
                        title="Copier le prompt snippet"
                      >
                        {copiedId === skill.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSkill(skill.id)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#8F7D86] hover:text-rose-400 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Description"
                        className="h-8 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                      />
                      <textarea
                        rows={3}
                        value={editSnippet}
                        onChange={(e) => setEditSnippet(e.target.value)}
                        placeholder="Prompt snippet..."
                        className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-2 font-mono text-[11px] text-white focus:border-[#E11D64] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={savingEdit}
                        onClick={() => void handleSaveEdit(skill.id)}
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#E11D64] text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                      >
                        {savingEdit ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                        <span>Enregistrer les modifications</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      {skill.description && <p className="text-xs text-[#D6C6CE]">{skill.description}</p>}
                      {skill.promptSnippet && (
                        <p className="rounded-lg bg-[#0D0B0E] p-2.5 font-mono text-[10px] text-[#A896A0] leading-relaxed">
                          {skill.promptSnippet}
                        </p>
                      )}
                    </>
                  )}

                  {testOut && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 space-y-1">
                      <p className="text-[10px] font-mono text-emerald-300">
                        Test IA Réel ({testOut.provider})
                      </p>
                      <p className="text-[11px] text-[#E5DCE1] whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                        {testOut.text}
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={testingId === skill.id}
                  onClick={() => void handleTestSkillWithAi(skill)}
                  className="mt-2 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#1B1418] text-[11px] font-semibold text-[#E7C796] hover:border-[#E7C796]/50 disabled:opacity-50 cursor-pointer"
                >
                  {testingId === skill.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Play className="h-3 w-3" />
                  )}
                  <span>Tester ce Skill en direct avec l’IA</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
