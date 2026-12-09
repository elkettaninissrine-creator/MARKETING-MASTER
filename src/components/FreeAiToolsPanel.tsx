import React, { useRef, useState } from 'react';
import { Check, Copy, Download, FileAudio, ImageIcon, Loader2, Sparkles } from 'lucide-react';
import {
  analyzeProductImageFreeApi,
  transcribeAudioFreeApi,
} from '../services/studioApi';
import { AdLanguage } from '../types/campaign';

interface FreeAiToolsPanelProps {
  language: AdLanguage;
  onUseAnalyzedProduct: (productName: string, hook: string, script: string) => void;
}

export function FreeAiToolsPanel({ language, onUseAnalyzedProduct }: FreeAiToolsPanelProps) {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // Audio -> SRT Transcription (FREE gemini-3.5-transcribe)
  const [transcribing, setTranscribing] = useState(false);
  const [transcribeErr, setTranscribeErr] = useState<string | null>(null);
  const [srtResult, setSrtResult] = useState<{
    transcript: string;
    srt: string;
    model: string;
    savedUrl: string;
  } | null>(null);
  const [copiedSrt, setCopiedSrt] = useState(false);

  // Image -> Product Ad Angle Vision Analyzer (FREE gemini-4-hydrogen)
  const [analyzingImg, setAnalyzingImg] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageErr, setImageErr] = useState<string | null>(null);
  const [visionResult, setVisionResult] = useState<{
    productName: string;
    category: string;
    visualHighlights: string[];
    recommendedHooks: string[];
    suggestedScript: string;
    model: string;
  } | null>(null);

  const handleAudioTranscribe = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTranscribing(true);
    setTranscribeErr(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Lecture audio impossible.'));
        reader.readAsDataURL(file);
      });
      const res = await transcribeAudioFreeApi({
        audioBase64: base64,
        mimeType: file.type || 'audio/wav',
        language,
      });
      setSrtResult({
        transcript: res.transcript,
        srt: res.srt,
        model: res.model,
        savedUrl: res.savedFile.url,
      });
    } catch (err) {
      setTranscribeErr(err instanceof Error ? err.message : 'Erreur de transcription gratuite.');
    } finally {
      setTranscribing(false);
      e.target.value = '';
    }
  };

  const handleImageAnalyze = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
    setAnalyzingImg(true);
    setImageErr(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Lecture image impossible.'));
        reader.readAsDataURL(file);
      });
      const res = await analyzeProductImageFreeApi({
        imageBase64: base64,
        mimeType: file.type || 'image/jpeg',
        language,
      });
      setVisionResult(res);
    } catch (err) {
      setImageErr(err instanceof Error ? err.message : 'Erreur d’analyse visuelle gratuite.');
    } finally {
      setAnalyzingImg(false);
      e.target.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*,video/*"
        onChange={handleAudioTranscribe}
        className="hidden"
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageAnalyze}
        className="hidden"
      />

      {/* FREE Tool 1: Audio/Video -> Subtitles .SRT (gemini-3.5-transcribe) */}
      <section className="rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-[#E7C796]">100% Gratuit · gemini-3.5-transcribe</p>
            <h2 className="text-base font-bold text-white mt-0.5">
              Transcription Audio & Sous-Titres .SRT
            </h2>
            <p className="text-xs text-[#9B8992] mt-1">
              Importez une voix-off ou vidéo pour extraire automatiquement le texte et le fichier de sous-titres .SRT archivé dans 03_scripts/.
            </p>
          </div>
          <FileAudio className="h-5 w-5 text-[#E7C796] shrink-0" />
        </div>

        <button
          type="button"
          onClick={() => audioInputRef.current?.click()}
          disabled={transcribing}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
        >
          {transcribing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileAudio className="h-4 w-4" />
          )}
          <span>
            {transcribing ? 'Transcription IA en cours...' : 'Importer Audio / Vidéo à transcrire (.SRT)'}
          </span>
        </button>

        {transcribeErr && <p className="text-xs text-rose-400">{transcribeErr}</p>}

        {srtResult && (
          <div className="space-y-3 rounded-xl border border-white/8 bg-[#0D0B0E] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-emerald-400 font-semibold">
                Transcrit ({srtResult.model})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(srtResult.srt).catch(() => {});
                    setCopiedSrt(true);
                    setTimeout(() => setCopiedSrt(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 text-[#C7B6BF] hover:text-white cursor-pointer"
                >
                  {copiedSrt ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>Copier SRT</span>
                </button>
                <a
                  href={srtResult.savedUrl}
                  download
                  className="inline-flex items-center gap-1 text-[#E7C796] hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>.SRT</span>
                </a>
              </div>
            </div>
            <p dir="auto" className="text-xs text-[#E6DCE0] font-arabic leading-relaxed">
              {srtResult.transcript}
            </p>
            <pre className="max-h-40 overflow-auto rounded-lg bg-[#140F12] p-2.5 font-mono text-[10px] text-[#B7A6AF]">
              {srtResult.srt}
            </pre>
          </div>
        )}
      </section>

      {/* FREE Tool 2: Product Photo -> Vision Ad Angles & Script (gemini-4-hydrogen) */}
      <section className="rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-[#E7C796]">100% Gratuit · Vision Multimodale</p>
            <h2 className="text-base font-bold text-white mt-0.5">
              Photo Produit → Hooks & Script Vidéo IA
            </h2>
            <p className="text-xs text-[#9B8992] mt-1">
              Importez la photo de n’importe quel produit : l’IA identifie ses arguments visuels et génère 3 accroches + un script complet.
            </p>
          </div>
          <ImageIcon className="h-5 w-5 text-[#E7C796] shrink-0" />
        </div>

        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          disabled={analyzingImg}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E7C796]/50 bg-[#1F161B] px-4 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-60 cursor-pointer"
        >
          {analyzingImg ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span>
            {analyzingImg ? 'Analyse visuelle du produit...' : 'Analyser une photo produit (Gratuit)'}
          </span>
        </button>

        {imageErr && <p className="text-xs text-rose-400">{imageErr}</p>}

        {visionResult && (
          <div className="space-y-3 rounded-xl border border-white/8 bg-[#0D0B0E] p-4">
            <div className="flex items-center gap-3">
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt={visionResult.productName}
                  className="h-14 w-14 rounded-lg object-cover border border-white/10 shrink-0"
                />
              )}
              <div className="min-w-0">
                <p className="text-[11px] text-[#E7C796]">{visionResult.category}</p>
                <p dir="auto" className="text-sm font-bold text-white truncate font-arabic">
                  {visionResult.productName}
                </p>
              </div>
            </div>

            {visionResult.recommendedHooks.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-[#C7B6BF]">Accroches 0-3s détectées :</p>
                {visionResult.recommendedHooks.map((h, i) => (
                  <p key={i} dir="auto" className="text-xs text-[#E6DCE0] font-arabic">
                    • {h}
                  </p>
                ))}
              </div>
            )}

            {visionResult.suggestedScript && (
              <p dir="auto" className="text-xs text-[#B7A6AF] font-arabic border-t border-white/6 pt-2">
                {visionResult.suggestedScript}
              </p>
            )}

            <button
              type="button"
              onClick={() =>
                onUseAnalyzedProduct(
                  visionResult.productName,
                  visionResult.recommendedHooks[0] || visionResult.productName,
                  visionResult.suggestedScript
                )
              }
              className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-[#E11D64] text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
            >
              Injecter ce produit & accroche dans l’Éditeur
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
