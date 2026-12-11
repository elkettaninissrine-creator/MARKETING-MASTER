import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Film,
  Layers,
  Mic,
  Send,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { CampaignProject, FunnelStep } from '../types/campaign';
import { FreeProviderId, WorkflowRunRecord } from '../services/studioApi';
import { N8nWorkflowStudio } from './N8nWorkflowStudio';

interface VideoWorkflowStripProps {
  project: CampaignProject;
  editorMode: 'studio' | 'pro-editor';
  selectedProvider: FreeProviderId;
  hasExported?: boolean;
  onNavigate: (step: FunnelStep) => void;
  onTriggerExport?: () => void;
  onLoadWorkflowRunToEditor: (run: WorkflowRunRecord, autoExport: boolean) => void;
}

export function VideoWorkflowStrip({
  project,
  editorMode,
  selectedProvider,
  hasExported = false,
  onNavigate,
  onTriggerExport,
  onLoadWorkflowRunToEditor,
}: VideoWorkflowStripProps) {
  const [showNodalCanvas, setShowNodalCanvas] = useState(editorMode === 'pro-editor');

  const hasCategoryOrBrief = Boolean(
    project.businessProfile || project.brief.productName.trim() || project.brief.brandName.trim()
  );
  const hasScript = Boolean(project.script.hookTitle.trim() || project.script.ctaHeading.trim());
  const hasMedia = Boolean(project.videoSrc || project.variants.length > 0);
  const hasAudio = Boolean(project.audioSrc && project.includeAudio);

  const stages: Array<{
    id: string;
    num: string;
    title: string;
    detail: string;
    done: boolean;
    icon: React.ComponentType<{ className?: string }>;
    actionLabel: string;
    onClick: () => void;
  }> = [
    {
      id: 'brief',
      num: '01',
      title: 'Catégorie & Brief',
      detail: project.businessProfile?.title || project.brief.productName || 'À définir',
      done: hasCategoryOrBrief,
      icon: Sparkles,
      actionLabel: 'Configurer',
      onClick: () => onNavigate('category'),
    },
    {
      id: 'script',
      num: '02',
      title: 'Script & Hooks',
      detail: hasScript ? project.script.hookTitle.slice(0, 28) : 'Aucun script actif',
      done: hasScript,
      icon: FileText,
      actionLabel: 'Éditer script',
      onClick: () => onNavigate('script'),
    },
    {
      id: 'media',
      num: '03',
      title: 'Médias & Voix IA',
      detail: `${project.variants.length} visuel(s) · ${project.videoSrc ? 'Vidéo OK' : 'Sans vidéo'} · ${hasAudio ? 'Audio OK' : 'Sans audio'}`,
      done: hasMedia || hasAudio,
      icon: Mic,
      actionLabel: 'Voix / Scripts',
      onClick: () => onNavigate('script'),
    },
    {
      id: 'edit',
      num: '04',
      title: editorMode === 'pro-editor' ? 'Éditeur Pro Actif' : 'Montage Actif',
      detail: `${project.format} · ${project.exportQuality || '1080p'} · ${project.themeId}`,
      done: true,
      icon: Film,
      actionLabel: editorMode === 'pro-editor' ? 'Éditeur Rapide' : 'Éditeur Pro',
      onClick: () => onNavigate(editorMode === 'pro-editor' ? 'studio' : 'pro-editor'),
    },
    {
      id: 'export',
      num: '05',
      title: 'Export & 06_exports/',
      detail: hasExported ? 'Rendu archivé dans 06_exports/' : 'Prêt pour rendu HD/4K',
      done: hasExported,
      icon: Download,
      actionLabel: 'Exporter',
      onClick: () => {
        if (onTriggerExport) {
          onTriggerExport();
        } else {
          onNavigate('studio');
        }
      },
    },
    {
      id: 'publish',
      num: '06',
      title: 'Diffusion 10 Réseaux',
      detail: 'TikTok, Reels, Shorts, YouTube, CRM',
      done: false,
      icon: Send,
      actionLabel: 'Publier',
      onClick: () => onNavigate('publish'),
    },
  ];

  const completedCount = stages.filter((s) => s.done).length;
  const pct = Math.round((completedCount / stages.length) * 100);

  return (
    <section className="mt-8 rounded-2xl border border-[#E11D64]/30 bg-[#140F12] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D64]/15 text-[#E11D64]">
            <Workflow className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold text-[#E7C796]">
              Workflow de la Vidéo Active · Suivi en Direct sous l’Éditeur
            </p>
            <h3 className="font-display text-lg font-semibold text-white">
              Pipeline Vidéo : {project.name || 'Projet en cours'} ({pct}% prêt)
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('workflows-app')}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/35 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/10 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Workflows V3.5 (App Entière)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNodalCanvas((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
          >
            <Workflow className="h-3.5 w-3.5" />
            <span>{showNodalCanvas ? 'Masquer graphe vidéo' : 'Ouvrir graphe nodal vidéo'}</span>
            {showNodalCanvas ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#E11D64] to-[#E7C796] transition-all duration-300"
          style={{ width: `${Math.max(12, pct)}%` }}
        />
      </div>

      {/* 6-Stage Horizontal Video Workflow Nodes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        {stages.map((st, idx) => {
          const Icon = st.icon;
          return (
            <div
              key={st.id}
              className={`relative flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                st.done
                  ? 'border-emerald-500/35 bg-emerald-950/15'
                  : 'border-white/10 bg-[#0D0B0E]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[10px] font-bold text-[#E7C796]">{st.num}</span>
                  {st.done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Icon className="h-3.5 w-3.5 text-[#A896A0]" />
                  )}
                </div>
                <p className="text-xs font-bold text-white leading-tight">{st.title}</p>
                <p className="text-[10px] text-[#A896A0] truncate" title={st.detail}>
                  {st.detail}
                </p>
              </div>

              <button
                type="button"
                onClick={st.onClick}
                className="mt-2.5 inline-flex items-center justify-between rounded-md border border-white/10 bg-[#1B1418] px-2 py-1 text-[10px] font-semibold text-white hover:border-[#E11D64]/60 cursor-pointer"
              >
                <span>{st.actionLabel}</span>
                <ArrowRight className="h-3 w-3 text-[#E7C796]" />
              </button>

              {idx < stages.length - 1 && (
                <span
                  aria-hidden="true"
                  className="hidden lg:block absolute -right-2 top-1/2 -translate-y-1/2 z-10 text-[#E7C796]/60 text-xs font-bold"
                >
                  →
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Expandable Nodal Video Workflow right under Editor */}
      {showNodalCanvas && (
        <div className="pt-4 border-t border-white/10">
          <N8nWorkflowStudio
            project={project}
            selectedProvider={selectedProvider}
            onLoadWorkflowRunToEditor={onLoadWorkflowRunToEditor}
          />
        </div>
      )}
    </section>
  );
}
