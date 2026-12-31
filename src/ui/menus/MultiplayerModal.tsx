import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Car,
  CheckCircle2,
  CloudOff,
  Copy,
  Flag,
  Layers,
  Lock,
  Radio,
  RefreshCw,
  Server,
  Settings2,
  ShieldAlert,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useGameStore } from '../../stores/useGameStore';
import {
  BACKEND_ARCHITECTURE_OPTIONS,
  MULTIPLAYER_OUTFIT_SWATCHES,
  SHARED_WORLD_RENDEZVOUS_POINTS,
} from '../../game/multiplayer/MultiplayerProtocol';

type MultiplayerSubTab = 'lobby' | 'players' | 'settings' | 'backend';

export const MultiplayerModal: React.FC = () => {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const multiplayer = useGameStore((s) => s.multiplayer);
  const playerPos = useGameStore((s) => s.playerPos);
  const fastTravelTo = useGameStore((s) => s.fastTravelTo);

  const createMultiplayerSession = useGameStore((s) => s.createMultiplayerSession);
  const joinMultiplayerSession = useGameStore((s) => s.joinMultiplayerSession);
  const leaveMultiplayerSession = useGameStore((s) => s.leaveMultiplayerSession);
  const simulateMultiplayerDisconnect = useGameStore(
    (s) => s.simulateMultiplayerDisconnect
  );
  const reconnectMultiplayerSession = useGameStore((s) => s.reconnectMultiplayerSession);
  const updateMultiplayerIdentity = useGameStore((s) => s.updateMultiplayerIdentity);
  const updateMultiplayerConfig = useGameStore((s) => s.updateMultiplayerConfig);
  const claimSharedMultiplayerVehicle = useGameStore(
    (s) => s.claimSharedMultiplayerVehicle
  );
  const releaseSharedMultiplayerVehicle = useGameStore(
    (s) => s.releaseSharedMultiplayerVehicle
  );
  const claimSharedCoopReward = useGameStore((s) => s.claimSharedCoopReward);
  const sendMultiplayerWorldInteraction = useGameStore(
    (s) => s.sendMultiplayerWorldInteraction
  );

  const [subTab, setSubTab] = useState<MultiplayerSubTab>('lobby');
  const [createCode, setCreateCode] = useState('VB-2027');
  const [createTitle, setCreateTitle] = useState('Vice Bay Co-Op Prototype');
  const [joinCode, setJoinCode] = useState('VB-2027');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isConnected = multiplayer.status === 'connected_simulated';
  const isDisconnected = multiplayer.status === 'disconnected';
  const activeSessionCode = multiplayer.sessionId || createCode || 'VB-2027';

  const secondClientInviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?autostart=1&mpJoin=${encodeURIComponent(
          activeSessionCode
        )}&mpName=Celeste%20Peer&mpChar=celeste`
      : `/?autostart=1&mpJoin=${activeSessionCode}&mpName=Celeste%20Peer&mpChar=celeste`;

  const handleCopyInviteUrl = async () => {
    try {
      await navigator.clipboard.writeText(secondClientInviteUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      setCopiedUrl(true);
    }
  };

  const statusTone =
    multiplayer.status === 'connected_simulated'
      ? 'text-emerald-300 border-emerald-500/50 bg-emerald-500/10'
      : multiplayer.status === 'disconnected'
        ? 'text-rose-300 border-rose-500/50 bg-rose-500/10'
        : multiplayer.status === 'reconnecting' || multiplayer.status === 'connecting'
          ? 'text-amber-300 border-amber-500/50 bg-amber-500/10'
          : 'text-slate-200 border-slate-700 bg-slate-950';

  const statusLabel =
    multiplayer.status === 'connected_simulated'
      ? 'Connected (Local Sim)'
      : multiplayer.status === 'disconnected'
        ? 'Disconnected'
        : multiplayer.status === 'reconnecting'
          ? 'Reconnecting...'
          : multiplayer.status === 'connecting'
            ? 'Connecting...'
            : 'Single Player';

  return (
    <div
      className="w-full max-w-5xl bg-slate-900 border border-slate-700 rounded-xl p-4 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto"
      data-testid="multiplayer-modal"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 sm:gap-3 border-b border-slate-800 pb-3 sm:pb-4">
        <div className="min-w-0">
          <div className="text-[10px] sm:text-[11px] font-mono-tabular text-cyan-400 uppercase tracking-wider truncate">
            PHASE 9 ARCHITECTURE · PLAYABLE MULTIPLAYER PROTOTYPE (SIMULATED TRANSPORT)
          </div>
          <h2 className="font-display font-bold text-base sm:text-2xl text-white flex items-center gap-2 leading-tight mt-0.5">
            <Radio className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400 shrink-0" />
            <span className="truncate">Multiplayer Sessions &amp; Network Prototype</span>
          </h2>
        </div>
        <button
          type="button"
          data-testid="mp-modal-close-btn"
          onClick={() => setActiveModal('none')}
          className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-display font-bold text-slate-200 cursor-pointer shrink-0"
        >
          CLOSE
        </button>
      </div>

      {/* Explicit Simulated Prototype & Backend Gate Notice */}
      <div
        className="mt-3 px-3.5 py-2.5 rounded-lg bg-amber-950/45 border border-amber-500/45 text-xs text-amber-200 flex items-start gap-2.5"
        data-testid="mp-simulation-disclaimer"
      >
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-display font-bold text-amber-300">
            LOCAL PROTOTYPE SIMULATION ONLY (NOT INTERNET MULTIPLAYER):{' '}
          </span>
          Syncs real-time across browser tabs on this device via{' '}
          <span className="font-mono-tabular">BroadcastChannel</span> and an authoritative
          session validator. External internet WebSocket hosting remains paused pending
          your approval in the <span className="font-semibold">Backend Approval Gate</span> tab.
        </div>
      </div>

      {/* 6-Metric Status Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5 mt-3">
        <div className={`p-2 sm:p-2.5 rounded-lg border ${statusTone}`}>
          <div className="text-[9px] sm:text-[10px] font-mono-tabular uppercase opacity-80 truncate">
            Connection Status
          </div>
          <div
            className="font-display font-bold text-[11px] sm:text-xs leading-tight"
            data-testid="mp-connection-status"
          >
            {statusLabel}
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Session Code
          </div>
          <div
            className="font-mono-tabular font-bold text-xs sm:text-sm text-cyan-300 truncate"
            data-testid="mp-session-id-value"
          >
            {multiplayer.sessionId || 'NONE'}
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Player List
          </div>
          <div
            className="font-mono-tabular font-bold text-xs sm:text-sm text-emerald-300"
            data-testid="mp-player-count-value"
          >
            {isConnected ? 1 + multiplayer.remotePlayers.length : 1} /{' '}
            {multiplayer.config.maxPlayers}
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Interest Sync
          </div>
          <div className="font-mono-tabular font-bold text-[11px] sm:text-xs text-sky-300 leading-tight">
            {multiplayer.diagnostics.activeInterestPeers} Near /{' '}
            {multiplayer.diagnostics.culledDistantPeers} Culled
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Update Cadence
          </div>
          <div className="font-mono-tabular font-bold text-xs sm:text-sm text-violet-300">
            {isConnected ? `${multiplayer.diagnostics.effectiveSendHz} Hz` : '0 Hz'}
          </div>
        </div>
        <div className="p-2 sm:p-2.5 rounded-lg bg-slate-950 border border-slate-800">
          <div className="text-[9px] sm:text-[10px] font-mono-tabular text-slate-400 uppercase truncate">
            Conflicts / Dedupe
          </div>
          <div
            className="font-mono-tabular font-bold text-xs sm:text-sm text-amber-300"
            data-testid="mp-conflicts-dedupe-value"
          >
            {multiplayer.diagnostics.rejectedConflicts} /{' '}
            {multiplayer.diagnostics.duplicateRewardsBlocked}
          </div>
        </div>
      </div>

      {multiplayer.lastActionNotice && (
        <div
          className="mt-2.5 px-3 py-2 rounded-lg bg-cyan-950/50 border border-cyan-500/40 text-xs text-cyan-200"
          data-testid="mp-action-notice"
        >
          {multiplayer.lastActionNotice}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex overflow-x-auto sm:flex-wrap gap-1.5 sm:gap-2 mt-3 border-b border-slate-800 pb-2.5">
        {(
          [
            { id: 'lobby', label: 'Create / Join Session', icon: Wifi },
            {
              id: 'players',
              label: `Player List & Vehicles (${isConnected ? 1 + multiplayer.remotePlayers.length : 1})`,
              icon: Users,
            },
            { id: 'settings', label: 'Session Settings & Diagnostics', icon: Settings2 },
            { id: 'backend', label: 'Backend Approval Gate', icon: Server },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`mp-tab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                active
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CREATE / JOIN SESSION & IDENTITY */}
      {subTab === 'lobby' && (
        <div className="mt-4 space-y-4">
          {/* Public Identity Card (Privacy-Safe) */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-display font-bold text-cyan-300 uppercase">
                  Public Multiplayer Identity (No Private Firebase/Bank Data Shared)
                </div>
                <div className="text-[11px] text-slate-400">
                  Only public alias, character rig, and accent ring color are transmitted to peers.
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-mono-tabular text-emerald-300">
                ID: {multiplayer.localIdentity.playerId}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="mp-display-name-input"
                  className="block text-[11px] font-mono-tabular text-slate-400 mb-1"
                >
                  Display Name
                </label>
                <input
                  id="mp-display-name-input"
                  type="text"
                  maxLength={24}
                  data-testid="mp-identity-name-input"
                  value={multiplayer.localIdentity.displayName}
                  onChange={(e) =>
                    updateMultiplayerIdentity({ displayName: e.target.value })
                  }
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <div className="block text-[11px] font-mono-tabular text-slate-400 mb-1">
                  Synced 3D Character Model
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['phoenix', 'celeste'] as const).map((charId) => (
                    <button
                      key={charId}
                      type="button"
                      data-testid={`mp-char-${charId}`}
                      onClick={() => updateMultiplayerIdentity({ characterId: charId })}
                      className={`py-1.5 px-2.5 rounded-lg border text-xs font-display font-bold cursor-pointer ${
                        multiplayer.localIdentity.characterId === charId
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      {charId === 'phoenix' ? 'Phoenix Carter' : 'Celeste Morgan'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="block text-[11px] font-mono-tabular text-slate-400 mb-1">
                  Beacon &amp; Nameplate Color
                </div>
                <div className="flex items-center gap-2 pt-0.5">
                  {MULTIPLAYER_OUTFIT_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      title={sw.label}
                      aria-label={`Select color ${sw.label}`}
                      onClick={() =>
                        updateMultiplayerIdentity({ outfitColorHex: sw.hex })
                      }
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                        multiplayer.localIdentity.outfitColorHex === sw.hex
                          ? 'border-white scale-110'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Create & Join Forms */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Create Session */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
                <Layers className="w-4 h-4 text-cyan-400" />
                Create Prototype Session (Host)
              </div>
              <div className="space-y-2">
                <input
                  type="text"
                  value={createCode}
                  data-testid="mp-create-code-input"
                  onChange={(e) => setCreateCode(e.target.value.toUpperCase())}
                  placeholder="Room Code (e.g. VB-2027)"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-tabular text-white"
                />
                <input
                  type="text"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  placeholder="Session Name"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <button
                type="button"
                data-testid="mp-create-session-btn"
                onClick={() => void createMultiplayerSession(createCode, createTitle)}
                className="w-full py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Create Session ({createCode || 'VB-2027'})
              </button>
            </div>

            {/* Join Session */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
                <UserPlus className="w-4 h-4 text-emerald-400" />
                Join Existing Prototype Session (Peer)
              </div>
              <input
                type="text"
                value={joinCode}
                data-testid="mp-join-code-input"
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter Room Code (e.g. VB-2027)"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-tabular text-white"
              />
              <button
                type="button"
                data-testid="mp-join-session-btn"
                onClick={() => void joinMultiplayerSession(joinCode)}
                className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Join Session ({joinCode || 'VB-2027'})
              </button>
              <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sky-300">
                    Test Two Independent Browser Clients:
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyInviteUrl()}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-white cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedUrl ? 'Copied!' : 'Copy Peer URL'}
                  </button>
                </div>
                <div className="font-mono-tabular text-[10px] text-slate-400 break-all">
                  {secondClientInviteUrl}
                </div>
              </div>
            </div>
          </div>

          {/* Connection Lifecycle Controls */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              <span className="font-display font-bold text-white">Session Control: </span>
              {isConnected
                ? `Active in ${multiplayer.sessionId} (${multiplayer.role === 'host_local_sim' ? 'Simulated Host' : 'Connected Peer'})`
                : isDisconnected
                  ? `Connection paused on ${multiplayer.sessionId} — reconnect to restore full snapshot.`
                  : 'Currently running in offline Single-Player mode (100% preserved).'}
            </div>
            <div className="flex flex-wrap gap-2">
              {isConnected && (
                <button
                  type="button"
                  data-testid="mp-simulate-drop-btn"
                  onClick={() => simulateMultiplayerDisconnect()}
                  className="px-3 py-1.5 rounded-lg bg-amber-600/25 hover:bg-amber-600/40 border border-amber-500/50 text-xs font-display font-bold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <WifiOff className="w-3.5 h-3.5" />
                  Simulate Disconnect
                </button>
              )}
              {isDisconnected && (
                <button
                  type="button"
                  data-testid="mp-reconnect-btn"
                  onClick={() => void reconnectMultiplayerSession()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-display font-bold text-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reconnect &amp; Reconcile
                </button>
              )}
              {(isConnected || isDisconnected) && (
                <button
                  type="button"
                  data-testid="mp-leave-session-btn"
                  onClick={() => leaveMultiplayerSession()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/50 text-xs font-display font-bold text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CloudOff className="w-3.5 h-3.5" />
                  Leave to Single Player
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLAYER LIST, SHARED VEHICLES & RENDEZVOUS INTERACTIONS */}
      {subTab === 'players' && (
        <div className="mt-4 space-y-4">
          {/* Active Player List */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="text-xs font-display font-bold text-cyan-300 uppercase">
              Session Player List ({isConnected ? 1 + multiplayer.remotePlayers.length : 1} Active)
            </div>

            {/* Local Player Row */}
            <div className="p-2.5 rounded-lg bg-slate-900 border border-cyan-500/40 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: multiplayer.localIdentity.outfitColorHex }}
                />
                <div>
                  <span className="font-display font-bold text-white">
                    {multiplayer.localIdentity.displayName} (You)
                  </span>
                  <span className="ml-2 px-1.5 py-0.5 rounded bg-cyan-500/20 text-[10px] font-mono-tabular text-cyan-300">
                    {multiplayer.localIdentity.badgeLabel}
                  </span>
                </div>
              </div>
              <div className="font-mono-tabular text-[11px] text-slate-300">
                Model: {multiplayer.localIdentity.characterId} · Pos: (
                {Math.round(playerPos.x)}, {Math.round(playerPos.z)})
              </div>
            </div>

            {/* Remote Peers */}
            {multiplayer.remotePlayers.length === 0 ? (
              <div
                className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-400"
                data-testid="mp-empty-peers-notice"
              >
                No remote peers in this session yet. Open a second browser tab with the Peer
                Invite URL (or join the same code {activeSessionCode}) to see live avatar &amp;
                vehicle synchronization.
              </div>
            ) : (
              <div className="space-y-2" data-testid="mp-remote-player-list">
                {multiplayer.remotePlayers.map((peer) => (
                  <div
                    key={peer.identity.playerId}
                    data-testid={`mp-peer-row-${peer.identity.playerId}`}
                    className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: peer.identity.outfitColorHex }}
                      />
                      <div>
                        <span className="font-display font-bold text-white">
                          {peer.identity.displayName}
                        </span>
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono-tabular text-slate-300">
                          {peer.identity.badgeLabel}
                        </span>
                        <span
                          className={`ml-2 px-1.5 py-0.5 rounded text-[10px] font-mono-tabular ${
                            peer.withinInterestRadius
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {peer.withinInterestRadius ? 'ACTIVE 3D SYNC' : 'INTEREST CULLED'}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[11px] text-slate-300">
                      <span>{peer.distanceToLocalMeters}m away</span>
                      <span>Anim: {peer.transform.animState}</span>
                      <button
                        type="button"
                        onClick={() =>
                          sendMultiplayerWorldInteraction(
                            `Near ${peer.identity.displayName}`,
                            'Proximity Wave'
                          )
                        }
                        className="px-2 py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-display font-bold text-sky-200 cursor-pointer"
                      >
                        Wave Ping
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Shared Vehicles & Authoritative Lock Arbitration */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="text-xs font-display font-bold text-amber-300 uppercase flex items-center gap-1.5">
              <Car className="w-4 h-4" />
              Shared Session Vehicles (Authoritative Lock &amp; Conflict Resolution)
            </div>
            {multiplayer.sharedVehicles.length === 0 ? (
              <div className="text-xs text-slate-400">
                Create or join a prototype session to inspect shared vehicle ownership and seat
                locks.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {multiplayer.sharedVehicles.map((veh) => {
                  const heldByMe =
                    veh.driverPlayerId === multiplayer.localIdentity.playerId;
                  const heldByOther = Boolean(veh.driverPlayerId && !heldByMe);
                  return (
                    <div
                      key={veh.vehicleInstanceId}
                      data-testid={`mp-shared-veh-${veh.vehicleInstanceId}`}
                      className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-display font-bold text-white">{veh.name}</div>
                        <span className="font-mono-tabular text-[10px] text-slate-400">
                          Rev #{veh.revision}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-slate-300">
                        Driver:{' '}
                        {heldByMe ? (
                          <span className="text-emerald-300 font-bold">YOU</span>
                        ) : heldByOther ? (
                          <span className="text-rose-300 font-bold">
                            {veh.driverPlayerId}
                          </span>
                        ) : (
                          <span className="text-sky-300">Available</span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono-tabular text-slate-400">
                        Pos: ({Math.round(veh.x)}, {Math.round(veh.z)})
                      </div>
                      {heldByMe ? (
                        <button
                          type="button"
                          data-testid={`mp-release-veh-${veh.vehicleInstanceId}`}
                          onClick={() =>
                            releaseSharedMultiplayerVehicle(veh.vehicleInstanceId)
                          }
                          className="w-full py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
                        >
                          Release Driver Lock
                        </button>
                      ) : (
                        <button
                          type="button"
                          data-testid={`mp-claim-veh-${veh.vehicleInstanceId}`}
                          onClick={() =>
                            claimSharedMultiplayerVehicle(veh.vehicleInstanceId)
                          }
                          className={`w-full py-1.5 rounded font-display font-bold text-xs cursor-pointer flex items-center justify-center gap-1 ${
                            heldByOther
                              ? 'bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/50 text-rose-200'
                              : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                          }`}
                        >
                          {heldByOther && <Lock className="w-3 h-3" />}
                          {heldByOther ? 'Test Conflict Claim' : 'Claim Driver Lock'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Shared World Locations & Duplicate-Reward Guard */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
            <div className="text-xs font-display font-bold text-emerald-300 uppercase flex items-center gap-1.5">
              <Flag className="w-4 h-4" />
              Shared World Rendezvous Beacons (Server-Authoritative Anti-Duplicate Rewards)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SHARED_WORLD_RENDEZVOUS_POINTS.map((pt) => (
                <div
                  key={pt.id}
                  className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-display font-bold text-white truncate">{pt.name}</div>
                    <div className="text-[10px] font-mono-tabular text-slate-400">
                      Coords: ({pt.x}, {pt.z}) · Bonus: +${pt.rewardCredits}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => fastTravelTo(pt.x, pt.z, false)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-display font-bold text-slate-200 cursor-pointer"
                    >
                      Travel
                    </button>
                    <button
                      type="button"
                      disabled={!isConnected}
                      data-testid={`mp-claim-beacon-${pt.id}`}
                      onClick={() =>
                        claimSharedCoopReward(pt.rewardEventId, pt.rewardCredits, pt.name)
                      }
                      className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-[10px] font-display font-bold text-slate-950 cursor-pointer"
                    >
                      Check In
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SESSION SETTINGS & NETWORK DIAGNOSTICS */}
      {subTab === 'settings' && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="text-xs font-display font-bold text-cyan-300 uppercase">
                Session Synchronization &amp; Interest Settings
              </div>

              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="text-slate-300 mb-1">
                    Network Update Rate (Decoupled from 60 FPS Rendering):{' '}
                    <span className="font-mono-tabular text-cyan-300 font-bold">
                      {multiplayer.config.updateHz} Hz
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {([5, 10, 15, 20] as const).map((hz) => (
                      <button
                        key={hz}
                        type="button"
                        onClick={() => updateMultiplayerConfig({ updateHz: hz })}
                        className={`px-2.5 py-1 rounded font-mono-tabular text-xs cursor-pointer ${
                          multiplayer.config.updateHz === hz
                            ? 'bg-cyan-500 text-slate-950 font-bold'
                            : 'bg-slate-900 border border-slate-700 text-slate-300'
                        }`}
                      >
                        {hz} Hz
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-slate-300 mb-1">
                    Interest Management Radius:{' '}
                    <span className="font-mono-tabular text-emerald-300 font-bold">
                      {multiplayer.config.interestRadiusMeters}m
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {[150, 350, 600].map((radius) => (
                      <button
                        key={radius}
                        type="button"
                        data-testid={`mp-interest-${radius}`}
                        onClick={() =>
                          updateMultiplayerConfig({ interestRadiusMeters: radius })
                        }
                        className={`px-2.5 py-1 rounded font-mono-tabular text-xs cursor-pointer ${
                          multiplayer.config.interestRadiusMeters === radius
                            ? 'bg-emerald-500 text-slate-950 font-bold'
                            : 'bg-slate-900 border border-slate-700 text-slate-300'
                        }`}
                      >
                        {radius}m
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-slate-300 mb-1">
                    Simulated Latency:{' '}
                    <span className="font-mono-tabular text-amber-300 font-bold">
                      {multiplayer.config.simulatedLatencyMs} ms
                    </span>
                  </div>
                  <div className="flex gap-1.5">
                    {[0, 35, 120, 250].map((ms) => (
                      <button
                        key={ms}
                        type="button"
                        onClick={() =>
                          updateMultiplayerConfig({ simulatedLatencyMs: ms })
                        }
                        className={`px-2.5 py-1 rounded font-mono-tabular text-xs cursor-pointer ${
                          multiplayer.config.simulatedLatencyMs === ms
                            ? 'bg-amber-500 text-slate-950 font-bold'
                            : 'bg-slate-900 border border-slate-700 text-slate-300'
                        }`}
                      >
                        {ms} ms
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-300">Smooth Motion Interpolation</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateMultiplayerConfig({
                        interpolationEnabled: !multiplayer.config.interpolationEnabled,
                      })
                    }
                    className={`px-3 py-1 rounded text-xs font-display font-bold cursor-pointer ${
                      multiplayer.config.interpolationEnabled
                        ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {multiplayer.config.interpolationEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="text-xs font-display font-bold text-violet-300 uppercase flex items-center gap-1.5">
                <Activity className="w-4 h-4" />
                Prototype Network Diagnostics
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono-tabular">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Transport Mode</div>
                  <div className="text-cyan-300 font-bold truncate">
                    {multiplayer.diagnostics.transportMode}
                  </div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Real Internet Ready</div>
                  <div className="text-amber-300 font-bold">NO (Simulated Prototype)</div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Packets Sent / Recv</div>
                  <div className="text-white font-bold">
                    {multiplayer.diagnostics.packetsSent} /{' '}
                    {multiplayer.diagnostics.packetsReceived}
                  </div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Dropped (Simulated)</div>
                  <div className="text-slate-200 font-bold">
                    {multiplayer.diagnostics.packetsDroppedSimulated}
                  </div>
                </div>
              </div>

              <div className="text-[11px] font-display font-bold text-slate-300 pt-1">
                Recent Authoritative Event Log
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                {multiplayer.recentEvents.length === 0 ? (
                  <div className="text-[11px] text-slate-500">No session events recorded yet.</div>
                ) : (
                  multiplayer.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-1.5 rounded bg-slate-900 border border-slate-800 text-[11px] text-slate-300"
                    >
                      <span className="font-mono-tabular text-slate-500 mr-1.5">
                        [{ev.timestampLabel}]
                      </span>
                      {ev.message}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BACKEND APPROVAL GATE */}
      {subTab === 'backend' && (
        <div className="mt-4 space-y-3.5">
          <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-display font-bold text-rose-300">
                External Multiplayer Backend Paused — Approval Gate Active
              </div>
              <div className="mt-0.5 leading-relaxed">
                Per Phase 9 instructions, no external server accounts, paid services, or network
                credentials have been configured. Netlify hosts static assets cleanly, while
                real-time multi-device multiplayer requires approving one dedicated WebSocket
                architecture below. Firebase remains strictly dedicated to Authentication and
                Cloud Save snapshots.
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {BACKEND_ARCHITECTURE_OPTIONS.map((opt) => (
              <div
                key={opt.id}
                className={`p-4 rounded-xl bg-slate-950 border space-y-2 ${
                  opt.recommended ? 'border-cyan-500/60' : 'border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-white flex items-center gap-2">
                    <Server className="w-4 h-4 text-cyan-400 shrink-0" />
                    {opt.name}
                  </h3>
                  {opt.recommended && (
                    <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-[10px] font-display font-bold text-cyan-200 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      RECOMMENDED
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block">Complexity</span>
                    <span className="text-white font-semibold">{opt.complexity}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800 sm:col-span-2">
                    <span className="text-slate-400 block">Estimated Monthly Cost</span>
                    <span className="text-amber-300 font-semibold">
                      {opt.estimatedMonthlyCost}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-300">
                  <span className="text-sky-300 font-semibold">Netlify Compatibility: </span>
                  {opt.netlifyCompatibility}
                </div>
                <div className="text-[11px] text-slate-300">
                  <span className="text-emerald-300 font-semibold">Hosting Requirement: </span>
                  {opt.hostingRequirement}
                </div>
                <ul className="text-[11px] text-slate-300 list-disc pl-4 space-y-0.5">
                  {opt.pros.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                  {opt.tradeoffs.map((t, idx) => (
                    <li key={`t-${idx}`} className="text-slate-400">
                      Trade-off: {t}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
