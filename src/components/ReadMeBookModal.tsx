import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  FileText,
  Film,
  Loader2,
  Play,
  Search,
  Terminal,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppFeatureChapter,
  buildMultiPagePdfFromCanvases,
  FULL_APP_BOOK_CHAPTERS,
  generateCompleteManualDocxBlob,
  generateCompleteManualJsPdfBlob,
  generateCompleteReadmeMarkdown,
  generateFullAppDemoVideoBlob,
  renderChapterScreenToCanvas,
} from '../utils/bookPdfAndVideoGenerator';
import { saveWorkspaceFile } from '../services/studioApi';

interface ReadMeBookModalProps {
  open: boolean;
  onClose: () => void;
}

export function ReadMeBookModal({ open, onClose }: ReadMeBookModalProps) {
  const [activeTab, setActiveTab] = useState<'book' | 'pdf_screens' | 'video_walkthrough'>('book');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChapterId, setActiveChapterId] = useState(FULL_APP_BOOK_CHAPTERS[0].id);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // PDF Screen Previews & Generator state
  const [screenPreviewUrls, setScreenPreviewUrls] = useState<Record<string, string>>({});
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  // Full Descriptive Video Generator state (.webm 1280x720 + Voiceover narration)
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [videoProgressText, setVideoProgressText] = useState<string>('');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [videoDurationMode, setVideoDurationMode] = useState<'fast' | 'standard' | 'cinematic'>('fast');
  const [enableVoiceNarration, setEnableVoiceNarration] = useState(true);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FULL_APP_BOOK_CHAPTERS;
    return FULL_APP_BOOK_CHAPTERS.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        ch.subtitle.toLowerCase().includes(q) ||
        ch.screenTitle.toLowerCase().includes(q) ||
        ch.howToSteps.some((s) => s.toLowerCase().includes(q)) ||
        ch.callouts.some(
          (c) => c.label.toLowerCase().includes(q) || c.detail.toLowerCase().includes(q)
        )
    );
  }, [searchQuery]);

  useEffect(() => {
    if (!open) return;
    const map: Record<string, string> = {};
    for (const ch of FULL_APP_BOOK_CHAPTERS) {
      const c = renderChapterScreenToCanvas(ch);
      map[ch.id] = c.toDataURL('image/jpeg', 0.9);
    }
    setScreenPreviewUrls(map);
  }, [open]);

  if (!open) return null;

  const selected: AppFeatureChapter =
    filteredChapters.find((c) => c.id === activeChapterId) ||
    filteredChapters[0] ||
    FULL_APP_BOOK_CHAPTERS[0];

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => setCopiedCmd(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadIllustratedPdf = async () => {
    setGeneratingPdf(true);
    setPdfNotice(null);
    try {
      try {
        const check = await fetch('/api/release/download-pdf', { method: 'HEAD' });
        if (check.ok) {
          window.location.href = '/api/release/download-pdf';
          setPdfNotice('Manuel PDF officiel (14 pages avec écrans HD) téléchargé depuis le Studio !');
          return;
        }
      } catch {
        // fallback
      }

      const pdfBlob = await generateCompleteManualJsPdfBlob();
      const url = URL.createObjectURL(pdfBlob);
      const filename = 'HEYDERN_MANUEL_COMPLET.pdf';
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = String(reader.result || '');
        void saveWorkspaceFile({
          folder: '06_exports',
          filename,
          base64,
        }).catch(() => {});
      };
      reader.readAsDataURL(pdfBlob);

      setPdfNotice(
        `Livre-Manuel PDF (${FULL_APP_BOOK_CHAPTERS.length} chapitres + page de garde + table des matières + écrans HD) téléchargé et archivé dans 06_exports/${filename} !`
      );
    } catch (err) {
      setPdfNotice(err instanceof Error ? err.message : 'Erreur génération PDF.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleDownloadWordManual = async () => {
    setGeneratingPdf(true);
    setPdfNotice(null);
    try {
      try {
        const check = await fetch('/api/release/download-docx', { method: 'HEAD' });
        if (check.ok) {
          window.location.href = '/api/release/download-docx';
          setPdfNotice('Documentation Word (.docx) officielle téléchargée avec succès !');
          return;
        }
      } catch {
        // fallback
      }

      const docxBlob = await generateCompleteManualDocxBlob();
      const url = URL.createObjectURL(docxBlob);
      const filename = 'HEYDERN_DOCUMENTATION.docx';
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setPdfNotice(`Documentation Word (${filename}) téléchargée avec succès !`);
    } catch (err) {
      setPdfNotice(err instanceof Error ? err.message : 'Erreur génération Word.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleDownloadVisualScreensPdf = () => {
    const canvases = FULL_APP_BOOK_CHAPTERS.map((ch) => renderChapterScreenToCanvas(ch));
    const pdfBlob = buildMultiPagePdfFromCanvases(canvases);
    const url = URL.createObjectURL(pdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HEYDERN_SCREENS_ILLUSTRES.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleDownloadMarkdownBook = async () => {
    const filename = 'README_HEYDERN_COMPLET.md';
    try {
      const resp = await fetch('/api/release/readme');
      const mdContent = resp.ok ? await resp.text() : generateCompleteReadmeMarkdown();
      const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setPdfNotice(`Fichier README complet (${filename}) téléchargé avec succès !`);
    } catch {
      const blob = new Blob([generateCompleteReadmeMarkdown()], {
        type: 'text/markdown;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
  };

  const handleGenerateDescriptiveVideo = async () => {
    setRecordingVideo(true);
    setGeneratedVideoUrl(null);
    const msMap = { fast: 2500, standard: 4500, cinematic: 7000 };
    const chapterDuration = msMap[videoDurationMode];
    const totalEstSec = Math.round((chapterDuration * FULL_APP_BOOK_CHAPTERS.length) / 1000);

    setVideoProgressText(
      `Initialisation du moteur vidéo Full HD 1920×1080 (${FULL_APP_BOOK_CHAPTERS.length} chapitres · ~${totalEstSec}s)...`
    );
    try {
      const result = await generateFullAppDemoVideoBlob({
        durationPerChapterMs: chapterDuration,
        enableVoiceNarration,
        canvasElement: videoCanvasRef.current,
        onProgress: (_pct, txt) => setVideoProgressText(txt),
      });

      const vUrl = URL.createObjectURL(result.blob);
      setGeneratedVideoUrl(vUrl);
      const filename = `HEYDERN_DEMO_COMPLETE.${result.extension}`;
      setVideoProgressText(
        `Vidéo descriptive complète (${result.durationSec}s · 1920×1080 Full HD · ${result.extension.toUpperCase()}) générée et archivée dans 02_videos/${filename} !`
      );

      const a = document.createElement('a');
      a.href = vUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = String(reader.result || '');
        void saveWorkspaceFile({
          folder: '02_videos',
          filename,
          base64,
        }).catch(() => {});
      };
      reader.readAsDataURL(result.blob);
    } catch (err) {
      setVideoProgressText(
        err instanceof Error ? err.message : 'Erreur lors de la génération vidéo.'
      );
    } finally {
      setRecordingVideo(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="flex h-[90vh] w-full max-w-6xl flex-col rounded-2xl border border-white/14 bg-[#140F12] shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 bg-[#0D0B0E] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D64]/20 text-[#E11D64]">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-white">
                Livre-Manuel Complet, PDF Illustré avec Screens & Vidéo Descriptive HD
              </h2>
              <p className="text-xs text-[#E7C796]">
                HEYDERN — AI Video, Streaming &amp; Business Studio · Guide Intégral + PDF Screens (.pdf) + Vidéo Walkthrough (.webm)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadIllustratedPdf()}
              disabled={generatingPdf}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {generatingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5" />
              )}
              <span>Télécharger PDF avec Screens (.pdf)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('video_walkthrough');
                void handleGenerateDescriptiveVideo();
              }}
              disabled={recordingVideo}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/50 bg-[#1B1418] px-3.5 text-xs font-bold text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-50 cursor-pointer"
            >
              {recordingVideo ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Film className="h-3.5 w-3.5" />
              )}
              <span>Générer Vidéo Descriptive (.webm)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadWordManual()}
              disabled={generatingPdf}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#140F12] px-3 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Word (.docx)</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadVisualScreensPdf}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#140F12] px-3 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Screens (.pdf)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadMarkdownBook()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/14 bg-[#140F12] px-3 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>README (.md)</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#A896A0] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 bg-[#120D10] px-6 py-2.5">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'book', label: '1. Livre-Manuel & Screens Interactifs', icon: BookOpen },
                { id: 'pdf_screens', label: '2. Galerie PDF avec Screens Descriptifs (.PDF)', icon: FileText },
                { id: 'video_walkthrough', label: '3. Vidéo Descriptive Complète (.WEBM HD)', icon: Film },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    activeTab === t.id
                      ? 'bg-[#E11D64] text-white'
                      : 'text-[#B7A6AF] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#9B8992]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une fonctionnalité (DaVinci, n8n, EXE, APK, API UNI)..."
              className="h-8 w-64 rounded-md border border-white/10 bg-[#0D0B0E] px-2.5 text-xs text-white focus:border-[#E11D64] focus:outline-none"
            />
          </div>
        </div>

        {pdfNotice && (
          <div className="border-b border-emerald-500/30 bg-emerald-950/30 px-6 py-2 text-xs text-emerald-200">
            {pdfNotice}
          </div>
        )}

        {/* TAB 1: INTERACTIVE BOOK + ANNOTATED SCREEN FOR EACH CHAPTER */}
        {activeTab === 'book' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-hidden">
            {/* Chapters Sidebar */}
            <div className="lg:col-span-4 border-r border-white/8 overflow-y-auto p-4 space-y-1.5 bg-[#0D0B0E]">
              <p className="text-[11px] font-semibold text-[#8F7D86] px-2 pb-2 uppercase tracking-wider">
                Chapitres du Livre ({filteredChapters.length})
              </p>
              {filteredChapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChapterId(ch.id)}
                  className={`flex w-full flex-col items-start rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected.id === ch.id
                      ? 'bg-[#E11D64] text-white'
                      : 'text-[#C7B6BF] hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <span className="text-xs font-semibold">{ch.title}</span>
                  <span
                    className={`text-[10px] mt-0.5 line-clamp-1 ${
                      selected.id === ch.id ? 'text-white/80' : 'text-[#8F7D86]'
                    }`}
                  >
                    {ch.subtitle}
                  </span>
                </button>
              ))}
            </div>

            {/* Chapter Content + Annotated Screen */}
            <div className="lg:col-span-8 overflow-y-auto p-6 space-y-5">
              <div>
                <span className="inline-block rounded bg-[#E11D64]/20 px-2 py-0.5 text-[10px] font-bold text-[#E7C796] mb-1">
                  {selected.badge}
                </span>
                <h3 className="font-display text-2xl font-bold text-white">{selected.title}</h3>
                <p className="text-xs text-[#E7C796] mt-1">{selected.subtitle}</p>
              </div>

              {/* Annotated UI Screen Preview */}
              {screenPreviewUrls[selected.id] && (
                <div className="rounded-xl border border-white/12 bg-[#0D0B0E] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#E7C796]">{selected.screenTitle}</span>
                    <a
                      href={screenPreviewUrls[selected.id]}
                      download={`Screen_Chapitre_${selected.number}.jpg`}
                      className="text-[11px] text-white hover:text-[#E7C796] underline"
                    >
                      Télécharger ce Screen HD (.jpg)
                    </a>
                  </div>
                  <img
                    src={screenPreviewUrls[selected.id]}
                    alt={selected.screenTitle}
                    className="w-full rounded-lg border border-white/10"
                  />
                </div>
              )}

              {/* Numbered Callouts Legend */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selected.callouts.map((c) => (
                  <div
                    key={c.num}
                    className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3.5 flex items-start gap-3"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E11D64] text-xs font-bold text-white">
                      {c.num}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-white">{c.label}</p>
                      <p className="text-[11px] text-[#B7A6AF] mt-0.5">{c.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Step-by-Step Instructions */}
              <div className="rounded-xl border border-white/8 bg-[#0D0B0E] p-4 space-y-2.5">
                <h4 className="text-sm font-bold text-[#E7C796]">
                  Comment utiliser cette fonctionnalité pas-à-pas :
                </h4>
                <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#D6C6CE]">
                  {selected.howToSteps.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
                {selected.command && (
                  <div className="rounded-lg border border-white/10 bg-[#080608] px-3 py-2 flex items-center justify-between gap-2 mt-2">
                    <code className="font-mono text-[11px] text-emerald-300 flex items-center gap-2 overflow-x-auto">
                      <Terminal className="h-3.5 w-3.5 shrink-0 text-[#E7C796]" />
                      {selected.command}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyCommand(selected.command!)}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 text-[10px] text-white hover:bg-white/10 shrink-0 cursor-pointer"
                    >
                      {copiedCmd === selected.command ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3 text-[#E7C796]" />
                      )}
                      <span>{copiedCmd === selected.command ? 'Copié' : 'Copier'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FULL ILLUSTRATED PDF SCREENS GALLERY */}
        {activeTab === 'pdf_screens' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="rounded-xl border border-[#E7C796]/40 bg-[#0D0B0E] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Aperçu de toutes les Pages du PDF Illustré avec Screens Descriptifs (1280×720 HD)
                </h3>
                <p className="text-xs text-[#A896A0]">
                  Chaque page contient l’écran annoté avec repères numérotés (1, 2, 3, 4) et les instructions pas-à-pas pour utiliser l’application.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDownloadIllustratedPdf()}
                disabled={generatingPdf}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Télécharger le PDF Complet (.pdf)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FULL_APP_BOOK_CHAPTERS.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{ch.title}</span>
                    <span className="font-mono text-[11px] text-[#E7C796]">Page {ch.number}</span>
                  </div>
                  {screenPreviewUrls[ch.id] && (
                    <img
                      src={screenPreviewUrls[ch.id]}
                      alt={ch.screenTitle}
                      className="w-full rounded-lg border border-white/10"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: FULL DESCRIPTIVE VIDEO GENERATOR (.WEBM HD) */}
        {activeTab === 'video_walkthrough' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            <div className="rounded-xl border border-[#E11D64]/40 bg-[#0D0B0E] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>Générateur de Vidéo Démo 1080p Full HD (100 % des Options &amp; Modules)</span>
                    <span className="rounded bg-[#E11D64] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                      12 Chapitres
                    </span>
                  </h3>
                  <p className="text-xs text-[#A896A0] mt-0.5">
                    Génère et enregistre en temps réel une vidéo 1920×1080 Full HD présentant chaque écran (12 chapitres), ses repères numérotés, ses instructions, bande audio synthétisée et narration vocale, sauvegardée dans <code className="text-[#E7C796] font-mono">02_videos/</code>.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleGenerateDescriptiveVideo()}
                    disabled={recordingVideo}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer shadow-lg"
                  >
                    {recordingVideo ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4 fill-white" />
                    )}
                    <span>
                      {recordingVideo
                        ? 'Enregistrement 1080p en cours...'
                        : 'Lancer & Télécharger la Vidéo Démo (.webm)'}
                    </span>
                  </button>

                  {generatedVideoUrl && (
                    <a
                      href={generatedVideoUrl}
                      download="HEYDERN_DEMO_COMPLETE.webm"
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3.5 text-xs font-bold text-emerald-300 hover:bg-emerald-900/50"
                    >
                      <Download className="h-4 w-4" />
                      <span>Télécharger Vidéo (.WEBM)</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Rendu Presets & Voiceover Settings */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#E7C796]">Durée de Présentation :</span>
                  {(
                    [
                      { id: 'fast', label: 'Rapide (~30s · 2.5s/ch)' },
                      { id: 'standard', label: 'Standard (~54s · 4.5s/ch)' },
                      { id: 'cinematic', label: 'Cinéma (~84s · 7s/ch)' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setVideoDurationMode(p.id)}
                      disabled={recordingVideo}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        videoDurationMode === p.id
                          ? 'bg-[#E11D64] text-white'
                          : 'border border-white/10 bg-[#140F12] text-[#A896A0] hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-white cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableVoiceNarration}
                    onChange={(e) => setEnableVoiceNarration(e.target.checked)}
                    disabled={recordingVideo}
                    className="rounded border-white/20 bg-[#140F12] text-[#E11D64] focus:ring-[#E11D64]"
                  />
                  <span>Narration Vocale IA (Synthèse vocale multilingue FR)</span>
                </label>
              </div>

              {/* Instant Deliverables Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-white/8 bg-[#140F12] p-3">
                <span className="text-xs text-[#C8B9C1]">
                  📄 <strong className="text-white">Livrables Documentaires Complets Déjà Prêts :</strong> Word (.docx) &amp; Manuel PDF (14 pages)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadWordManual()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E7C796]/40 bg-[#1B1418] px-2.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/20 cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>Word (.DOCX)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadIllustratedPdf()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E11D64]/50 bg-[#E11D64]/20 px-2.5 text-xs font-semibold text-white hover:bg-[#E11D64]/35 cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>Manuel PDF (.PDF)</span>
                  </button>
                </div>
              </div>
            </div>

            {videoProgressText && (
              <div className="rounded-lg border border-[#E7C796]/35 bg-[#0D0B0E] px-4 py-2.5 text-xs font-semibold text-[#E7C796] flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[#E11D64]" />
                <span>{videoProgressText}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 space-y-2">
                <p className="text-xs font-semibold text-[#E7C796]">
                  Moniteur Canvas d’Enregistrement Direct (1920×1080 Full HD)
                </p>
                <canvas
                  ref={videoCanvasRef}
                  width={1920}
                  height={1080}
                  className="w-full rounded-lg border border-white/10 bg-black"
                />
              </div>

              {generatedVideoUrl && (
                <div className="rounded-xl border border-emerald-500/35 bg-[#0D0B0E] p-3 space-y-2">
                  <p className="text-xs font-semibold text-emerald-400">
                    Lecteur Vidéo Descriptive Générée (.webm)
                  </p>
                  <video
                    src={generatedVideoUrl}
                    controls
                    autoPlay
                    className="w-full rounded-lg border border-white/10 bg-black"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
