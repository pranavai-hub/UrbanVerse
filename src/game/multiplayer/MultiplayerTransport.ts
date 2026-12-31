import {
  MultiplayerTransportMode,
  MultiplayerWireMessage,
} from './MultiplayerProtocol';

export interface IMultiplayerTransport {
  readonly transportMode: MultiplayerTransportMode;
  readonly isSimulated: boolean;
  connect(sessionId: string, playerId: string): Promise<void>;
  disconnect(): void;
  send(message: MultiplayerWireMessage): void;
  subscribe(listener: (msg: MultiplayerWireMessage) => void): () => void;
  setNetworkConditions(latencyMs: number, packetLossPct: number): void;
  getSimulatedDroppedCount(): number;
}

type BusListener = (msg: MultiplayerWireMessage) => void;

/**
 * In-memory synchronous/latency-emulated message bus enabling independent client instances
 * inside Node.js tests or within the same page to communicate cleanly through IMultiplayerTransport.
 */
class LocalMemoryBus {
  private channels = new Map<string, Set<BusListener>>();

  subscribe(sessionId: string, listener: BusListener): () => void {
    let set = this.channels.get(sessionId);
    if (!set) {
      set = new Set();
      this.channels.set(sessionId, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
      if (set && set.size === 0) {
        this.channels.delete(sessionId);
      }
    };
  }

  publish(sessionId: string, msg: MultiplayerWireMessage): void {
    const set = this.channels.get(sessionId);
    if (!set) return;
    for (const listener of set) {
      listener(msg);
    }
  }
}

export const sharedLocalMemoryBus = new LocalMemoryBus();

/**
 * Prototype Local Multiplayer Transport:
 * - Bridges across independent browser tabs/windows in the same origin via BroadcastChannel
 *   (so two real browser tabs running UrbanVerse interact in real time).
 * - Bridges within the same JS runtime (Node unit tests & single-context harnesses) via LocalMemoryBus.
 * - Strictly labeled as PROTOTYPE / SIMULATED networking (no external WebSocket server).
 */
export class SimulatedBroadcastTransport implements IMultiplayerTransport {
  public readonly transportMode: MultiplayerTransportMode;
  public readonly isSimulated = true;

  private sessionId: string | null = null;
  private playerId: string | null = null;
  private listeners = new Set<BusListener>();
  private broadcastChannel: BroadcastChannel | null = null;
  private unsubMemoryBus: (() => void) | null = null;
  private simulatedLatencyMs = 0;
  private simulatedPacketLossPct = 0;
  private droppedCount = 0;
  private pendingTimers = new Set<ReturnType<typeof setTimeout>>();

  constructor(
    mode: 'simulated_broadcast' | 'local_loopback' = 'simulated_broadcast',
    initialLatencyMs = 0,
    initialPacketLossPct = 0
  ) {
    this.transportMode = mode;
    this.simulatedLatencyMs = Math.max(0, initialLatencyMs);
    this.simulatedPacketLossPct = Math.max(0, Math.min(95, initialPacketLossPct));
  }

  public setNetworkConditions(latencyMs: number, packetLossPct: number): void {
    this.simulatedLatencyMs = Math.max(0, Math.min(2000, latencyMs));
    this.simulatedPacketLossPct = Math.max(0, Math.min(95, packetLossPct));
  }

  public getSimulatedDroppedCount(): number {
    return this.droppedCount;
  }

  public async connect(sessionId: string, playerId: string): Promise<void> {
    this.disconnect();
    this.sessionId = sessionId;
    this.playerId = playerId;

    this.unsubMemoryBus = sharedLocalMemoryBus.subscribe(sessionId, (msg) => {
      if (msg.senderId === this.playerId) return;
      this.deliverWithConditions(msg);
    });

    if (
      this.transportMode === 'simulated_broadcast' &&
      typeof BroadcastChannel !== 'undefined'
    ) {
      this.broadcastChannel = new BroadcastChannel(`urbanverse_mp_${sessionId}`);
      this.broadcastChannel.onmessage = (evt: MessageEvent<MultiplayerWireMessage>) => {
        const msg = evt.data;
        if (!msg || msg.sessionId !== this.sessionId) return;
        if (msg.senderId === this.playerId) return;
        this.deliverWithConditions(msg);
      };
    }
  }

  private deliverWithConditions(msg: MultiplayerWireMessage): void {
    // Never simulate packet drops on explicit lifecycle join/leave/snapshot/result control packets
    const isCriticalLifecycle =
      msg.type === 'player:join' ||
      msg.type === 'player:leave' ||
      msg.type === 'player:reconnect' ||
      msg.type === 'session:snapshot' ||
      msg.type === 'session:request_snapshot' ||
      msg.type === 'action:result';

    if (
      !isCriticalLifecycle &&
      this.simulatedPacketLossPct > 0 &&
      Math.random() * 100 < this.simulatedPacketLossPct
    ) {
      this.droppedCount += 1;
      return;
    }

    if (this.simulatedLatencyMs <= 0) {
      for (const listener of this.listeners) {
        listener(msg);
      }
      return;
    }

    const timer = setTimeout(() => {
      this.pendingTimers.delete(timer);
      for (const listener of this.listeners) {
        listener(msg);
      }
    }, this.simulatedLatencyMs);
    this.pendingTimers.add(timer);
  }

  public send(message: MultiplayerWireMessage): void {
    if (!this.sessionId || message.sessionId !== this.sessionId) return;

    // Publish to local memory bus (other in-process clients, e.g. unit tests)
    sharedLocalMemoryBus.publish(this.sessionId, message);

    // Publish across browser tabs/windows in same origin
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(message);
      } catch {
        // ignore channel closed errors
      }
    }
  }

  public subscribe(listener: BusListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public disconnect(): void {
    for (const t of this.pendingTimers) {
      clearTimeout(t);
    }
    this.pendingTimers.clear();

    if (this.unsubMemoryBus) {
      this.unsubMemoryBus();
      this.unsubMemoryBus = null;
    }
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.close();
      } catch {
        // ignore
      }
      this.broadcastChannel = null;
    }
    this.sessionId = null;
  }
}

/**
 * Transport factory cleanly separating protocol from network implementation.
 * External WebSocket transport remains gated behind user/backend approval.
 */
export function createMultiplayerTransport(
  mode: 'simulated_broadcast' | 'local_loopback' = 'simulated_broadcast',
  latencyMs = 0,
  packetLossPct = 0
): IMultiplayerTransport {
  return new SimulatedBroadcastTransport(mode, latencyMs, packetLossPct);
}
