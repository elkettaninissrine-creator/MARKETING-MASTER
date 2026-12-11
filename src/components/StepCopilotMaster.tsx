import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Loader2,
  Mic,
  Send,
  Zap,
} from 'lucide-react';
import {
  ChatClientDirectives,
  fetchFreeAiCapabilities,
  fetchFreeProviders,
  FreeAiCapability,
  FreeProviderId,
  ProviderInfo,
  testFreeProvider,
} from '../services/studioApi';
import { CampaignProject, FunnelStep } from '../types/campaign';
import { AiActionChatbot } from './AiActionChatbot';
import { MultiBrainBoard } from './MultiBrainBoard';
import { PublishSchedulerPanel } from './PublishSchedulerPanel';
import { VoiceClonePanel } from './VoiceClonePanel';

interface StepCopilotMasterProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  publishRefreshKey: number;
  onChangeProvider: (provider: FreeProviderId) => void;
  onApplyDirectives: (directives: ChatClientDirectives) => void;
  onApplyAudioToEditor: (audioUrl: string) => void;
  onNavigate?: (target: FunnelStep) => void;
}

type CopilotModuleTab = 'publisher' | 'voice' | 'llms';

export function StepCopilotMaster({
  project,
  selectedProvider,
  publishRefreshKey,
  onChangeProvider,
  onApplyDirectives,
  onApplyAudioToEditor,
  onNavigate,
}: StepCopilotMasterProps) {
  const [moduleTab, setModuleTab] = useState<CopilotModuleTab>('publisher');
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [capabilities, setCapabilities] = useState<FreeAiCapability[]>([]);
  const [testing, setTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetchFreeProviders()
      .then((res) => setProviders(res.providers))
      .catch(() => {});
    fetchFreeAiCapabilities()
      .then((res) => setCapabilities(res.capabilities))
      .catch(() => {});
  }, []);

  const activeLlmCount = providers.filter((p) => p.configured).length;

  const handleQuickTestLlm = async () => {
    setTesting(true);
    setTestFeedback(null);
    try {
      const res = await testFreeProvider(selectedProvider);
      setTestFeedback({
        ok: true,
        text: `${res.providerName} (${res.model}) opérationnel en ${res.latencyMs} ms`,
      });
    } catch (err) {
      setTestFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Erreur de test LLM.',
      });
    } finally {
      setTesting(false);
    }
  };

  const defaultVoiceText =
    project.script.hookTitle ||
    project.brief.productName ||
    'Découvrez notre nouvelle offre exclusive dès aujourd’hui.';

  return (
    <div className="space-y-10">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1.5">
            HEYDERN · Conseil Multi-Cerveaux (10 Experts Senior), 6 Agents Exécutifs, Usine Vidéo & Publieur 10 Réseaux · {activeLlmCount} moteur(s) LLM actif(s)
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-tight text-balance">
            HEYDERN Multi-Agents Multi-Cerveaux & Publieur Tout-en-Un
          </h1>
        </div>

        {/* Direct Multi-LLM Engine Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Moteur LLM actif"
            value={selectedProvider}
            onChange={(e) => onChangeProvider(e.target.value as FreeProviderId)}
            className="h-10 rounded-lg border border-white/12 bg-[#140F12] px-3 text-xs font-semibold text-white focus:border-[#E11D64] focus:outline-none"
          >
            <option value="auto" className="bg-[#140F12]">Auto Multi-LLM Fallback (15 moteurs)</option>
            <option value="gemini" className="bg-[#140F12]">Google AI Studio · Flash (gemini-4-hydrogen)</option>
            <option value="gemini-pro" className="bg-[#140F12]">Google AI Studio · Pro Stratégie (gemini-4-neon)</option>
            <option value="gemini-lite" className="bg-[#140F12]">Google AI Studio · Lite Ultra-Rapide</option>
            <option value="gemini-25" className="bg-[#140F12]">Google AI Studio · 2.5 Backup</option>
            <option value="groq" className="bg-[#140F12]">Groq Free (llama-3.3-70b)</option>
            <option value="openrouter" className="bg-[#140F12]">OpenRouter :free</option>
            <option value="github" className="bg-[#140F12]">GitHub Models Free (gpt-4o-mini)</option>
            <option value="huggingface" className="bg-[#140F12]">Hugging Face Free</option>
            <option value="mistral" className="bg-[#140F12]">Mistral Free</option>
            <option value="nvidia" className="bg-[#140F12]">NVIDIA NIM Free</option>
            <option value="cohere" className="bg-[#140F12]">Cohere Free</option>
            <option value="sambanova" className="bg-[#140F12]">SambaNova Free</option>
            <option value="deepseek" className="bg-[#140F12]">DeepSeek API</option>
            <option value="together" className="bg-[#140F12]">Together AI Free</option>
            <option value="ollama" className="bg-[#140F12]">Ollama Local</option>
          </select>

          <button
            type="button"
            onClick={handleQuickTestLlm}
            disabled={testing}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
            <span>Tester LLM</span>
          </button>
        </div>
      </div>

      {testFeedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            testFeedback.ok
              ? 'border-emerald-500/35 bg-emerald-950/20 text-emerald-300'
              : 'border-rose-500/35 bg-rose-950/25 text-rose-300'
          }`}
        >
          {testFeedback.text}
        </div>
      )}

      {project.businessProfile && (
        <div className="rounded-xl border border-[#E7C796]/35 bg-[#171115] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-white">
              Mode Catégorie Actif : <span className="text-[#E7C796]">{project.businessProfile.title}</span>
              <span className="ml-2 font-mono text-[11px] text-[#E11D64]">
                ({project.businessProfile.recommendedFormat})
              </span>
            </p>
            <p className="text-[11px] text-[#B7A6AF]">
              Objectif : {project.businessProfile.objective} · Plateformes clés : {project.businessProfile.recommendedPlatforms.join(', ')}
            </p>
          </div>
          <span className="rounded-md border border-emerald-500/35 bg-emerald-950/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            Copilote, Éditeurs & CRM synchronisés
          </span>
        </div>
      )}

      {/* Ultra-Senior Multi-Brain Executive Board (10 Brains Parallel + CEO Synthesis) */}
      <MultiBrainBoard
        project={project}
        selectedProvider={selectedProvider}
        onNavigate={onNavigate}
      />

      {/* Primary All-in-One Voice + Text Super-Agent Console */}
      <AiActionChatbot
        variant="embedded"
        project={project}
        selectedProvider={selectedProvider}
        onApplyDirectives={onApplyDirectives}
      />

      {/* Integrated Publisher + Voice Cloning + LLM Engines Hub */}
      <section className="border-t border-white/10 pt-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#E7C796] mb-1">
              Modules intégrés dans le poste Copilote
            </p>
            <h2 className="font-display text-2xl font-semibold text-white tracking-tight">
              Publieur 10 Réseaux, Clonage Vocal & Moteurs LLM
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#140F12] border border-white/8 rounded-lg">
            {(
              [
                { id: 'publisher', label: '1. Publieur & Planificateur (10 Réseaux)', icon: Send },
                { id: 'voice', label: '2. Clonage Vocal (AI Studio & 11Labs)', icon: Mic },
                { id: 'llms', label: `3. Moteurs LLM (${activeLlmCount}/${providers.length || 15})`, icon: Cpu },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = moduleTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setModuleTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'bg-[#E11D64] text-white' : 'text-[#B7A6AF] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {moduleTab === 'publisher' && (
          <PublishSchedulerPanel
            project={project}
            selectedProvider={selectedProvider}
            defaultHeadline={project.script.hookTitle || project.brief.productName || ''}
            defaultCaption={
              [
                project.script.hookTitle,
                project.script.hookSubtitle,
                project.brief.heroPrice ? `Offre : ${project.brief.heroPrice}` : '',
                project.script.ctaHeading,
              ]
                .filter(Boolean)
                .join('\n')
            }
            defaultHashtags="#pub #marketing #reels #tiktok"
            refreshTrigger={publishRefreshKey}
          />
        )}

        {moduleTab === 'voice' && (
          <VoiceClonePanel
            defaultText={defaultVoiceText}
            onApplyAudioToEditor={onApplyAudioToEditor}
          />
        )}

        {moduleTab === 'llms' && (
          <div className="rounded-xl border border-white/8 bg-[#140F12] p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {providers.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChangeProvider(p.id)}
                  className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                    selectedProvider === p.id
                      ? 'border-[#E11D64] bg-[#E11D64]/15'
                      : 'border-white/8 bg-[#0D0B0E] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">{p.name}</span>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        p.configured ? 'text-emerald-400' : 'text-[#8F7D86]'
                      }`}
                    >
                      {p.configured ? 'Actif' : 'Optionnel'}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#E7C796] truncate">{p.model}</p>
                  <p className="mt-0.5 text-[11px] text-[#9B8992]">{p.tier}</p>
                </button>
              ))}
            </div>

            {capabilities.length > 0 && (
              <div className="border-t border-white/8 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {capabilities.map((cap) => (
                  <div
                    key={cap.id}
                    className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">{cap.name}</span>
                      <span className={cap.active ? 'text-emerald-400 font-bold' : 'text-[#8F7D86]'}>
                        {cap.active ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-[#E7C796] truncate">{cap.model}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
