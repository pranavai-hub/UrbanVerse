import { Vector3Tuple } from '../../types/game';
import {
  DEFAULT_MULTIPLAYER_CONFIG,
  MultiplayerAnimState,
  MultiplayerConnectionStatus,
  MultiplayerEventLogEntry,
  MultiplayerRole,
  MultiplayerSessionConfig,
  MultiplayerWireMessage,
  NetworkDiagnosticsMetrics,
  PlayerPublicIdentity,
  PlayerTransformPacket,
  RemotePlayerSnapshot,
  SharedVehicleNetworkState,
  sanitizePublicIdentity,
} from './MultiplayerProtocol';
import {
  IMultiplayerTransport,
  createMultiplayerTransport,
} from './MultiplayerTransport';

export interface AuthoritativeActionFeedback {
  accepted: boolean;
  reason: string;
  rewardCreditsAwarded?: number;
}

interface HostPlayerRecord {
  identity: PlayerPublicIdentity;
  transform: PlayerTransformPacket;
  connected: boolean;
  lastSeenMs: number;
}

const DEFAULT_SHARED_VEHICLES: Omit<SharedVehicleNetworkState, 'lastUpdatedMs'>[] = [
  {
    vehicleInstanceId: 'mp_veh_valkyrie_1',
    specId: 'valkyrie_gt',
    name: 'Apex Co-Op Valkyrie GT',
    ownerPlayerId: null,
    driverPlayerId: null,
    x: 4.5,
    y: 0,
    z: 10.5,
    heading: Math.PI,
    speedMs: 0,
    wheelRotation: 0,
    locked: false,
    revision: 1,
  },
  {
    vehicleInstanceId: 'mp_veh_defender_2',
    specId: 'vanguard_suv',
    name: 'Vice Bay Patrol Utility SUV',
    ownerPlayerId: null,
    driverPlayerId: null,
    x: -5.5,
    y: 0,
    z: 16.0,
    heading: Math.PI / 2,
    speedMs: 0,
    wheelRotation: 0,
    locked: false,
    revision: 1,
  },
  {
    vehicleInstanceId: 'mp_veh_harbor_3',
    specId: 'marina_cruiser',
    name: 'Marina Pier Express Boat',
    ownerPlayerId: null,
    driverPlayerId: null,
    x: 0,
    y: -0.35,
    z: 86,
    heading: 0,
    speedMs: 0,
    wheelRotation: 0,
    locked: false,
    revision: 1,
  },
];

function formatClockLabel(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * Pure Interest-Management filter:
 * Keeps remote players within `interestRadiusMeters` in active 3D synchronization while
 * culling distant players so client rendering and bandwidth avoid O(N) island-wide flooding.
 */
export function filterPeersByInterestRadius(
  localPos: Vector3Tuple,
  peers: RemotePlayerSnapshot[],
  interestRadiusMeters: number
): {
  visiblePeers: RemotePlayerSnapshot[];
  culledPeers: RemotePlayerSnapshot[];
  activeInterestCount: number;
  culledCount: number;
} {
  const visiblePeers: RemotePlayerSnapshot[] = [];
  const culledPeers: RemotePlayerSnapshot[] = [];

  for (const peer of peers) {
    const dx = peer.interpolatedPos.x - localPos.x;
    const dz = peer.interpolatedPos.z - localPos.z;
    const dist = Math.hypot(dx, dz);
    const inRadius = peer.connected && dist <= interestRadiusMeters;
    const enriched: RemotePlayerSnapshot = {
      ...peer,
      distanceToLocalMeters: Math.round(dist * 10) / 10,
      withinInterestRadius: inRadius,
    };
    if (inRadius) {
      visiblePeers.push(enriched);
    } else {
      culledPeers.push(enriched);
    }
  }

  return {
    visiblePeers,
    culledPeers,
    activeInterestCount: visiblePeers.length,
    culledCount: culledPeers.length,
  };
}

/**
 * Server-Authoritative Session State & Validation Engine.
 * In prototype mode this runs inside the host browser session; after backend approval,
 * the exact same class can run inside a dedicated Node.js WebSocket server.
 */
export class AuthoritativeSessionHost {
  public readonly sessionId: string;
  public readonly sessionName: string;
  public readonly maxPlayers: number;

  private players = new Map<string, HostPlayerRecord>();
  private vehicles = new Map<string, SharedVehicleNetworkState>();
  private claimedRewardKeys = new Set<string>();
  private events: MultiplayerEventLogEntry[] = [];
  private rejectedConflicts = 0;
  private duplicateRewardsBlocked = 0;

  constructor(sessionId: string, sessionName: string, maxPlayers = 8, nowMs = Date.now()) {
    this.sessionId = sessionId;
    this.sessionName = sessionName;
    this.maxPlayers = Math.max(2, Math.min(16, maxPlayers));

    for (const v of DEFAULT_SHARED_VEHICLES) {
      this.vehicles.set(v.vehicleInstanceId, { ...v, lastUpdatedMs: nowMs });
    }
  }

  private pushEvent(
    kind: MultiplayerEventLogEntry['kind'],
    message: string,
    nowMs: number
  ): void {
    this.events = [
      {
        id: `mp_evt_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
        timestampLabel: formatClockLabel(nowMs),
        kind,
        message,
      },
      ...this.events,
    ].slice(0, 30);
  }

  public getSnapshotMessage(
    senderId: string,
    nowMs = Date.now()
  ): Extract<MultiplayerWireMessage, { type: 'session:snapshot' }> {
    return {
      type: 'session:snapshot',
      sessionId: this.sessionId,
      senderId,
      sessionName: this.sessionName,
      players: Array.from(this.players.values()).map((p) => ({
        identity: { ...p.identity },
        transform: { ...p.transform },
        connected: p.connected,
        lastSeenMs: p.lastSeenMs,
      })),
      vehicles: Array.from(this.vehicles.values()).map((v) => ({ ...v })),
      events: [...this.events],
      diagnosticsDelta: {
        rejectedConflicts: this.rejectedConflicts,
        duplicateRewardsBlocked: this.duplicateRewardsBlocked,
      },
      sentAtMs: nowMs,
    };
  }

  public getDiagnosticsCounters() {
    return {
      rejectedConflicts: this.rejectedConflicts,
      duplicateRewardsBlocked: this.duplicateRewardsBlocked,
    };
  }

  public processMessage(
    msg: MultiplayerWireMessage,
    nowMs = Date.now()
  ): {
    broadcastSnapshot: boolean;
    directResult?: Extract<MultiplayerWireMessage, { type: 'action:result' }>;
  } {
    if (msg.sessionId !== this.sessionId) {
      return { broadcastSnapshot: false };
    }

    switch (msg.type) {
      case 'player:join': {
        const cleanIdentity = sanitizePublicIdentity(
          msg.identity as unknown as Record<string, unknown>,
          msg.senderId
        );
        const existing = this.players.get(cleanIdentity.playerId);
        if (!existing && this.players.size >= this.maxPlayers) {
          this.rejectedConflicts += 1;
          this.pushEvent('conflict', `Session full: denied join for ${cleanIdentity.displayName}.`, nowMs);
          return { broadcastSnapshot: true };
        }
        this.players.set(cleanIdentity.playerId, {
          identity: cleanIdentity,
          transform: { ...msg.spawnTransform, playerId: cleanIdentity.playerId },
          connected: true,
          lastSeenMs: nowMs,
        });
        if (!existing) {
          this.pushEvent('join', `${cleanIdentity.displayName} joined ${this.sessionId}.`, nowMs);
        }
        return { broadcastSnapshot: true };
      }

      case 'player:reconnect': {
        const cleanIdentity = sanitizePublicIdentity(
          msg.identity as unknown as Record<string, unknown>,
          msg.senderId
        );
        this.players.set(cleanIdentity.playerId, {
          identity: cleanIdentity,
          transform: { ...msg.lastTransform, playerId: cleanIdentity.playerId },
          connected: true,
          lastSeenMs: nowMs,
        });
        this.pushEvent('reconnect', `${cleanIdentity.displayName} reconnected and synced state.`, nowMs);
        return { broadcastSnapshot: true };
      }

      case 'player:leave': {
        const rec = this.players.get(msg.playerId);
        if (rec) {
          rec.connected = false;
          this.players.delete(msg.playerId);
          // Authoritatively release any vehicle locks held by the departing player
          for (const veh of this.vehicles.values()) {
            if (veh.driverPlayerId === msg.playerId) {
              veh.driverPlayerId = null;
              veh.locked = false;
              veh.speedMs = 0;
              veh.revision += 1;
              veh.lastUpdatedMs = nowMs;
            }
          }
          this.pushEvent(
            'leave',
            `${rec.identity.displayName} left (${msg.reason || 'session closed'}).`,
            nowMs
          );
          return { broadcastSnapshot: true };
        }
        return { broadcastSnapshot: false };
      }

      case 'player:transform': {
        const pkt = msg.packet;
        const rec = this.players.get(pkt.playerId);
        if (!rec) return { broadcastSnapshot: false };
        // Ignore stale out-of-order sequences unless client reset seq (reconnect)
        if (pkt.seq < rec.transform.seq && rec.transform.seq - pkt.seq < 25) {
          return { broadcastSnapshot: false };
        }
        // Authoritative sanity bound on instantaneous delta velocity to avoid physics spikes
        const dtSec = Math.max(0.016, (nowMs - rec.lastSeenMs) / 1000);
        const jumpDist = Math.hypot(pkt.x - rec.transform.x, pkt.z - rec.transform.z);
        const maxReasonableStep = 220 * dtSec + 45; // Allows fast travel only when intentional, clamps glitches
        const clampedX =
          jumpDist > maxReasonableStep && pkt.speedMs < 55
            ? rec.transform.x + ((pkt.x - rec.transform.x) / jumpDist) * maxReasonableStep
            : pkt.x;
        const clampedZ =
          jumpDist > maxReasonableStep && pkt.speedMs < 55
            ? rec.transform.z + ((pkt.z - rec.transform.z) / jumpDist) * maxReasonableStep
            : pkt.z;

        rec.transform = {
          ...pkt,
          x: clampedX,
          z: clampedZ,
        };
        rec.connected = true;
        rec.lastSeenMs = nowMs;
        return { broadcastSnapshot: false };
      }

      case 'vehicle:claim': {
        const veh = this.vehicles.get(msg.vehicleInstanceId);
        if (!veh) {
          this.rejectedConflicts += 1;
          return {
            broadcastSnapshot: true,
            directResult: {
              type: 'action:result',
              sessionId: this.sessionId,
              senderId: msg.senderId,
              targetPlayerId: msg.playerId,
              actionType: 'vehicle:claim',
              accepted: false,
              reason: 'Vehicle does not exist in session registry.',
              sentAtMs: nowMs,
            },
          };
        }

        if (veh.driverPlayerId && veh.driverPlayerId !== msg.playerId) {
          this.rejectedConflicts += 1;
          this.pushEvent(
            'conflict',
            `Blocked conflicting claim on ${veh.name} (occupied by ${veh.driverPlayerId}).`,
            nowMs
          );
          return {
            broadcastSnapshot: true,
            directResult: {
              type: 'action:result',
              sessionId: this.sessionId,
              senderId: msg.senderId,
              targetPlayerId: msg.playerId,
              actionType: 'vehicle:claim',
              accepted: false,
              reason: 'VEHICLE_OCCUPIED_BY_OTHER_PLAYER',
              sentAtMs: nowMs,
            },
          };
        }

        if (msg.expectedRevision !== undefined && msg.expectedRevision !== veh.revision) {
          this.rejectedConflicts += 1;
          this.pushEvent(
            'conflict',
            `Rejected stale revision claim on ${veh.name} (expected rev ${msg.expectedRevision}, current ${veh.revision}).`,
            nowMs
          );
          return {
            broadcastSnapshot: true,
            directResult: {
              type: 'action:result',
              sessionId: this.sessionId,
              senderId: msg.senderId,
              targetPlayerId: msg.playerId,
              actionType: 'vehicle:claim',
              accepted: false,
              reason: 'STALE_VEHICLE_REVISION',
              sentAtMs: nowMs,
            },
          };
        }

        veh.driverPlayerId = msg.playerId;
        veh.ownerPlayerId = veh.ownerPlayerId ?? msg.playerId;
        veh.locked = true;
        veh.revision += 1;
        veh.lastUpdatedMs = nowMs;
        const actor = this.players.get(msg.playerId);
        this.pushEvent(
          'vehicle',
          `${actor?.identity.displayName ?? msg.playerId} took driver control of ${veh.name} (rev #${veh.revision}).`,
          nowMs
        );
        return {
          broadcastSnapshot: true,
          directResult: {
            type: 'action:result',
            sessionId: this.sessionId,
            senderId: msg.senderId,
            targetPlayerId: msg.playerId,
            actionType: 'vehicle:claim',
            accepted: true,
            reason: `Claimed ${veh.name}`,
            sentAtMs: nowMs,
          },
        };
      }

      case 'vehicle:release': {
        const veh = this.vehicles.get(msg.vehicleInstanceId);
        if (!veh) return { broadcastSnapshot: false };
        if (veh.driverPlayerId !== msg.playerId) {
          this.rejectedConflicts += 1;
          return { broadcastSnapshot: true };
        }
        veh.driverPlayerId = null;
        veh.locked = false;
        veh.x = msg.x;
        veh.y = msg.y;
        veh.z = msg.z;
        veh.heading = msg.heading;
        veh.speedMs = 0;
        veh.revision += 1;
        veh.lastUpdatedMs = nowMs;
        this.pushEvent('vehicle', `Released ${veh.name} (rev #${veh.revision}).`, nowMs);
        return { broadcastSnapshot: true };
      }

      case 'vehicle:state': {
        const veh = this.vehicles.get(msg.vehicleInstanceId);
        if (!veh || veh.driverPlayerId !== msg.driverPlayerId) {
          return { broadcastSnapshot: false };
        }
        veh.x = msg.x;
        veh.y = msg.y;
        veh.z = msg.z;
        veh.heading = msg.heading;
        veh.speedMs = msg.speedMs;
        veh.wheelRotation = msg.wheelRotation;
        veh.lastUpdatedMs = nowMs;
        return { broadcastSnapshot: false };
      }

      case 'reward:claim': {
        const dedupeKey = `${msg.rewardEventId}::${msg.playerId}`;
        if (this.claimedRewardKeys.has(dedupeKey)) {
          this.duplicateRewardsBlocked += 1;
          this.pushEvent(
            'conflict',
            `Duplicate co-op reward blocked (${msg.label} for ${msg.playerId}).`,
            nowMs
          );
          return {
            broadcastSnapshot: true,
            directResult: {
              type: 'action:result',
              sessionId: this.sessionId,
              senderId: msg.senderId,
              targetPlayerId: msg.playerId,
              actionType: 'reward:claim',
              accepted: false,
              reason: 'DUPLICATE_REWARD_BLOCKED',
              rewardCreditsAwarded: 0,
              sentAtMs: nowMs,
            },
          };
        }

        const safeCredits = Math.max(0, Math.min(2500, Math.round(msg.creditsDelta)));
        this.claimedRewardKeys.add(dedupeKey);
        const actor = this.players.get(msg.playerId);
        this.pushEvent(
          'reward',
          `${actor?.identity.displayName ?? msg.playerId} verified ${msg.label} (+$${safeCredits}).`,
          nowMs
        );
        return {
          broadcastSnapshot: true,
          directResult: {
            type: 'action:result',
            sessionId: this.sessionId,
            senderId: msg.senderId,
            targetPlayerId: msg.playerId,
            actionType: 'reward:claim',
            accepted: true,
            reason: 'REWARD_GRANTED',
            rewardCreditsAwarded: safeCredits,
            sentAtMs: nowMs,
          },
        };
      }

      case 'world:interact': {
        const actor = this.players.get(msg.playerId);
        this.pushEvent(
          'interaction',
          `${actor?.identity.displayName ?? msg.playerId}: ${msg.actionLabel} at ${msg.targetLocationName}`,
          nowMs
        );
        return { broadcastSnapshot: true };
      }

      case 'session:request_snapshot':
        return { broadcastSnapshot: true };

      default:
        return { broadcastSnapshot: false };
    }
  }
}

interface InterpolatedPeerState {
  identity: PlayerPublicIdentity;
  targetTransform: PlayerTransformPacket;
  currentX: number;
  currentY: number;
  currentZ: number;
  currentHeading: number;
  connected: boolean;
  lastSeenMs: number;
}

/**
 * Smooth client-side interpolation + bounded dead-reckoning predictor for remote peers.
 * Decouples Three.js render smoothness (60 FPS) from network tick cadence (5-20 Hz).
 */
export class RemotePlayerInterpolator {
  private peers = new Map<string, InterpolatedPeerState>();

  public upsertPeer(
    identity: PlayerPublicIdentity,
    transform: PlayerTransformPacket,
    connected: boolean,
    nowMs = Date.now()
  ): void {
    const existing = this.peers.get(identity.playerId);
    if (!existing) {
      this.peers.set(identity.playerId, {
        identity,
        targetTransform: { ...transform },
        currentX: transform.x,
        currentY: transform.y,
        currentZ: transform.z,
        currentHeading: transform.heading,
        connected,
        lastSeenMs: nowMs,
      });
      return;
    }

    existing.identity = identity;
    existing.targetTransform = { ...transform };
    existing.connected = connected;
    existing.lastSeenMs = nowMs;

    // Snap immediately only on large teleport jumps (> 45m)
    const jump = Math.hypot(transform.x - existing.currentX, transform.z - existing.currentZ);
    if (jump > 45) {
      existing.currentX = transform.x;
      existing.currentY = transform.y;
      existing.currentZ = transform.z;
      existing.currentHeading = transform.heading;
    }
  }

  public removePeer(playerId: string): void {
    this.peers.delete(playerId);
  }

  public clear(): void {
    this.peers.clear();
  }

  public step(
    dt: number,
    localPos: Vector3Tuple,
    interpolationEnabled: boolean,
    interestRadiusMeters: number,
    nowMs = Date.now()
  ): RemotePlayerSnapshot[] {
    const blend = interpolationEnabled ? Math.min(1, dt * 11.5) : 1;
    const snapshots: RemotePlayerSnapshot[] = [];

    for (const peer of this.peers.values()) {
      // Bounded velocity dead-reckoning prediction (max 0.18s)
      const ageSec = interpolationEnabled
        ? Math.min(0.18, Math.max(0, (nowMs - peer.targetTransform.timestampMs) / 1000))
        : 0;
      const predX = peer.targetTransform.x + peer.targetTransform.vx * ageSec;
      const predZ = peer.targetTransform.z + peer.targetTransform.vz * ageSec;

      peer.currentX += (predX - peer.currentX) * blend;
      peer.currentY += (peer.targetTransform.y - peer.currentY) * blend;
      peer.currentZ += (predZ - peer.currentZ) * blend;

      let headingDiff = peer.targetTransform.heading - peer.currentHeading;
      while (headingDiff < -Math.PI) headingDiff += Math.PI * 2;
      while (headingDiff > Math.PI) headingDiff -= Math.PI * 2;
      peer.currentHeading += headingDiff * blend;

      const dist = Math.hypot(peer.currentX - localPos.x, peer.currentZ - localPos.z);

      snapshots.push({
        identity: peer.identity,
        transform: peer.targetTransform,
        interpolatedPos: {
          x: peer.currentX,
          y: peer.currentY,
          z: peer.currentZ,
        },
        interpolatedHeading: peer.currentHeading,
        distanceToLocalMeters: Math.round(dist * 10) / 10,
        withinInterestRadius: peer.connected && dist <= interestRadiusMeters,
        connected: peer.connected,
        lastSeenMs: peer.lastSeenMs,
      });
    }

    return snapshots;
  }
}

export interface CoordinatorSnapshotListenerPayload {
  status: MultiplayerConnectionStatus;
  role: MultiplayerRole;
  sessionId: string | null;
  sessionName: string;
  localIdentity: PlayerPublicIdentity;
  remotePlayers: RemotePlayerSnapshot[];
  sharedVehicles: SharedVehicleNetworkState[];
  recentEvents: MultiplayerEventLogEntry[];
  diagnostics: NetworkDiagnosticsMetrics;
}

/**
 * Modular Multiplayer Client Coordinator:
 * - Decouples game loop and React Zustand store from transport implementation.
 * - Throttles outgoing network updates strictly according to `config.updateHz`.
 * - Handles host/client routing, disconnect/reconnect buffering, and idempotent snapshot merges.
 */
export class MultiplayerClientCoordinator {
  private transport: IMultiplayerTransport | null = null;
  private unsubTransport: (() => void) | null = null;
  private hostEngine: AuthoritativeSessionHost | null = null;
  private interpolator = new RemotePlayerInterpolator();

  private status: MultiplayerConnectionStatus = 'singleplayer';
  private role: MultiplayerRole = 'none';
  private sessionId: string | null = null;
  private sessionName = 'Vice Bay Public Lobby (Prototype)';
  private config: MultiplayerSessionConfig = { ...DEFAULT_MULTIPLAYER_CONFIG };
  private localIdentity: PlayerPublicIdentity;

  private sharedVehicles = new Map<string, SharedVehicleNetworkState>();
  private recentEvents: MultiplayerEventLogEntry[] = [];
  private localTransform: PlayerTransformPacket;
  private lastEmitMs = 0;
  private emitCountWindow = 0;
  private emitWindowStartMs = 0;
  private effectiveSendHz = 0;
  private seqCounter = 0;
  private packetsSent = 0;
  private packetsReceived = 0;
  private remoteRejectedConflicts = 0;
  private remoteDuplicateBlocked = 0;
  private lastSyncTimestampMs = 0;

  private listeners = new Set<(snap: CoordinatorSnapshotListenerPayload) => void>();
  private actionResultCallbacks = new Set<(feedback: AuthoritativeActionFeedback & { actionType: 'vehicle:claim' | 'reward:claim' }) => void>();

  constructor(initialPlayerId?: string) {
    const pid =
      initialPlayerId ||
      `plr_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36).slice(-4)}`;
    this.localIdentity = {
      playerId: pid,
      displayName: 'Phoenix Carter',
      characterId: 'phoenix',
      outfitColorHex: '#38bdf8',
      badgeLabel: 'PEER',
    };
    this.localTransform = {
      playerId: pid,
      x: 0,
      y: 0,
      z: 14,
      vx: 0,
      vz: 0,
      heading: Math.PI,
      speedMs: 0,
      grounded: true,
      isSeated: false,
      animState: 'idle',
      inVehicleId: null,
      vehicleSpecId: null,
      seq: 0,
      timestampMs: Date.now(),
    };
  }

  public onSnapshotChange(
    cb: (snap: CoordinatorSnapshotListenerPayload) => void
  ): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  public onActionResult(
    cb: (feedback: AuthoritativeActionFeedback & { actionType: 'vehicle:claim' | 'reward:claim' }) => void
  ): () => void {
    this.actionResultCallbacks.add(cb);
    return () => {
      this.actionResultCallbacks.delete(cb);
    };
  }

  public updateLocalIdentity(patch: Partial<PlayerPublicIdentity>): void {
    this.localIdentity = sanitizePublicIdentity(
      { ...this.localIdentity, ...patch },
      this.localIdentity.playerId
    );
    this.emitSnapshotChange();
  }

  public updateConfig(patch: Partial<MultiplayerSessionConfig>): void {
    this.config = { ...this.config, ...patch };
    if (this.transport) {
      this.transport.setNetworkConditions(
        this.config.simulatedLatencyMs,
        this.config.simulatedPacketLossPct
      );
    }
    this.emitSnapshotChange();
  }

  public getConfig(): MultiplayerSessionConfig {
    return { ...this.config };
  }

  public getStatus(): MultiplayerConnectionStatus {
    return this.status;
  }

  public getLocalIdentity(): PlayerPublicIdentity {
    return { ...this.localIdentity };
  }

  public async createSession(
    sessionId: string,
    sessionName: string,
    transportOverride?: IMultiplayerTransport
  ): Promise<void> {
    const cleanSessionId = sessionId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'VB-2027';
    this.teardownActiveTransport(false);

    this.status = 'connecting';
    this.role = 'host_local_sim';
    this.sessionId = cleanSessionId;
    this.sessionName = sessionName.trim() || `Vice Bay Session ${cleanSessionId}`;
    this.localIdentity = { ...this.localIdentity, badgeLabel: 'HOST' };

    const nowMs = Date.now();
    this.hostEngine = new AuthoritativeSessionHost(
      cleanSessionId,
      this.sessionName,
      this.config.maxPlayers,
      nowMs
    );

    this.transport =
      transportOverride ||
      createMultiplayerTransport(
        'simulated_broadcast',
        this.config.simulatedLatencyMs,
        this.config.simulatedPacketLossPct
      );

    await this.transport.connect(cleanSessionId, this.localIdentity.playerId);
    this.unsubTransport = this.transport.subscribe((msg) => this.handleIncomingWireMessage(msg));

    const joinMsg: MultiplayerWireMessage = {
      type: 'player:join',
      sessionId: cleanSessionId,
      senderId: this.localIdentity.playerId,
      identity: this.localIdentity,
      spawnTransform: { ...this.localTransform, timestampMs: nowMs },
      sentAtMs: nowMs,
    };

    // Process local join authoritatively on host
    this.dispatchToHost(joinMsg, nowMs);
    this.status = 'connected_simulated';
    this.lastSyncTimestampMs = nowMs;
    this.emitSnapshotChange();
  }

  public async joinSession(
    sessionId: string,
    transportOverride?: IMultiplayerTransport
  ): Promise<void> {
    const cleanSessionId = sessionId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'VB-2027';
    this.teardownActiveTransport(false);

    this.status = 'connecting';
    this.role = 'client_local_sim';
    this.sessionId = cleanSessionId;
    this.hostEngine = null;
    this.localIdentity = { ...this.localIdentity, badgeLabel: 'PEER' };

    this.transport =
      transportOverride ||
      createMultiplayerTransport(
        'simulated_broadcast',
        this.config.simulatedLatencyMs,
        this.config.simulatedPacketLossPct
      );

    await this.transport.connect(cleanSessionId, this.localIdentity.playerId);
    this.unsubTransport = this.transport.subscribe((msg) => this.handleIncomingWireMessage(msg));

    const nowMs = Date.now();
    this.sendWireMessage({
      type: 'player:join',
      sessionId: cleanSessionId,
      senderId: this.localIdentity.playerId,
      identity: this.localIdentity,
      spawnTransform: { ...this.localTransform, timestampMs: nowMs },
      sentAtMs: nowMs,
    });
    this.sendWireMessage({
      type: 'session:request_snapshot',
      sessionId: cleanSessionId,
      senderId: this.localIdentity.playerId,
      sentAtMs: nowMs,
    });

    this.status = 'connected_simulated';
    this.lastSyncTimestampMs = nowMs;
    this.emitSnapshotChange();
  }

  public leaveSession(reason = 'Returned to Single Player'): void {
    if (this.sessionId && this.transport) {
      const nowMs = Date.now();
      const leaveMsg: MultiplayerWireMessage = {
        type: 'player:leave',
        sessionId: this.sessionId,
        senderId: this.localIdentity.playerId,
        playerId: this.localIdentity.playerId,
        reason,
        sentAtMs: nowMs,
      };
      this.sendWireMessage(leaveMsg);
    }

    this.teardownActiveTransport(true);
    this.status = 'singleplayer';
    this.role = 'none';
    this.sessionId = null;
    this.hostEngine = null;
    this.localIdentity = { ...this.localIdentity, badgeLabel: 'PEER' };
    this.emitSnapshotChange();
  }

  public simulateDisconnect(): void {
    if (!this.sessionId) return;
    if (this.unsubTransport) {
      this.unsubTransport();
      this.unsubTransport = null;
    }
    this.transport?.disconnect();
    this.transport = null;
    this.status = 'disconnected';
    this.recentEvents = [
      {
        id: `mp_disc_${Date.now()}`,
        timestampLabel: formatClockLabel(Date.now()),
        kind: 'system' as const,
        message: 'Simulated connection drop: paused sync cleanly while preserving session state.',
      },
      ...this.recentEvents,
    ].slice(0, 30);
    this.emitSnapshotChange();
  }

  public async reconnectSession(transportOverride?: IMultiplayerTransport): Promise<boolean> {
    if (!this.sessionId) return false;
    this.status = 'reconnecting';
    this.emitSnapshotChange();

    const reconnectSessionId = this.sessionId;
    this.transport =
      transportOverride ||
      createMultiplayerTransport(
        'simulated_broadcast',
        this.config.simulatedLatencyMs,
        this.config.simulatedPacketLossPct
      );

    await this.transport.connect(reconnectSessionId, this.localIdentity.playerId);
    this.unsubTransport = this.transport.subscribe((msg) => this.handleIncomingWireMessage(msg));

    const nowMs = Date.now();
    this.seqCounter += 1;
    const reconnectMsg: MultiplayerWireMessage = {
      type: 'player:reconnect',
      sessionId: reconnectSessionId,
      senderId: this.localIdentity.playerId,
      identity: this.localIdentity,
      lastTransform: {
        ...this.localTransform,
        seq: this.seqCounter,
        timestampMs: nowMs,
      },
      sentAtMs: nowMs,
    };

    if (this.hostEngine) {
      this.dispatchToHost(reconnectMsg, nowMs);
    } else {
      this.sendWireMessage(reconnectMsg);
      this.sendWireMessage({
        type: 'session:request_snapshot',
        sessionId: reconnectSessionId,
        senderId: this.localIdentity.playerId,
        sentAtMs: nowMs,
      });
    }

    this.status = 'connected_simulated';
    this.lastSyncTimestampMs = nowMs;
    this.emitSnapshotChange();
    return true;
  }

  /**
   * Called from Three.js render tick: throttles network emits to `config.updateHz`
   * (never sends every 60 Hz frame) and advances remote peer interpolation smoothly at full FPS.
   */
  public stepFrame(
    dt: number,
    localSnapshot: {
      x: number;
      y: number;
      z: number;
      vx: number;
      vz: number;
      heading: number;
      speedMs: number;
      grounded: boolean;
      isSeated: boolean;
      animState: MultiplayerAnimState;
      inVehicleId: string | null;
      vehicleSpecId: string | null;
      carWheelRotation?: number;
    },
    nowMs = Date.now()
  ): RemotePlayerSnapshot[] {
    this.localTransform = {
      ...this.localTransform,
      x: localSnapshot.x,
      y: localSnapshot.y,
      z: localSnapshot.z,
      vx: localSnapshot.vx,
      vz: localSnapshot.vz,
      heading: localSnapshot.heading,
      speedMs: localSnapshot.speedMs,
      grounded: localSnapshot.grounded,
      isSeated: localSnapshot.isSeated,
      animState: localSnapshot.animState,
      inVehicleId: localSnapshot.inVehicleId,
      vehicleSpecId: localSnapshot.vehicleSpecId,
      timestampMs: nowMs,
    };

    if (this.status === 'connected_simulated' && this.sessionId) {
      const minIntervalMs = 1000 / Math.max(1, this.config.updateHz);
      if (nowMs - this.lastEmitMs >= minIntervalMs) {
        this.lastEmitMs = nowMs;
        this.seqCounter += 1;
        this.localTransform.seq = this.seqCounter;

        const pktMsg: MultiplayerWireMessage = {
          type: 'player:transform',
          sessionId: this.sessionId,
          senderId: this.localIdentity.playerId,
          packet: { ...this.localTransform },
          sentAtMs: nowMs,
        };

        if (this.hostEngine) {
          this.hostEngine.processMessage(pktMsg, nowMs);
        }
        this.sendWireMessage(pktMsg);

        if (localSnapshot.inVehicleId) {
          const vMsg: MultiplayerWireMessage = {
            type: 'vehicle:state',
            sessionId: this.sessionId,
            senderId: this.localIdentity.playerId,
            vehicleInstanceId: localSnapshot.inVehicleId,
            driverPlayerId: this.localIdentity.playerId,
            x: localSnapshot.x,
            y: localSnapshot.y,
            z: localSnapshot.z,
            heading: localSnapshot.heading,
            speedMs: localSnapshot.speedMs,
            wheelRotation: localSnapshot.carWheelRotation ?? 0,
            sentAtMs: nowMs,
          };
          if (this.hostEngine) {
            this.hostEngine.processMessage(vMsg, nowMs);
          }
          this.sendWireMessage(vMsg);
        }

        // Compute effective send Hz over rolling 1s window
        if (this.emitWindowStartMs === 0) {
          this.emitWindowStartMs = nowMs;
        }
        this.emitCountWindow += 1;
        if (nowMs - this.emitWindowStartMs >= 1000) {
          this.effectiveSendHz = Math.round(
            (this.emitCountWindow * 1000) / Math.max(1, nowMs - this.emitWindowStartMs)
          );
          this.emitCountWindow = 0;
          this.emitWindowStartMs = nowMs;
        }
      }
    }

    return this.interpolator.step(
      dt,
      { x: localSnapshot.x, y: localSnapshot.y, z: localSnapshot.z },
      this.config.interpolationEnabled,
      this.config.interestRadiusMeters,
      nowMs
    );
  }

  public requestVehicleClaim(vehicleInstanceId: string, expectedRevision?: number): void {
    if (!this.sessionId || this.status !== 'connected_simulated') return;
    const nowMs = Date.now();
    const msg: MultiplayerWireMessage = {
      type: 'vehicle:claim',
      sessionId: this.sessionId,
      senderId: this.localIdentity.playerId,
      vehicleInstanceId,
      playerId: this.localIdentity.playerId,
      expectedRevision,
      sentAtMs: nowMs,
    };
    if (this.hostEngine) {
      this.dispatchToHost(msg, nowMs);
    } else {
      this.sendWireMessage(msg);
    }
  }

  public releaseVehicleClaim(vehicleInstanceId: string): void {
    if (!this.sessionId || this.status !== 'connected_simulated') return;
    const nowMs = Date.now();
    const msg: MultiplayerWireMessage = {
      type: 'vehicle:release',
      sessionId: this.sessionId,
      senderId: this.localIdentity.playerId,
      vehicleInstanceId,
      playerId: this.localIdentity.playerId,
      x: this.localTransform.x,
      y: this.localTransform.y,
      z: this.localTransform.z,
      heading: this.localTransform.heading,
      sentAtMs: nowMs,
    };
    if (this.hostEngine) {
      this.dispatchToHost(msg, nowMs);
    } else {
      this.sendWireMessage(msg);
    }
  }

  public requestCoopReward(rewardEventId: string, creditsDelta: number, label: string): void {
    if (!this.sessionId || this.status !== 'connected_simulated') return;
    const nowMs = Date.now();
    const msg: MultiplayerWireMessage = {
      type: 'reward:claim',
      sessionId: this.sessionId,
      senderId: this.localIdentity.playerId,
      playerId: this.localIdentity.playerId,
      rewardEventId,
      creditsDelta,
      label,
      sentAtMs: nowMs,
    };
    if (this.hostEngine) {
      this.dispatchToHost(msg, nowMs);
    } else {
      this.sendWireMessage(msg);
    }
  }

  public broadcastWorldInteraction(targetLocationName: string, actionLabel: string): void {
    if (!this.sessionId || this.status !== 'connected_simulated') return;
    const nowMs = Date.now();
    const msg: MultiplayerWireMessage = {
      type: 'world:interact',
      sessionId: this.sessionId,
      senderId: this.localIdentity.playerId,
      playerId: this.localIdentity.playerId,
      targetLocationName,
      actionLabel,
      sentAtMs: nowMs,
    };
    if (this.hostEngine) {
      this.dispatchToHost(msg, nowMs);
    } else {
      this.sendWireMessage(msg);
    }
  }

  private dispatchToHost(msg: MultiplayerWireMessage, nowMs: number): void {
    if (!this.hostEngine || !this.sessionId) return;
    const res = this.hostEngine.processMessage(msg, nowMs);
    if (res.directResult) {
      this.handleActionResultLocallyOrSend(res.directResult);
    }
    if (res.broadcastSnapshot) {
      const snap = this.hostEngine.getSnapshotMessage(this.localIdentity.playerId, nowMs);
      this.applySnapshot(snap);
      this.sendWireMessage(snap);
      this.emitSnapshotChange();
    }
  }

  private handleActionResultLocallyOrSend(res: Extract<MultiplayerWireMessage, { type: 'action:result' }>): void {
    if (res.targetPlayerId === this.localIdentity.playerId) {
      for (const cb of this.actionResultCallbacks) {
        cb({
          accepted: res.accepted,
          reason: res.reason,
          rewardCreditsAwarded: res.rewardCreditsAwarded,
          actionType: res.actionType,
        });
      }
    } else {
      this.sendWireMessage({
        ...res,
        senderId: this.localIdentity.playerId,
      });
    }
  }

  private sendWireMessage(msg: MultiplayerWireMessage): void {
    if (!this.transport) return;
    this.packetsSent += 1;
    this.transport.send(msg);
  }

  private handleIncomingWireMessage(msg: MultiplayerWireMessage): void {
    if (!this.sessionId || msg.sessionId !== this.sessionId) return;
    const nowMs = Date.now();
    this.packetsReceived += 1;
    this.lastSyncTimestampMs = nowMs;

    if (this.hostEngine) {
      const res = this.hostEngine.processMessage(msg, nowMs);
      if (msg.type === 'player:transform') {
        // Also update interpolator directly on host so host sees client moves smoothly
        const existing = this.interpolator
          .step(0, this.localTransform, false, this.config.interestRadiusMeters, nowMs)
          .find((p) => p.identity.playerId === msg.packet.playerId);
        if (existing) {
          this.interpolator.upsertPeer(existing.identity, msg.packet, true, nowMs);
        }
      } else if (msg.type === 'vehicle:state') {
        const veh = this.sharedVehicles.get(msg.vehicleInstanceId);
        if (veh && veh.driverPlayerId === msg.driverPlayerId) {
          this.sharedVehicles.set(msg.vehicleInstanceId, {
            ...veh,
            x: msg.x,
            y: msg.y,
            z: msg.z,
            heading: msg.heading,
            speedMs: msg.speedMs,
            wheelRotation: msg.wheelRotation,
            lastUpdatedMs: nowMs,
          });
        }
      }
      if (res.directResult) {
        this.handleActionResultLocallyOrSend(res.directResult);
      }
      if (res.broadcastSnapshot) {
        const snap = this.hostEngine.getSnapshotMessage(this.localIdentity.playerId, nowMs);
        this.applySnapshot(snap);
        this.sendWireMessage(snap);
        this.emitSnapshotChange();
      }
      return;
    }

    // Non-host peer handling
    if (msg.type === 'session:snapshot') {
      this.applySnapshot(msg);
      this.emitSnapshotChange();
      return;
    }

    if (msg.type === 'player:transform') {
      if (msg.packet.playerId === this.localIdentity.playerId) return;
      const existing = this.interpolator
        .step(0, this.localTransform, false, this.config.interestRadiusMeters, nowMs)
        .find((p) => p.identity.playerId === msg.packet.playerId);
      if (existing) {
        this.interpolator.upsertPeer(existing.identity, msg.packet, true, nowMs);
      }
      return;
    }

    if (msg.type === 'vehicle:state') {
      const veh = this.sharedVehicles.get(msg.vehicleInstanceId);
      if (veh && veh.driverPlayerId === msg.driverPlayerId) {
        this.sharedVehicles.set(msg.vehicleInstanceId, {
          ...veh,
          x: msg.x,
          y: msg.y,
          z: msg.z,
          heading: msg.heading,
          speedMs: msg.speedMs,
          wheelRotation: msg.wheelRotation,
          lastUpdatedMs: nowMs,
        });
      }
      return;
    }

    if (msg.type === 'player:leave') {
      this.interpolator.removePeer(msg.playerId);
      this.emitSnapshotChange();
      return;
    }

    if (msg.type === 'action:result' && msg.targetPlayerId === this.localIdentity.playerId) {
      for (const cb of this.actionResultCallbacks) {
        cb({
          accepted: msg.accepted,
          reason: msg.reason,
          rewardCreditsAwarded: msg.rewardCreditsAwarded,
          actionType: msg.actionType,
        });
      }
    }
  }

  private applySnapshot(snap: Extract<MultiplayerWireMessage, { type: 'session:snapshot' }>): void {
    this.sessionName = snap.sessionName;
    const seenIds = new Set<string>();
    const nowMs = Date.now();

    for (const p of snap.players) {
      if (p.identity.playerId === this.localIdentity.playerId) continue;
      seenIds.add(p.identity.playerId);
      this.interpolator.upsertPeer(p.identity, p.transform, p.connected, nowMs);
    }

    // Remove peers no longer in authoritative session
    const currentPeers = this.interpolator.step(
      0,
      this.localTransform,
      false,
      this.config.interestRadiusMeters,
      nowMs
    );
    for (const cur of currentPeers) {
      if (!seenIds.has(cur.identity.playerId)) {
        this.interpolator.removePeer(cur.identity.playerId);
      }
    }

    this.sharedVehicles.clear();
    for (const v of snap.vehicles) {
      this.sharedVehicles.set(v.vehicleInstanceId, { ...v });
    }
    this.recentEvents = [...snap.events];
    if (snap.diagnosticsDelta) {
      this.remoteRejectedConflicts = snap.diagnosticsDelta.rejectedConflicts;
      this.remoteDuplicateBlocked = snap.diagnosticsDelta.duplicateRewardsBlocked;
    }
  }

  private teardownActiveTransport(clearAllState: boolean): void {
    if (this.unsubTransport) {
      this.unsubTransport();
      this.unsubTransport = null;
    }
    this.transport?.disconnect();
    this.transport = null;
    if (clearAllState) {
      this.interpolator.clear();
      this.sharedVehicles.clear();
      this.recentEvents = [];
    }
  }

  public getCurrentSnapshot(): CoordinatorSnapshotListenerPayload {
    const nowMs = Date.now();
    const rawPeers = this.interpolator.step(
      0,
      { x: this.localTransform.x, y: this.localTransform.y, z: this.localTransform.z },
      false,
      this.config.interestRadiusMeters,
      nowMs
    );
    const interest = filterPeersByInterestRadius(
      { x: this.localTransform.x, y: this.localTransform.y, z: this.localTransform.z },
      rawPeers,
      this.config.interestRadiusMeters
    );

    const hostCounters = this.hostEngine?.getDiagnosticsCounters();
    return {
      status: this.status,
      role: this.role,
      sessionId: this.sessionId,
      sessionName: this.sessionName,
      localIdentity: { ...this.localIdentity },
      remotePlayers: [...interest.visiblePeers, ...interest.culledPeers],
      sharedVehicles: Array.from(this.sharedVehicles.values()),
      recentEvents: [...this.recentEvents],
      diagnostics: {
        transportMode: this.transport?.transportMode ?? 'simulated_broadcast',
        isSimulated: true,
        packetsSent: this.packetsSent,
        packetsReceived: this.packetsReceived,
        packetsDroppedSimulated: this.transport?.getSimulatedDroppedCount() ?? 0,
        rejectedConflicts: hostCounters?.rejectedConflicts ?? this.remoteRejectedConflicts,
        duplicateRewardsBlocked:
          hostCounters?.duplicateRewardsBlocked ?? this.remoteDuplicateBlocked,
        effectiveSendHz: this.effectiveSendHz || (this.status === 'connected_simulated' ? this.config.updateHz : 0),
        averageLatencyMs: this.config.simulatedLatencyMs,
        activeInterestPeers: interest.activeInterestCount,
        culledDistantPeers: interest.culledCount,
        lastSyncTimestampMs: this.lastSyncTimestampMs,
      },
    };
  }

  private emitSnapshotChange(): void {
    const snap = this.getCurrentSnapshot();
    for (const cb of this.listeners) {
      cb(snap);
    }
  }
}

export const globalMultiplayerCoordinator = new MultiplayerClientCoordinator();
