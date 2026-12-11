import React, { useEffect, useState } from 'react';
import {
  DaVinciResolveState,
  fetchDaVinciResolveStateApi,
  generateDaVinciResolveExportApi,
  saveDaVinciResolveStateApi,
} from '../services/studioApi';

export interface DaVinciColorGradePayload {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
}

export const DaVinciResolvePanel: React.FC<{
  projectName?: string;
  onApplyColorGradeToEditor?: (grade: DaVinciColorGradePayload) => void;
}> = ({ projectName, onApplyColorGradeToEditor }) => {
  const [state, setState] = useState<DaVinciResolveState | null>(null);
  const [exportRes, setExportRes] = useState<{
    fcpxmlFile: string;
    pythonScriptFile: string;
    savedFolder: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchDaVinciResolveStateApi()
      .then((r) => setState(r.state))
      .catch(() => {});
  }, []);

  const handleToggleNeural = async (key: keyof DaVinciResolveState['neuralEngineFeatures']) => {
    if (!state) return;
    const nextFeatures = {
      ...state.neuralEngineFeatures,
      [key]: !state.neuralEngineFeatures[key],
    };
    setState({ ...state, neuralEngineFeatures: nextFeatures });
    await saveDaVinciResolveStateApi({ neuralEngineFeatures: nextFeatures }).catch(() => {});
  };

  const handleExportBridge = async () => {
    setBusy(true);
    try {
      const res = await generateDaVinciResolveExportApi({
        projectName: projectName || 'HEYDERN_Reels_916',
      });
      setExportRes(res);
    } finally {
      setBusy(false);
    }
  };

  if (!state) return null;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#140F12] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-lg border border-[#E7C796]/35 bg-[#E7C796]/10 px-3 py-1 text-[11px] font-bold uppercase text-[#E7C796]">
            BLACKMAGIC DESIGN · DAVINCI RESOLVE STUDIO 19 BRIDGE
          </span>
          <h3 className="mt-1.5 text-lg font-bold text-white">
            Intégration Native DaVinci Resolve 19 (Cut · Edit · Fusion · Color · Fairlight · Deliver)
          </h3>
          <p className="text-xs text-[#C8B9C1]">
            Liaison directe avec <a href={state.officialUrl} target="_blank" rel="noreferrer" className="text-[#E7C796] underline">{state.officialUrl}</a> et export Timeline <code className="text-[#E7C796]">.FCPXML 1.10</code> + Script Python DaVinci Neural Engine dans <code className="text-[#E7C796]">09_exports/</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onApplyColorGradeToEditor && (
            <button
              type="button"
              onClick={() =>
                onApplyColorGradeToEditor({
                  brightness: 108,
                  contrast: 118,
                  saturation: 122,
                  warmth: 12,
                })
              }
              className="rounded-xl border border-[#E7C796]/45 bg-[#1B1418] px-3.5 py-2.5 text-xs font-bold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer"
            >
              🎨 Appliquer LUT Resolve au Clip Actif
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={handleExportBridge}
            className="rounded-xl bg-[#E11D64] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer"
          >
            {busy ? '⏳ Génération FCPXML + Python...' : '🎬 Exporter Timeline vers DaVinci Resolve 19'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['Cut', 'Edit', 'Fusion', 'Color', 'Fairlight', 'Deliver'] as const).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => {
              setState({ ...state, activePage: page });
              saveDaVinciResolveStateApi({ activePage: page }).catch(() => {});
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              state.activePage === page
                ? 'bg-[#E11D64] text-white font-bold'
                : 'border border-white/10 bg-[#0D0B0E] text-[#C8B9C1] hover:bg-[#1B1418]'
            }`}
          >
            Page {page}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          Object.keys(state.neuralEngineFeatures) as Array<
            keyof DaVinciResolveState['neuralEngineFeatures']
          >
        ).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => handleToggleNeural(k)}
            className={`rounded-xl border p-2 text-left text-xs cursor-pointer ${
              state.neuralEngineFeatures[k]
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-white/10 bg-[#0D0B0E] text-[#9B8992]'
            }`}
          >
            <div className="font-bold">{state.neuralEngineFeatures[k] ? '✅' : '⬜'} {k}</div>
          </button>
        ))}
      </div>

      {exportRes && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 text-xs text-emerald-300">
          ✅ Fichiers générés dans <strong>{exportRes.savedFolder}/</strong> :{' '}
          <code>{exportRes.fcpxmlFile}</code> &amp; <code>{exportRes.pythonScriptFile}</code>
        </div>
      )}
    </div>
  );
};
