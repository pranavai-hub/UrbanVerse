import { PlayableCharacterId, Vector3Tuple } from '../../types/game';

export type MultiplayerConnectionStatus =
  | 'singleplayer'
  | 'connecting'
  | 'connected_simulated'
  | 'reconnecting'
  | 'disconnected';

export type MultiplayerAnimState =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'jump'
  | 'seated'
  | 'driving';

export type MultiplayerRole = 'none' | 'host_local_sim' | 'client_local_sim';

export type MultiplayerTransportMode =
  | 'simulated_broadcast'
  | 'local_loopback'
  | 'external_websocket_pending_approval';

/**
 * Strictly public-safe player identity shared across multiplayer sessions.
 * Never exposes private auth UIDs, emails, balances, or personal save files.
 */
export interface PlayerPublicIdentity {
  playerId: string;
  displayName: string;
  characterId: PlayableCharacterId;
  outfitColorHex: string;
  badgeLabel: 'HOST' | 'PEER';
}

export interface PlayerTransformPacket {
  playerId: string;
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
  seq: number;
  timestampMs: number;
}

export interface RemotePlayerSnapshot {
  identity: PlayerPublicIdentity;
  transform: PlayerTransformPacket;
  interpolatedPos: Vector3Tuple;
  interpolatedHeading: number;
  distanceToLocalMeters: number;
  withinInterestRadius: boolean;
  connected: boolean;
  lastSeenMs: number;
}

export interface SharedVehicleNetworkState {
  vehicleInstanceId: string;
  specId: string;
  name: string;
  ownerPlayerId: string | null;
  driverPlayerId: string | null;
  x: number;
  y: number;
  z: number;
  heading: number;
  speedMs: number;
  wheelRotation: number;
  locked: boolean;
  revision: number;
  lastUpdatedMs: number;
}

export interface MultiplayerSessionConfig {
  maxPlayers: number;
  updateHz: 5 | 10 | 15 | 20;
  interestRadiusMeters: number;
  interpolationEnabled: boolean;
  simulatedLatencyMs: number;
  simulatedPacketLossPct: number;
  allowSharedVehicles: boolean;
}

export interface NetworkDiagnosticsMetrics {
  transportMode: MultiplayerTransportMode;
  isSimulated: boolean;
  packetsSent: number;
  packetsReceived: number;
  packetsDroppedSimulated: number;
  rejectedConflicts: number;
  duplicateRewardsBlocked: number;
  effectiveSendHz: number;
  averageLatencyMs: number;
  activeInterestPeers: number;
  culledDistantPeers: number;
  lastSyncTimestampMs: number;
}

export interface MultiplayerEventLogEntry {
  id: string;
  timestampLabel: string;
  kind: 'join' | 'leave' | 'reconnect' | 'vehicle' | 'conflict' | 'interaction' | 'reward' | 'system';
  message: string;
}

export interface BackendArchitectureOption {
  id: string;
  name: string;
  recommended: boolean;
  netlifyCompatibility: string;
  hostingRequirement: string;
  complexity: 'Low-Medium' | 'Medium' | 'Medium-High';
  estimatedMonthlyCost: string;
  pros: string[];
  tradeoffs: string[];
}

export type MultiplayerWireMessage =
  | {
      type: 'player:join';
      sessionId: string;
      senderId: string;
      identity: PlayerPublicIdentity;
      spawnTransform: PlayerTransformPacket;
      sentAtMs: number;
    }
  | {
      type: 'player:reconnect';
      sessionId: string;
      senderId: string;
      identity: PlayerPublicIdentity;
      lastTransform: PlayerTransformPacket;
      sentAtMs: number;
    }
  | {
      type: 'player:leave';
      sessionId: string;
      senderId: string;
      playerId: string;
      reason: string;
      sentAtMs: number;
    }
  | {
      type: 'player:transform';
      sessionId: string;
      senderId: string;
      packet: PlayerTransformPacket;
      sentAtMs: number;
    }
  | {
      type: 'vehicle:claim';
      sessionId: string;
      senderId: string;
      vehicleInstanceId: string;
      playerId: string;
      expectedRevision?: number;
      sentAtMs: number;
    }
  | {
      type: 'vehicle:release';
      sessionId: string;
      senderId: string;
      vehicleInstanceId: string;
      playerId: string;
      x: number;
      y: number;
      z: number;
      heading: number;
      sentAtMs: number;
    }
  | {
      type: 'vehicle:state';
      sessionId: string;
      senderId: string;
      vehicleInstanceId: string;
      driverPlayerId: string;
      x: number;
      y: number;
      z: number;
      heading: number;
      speedMs: number;
      wheelRotation: number;
      sentAtMs: number;
    }
  | {
      type: 'reward:claim';
      sessionId: string;
      senderId: string;
      playerId: string;
      rewardEventId: string;
      creditsDelta: number;
      label: string;
      sentAtMs: number;
    }
  | {
      type: 'world:interact';
      sessionId: string;
      senderId: string;
      playerId: string;
      targetLocationName: string;
      actionLabel: string;
      sentAtMs: number;
    }
  | {
      type: 'session:request_snapshot';
      sessionId: string;
      senderId: string;
      sentAtMs: number;
    }
  | {
      type: 'session:snapshot';
      sessionId: string;
      senderId: string;
      sessionName: string;
      players: Array<{
        identity: PlayerPublicIdentity;
        transform: PlayerTransformPacket;
        connected: boolean;
        lastSeenMs: number;
      }>;
      vehicles: SharedVehicleNetworkState[];
      events: MultiplayerEventLogEntry[];
      diagnosticsDelta?: {
        rejectedConflicts: number;
        duplicateRewardsBlocked: number;
      };
      sentAtMs: number;
    }
  | {
      type: 'action:result';
      sessionId: string;
      senderId: string;
      targetPlayerId: string;
      actionType: 'vehicle:claim' | 'reward:claim';
      accepted: boolean;
      reason: string;
      rewardCreditsAwarded?: number;
      sentAtMs: number;
    };

export const DEFAULT_MULTIPLAYER_CONFIG: MultiplayerSessionConfig = {
  maxPlayers: 8,
  updateHz: 15,
  interestRadiusMeters: 350,
  interpolationEnabled: true,
  simulatedLatencyMs: 35,
  simulatedPacketLossPct: 0,
  allowSharedVehicles: true,
};

export const MULTIPLAYER_OUTFIT_SWATCHES = [
  { id: 'sky', label: 'Cyan Pulse', hex: '#38bdf8' },
  { id: 'rose', label: 'Crimson Edge', hex: '#f43f5e' },
  { id: 'emerald', label: 'Harbor Emerald', hex: '#10b981' },
  { id: 'violet', label: 'Neon Violet', hex: '#a855f7' },
  { id: 'amber', label: 'Solar Amber', hex: '#f59e0b' },
] as const;

export const SHARED_WORLD_RENDEZVOUS_POINTS = [
  {
    id: 'coop_apex_plaza',
    name: 'Apex Showroom Plaza (Vice Bay)',
    x: 0,
    z: 14,
    rewardEventId: 'coop_beacon_apex_plaza',
    rewardCredits: 250,
  },
  {
    id: 'coop_marina_pier',
    name: 'Vice Bay Marina Co-Op Pier',
    x: 16,
    z: 74,
    rewardEventId: 'coop_beacon_marina_pier',
    rewardCredits: 350,
  },
  {
    id: 'coop_civic_precinct',
    name: 'Civic Justice & Precinct Courtyard',
    x: 34,
    z: -48,
    rewardEventId: 'coop_beacon_civic_courtyard',
    rewardCredits: 300,
  },
  {
    id: 'coop_airport_gate',
    name: 'International Airport Terminal Apron',
    x: -240,
    z: -165,
    rewardEventId: 'coop_beacon_airport_apron',
    rewardCredits: 400,
  },
] as const;

export const BACKEND_ARCHITECTURE_OPTIONS: BackendArchitectureOption[] = [
  {
    id: 'arch_colyseus_ws',
    name: 'Dedicated Authoritative Node.js / Colyseus WebSocket Server (Fly.io or Cloud Run)',
    recommended: true,
    netlifyCompatibility:
      '100% compatible with Netlify static SPA hosting (`vite build` -> Netlify CDN, WebSocket client connects over WSS to external server).',
    hostingRequirement:
      'Persistent container host supporting stateful WebSockets (e.g., Fly.io, Railway, or Google Cloud Run with min-instances=1).',
    complexity: 'Medium',
    estimatedMonthlyCost: '~$0–$15/mo hobby starter; ~$25–$75/mo for always-on multi-region rooms.',
    pros: [
      'True server-authoritative tick loop (15–20 Hz), vehicle lock arbitration, and anti-duplicate reward ledger.',
      'Reuses UrbanVerse existing TypeScript protocol & AuthoritativeSessionHost validation almost unchanged.',
      'Zero impact on Firebase Auth/Firestore quota—Firebase remains strictly for login and Cloud Saves.',
    ],
    tradeoffs: [
      'Requires deploying and monitoring one stateful Node.js WebSocket service outside Netlify.',
    ],
  },
  {
    id: 'arch_edge_do',
    name: 'Edge Room Actors (PartyKit / Cloudflare Durable Objects)',
    recommended: false,
    netlifyCompatibility:
      'Compatible with Netlify static frontend; browser connects via standard WebSocket client.',
    hostingRequirement:
      'Cloudflare Workers + Durable Objects or PartyKit room runtime.',
    complexity: 'Low-Medium',
    estimatedMonthlyCost: 'Free starter quota; ~$5–$30+/mo based on WebSocket duration & message volume.',
    pros: [
      'Scales per-session room automatically with low global edge latency.',
      'No idle VM management when 0 sessions are active.',
    ],
    tradeoffs: [
      'Platform-specific actor runtime lock-in; strict per-message memory limits if physics expands later.',
    ],
  },
  {
    id: 'arch_managed_sdk',
    name: 'Managed Realtime Game Backend (Photon Realtime / Nakama Cloud)',
    recommended: false,
    netlifyCompatibility:
      'Compatible via browser WebSocket/WebRTC JS SDK hosted from Netlify.',
    hostingRequirement: 'Managed cloud account & room allocation credentials.',
    complexity: 'Medium-High',
    estimatedMonthlyCost: 'Free 20 CCU tier; ~$95+/mo for production CCU plans.',
    pros: [
      'Turnkey matchmaking, NAT traversal, and regional relays out of the box.',
    ],
    tradeoffs: [
      'Higher recurring CCU licensing cost and vendor-specific room SDK adapter.',
    ],
  },
];

/**
 * Strips any accidental private user fields and normalizes public-only display identity.
 */
export function sanitizePublicIdentity(
  raw: Partial<PlayerPublicIdentity> & Record<string, unknown>,
  fallbackPlayerId: string
): PlayerPublicIdentity {
  const cleanName = String(raw.displayName || 'Vice Bay Traveler')
    .replace(/[<>]/g, '')
    .replace(/\S+@\S+\.\S+/g, 'Player')
    .trim()
    .slice(0, 24);
  const safeHex =
    typeof raw.outfitColorHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.outfitColorHex)
      ? raw.outfitColorHex
      : '#38bdf8';

  return {
    playerId: String(raw.playerId || fallbackPlayerId)
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 36) || fallbackPlayerId,
    displayName: cleanName.length > 0 ? cleanName : 'Vice Bay Traveler',
    characterId: raw.characterId === 'celeste' ? 'celeste' : 'phoenix',
    outfitColorHex: safeHex,
    badgeLabel: raw.badgeLabel === 'HOST' ? 'HOST' : 'PEER',
  };
}
