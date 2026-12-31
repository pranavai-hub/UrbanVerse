import * as THREE from 'three';
import { VehicleCategoryGroup, VehicleSilhouetteArchetype } from './vehicleAssetRegistry';
import { VEHICLE_PBR_ROUGHNESS } from '../world/pbrMaterialSystem';

export interface VehicleDashboardTelemetry {
  speedKmh: number;
  rpmRatio: number; // 0..1
  gear: number; // -1=R, 0=N, 1..8
  fuelPercent: number; // 0..100
  isElectric: boolean;
  headlightsOn: boolean;
  highBeamsOn: boolean;
  leftIndicatorOn: boolean;
  rightIndicatorOn: boolean;
  hazardOn: boolean;
  handbrakeOn: boolean;
  wipersOn: boolean;
  warningEngine: boolean;
  altitudeMeters: number;
  depthMeters: number;
  headingDeg: number;
  attachmentPercent: number;
  sirenActive: boolean;
}

export interface VehicleDashboardRig {
  group: THREE.Group;
  steeringControlPivot: THREE.Group;
  seatMat: THREE.MeshStandardMaterial;
  clusterMat: THREE.MeshStandardMaterial;
  clusterCanvas: HTMLCanvasElement | null;
  clusterTexture: THREE.CanvasTexture | null;
  cabinLightMat: THREE.MeshStandardMaterial;
  gearLeverPivot: THREE.Group;
  pedalThrottle: THREE.Mesh | null;
  pedalBrake: THREE.Mesh | null;
  lastRedrawMs: number;
  updateTelemetry: (telemetry: VehicleDashboardTelemetry, force?: boolean) => void;
  dispose: () => void;
}

export interface SeatedPostureAlignment {
  seatOffset: { x: number; y: number; z: number };
  torsoLeanRad: number;
  armReachRad: number;
  kneeBendRad: number;
  handSpreadM: number;
  isStraddleSeat: boolean;
  isCockpitEnclosed: boolean;
}

export function getSeatedPostureForArchetype(
  archetype: VehicleSilhouetteArchetype
): SeatedPostureAlignment {
  if (archetype.startsWith('bicycle_')) {
    return {
      seatOffset: { x: 0, y: 0.72, z: -0.22 },
      torsoLeanRad: archetype === 'bicycle_road' ? 0.52 : archetype === 'bicycle_city' ? 0.14 : 0.3,
      armReachRad: 0.85,
      kneeBendRad: 0.65,
      handSpreadM: 0.44,
      isStraddleSeat: true,
      isCockpitEnclosed: false,
    };
  }
  if (
    archetype === 'sport_motorcycle' ||
    archetype === 'police_moto'
  ) {
    return {
      seatOffset: { x: 0, y: 0.58, z: -0.2 },
      torsoLeanRad: 0.42,
      armReachRad: 0.72,
      kneeBendRad: 0.85,
      handSpreadM: 0.54,
      isStraddleSeat: true,
      isCockpitEnclosed: false,
    };
  }
  if (
    archetype === 'cruiser_motorcycle' ||
    archetype === 'touring_motorcycle' ||
    archetype === 'dirt_bike' ||
    archetype === 'scooter'
  ) {
    return {
      seatOffset: { x: 0, y: 0.52, z: -0.18 },
      torsoLeanRad: archetype === 'scooter' ? 0.08 : 0.16,
      armReachRad: 0.64,
      kneeBendRad: archetype === 'scooter' ? 1.1 : 0.78,
      handSpreadM: 0.6,
      isStraddleSeat: true,
      isCockpitEnclosed: false,
    };
  }
  if (archetype === 'supercar' || archetype === 'hypercar' || archetype === 'formula_racer') {
    return {
      seatOffset: { x: archetype === 'formula_racer' ? 0 : 0.42, y: 0.22, z: -0.16 },
      torsoLeanRad: -0.18,
      armReachRad: 0.72,
      kneeBendRad: 0.92,
      handSpreadM: 0.34,
      isStraddleSeat: false,
      isCockpitEnclosed: true,
    };
  }
  if (
    archetype === 'airliner_wide' ||
    archetype === 'airliner_narrow' ||
    archetype === 'business_jet' ||
    archetype === 'prop_plane' ||
    archetype === 'seaplane' ||
    archetype === 'cargo_plane' ||
    archetype === 'helicopter' ||
    archetype === 'helicopter_rescue' ||
    archetype === 'glider'
  ) {
    return {
      seatOffset: { x: 0.46, y: 0.42, z: 0.18 },
      torsoLeanRad: -0.06,
      armReachRad: 0.68,
      kneeBendRad: 0.82,
      handSpreadM: 0.4,
      isStraddleSeat: false,
      isCockpitEnclosed: true,
    };
  }
  if (archetype === 'city_bus' || archetype === 'double_decker_bus' || archetype === 'luxury_coach') {
    return {
      seatOffset: { x: 0.54, y: 0.82, z: 1.48 },
      torsoLeanRad: -0.02,
      armReachRad: 0.6,
      kneeBendRad: 1.05,
      handSpreadM: 0.44,
      isStraddleSeat: false,
      isCockpitEnclosed: true,
    };
  }
  return {
    seatOffset: { x: 0.42, y: 0.3, z: -0.12 },
    torsoLeanRad: -0.08,
    armReachRad: 0.66,
    kneeBendRad: 0.95,
    handSpreadM: 0.36,
    isStraddleSeat: false,
    isCockpitEnclosed: archetype !== 'jet_ski' && archetype !== 'atv_utv' && archetype !== 'dune_buggy',
  };
}

function drawInstrumentCluster(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  group: VehicleCategoryGroup,
  t: VehicleDashboardTelemetry
) {
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, w, h);

  // Subtle top accent border
  ctx.fillStyle = t.sirenActive ? '#ef4444' : t.isElectric ? '#06b6d4' : '#38bdf8';
  ctx.fillRect(0, 0, w, 4);

  // Indicator arrows
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = t.leftIndicatorOn || t.hazardOn ? '#22c55e' : '#1e293b';
  ctx.fillText('◀', 32, 28);
  ctx.fillStyle = t.rightIndicatorOn || t.hazardOn ? '#22c55e' : '#1e293b';
  ctx.fillText('▶', w - 32, 28);

  // Headlight / highbeam / brake / engine icons
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = t.highBeamsOn ? '#38bdf8' : t.headlightsOn ? '#22c55e' : '#334155';
  ctx.fillText(t.highBeamsOn ? 'HIGH' : 'LITE', 80, 24);
  ctx.fillStyle = t.handbrakeOn ? '#ef4444' : '#334155';
  ctx.fillText('PARK', 132, 24);
  ctx.fillStyle = t.warningEngine ? '#f59e0b' : '#334155';
  ctx.fillText('CHK', 180, 24);

  // Primary readout
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 40px monospace';
  ctx.textAlign = 'center';
  const speedText = group === 'marine'
    ? `${Math.round(Math.abs(t.speedKmh) * 0.54)}`
    : `${Math.round(Math.abs(t.speedKmh))}`;
  ctx.fillText(speedText, w * 0.5, 68);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px monospace';
  const unit = group === 'marine' ? 'KTS' : group === 'aviation' ? 'KTS IAS' : 'KM/H';
  ctx.fillText(unit, w * 0.5, 84);

  // Gear / Mode badge
  const gearLabel =
    group === 'aviation'
      ? `ALT ${Math.round(t.altitudeMeters)}M`
      : group === 'marine' && t.depthMeters > 0.5
        ? `DEP ${Math.round(t.depthMeters)}M`
        : t.gear < 0
          ? 'R'
          : t.gear === 0
            ? 'N'
            : `G${t.gear}`;
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(gearLabel, w * 0.19, 64);

  // Fuel / Battery bar
  const fuelPct = Math.max(0, Math.min(100, t.fuelPercent));
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(w * 0.72, 48, 56, 12);
  ctx.fillStyle = fuelPct < 20 ? '#ef4444' : t.isElectric ? '#22d3ee' : '#22c55e';
  ctx.fillRect(w * 0.72, 48, (56 * fuelPct) / 100, 12);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '10px monospace';
  ctx.fillText(t.isElectric ? `BAT ${Math.round(fuelPct)}%` : `FUEL ${Math.round(fuelPct)}%`, w * 0.72 + 28, 76);

  // RPM / Power bar across bottom
  const rpm = Math.max(0, Math.min(1, t.rpmRatio));
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, h - 18, w - 32, 10);
  ctx.fillStyle = rpm > 0.85 ? '#ef4444' : rpm > 0.65 ? '#f59e0b' : '#38bdf8';
  ctx.fillRect(16, h - 18, (w - 32) * rpm, 10);
}

/**
 * Builds a category-appropriate 3D interior & dashboard rig with seats, headrests,
 * seatbelts, center console, pedals, gear selector, cabin lamp, and live digital cluster.
 */
export function buildVehicleInteriorRig(params: {
  group: VehicleCategoryGroup;
  archetype: VehicleSilhouetteArchetype;
  interiorHex?: string;
  accentMat: THREE.MeshStandardMaterial;
  carbonMat: THREE.MeshStandardMaterial;
  isSoftwareGl?: boolean;
}): VehicleDashboardRig {
  const {
    group,
    archetype,
    interiorHex = '#1e293b',
    accentMat,
    carbonMat,
    isSoftwareGl = false,
  } = params;

  const root = new THREE.Group();
  root.name = `interior_${archetype}`;

  const seatMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(interiorHex),
    roughness: VEHICLE_PBR_ROUGHNESS.leather,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.52,
    metalness: 0.3,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.85,
  });
  const cabinLightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: 0.05,
    roughness: 0.3,
  });

  // Live CanvasTexture dashboard instrument cluster (browser only, safe headless fallback)
  let clusterCanvas: HTMLCanvasElement | null = null;
  let clusterTexture: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    clusterCanvas = document.createElement('canvas');
    clusterCanvas.width = 256;
    clusterCanvas.height = 112;
    const ctx = clusterCanvas.getContext('2d');
    if (ctx) {
      drawInstrumentCluster(ctx, 256, 112, group, {
        speedKmh: 0,
        rpmRatio: 0.1,
        gear: 0,
        fuelPercent: 100,
        isElectric: false,
        headlightsOn: true,
        highBeamsOn: false,
        leftIndicatorOn: false,
        rightIndicatorOn: false,
        hazardOn: false,
        handbrakeOn: true,
        wipersOn: false,
        warningEngine: false,
        altitudeMeters: 0,
        depthMeters: 0,
        headingDeg: 0,
        attachmentPercent: 0,
        sirenActive: false,
      });
    }
    clusterTexture = new THREE.CanvasTexture(clusterCanvas);
  }

  const clusterMat = new THREE.MeshStandardMaterial({
    color: clusterTexture ? 0xffffff : 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: isSoftwareGl ? 0.9 : 0.72,
    roughness: 0.18,
    ...(clusterTexture ? { map: clusterTexture, emissiveMap: clusterTexture } : {}),
  });

  const makeBucketSeat = (x: number, y: number, z: number, withBelt = true) => {
    const sg = new THREE.Group();
    sg.position.set(x, y, z);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.48), seatMat);
    const bolsterL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.44), seatMat);
    bolsterL.position.set(0.22, 0.04, 0);
    const bolsterR = bolsterL.clone();
    bolsterR.position.x = -0.22;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.09), seatMat);
    backrest.position.set(0, 0.21, -0.2);
    backrest.rotation.x = -0.18;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.08), seatMat);
    headrest.position.set(0, 0.44, -0.25);
    sg.add(cushion, bolsterL, bolsterR, backrest, headrest);
    if (withBelt) {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.015), beltMat);
      belt.position.set(0.11, 0.22, -0.14);
      belt.rotation.z = 0.22;
      belt.rotation.x = -0.18;
      sg.add(belt);
    }
    return sg;
  };

  // Front seats (+X left-hand drive in +Z forward local space)
  const isSingleSeat =
    archetype === 'formula_racer' ||
    archetype === 'excavator' ||
    archetype === 'forklift' ||
    archetype === 'glider' ||
    archetype === 'tractor';

  if (group !== 'two_wheeler') {
    if (isSingleSeat) {
      root.add(makeBucketSeat(0, 0.24, -0.12));
    } else {
      root.add(makeBucketSeat(0.42, 0.24, -0.15));
      root.add(makeBucketSeat(-0.42, 0.24, -0.15));
    }

    // Rear bench for multi-seat sedans/SUVs/taxis/emergency cars
    if (
      archetype === 'sedan' ||
      archetype === 'luxury_sedan' ||
      archetype === 'suv' ||
      archetype === 'taxi' ||
      archetype === 'police_car' ||
      archetype === 'police_suv' ||
      archetype === 'muscle_car' ||
      archetype === 'limousine'
    ) {
      const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.44), seatMat);
      rearBench.position.set(0, 0.25, -0.92);
      const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 0.1), seatMat);
      rearBack.position.set(0, 0.49, -1.12);
      rearBack.rotation.x = -0.1;
      root.add(rearBench, rearBack);
    }

    // Center console, dash cowl & infotainment screen
    const centerConsole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 1.15), trimMat);
    centerConsole.position.set(0, 0.24, 0.12);
    root.add(centerConsole);

    const dashWidth = group === 'transit_commercial' ? 1.85 : 1.44;
    const dashboard = new THREE.Mesh(new THREE.BoxGeometry(dashWidth, 0.24, 0.38), seatMat);
    dashboard.position.set(0, 0.42, 0.62);
    root.add(dashboard);

    const clusterX = isSingleSeat ? 0 : 0.42;
    const clusterPanel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.04), clusterMat);
    clusterPanel.position.set(clusterX, 0.53, 0.44);
    clusterPanel.rotation.x = -0.18;
    root.add(clusterPanel);

    const infotainment = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.03), clusterMat);
    infotainment.position.set(0, 0.51, 0.42);
    infotainment.rotation.x = -0.15;
    root.add(infotainment);

    // Cabin dome light
    const domeLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.1), cabinLightMat);
    domeLight.position.set(0, 0.74, -0.05);
    root.add(domeLight);
  }

  // Foot pedals (throttle + brake)
  let pedalThrottle: THREE.Mesh | null = null;
  let pedalBrake: THREE.Mesh | null = null;
  if (group !== 'two_wheeler' && group !== 'marine') {
    const px = isSingleSeat ? 0 : 0.42;
    pedalThrottle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), carbonMat);
    pedalThrottle.position.set(px - 0.1, 0.16, 0.64);
    pedalThrottle.rotation.x = -0.45;
    pedalBrake = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.02), trimMat);
    pedalBrake.position.set(px + 0.04, 0.17, 0.63);
    pedalBrake.rotation.x = -0.45;
    root.add(pedalThrottle, pedalBrake);
  }

  // Gear selector lever
  const gearLeverPivot = new THREE.Group();
  gearLeverPivot.name = 'gear_lever_pivot';
  gearLeverPivot.position.set(0.04, 0.34, 0.24);
  if (group !== 'two_wheeler') {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.14, 8), carbonMat);
    stalk.position.y = 0.07;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), accentMat);
    knob.position.y = 0.14;
    gearLeverPivot.add(stalk, knob);
    root.add(gearLeverPivot);
  }

  // Category-specific steering control (wheel / aviation yoke / marine helm / handlebars)
  const steeringControlPivot = new THREE.Group();
  steeringControlPivot.name = 'steering_wheel_pivot';
  if (group === 'aviation') {
    steeringControlPivot.position.set(isSingleSeat ? 0 : 0.42, 0.48, 0.36);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.03), carbonMat);
    const gripL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.032), accentMat);
    gripL.position.set(0.13, 0.04, 0);
    const gripR = gripL.clone();
    gripR.position.x = -0.13;
    steeringControlPivot.add(bar, gripL, gripR);
  } else if (group === 'marine') {
    steeringControlPivot.position.set(0.42, 0.56, 0.32);
    const helmRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 20), trimMat);
    steeringControlPivot.add(helmRing);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 6), accentMat);
      sp.rotation.z = (i * Math.PI) / 3;
      steeringControlPivot.add(sp);
    }
  } else if (group === 'two_wheeler') {
    steeringControlPivot.position.set(0, 0.72, 0.46);
    const hBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.58, 8), carbonMat);
    hBar.rotation.z = Math.PI / 2;
    const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), accentMat);
    gripL.rotation.z = Math.PI / 2;
    gripL.position.x = 0.25;
    const gripR = gripL.clone();
    gripR.position.x = -0.25;
    const compactCluster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.03), clusterMat);
    compactCluster.position.set(0, 0.06, 0.03);
    compactCluster.rotation.x = -0.35;
    steeringControlPivot.add(hBar, gripL, gripR, compactCluster);
  } else {
    steeringControlPivot.position.set(isSingleSeat ? 0 : 0.42, 0.49, 0.36);
    steeringControlPivot.rotation.x = 0.28;
    const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 10, 24), carbonMat);
    const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 0.02), accentMat);
    const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.02), accentMat);
    spokeV.position.y = -0.06;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 12), trimMat);
    hub.rotation.x = Math.PI / 2;
    steeringControlPivot.add(wheelRing, spokeH, spokeV, hub);
  }
  root.add(steeringControlPivot);

  let lastRedrawMs = 0;

  const updateTelemetry = (telemetry: VehicleDashboardTelemetry, force = false) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    // Cabin dome illumination responds when headlights are on or doors open
    cabinLightMat.emissiveIntensity = telemetry.headlightsOn ? 0.22 : 0.04;
    // Gear lever tilt & pedal depression respond smoothly to real state
    gearLeverPivot.rotation.x = telemetry.gear < 0 ? -0.22 : telemetry.gear === 0 ? 0 : 0.16;
    if (pedalThrottle) pedalThrottle.rotation.x = -0.45 + Math.min(1, telemetry.rpmRatio) * 0.28;
    if (pedalBrake) pedalBrake.rotation.x = telemetry.handbrakeOn ? -0.25 : -0.45;

    if (!clusterCanvas || !clusterTexture) return;
    if (!force && now - lastRedrawMs < 120) return;
    lastRedrawMs = now;
    const ctx = clusterCanvas.getContext('2d');
    if (ctx) {
      drawInstrumentCluster(ctx, clusterCanvas.width, clusterCanvas.height, group, telemetry);
      clusterTexture.needsUpdate = true;
    }
  };

  const dispose = () => {
    clusterTexture?.dispose();
    seatMat.dispose();
    trimMat.dispose();
    beltMat.dispose();
    cabinLightMat.dispose();
    clusterMat.dispose();
  };

  return {
    group: root,
    steeringControlPivot,
    seatMat,
    clusterMat,
    clusterCanvas,
    clusterTexture,
    cabinLightMat,
    gearLeverPivot,
    pedalThrottle,
    pedalBrake,
    lastRedrawMs,
    updateTelemetry,
    dispose,
  };
}
