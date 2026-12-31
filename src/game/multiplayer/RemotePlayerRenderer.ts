import * as THREE from 'three';
import {
  ArticulatedCharacterRig,
  animateCharacterRig,
  createCharacterRig,
} from '../characters/characterModels';
import { createCivilianTrafficCar } from '../vehicles/vehicleModel';
import {
  MultiplayerConnectionStatus,
  PlayerPublicIdentity,
  RemotePlayerSnapshot,
  SharedVehicleNetworkState,
} from './MultiplayerProtocol';

interface RemotePeerEntry {
  rig: ArticulatedCharacterRig;
  characterId: 'phoenix' | 'celeste';
  outfitColorHex: string;
  displayName: string;
  badgeLabel: string;
  nameSprite: THREE.Sprite;
  nameTexture: THREE.CanvasTexture;
}

interface SharedVehicleEntry {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  heading: number;
}

function createNameplateTexture(
  displayName: string,
  badgeLabel: string,
  accentHex: string
): THREE.CanvasTexture {
  if (typeof document === 'undefined') {
    return new THREE.CanvasTexture(new Uint8Array(4) as unknown as HTMLCanvasElement);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = 'rgba(7, 11, 24, 0.88)';
    ctx.beginPath();
    ctx.roundRect(16, 20, 480, 88, 22);
    ctx.fill();

    ctx.strokeStyle = accentHex || '#38bdf8';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = accentHex || '#38bdf8';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel === 'HOST' ? 'HOST (SIM)' : 'PLAYER (SIM)', 256, 46);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(displayName.slice(0, 22), 256, 82);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Manages Three.js 3D avatars, nameplates, and shared vehicle meshes for nearby remote peers.
 * Respects interest-management culling and disables completely in single-player mode.
 */
export class RemotePlayerRenderer {
  private group = new THREE.Group();
  private peerEntries = new Map<string, RemotePeerEntry>();
  private vehicleEntries = new Map<string, SharedVehicleEntry>();

  constructor(scene: THREE.Scene) {
    this.group.name = 'multiplayer_remote_entities';
    this.group.visible = false;
    scene.add(this.group);
  }

  private createOrUpdateEntry(identity: PlayerPublicIdentity): RemotePeerEntry {
    const existing = this.peerEntries.get(identity.playerId);
    if (
      existing &&
      existing.characterId === identity.characterId &&
      existing.displayName === identity.displayName &&
      existing.outfitColorHex === identity.outfitColorHex &&
      existing.badgeLabel === identity.badgeLabel
    ) {
      return existing;
    }

    if (existing) {
      this.group.remove(existing.rig.root);
      this.group.remove(existing.nameSprite);
      existing.rig.dispose();
      existing.nameTexture.dispose();
    }

    const rig = createCharacterRig(identity.characterId);
    const ringMat = rig.markerRing.material as THREE.MeshBasicMaterial;
    ringMat.color.set(identity.outfitColorHex || '#38bdf8');
    rig.markerRing.visible = true;
    this.group.add(rig.root);

    const nameTexture = createNameplateTexture(
      identity.displayName,
      identity.badgeLabel,
      identity.outfitColorHex
    );
    const spriteMat = new THREE.SpriteMaterial({
      map: nameTexture,
      transparent: true,
      depthTest: true,
    });
    const nameSprite = new THREE.Sprite(spriteMat);
    nameSprite.scale.set(2.4, 0.6, 1);
    this.group.add(nameSprite);

    const entry: RemotePeerEntry = {
      rig,
      characterId: identity.characterId,
      outfitColorHex: identity.outfitColorHex,
      displayName: identity.displayName,
      badgeLabel: identity.badgeLabel,
      nameSprite,
      nameTexture,
    };
    this.peerEntries.set(identity.playerId, entry);
    return entry;
  }

  public update(
    dt: number,
    elapsed: number,
    status: MultiplayerConnectionStatus,
    remotePeers: RemotePlayerSnapshot[],
    sharedVehicles: SharedVehicleNetworkState[],
    localClaimedVehicleId: string | null,
    localInVehicle: boolean
  ): void {
    const active = status === 'connected_simulated';
    this.group.visible = active;
    if (!active) return;

    const seenPeerIds = new Set<string>();
    for (const peer of remotePeers) {
      seenPeerIds.add(peer.identity.playerId);
      const entry = this.createOrUpdateEntry(peer.identity);

      // Cull peers outside interest-management radius or disconnected
      if (!peer.withinInterestRadius || !peer.connected) {
        entry.rig.root.visible = false;
        entry.nameSprite.visible = false;
        continue;
      }

      const isDriving = peer.transform.animState === 'driving';
      entry.rig.root.visible = !isDriving;
      entry.nameSprite.visible = true;

      if (!isDriving) {
        entry.rig.root.position.set(
          peer.interpolatedPos.x,
          peer.interpolatedPos.y,
          peer.interpolatedPos.z
        );
        entry.rig.root.rotation.y = peer.interpolatedHeading;
        animateCharacterRig(
          entry.rig,
          peer.transform.speedMs,
          peer.transform.grounded,
          elapsed,
          dt,
          true,
          peer.transform.isSeated
        );
        entry.nameSprite.position.set(
          peer.interpolatedPos.x,
          peer.interpolatedPos.y + 2.32,
          peer.interpolatedPos.z
        );
      } else {
        entry.nameSprite.position.set(
          peer.interpolatedPos.x,
          peer.interpolatedPos.y + 2.45,
          peer.interpolatedPos.z
        );
      }
    }

    for (const [peerId, entry] of this.peerEntries.entries()) {
      if (!seenPeerIds.has(peerId)) {
        this.group.remove(entry.rig.root);
        this.group.remove(entry.nameSprite);
        entry.rig.dispose();
        entry.nameTexture.dispose();
        this.peerEntries.delete(peerId);
      }
    }

    // Shared vehicles in the prototype lobby
    const seenVehIds = new Set<string>();
    const blend = Math.min(1, dt * 11);
    for (const veh of sharedVehicles) {
      seenVehIds.add(veh.vehicleInstanceId);
      let vEntry = this.vehicleEntries.get(veh.vehicleInstanceId);
      if (!vEntry) {
        const variant =
          veh.specId.includes('suv')
            ? 'suv'
            : veh.specId.includes('boat') || veh.specId.includes('marina')
              ? 'van'
              : 'sedan';
        const colorHex =
          veh.specId.includes('suv')
            ? 0x0284c7
            : veh.specId.includes('marina')
              ? 0x10b981
              : 0xf43f5e;
        const mesh = createCivilianTrafficCar(colorHex, variant);
        this.group.add(mesh);
        vEntry = {
          mesh,
          x: veh.x,
          y: veh.y,
          z: veh.z,
          heading: veh.heading,
        };
        this.vehicleEntries.set(veh.vehicleInstanceId, vEntry);
      }

      const hiddenBecauseLocalDrives =
        localInVehicle && localClaimedVehicleId === veh.vehicleInstanceId;
      vEntry.mesh.visible = !hiddenBecauseLocalDrives;
      if (!hiddenBecauseLocalDrives) {
        vEntry.x += (veh.x - vEntry.x) * blend;
        vEntry.y += (veh.y - vEntry.y) * blend;
        vEntry.z += (veh.z - vEntry.z) * blend;
        let diff = veh.heading - vEntry.heading;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        vEntry.heading += diff * blend;

        vEntry.mesh.position.set(vEntry.x, vEntry.y, vEntry.z);
        vEntry.mesh.rotation.y = vEntry.heading;
      }
    }

    for (const [vehId, vEntry] of this.vehicleEntries.entries()) {
      if (!seenVehIds.has(vehId)) {
        this.group.remove(vEntry.mesh);
        this.vehicleEntries.delete(vehId);
      }
    }
  }

  public dispose(): void {
    for (const entry of this.peerEntries.values()) {
      this.group.remove(entry.rig.root);
      this.group.remove(entry.nameSprite);
      entry.rig.dispose();
      entry.nameTexture.dispose();
    }
    this.peerEntries.clear();
    for (const vEntry of this.vehicleEntries.values()) {
      this.group.remove(vEntry.mesh);
    }
    this.vehicleEntries.clear();
  }
}
