import { useEffect, useRef, useState } from 'react';
import {
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  AutopilotJob,
  createAutopilotJobApi,
  deleteAutopilotJobApi,
  fetchAutopilotJobs,
  FreeProviderId,
  ScheduleFrequency,
  triggerAutopilotJobApi,
  updateAutopilotJobApi,
} from '../services/studioApi';
import { AdLanguage, CampaignProject } from '../types/campaign';

interface StepAutopilotProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  onChangeProvider: (provider: FreeProviderId) => void;
  onLoadAutopilotOutput: (job: AutopilotJob, autoExportVideo: boolean) => void;
}

const FREQUENCY_LABELS: Record<ScheduleFrequency, string> = {
  once: 'Une seule fois',
  every_6h: 'Toutes les 6 heures',
  every_12h: 'Toutes les 12 heures',
  daily: 'Tous les jours',
  weekly: 'Toutes les semaines',
};

const STATUS_LABELS: Record<AutopilotJob['status'], { label: string; color: string }> = {
  scheduled: { label: 'Programmé', color: 'text-[#E7C796]' },
  running: { label: 'Exécution autonome...', color: 'text-[#E11D64]' },
  completed: { label: 'Terminé', color: 'text-emerald-400' },
  paused: { label: 'En pause', color: 'text-[#9B8992]' },
  failed: { label: 'Erreur', color: 'text-rose-400' },
};

function defaultDateTimeLocal(): string {
  const d = new Date(Date.now() + 5 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function StepAutopilot({
  project,
  selectedProvider,
  onChangeProvider,
  onLoadAutopilotOutput,
}: StepAutopilotProps) {
  const [jobs, setJobs] = useState<AutopilotJob[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const handledAutoExportsRef = useRef<Set<string>>(new Set());

  // Form fields (pre-populated from current brief if any, blank otherwise)
  const [topic, setTopic] = useState(project.brief.productName || '');
  const [brandName, setBrandName] = useState(project.brief.brandName || '');
  const [heroPrice, setHeroPrice] = useState(project.brief.heroPrice || '');
  const [heroOfferLabel, setHeroOfferLabel] = useState(project.brief.heroOfferLabel || '');
  const [cityOrZone, setCityOrZone] = useState(project.brief.cityOrZone || '');
  const [contactValue, setContactValue] = useState(project.brief.contactValue || '');
  const [language, setLanguage] = useState<AdLanguage>(project.language || 'french');
  const [frequency, setFrequency] = useState<ScheduleFrequency>('daily');
  const [scheduledAt, setScheduledAt] = useState<string>(defaultDateTimeLocal);
  const [includeVoiceover, setIncludeVoiceover] = useState(true);
  const [voiceName, setVoiceName] = useState('Kore');
  const [autoExportInBrowser, setAutoExportInBrowser] = useState(true);
  const [webhookUrl, setWebhookUrl] = useState('');

  const loadJobs = async () => {
    try {
      const data = await fetchAutopilotJobs();
      setJobs(data.jobs);

      // If any scheduled job with autoExportInBrowser just finished a fresh run, trigger video studio load + export
      for (const j of data.jobs) {
        if (j.autoExportInBrowser && j.lastOutput && j.status !== 'running') {
          const runKey = `${j.id}:${j.lastOutput.ranAt}`;
          if (!handledAutoExportsRef.current.has(runKey)) {
            handledAutoExportsRef.current.add(runKey);
            // Only auto-trigger for runs finished within the last 25 seconds so reload doesn't re-export old jobs
            const ageMs = Date.now() - new Date(j.lastOutput.ranAt).getTime();
            if (ageMs >= 0 && ageMs < 25000) {
              onLoadAutopilotOutput(j, true);
            }
          }
        }
      }
    } catch {
      // Keep previous list on temporary poll failure
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    void loadJobs();
    const timer = setInterval(() => {
      void loadJobs();
    }, 4000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (runImmediately: boolean) => {
    if (!topic.trim()) {
      setError('Décrivez le produit ou sujet que l’autopilote doit produire automatiquement.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const isoSchedule = scheduledAt
        ? new Date(scheduledAt).toISOString()
        : new Date().toISOString();

      const res = await createAutopilotJobApi({
        topic: topic.trim(),
        brandName: brandName.trim(),
        keySpec: project.brief.keySpec,
        heroPrice: heroPrice.trim(),
        heroOfferLabel: heroOfferLabel.trim(),
        secondaryPrice: project.brief.secondaryPrice,
        cityOrZone: cityOrZone.trim(),
        contactValue: contactValue.trim(),
        language,
        provider: selectedProvider,
        frequency,
        scheduledAt: isoSchedule,
        includeVoiceover,
        voiceName,
        autoExportInBrowser,
        webhookUrl: webhookUrl.trim() || undefined,
        runImmediately,
      });

      setExpandedJobId(res.job.id);
      await loadJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la programmation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleEnabled = async (job: AutopilotJob) => {
    try {
      await updateAutopilotJobApi(job.id, { enabled: !job.enabled });
      await loadJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de mise à jour.');
    }
  };

  const handleRunNow = async (job: AutopilotJob) => {
    try {
      await triggerAutopilotJobApi(job.id);
      setExpandedJobId(job.id);
      await loadJobs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur au lancement.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAutopilotJobApi(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de suppression.');
    }
  };

  const activeCount = jobs.filter((j) => j.enabled).length;
  const totalRuns = jobs.reduce((acc, j) => acc + j.runCount, 0);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1.5">
            Autopilote & Programmation · Exécution serveur automatique 24/7 · {activeCount} actif(s) · {totalRuns} exécution(s)
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            Programmez vos campagnes, l’app produit tout toute seule
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="autopilot-provider" className="text-xs text-[#A896A0] whitespace-nowrap">
            Moteur :
          </label>
          <select
            id="autopilot-provider"
            value={selectedProvider}
            onChange={(e) => onChangeProvider(e.target.value as FreeProviderId)}
            className="h-10 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs font-semibold text-white focus:border-[#E11D64] focus:outline-none"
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
      </div>

      {/* Main 2-Column Layout: Programmer Form (Left) + Live Autonomous Queue (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Scheduling Form */}
        <section className="lg:col-span-5 rounded-xl bg-[#140F12] border border-white/8 p-6 space-y-5">
          <div className="border-b border-white/8 pb-3">
            <h2 className="text-base font-semibold text-white">Nouvelle tâche programmée</h2>
            <p className="text-xs text-[#A896A0] mt-1">
              À l’heure prévue, le serveur génère automatiquement 5 scripts, 3 Shorts, les textes des 6 plateformes et la voix-off WAV gratuite.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="auto-topic" className="block text-xs font-semibold text-white mb-1.5">
                Produit, service ou sujet vidéo *
              </label>
              <input
                id="auto-topic"
                type="text"
                dir="auto"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex : Parfum Oud Royal 100ml, Montre connectée, Formation..."
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="auto-brand" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Marque
                </label>
                <input
                  id="auto-brand"
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Votre marque"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auto-price" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Prix / Offre choc
                </label>
                <input
                  id="auto-price"
                  type="text"
                  value={heroPrice}
                  onChange={(e) => setHeroPrice(e.target.value)}
                  placeholder="Ex : 299 DH"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-sm font-semibold text-[#E7C796] tabular-nums focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="auto-offer" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Détail de l’offre
                </label>
                <input
                  id="auto-offer"
                  type="text"
                  dir="auto"
                  value={heroOfferLabel}
                  onChange={(e) => setHeroOfferLabel(e.target.value)}
                  placeholder="Pack 2 pièces · Livraison offerte"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auto-zone" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Ville / Livraison
                </label>
                <input
                  id="auto-zone"
                  type="text"
                  dir="auto"
                  value={cityOrZone}
                  onChange={(e) => setCityOrZone(e.target.value)}
                  placeholder="Casablanca · Partout au Maroc"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white font-arabic focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="auto-contact" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  WhatsApp / Lien CTA
                </label>
                <input
                  id="auto-contact"
                  type="text"
                  value={contactValue}
                  onChange={(e) => setContactValue(e.target.value)}
                  placeholder="06 XX XX XX XX ou lien"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auto-lang" className="block text-xs font-medium text-[#C7B6BF] mb-1.5">
                  Langue de génération
                </label>
                <select
                  id="auto-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as AdLanguage)}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white focus:border-[#E11D64] focus:outline-none"
                >
                  <option value="french" className="bg-[#140F12]">Français</option>
                  <option value="darija" className="bg-[#140F12]">الدارجة المغربية</option>
                  <option value="bilingual" className="bg-[#140F12]">Darija + FR</option>
                  <option value="english" className="bg-[#140F12]">English</option>
                </select>
              </div>
            </div>

            {/* Schedule Date/Time & Frequency */}
            <div className="border-t border-white/8 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="auto-date" className="block text-xs font-semibold text-white mb-1.5">
                  Date & heure de départ
                </label>
                <input
                  id="auto-date"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white tabular-nums focus:border-[#E11D64] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auto-freq" className="block text-xs font-semibold text-white mb-1.5">
                  Récurrence automatique
                </label>
                <select
                  id="auto-freq"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as ScheduleFrequency)}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white focus:border-[#E11D64] focus:outline-none"
                >
                  {(Object.keys(FREQUENCY_LABELS) as ScheduleFrequency[]).map((f) => (
                    <option key={f} value={f} className="bg-[#140F12]">
                      {FREQUENCY_LABELS[f]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Automation toggles */}
            <div className="space-y-2.5 border-t border-white/8 pt-4 text-xs">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[#E6DCE0]">Générer la voix-off IA WAV automatiquement</span>
                <input
                  type="checkbox"
                  checked={includeVoiceover}
                  onChange={(e) => setIncludeVoiceover(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D64]"
                />
              </label>

              {includeVoiceover && (
                <div className="flex items-center justify-between gap-3 pl-2">
                  <span className="text-[#9B8992]">Voix IA</span>
                  <select
                    value={voiceName}
                    onChange={(e) => setVoiceName(e.target.value)}
                    className="h-8 rounded-md border border-white/12 bg-[#0D0B0E] px-2.5 text-xs text-white"
                  >
                    <option value="Kore" className="bg-[#140F12]">Kore (Énergique)</option>
                    <option value="Zephyr" className="bg-[#140F12]">Zephyr (Luxe)</option>
                    <option value="Puck" className="bg-[#140F12]">Puck (Dynamique)</option>
                    <option value="Charon" className="bg-[#140F12]">Charon (Posée)</option>
                    <option value="Fenrir" className="bg-[#140F12]">Fenrir (Pub)</option>
                  </select>
                </div>
              )}

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-[#E6DCE0]">Charger & exporter la vidéo dès la fin</span>
                <input
                  type="checkbox"
                  checked={autoExportInBrowser}
                  onChange={(e) => setAutoExportInBrowser(e.target.checked)}
                  className="h-4 w-4 accent-[#E11D64]"
                />
              </label>

              <div className="pt-1">
                <label htmlFor="auto-webhook" className="block text-[11px] text-[#9B8992] mb-1">
                  Webhook publication externe (Make / n8n / Zapier — optionnel)
                </label>
                <input
                  id="auto-webhook"
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://hook.eu2.make.com/..."
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
                />
              </div>
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleCreate(false)}
                disabled={submitting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#C81757] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />}
                <span>Programmer l’autopilote</span>
              </button>

              <button
                type="button"
                onClick={() => handleCreate(true)}
                disabled={submitting}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-4 text-xs font-semibold text-[#E7C796] transition-colors hover:bg-[#E7C796]/10 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Zap className="h-4 w-4" />
                <span>Tout lancer maintenant</span>
              </button>
            </div>
          </div>
        </section>

        {/* Live Autonomous Schedule & Results Queue */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Campagnes programmées ({jobs.length})
            </h2>
            <span className="text-xs text-[#9B8992]">
              Synchronisation temps réel toutes les 4s
            </span>
          </div>

          {loadingJobs ? (
            <div className="rounded-xl bg-[#140F12] border border-white/8 p-8 text-center text-xs text-[#9B8992]">
              Chargement de la file autonome...
            </div>
          ) : jobs.length === 0 ? (
            <div className="rounded-xl bg-[#140F12] border border-white/8 p-10 text-center space-y-2.5">
              <Plus className="h-7 w-7 text-[#E7C796] mx-auto" />
              <p className="text-sm font-semibold text-white">Aucune tâche programmée pour le moment</p>
              <p className="text-xs text-[#9B8992] max-w-md mx-auto">
                Saisissez votre produit à gauche, choisissez l’heure et la fréquence, puis cliquez sur « Programmer l’autopilote » ou « Tout lancer maintenant ».
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => {
                const st = STATUS_LABELS[job.status];
                const isExpanded = expandedJobId === job.id;
                const isRunning = job.status === 'running';

                return (
                  <article
                    key={job.id}
                    className="rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 dir="auto" className="text-sm font-bold text-white font-arabic truncate">
                            {job.name}
                          </h3>
                          <span className={`text-xs font-semibold ${st.color}`}>
                            {st.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#A896A0] tabular-nums">
                          {FREQUENCY_LABELS[job.frequency]} · Prochaine exécution :{' '}
                          <strong className="text-white">{formatDateTime(job.nextRunAt)}</strong>
                          {job.lastRunAt && (
                            <> · Dernière : {formatDateTime(job.lastRunAt)} ({job.runCount}×)</>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRunNow(job)}
                          disabled={isRunning}
                          title="Exécuter maintenant"
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
                        >
                          {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                          <span>Lancer</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(job)}
                          disabled={isRunning}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-white/12 bg-[#1B1418] px-2.5 text-xs text-[#D6C6CE] hover:text-white cursor-pointer"
                        >
                          {job.enabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          <span>{job.enabled ? 'Pause' : 'Activer'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(job.id)}
                          disabled={isRunning}
                          aria-label="Supprimer la tâche"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#9B8992] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isRunning && job.currentPhase && (
                      <div className="flex items-center gap-2.5 rounded-lg bg-[#0D0B0E] border border-[#E11D64]/35 px-3.5 py-2.5 text-xs text-[#E7C796]">
                        <Loader2 className="h-4 w-4 animate-spin text-[#E11D64] shrink-0" />
                        <span>{job.currentPhase}</span>
                      </div>
                    )}

                    {job.lastError && (
                      <p className="text-xs text-rose-400 bg-rose-950/30 border border-rose-500/30 rounded-lg px-3 py-2">
                        {job.lastError}
                      </p>
                    )}

                    {job.lastOutput && (
                      <div className="border-t border-white/8 pt-3.5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-[#A896A0] tabular-nums">
                            Pack complet généré via <strong className="text-[#E7C796]">{job.lastOutput.providerName}</strong> ·{' '}
                            {job.lastOutput.scripts.length} scripts · {job.lastOutput.shorts.length} Shorts · 6 plateformes
                            {job.lastOutput.voiceoverAudioUrl ? ' · Voix-off WAV' : ''}
                            {job.lastOutput.webhookStatus ? ` · Webhook: ${job.lastOutput.webhookStatus}` : ''}
                          </span>

                          <button
                            type="button"
                            onClick={() => setExpandedJobId(isExpanded ? null : job.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#E7C796] hover:underline cursor-pointer"
                          >
                            <span>{isExpanded ? 'Masquer le pack' : 'Voir le pack généré'}</span>
                            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLoadAutopilotOutput(job, false)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#1B1418] px-3.5 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
                          >
                            <Film className="h-3.5 w-3.5 text-[#E7C796]" />
                            <span>Charger dans l’Éditeur</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onLoadAutopilotOutput(job, true)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Charger + Exporter la vidéo</span>
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="space-y-4 rounded-lg bg-[#0D0B0E] border border-white/6 p-4 text-xs">
                            {job.lastOutput.voiceoverAudioUrl && (
                              <div className="space-y-1.5">
                                <span className="font-semibold text-[#E7C796] block">
                                  Voix-off IA générée automatiquement (WAV)
                                </span>
                                <audio src={job.lastOutput.voiceoverAudioUrl} controls className="w-full h-9" />
                              </div>
                            )}

                            {job.lastOutput.scripts[0] && (
                              <div className="space-y-1">
                                <span className="font-semibold text-[#E7C796] block">
                                  Script principal retenu ({job.lastOutput.scripts[0].angle})
                                </span>
                                <p dir="auto" className="text-sm font-bold text-white font-arabic">
                                  {job.lastOutput.scripts[0].hookTitle}
                                </p>
                                <p dir="auto" className="text-[#C7B6BF] font-arabic leading-relaxed">
                                  {job.lastOutput.scripts[0].voiceover}
                                </p>
                              </div>
                            )}

                            {job.lastOutput.shorts.length > 0 && (
                              <div className="space-y-1.5 border-t border-white/6 pt-3">
                                <span className="font-semibold text-[#E7C796] block">
                                  3 Shorts viraux générés
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                  {job.lastOutput.shorts.map((s, idx) => (
                                    <div key={s.id || idx} className="rounded-md bg-[#140F12] p-2.5 space-y-1">
                                      <p className="font-semibold text-white truncate">{s.title}</p>
                                      <p dir="auto" className="text-[11px] text-[#C7B6BF] font-arabic">
                                        {s.hook3s}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
