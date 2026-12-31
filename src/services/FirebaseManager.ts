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
  doc,
  Firestore,
  getDoc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { GraphicsPreset, PlatformMode, WeatherState } from '../types/game';
import {
  migrateLegacyDisplayName,
  migrateLegacySavePayload,
} from '../game/characters/characterMigration';
import {
  hasValidFirebaseConfig,
  isTransientNetworkOrOfflineError,
} from './firebaseErrorUtils';
import {
  SaveIntegrityDiagnostics,
  normalizeGraphicsPresetForCloudRules,
  normalizeWeatherForCloudRules,
  resolveSaveConflict,
  safeReadLocalSaveWithRecovery,
  safeWriteLocalSaveEnvelope,
} from '../game/saves/saveIntegrityPhase84';

const app = initializeApp(firebaseConfig);

function createResilientFirestore(): Firestore {
  try {
    // Auto-detect long-polling avoids WebChannel drops in iframes, VPNs, and restrictive networks
    return initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createResilientFirestore();
export const auth = getAuth(app);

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

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export interface CloudSavePayload {
  uid: string;
  displayName: string;
  selectedPlatform: PlatformMode;
  credits: number;
  reputation: number;
  activeMissionId: string;
  activeStepIndex: number;
  completedMissionIds: string[];
  unlockedBuildingIds: string[];
  ownedVehicleIds: string[];
  selectedVehicleId: string;
  timeOfDay: number;
  weather: WeatherState;
  graphicsPreset: GraphicsPreset;
  spawnX: number;
  spawnZ: number;
  saveRevision: number;
}

class FirebaseManagerService {
  private googleProvider = new GoogleAuthProvider();
  private cloudReachable = true;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.cloudReachable = true;
      });
      window.addEventListener('offline', () => {
        this.cloudReachable = false;
      });
      void this.testConnection();
    }
  }

  /**
   * Validates connection to Firestore at boot without throwing false configuration errors
   * when the browser is offline or temporarily unable to refresh an auth token.
   */
  private async testConnection(): Promise<void> {
    if (!hasValidFirebaseConfig(firebaseConfig)) {
      this.cloudReachable = false;
      console.error('Please check your Firebase configuration.');
      return;
    }

    if (isBrowserOffline()) {
      this.cloudReachable = false;
      return;
    }

    // Wait for persisted Auth state so we can verify token reachability before probing Firestore
    try {
      await auth.authStateReady();
    } catch {
      this.cloudReachable = false;
      return;
    }

    if (auth.currentUser) {
      const tokenOk = await this.ensureAuthTokenReady(auth.currentUser);
      if (!tokenOk) {
        return;
      }
    }

    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      this.cloudReachable = true;
    } catch (error) {
      if (isTransientNetworkOrOfflineError(error)) {
        // Network/offline condition — operate smoothly in local cache mode until connectivity returns
        this.cloudReachable = false;
        return;
      }
      // Permission denial on test/connection confirms Firestore backend is reachable and rules are active
      this.cloudReachable = true;
    }
  }

  /**
   * Verifies that the signed-in user's Firebase Auth token can be obtained cleanly
   * before sending a Firestore RPC, preventing auth/network-request-failed cascades.
   */
  private async ensureAuthTokenReady(user: User): Promise<boolean> {
    if (isBrowserOffline()) {
      this.cloudReachable = false;
      return false;
    }
    try {
      await user.getIdToken(false);
      return true;
    } catch (error) {
      if (isTransientNetworkOrOfflineError(error)) {
        this.cloudReachable = false;
        return false;
      }
      return false;
    }
  }

  public isCloudOnline(): boolean {
    return this.cloudReachable && !isBrowserOffline();
  }

  public subscribeAuth(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, callback);
  }

  public async signInWithGoogle(): Promise<User> {
    const result = await signInWithPopup(auth, this.googleProvider);
    this.cloudReachable = true;
    return result.user;
  }

  public async signOutUser(): Promise<void> {
    await signOut(auth);
  }

  /**
   * Sanitizes and validates outgoing payload strictly against firebase-blueprint.json schema boundaries
   * before sending to Cloud Firestore.
   */
  private sanitizeSaveData(raw: CloudSavePayload, uid: string): CloudSavePayload {
    const cleanId = (str: string, fallback: string) => {
      const s = (str || fallback).replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 64);
      return s.length > 0 ? s : fallback;
    };

    const cleanArray = (arr: string[]) =>
      (Array.isArray(arr) ? arr : [])
        .map((item) => cleanId(String(item), 'item'))
        .slice(0, 10);

    return {
      uid: cleanId(uid, 'guest'),
      displayName: migrateLegacyDisplayName(raw.displayName || 'Phoenix Carter').slice(0, 80),
      selectedPlatform: raw.selectedPlatform === 'mobile' ? 'mobile' : 'pc',
      credits: Math.max(0, Math.min(1000000000, Math.round(raw.credits || 0))),
      reputation: Math.max(0, Math.min(1000000, Math.round(raw.reputation || 0))),
      activeMissionId: cleanId(raw.activeMissionId, 'mission_01_arrival'),
      activeStepIndex: Math.max(0, Math.min(50, Math.round(raw.activeStepIndex || 0))),
      completedMissionIds: cleanArray(raw.completedMissionIds),
      unlockedBuildingIds: cleanArray(raw.unlockedBuildingIds),
      ownedVehicleIds: cleanArray(raw.ownedVehicleIds),
      selectedVehicleId: cleanId(raw.selectedVehicleId, 'valkyrie_gt'),
      timeOfDay: Math.max(0, Math.min(24, Number(raw.timeOfDay) || 15.5)),
      weather: normalizeWeatherForCloudRules(raw.weather),
      graphicsPreset: normalizeGraphicsPresetForCloudRules(raw.graphicsPreset),
      spawnX: Math.max(-500, Math.min(500, Number(raw.spawnX) || 0)),
      spawnZ: Math.max(-500, Math.min(500, Number(raw.spawnZ) || 14)),
      saveRevision: Math.max(1, Math.min(10000000, Math.round(raw.saveRevision || 1))),
    };
  }

  private lastSaveDiagnostics: SaveIntegrityDiagnostics | null = null;
  private lastLocalSaveAtIso: string | null = null;
  private lastCloudSaveAtIso: string | null = null;
  private lastStorageError: string | null = null;

  public getSaveDiagnostics(): {
    cloudOnline: boolean;
    authenticated: boolean;
    lastLocalSaveAtIso: string | null;
    lastCloudSaveAtIso: string | null;
    lastStorageError: string | null;
    localIntegrity: SaveIntegrityDiagnostics | null;
  } {
    return {
      cloudOnline: this.isCloudOnline(),
      authenticated: Boolean(auth.currentUser),
      lastLocalSaveAtIso: this.lastLocalSaveAtIso,
      lastCloudSaveAtIso: this.lastCloudSaveAtIso,
      lastStorageError: this.lastStorageError,
      localIntegrity: this.lastSaveDiagnostics,
    };
  }

  private readLocalBackup(): CloudSavePayload | null {
    const recovered = safeReadLocalSaveWithRecovery<CloudSavePayload & Record<string, unknown>>();
    this.lastSaveDiagnostics = recovered.diagnostics;
    if (recovered.data) {
      return migrateLegacySavePayload(
        recovered.data as unknown as Record<string, unknown>
      ) as unknown as CloudSavePayload;
    }
    return this.memoryBackup;
  }

  private memoryBackup: CloudSavePayload | null = null;

  public async savePlayerProgress(data: CloudSavePayload): Promise<{
    revision: number;
    mode: 'cloud' | 'local';
  }> {
    // Always write a checksummed local backup + rolling backup first so offline/guest sessions never lose progress
    this.memoryBackup = { ...data };
    const localResult = safeWriteLocalSaveEnvelope(
      data as unknown as Record<string, unknown>
    );
    if (localResult.ok) {
      this.lastLocalSaveAtIso = localResult.envelope.savedAtIso;
      this.lastStorageError = null;
    } else {
      this.lastStorageError = localResult.error;
    }

    const user = auth.currentUser;
    if (!user || isBrowserOffline() || !hasValidFirebaseConfig(firebaseConfig)) {
      return { revision: data.saveRevision, mode: 'local' };
    }

    const tokenReady = await this.ensureAuthTokenReady(user);
    if (!tokenReady) {
      return { revision: data.saveRevision, mode: 'local' };
    }

    const path = `player_saves/${user.uid}`;
    const docRef = doc(db, 'player_saves', user.uid);
    const sanitized = this.sanitizeSaveData(data, user.uid);

    try {
      const existingSnap = await getDoc(docRef);
      this.cloudReachable = true;
      if (!existingSnap.exists()) {
        await setDoc(docRef, {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        this.lastCloudSaveAtIso = new Date().toISOString();
        return { revision: sanitized.saveRevision, mode: 'cloud' };
      } else {
        const existingData = existingSnap.data();
        const nextRevision = Math.max(
          sanitized.saveRevision,
          (typeof existingData.saveRevision === 'number' ? existingData.saveRevision : 1) + 1
        );
        await updateDoc(docRef, {
          displayName: sanitized.displayName,
          selectedPlatform: sanitized.selectedPlatform,
          credits: sanitized.credits,
          reputation: sanitized.reputation,
          activeMissionId: sanitized.activeMissionId,
          activeStepIndex: sanitized.activeStepIndex,
          completedMissionIds: sanitized.completedMissionIds,
          unlockedBuildingIds: sanitized.unlockedBuildingIds,
          ownedVehicleIds: sanitized.ownedVehicleIds,
          selectedVehicleId: sanitized.selectedVehicleId,
          timeOfDay: sanitized.timeOfDay,
          weather: sanitized.weather,
          graphicsPreset: sanitized.graphicsPreset,
          spawnX: sanitized.spawnX,
          spawnZ: sanitized.spawnZ,
          saveRevision: nextRevision,
          updatedAt: serverTimestamp(),
        });
        this.lastCloudSaveAtIso = new Date().toISOString();
        return { revision: nextRevision, mode: 'cloud' };
      }
    } catch (error) {
      if (isTransientNetworkOrOfflineError(error)) {
        this.cloudReachable = false;
        return { revision: data.saveRevision, mode: 'local' };
      }
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  public async loadPlayerProgress(): Promise<CloudSavePayload | null> {
    const localBackup = this.readLocalBackup();
    const user = auth.currentUser;
    if (user && !isBrowserOffline() && hasValidFirebaseConfig(firebaseConfig)) {
      const tokenReady = await this.ensureAuthTokenReady(user);
      if (tokenReady) {
        const path = `player_saves/${user.uid}`;
        try {
          const snap = await getDoc(doc(db, 'player_saves', user.uid));
          this.cloudReachable = true;
          if (snap.exists()) {
            const cloudData = migrateLegacySavePayload(
              snap.data() as Record<string, unknown>
            ) as unknown as CloudSavePayload;
            return resolveSaveConflict(localBackup, cloudData).data;
          }
        } catch (error) {
          if (isTransientNetworkOrOfflineError(error)) {
            this.cloudReachable = false;
            return localBackup;
          }
          handleFirestoreError(error, OperationType.GET, path);
        }
      }
    }

    return localBackup;
  }
}

export const firebaseManager = new FirebaseManagerService();
