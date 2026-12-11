import React, { useEffect, useRef, useState } from 'react';
import {
  AndroidPcBridgeConfig,
  AndroidPhoneDeviceState,
  fetchAndroidBridgeStateApi,
  runAdbPhoneCommandApi,
  runPcPhoneBridgeActionApi,
  saveAndroidBridgeStateApi,
  saveWorkspaceBase64File,
  syncPhoneMediaWorkspaceApi,
} from '../services/studioApi';
import { ProductBrief } from '../types/campaign';

interface AndroidPhoneEmulatorModuleProps {
  brief: ProductBrief;
  onOpenStep?: (step: string) => void;
}

export const ANDROID_PHONE_API_LINKS = [
  {
    id: 'android-adb-webusb',
    name: 'Android SDK Platform-Tools (ADB Wi-Fi & USB Bridge)',
    category: 'Pont Téléphone & ADB',
    endpoint: 'tcp://192.168.1.45:5555 (ADB over Wi-Fi / WebUSB)',
    docsUrl: 'https://developer.android.com/tools/adb',
    apiConsoleUrl: 'https://developer.android.com/studio/releases/platform-tools',
    description: 'Contrôle complet du smartphone Android via USB ou Wi-Fi (adb connect, adb push/pull, adb install .apk, logcat).',
  },
  {
    id: 'scrcpy-mirror',
    name: 'Genymobile Scrcpy v3.1 (Miroir Écran 60-120 FPS & Audio)',
    category: 'Miroir Écran Temps Réel',
    endpoint: 'scrcpy --tcpip=192.168.1.45:5555 --video-bit-rate=16M --max-fps=60',
    docsUrl: 'https://github.com/Genymobile/scrcpy',
    apiConsoleUrl: 'https://github.com/Genymobile/scrcpy/releases',
    description: 'Affiche et pilote votre vrai téléphone Android à l’écran du PC avec latence < 35ms et transfert glisser-déposer.',
  },
  {
    id: 'appetize-emulator-api',
    name: 'Appetize.io Cloud Android Emulator REST & Embed API',
    category: 'Émulateur Android Cloud',
    endpoint: 'https://api.appetize.io/v1/apps',
    docsUrl: 'https://docs.appetize.io/rest-api/overview',
    apiConsoleUrl: 'https://appetize.io/dashboard',
    description: 'Exécute des fichiers .APK Android directement dans le navigateur web via streaming WebRTC interactif.',
  },
  {
    id: 'capacitor-android-bridge',
    name: 'Ionic Capacitor 6 Android Native Bridge & Plugins API',
    category: 'Packaging .APK Natif',
    endpoint: 'npx cap open android / ./gradlew assembleRelease',
    docsUrl: 'https://capacitorjs.com/docs/android',
    apiConsoleUrl: 'https://capacitorjs.com/docs/apis',
    description: 'Compile HEYDERN Studio en application Android .APK native avec accès Caméra, Système de fichiers et Notifications.',
  },
  {
    id: 'google-play-developer-api',
    name: 'Google Play Developer Publishing API v3',
    category: 'Publication Google Play',
    endpoint: 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications',
    docsUrl: 'https://developers.google.com/android-publisher',
    apiConsoleUrl: 'https://play.google.com/console',
    description: 'Déploiement automatisé des bundles .AAB / .APK sur Google Play Store (Internal Testing, Beta, Production).',
  },
  {
    id: 'browserstack-app-live',
    name: 'BrowserStack App Automate & Real Android Devices API',
    category: 'Tests Vrais Smartphones',
    endpoint: 'https://api-cloud.browserstack.com/app-automate/upload',
    docsUrl: 'https://www.browserstack.com/docs/app-automate/api-reference',
    apiConsoleUrl: 'https://app-live.browserstack.com/',
    description: 'Test sur parc de vrais Samsung Galaxy S24, Pixel 9 Pro et Xiaomi en cloud via REST API.',
  },
];

export const AndroidPhoneEmulatorModule: React.FC<AndroidPhoneEmulatorModuleProps> = ({
  brief,
  onOpenStep,
}) => {
  const [state, setState] = useState<AndroidPhoneDeviceState | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [customAdbCmd, setCustomAdbCmd] = useState('adb devices -l');
  const [runningAdb, setRunningAdb] = useState(false);
  const [syncingMedia, setSyncingMedia] = useState(false);
  const [scrcpyScript, setScrcpyScript] = useState('');
  const [emulatorTouchLog, setEmulatorTouchLog] = useState<string>(
    'Émulateur Android 15 prêt — Touchez l’écran du téléphone pour interagir.'
  );
  const [simulatedLikes, setSimulatedLikes] = useState(14820);
  const [runningPcPhone, setRunningPcPhone] = useState(false);
  const [clipboardDraft, setClipboardDraft] = useState('');
  const [pcPhoneBatScript, setPcPhoneBatScript] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasCaptureRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    fetchAndroidBridgeStateApi()
      .then((res) => {
        setState(res.state);
        if (res.state.pcBridge?.remoteClipboard) {
          setClipboardDraft(res.state.pcBridge.remoteClipboard);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (state?.activeAppOnScreen === 'camera-live' && !cameraActive) {
      navigator.mediaDevices
        ?.getUserMedia({ video: { facingMode: 'user', width: 720, height: 1280 }, audio: false })
        .then((stream) => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setCameraActive(true);
          }
        })
        .catch(() => {
          setEmulatorTouchLog('Caméra simulée active (aucune webcam physique détectée ou permission refusée).');
        });
    } else if (state?.activeAppOnScreen !== 'camera-live' && cameraActive) {
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
        videoRef.current.srcObject = null;
      }
      setCameraActive(false);
    }
  }, [state?.activeAppOnScreen, cameraActive]);

  const handleUpdateState = async (
    patch: Partial<Omit<AndroidPhoneDeviceState, 'pcBridge'>> & { pcBridge?: Partial<AndroidPcBridgeConfig> }
  ) => {
    if (!state) return;
    const optimistic: AndroidPhoneDeviceState = {
      ...state,
      ...patch,
      pcBridge: {
        ...state.pcBridge,
        ...(patch.pcBridge || {}),
      },
    };
    setState(optimistic);
    try {
      const res = await saveAndroidBridgeStateApi(patch);
      setState(res.state);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur sauvegarde');
    }
  };

  const handlePcPhoneAction = async (
    action:
      | 'sync_pair'
      | 'sync_clipboard'
      | 'open_pc_filmcraft'
      | 'open_pc_ollama'
      | 'capture_pc_screen'
      | 'trigger_pc_hotkey'
      | 'push_apk_phone',
    payloadText?: string
  ) => {
    if (!state) return;
    setRunningPcPhone(true);
    setStatusMsg(null);
    try {
      const res = await runPcPhoneBridgeActionApi({
        action,
        payloadText,
        pcHost: state.pcBridge?.pcHost || '127.0.0.1',
        pcBridgePort: state.pcBridge?.pcBridgePort || 8765,
        pcDiskRoot: state.pcBridge?.pcDiskRoot || 'E:\\',
      });
      setState(res.state);
      setPcPhoneBatScript(res.pcPhoneBatScript);
      if (res.state.pcBridge?.remoteClipboard) {
        setClipboardDraft(res.state.pcBridge.remoteClipboard);
      }
      setStatusMsg(res.output);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur liaison PC ↔ Téléphone');
    } finally {
      setRunningPcPhone(false);
    }
  };

  const handleDownloadPcPhoneBat = () => {
    const pcHost = state?.pcBridge?.pcHost || '127.0.0.1';
    const pcPort = state?.pcBridge?.pcBridgePort || 8765;
    const disk = state?.pcBridge?.pcDiskRoot || 'E:\\';
    const phoneIp = state?.phoneIpAddress || '192.168.1.45';
    const adbPort = state?.adbPort || 5555;
    const content =
      pcPhoneBatScript ||
      `@echo off\ntitle HEYDERN — PONT BIDIRECTIONNEL PC <-> PHONE\necho PC: ${pcHost}:${pcPort} (${disk}) <-> Phone: ${phoneIp}:${adbPort}\nadb tcpip ${adbPort}\nadb connect ${phoneIp}:${adbPort}\nstart "" scrcpy --tcpip=${phoneIp}:${adbPort} --max-fps=60 --video-bit-rate=16M\npause\n`;
    const blob = new Blob([content], { type: 'application/bat;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'HEYDERN_PC_PHONE_BRIDGE.bat';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Script Windows HEYDERN_PC_PHONE_BRIDGE.bat téléchargé.');
  };

  const handleRunAdbCommand = async (cmdToRun?: string) => {
    if (!state) return;
    setRunningAdb(true);
    setStatusMsg(null);
    try {
      const res = await runAdbPhoneCommandApi({
        command: cmdToRun || customAdbCmd,
        phoneIp: state.phoneIpAddress,
        adbPort: state.adbPort,
      });
      setState(res.state);
      setScrcpyScript(res.scrcpyBatScript);
      setStatusMsg(`Commande ADB exécutée : ${(cmdToRun || customAdbCmd).slice(0, 60)}`);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur ADB');
    } finally {
      setRunningAdb(false);
    }
  };

  const handleSyncMedia = async (
    direction: 'PC -> Phone' | 'Phone -> PC',
    folder: '01_images' | '02_videos' | '09_exports'
  ) => {
    setSyncingMedia(true);
    setStatusMsg(null);
    try {
      const res = await syncPhoneMediaWorkspaceApi({ direction, folder });
      setState(res.state);
      setStatusMsg(res.message);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur transfert média');
    } finally {
      setSyncingMedia(false);
    }
  };

  const handleCaptureEmulatorScreenshot = async () => {
    const canvas = canvasCaptureRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 540;
    canvas.height = 960;
    const grad = ctx.createLinearGradient(0, 0, 540, 960);
    grad.addColorStop(0, '#0D0B0E');
    grad.addColorStop(0.5, '#140F12');
    grad.addColorStop(1, '#1B1418');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 540, 960);

    ctx.fillStyle = '#E7C796';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('HEYDERN ANDROID 15 EMULATOR', 40, 80);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Produit : ${brief.productName || 'Campagne 9:16'}`, 40, 140);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#34d399';
    ctx.fillText(`App active : ${state?.activeAppOnScreen === 'boss4life-apk' ? 'heydern-apk' : state?.activeAppOnScreen || 'heydern-apk'}`, 40, 180);
    ctx.fillText(`Téléphone : ${state?.phoneIpAddress || '192.168.1.45'}:${state?.adbPort || 5555}`, 40, 215);

    const dataUrl = canvas.toDataURL('image/png');
    const filename = `android_screen_${Date.now()}.png`;
    try {
      await saveWorkspaceBase64File({
        folder: '01_images',
        filename,
        base64Data: dataUrl,
      });
      setStatusMsg(`Capture d’écran Android enregistrée dans studio-workspace/01_images/${filename}`);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur capture écran');
    }
  };

  const handleDownloadScrcpyBat = () => {
    const content =
      scrcpyScript ||
      `@echo off\ntitle HEYDERN — LIAISON TELEPHONE ANDROID (ADB + SCRCPY)\nadb connect ${state?.phoneIpAddress || '192.168.1.45'}:${state?.adbPort || 5555}\nscrcpy --tcpip=${state?.phoneIpAddress || '192.168.1.45'}:${state?.adbPort || 5555} --video-bit-rate=16M --max-fps=60\npause\n`;
    const blob = new Blob([content], { type: 'application/bat;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'CONNECT_MY_PHONE_ADB_SCRCPY.bat';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Script Windows CONNECT_MY_PHONE_ADB_SCRCPY.bat téléchargé.');
  };

  if (loading || !state) {
    return (
      <div className="p-8 text-center text-[#9B8992]">
        Chargement de l’Émulateur Android 15 &amp; Pont Téléphone Direct...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <canvas ref={canvasCaptureRef} className="hidden" />

      {/* Header Banner */}
      <div className="rounded-xl border border-white/10 bg-[#140F12] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Android 15 Emulator · Liaison Directe Téléphone ↔ PC Windows ({state.pcBridge?.pcHost || '127.0.0.1'}:{state.pcBridge?.pcBridgePort || 8765})
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              Émulateur Android Interactif &amp; Liaison Bidirectionnelle PC ↔ Téléphone
            </h2>
            <p className="text-xs text-[#A896A0]">
              Pilotez votre PC depuis votre smartphone (FilmCraft-Lite, Ollama E:\, macros) et contrôlez votre téléphone depuis le PC (ADB Wi-Fi/USB, Scrcpy, presse-papiers partagé, push .APK et médias <code className="text-emerald-300">01_images/</code> / <code className="text-emerald-300">02_videos/</code>).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPcPhoneBat}
              className="h-9 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
            >
              Télécharger HEYDERN_PC_PHONE_BRIDGE.bat
            </button>
            <button
              type="button"
              onClick={handleDownloadScrcpyBat}
              className="h-9 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3.5 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer whitespace-nowrap"
            >
              CONNECT_MY_PHONE_ADB_SCRCPY.bat
            </button>
            <button
              type="button"
              onClick={handleCaptureEmulatorScreenshot}
              className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3.5 text-xs font-semibold text-[#C8B9C1] hover:border-[#E7C796] hover:text-white cursor-pointer whitespace-nowrap"
            >
              Capture → 01_images/
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="mt-4 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-300">
            {statusMsg}
          </div>
        )}
      </div>

      {/* Main Grid: Left = Interactive Android Phone Frame, Right = Phone Link & ADB / Media Sync */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (5 cols): Interactive Android 15 Smartphone Emulator */}
        <div className="lg:col-span-5 flex flex-col items-center rounded-2xl border border-white/10 bg-[#140F12] p-6">
          <div className="mb-4 flex w-full items-center justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#E7C796]">
                📱 Émulateur Android 15 Live (9:16)
              </h3>
              <p className="text-xs text-[#9B8992]">{state.deviceModel}</p>
            </div>
            <span className="rounded-lg border border-white/10 bg-[#0D0B0E] px-2.5 py-1 text-[11px] font-bold text-emerald-400">
              🔋 {state.batteryPct}% · {state.resolution.split(' ')[0]}
            </span>
          </div>

          {/* App Switcher Pills */}
          <div className="mb-4 flex flex-wrap justify-center gap-1.5">
            {(
              [
                { id: 'boss4life-apk', label: '🚀 HEYDERN .APK' },
                { id: 'tiktok-preview', label: '🎵 TikTok 9:16' },
                { id: 'instagram-reels', label: '📸 IG Reels' },
                { id: 'youtube-shorts', label: '▶️ YT Shorts' },
                { id: 'whatsapp-remote', label: '💬 WhatsApp Bot' },
                { id: 'camera-live', label: '📷 Caméra Téléphone' },
              ] as const
            ).map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  handleUpdateState({ activeAppOnScreen: app.id });
                  setEmulatorTouchLog(`Application Android ouverte : ${app.label}`);
                }}
                className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  state.activeAppOnScreen === app.id
                    ? 'bg-[#E11D64] text-white font-bold shadow'
                    : 'border border-white/10 bg-[#0D0B0E] text-[#C8B9C1] hover:bg-[#1B1418] hover:text-white'
                }`}
              >
                {app.label}
              </button>
            ))}
          </div>

          {/* Physical Android Phone Frame (9:16 ratio) */}
          <div className="relative w-[310px] h-[580px] rounded-[42px] border-[7px] border-[#2A1F24] bg-[#0D0B0E] shadow-2xl overflow-hidden flex flex-col justify-between select-none">
            {/* Android Top Status Bar + Punch-hole Camera */}
            <div className="flex items-center justify-between bg-[#0D0B0E] px-5 pt-2.5 pb-1.5 text-[10px] font-bold text-[#C8B9C1] border-b border-white/8">
              <span>12:45</span>
              <div className="h-3 w-3 rounded-full bg-[#1B1418] border border-white/15" />
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400">5G</span>
                <span>Wi-Fi</span>
                <span className="text-[#E7C796]">{state.batteryPct}%</span>
              </div>
            </div>

            {/* Active Android App Viewport */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-between bg-gradient-to-b from-[#140F12] via-[#0D0B0E] to-[#1B1418]">
              {state.activeAppOnScreen === 'boss4life-apk' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase text-amber-300">
                        HEYDERN STUDIO ANDROID APK
                      </span>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                        v3.5 Native
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-white">
                      {brief.productName || 'Campagne Vidéo 9:16'}
                    </p>
                    <p className="text-[11px] text-[#C8B9C1] line-clamp-2">
                      {brief.coreProblem || 'Pilotez vos scripts, montages 9:16, CRM et trading depuis votre téléphone Android.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEmulatorTouchLog('Lancement Génération 5 Scripts IA depuis l’APK Android...');
                        onOpenStep?.('script');
                      }}
                      className="rounded-xl border border-white/10 bg-[#140F12] p-2.5 text-left hover:border-[#E7C796] cursor-pointer"
                    >
                      <div className="text-sm">✍️</div>
                      <div className="text-[11px] font-bold text-white">5 Scripts IA</div>
                      <div className="text-[9px] text-[#9B8992]">Générer en 1 tap</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmulatorTouchLog('Ouverture Éditeur Pro 9:16 sur mobile...');
                        onOpenStep?.('pro-video-editor');
                      }}
                      className="rounded-xl border border-white/10 bg-[#140F12] p-2.5 text-left hover:border-emerald-400 cursor-pointer"
                    >
                      <div className="text-sm">🎬</div>
                      <div className="text-[11px] font-bold text-white">Montage 9:16</div>
                      <div className="text-[9px] text-[#9B8992]">FilmCraft Mobile</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmulatorTouchLog('Ouverture Terminal Finance & Trading...');
                        onOpenStep?.('finance-trading');
                      }}
                      className="rounded-xl border border-white/10 bg-[#140F12] p-2.5 text-left hover:border-[#E11D64] cursor-pointer"
                    >
                      <div className="text-sm">📈</div>
                      <div className="text-[11px] font-bold text-white">Trading IA</div>
                      <div className="text-[9px] text-[#9B8992]">Signaux &amp; Crypto</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmulatorTouchLog('Ouverture Studio 3D Spatial...');
                        onOpenStep?.('studio-3d');
                      }}
                      className="rounded-xl border border-white/10 bg-[#140F12] p-2.5 text-left hover:border-[#E7C796] cursor-pointer"
                    >
                      <div className="text-sm">🧊</div>
                      <div className="text-[11px] font-bold text-white">Studio 3D</div>
                      <div className="text-[9px] text-[#9B8992]">WebGL &amp; Render</div>
                    </button>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#140F12] p-3 space-y-2">
                    <div className="text-[10px] font-bold uppercase text-[#E7C796]">
                      Synchronisation Directe PC ↔ Téléphone
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSyncMedia('PC -> Phone', '02_videos')}
                      className="w-full rounded-lg bg-[#E11D64] py-1.5 text-[11px] font-bold text-white hover:bg-[#C81757] cursor-pointer"
                    >
                      📲 Envoyer Dernier Reel 9:16 sur mon Téléphone
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSyncMedia('Phone -> PC', '01_images')}
                      className="w-full rounded-lg border border-white/12 bg-[#0D0B0E] py-1.5 text-[11px] font-semibold text-[#C8B9C1] hover:bg-[#1B1418] cursor-pointer"
                    >
                      📥 Importer Caméra Téléphone → 01_images/
                    </button>
                  </div>
                </div>
              )}

              {(state.activeAppOnScreen === 'tiktok-preview' ||
                state.activeAppOnScreen === 'instagram-reels' ||
                state.activeAppOnScreen === 'youtube-shorts') && (
                <div className="relative flex-1 flex flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-b from-[#1B1418] via-[#140F12] to-[#0D0B0E] p-3">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#E11D64] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {state.activeAppOnScreen === 'tiktok-preview'
                        ? 'TikTok Pour Toi · 9:16'
                        : state.activeAppOnScreen === 'instagram-reels'
                          ? 'Instagram Reels · 9:16'
                          : 'YouTube Shorts · 9:16'}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-400">SAFE ZONE OK</span>
                  </div>

                  <div className="my-auto text-center space-y-2 px-2">
                    <div className="inline-block rounded-xl bg-[#E7C796] px-3 py-1 text-xs font-black text-[#0D0B0E] uppercase shadow">
                      HOOK 0–3s : STOP SCROLL !
                    </div>
                    <p className="text-sm font-black text-white leading-snug">
                      {brief.productName || 'HEYDERN — AI Video, Streaming & Business Studio'}
                    </p>
                    <p className="text-[11px] text-[#C8B9C1]">
                      {brief.keySpec || brief.heroOfferLabel || 'Sous-titres dynamiques centrés dans la zone de sécurité mobile Android 9:16.'}
                    </p>
                  </div>

                  <div className="flex items-end justify-between">
                    <div className="space-y-1 text-[11px]">
                      <div className="font-black text-white">@heydern_official</div>
                      <div className="text-[#C8B9C1] text-[10px]">
                        #reelsfactory #aiadmaster #916viral
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSimulatedLikes((n) => n + 1)}
                        className="flex flex-col items-center rounded-full bg-[#1B1418] border border-white/10 p-2 text-rose-400 hover:border-[#E11D64] cursor-pointer"
                      >
                        ❤️
                        <span className="text-[9px] font-bold text-white">{simulatedLikes}</span>
                      </button>
                      <div className="flex flex-col items-center text-[10px] text-[#C8B9C1]">
                        💬 <span>842</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {state.activeAppOnScreen === 'whatsapp-remote' && (
                <div className="flex-1 flex flex-col justify-between rounded-2xl bg-[#140F12] border border-white/10 p-3 space-y-2">
                  <div className="border-b border-white/8 pb-2">
                    <div className="text-xs font-bold text-emerald-400">
                      💬 WhatsApp / Telegram Remote Agent
                    </div>
                    <div className="text-[10px] text-[#9B8992]">
                      Télécommande vocale connectée à votre téléphone
                    </div>
                  </div>
                  <div className="space-y-2 text-[11px]">
                    <div className="rounded-xl bg-[#0D0B0E] border border-white/8 p-2 text-[#C8B9C1]">
                      🎤 <strong>Note vocale Téléphone :</strong> « Crée 5 scripts TikTok pour mon offre et lance le rendu 9:16 »
                    </div>
                    <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-2 text-emerald-300">
                      🤖 <strong>HEYDERN Studio :</strong> « 5 scripts générés dans 03_scripts/ et vidéo prête dans 02_videos/ ! »
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStep?.('voice-remote')}
                    className="w-full rounded-xl bg-[#E11D64] py-2 text-[11px] font-bold text-white hover:bg-[#C81757] cursor-pointer"
                  >
                    Ouvrir Passerelle Télécommande Vocale
                  </button>
                </div>
              )}

              {state.activeAppOnScreen === 'camera-live' && (
                <div className="flex-1 flex flex-col justify-between rounded-2xl bg-[#0D0B0E] border border-white/10 overflow-hidden p-2">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-72 object-cover rounded-xl bg-[#140F12]"
                  />
                  <div className="text-center space-y-2 py-2">
                    <div className="text-[10px] text-emerald-400 font-bold">
                      Flux Caméra Android WebRTC / USB Direct
                    </div>
                    <button
                      type="button"
                      onClick={handleCaptureEmulatorScreenshot}
                      className="rounded-full bg-[#E11D64] px-4 py-1.5 text-xs font-bold text-white shadow cursor-pointer hover:bg-[#C81757]"
                    >
                      📸 Prendre Photo → 01_images/
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Android Bottom Navigation Gesture Bar */}
            <div className="flex items-center justify-around bg-[#0D0B0E] py-2.5 border-t border-white/8 text-xs text-[#9B8992]">
              <button
                type="button"
                onClick={() => handleUpdateState({ activeAppOnScreen: 'boss4life-apk' })}
                className="hover:text-white cursor-pointer"
              >
                ◀ Retour
              </button>
              <button
                type="button"
                onClick={() => handleUpdateState({ activeAppOnScreen: 'boss4life-apk' })}
                className="h-3.5 w-14 rounded-full bg-[#2A1F24] hover:bg-[#E11D64] cursor-pointer"
                title="Accueil Android"
              />
              <button
                type="button"
                onClick={handleCaptureEmulatorScreenshot}
                className="hover:text-white cursor-pointer"
              >
                ▣ Capture
              </button>
            </div>
          </div>

          <div className="mt-3 w-full rounded-xl bg-[#0D0B0E] px-3 py-2 text-center text-[11px] text-[#E7C796] border border-white/8">
            {emulatorTouchLog}
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Bidirectional PC <-> Phone Bridge + ADB / Scrcpy + Media Sync */}
        <div className="lg:col-span-7 space-y-5">
          {/* Card 0: LIAISON BIDIRECTIONNELLE PC WINDOWS <-> TÉLÉPHONE ANDROID */}
          <div className="rounded-xl border border-[#E11D64]/35 bg-[#140F12] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Liaison Bidirectionnelle PC Windows ({state.pcBridge?.pcBridgePort || 8765} / {state.pcBridge?.pcCompanionPort || 4789}) ↔ Téléphone ({state.phoneIpAddress})
                </h3>
                <p className="text-[11px] text-[#A896A0]">
                  Synchronisation temps réel entre votre PC ({state.pcBridge?.pcDiskRoot || 'E:\\'}) et votre smartphone : presse-papiers, lancement FilmCraft-Lite, Ollama local et push APK.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                Pair #{state.pairingCode}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[#9B8992] mb-1">IP / Hôte PC Windows</label>
                <input
                  type="text"
                  value={state.pcBridge?.pcHost || '127.0.0.1'}
                  onChange={(e) => handleUpdateState({ pcBridge: { pcHost: e.target.value } })}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#9B8992] mb-1">Port Pont PC (HTTP)</label>
                <input
                  type="number"
                  value={state.pcBridge?.pcBridgePort || 8765}
                  onChange={(e) =>
                    handleUpdateState({ pcBridge: { pcBridgePort: Number(e.target.value) || 8765 } })
                  }
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs font-mono text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#9B8992] mb-1">Disque Studio PC</label>
                <input
                  type="text"
                  value={state.pcBridge?.pcDiskRoot || 'E:\\'}
                  onChange={(e) => handleUpdateState({ pcBridge: { pcDiskRoot: e.target.value } })}
                  className="h-9 w-full rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs font-mono text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#C8B9C1]">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.pcBridge?.allowPhoneToControlPc ?? true}
                  onChange={(e) =>
                    handleUpdateState({ pcBridge: { allowPhoneToControlPc: e.target.checked } })
                  }
                />
                <span>Téléphone pilote le PC</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.pcBridge?.allowPcToControlPhone ?? true}
                  onChange={(e) =>
                    handleUpdateState({ pcBridge: { allowPcToControlPhone: e.target.checked } })
                  }
                />
                <span>PC pilote le Téléphone</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.pcBridge?.autoSyncScreen ?? true}
                  onChange={(e) => handleUpdateState({ pcBridge: { autoSyncScreen: e.target.checked } })}
                />
                <span>Synchro auto captures</span>
              </label>
            </div>

            {/* Shared PC <-> Phone Clipboard */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={clipboardDraft}
                onChange={(e) => setClipboardDraft(e.target.value)}
                placeholder="Presse-papiers partagé PC ↔ Téléphone (URL, prompt, code, script)..."
                className="h-9 flex-1 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white"
              />
              <button
                type="button"
                disabled={runningPcPhone}
                onClick={() => void handlePcPhoneAction('sync_clipboard', clipboardDraft)}
                className="h-9 rounded-lg border border-[#E7C796]/45 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer whitespace-nowrap"
              >
                Synchro Presse-Papiers PC ↔ Phone
              </button>
            </div>

            {/* Direct PC <-> Phone Action Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={runningPcPhone}
                onClick={() => void handlePcPhoneAction('sync_pair')}
                className="h-9 rounded-lg bg-[#E11D64] px-3 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer truncate"
              >
                Appairer PC ↔ Phone
              </button>
              <button
                type="button"
                disabled={runningPcPhone}
                onClick={() => void handlePcPhoneAction('open_pc_filmcraft')}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer truncate"
              >
                Ouvrir FilmCraft-Lite PC
              </button>
              <button
                type="button"
                disabled={runningPcPhone}
                onClick={() => void handlePcPhoneAction('open_pc_ollama')}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white hover:border-emerald-400 cursor-pointer truncate"
              >
                Exposer Ollama E:\
              </button>
              <button
                type="button"
                disabled={runningPcPhone}
                onClick={() => void handlePcPhoneAction('capture_pc_screen')}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white hover:border-[#E7C796] cursor-pointer truncate"
              >
                Capture PC → Phone
              </button>
              <button
                type="button"
                disabled={runningPcPhone}
                onClick={() => void handlePcPhoneAction('trigger_pc_hotkey', 'CTRL+SHIFT+R (Record OBS)')}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-white hover:border-[#E7C796] cursor-pointer truncate"
              >
                Macro Clavier PC
              </button>
              <button
                type="button"
                disabled={runningPcPhone}
                onClick={() => void handlePcPhoneAction('push_apk_phone')}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-[#E7C796] hover:border-[#E7C796] cursor-pointer truncate"
              >
                Push HEYDERN.apk → Tel
              </button>
            </div>

            {state.pcBridge?.lastPcCommand && (
              <p className="text-[11px] font-mono text-emerald-300 bg-[#0D0B0E] rounded-md px-3 py-2 border border-white/8">
                {state.pcBridge.lastPcCommand}
              </p>
            )}
          </div>

          {/* Card 1: Connection Mode & IP/Port Configuration */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Liaison Directe ADB &amp; Scrcpy Smartphone (Wi-Fi / USB / WebRTC)
                </h3>
                <p className="text-xs text-[#9B8992]">
                  Accédez à la caméra, au miroir d’écran et aux dossiers <code className="text-emerald-300">/sdcard/DCIM/</code>.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-300">
                ADB {state.phoneIpAddress}:{state.adbPort}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">
                  Mode de Liaison Téléphone
                </label>
                <select
                  value={state.connectionMode}
                  onChange={(e) =>
                    handleUpdateState({
                      connectionMode: e.target.value as AndroidPhoneDeviceState['connectionMode'],
                    })
                  }
                  className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white"
                >
                  <option value="adb-wifi">ADB sans fil (Wi-Fi TCP/IP 5555)</option>
                  <option value="adb-usb">Câble USB Direct (ADB WebUSB)</option>
                  <option value="scrcpy-bridge">Miroir Écran Scrcpy 60/120 FPS</option>
                  <option value="webrtc-qr">Passerelle Mobile WebRTC / QR Code</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">
                  IP locale du Téléphone
                </label>
                <input
                  type="text"
                  value={state.phoneIpAddress}
                  onChange={(e) => handleUpdateState({ phoneIpAddress: e.target.value })}
                  placeholder="192.168.1.45"
                  className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#C8B9C1] mb-1">
                  Port ADB Sans Fil
                </label>
                <input
                  type="number"
                  value={state.adbPort}
                  onChange={(e) => handleUpdateState({ adbPort: Number(e.target.value) || 5555 })}
                  className="w-full h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-white font-mono tabular-nums"
                />
              </div>
            </div>

            {/* Quick Action ADB Buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={runningAdb}
                onClick={() => handleRunAdbCommand(`adb connect ${state.phoneIpAddress}:${state.adbPort}`)}
                className="h-9 rounded-lg bg-[#E11D64] px-3.5 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
              >
                Connecter Téléphone ({state.phoneIpAddress}:{state.adbPort})
              </button>
              <button
                type="button"
                disabled={runningAdb}
                onClick={() => handleRunAdbCommand('adb devices -l')}
                className="h-9 rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs font-semibold text-[#C8B9C1] hover:border-white/30 hover:text-white cursor-pointer whitespace-nowrap"
              >
                Lister Appareils ADB
              </button>
              <button
                type="button"
                disabled={runningAdb}
                onClick={() =>
                  handleRunAdbCommand(
                    `scrcpy --tcpip=${state.phoneIpAddress}:${state.adbPort} --video-bit-rate=${state.scrcpyBitrateMbps}M --max-fps=${state.scrcpyMaxFps}`
                  )
                }
                className="h-9 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer whitespace-nowrap"
              >
                Miroir Écran Scrcpy ({state.scrcpyMaxFps} FPS)
              </button>
              <button
                type="button"
                disabled={runningAdb}
                onClick={() => handleRunAdbCommand('adb install -r 09_exports/HEYDERN_Studio.apk')}
                className="h-9 rounded-lg border border-white/12 bg-[#1B1418] px-3 text-xs font-semibold text-white hover:border-[#E7C796] cursor-pointer whitespace-nowrap"
              >
                Installer HEYDERN .APK
              </button>
            </div>

            {/* Custom ADB Terminal Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={customAdbCmd}
                onChange={(e) => setCustomAdbCmd(e.target.value)}
                placeholder="Ex: adb shell ls -la /sdcard/DCIM/Camera"
                className="flex-1 h-9 rounded-lg border border-white/10 bg-[#0D0B0E] px-3 text-xs text-emerald-300 font-mono"
              />
              <button
                type="button"
                disabled={runningAdb}
                onClick={() => handleRunAdbCommand()}
                className="h-9 rounded-lg bg-[#1B1418] border border-white/12 px-4 text-xs font-semibold text-white hover:border-[#E11D64] cursor-pointer whitespace-nowrap"
              >
                Exécuter ADB
              </button>
            </div>

            {/* ADB Terminal Output Logs */}
            <div className="max-h-40 overflow-y-auto rounded-lg border border-white/8 bg-[#0D0B0E] p-3 font-mono text-[11px] space-y-2">
              {(Array.isArray(state.adbLogs) ? state.adbLogs : []).map((log) => (
                <div key={log.id} className="border-b border-white/5 pb-1.5">
                  <div className="text-emerald-400 font-bold">$ {log.command}</div>
                  <pre className="whitespace-pre-wrap text-[#C8B9C1] text-[10px] mt-0.5">{log.output}</pre>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Bi-directional File Sync between Phone & Workspace Folders */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#E7C796]">
              📂 Transfert Bidirectionnel Téléphone (`/sdcard/DCIM`) ↔ Studio Workspace
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                disabled={syncingMedia}
                onClick={() => handleSyncMedia('PC -> Phone', '02_videos')}
                className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 text-left hover:border-emerald-400 cursor-pointer"
              >
                <div className="text-xs font-bold text-emerald-400">📤 PC → Téléphone (Vidéos)</div>
                <div className="text-[11px] text-[#C8B9C1] mt-1">
                  Envoie <code className="text-[#E7C796]">02_videos/</code> vers <code className="text-[#E7C796]">/sdcard/DCIM/HEYDERN/</code>
                </div>
              </button>
              <button
                type="button"
                disabled={syncingMedia}
                onClick={() => handleSyncMedia('Phone -> PC', '01_images')}
                className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 text-left hover:border-[#E11D64] cursor-pointer"
              >
                <div className="text-xs font-bold text-[#E11D64]">📥 Téléphone → PC (Photos/Rushes)</div>
                <div className="text-[11px] text-[#C8B9C1] mt-1">
                  Importe la galerie du téléphone dans <code className="text-[#E7C796]">01_images/</code> &amp; <code className="text-[#E7C796]">02_videos/</code>
                </div>
              </button>
              <button
                type="button"
                disabled={syncingMedia}
                onClick={() => handleSyncMedia('PC -> Phone', '09_exports')}
                className="rounded-xl border border-white/10 bg-[#0D0B0E] p-3 text-left hover:border-[#E7C796] cursor-pointer"
              >
                <div className="text-xs font-bold text-[#E7C796]">📦 Push APK Android (09_exports)</div>
                <div className="text-[11px] text-[#C8B9C1] mt-1">
                  Copie <code className="text-[#E7C796]">HEYDERN_Studio.apk</code> sur votre téléphone
                </div>
              </button>
            </div>

            <div className="max-h-28 overflow-y-auto rounded-xl border border-white/8 bg-[#0D0B0E] p-2.5 text-[11px] space-y-1">
              {(Array.isArray(state.syncedMediaFiles) ? state.syncedMediaFiles : []).map((f) => (
                <div key={f.id} className="flex items-center justify-between text-[#C8B9C1]">
                  <span>
                    <strong className="text-emerald-400">[{f.direction}]</strong> {f.filename}
                  </span>
                  <code className="text-[10px] text-[#9B8992]">{f.path}</code>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Official API Links for Android Emulator & Phone Integration */}
          <div className="rounded-xl border border-white/10 bg-[#140F12] p-5 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#E7C796]">
              🔗 Liens API Officiels &amp; Outils Nécessaires (Émulateur Android &amp; Liaison Téléphone)
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ANDROID_PHONE_API_LINKS.map((tool) => (
                <div
                  key={tool.id}
                  className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{tool.name}</span>
                      <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        {tool.category}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#9B8992]">{tool.description}</p>
                    <div className="mt-1.5 rounded bg-[#140F12] border border-white/8 px-2 py-1 font-mono text-[10px] text-[#E7C796] truncate">
                      {tool.endpoint}
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <a
                      href={tool.docsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-white/10 bg-[#1B1418] px-2.5 py-1 text-[10px] font-bold text-[#C8B9C1] hover:text-white"
                    >
                      📖 Docs API
                    </a>
                    <a
                      href={tool.apiConsoleUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-[#E11D64]/15 border border-[#E11D64]/40 px-2.5 py-1 text-[10px] font-bold text-[#E7C796] hover:bg-[#E11D64]/25"
                    >
                      🔑 Clé / Téléchargement
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
