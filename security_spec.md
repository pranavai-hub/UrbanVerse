# Phase 0: Payload-First Security TDD (`security_spec.md`)

## 1. Data Invariants

1. **Strict Ownership Isolation**: A `PlayerSaveProfile` at `/player_saves/{userId}` can ONLY be read, created, or updated by an authenticated, email-verified user whose `request.auth.uid == userId` and `incoming().uid == request.auth.uid`.
2. **No Shadow Fields**: Document writes must contain strictly the 19 required schema keys (`uid`, `displayName`, `selectedPlatform`, `credits`, `reputation`, `activeMissionId`, `activeStepIndex`, `completedMissionIds`, `unlockedBuildingIds`, `ownedVehicleIds`, `selectedVehicleId`, `timeOfDay`, `weather`, `graphicsPreset`, `spawnX`, `spawnZ`, `saveRevision`, `createdAt`, `updatedAt`). Any extra key (`isAdmin`, `hacked`, etc.) is rejected.
3. **Bounded Lists & Type Guards**: `completedMissionIds`, `unlockedBuildingIds`, and `ownedVehicleIds` must be lists with `.size() <= 10`, and if non-empty their first element must be a bounded string (`size() <= 64`).
4. **Monotonic Save Revision & Temporal Integrity**: On `create`, `createdAt == request.time` and `updatedAt == request.time`. On `update`, `createdAt == existing().createdAt`, `uid == existing().uid`, `updatedAt == request.time`, and `incoming().saveRevision >= existing().saveRevision` (preventing accidental overwriting of newer cloud saves).
5. **No Blanket List Scraping**: `allow list` is explicitly denied (`false`) on `/player_saves/{userId}` because each user fetches only their own singleton save document via `getDoc(doc(db, 'player_saves', uid))`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Payload 1 (Unauthenticated Write)**: `request.auth == null` attempting to create `/player_saves/user_1`. -> `PERMISSION_DENIED`
2. **Payload 2 (Unverified Email Spoof)**: `request.auth.token.email_verified == false` attempting to create `/player_saves/user_1`. -> `PERMISSION_DENIED`
3. **Payload 3 (Cross-User Identity Spoofing)**: User `attacker_99` attempting to write to `/player_saves/victim_01`. -> `PERMISSION_DENIED`
4. **Payload 4 (Body UID Mismatch)**: User `user_1` writing to `/player_saves/user_1` with `incoming().uid == "user_2"`. -> `PERMISSION_DENIED`
5. **Payload 5 (Shadow / Ghost Field Injection)**: Payload includes an extra field `"isAdmin": true`. -> `PERMISSION_DENIED`
6. **Payload 6 (Resource Exhaustion / 1MB String)**: `displayName` length > 80 characters. -> `PERMISSION_DENIED`
7. **Payload 7 (ID Regex Poisoning)**: `activeMissionId` contains `$` or `/` characters outside `^[a-zA-Z0-9_\-]+$`. -> `PERMISSION_DENIED`
8. **Payload 8 (Unbounded Array Overflow)**: `completedMissionIds` contains 15 items (> 10 limit). -> `PERMISSION_DENIED`
9. **Payload 9 (Array Element Type Poisoning)**: `ownedVehicleIds` contains `[12345]` instead of strings. -> `PERMISSION_DENIED`
10. **Payload 10 (Immortal Field Mutation)**: Update attempt modifies `createdAt` or `uid`. -> `PERMISSION_DENIED`
11. **Payload 11 (Stale Save Overwrite)**: Update attempt provides `incoming().saveRevision < existing().saveRevision`. -> `PERMISSION_DENIED`
12. **Payload 12 (Client Timestamp Forgery)**: Update attempt provides a forged `updatedAt != request.time`. -> `PERMISSION_DENIED`
