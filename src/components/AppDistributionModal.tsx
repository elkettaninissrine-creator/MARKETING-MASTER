import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Globe,
  Laptop,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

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
              <h3 className="text-base font-semibold text-white">Installer BOSS4LIFE AD MASTER V3.5 sur iPhone / iPad</h3>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#D6C6CE]">
                <li>Appuyez sur le bouton <strong>Partager</strong> de Safari.</li>
                <li>Faites défiler et touchez <strong>Sur l’écran d’accueil</strong>.</li>
                <li>Confirmez avec <strong>Ajouter</strong>.</li>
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
  const [tab, setTab] = useState<'web' | 'exe' | 'apk'>('web');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-xl border border-white/12 bg-[#140F12] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/8 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-[#E7C796]">Distribution Multi-Plateformes</p>
            <h2 className="font-display text-2xl font-semibold text-white">
              BOSS4LIFE AD MASTER V3.5 · Web App · Windows EXE · Android APK
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#A896A0] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Platform Tabs */}
        <div className="flex items-center gap-1.5 border-b border-white/8 bg-[#0D0B0E] px-6 py-3">
          {(
            [
              { id: 'web', label: 'Web App / PWA (Instantané)', icon: Globe },
              { id: 'exe', label: 'Windows (.EXE)', icon: Laptop },
              { id: 'apk', label: 'Android (.APK)', icon: Smartphone },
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

        {/* Body */}
        <div className="p-6 space-y-5 text-xs text-[#D6C6CE]">
          {tab === 'web' && (
            <div className="space-y-4">
              <p className="text-sm text-white font-medium">
                Installation immédiate sur Windows, macOS, Android et iOS (mode application autonome)
              </p>
              <p className="leading-relaxed text-[#B7A6AF]">
                Votre Web App inclut un Service Worker hors-ligne, un Web App Manifest complet et des icônes PNG haute définition. Installez-la maintenant en 1 clic sans téléchargement lourd :
              </p>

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

          {tab === 'exe' && (
            <div className="space-y-4">
              <p className="text-sm text-white font-medium">
                Package Desktop Windows (.EXE installateur NSIS + .EXE portable) via Electron
              </p>
              <p className="leading-relaxed text-[#B7A6AF]">
                L’architecture Electron complète est pré-configurée (<code className="text-[#E7C796]">electron/main.cjs</code> et <code className="text-[#E7C796]">electron-builder.json</code>). Dès l’installation et le 1er lancement sur Windows, l’app crée automatiquement ses <strong>12 dossiers dédiés</strong> dans <code className="text-[#E7C796]">Documents/BOSS4LIFE_AD_MASTER_V3.5/</code> (Images, Vidéos, Scripts, Prompts, Voix, Exports, Workflows, Projets, Voix Clonées, Campagnes, Templates, Imports PC).
              </p>

              <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#E7C796]">Commande de compilation Windows .EXE</span>
                  <button
                    type="button"
                    onClick={() =>
                      copyCommand('exe', 'npm install -D electron electron-builder && npm run build:exe')
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-white hover:text-[#E7C796] cursor-pointer"
                  >
                    {copiedKey === 'exe' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedKey === 'exe' ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto font-mono text-[11px] text-white">
                  npm install -D electron electron-builder &amp;&amp; npm run build:exe
                </pre>
                <p className="text-[11px] text-[#9B8992]">
                  Sortie générée : <code>release/BOSS4LIFE-AD-MASTER-V3.5-Setup.exe</code> et <code>release/BOSS4LIFE-AD-MASTER-V3.5-Portable.exe</code>.
                </p>
              </div>
            </div>
          )}

          {tab === 'apk' && (
            <div className="space-y-4">
              <p className="text-sm text-white font-medium">
                Application Android native (.APK) via Capacitor 6 + Gradle
              </p>
              <p className="leading-relaxed text-[#B7A6AF]">
                La configuration Capacitor Android (<code className="text-[#E7C796]">capacitor.config.ts</code>) est prête avec l’ID <code className="text-white">com.boss4life.admaster.v35</code>, les icônes et la connexion directe vers votre serveur API déployé.
              </p>

              <div className="rounded-lg border border-white/8 bg-[#0D0B0E] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#E7C796]">Commande de génération Android .APK</span>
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
                    {copiedKey === 'apk' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedKey === 'apk' ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto font-mono text-[11px] text-white">
                  npm install @capacitor/core @capacitor/android &amp;&amp; npm install -D @capacitor/cli &amp;&amp; npm run build:apk
                </pre>
                <p className="text-[11px] text-[#9B8992]">
                  Sortie générée : <code>android/app/build/outputs/apk/debug/app-debug.apk</code>. Poussez le projet sur GitHub pour télécharger automatiquement les artefacts <code>.exe</code> et <code>.apk</code> depuis l’onglet Actions sans installer Android Studio.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
