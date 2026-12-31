import { PlayableCharacterId } from '../../types/game';

export const CHARACTER_DISPLAY_NAMES: Record<PlayableCharacterId, string> = {
  phoenix: 'Phoenix Carter',
  celeste: 'Celeste Morgan',
};

export const CHARACTER_MONOGRAMS: Record<PlayableCharacterId, string> = {
  phoenix: 'PC',
  celeste: 'CM',
};

/**
 * Safely migrates legacy character IDs ('pranav', 'chandrima') to official IDs ('phoenix', 'celeste')
 * without losing player progress or duplicating character records.
 */
export function migrateCharacterId(raw: unknown): PlayableCharacterId {
  if (typeof raw !== 'string') return 'phoenix';
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'celeste' || normalized === 'chandrima' || normalized === 'celeste morgan') {
    return 'celeste';
  }
  return 'phoenix';
}

/**
 * Migrates legacy default player display names ('Pranav', 'Pranav (Guest Mode)') to 'Phoenix Carter'
 * while preserving real signed-in user names and emails.
 */
export function migrateLegacyDisplayName(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    return 'Phoenix Carter (Guest Mode)';
  }
  const trimmed = raw.trim();
  if (trimmed === 'Pranav') return 'Phoenix Carter';
  if (trimmed === 'Pranav (Guest Mode)') return 'Phoenix Carter (Guest Mode)';
  if (trimmed === 'Chandrima') return 'Celeste Morgan';
  return trimmed;
}

/**
 * Migrates any saved game record (localStorage or Firebase Cloud Firestore) created before the
 * Phoenix Carter & Celeste Morgan character renaming update, preserving all credits, missions,
 * vehicles, buildings, and relationship progression with zero data loss or duplicate entries.
 */
export function migrateLegacySavePayload<T extends Record<string, unknown>>(payload: T): T {
  const migrated: Record<string, unknown> = { ...payload };

  if ('displayName' in migrated) {
    migrated.displayName = migrateLegacyDisplayName(migrated.displayName);
  }

  if ('activeCharacter' in migrated) {
    migrated.activeCharacter = migrateCharacterId(migrated.activeCharacter);
  }

  if (
    typeof migrated.chandrimaRelationshipScore === 'number' &&
    typeof migrated.celesteRelationshipScore !== 'number'
  ) {
    migrated.celesteRelationshipScore = migrated.chandrimaRelationshipScore;
  }
  delete migrated.chandrimaRelationshipScore;

  if (Array.isArray(migrated.completedMissionIds)) {
    const deduped = Array.from(
      new Set(
        migrated.completedMissionIds.map((id) =>
          typeof id === 'string'
            ? id
                .replace('step_3_chandrima_pier', 'step_3_celeste_pier')
                .replace('step_4_pranav_bridge', 'step_4_phoenix_bridge')
            : id
        )
      )
    );
    migrated.completedMissionIds = deduped;
  }

  return migrated as T;
}
