import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Globe,
  Laptop,
  Loader2,
  PackageCheck,
  Smartphone,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import {
  fetchPcInstallerScriptsApi,
  generateMultiPlatformPackagesApi,
} from '../services/studioApi';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-400/40 bg-[#1B1418] px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>Mode hors-ligne · Éditeur local et données en cache actifs</span>
    </div>
  );
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return compact ? null : (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
        <Check className="h-4 w-4" />
        <span>Application déjà installée en mode natif</span>
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E11D64] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#C81757] cursor-pointer whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Installer l’App (Desktop / Mobile)</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3 text-xs font-semibold text-[#E7C796] cursor-pointer whitespace-nowrap"
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span>Installer sur iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-sm rounded-xl border border-white/12 bg-[#140F12] p-6 space-y-4">
              <h3 className="text-base font-semibold text-white">
                Installer HEYDERN sur iPhone / iPad
              </h3>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#D6C6CE]">
                <li>
                  Appuyez sur le bouton <strong>Partager</strong> de Safari.
                </li>
                <li>
                  Faites défiler et touchez <strong>Sur l’écran d’accueil</strong>.
                </li>
                <li>
                  Confirmez avec <strong>Ajouter</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="h-10 w-full rounded-lg bg-[#E11D64] text-xs font-semibold text-white cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

interface AppDistributionModalProps {
  open: boolean;
  onClose: () => void;
}

export function AppDistributionModal({ open, onClose }: AppDistributionModalProps) {
  const [tab, setTab] = useState<'exe' | 'apk' | 'web'>('exe');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [generatingPacks, setGeneratingPacks] = useState(false);
  const [packResult, setPackResult] = useState<{
    ok: boolean;
    savedFolder: string;
    files: Array<{
      platform: string;
      filename: string;
      relativePath: string;
      description: string;
      content: string;
    }>;
  } | null>(null);
  const [masterBatScripts, setMasterBatScripts] = useState<{
    installBatFilename: string;
    installBatContent: string;
    buildAllBatFilename: string;
    buildAllBatContent: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setGeneratingPacks(true);
    Promise.all([
      generateMultiPlatformPackagesApi({ target: 'all', appUrl: window.location.origin }),
      fetchPcInstallerScriptsApi(),
    ])
      .then(([pRes, bRes]) => {
        setPackResult(pRes);
        setMasterBatScripts({
          installBatFilename: bRes.batFilename,
          installBatContent: bRes.batContent,
          buildAllBatFilename: 'BUILD_ALL_3_PLATFORMS.bat',
          buildAllBatContent: bRes.buildAllPlatformsBat,
        });
      })
      .catch(() => {})
      .finally(() => setGeneratingPacks(false));
  }, [open]);

  if (!open) return null;

  const copyCommand = async (key: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-xl border border-white/12 bg-[#140F12] shadow-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-[#E7C796]">
              Centre de Packaging Multi-Plateforme (3 Applications Complètes)
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              1. App PC Local (.EXE) · 2. App Android (.APK) · 3. Web App (PWA)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {masterBatScripts && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      masterBatScripts.buildAllBatFilename,
                      masterBatScripts.buildAllBatContent
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E11D64] px-3.5 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>BUILD_ALL_3_PLATFORMS.bat</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      masterBatScripts.installBatFilename,
                      masterBatScripts.installBatContent
                    )
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E7C796]/50 bg-[#1B1418] px-3.5 text-xs font-bold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>INSTALL_HEYDERN_PC.bat (E:\)</span>
                </button>
              </>
            )}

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

        {/* Platform Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 bg-[#0D0B0E] px-6 py-3">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'exe', label: '1. App PC Local Windows (.EXE)', icon: Laptop },
                { id: 'apk', label: '2. App Android Mobile (.APK)', icon: Smartphone },
                { id: 'web', label: '3. Web App / PWA (Production)', icon: Globe },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'bg-[#E11D64] text-white' : 'text-[#B7A6AF] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {generatingPacks ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#E7C796]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Génération des 3 packs dans 06_exports/...</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <PackageCheck className="h-3.5 w-3.5" />
              <span>3 Packages générés dans 06_exports/</span>
            </span>
          )}
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs text-[#D6C6CE]">
          {tab === 'exe' && (
            <div className="space-y-4">
              <p className="text-sm text-white font-semibold">
                1. Application PC Local Windows (.EXE NSIS + Portable.exe + Pont Local E:\)
              </p>
              <p className="leading-relaxed text-[#B7A6AF]">
                L’application Desktop Windows Electron (<code className="text-[#E7C796]">electron/main.cjs</code>) démarre automatiquement le Pont Contrôle PC (<code className="text-white">E:\PC_Bridge\pc_control_bridge.py</code> sur le port <code className="text-white">8765</code>), configure <code className="text-white">OLLAMA_MODELS=E:\Ollama\models</code> (<code className="text-white">qwen3:8b</code>), relie <code className="text-white">E:\FilmCraft-Lite</code> et crée les 12 dossiers dans <code className="text-[#E7C796]">E:\HEYDERN-STUDIO</code>.
              </p>

              {packResult && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {packResult.files
                    .filter((f) => f.filename.endsWith('.bat') || f.filename.endsWith('.cjs'))
                    .map((f) => (
                      <button
                        key={f.filename}
                        type="button"
                        onClick={() => downloadTextFile(f.filename, f.content)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                        <span>Télécharger {f.filename}</span>
                      </button>
                    ))}
                </div>
              )}

              <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#E7C796]">
                    Commande de compilation Windows .EXE (NSIS + Portable)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyCommand('exe', 'npm install -D electron electron-builder && npm run build:exe')
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-white hover:text-[#E7C796] cursor-pointer"
                  >
                    {copiedKey === 'exe' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === 'exe' ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto font-mono text-[11px] text-white">
                  npm install -D electron electron-builder &amp;&amp; npm run build:exe
                </pre>
                <p className="text-[11px] text-[#9B8992]">
                  Sortie générée : <code>dist-releases/windows/HEYDERN Setup.exe</code> et <code>HEYDERN-Portable.exe</code>.
                </p>
              </div>
            </div>
          )}

          {tab === 'apk' && (
            <div className="space-y-4">
              <p className="text-sm text-white font-semibold">
                2. Application Android Mobile (.APK) via Capacitor 6 + Gradle
              </p>
              <p className="leading-relaxed text-[#B7A6AF]">
                La configuration Capacitor Android (<code className="text-[#E7C796]">capacitor.config.ts</code>) est prête avec l’ID <code className="text-white">com.heydern.studio</code>, les permissions caméra/micro pour le Studio Live WebRTC et la télécommande vocale Telegram/WhatsApp.
              </p>

              {packResult && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {packResult.files
                    .filter((f) => f.filename.includes('capacitor'))
                    .map((f) => (
                      <button
                        key={f.filename}
                        type="button"
                        onClick={() => downloadTextFile(f.filename, f.content)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                        <span>Télécharger {f.filename}</span>
                      </button>
                    ))}
                </div>
              )}

              <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#E7C796]">
                    Commande de génération Android .APK
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyCommand(
                        'apk',
                        'npm install @capacitor/core @capacitor/android && npm install -D @capacitor/cli && npm run build:apk'
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-white hover:text-[#E7C796] cursor-pointer"
                  >
                    {copiedKey === 'apk' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedKey === 'apk' ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto font-mono text-[11px] text-white">
                  npm install @capacitor/core @capacitor/android &amp;&amp; npm install -D @capacitor/cli &amp;&amp; npm run build:apk
                </pre>
                <p className="text-[11px] text-[#9B8992]">
                  Sortie générée : <code>dist-releases/android/HEYDERN.apk</code> (et archive complète <code>dist-releases/HEYDERN_RELEASE_PACKAGE.zip</code>).
                </p>
              </div>
            </div>
          )}

          {tab === 'web' && (
            <div className="space-y-4">
              <p className="text-sm text-white font-semibold">
                3. Web App / PWA Production Ready (Installation directe Bureau & Mobile)
              </p>
              <p className="leading-relaxed text-[#B7A6AF]">
                Votre Web App inclut un Service Worker hors-ligne, un Web App Manifest complet et la détection dynamique des URLs backend (<code className="text-white">127.0.0.1:8765</code> & <code className="text-white">127.0.0.1:11434</code>).
              </p>

              {masterBatScripts && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        masterBatScripts.buildAllBatFilename,
                        masterBatScripts.buildAllBatContent
                      )
                    }
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E7C796]/50 bg-[#1B1418] px-4 text-xs font-bold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Télécharger BUILD_ALL_3_PLATFORMS.bat (Web PWA + .EXE + .APK)</span>
                  </button>
                </div>
              )}

              <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-white">Statut PWA</p>
                  <p className="text-[#9B8992] mt-0.5">
                    {isInstalled
                      ? 'Application déjà installée en fenêtre native.'
                      : isInstallable
                      ? 'Prête pour l’installation directe sur votre appareil.'
                      : 'Ouvrez dans Chrome ou Edge (hors iframe) puis cliquez sur l’icône d’installation dans la barre d’adresse.'}
                  </p>
                </div>

                {isInstallable ? (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#E11D64] px-4 text-xs font-semibold text-white hover:bg-[#C81757] cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>Installer maintenant</span>
                  </button>
                ) : (
                  <PWAInstallButton />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
