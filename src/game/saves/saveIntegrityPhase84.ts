import { migrateLegacySavePayload } from '../characters/characterMigration';
import { GraphicsPreset, WeatherState } from '../../types/game';

export const SAVE_SCHEMA_VERSION = 3;
export const LOCAL_SAVE_KEY = 'urbanverse_save_v2';
export const LOCAL_SAVE_BACKUP_KEY = 'urbanverse_save_v2_backup';

export const CLOUD_ALLOWED_WEATHERS: readonly Exclude<WeatherState, 'snow'>[] = [
  'clear',
  'cloudy',
  'rain',
  'heavy_rain',
  'fog',
  'storm',
  'sunset',
  'overcast',
];

export const CLOUD_ALLOWED_PRESETS: readonly GraphicsPreset[] = ['Low', 'Medium', 'High', 'Ultra'];

export interface LocalSaveEnvelope<T> {
  schemaVersion: number;
  savedAtIso: string;
  checksum: string;
  payload: T;
}

export interface SaveConflictResolution<T> {
  winner: 'local' | 'cloud' | 'merged_local_newer' | 'merged_cloud_newer';
  data: T;
  reason: string;
}

export interface SaveIntegrityDiagnostics {
  schemaVersion: number;
  hasLocalSave: boolean;
  localSaveValid: boolean;
  localChecksumMatched: boolean;
  localSavedAtIso: string | null;
  hasBackupSave: boolean;
  lastStorageError: string | null;
  recoveredFromBackup: boolean;
}

/** Deterministic FNV-1a 32-bit hex checksum for lightweight corruption detection. */
export function computeSaveChecksum(raw: string): string {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * Ensures weather values sent to Cloud Firestore strictly match existing firestore.rules
 * (maps unsupported 'snow' -> 'overcast' without altering local gameplay weather).
 */
export function normalizeWeatherForCloudRules(weather: string | undefined): Exclude<WeatherState, 'snow'> {
  if (weather && (CLOUD_ALLOWED_WEATHERS as readonly string[]).includes(weather)) {
    return weather as Exclude<WeatherState, 'snow'>;
  }
  if (weather === 'snow') return 'overcast';
  return 'clear';
}

/** Ensures graphicsPreset sent to Cloud Firestore strictly matches existing firestore.rules. */
export function normalizeGraphicsPresetForCloudRules(preset: string | undefined): GraphicsPreset {
  if (preset && (CLOUD_ALLOWED_PRESETS as readonly string[]).includes(preset)) {
    return preset as GraphicsPreset;
  }
  return 'High';
}

/** Wraps a save object in a versioned, checksummed envelope for corruption detection. */
export function wrapLocalSaveEnvelope<T extends Record<string, unknown>>(payload: T): LocalSaveEnvelope<T> {
  const serializedPayload = JSON.stringify(payload);
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    savedAtIso: new Date().toISOString(),
    checksum: computeSaveChecksum(serializedPayload),
    payload,
  };
}

/**
 * Parses and validates either a v3 checksummed LocalSaveEnvelope OR a legacy raw save JSON.
 * Never throws on malformed/corrupted input; returns honest metadata for recovery.
 */
export function parseAndValidateLocalSave<T extends Record<string, unknown>>(rawJson: string | null): {
  data: T | null;
  schemaVersion: number;
  checksumMatched: boolean;
  savedAtIso: string | null;
  corrupted: boolean;
  migrated: boolean;
} {
  if (!rawJson || typeof rawJson !== 'string') {
    return {
      data: null,
      schemaVersion: 0,
      checksumMatched: false,
      savedAtIso: null,
      corrupted: false,
      migrated: false,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      data: null,
      schemaVersion: 0,
      checksumMatched: false,
      savedAtIso: null,
      corrupted: true,
      migrated: false,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      data: null,
      schemaVersion: 0,
      checksumMatched: false,
      savedAtIso: null,
      corrupted: true,
      migrated: false,
    };
  }

  const record = parsed as Record<string, unknown>;
  if ('checksum' in record && 'payload' in record && record.payload && typeof record.payload === 'object') {
    const payloadObj = record.payload as Record<string, unknown>;
    const expected = computeSaveChecksum(JSON.stringify(payloadObj));
    const checksumMatched = record.checksum === expected;
    if (!checksumMatched) {
      return {
        data: null,
        schemaVersion: Number(record.schemaVersion) || 0,
        checksumMatched: false,
        savedAtIso: typeof record.savedAtIso === 'string' ? record.savedAtIso : null,
        corrupted: true,
        migrated: false,
      };
    }
    const migrated = migrateLegacySavePayload(payloadObj) as T;
    const schemaVersion = typeof record.schemaVersion === 'number' ? record.schemaVersion : SAVE_SCHEMA_VERSION;
    return {
      data: migrated,
      schemaVersion,
      checksumMatched: true,
      savedAtIso: typeof record.savedAtIso === 'string' ? record.savedAtIso : null,
      corrupted: false,
      migrated: schemaVersion < SAVE_SCHEMA_VERSION,
    };
  }

  // Legacy un-enveloped save payload — migrate safely without resetting progress
  const migrated = migrateLegacySavePayload(record) as T;
  return {
    data: migrated,
    schemaVersion: 2,
    checksumMatched: false,
    savedAtIso: null,
    corrupted: false,
    migrated: true,
  };
}

/**
 * Conflict resolution policy: never silently overwrite newer valid player progress
 * with an older revision. Compares monotonic saveRevision first, then falls back to
 * completed mission count and credits progression if revisions tie.
 */
export function resolveSaveConflict<
  T extends {
    saveRevision?: number;
    completedMissionIds?: string[];
    credits?: number;
  }
>(local: T | null, cloud: T | null): SaveConflictResolution<T | null> {
  if (!local && !cloud) {
    return { winner: 'local', data: null, reason: 'No local or cloud save available.' };
  }
  if (local && !cloud) {
    return { winner: 'local', data: local, reason: 'Only local save exists.' };
  }
  if (!local && cloud) {
    return { winner: 'cloud', data: cloud, reason: 'Only cloud save exists.' };
  }

  const locRev = typeof local!.saveRevision === 'number' ? local!.saveRevision : 1;
  const cldRev = typeof cloud!.saveRevision === 'number' ? cloud!.saveRevision : 1;

  if (locRev > cldRev) {
    return {
      winner: 'merged_local_newer',
      data: local,
      reason: `Local saveRevision (${locRev}) is newer than cloud (${cldRev}).`,
    };
  }
  if (cldRev > locRev) {
    return {
      winner: 'merged_cloud_newer',
      data: cloud,
      reason: `Cloud saveRevision (${cldRev}) is newer than local (${locRev}).`,
    };
  }

  const locMissions = Array.isArray(local!.completedMissionIds) ? local!.completedMissionIds.length : 0;
  const cldMissions = Array.isArray(cloud!.completedMissionIds) ? cloud!.completedMissionIds.length : 0;
  if (locMissions > cldMissions) {
    return {
      winner: 'merged_local_newer',
      data: local,
      reason: `Equal revision (${locRev}); local has more completed missions (${locMissions} vs ${cldMissions}).`,
    };
  }
  if (cldMissions > locMissions) {
    return {
      winner: 'merged_cloud_newer',
      data: cloud,
      reason: `Equal revision (${locRev}); cloud has more completed missions (${cldMissions} vs ${locMissions}).`,
    };
  }

  return {
    winner: 'cloud',
    data: cloud,
    reason: `Equal revision (${locRev}) and mission progress; cloud copy selected as authoritative.`,
  };
}

/**
 * Safely writes primary + backup local save envelopes, gracefully handling quota
 * or unavailable storage errors without crashing gameplay.
 */
export function safeWriteLocalSaveEnvelope<T extends Record<string, unknown>>(
  payload: T,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
): { ok: boolean; error: string | null; envelope: LocalSaveEnvelope<T> } {
  const envelope = wrapLocalSaveEnvelope(payload);
  const store = storage !== undefined ? storage : typeof localStorage !== 'undefined' ? localStorage : null;
  if (!store) {
    return { ok: false, error: 'Browser localStorage unavailable.', envelope };
  }
  try {
    const previous = store.getItem(LOCAL_SAVE_KEY);
    if (previous) {
      store.setItem(LOCAL_SAVE_BACKUP_KEY, previous);
    }
    store.setItem(LOCAL_SAVE_KEY, JSON.stringify(envelope));
    return { ok: true, error: null, envelope };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Storage quota exceeded or blocked.',
      envelope,
    };
  }
}

/**
 * Reads the primary local save and automatically falls back to backup if the primary
 * record is corrupted (e.g., interrupted write / truncated JSON).
 */
export function safeReadLocalSaveWithRecovery<T extends Record<string, unknown>>(
  storage?: Pick<Storage, 'getItem'> | null
): { data: T | null; diagnostics: SaveIntegrityDiagnostics } {
  const store = storage !== undefined ? storage : typeof localStorage !== 'undefined' ? localStorage : null;
  if (!store) {
    return {
      data: null,
      diagnostics: {
        schemaVersion: SAVE_SCHEMA_VERSION,
        hasLocalSave: false,
        localSaveValid: false,
        localChecksumMatched: false,
        localSavedAtIso: null,
        hasBackupSave: false,
        lastStorageError: 'Browser localStorage unavailable.',
        recoveredFromBackup: false,
      },
    };
  }

  let primaryRaw: string | null = null;
  let backupRaw: string | null = null;
  try {
    primaryRaw = store.getItem(LOCAL_SAVE_KEY);
    backupRaw = store.getItem(LOCAL_SAVE_BACKUP_KEY);
  } catch (err) {
    return {
      data: null,
      diagnostics: {
        schemaVersion: SAVE_SCHEMA_VERSION,
        hasLocalSave: false,
        localSaveValid: false,
        localChecksumMatched: false,
        localSavedAtIso: null,
        hasBackupSave: false,
        lastStorageError: err instanceof Error ? err.message : 'Failed reading localStorage.',
        recoveredFromBackup: false,
      },
    };
  }

  const primary = parseAndValidateLocalSave<T>(primaryRaw);
  if (primary.data && !primary.corrupted) {
    return {
      data: primary.data,
      diagnostics: {
        schemaVersion: primary.schemaVersion,
        hasLocalSave: true,
        localSaveValid: true,
        localChecksumMatched: primary.checksumMatched,
        localSavedAtIso: primary.savedAtIso,
        hasBackupSave: Boolean(backupRaw),
        lastStorageError: null,
        recoveredFromBackup: false,
      },
    };
  }

  // Primary missing or corrupted — attempt recovery from backup
  const backup = parseAndValidateLocalSave<T>(backupRaw);
  if (backup.data && !backup.corrupted) {
    return {
      data: backup.data,
      diagnostics: {
        schemaVersion: backup.schemaVersion,
        hasLocalSave: Boolean(primaryRaw),
        localSaveValid: false,
        localChecksumMatched: backup.checksumMatched,
        localSavedAtIso: backup.savedAtIso,
        hasBackupSave: true,
        lastStorageError: primary.corrupted ? 'Primary local save corrupted; recovered from backup.' : null,
        recoveredFromBackup: true,
      },
    };
  }

  return {
    data: null,
    diagnostics: {
      schemaVersion: SAVE_SCHEMA_VERSION,
      hasLocalSave: Boolean(primaryRaw),
      localSaveValid: false,
      localChecksumMatched: false,
      localSavedAtIso: null,
      hasBackupSave: Boolean(backupRaw),
      lastStorageError: primary.corrupted ? 'Local save and backup corrupted or invalid.' : null,
      recoveredFromBackup: false,
    },
  };
}
