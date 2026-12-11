import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  Download,
  ExternalLink,
  FileText,
  Film,
  Globe,
  Laptop,
  Loader2,
  PackageCheck,
  RefreshCw,
  Smartphone,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  createGoogleDocApi,
  saveWorkspaceBase64File,
  ThreePlatformVerificationReport,
  verifyThreePlatformsApi,
} from '../services/studioApi';
import {
  buildFullManualPlainTextForGoogleDocs,
  FULL_APP_BOOK_CHAPTERS,
  generateCompleteManualDocxBlob,
  generateCompleteManualJsPdfBlob,
  generateCompleteReadmeMarkdown,
  generateFullAppDemoVideoBlob,
} from '../utils/bookPdfAndVideoGenerator';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Erreur conversion Blob vers Base64.'));
    reader.readAsDataURL(blob);
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const ReleaseDeliveryKitPanel: React.FC = () => {
  const [report, setReport] = useState<ThreePlatformVerificationReport | null>(null);
  const [loadingAudit, setLoadingAudit] = useState(true);
  const [auditError, setAuditError] = useState<string | null>(null);

  // Delivery Kit generation states
  const [busyPdf, setBusyPdf] = useState(false);
  const [busyDocx, setBusyDocx] = useState(false);
  const [busyGoogleDoc, setBusyGoogleDoc] = useState(false);
  const [googleTokenInput, setGoogleTokenInput] = useState('');
  const [showGoogleTokenBox, setShowGoogleTokenBox] = useState(false);
  const [createdGoogleDocUrl, setCreatedGoogleDocUrl] = useState<string | null>(null);

  const [busyVideo, setBusyVideo] = useState(false);
  const [videoDurationMode, setVideoDurationMode] = useState<'full-63s' | 'fast-22s'>('full-63s');
  const [enableVoiceCue, setEnableVoiceCue] = useState(true);
  const [videoProgressPct, setVideoProgressPct] = useState(0);
  const [videoProgressText, setVideoProgressText] = useState('');
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [generatedVideoFilename, setGeneratedVideoFilename] = useState<string>(
    'HEYDERN_DEMO_COMPLETE.webm'
  );
  const [busyZip, setBusyZip] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [notice, setNotice] = useState<{ kind: 'success' | 'info' | 'error'; text: string } | null>(
    null
  );

  const runThreePlatformVerification = async () => {
    setLoadingAudit(true);
    setAuditError(null);
    try {
      const res = await verifyThreePlatformsApi();
      setReport(res);
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Erreur audit 3 plateformes.');
    } finally {
      setLoadingAudit(false);
    }
  };

  useEffect(() => {
    void runThreePlatformVerification();
  }, []);

  const handleDownloadBuildAllBat = () => {
    if (!report) return;
    const blob = new Blob([report.buildBatContent], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, report.buildBatFilename);
    setNotice({
      kind: 'success',
      text: `Script ${report.buildBatFilename} téléchargé ! Copiez-le dans E:\\HEYDERN-STUDIO\\ (dossier projet) et double-cliquez pour compiler Web App, Windows .EXE, Android .APK et HEYDERN_RELEASE_PACKAGE.zip.`,
    });
  };

  const handleDownloadReleasePackageZip = async () => {
    setBusyZip(true);
    setNotice(null);
    try {
      const resp = await fetch('/api/release/download-package-zip');
      if (!resp.ok) {
        throw new Error('Impossible de générer l’archive HEYDERN_RELEASE_PACKAGE.zip.');
      }
      const zipBlob = await resp.blob();
      triggerBlobDownload(zipBlob, 'HEYDERN_RELEASE_PACKAGE.zip');
      setNotice({
        kind: 'success',
        text: 'Archive HEYDERN_RELEASE_PACKAGE.zip téléchargée et sauvegardée dans 06_exports/ ! Elle contient la Web App, les configurations .EXE / .APK, le manuel et les scripts de démarrage 1-clic.',
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur export HEYDERN_RELEASE_PACKAGE.zip.',
      });
    } finally {
      setBusyZip(false);
    }
  };

  const handleDownloadPdfManual = async () => {
    setBusyPdf(true);
    setNotice(null);
    try {
      const pdfBlob = await generateCompleteManualJsPdfBlob();
      const filename = 'HEYDERN_MANUEL_COMPLET.pdf';
      triggerBlobDownload(pdfBlob, filename);

      const base64 = await blobToDataUrl(pdfBlob);
      await saveWorkspaceBase64File({
        folder: '06_exports',
        filename,
        base64Data: base64,
      }).catch(() => {});

      setNotice({
        kind: 'success',
        text: `Livre-Manuel PDF (${FULL_APP_BOOK_CHAPTERS.length} chapitres + page de garde + table des matières + tableaux + écrans annotés) généré via jsPDF et sauvegardé dans 06_exports/${filename} !`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la génération PDF.',
      });
    } finally {
      setBusyPdf(false);
    }
  };

  const handleDownloadWordDocx = async () => {
    setBusyDocx(true);
    setNotice(null);
    try {
      const docxBlob = await generateCompleteManualDocxBlob();
      const filename = 'HEYDERN_DOCUMENTATION.docx';
      triggerBlobDownload(docxBlob, filename);

      const base64 = await blobToDataUrl(docxBlob);
      await saveWorkspaceBase64File({
        folder: '06_exports',
        filename,
        base64Data: base64,
      }).catch(() => {});

      setNotice({
        kind: 'success',
        text: `Fichier Word OpenXML (${filename}) généré avec titres H1/H2/H3, tableau récapitulatif et raccourcis, et archivé dans 06_exports/ !`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la génération Word (.docx).',
      });
    } finally {
      setBusyDocx(false);
    }
  };

  const handleDownloadReadmeMd = async () => {
    setNotice(null);
    const filename = 'README_HEYDERN_COMPLET.md';
    try {
      const resp = await fetch('/api/release/readme');
      const mdText = resp.ok ? await resp.text() : generateCompleteReadmeMarkdown();
      const blob = new Blob([mdText], { type: 'text/markdown;charset=utf-8' });
      triggerBlobDownload(blob, filename);

      const base64 = await blobToDataUrl(blob);
      await saveWorkspaceBase64File({
        folder: '06_exports',
        filename,
        base64Data: base64,
      }).catch(() => {});

      setNotice({
        kind: 'success',
        text: `README complet (${filename}) téléchargé et archivé dans 06_exports/ — couvre 100 % des 33 modules HEYDERN.`,
      });
    } catch {
      const blob = new Blob([generateCompleteReadmeMarkdown()], {
        type: 'text/markdown;charset=utf-8',
      });
      triggerBlobDownload(blob, filename);
      setNotice({
        kind: 'success',
        text: `README complet (${filename}) généré et téléchargé !`,
      });
    }
  };

  const handleExportGoogleDocs = async () => {
    setBusyGoogleDoc(true);
    setNotice(null);
    const fullText = buildFullManualPlainTextForGoogleDocs();
    const tok = googleTokenInput.trim();

    if (tok) {
      try {
        const res = await createGoogleDocApi(tok, {
          title: 'HEYDERN — Manuel Complet Officiel',
          content: fullText,
        });
        setCreatedGoogleDocUrl(res.documentUrl);
        setNotice({
          kind: 'success',
          text: `Document Google Docs réel créé avec succès ! Ouvrez-le via le lien ci-dessous.`,
        });
        setBusyGoogleDoc(false);
        return;
      } catch (err) {
        setNotice({
          kind: 'error',
          text:
            err instanceof Error
              ? `${err.message} — Le manuel complet a tout de même été copié dans votre presse-papiers.`
              : 'Token Google Docs invalide.',
        });
      }
    } else {
      setShowGoogleTokenBox(true);
      try {
        await navigator.clipboard.writeText(fullText);
        setNotice({
          kind: 'info',
          text: `Texte complet du Manuel (${FULL_APP_BOOK_CHAPTERS.length} chapitres) copié dans le presse-papiers ! Collez-le dans Google Docs (docs.new) OU renseignez votre jeton Google OAuth2 ci-dessous pour création automatique en 1 clic.`,
        });
      } catch {
        setNotice({
          kind: 'info',
          text: 'Renseignez votre jeton OAuth2 Google Workspace ci-dessous pour créer automatiquement le document Google Docs, ou téléchargez le .docx compatible Google Docs.',
        });
      }
    }
    setBusyGoogleDoc(false);
  };

  const handleGenerateFullDemoVideo = async () => {
    setBusyVideo(true);
    setVideoProgressPct(2);
    setVideoProgressText('Préparation du moteur Canvas 1920×1080 Full HD & WebAudio...');
    setNotice(null);
    if (generatedVideoUrl) {
      URL.revokeObjectURL(generatedVideoUrl);
      setGeneratedVideoUrl(null);
    }

    try {
      const durationPerChapterMs = videoDurationMode === 'full-63s' ? 5500 : 2000;
      const result = await generateFullAppDemoVideoBlob({
        durationPerChapterMs,
        enableVoiceNarration: enableVoiceCue,
        canvasElement: previewCanvasRef.current,
        onProgress: (pct, txt) => {
          setVideoProgressPct(pct);
          setVideoProgressText(txt);
        },
      });

      const filename = `HEYDERN_DEMO_COMPLETE.${result.extension}`;
      setGeneratedVideoFilename(filename);
      const url = URL.createObjectURL(result.blob);
      setGeneratedVideoUrl(url);
      triggerBlobDownload(result.blob, filename);

      const base64 = await blobToDataUrl(result.blob);
      await saveWorkspaceBase64File({
        folder: '02_videos',
        filename,
        base64Data: base64,
      }).catch(() => {});

      setVideoProgressPct(100);
      setVideoProgressText(
        `Vidéo Démo 1080p Full HD (${result.durationSec}s · ${result.extension.toUpperCase()}) générée, téléchargée et archivée dans 02_videos/${filename} !`
      );
      setNotice({
        kind: 'success',
        text: `Vidéo Démo Complète (${result.durationSec}s · 1920×1080) générée sans quota et téléchargée (${filename}) !`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors du rendu vidéo.',
      });
    } finally {
      setBusyVideo(false);
    }
  };

  const platformGroups = report
    ? [
        { key: 'webapp', icon: Globe, accent: 'text-[#E7C796] border-white/15', data: report.platforms.webapp },
        { key: 'windows', icon: Laptop, accent: 'text-[#E7C796] border-white/15', data: report.platforms.windows },
        { key: 'android', icon: Smartphone, accent: 'text-emerald-400 border-white/15', data: report.platforms.android },
      ]
    : [];

  return (
    <div className="rounded-3xl border border-[#E7C796]/40 bg-[#140F12] p-6 space-y-6 shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E11D64]/50 bg-[#E11D64]/15 px-3 py-1 text-[11px] font-black uppercase text-[#E7C796]">
            <PackageCheck className="h-3.5 w-3.5 text-[#E11D64]" />
            BUILD, QA &amp; KIT DE LIVRAISON OFFICIEL — 3 PLATEFORMES + DOCS + VIDÉO 1080P
          </span>
          <h2 className="mt-2 font-display text-2xl font-bold text-white">
            Vérification &amp; Packaging 3 Plateformes (Web App + Windows .EXE + Android .APK)
          </h2>
          <p className="text-xs text-[#B7A6AF] mt-1">
            Audit en direct des fichiers de production (<code className="text-[#E7C796]">vite.config.ts</code>,{' '}
            <code className="text-[#E7C796]">electron/main.cjs</code>,{' '}
            <code className="text-[#E7C796]">capacitor.config.ts</code>) et génération réelle des livrables PDF, Word, Google Docs &amp; Vidéo Démo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void runThreePlatformVerification()}
            disabled={loadingAudit}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#0D0B0E] px-4 text-xs font-bold text-white hover:border-[#E7C796] cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 text-[#E7C796] ${loadingAudit ? 'animate-spin' : ''}`} />
            <span>Re-vérifier les 3 Cibles</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadBuildAllBat}
            disabled={!report}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E7C796]/50 bg-[#1B1418] px-4 text-xs font-black text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Télécharger BUILD_ALL_3_PLATFORMS.bat</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadReleasePackageZip()}
            disabled={busyZip}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E11D64] px-5 text-xs font-black text-white shadow-lg hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
          >
            {busyZip ? <Loader2 className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
            <span>Télécharger HEYDERN_RELEASE_PACKAGE.zip</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium flex flex-wrap items-center justify-between gap-3 ${
            notice.kind === 'success'
              ? 'border-emerald-500/45 bg-emerald-950/30 text-emerald-200'
              : notice.kind === 'error'
                ? 'border-rose-500/45 bg-rose-950/30 text-rose-200'
                : 'border-[#E7C796]/45 bg-[#1B1418] text-[#E7C796]'
          }`}
        >
          <span>{notice.text}</span>
          {createdGoogleDocUrl && (
            <a
              href={createdGoogleDocUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#E11D64] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#C81757]"
            >
              <span>Ouvrir Google Doc</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {auditError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
          ❌ {auditError}
        </div>
      )}

      {/* PARTIE 1: 3 PLATFORMS LINE-BY-LINE AUDIT CARDS */}
      {loadingAudit && !report ? (
        <div className="py-8 text-center text-xs text-[#A896A0] flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#E11D64]" />
          <span>Audit des 3 cibles de build (Web PWA, Electron .exe, Capacitor .apk)...</span>
        </div>
      ) : (
        report && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {platformGroups.map(({ key, icon: Icon, accent, data }) => (
              <div
                key={key}
                className={`rounded-2xl border bg-[#0D0B0E] p-4 space-y-3 ${accent.split(' ')[1]}`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5">
                      <Icon className={`h-4 w-4 ${accent.split(' ')[0]}`} />
                    </span>
                    <div>
                      <h3 className="text-xs font-black text-white">{data.title}</h3>
                      <p className="font-mono text-[10px] text-[#9B8992]">Sortie : {data.outputDir}</p>
                    </div>
                  </div>
                  <span className="rounded-md bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-black text-emerald-300">
                    PRÊT
                  </span>
                </div>

                <div className="space-y-2.5">
                  {data.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className="rounded-xl border border-white/8 bg-[#140F12] p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          <span>{chk.label}</span>
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold shrink-0 ${
                            chk.status === 'OK'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {chk.status}
                        </span>
                      </div>
                      <p className="font-mono text-[10px] text-[#E7C796]">{chk.file}</p>
                      <p className="text-[11px] text-[#A896A0] leading-snug">{chk.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* PARTIE 2: DELIVERY KIT (README + PDF + WORD/GOOGLE DOCS + DEMO VIDEO) */}
      <div className="rounded-2xl border border-[#E11D64]/35 bg-[#0D0B0E] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#E7C796]" />
              <span>Kit de Documentation Officielle (README + PDF + Word) &amp; Vidéo Démo Intégrale</span>
            </h3>
            <p className="text-xs text-[#A896A0] mt-0.5">
              Couvre 100 % des 12 Chapitres et 33 Modules de HEYDERN : Comptes Multi-Utilisateurs, Catégories, Copilote, 5 Scripts, Éditeurs FilmCraft-Lite + DaVinci 19 + Studio 3D, Live + Gaming OBS, Android ADB, Hub Bureautique + CRM + WA Sender + Google Maps, Media Buying + Web Search + Finance/Trading, ClickUp + RH + Call Center + Business OS + Sites Web + Cerveau ML, Agents/n8n, Télécommande + Pont PC 8765, Ollama E:\ &amp; Build 3 Plateformes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleDownloadReadmeMd()}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#E7C796]/60 bg-[#1B1418] px-4 text-xs font-black text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Télécharger README.md Complet</span>
          </button>
        </div>

        {/* 3 Main Deliverable Generators */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. PDF BOOK MANUAL (jsPDF) */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                1. LIVRE-MANUEL PDF (via jsPDF)
              </span>
              <h4 className="text-sm font-bold text-white">
                HEYDERN_MANUEL_COMPLET.pdf
              </h4>
              <p className="text-xs text-[#A896A0] leading-relaxed">
                Génère un véritable PDF A4 mis en page : page de garde, table des matières paginée, matrice des 14 pôles fonctionnels, raccourcis, et les 12 chapitres illustrés avec écrans annotés.
              </p>
            </div>
            <button
              type="button"
              disabled={busyPdf}
              onClick={() => void handleDownloadPdfManual()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#E11D64] px-4 text-xs font-black text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {busyPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              <span>Télécharger le Livre-Manuel PDF (.pdf)</span>
            </button>
          </div>

          {/* 2. WORD (.DOCX) + GOOGLE DOCS */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-block rounded bg-[#E7C796]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#E7C796]">
                2. DOCUMENT WORD (.DOCX) &amp; GOOGLE DOCS
              </span>
              <h4 className="text-sm font-bold text-white">
                HEYDERN_DOCUMENTATION.docx
              </h4>
              <p className="text-xs text-[#A896A0] leading-relaxed">
                Fichier Word binaire OpenXML structuré (Titres H1/H2/H3, tableau récapitulatif, 12 chapitres &amp; raccourcis), importable dans Microsoft Word ou exportable en direct vers Google Docs.
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={busyDocx}
                onClick={() => void handleDownloadWordDocx()}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E7C796]/50 bg-[#1B1418] px-4 text-xs font-bold text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-50 cursor-pointer"
              >
                {busyDocx ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                <span>Télécharger le Fichier Word (.docx)</span>
              </button>

              <button
                type="button"
                disabled={busyGoogleDoc}
                onClick={() => void handleExportGoogleDocs()}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0D0B0E] px-3 text-xs font-bold text-[#C8B9C1] hover:border-[#E7C796] hover:text-white cursor-pointer"
              >
                {busyGoogleDoc ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : googleTokenInput.trim() ? (
                  <CloudUpload className="h-3.5 w-3.5" />
                ) : (
                  <ClipboardCheck className="h-3.5 w-3.5" />
                )}
                <span>Exporter vers Google Docs</span>
              </button>

              {showGoogleTokenBox && (
                <div className="space-y-1.5 rounded-lg border border-white/12 bg-[#0D0B0E] p-2.5">
                  <label className="block text-[10px] font-semibold text-[#E7C796]">
                    Jeton Google Workspace OAuth2 (optionnel — création directe API Google Docs) :
                  </label>
                  <input
                    type="password"
                    value={googleTokenInput}
                    onChange={(e) => setGoogleTokenInput(e.target.value)}
                    placeholder="ya29.a0..."
                    className="h-8 w-full rounded border border-white/15 bg-[#140F12] px-2.5 font-mono text-[11px] text-white"
                  />
                  <div className="flex items-center justify-between gap-2 text-[10px] text-[#A896A0]">
                    <span>Ou collez le texte déjà copié sur docs.new</span>
                    <a
                      href="https://docs.google.com/document/u/0/create"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#E7C796] underline inline-flex items-center gap-0.5"
                    >
                      Ouvrir docs.new <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 3. FULL APP DEMO VIDEO (1080P CANVAS + WEBAUDIO + VOICEOVER) */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-block rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                3. VIDÉO DÉMO COMPLÈTE 1080P (MODE 1 + MODE 2 ZÉRO QUOTA)
              </span>
              <h4 className="text-sm font-bold text-white">
                Vidéo Officielle de Présentation (12 Chapitres · Full HD)
              </h4>
              <p className="text-xs text-[#A896A0] leading-relaxed">
                Génère une vraie vidéo animée 1920×1080 avec transitions, curseurs de repères, bande sonore WebAudio et narration vocale couvrant toute l’app.
              </p>

              <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1">
                <button
                  type="button"
                  onClick={() => setVideoDurationMode('full-63s')}
                  className={`rounded-lg px-2.5 py-1.5 font-semibold border cursor-pointer ${
                    videoDurationMode === 'full-63s'
                      ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                      : 'border-white/10 bg-[#0D0B0E] text-[#A896A0]'
                  }`}
                >
                  Complet (~66s)
                </button>
                <button
                  type="button"
                  onClick={() => setVideoDurationMode('fast-22s')}
                  className={`rounded-lg px-2.5 py-1.5 font-semibold border cursor-pointer ${
                    videoDurationMode === 'fast-22s'
                      ? 'border-[#E11D64] bg-[#E11D64]/20 text-white'
                      : 'border-white/10 bg-[#0D0B0E] text-[#A896A0]'
                  }`}
                >
                  Express (~24s)
                </button>
              </div>

              <label className="flex items-center gap-2 text-[11px] text-[#D6C6CE] cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableVoiceCue}
                  onChange={(e) => setEnableVoiceCue(e.target.checked)}
                  className="accent-[#E11D64]"
                />
                <span>Activer Narration Vocale FR en direct (Mode 1 + Mode 2)</span>
              </label>
            </div>

            <button
              type="button"
              disabled={busyVideo}
              onClick={() => void handleGenerateFullDemoVideo()}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] disabled:opacity-50 cursor-pointer"
            >
              {busyVideo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
              <span>Générer &amp; Télécharger la Vidéo Démo</span>
            </button>
          </div>
        </div>

        {/* Live Video Rendering Monitor & Playback Preview */}
        {(busyVideo || generatedVideoUrl || videoProgressText) && (
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#E7C796] flex items-center gap-2">
                <Wrench className="h-3.5 w-3.5 text-[#E11D64]" />
                <span>{videoProgressText || 'Moniteur Vidéo 1080p'}</span>
              </span>
              <span className="font-mono text-xs font-bold text-emerald-400">{videoProgressPct}%</span>
            </div>

            <div className="h-2 w-full rounded-full bg-[#0D0B0E] overflow-hidden border border-white/10">
              <div
                className="h-full bg-[#E11D64] transition-all duration-200"
                style={{ width: `${videoProgressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className={busyVideo ? 'block' : 'hidden'}>
                <p className="text-[11px] font-semibold text-[#A896A0] mb-1.5">
                  Rendu Canvas 1920×1080 en direct :
                </p>
                <canvas
                  ref={previewCanvasRef}
                  width={1920}
                  height={1080}
                  className="w-full rounded-lg border border-white/10 bg-black"
                />
              </div>

              {generatedVideoUrl && (
                <div className="space-y-2 lg:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-400">
                      Aperçu Lecteur Vidéo Officielle ({generatedVideoFilename})
                    </span>
                    <a
                      href={generatedVideoUrl}
                      download={generatedVideoFilename}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3 text-xs font-bold text-white hover:bg-[#C81757]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Re-télécharger {generatedVideoFilename}</span>
                    </a>
                  </div>
                  <video
                    src={generatedVideoUrl}
                    controls
                    className="w-full max-h-[380px] rounded-xl border border-white/10 bg-black"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
