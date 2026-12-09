import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  Mic,
  Play,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  ClonedVoiceProfile,
  cloneVoiceApi,
  deleteClonedVoiceApi,
  fetchVoiceCloneStatus,
  synthesizeVoiceApi,
  VoiceEngineId,
  VoiceEngineStatus,
} from '../services/studioApi';

interface VoiceClonePanelProps {
  defaultText: string;
  onApplyAudioToEditor: (audioUrl: string) => void;
}

const AISTUDIO_VOICES = [
  { id: 'Kore', label: 'Kore · Claire & Énergique' },
  { id: 'Zephyr', label: 'Zephyr · Douce & Luxe' },
  { id: 'Puck', label: 'Puck · Dynamique & Jeune' },
  { id: 'Charon', label: 'Charon · Grave & Posée' },
  { id: 'Fenrir', label: 'Fenrir · Impact Publicitaire' },
];

export function VoiceClonePanel({ defaultText, onApplyAudioToEditor }: VoiceClonePanelProps) {
  const sampleFileRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [engines, setEngines] = useState<{
    aistudio: VoiceEngineStatus;
    elevenlabs: VoiceEngineStatus;
  } | null>(null);
  const [localVoices, setLocalVoices] = useState<ClonedVoiceProfile[]>([]);
  const [elevenLabsVoices, setElevenLabsVoices] = useState<
    Array<{ voice_id: string; name: string; category: string }>
  >([]);

  // Engine choice: Google AI Studio (Free) vs ElevenLabs
  const [engine, setEngine] = useState<VoiceEngineId>('aistudio');

  // Cloning form
  const [cloneName, setCloneName] = useState('');
  const [cloneDesc, setCloneDesc] = useState('');
  const [sampleBase64, setSampleBase64] = useState<string | null>(null);
  const [sampleMime, setSampleMime] = useState<string>('audio/webm');
  const [samplePreviewUrl, setSamplePreviewUrl] = useState<string | null>(null);
  const [sampleLabel, setSampleLabel] = useState<string>('');
  const [recording, setRecording] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [cloneError, setCloneError] = useState<string | null>(null);
  const [cloneSuccess, setCloneSuccess] = useState<string | null>(null);

  // Synthesis form
  const [selectedCloneId, setSelectedCloneId] = useState<string>('');
  const [selectedElVoiceId, setSelectedElVoiceId] = useState<string>('ukQHnED2bxj4q088aPco');
  const [baseVoiceName, setBaseVoiceName] = useState<string>('Kore');
  const [stylePrompt, setStylePrompt] = useState(
    'Energetic, persuasive commercial voiceover with clear rhythm'
  );
  const [textToSpeak, setTextToSpeak] = useState(defaultText);
  const [synthesizing, setSynthesizing] = useState(false);
  const [synthError, setSynthError] = useState<string | null>(null);
  const [generatedAudio, setGeneratedAudio] = useState<{
    url: string;
    label: string;
    model: string;
  } | null>(null);

  const loadVoiceStatus = async () => {
    try {
      const data = await fetchVoiceCloneStatus();
      setEngines(data.engines);
      setLocalVoices(data.localVoices);
      setElevenLabsVoices(data.elevenLabsVoices);
      if (data.elevenLabsVoices.length > 0 && !selectedElVoiceId) {
        setSelectedElVoiceId(data.elevenLabsVoices[0].voice_id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadVoiceStatus();
  }, []);

  useEffect(() => {
    if (!textToSpeak && defaultText) setTextToSpeak(defaultText);
  }, [defaultText, textToSpeak]);

  const handleSampleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSampleLabel(file.name);
    setSampleMime(file.type || 'audio/wav');
    setSamplePreviewUrl(URL.createObjectURL(file));
    const reader = new FileReader();
    reader.onload = () => setSampleBase64(String(reader.result || ''));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleStartRecording = async () => {
    setCloneError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: rec.mimeType || 'audio/webm' });
        setSampleMime(blob.type || 'audio/webm');
        setSampleLabel('Enregistrement micro.webm');
        setSamplePreviewUrl(URL.createObjectURL(blob));
        const reader = new FileReader();
        reader.onload = () => setSampleBase64(String(reader.result || ''));
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setCloneError('Accès micro refusé ou indisponible. Vous pouvez importer un fichier audio (.mp3/.wav).');
    }
  };

  const handleStopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const handleCloneVoice = async () => {
    if (!sampleBase64) {
      setCloneError('Enregistrez votre voix au micro ou importez un extrait audio (10–30s).');
      return;
    }
    setCloning(true);
    setCloneError(null);
    setCloneSuccess(null);
    try {
      const res = await cloneVoiceApi({
        name: cloneName.trim() || `Ma Voix (${engine === 'elevenlabs' ? 'ElevenLabs' : 'AI Studio'})`,
        engine,
        audioBase64: sampleBase64,
        mimeType: sampleMime,
        description: cloneDesc.trim() || undefined,
      });
      setLocalVoices((prev) => [res.voice, ...prev]);
      setSelectedCloneId(res.voice.id);
      setCloneName('');
      setCloneDesc('');
      setCloneSuccess(`Voix « ${res.voice.name} » clonée et archivée dans 05_audio/ !`);
    } catch (err) {
      setCloneError(err instanceof Error ? err.message : 'Erreur lors du clonage vocal.');
    } finally {
      setCloning(false);
    }
  };

  const handleSynthesize = async () => {
    if (!textToSpeak.trim()) {
      setSynthError('Saisissez le texte de votre voix-off.');
      return;
    }
    setSynthesizing(true);
    setSynthError(null);
    try {
      const res = await synthesizeVoiceApi({
        text: textToSpeak.trim(),
        engine,
        clonedVoiceId: selectedCloneId || undefined,
        elevenLabsVoiceId: engine === 'elevenlabs' && !selectedCloneId ? selectedElVoiceId : undefined,
        voiceName: baseVoiceName,
        style: stylePrompt,
      });
      setGeneratedAudio({
        url: res.savedFileUrl || res.audioDataUrl,
        label: res.voiceLabel,
        model: res.model,
      });
    } catch (err) {
      setSynthError(err instanceof Error ? err.message : 'Erreur de génération vocale.');
    } finally {
      setSynthesizing(false);
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={sampleFileRef}
        type="file"
        accept="audio/*"
        onChange={handleSampleFileUpload}
        className="hidden"
      />

      {/* Engine Choice Banner: Google AI Studio (Free) vs ElevenLabs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => {
            setEngine('aistudio');
            setSelectedCloneId('');
          }}
          className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
            engine === 'aistudio'
              ? 'border-[#E11D64] bg-[#E11D64]/12'
              : 'border-white/10 bg-[#140F12] hover:border-white/25'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-white">Google AI Studio · Clonage & TTS</span>
            <span className="text-[11px] font-semibold text-emerald-400">
              {engines?.aistudio.configured ? 'Actif · 100% Gratuit' : 'GEMINI_API_KEY'}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#A896A0]">
            Extrait l’ADN vocal de votre échantillon audio (timbre, rythme, accent) et synthétise gratuitement en WAV via gemini-3.8-flash-tts.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setEngine('elevenlabs');
            setSelectedCloneId('');
          }}
          className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
            engine === 'elevenlabs'
              ? 'border-[#E11D64] bg-[#E11D64]/12'
              : 'border-white/10 bg-[#140F12] hover:border-white/25'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-white">ElevenLabs · Clonage Instantané</span>
            <span
              className={`text-[11px] font-semibold ${
                engines?.elevenlabs.configured ? 'text-emerald-400' : 'text-[#E7C796]'
              }`}
            >
              {engines?.elevenlabs.configured ? 'Connecté (Secrets)' : 'Configurer ELEVENLABS_API_KEY'}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#A896A0]">
            Clonage vocal instantané officiel ElevenLabs (`eleven_multilingual_v2`). Ajoutez <span className="font-mono text-white">ELEVENLABS_API_KEY</span> dans Settings &gt; Secrets.
          </p>
        </button>
      </div>

      {/* 2-Column Workspace: Left = Record/Upload & Clone | Right = Synthesize with Cloned Voice */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Clone a New Voice */}
        <section className="lg:col-span-5 rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">1. Cloner votre voix (Micro ou Fichier Audio)</h2>
            <p className="text-xs text-[#9B8992] mt-0.5">
              Enregistrez 10 à 30 secondes ou importez un fichier .mp3 / .wav pour créer un clone réutilisable.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!recording ? (
              <button
                type="button"
                onClick={handleStartRecording}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Enregistrer au micro</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white animate-pulse cursor-pointer"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Arrêter l’enregistrement</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => sampleFileRef.current?.click()}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/14 bg-[#1B1418] px-3.5 text-xs font-semibold text-white hover:border-[#E7C796]/60 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#E7C796]" />
              <span>Importer Audio</span>
            </button>
          </div>

          {samplePreviewUrl && (
            <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-3 space-y-1.5">
              <p className="text-[11px] text-[#E7C796] truncate">Échantillon prêt : {sampleLabel}</p>
              <audio src={samplePreviewUrl} controls className="w-full h-8" />
            </div>
          )}

          <div className="space-y-2.5 text-xs">
            <div>
              <label className="block text-[#C7B6BF] mb-1">Nom de la voix clonée</label>
              <input
                type="text"
                value={cloneName}
                onChange={(e) => setCloneName(e.target.value)}
                placeholder="Ex : Ma Voix Pub Marque"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[#C7B6BF] mb-1">Note de ton / style (optionnel)</label>
              <input
                type="text"
                value={cloneDesc}
                onChange={(e) => setCloneDesc(e.target.value)}
                placeholder="Ex : Dynamique, accent chaleureux, rythme rapide"
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>
          </div>

          {cloneError && <p className="text-xs text-rose-400">{cloneError}</p>}
          {cloneSuccess && <p className="text-xs text-emerald-400">{cloneSuccess}</p>}

          <button
            type="button"
            onClick={handleCloneVoice}
            disabled={cloning || !sampleBase64}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E7C796]/50 bg-[#1F161B] px-4 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 disabled:opacity-50 cursor-pointer"
          >
            {cloning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
            <span>
              {cloning
                ? 'Analyse & clonage en cours...'
                : `Cloner la voix (${engine === 'elevenlabs' ? 'ElevenLabs' : 'AI Studio Gratuit'})`}
            </span>
          </button>

          {/* Saved Cloned Voices Library */}
          {localVoices.length > 0 && (
            <div className="border-t border-white/8 pt-3 space-y-2">
              <p className="text-xs font-semibold text-[#E7C796]">
                Mes Voix Clonées ({localVoices.length})
              </p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {localVoices.map((v) => {
                  const selected = selectedCloneId === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => {
                        setSelectedCloneId(v.id);
                        setEngine(v.engine);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                        selected
                          ? 'border-[#E11D64] bg-[#E11D64]/15 text-white'
                          : 'border-white/8 bg-[#0D0B0E] text-[#C7B6BF] hover:border-white/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{v.name}</p>
                        <p className="text-[10px] text-[#9B8992] truncate">
                          {v.engine === 'elevenlabs' ? 'ElevenLabs' : `AI Studio (${v.baseVoiceName})`} · {v.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async (ev) => {
                          ev.stopPropagation();
                          await deleteClonedVoiceApi(v.id);
                          setLocalVoices((prev) => prev.filter((x) => x.id !== v.id));
                          if (selectedCloneId === v.id) setSelectedCloneId('');
                        }}
                        className="text-[#8F7D86] hover:text-rose-400 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT: Synthesize Voice-Over with Selected Cloned or Standard Voice */}
        <section className="lg:col-span-7 rounded-xl bg-[#140F12] border border-white/8 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-white">2. Générer la Voix-Off (archivée dans 05_audio/)</h2>
              <p className="text-xs text-[#9B8992]">
                Utilisez votre voix clonée ou une voix studio pour générer l’audio prêt pour le montage.
              </p>
            </div>
            {selectedCloneId && (
              <span className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5" />
                Voix clonée sélectionnée
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[#C7B6BF] mb-1">Voix active</label>
              <select
                value={
                  selectedCloneId
                    ? `clone:${selectedCloneId}`
                    : engine === 'elevenlabs'
                    ? `el:${selectedElVoiceId}`
                    : `ai:${baseVoiceName}`
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.startsWith('clone:')) {
                    const id = val.slice(6);
                    setSelectedCloneId(id);
                    const found = localVoices.find((v) => v.id === id);
                    if (found) setEngine(found.engine);
                  } else if (val.startsWith('el:')) {
                    setSelectedCloneId('');
                    setEngine('elevenlabs');
                    setSelectedElVoiceId(val.slice(3));
                  } else {
                    setSelectedCloneId('');
                    setEngine('aistudio');
                    setBaseVoiceName(val.slice(3));
                  }
                }}
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-2.5 text-white"
              >
                {localVoices.length > 0 && (
                  <optgroup label="Mes Voix Clonées" className="bg-[#140F12]">
                    {localVoices.map((v) => (
                      <option key={v.id} value={`clone:${v.id}`} className="bg-[#140F12]">
                        {v.name} ({v.engine === 'elevenlabs' ? 'ElevenLabs' : 'AI Studio'})
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Google AI Studio (Gratuit)" className="bg-[#140F12]">
                  {AISTUDIO_VOICES.map((v) => (
                    <option key={v.id} value={`ai:${v.id}`} className="bg-[#140F12]">
                      {v.label}
                    </option>
                  ))}
                </optgroup>
                {elevenLabsVoices.length > 0 && (
                  <optgroup label="Compte ElevenLabs" className="bg-[#140F12]">
                    {elevenLabsVoices.map((v) => (
                      <option key={v.voice_id} value={`el:${v.voice_id}`} className="bg-[#140F12]">
                        {v.name} ({v.category})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label className="block text-[#C7B6BF] mb-1">Style d’interprétation</label>
              <input
                type="text"
                value={stylePrompt}
                onChange={(e) => setStylePrompt(e.target.value)}
                placeholder="Ex : Dynamique, pub directe, chaleureux..."
                className="h-9 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#C7B6BF] mb-1">Texte de la voix-off (Français, Darija ou Anglais)</label>
            <textarea
              rows={5}
              dir="auto"
              value={textToSpeak}
              onChange={(e) => setTextToSpeak(e.target.value)}
              placeholder="Collez votre script ou utilisez l’onglet 5 Scripts pour le remplir automatiquement..."
              className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] p-3 text-sm text-white font-arabic focus:border-[#E11D64] focus:outline-none"
            />
          </div>

          {synthError && <p className="text-xs text-rose-400">{synthError}</p>}

          <button
            type="button"
            onClick={handleSynthesize}
            disabled={synthesizing}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E11D64] px-4 text-sm font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
          >
            {synthesizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            <span>
              {synthesizing
                ? 'Synthèse audio en cours...'
                : 'Générer la voix-off & archiver dans 05_audio/'}
            </span>
          </button>

          {generatedAudio && (
            <div className="rounded-xl border border-emerald-500/30 bg-[#0D0B0E] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-400">
                  Audio prêt · {generatedAudio.label} ({generatedAudio.model})
                </span>
                <a
                  href={generatedAudio.url}
                  download
                  className="inline-flex items-center gap-1 text-[#E7C796] hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Télécharger</span>
                </a>
              </div>
              <audio src={generatedAudio.url} controls className="w-full h-9" />
              <button
                type="button"
                onClick={() => onApplyAudioToEditor(generatedAudio.url)}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#E7C796]/50 bg-[#1F161B] text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
              >
                <span>Envoyer cette piste audio vers l’Éditeur Vidéo</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
