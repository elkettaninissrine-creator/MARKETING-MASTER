import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeFirebaseAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleCloud(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  await ensureUserCloudProfile(user, 'cloud', 'E:\\FilmCraft-Lite');
  return user;
}

export async function signOutGoogleCloud(): Promise<void> {
  await signOut(auth);
}

export interface CloudUserProfile {
  ownerId: string;
  displayName: string;
  email?: string;
  folderTarget: 'pc' | 'cloud' | 'web';
  localPcPath?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CloudWorkspaceSnapshot {
  id: string;
  ownerId: string;
  label: string;
  targetMode: 'pc' | 'cloud' | 'web';
  projectName: string;
  summary: string;
  counts?: Record<string, number>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function ensureUserCloudProfile(
  user: User,
  folderTarget: 'pc' | 'cloud' | 'web' = 'cloud',
  localPcPath = 'E:\\FilmCraft-Lite'
): Promise<CloudUserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload = {
        ownerId: user.uid,
        displayName: (user.displayName || user.email || 'Utilisateur HEYDERN').slice(0, 120),
        email: (user.email || '').slice(0, 180),
        folderTarget,
        localPcPath: localPcPath.slice(0, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return payload;
    }
    return snap.data() as CloudUserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserCloudPreferences(
  uid: string,
  patch: { displayName?: string; folderTarget?: 'pc' | 'cloud' | 'web'; localPcPath?: string }
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.displayName !== undefined) cleanPatch.displayName = patch.displayName.slice(0, 120);
    if (patch.folderTarget !== undefined) cleanPatch.folderTarget = patch.folderTarget;
    if (patch.localPcPath !== undefined) cleanPatch.localPcPath = patch.localPcPath.slice(0, 240);
    await updateDoc(ref, cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudWorkspaceSnapshot(
  uid: string,
  data: {
    label: string;
    targetMode: 'pc' | 'cloud' | 'web';
    projectName: string;
    summary: string;
    counts?: Record<string, number>;
  }
): Promise<string> {
  const snapId = `snap_${Date.now()}`;
  const path = `users/${uid}/snapshots/${snapId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'snapshots', snapId), {
      ownerId: uid,
      label: data.label.slice(0, 140),
      targetMode: data.targetMode,
      projectName: data.projectName.slice(0, 140),
      summary: data.summary.slice(0, 4000),
      counts: data.counts || {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return snapId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listCloudWorkspaceSnapshots(uid: string): Promise<CloudWorkspaceSnapshot[]> {
  const path = `users/${uid}/snapshots`;
  try {
    const q = query(
      collection(db, 'users', uid, 'snapshots'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const res = await getDocs(q);
    return res.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CloudWorkspaceSnapshot, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteCloudWorkspaceSnapshot(uid: string, snapshotId: string): Promise<void> {
  const path = `users/${uid}/snapshots/${snapshotId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'snapshots', snapshotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPersonalMlRuleToCloud(
  uid: string,
  rule: {
    id: string;
    category: string;
    patternText: string;
    actionDirective: string;
    confidence: number;
    active: boolean;
  }
): Promise<void> {
  const safeId = rule.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  const path = `users/${uid}/mlRules/${safeId}`;
  try {
    const ref = doc(db, 'users', uid, 'mlRules', safeId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        category: rule.category.slice(0, 60),
        patternText: rule.patternText.slice(0, 300),
        actionDirective: rule.actionDirective.slice(0, 600),
        confidence: Math.max(0, Math.min(100, Number(rule.confidence) || 80)),
        active: Boolean(rule.active),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        category: rule.category.slice(0, 60),
        patternText: rule.patternText.slice(0, 300),
        actionDirective: rule.actionDirective.slice(0, 600),
        confidence: Math.max(0, Math.min(100, Number(rule.confidence) || 80)),
        active: Boolean(rule.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
