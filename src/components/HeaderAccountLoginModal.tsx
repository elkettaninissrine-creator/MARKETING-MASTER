import React, { useEffect, useState } from 'react';
import {
  User as UserIcon,
  LogIn,
  Save,
  Building2,
  CheckCircle2,
  Cloud,
  FolderOpen,
  X,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { CampaignProject, FunnelStep } from '../types/campaign';
import {
  UserBusinessAccountSummary,
  fetchUserAccountsListApi,
  loginUserAccountWorkspaceApi,
  saveUserAccountWorkInProgressApi,
} from '../services/studioApi';
import {
  subscribeFirebaseAuth,
  signInWithGoogleCloud,
  signOutGoogleCloud,
  saveCloudWorkspaceSnapshot,
} from '../services/firebase';

export interface ActiveBusinessSession {
  loginId: string;
  displayName: string;
  businessName: string;
  role: string;
  updatedAt: string;
}

interface HeaderAccountLoginModalProps {
  open: boolean;
  onClose: () => void;
  activeSession: ActiveBusinessSession | null;
  onSessionChanged: (session: ActiveBusinessSession | null) => void;
  projects: CampaignProject[];
  activeProjectId: string;
  currentStep: FunnelStep;
  onRestoreWorkspace: (payload: {
    projects: CampaignProject[];
    activeProjectId: string;
    activeStep: FunnelStep;
  }) => void;
  onStatus?: (msg: string) => void;
}

export const HeaderAccountLoginModal: React.FC<HeaderAccountLoginModalProps> = ({
  open,
  onClose,
  activeSession,
  onSessionChanged,
  projects,
  activeProjectId,
  currentStep,
  onRestoreWorkspace,
  onStatus,
}) => {
  const [accounts, setAccounts] = useState<UserBusinessAccountSummary[]>([]);
  const [loginId, setLoginId] = useState(activeSession?.loginId || 'elkettaninissrine@gmail.com');
  const [displayName, setDisplayName] = useState(activeSession?.displayName || 'Nissrine · HEYDERN');
  const [businessName, setBusinessName] = useState(
    activeSession?.businessName || 'HEYDERN — AI Video, Streaming & Business Studio'
  );
  const [pinCode, setPinCode] = useState('2026');
  const [busy, setBusy] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);

  useEffect(() => {
    const unsub = subscribeFirebaseAuth((u) => {
      setCloudUser(u);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open) return;
    fetchUserAccountsListApi()
      .then((res) => setAccounts(res.accounts || []))
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleLoginOrCreateAccount = async (targetLoginId?: string) => {
    const idToUse = (targetLoginId || loginId).trim();
    if (!idToUse) return;
    setBusy(true);
    try {
      const res = await loginUserAccountWorkspaceApi({
        loginId: idToUse,
        displayName,
        businessName,
        pinCode,
        currentProjects: projects,
        currentActiveProjectId: activeProjectId,
        currentStep,
      });

      const session: ActiveBusinessSession = {
        loginId: res.account.loginId,
        displayName: res.account.displayName,
        businessName: res.account.businessName,
        role: res.account.role,
        updatedAt: res.account.updatedAt,
      };
      onSessionChanged(session);
      localStorage.setItem('heydern_active_user_session', JSON.stringify(session));

      if (Array.isArray(res.account.projects) && res.account.projects.length > 0) {
        onRestoreWorkspace({
          projects: res.account.projects as CampaignProject[],
          activeProjectId: res.account.activeProjectId || (res.account.projects[0] as CampaignProject).id,
          activeStep: (res.account.activeStep as FunnelStep) || currentStep,
        });
      }

      const listRes = await fetchUserAccountsListApi();
      setAccounts(listRes.accounts || []);
      onStatus?.(
        `✅ Connecté au compte "${res.account.displayName}" (${res.account.businessName}) — Travail chargé !`
      );
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur connexion compte');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCurrentWork = async () => {
    const idToUse = (activeSession?.loginId || loginId).trim();
    if (!idToUse) {
      onStatus?.('Veuillez renseigner votre identifiant/email pour sauvegarder.');
      return;
    }
    setBusy(true);
    try {
      const res = await saveUserAccountWorkInProgressApi({
        loginId: idToUse,
        displayName: activeSession?.displayName || displayName,
        businessName: activeSession?.businessName || businessName,
        projects,
        activeProjectId,
        activeStep: currentStep,
      });

      const updatedSession: ActiveBusinessSession = {
        loginId: res.account.loginId,
        displayName: res.account.displayName,
        businessName: res.account.businessName,
        role: res.account.role,
        updatedAt: res.savedAt,
      };
      onSessionChanged(updatedSession);
      localStorage.setItem('heydern_active_user_session', JSON.stringify(updatedSession));

      if (cloudUser) {
        const activeProj = projects.find((p) => p.id === activeProjectId) || projects[0];
        await saveCloudWorkspaceSnapshot(cloudUser.uid, {
          label: `${updatedSession.businessName} · Étape: ${currentStep}`,
          targetMode: 'cloud',
          projectName: activeProj?.name || 'Projet Business',
          summary: JSON.stringify({
            loginId: updatedSession.loginId,
            businessName: updatedSession.businessName,
            activeProjectId,
            currentStep,
            projectsCount: projects.length,
          }),
          counts: { projects: projects.length },
        });
      }

      const listRes = await fetchUserAccountsListApi();
      setAccounts(listRes.accounts || []);
      onStatus?.(
        `💾 Business "${updatedSession.businessName}" & Travail en cours (${projects.length} projets, étape "${currentStep}") sauvegardés avec succès !`
      );
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Erreur sauvegarde travail en cours');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleCloudLogin = async () => {
    setBusy(true);
    try {
      const user = await signInWithGoogleCloud();
      const email = user.email || 'user@google.cloud';
      const name = user.displayName || email.split('@')[0];
      setLoginId(email);
      setDisplayName(name);
      await handleLoginOrCreateAccount(email);
      onStatus?.(`☁️ Connecté avec Google Cloud (${email}) & Firestore synchronisé !`);
    } catch (err) {
      onStatus?.(err instanceof Error ? err.message : 'Connexion Google Cloud annulée');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl rounded-2xl border border-white/15 bg-[#140F12] p-6 text-white shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#E11D64]/35 bg-[#E11D64]/10 px-3 py-1 text-[11px] font-bold text-[#E7C796]">
              <UserIcon className="h-3.5 w-3.5 text-[#E11D64]" />
              ESPACE COMPTES MULTI-UTILISATEURS &amp; SAUVEGARDE BUSINESS
            </div>
            <h3 className="mt-2 text-xl font-bold text-white">
              Connexion Utilisateur &amp; Sauvegarde du Business / Travail en Cours
            </h3>
            <p className="text-xs text-[#9B8992]">
              Chaque utilisateur peut se connecter avec son Login pour retrouver ses projets, sauvegarder son travail en cours et reprendre exactement là où il s’est arrêté.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/12 bg-[#0D0B0E] p-2 text-[#9B8992] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Active Session Status Bar */}
        {activeSession && (
          <div className="rounded-xl border border-emerald-500/35 bg-[#0D0B0E] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D64] text-white font-black">
                {activeSession.displayName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{activeSession.displayName}</span>
                  <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                    SESSION ACTIVE
                  </span>
                </div>
                <div className="text-xs text-[#C8B9C1]">
                  Business : <strong>{activeSession.businessName}</strong> · Login :{' '}
                  <code>{activeSession.loginId}</code>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveCurrentWork}
                className="rounded-xl bg-[#E11D64] px-4 py-2 text-xs font-bold text-white hover:bg-[#C81757] cursor-pointer flex items-center gap-1.5"
              >
                <Save className="h-4 w-4" />
                Sauvegarder mon Travail ({projects.length} projets)
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Left: Login / Register Business Account Form */}
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#0D0B0E] p-4 md:col-span-6">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <LogIn className="h-4 w-4 text-[#E11D64]" />
              Entrer un Login Utilisateur / Créer un Compte Business
            </h4>

            <div>
              <label className="text-[11px] font-semibold text-[#C8B9C1]">
                Identifiant ou Email de connexion
              </label>
              <input
                type="text"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="ex: elkettaninissrine@gmail.com ou media_buyer_1"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#140F12] px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-[#C8B9C1]">Nom de l’utilisateur</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nom / Prénom"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#140F12] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#C8B9C1]">Code PIN</label>
                <input
                  type="password"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="2026"
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#140F12] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#C8B9C1]">
                Nom du Business / Marque en cours
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="ex: HEYDERN Studio / Agence Marketing"
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#140F12] px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleLoginOrCreateAccount()}
                className="w-full rounded-xl bg-[#E11D64] hover:bg-[#C81757] px-4 py-2.5 text-xs font-bold text-white shadow cursor-pointer flex items-center justify-center gap-2"
              >
                <LogIn className="h-4 w-4" />
                Se Connecter &amp; Charger ce Business
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleSaveCurrentWork}
                className="w-full rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <Save className="h-4 w-4" />
                💾 Sauvegarder mon Business &amp; Travail en cours
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleCloudLogin}
                className="w-full rounded-xl border border-[#E7C796]/40 bg-[#1B1418] px-4 py-2.5 text-xs font-bold text-[#E7C796] hover:bg-[#E7C796]/15 cursor-pointer flex items-center justify-center gap-2"
              >
                <Cloud className="h-4 w-4" />
                {cloudUser
                  ? `Synchronisé Google Cloud (${cloudUser.email})`
                  : 'Connexion Google Cloud & Firestore (1-Clic)'}
              </button>
            </div>
          </div>

          {/* Right: Saved User Workspaces (1-Click Switch & Resume) */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#0D0B0E] p-4 md:col-span-6">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#E7C796]" />
                Comptes &amp; Business Sauvegardés ({accounts.length})
              </h4>
              <span className="text-[11px] text-[#9B8992]">Reprise en 1 clic</span>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {accounts.map((acc) => {
                const isCurrent = activeSession?.loginId === acc.loginId;
                return (
                  <div
                    key={acc.loginId}
                    className={`rounded-xl border p-3.5 transition space-y-2 ${
                      isCurrent
                        ? 'border-emerald-500/45 bg-[#140F12]'
                        : 'border-white/8 bg-[#140F12]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{acc.displayName}</span>
                          {isCurrent && (
                            <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                              ACTIF
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-[#E7C796]">{acc.businessName}</div>
                        <div className="text-[11px] text-[#9B8992]">
                          Login: <code>{acc.loginId}</code> · {acc.projectsCount} projet(s) · Étape:{' '}
                          <span className="text-[#C8B9C1] font-semibold">{acc.activeStep}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setLoginId(acc.loginId);
                          setDisplayName(acc.displayName);
                          setBusinessName(acc.businessName);
                          handleLoginOrCreateAccount(acc.loginId);
                        }}
                        className="rounded-xl border border-white/12 bg-[#1B1418] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#E11D64] cursor-pointer shrink-0"
                      >
                        ▶️ Reprendre
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
