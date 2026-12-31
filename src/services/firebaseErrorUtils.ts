/**
 * Pure Firebase error & configuration classification helpers.
 * Kept free of Firebase SDK initialization side-effects so they can be unit-tested in Node.
 */

export interface MinimalFirebaseConfig {
  projectId?: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

/**
 * Returns true if the Firebase applet configuration has real provisioned identifiers
 * (not empty or remix placeholder values).
 */
export function hasValidFirebaseConfig(config: MinimalFirebaseConfig | null | undefined): boolean {
  if (!config) return false;
  const projectId = (config.projectId || '').trim();
  const apiKey = (config.apiKey || '').trim();
  const dbId = (config.firestoreDatabaseId || '').trim();
  if (!projectId || !apiKey || !dbId) return false;
  if (projectId === 'remixed-project-id' || apiKey === 'remixed-api-key') return false;
  return true;
}

/**
 * Distinguishes transient client-offline / network / auth-token-refresh failures
 * from genuine Firestore security rule (`permission-denied`) or schema errors.
 *
 * Transient offline/network errors should fall back gracefully to local persistence,
 * whereas permission denials and other database errors must be surfaced via handleFirestoreError.
 */
export function isTransientNetworkOrOfflineError(error: unknown): boolean {
  if (!error) return false;

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';

  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message || '').toLowerCase()
      : String(error).toLowerCase();

  // Never mask security rule permission errors as offline errors
  if (
    code.includes('permission-denied') ||
    message.includes('missing or insufficient permissions') ||
    message.includes('permission_denied') ||
    message.includes('permission-denied')
  ) {
    return false;
  }

  if (
    code === 'unavailable' ||
    code === 'auth/network-request-failed' ||
    code === 'failed-precondition' && message.includes('offline')
  ) {
    return true;
  }

  return (
    message.includes('the client is offline') ||
    message.includes('client is offline') ||
    message.includes('auth/network-request-failed') ||
    message.includes('network-request-failed') ||
    message.includes('fetching auth token failed') ||
    message.includes('could not reach cloud firestore backend') ||
    message.includes('failed to get document from server') ||
    message.includes('network error')
  );
}
