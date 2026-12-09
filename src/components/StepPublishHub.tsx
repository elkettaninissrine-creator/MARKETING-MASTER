import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Film,
  Loader2,
  Share2,
  Sparkles,
} from 'lucide-react';
import { buildExportPackText, buildPlatformPosts } from '../data/presets';
import { FreeProviderId, generateAiMarketingPack, RouterMeta } from '../services/studioApi';
import { AdFormat, CampaignProject, PlatformPost } from '../types/campaign';
import { ExportStatus } from './VideoStage';
import { PublishSchedulerPanel } from './PublishSchedulerPanel';

interface StepPublishHubProps {
  project: CampaignProject;
  selectedProvider: FreeProviderId;
  exportStatus: ExportStatus;
  publishRefreshKey?: number;
  onJumpToStudioWithFormat: (format: AdFormat, autoExport?: boolean) => void;
  onBackToStudio: () => void;
}

export function StepPublishHub({
  project,
  selectedProvider,
  exportStatus,
  publishRefreshKey = 0,
  onJumpToStudioWithFormat,
  onBackToStudio,
}: StepPublishHubProps) {
  const [aiOverrides, setAiOverrides] = useState<Record<
    string,
    { headline?: string; caption?: string; hashtags?: string; quickReply?: string }
  > | null>(null);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMeta, setAiMeta] = useState<RouterMeta | null>(null);

  const posts = buildPlatformPosts(project, aiOverrides);
  const [activePlatformId, setActivePlatformId] = useState<PlatformPost['id']>('tiktok');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedPlatforms, setCopiedPlatforms] = useState<string[]>([]);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const activePost = posts.find((p) => p.id === activePlatformId) || posts[0];

  const handleGenerateAiCopy = async () => {
    setGeneratingAi(true);
    setAiError(null);
    try {
      const res = await generateAiMarketingPack({
        brief: {
          ...project.brief,
          productName: project.brief.productName || project.name || 'Mon Produit',
        },
        script: project.script,
        language: project.language,
        provider: selectedProvider,
      });
      setAiOverrides(res.marketing);
      setAiMeta(res.meta);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Impossible de générer le pack marketing IA.');
    } finally {
      setGeneratingAi(false);
    }
  };

  const copyText = async (text: string, key: string, platformId?: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedKey(key);
    if (platformId && !copiedPlatforms.includes(platformId)) {
      setCopiedPlatforms((prev) => [...prev, platformId]);
    }
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDownloadPack = () => {
    const content = buildExportPackText(project, aiOverrides);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const slug =
      project.brief.brandName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'campagne';
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}-pack-marketing-multi-plateformes.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleNativeShare = async () => {
    const fullText = [activePost.headline, activePost.caption, activePost.hashtags]
      .filter(Boolean)
      .join('\n\n');

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${project.brief.brandName || 'Campagne'} — ${project.brief.productName || 'Vidéo'}`,
          text: fullText,
        });
        setShareFeedback('Partagé avec succès');
        setTimeout(() => setShareFeedback(null), 2500);
        return;
      } catch {
        // User cancelled or blocked
      }
    }
    await copyText(fullText, `share-${activePost.id}`, activePost.id);
    setShareFeedback('Texte copié pour partage immédiat');
    setTimeout(() => setShareFeedback(null), 2500);
  };

  const fullActiveCopy = [activePost.headline, activePost.caption, activePost.hashtags]
    .filter(Boolean)
    .join('\n\n');

  const checklist = [
    {
      label: 'Produit & prix renseignés',
      done: Boolean(project.brief.productName.trim() && project.brief.heroPrice.trim()),
    },
    {
      label: 'Contact / lien configuré',
      done: Boolean(project.brief.contactValue.trim()),
    },
    {
      label: 'Vidéo exportée',
      done: Boolean(exportStatus.lastUrl),
    },
    {
      label: 'Textes copiés pour diffusion',
      done: copiedPlatforms.length > 0,
    },
  ];
  const readyCount = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1.5">
            Étape 5 · Publication & Marketing Multi-Plateformes · 6 réseaux prêts
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight text-balance">
            Optimisez et publiez sur toutes les plateformes
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToStudio}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#140F12] px-3.5 text-xs font-semibold text-[#D6C6CE] transition-colors hover:border-white/25 hover:text-white cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Éditeur</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateAiCopy}
            disabled={generatingAi}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E7C796]/45 bg-[#1A1317] px-4 text-xs font-semibold text-[#E7C796] transition-colors hover:bg-[#E7C796]/10 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {generatingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{generatingAi ? 'Optimisation IA...' : 'Optimiser les 6 réseaux (IA Gratuite)'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPack}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#140F12] px-3.5 text-xs font-semibold text-white transition-colors hover:border-white/25 cursor-pointer whitespace-nowrap"
          >
            <FileText className="h-4 w-4" />
            <span>Pack (.txt)</span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
          >
            <Share2 className="h-4 w-4" />
            <span>Partager</span>
          </button>
        </div>
      </div>

      {aiError && <p className="text-xs text-rose-400">{aiError}</p>}
      {aiMeta && (
        <p className="text-xs text-[#A896A0] tabular-nums">
          Pack marketing optimisé via <strong className="text-[#E7C796]">{aiMeta.providerName}</strong> ({aiMeta.model}) · {aiMeta.latencyMs} ms
        </p>
      )}
      {shareFeedback && <p className="text-xs font-medium text-[#E7C796]">{shareFeedback}</p>}

      {/* Manual & Automatic Ad Publication Scheduler right inside 4. Publier */}
      <PublishSchedulerPanel
        project={project}
        selectedProvider={selectedProvider}
        defaultHeadline={activePost.headline || ''}
        defaultCaption={activePost.caption || ''}
        defaultHashtags={activePost.hashtags || ''}
        refreshTrigger={publishRefreshKey}
      />

      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#140F12] border border-white/8 rounded-lg w-fit">
        {posts.map((post) => {
          const active = post.id === activePlatformId;
          return (
            <button
              key={post.id}
              type="button"
              onClick={() => setActivePlatformId(post.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'bg-[#E11D64] text-white' : 'text-[#B7A6AF] hover:text-white'
              }`}
            >
              {post.platform}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/8 pb-4 mb-5">
              <div>
                <h2 className="text-lg font-semibold text-white">{activePost.platform}</h2>
                <p className="text-xs text-[#A896A0] mt-0.5">{activePost.aspectHint}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onJumpToStudioWithFormat(activePost.recommendedFormat, false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-medium text-[#E6DCE0] transition-colors hover:border-[#E7C796]/50 hover:text-white cursor-pointer whitespace-nowrap"
                >
                  <Film className="h-3.5 w-3.5 text-[#E7C796]" />
                  <span>Adapter en {activePost.recommendedFormat}</span>
                </button>

                <button
                  type="button"
                  onClick={() => copyText(fullActiveCopy, `main-${activePost.id}`, activePost.id)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
                >
                  {copiedKey === `main-${activePost.id}` ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copié</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copier tout</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {activePost.headline && (
              <div className="mb-4 border-b border-white/6 pb-4">
                <span className="block text-[11px] font-medium text-[#A896A0] mb-1">
                  Titre / Headline
                </span>
                <p
                  dir={activePost.dir}
                  className={`text-base font-semibold text-white ${
                    activePost.dir === 'rtl' ? 'font-arabic text-right' : 'text-left'
                  }`}
                >
                  {activePost.headline}
                </p>
              </div>
            )}

            <div className="mb-4">
              <div className="flex items-center justify-between text-[11px] text-[#A896A0] mb-2">
                <span>Texte de publication</span>
                <span className="tabular-nums">{activePost.caption.length} caractères</span>
              </div>
              <pre
                dir={activePost.dir}
                className={`whitespace-pre-wrap leading-relaxed text-[15px] text-[#F4ECEF] ${
                  activePost.dir === 'rtl' ? 'font-arabic text-right' : 'font-sans text-left'
                }`}
              >
                {activePost.caption}
              </pre>
            </div>

            {activePost.hashtags && (
              <div className="border-t border-white/8 pt-4">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-medium text-[#A896A0]">Hashtags</span>
                  <button
                    type="button"
                    onClick={() => copyText(activePost.hashtags, `tags-${activePost.id}`, activePost.id)}
                    className="text-xs font-medium text-[#E7C796] hover:underline cursor-pointer"
                  >
                    {copiedKey === `tags-${activePost.id}` ? 'Copiés' : 'Copier'}
                  </button>
                </div>
                <p className="text-xs text-[#D6C6CE] leading-relaxed">{activePost.hashtags}</p>
              </div>
            )}

            {activePost.actionUrl && (
              <div className="mt-5 border-t border-white/8 pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[11px] text-[#A896A0]">
                    Lien direct WhatsApp Click-to-Chat
                  </span>
                  <p className="text-xs font-mono text-[#E7C796] truncate max-w-md mt-0.5">
                    {activePost.actionUrl}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(activePost.actionUrl!, 'wa-link', 'whatsapp')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-medium text-white hover:border-white/30 cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === 'wa-link' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedKey === 'wa-link' ? 'Lien copié' : 'Copier le lien'}</span>
                  </button>
                  <a
                    href={activePost.actionUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 px-3 text-xs font-medium text-[#E7C796] hover:bg-[#E7C796]/10 whitespace-nowrap"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Tester</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {activePost.quickReply && (
            <div className="rounded-xl bg-[#140F12] border border-white/8 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-4 mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-white">Réponse rapide client</h3>
                  <p className="text-xs text-[#A896A0] mt-0.5">
                    Message prêt à envoyer dès qu’un prospect vous écrit.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => copyText(activePost.quickReply!, 'wa-reply', 'whatsapp')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/12 bg-[#1B1418] px-3.5 text-xs font-semibold text-white hover:border-[#E11D64]/60 cursor-pointer whitespace-nowrap"
                >
                  {copiedKey === 'wa-reply' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#E7C796]" />
                      <span>Copié</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copier</span>
                    </>
                  )}
                </button>
              </div>

              <pre
                dir={activePost.dir}
                className={`whitespace-pre-wrap leading-relaxed text-[15px] text-[#F4ECEF] ${
                  activePost.dir === 'rtl' ? 'font-arabic text-right' : 'font-sans text-left'
                }`}
              >
                {activePost.quickReply}
              </pre>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Contrôle de publication</h3>
              <span className="font-mono text-xs text-[#E7C796] tabular-nums">
                {readyCount} / {checklist.length}
              </span>
            </div>

            <ul className="space-y-3">
              {checklist.map((item) => (
                <li key={item.label} className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      item.done
                        ? 'border-[#E11D64] bg-[#E11D64]/20 text-[#F43F7E]'
                        : 'border-white/15 text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                  </span>
                  <span className={item.done ? 'text-white' : 'text-[#9B8992]'}>{item.label}</span>
                </li>
              ))}
            </ul>

            {exportStatus.lastUrl ? (
              <a
                href={exportStatus.lastUrl}
                download={`${project.brief.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'video'}-pub.${exportStatus.ext}`}
                className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] text-xs font-semibold text-white transition-colors hover:bg-[#C81757]"
              >
                <Download className="h-4 w-4" />
                <span>
                  Télécharger ({exportStatus.format || project.format} · {exportStatus.ext.toUpperCase()})
                </span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onJumpToStudioWithFormat(activePost.recommendedFormat, true)}
                className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] text-xs font-semibold text-white transition-colors hover:bg-[#C81757] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Exporter en {activePost.recommendedFormat}</span>
              </button>
            )}
          </div>

          <div className="rounded-xl bg-[#140F12] border border-white/8 p-6">
            <h3 className="text-sm font-semibold text-white mb-1.5">Formats recommandés</h3>
            <p className="text-xs text-[#9B8992] mb-4">
              Basculez le montage vers n’importe quel ratio en un clic.
            </p>

            <div className="space-y-2">
              {(
                [
                  { fmt: '9:16', target: 'TikTok · Reels · Shorts' },
                  { fmt: '4:5', target: 'Instagram & Facebook Feed' },
                  { fmt: '1:1', target: 'Carrousel Meta · LinkedIn' },
                  { fmt: '16:9', target: 'YouTube · Site Web' },
                ] as const
              ).map((row) => (
                <button
                  key={row.fmt}
                  type="button"
                  onClick={() => onJumpToStudioWithFormat(row.fmt, false)}
                  className="flex w-full items-center justify-between rounded-lg border border-white/8 bg-[#1A1317] px-3 py-2.5 text-left transition-colors hover:border-[#E11D64]/50 cursor-pointer"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-white tabular-nums">{row.fmt}</span>
                    <span className="ml-2 text-[11px] text-[#A896A0]">{row.target}</span>
                  </div>
                  <span className="text-[11px] font-medium text-[#E7C796] shrink-0">Ouvrir</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
