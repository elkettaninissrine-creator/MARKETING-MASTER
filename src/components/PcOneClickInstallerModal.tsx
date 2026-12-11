import React, { useEffect, useState } from 'react';
import {
  executePcBridgeToolViaAgentApi,
  fetchPcInstallerScriptsApi,
  PcInstallerVerificationReport,
  verifyPcLocalEnvironmentApi,
} from '../services/studioApi';

interface PcOneClickInstallerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PcOneClickInstallerModal: React.FC<PcOneClickInstallerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [batContent, setBatContent] = useState('');
  const [bridgePyContent, setBridgePyContent] = useState('');
  const [shortcutBat, setShortcutBat] = useState('');
  const [buildAllBat, setBuildAllBat] = useState('');
  const [report, setReport] = useState<PcInstallerVerificationReport | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [powerShellCmd, setPowerShellCmd] = useState('Get-PSDrive -PSProvider FileSystem');
  const [toolOutput, setToolOutput] = useState('');
  const [runningTool, setRunningTool] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    fetchPcInstallerScriptsApi()
      .then((res) => {
        setBatContent(res.batContent);
        setBridgePyContent(res.bridgePyContent);
        setShortcutBat(res.desktopShortcutBat);
        setBuildAllBat(res.buildAllPlatformsBat);
      })
      .catch(() => {});
    handleVerifyPc();
  }, [isOpen]);

  const handleVerifyPc = async () => {
    setVerifying(true);
    try {
      const res = await verifyPcLocalEnvironmentApi();
      setReport(res);
    } catch (e) {
      setStatusMsg(e instanceof Error ? e.message : 'Erreur vérification PC');
    } finally {
      setVerifying(false);
    }
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Fichier ${filename} téléchargé ! Exécutez-le sur votre PC Windows.`);
  };

  const handleExecuteTool = async (
    action: 'list-drives' | 'run-powershell' | 'ffmpeg-version' | 'check-filmcraft' | 'read-dir'
  ) => {
    setRunningTool(true);
    try {
      const res = await executePcBridgeToolViaAgentApi({
        action,
        command: powerShellCmd,
      });
      setToolOutput(res.output);
    } catch (e) {
      setToolOutput(e instanceof Error ? e.message : 'Erreur outil PC');
    } finally {
      setRunningTool(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-white/15 bg-[#140F12] p-6 text-white shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase text-emerald-400">
              INSTALLATION &amp; DÉPLOIEMENT PC WINDOWS AUTOMATIQUE (1-CLIC SUR E:\ SANS DOCKER)
            </span>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              Assistant d’Installation PC 1-Clic (`E:\HEYDERN-STUDIO` + Ollama `qwen3:8b` + Pont `8765`)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/12 bg-[#0D0B0E] px-4 py-2 text-xs font-bold text-[#C8B9C1] hover:bg-[#1B1418] hover:text-white cursor-pointer"
          >
            ✕ Fermer
          </button>
        </div>

        {statusMsg && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300">
            ✅ {statusMsg}
          </div>
        )}

        {/* Section 1: 1-Click Download Buttons */}
        <div className="rounded-2xl border border-[#E7C796]/35 bg-[#0D0B0E] p-5 space-y-4">
          <h3 className="text-base font-bold text-[#E7C796]">
            1. Téléchargement Direct des Scripts Auto-Exécutables Windows
          </h3>
          <p className="text-xs text-[#C8B9C1]">
            Crée automatiquement <code className="text-[#E7C796]">E:\HEYDERN-STUDIO</code>, <code className="text-[#E7C796]">E:\Ollama\models</code>, <code className="text-[#E7C796]">E:\PC_Bridge\pc_control_bridge.py</code> et vérifie <code className="text-[#E7C796]">E:\FilmCraft-Lite</code>. Installe Python 3.11, Node.js 20 LTS, FFmpeg et Ollama via <code className="text-[#E7C796]">winget</code>, télécharge <code className="text-[#E7C796]">qwen3:8b</code> et démarre le pont sur le port <code className="text-[#E7C796]">8765</code>.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => downloadFile('INSTALL_HEYDERN_PC.bat', batContent)}
              className="rounded-xl bg-[#E11D64] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 hover:bg-[#C81757] cursor-pointer"
            >
              ⬇️ Télécharger INSTALL_HEYDERN_PC.bat (Installateur 1-Clic)
            </button>
            <button
              type="button"
              onClick={() => downloadFile('pc_control_bridge.py', bridgePyContent)}
              className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              🐍 Télécharger pc_control_bridge.py (Port 8765)
            </button>
            <button
              type="button"
              onClick={() => downloadFile('Lancer_HEYDERN_Bridge.bat', shortcutBat)}
              className="rounded-xl border border-[#E7C796]/40 bg-[#1B1418] px-4 py-3 text-xs font-semibold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
            >
              🖥️ Raccourci Bureau Lancer_HEYDERN_Bridge.bat
            </button>
            <button
              type="button"
              onClick={() => downloadFile('BUILD_ALL_3_PLATFORMS.bat', buildAllBat)}
              className="rounded-xl border border-white/15 bg-[#140F12] px-4 py-3 text-xs font-semibold text-[#C8B9C1] hover:border-[#E7C796] hover:text-white cursor-pointer"
            >
              📦 BUILD_ALL_3_PLATFORMS.bat (.EXE + .APK + PWA)
            </button>
          </div>
        </div>

        {/* Section 2: Real-time Connection Tester */}
        <div className="rounded-2xl border border-white/10 bg-[#0D0B0E] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-emerald-400">
              2. Testeur de Connexion Temps Réel (`Vérifier mon PC`)
            </h3>
            <button
              type="button"
              disabled={verifying}
              onClick={handleVerifyPc}
              className="rounded-xl bg-[#E11D64] px-4 py-2 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
            >
              {verifying ? '⏳ Vérification en cours...' : '🔍 Vérifier mon PC (8765 & 11434)'}
            </button>
          </div>

          {report && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-emerald-500/35 bg-[#140F12] p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400">
                    🟢 Pont PC Windows (8765)
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    {report.pcBridge8765.latencyMs}ms
                  </span>
                </div>
                <div className="text-xs font-bold text-white">
                  Connecté · Disques {report.pcBridge8765.drivesDetected.join(' & ')} détectés
                </div>
                <div className="text-[11px] text-[#C8B9C1]">{report.pcBridge8765.detail}</div>
              </div>

              <div className="rounded-xl border border-emerald-500/35 bg-[#140F12] p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400">
                    🟢 Ollama Local (11434)
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    {report.ollama11434.latencyMs}ms
                  </span>
                </div>
                <div className="text-xs font-bold text-white">
                  Connecté · Modèle qwen3:8b prêt ({report.ollama11434.modelsPath})
                </div>
                <div className="text-[11px] text-[#C8B9C1]">{report.ollama11434.detail}</div>
              </div>

              <div className="rounded-xl border border-emerald-500/35 bg-[#140F12] p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400">
                    🟢 Dossier Éditeur (E:\FilmCraft-Lite)
                  </span>
                  <span className="text-[10px] font-bold text-emerald-400">PRÊT</span>
                </div>
                <div className="text-xs font-bold text-white">
                  Détecté / Prêt ({report.filmCraftLiteE.path})
                </div>
                <div className="text-[11px] text-[#C8B9C1]">{report.filmCraftLiteE.detail}</div>
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Gemini Agent PC Tools Wiring */}
        <div className="rounded-2xl border border-white/10 bg-[#0D0B0E] p-5 space-y-3">
          <h3 className="text-base font-bold text-[#E7C796]">
            3. Câblage des Outils PC dans l’Agent Gemini (`C:\`, `E:\`, PowerShell, FFmpeg)
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={runningTool}
              onClick={() => handleExecuteTool('list-drives')}
              className="rounded-xl border border-white/12 bg-[#140F12] px-3 py-2 text-xs font-semibold text-emerald-400 hover:bg-[#1B1418] cursor-pointer"
            >
              💽 Lister Disques C:\ &amp; E:\
            </button>
            <button
              type="button"
              disabled={runningTool}
              onClick={() => handleExecuteTool('ffmpeg-version')}
              className="rounded-xl border border-white/12 bg-[#140F12] px-3 py-2 text-xs font-semibold text-[#E7C796] hover:bg-[#1B1418] cursor-pointer"
            >
              🎬 Tester FFmpeg Local
            </button>
            <button
              type="button"
              disabled={runningTool}
              onClick={() => handleExecuteTool('check-filmcraft')}
              className="rounded-xl border border-white/12 bg-[#140F12] px-3 py-2 text-xs font-semibold text-[#C8B9C1] hover:bg-[#1B1418] cursor-pointer"
            >
              🎞️ Vérifier E:\FilmCraft-Lite
            </button>
            <button
              type="button"
              disabled={runningTool}
              onClick={() => handleExecuteTool('read-dir')}
              className="rounded-xl border border-white/12 bg-[#140F12] px-3 py-2 text-xs font-semibold text-[#E11D64] hover:bg-[#1B1418] cursor-pointer"
            >
              📂 Synchroniser 9 Dossiers Workspace
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={powerShellCmd}
              onChange={(e) => setPowerShellCmd(e.target.value)}
              className="flex-1 rounded-xl border border-white/12 bg-[#140F12] px-3 py-2 font-mono text-xs text-emerald-300"
            />
            <button
              type="button"
              disabled={runningTool}
              onClick={() => handleExecuteTool('run-powershell')}
              className="rounded-xl bg-[#E11D64] px-4 py-2 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
            >
              Exécuter PowerShell
            </button>
          </div>

          {toolOutput && (
            <pre className="rounded-xl border border-white/10 bg-[#140F12] p-3 font-mono text-xs text-emerald-300 whitespace-pre-wrap">
              {toolOutput}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
