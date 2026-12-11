import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  FolderSync,
  Globe,
  HardDrive,
  Loader2,
  LogIn,
  LogOut,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { CampaignProject, FunnelStep } from '../types/campaign';
import {
  CloudUserProfile,
  CloudWorkspaceSnapshot,
  deleteCloudWorkspaceSnapshot,
  ensureUserCloudProfile,
  listCloudWorkspaceSnapshots,
  saveCloudWorkspaceSnapshot,
  signInWithGoogleCloud,
  signOutGoogleCloud,
  subscribeFirebaseAuth,
  updateUserCloudPreferences,
} from '../services/firebase';
import {
  exportUniversalDevBundleApi,
  fetchClickUpStateApi,
  fetchHrMembersApi,
  fetchPersonalMlApi,
  importUniversalDevBundleApi,
  saveWorkspaceFile,
} from '../services/studioApi';

interface AccountSyncModuleProps {
  project: CampaignProject;
  onNavigate?: (target: FunnelStep) => void;
}

export function AccountSyncModule({ project, onNavigate }: AccountSyncModuleProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<CloudUserProfile | null>(null);
  const [snapshots, setSnapshots] = useState<CloudWorkspaceSnapshot[]>([]);
  const [folderTarget, setFolderTarget] = useState<'pc' | 'cloud' | 'web'>('cloud');
  const [localPcPath, setLocalPcPath] = useState('E:\\FilmCraft-Lite');
  const [snapshotLabel, setSnapshotLabel] = useState('Sauvegarde Complète Workspace V3.5');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const unsub = subscribeFirebaseAuth((u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        void (async () => {
          try {
            const prof = await ensureUserCloudProfile(u, folderTarget, localPcPath);
            setProfile(prof);
            setFolderTarget(prof.folderTarget || 'cloud');
            if (prof.localPcPath) setLocalPcPath(prof.localPcPath);
            const snaps = await listCloudWorkspaceSnapshots(u.uid);
            setSnapshots(snaps);
          } catch (err) {
            setNotice({
              kind: 'error',
              text: err instanceof Error ? err.message : 'Erreur chargement profil Cloud.',
            });
          }
        })();
      } else {
        setProfile(null);
        setSnapshots([]);
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignIn = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const u = await signInWithGoogleCloud();
      const snaps = await listCloudWorkspaceSnapshots(u.uid);
      setSnapshots(snaps);
      setNotice({
        kind: 'success',
        text: `Connecté avec succès au compte Cloud ${u.email || u.displayName} !`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Connexion Google annulée.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleCloud();
    setNotice({ kind: 'success', text: 'Session Cloud déconnectée.' });
  };

  const handleSaveDestinationPrefs = async () => {
    setBusy(true);
    setNotice(null);
    try {
      if (user) {
        await updateUserCloudPreferences(user.uid, {
          folderTarget,
          localPcPath,
        });
      }
      localStorage.setItem(
        'boss4life_folder_routing',
        JSON.stringify({ folderTarget, localPcPath, updatedAt: new Date().toISOString() })
      );
      setNotice({
        kind: 'success',
        text: `Destination principale des 12 dossiers configurée sur : ${folderTarget.toUpperCase()} (${localPcPath}).`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur sauvegarde préférences.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleFullSyncNow = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const [hrRes, cuRes, mlRes, bundleRes] = await Promise.all([
        fetchHrMembersApi(),
        fetchClickUpStateApi(),
        fetchPersonalMlApi(),
        exportUniversalDevBundleApi(['all']),
      ]);

      const fullPayload = {
        ...bundleRes.bundle,
        activeProject: project,
        folderTarget,
        localPcPath,
      };
      const jsonString = JSON.stringify(fullPayload, null, 2);

      // 1. Save to Web Server Workspace (08_projets/)
      const filename = `account_sync_${Date.now()}.json`;
      await saveWorkspaceFile({
        folder: '08_projets',
        filename,
        content: jsonString,
      });

      // 2. Save to Firebase Cloud Firestore if signed in
      if (user) {
        await saveCloudWorkspaceSnapshot(user.uid, {
          label: snapshotLabel.trim() || `Sync ${project.name}`,
          targetMode: folderTarget,
          projectName: project.name,
          summary: JSON.stringify({
            projectName: project.name,
            brief: project.brief,
            hrCount: hrRes.members.length,
            tasksCount: cuRes.tasks.length,
            mlRulesCount: mlRes.state.learnedRules.length,
          }).slice(0, 3900),
          counts: {
            hrMembers: hrRes.members.length,
            tasks: cuRes.tasks.length,
            mlRules: mlRes.state.learnedRules.length,
          },
        });
        const snaps = await listCloudWorkspaceSnapshots(user.uid);
        setSnapshots(snaps);
      }

      // 3. Trigger PC download if target is PC
      if (folderTarget === 'pc') {
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }

      setNotice({
        kind: 'success',
        text: `Travail sauvegardé avec succès (${user ? 'Cloud Firestore + ' : ''}Serveur Web 08_projets/${filename}${folderTarget === 'pc' ? ' + Téléchargé sur PC' : ''}) !`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la synchronisation multi-cibles.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreSnapshot = async (snap: CloudWorkspaceSnapshot) => {
    setBusy(true);
    setNotice(null);
    try {
      const parsed = JSON.parse(snap.summary || '{}') as Record<string, unknown>;
      await importUniversalDevBundleApi(parsed);
      setNotice({
        kind: 'success',
        text: `Snapshot Cloud « ${snap.label} » vérifié et synchronisé avec votre session !`,
      });
    } catch {
      setNotice({
        kind: 'error',
        text: 'Impossible de restaurer ce snapshot.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[1320px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#E7C796] mb-1">
            Compte Utilisateur · Sauvegarde Cloud Firebase, Serveur Web & Dossiers PC Locaux
          </p>
          <h1 className="font-display text-3xl font-semibold text-white tracking-tight">
            Mon Compte & Synchronisation Cloud · PC · Web
          </h1>
          <p className="text-xs text-[#A896A0] mt-1">
            Chaque utilisateur sauvegarde son travail (Projets, RH, ClickUp, Call Center, Cerveau ML, Modèles & Workflows) et choisit où placer les 12 dossiers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {authReady && user ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/12 bg-[#1B1418] px-4 text-xs font-semibold text-white hover:border-rose-500/50 cursor-pointer"
            >
              <LogOut className="h-4 w-4 text-rose-400" />
              <span>Déconnexion ({user.email || user.displayName})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSignIn()}
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              <span>Connexion Google Cloud (Firebase)</span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl border p-4 text-xs flex items-center gap-2 ${
            notice.kind === 'success'
              ? 'border-emerald-500/45 bg-emerald-950/20 text-emerald-300'
              : 'border-rose-500/45 bg-rose-950/20 text-rose-300'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Destination Routing for the 12 Workspace Folders (PC / Cloud / Web) */}
        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <FolderSync className="h-4 w-4 text-[#E7C796]" />
                <span>Emplacement des 12 Dossiers (01_images → 12_imports_pc)</span>
              </h2>
              <p className="text-xs text-[#9B8992] mt-0.5">
                Programmez où l’application place et synchronise automatiquement vos dossiers et livrables.
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('pc-access')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-3 text-[11px] font-semibold text-[#E7C796] cursor-pointer"
              >
                <HardDrive className="h-3.5 w-3.5" />
                <span>Ouvrir PC Access</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'cloud',
                  label: 'Cloud Firebase + Web',
                  sub: 'Synchronisé sur votre compte Google multi-appareils',
                  icon: Cloud,
                },
                {
                  id: 'pc',
                  label: 'PC Local Direct',
                  sub: 'Stocké sur votre disque dur PC + Agent Compagnon',
                  icon: HardDrive,
                },
                {
                  id: 'web',
                  label: 'Serveur Web Studio',
                  sub: 'Archivé dans studio-workspace/ (12 dossiers)',
                  icon: Globe,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = folderTarget === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFolderTarget(opt.id)}
                  className={`rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#E11D64] bg-[#E11D64]/15'
                      : 'border-white/10 bg-[#0D0B0E] hover:border-white/25'
                  }`}
                >
                  <Icon className={`h-5 w-5 mb-2 ${active ? 'text-[#E7C796]' : 'text-[#8F7D86]'}`} />
                  <p className="text-xs font-bold text-white">{opt.label}</p>
                  <p className="text-[11px] text-[#9B8992] mt-1">{opt.sub}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-white mb-1.5">
                Chemin du Dossier PC Local (Windows / Mac / Linux)
              </label>
              <input
                type="text"
                value={localPcPath}
                onChange={(e) => setLocalPcPath(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 font-mono text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-white mb-1.5">
                Nom du point de sauvegarde
              </label>
              <input
                type="text"
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                className="h-10 w-full rounded-lg border border-white/12 bg-[#0D0B0E] px-3 text-xs text-white focus:border-[#E11D64] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void handleSaveDestinationPrefs()}
              disabled={busy}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-[#1B1418] px-4 text-xs font-semibold text-white hover:border-[#E7C796] cursor-pointer"
            >
              <Save className="h-3.5 w-3.5 text-[#E7C796]" />
              <span>Valider l’emplacement ({folderTarget.toUpperCase()})</span>
            </button>

            <button
              type="button"
              onClick={() => void handleFullSyncNow()}
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E11D64] px-5 text-xs font-semibold text-white hover:bg-[#C81757] disabled:opacity-60 cursor-pointer"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              <span>Sauvegarder tout mon travail maintenant (Cloud + PC + Web)</span>
            </button>
          </div>
        </div>

        {/* Cloud Account Status & Snapshots History */}
        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#140F12] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#E11D64]" />
              <span>Profil & Sauvegardes Cloud Firestore</span>
            </h2>
            <span className="text-[11px] font-mono text-[#E7C796] tabular-nums">
              {snapshots.length} snapshot(s)
            </span>
          </div>

          {user ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-3.5 text-xs space-y-1">
              <p className="font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>{profile?.displayName || user.displayName || 'Compte vérifié'}</span>
              </p>
              <p className="text-[#B7A6AF] font-mono text-[11px]">{user.email}</p>
              <p className="text-[11px] text-emerald-300">
                Mode actif : {folderTarget.toUpperCase()} · Chemin PC : {localPcPath}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#0D0B0E] p-4 text-xs text-[#A896A0] space-y-2">
              <p className="font-semibold text-white">Mode Local / Web actif</p>
              <p>
                Connectez votre compte Google ci-dessus pour activer la sauvegarde Cloud Firebase multi-appareils isolée par utilisateur.
              </p>
            </div>
          )}

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {snapshots.length === 0 ? (
              <p className="text-xs text-[#8F7D86] py-6 text-center">
                Aucune sauvegarde Cloud enregistrée pour le moment.
              </p>
            ) : (
              snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="rounded-xl border border-white/8 bg-[#0D0B0E] p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{snap.label}</p>
                    <p className="text-[11px] text-[#9B8992] truncate">
                      {snap.projectName} · Mode {snap.targetMode.toUpperCase()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleRestoreSnapshot(snap)}
                      className="rounded-lg border border-[#E7C796]/40 bg-[#1B1418] px-2.5 py-1 text-[11px] font-semibold text-[#E7C796] cursor-pointer"
                    >
                      Restaurer
                    </button>
                    {user && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCloudWorkspaceSnapshot(user.uid, snap.id);
                          setSnapshots((prev) => prev.filter((s) => s.id !== snap.id));
                        }}
                        className="rounded-lg border border-white/10 p-1.5 text-[#9B8992] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
