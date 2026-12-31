import test from 'node:test';
import assert from 'node:assert/strict';

interface AuthContext {
  uid: string;
  email_verified: boolean;
}

interface SavePayload {
  [key: string]: unknown;
}

const SERVER_NOW = '2026-12-04T07:30:00Z';

function evaluatePlayerSaveRule(
  op: 'get' | 'list' | 'create' | 'update',
  pathUserId: string,
  auth: AuthContext | null,
  incomingData: SavePayload | null,
  existingData: SavePayload | null = null
): 'ALLOWED' | 'PERMISSION_DENIED' {
  // 1. Auth check + email_verified
  if (!auth || auth.email_verified !== true) return 'PERMISSION_DENIED';
  if (op === 'list') return 'PERMISSION_DENIED';

  // 2. Path variable hardening
  const idRegex = /^[a-zA-Z0-9_\-]+$/;
  if (
    typeof pathUserId !== 'string' ||
    pathUserId.length < 1 ||
    pathUserId.length > 128 ||
    !idRegex.test(pathUserId)
  ) {
    return 'PERMISSION_DENIED';
  }

  // 3. Owner match
  if (auth.uid !== pathUserId) return 'PERMISSION_DENIED';
  if (op === 'get') return 'ALLOWED';

  if (!incomingData) return 'PERMISSION_DENIED';

  // 4. Strict keys check (hasAll & hasOnly)
  const allowedKeys = [
    'uid',
    'displayName',
    'selectedPlatform',
    'credits',
    'reputation',
    'activeMissionId',
    'activeStepIndex',
    'completedMissionIds',
    'unlockedBuildingIds',
    'ownedVehicleIds',
    'selectedVehicleId',
    'timeOfDay',
    'weather',
    'graphicsPreset',
    'spawnX',
    'spawnZ',
    'saveRevision',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(incomingData);
  if (keys.length !== allowedKeys.length) return 'PERMISSION_DENIED';
  for (const k of keys) {
    if (!allowedKeys.includes(k)) return 'PERMISSION_DENIED';
  }

  // 5. Field validation blueprint
  if (incomingData.uid !== auth.uid) return 'PERMISSION_DENIED';
  if (
    typeof incomingData.displayName !== 'string' ||
    incomingData.displayName.length < 1 ||
    incomingData.displayName.length > 80
  ) {
    return 'PERMISSION_DENIED';
  }
  if (incomingData.selectedPlatform !== 'mobile' && incomingData.selectedPlatform !== 'pc') {
    return 'PERMISSION_DENIED';
  }
  if (
    typeof incomingData.activeMissionId !== 'string' ||
    !idRegex.test(incomingData.activeMissionId)
  ) {
    return 'PERMISSION_DENIED';
  }

  // Bounded array guards
  for (const listKey of ['completedMissionIds', 'unlockedBuildingIds', 'ownedVehicleIds']) {
    const arr = incomingData[listKey];
    if (!Array.isArray(arr) || arr.length > 10) return 'PERMISSION_DENIED';
    if (arr.length > 0 && (typeof arr[0] !== 'string' || arr[0].length > 64)) {
      return 'PERMISSION_DENIED';
    }
  }

  if (op === 'create') {
    if (incomingData.createdAt !== SERVER_NOW || incomingData.updatedAt !== SERVER_NOW) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOWED';
  }

  if (op === 'update') {
    if (!existingData) return 'PERMISSION_DENIED';
    if (incomingData.uid !== existingData.uid) return 'PERMISSION_DENIED';
    if (incomingData.createdAt !== existingData.createdAt) return 'PERMISSION_DENIED';
    if (incomingData.updatedAt !== SERVER_NOW) return 'PERMISSION_DENIED';
    if (
      typeof incomingData.saveRevision !== 'number' ||
      typeof existingData.saveRevision !== 'number' ||
      incomingData.saveRevision < existingData.saveRevision
    ) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOWED';
  }

  return 'PERMISSION_DENIED';
}

const validBasePayload: SavePayload = {
  uid: 'user_1',
  displayName: 'Phoenix Carter',
  selectedPlatform: 'pc',
  credits: 45000,
  reputation: 100,
  activeMissionId: 'mission_01_arrival',
  activeStepIndex: 0,
  completedMissionIds: ['mission_01_arrival'],
  unlockedBuildingIds: ['bldg_apex_showroom'],
  ownedVehicleIds: ['valkyrie_gt'],
  selectedVehicleId: 'valkyrie_gt',
  timeOfDay: 15.5,
  weather: 'clear',
  graphicsPreset: 'High',
  spawnX: 0,
  spawnZ: 14,
  saveRevision: 2,
  createdAt: SERVER_NOW,
  updatedAt: SERVER_NOW,
};

test('Dirty Dozen #1-12 all return PERMISSION_DENIED and valid owner write returns ALLOWED', () => {
  const validAuth: AuthContext = { uid: 'user_1', email_verified: true };

  // Valid owner create
  assert.equal(
    evaluatePlayerSaveRule('create', 'user_1', validAuth, validBasePayload),
    'ALLOWED'
  );

  // 1. Unauthenticated write
  assert.equal(
    evaluatePlayerSaveRule('create', 'user_1', null, validBasePayload),
    'PERMISSION_DENIED'
  );

  // 2. Unverified email spoof
  assert.equal(
    evaluatePlayerSaveRule(
      'create',
      'user_1',
      { uid: 'user_1', email_verified: false },
      validBasePayload
    ),
    'PERMISSION_DENIED'
  );

  // 3. Cross-user identity spoofing
  assert.equal(
    evaluatePlayerSaveRule(
      'create',
      'victim_01',
      { uid: 'attacker_99', email_verified: true },
      validBasePayload
    ),
    'PERMISSION_DENIED'
  );

  // 4. Body UID mismatch
  assert.equal(
    evaluatePlayerSaveRule('create', 'user_1', validAuth, {
      ...validBasePayload,
      uid: 'user_2',
    }),
    'PERMISSION_DENIED'
  );

  // 5. Shadow / ghost field injection
  assert.equal(
    evaluatePlayerSaveRule('create', 'user_1', validAuth, {
      ...validBasePayload,
      isAdmin: true,
    }),
    'PERMISSION_DENIED'
  );

  // 6. Resource exhaustion string > 80 chars
  assert.equal(
    evaluatePlayerSaveRule('create', 'user_1', validAuth, {
      ...validBasePayload,
      displayName: 'A'.repeat(120),
    }),
    'PERMISSION_DENIED'
  );

  // 7. ID regex poisoning
  assert.equal(
    evaluatePlayerSaveRule('create', 'user_1', validAuth, {
      ...validBasePayload,
      activeMissionId: 'mission/$hacked',
    }),
    'PERMISSION_DENIED'
  );

  // 8. Unbounded array overflow (> 10 items)
  assert.equal(
    evaluatePlayerSaveRule('create', 'user_1', validAuth, {
      ...validBasePayload,
      completedMissionIds: Array.from({ length: 12 }, (_, i) => `m_${i}`),
    }),
    'PERMISSION_DENIED'
  );

  // 9. Array element type poisoning
  assert.equal(
    evaluatePlayerSaveRule('create', 'user_1', validAuth, {
      ...validBasePayload,
      ownedVehicleIds: [12345],
    }),
    'PERMISSION_DENIED'
  );

  // 10. Immortal field mutation (createdAt changed on update)
  assert.equal(
    evaluatePlayerSaveRule(
      'update',
      'user_1',
      validAuth,
      { ...validBasePayload, createdAt: '2020-01-01T00:00:00Z' },
      validBasePayload
    ),
    'PERMISSION_DENIED'
  );

  // 11. Stale save overwrite (saveRevision lower than existing)
  assert.equal(
    evaluatePlayerSaveRule(
      'update',
      'user_1',
      validAuth,
      { ...validBasePayload, saveRevision: 1 },
      { ...validBasePayload, saveRevision: 5 }
    ),
    'PERMISSION_DENIED'
  );

  // 12. Client timestamp forgery
  assert.equal(
    evaluatePlayerSaveRule(
      'update',
      'user_1',
      validAuth,
      { ...validBasePayload, updatedAt: '2099-01-01T00:00:00Z' },
      validBasePayload
    ),
    'PERMISSION_DENIED'
  );
});
