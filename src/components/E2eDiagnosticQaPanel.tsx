import React, { useState } from 'react';
import {
  FullE2eAuditReport,
  runFullSeniorE2eAuditApi,
} from '../services/studioApi';

export const E2eDiagnosticQaPanel: React.FC = () => {
  const [report, setReport] = useState<FullE2eAuditReport | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRunAudit = async () => {
    setRunning(true);
    setError(null);
    try {
      const res = await runFullSeniorE2eAuditApi();
      setReport(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de l’audit E2E');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase text-emerald-400">
            CENTRE DE DIAGNOSTIC &amp; QA SENIOR — AUTO-TESTS E2E RÉELS
          </span>
          <h3 className="mt-2 text-xl font-bold text-white">
            Suite d’Auto-Tests E2E Intégrée (7 Missions Critiques · Zéro Mock)
          </h3>
          <p className="text-xs text-[#A896A0] mt-1">
            Teste en conditions réelles les 5 catégories métier, tous les Agents IA + Routeur Multi-LLM + API UNI, les workflows n8n-master, les éditeurs 9:16 + DaVinci Resolve + Studio 3D, le Studio Live + Émulateur Android, les exports réels Word/Excel + Finance/Trading et le Pont PC Windows 8765.
          </p>
        </div>

        <button
          type="button"
          disabled={running}
          onClick={handleRunAudit}
          className="rounded-xl bg-[#E11D64] px-6 py-3 text-xs font-bold text-white shadow-lg shadow-[#E11D64]/25 hover:bg-[#C81757] cursor-pointer"
        >
          {running ? '⏳ Audit E2E Complet en cours...' : '🚀 Lancer l’Audit Complet (1-Clic)'}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-bold text-rose-300">
          ❌ {error}
        </div>
      )}

      {report && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300">
                STATUT GLOBAL : {report.overallStatus}
              </span>
              <span className="text-xs font-bold text-white">
                {report.passCount} PASS · {report.warnCount} WARN · {report.failCount} FAIL
              </span>
            </div>
            <span className="text-xs font-mono text-emerald-400">
              Durée totale : {report.totalDurationMs} ms · Run ID : {report.runId}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {report.checks.map((chk) => (
              <div
                key={chk.id}
                className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${
                        chk.status === 'PASS'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                          : chk.status === 'WARN'
                            ? 'bg-[#E7C796]/15 text-[#E7C796] border border-[#E7C796]/35'
                            : 'bg-rose-500/15 text-rose-400 border border-rose-500/35'
                      }`}
                    >
                      {chk.status}
                    </span>
                    <span className="text-sm font-bold text-white">{chk.title}</span>
                  </div>
                  <span className="font-mono text-xs text-[#E7C796]">{chk.latencyMs} ms</span>
                </div>

                <p className="text-xs font-semibold text-emerald-300">{chk.summary}</p>

                <div className="rounded-lg border border-white/8 bg-[#140F12] p-2.5 font-mono text-[11px] text-[#C8B9C1] space-y-1">
                  {chk.logs.map((l, i) => (
                    <div key={i}>• {l}</div>
                  ))}
                </div>

                {chk.artifactsCreated.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {chk.artifactsCreated.map((art, i) => (
                      <span
                        key={i}
                        className="rounded border border-white/10 bg-[#1B1418] px-2 py-0.5 font-mono text-[10px] text-[#E7C796]"
                      >
                        📄 {art}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
