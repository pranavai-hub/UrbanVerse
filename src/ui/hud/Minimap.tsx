import React, { useEffect, useRef } from 'react';
import { useGameStore } from '../../stores/useGameStore';
import {
  VICE_BAY_BUILDINGS,
  ALL_METROVALE_BUILDINGS,
  ALL_SUNRIDGE_BUILDINGS,
  ALL_IRONRIDGE_BUILDINGS,
  ALL_PARADISE_BUILDINGS,
  ALL_EVERGREEN_BUILDINGS,
  ALL_FROSTPEAK_BUILDINGS,
  ALL_ZENITH_BUILDINGS,
  ALL_RIVERVIEW_BUILDINGS,
  ALL_AIRPORT_BUILDINGS,
  ALL_WESTRIDGE_BUILDINGS,
  ALL_OCEANVIEW_BUILDINGS,
  ALL_SILVER_SANDS_BUILDINGS,
  ALL_DREAMLAND_BUILDINGS,
  ALL_GREENFIELD_BUILDINGS,
  ALL_PORT_ROYALE_BUILDINGS,
  ALL_EASTERN_FRONTIER_BUILDINGS,
} from '../../game/world/cities/worldData';
import { VICE_BAY_BUS_STOPS } from '../../game/world/viceBayInteractions';
import { METROVALE_BUS_STOPS } from '../../game/world/metrovaleCity';
import { SUNRIDGE_BUS_STOPS } from '../../game/world/sunridgeHills';
import { IRONRIDGE_BUS_STOPS } from '../../game/world/ironridgeIndustrial';
import { PARADISE_BUS_STOPS } from '../../game/world/paradiseBeach';
import { EVERGREEN_BUS_STOPS } from '../../game/world/evergreenForest';
import { FROSTPEAK_BUS_STOPS } from '../../game/world/frostpeakMountains';
import { ZENITH_BUS_STOPS } from '../../game/world/zenithLake';
import { RIVERVIEW_BUS_STOPS } from '../../game/world/riverviewTown';
import { AIRPORT_BUS_STOPS } from '../../game/world/urbanverseAirport';
import { WESTRIDGE_BUS_STOPS } from '../../game/world/westridgeCliffs';
import { OCEANVIEW_BUS_STOPS } from '../../game/world/oceanviewBay';
import { SILVER_SANDS_BUS_STOPS } from '../../game/world/silverSandsBeach';
import { DREAMLAND_BUS_STOPS, DREAMLAND_WATER_ZONES } from '../../game/world/dreamlandEntertainment';
import {
  GREENFIELD_BUS_STOPS,
  GREENFIELD_FARM_FIELDS,
  GREENFIELD_WATER_ZONES,
} from '../../game/world/greenfieldFarms';
import { PORT_ROYALE_BUS_STOPS, PORT_ROYALE_WATER_ZONES } from '../../game/world/portRoyaleHarbor';
import {
  EASTERN_FRONTIER_BUS_STOPS,
  EASTERN_FRONTIER_ROAD_CORRIDORS,
  EASTERN_FRONTIER_WATER_ZONES,
} from '../../game/world/easternFrontier';
import { INITIAL_MISSIONS } from '../../game/missions/missionDefinitions';
import {
  ISLAND_RAILWAY_LINES,
  sampleBiomeAndHeight,
  sampleWaterBodyAt,
} from '../../game/world/islandGeography';
import { ISLAND_HIGHWAY_SEGMENTS } from '../../game/navigation/GPSManager';
import { getRoadCategorySpec } from '../../game/navigation/roadNetworkAudit';

export const Minimap: React.FC = () => {
  const playerPos = useGameStore((s) => s.playerPos);
  const playerHeading = useGameStore((s) => s.playerHeading);
  const celestePos = useGameStore((s) => s.celestePos);
  const vehiclePos = useGameStore((s) => s.vehiclePos);
  const inVehicle = useGameStore((s) => s.inVehicle);
  const activeMissionId = useGameStore((s) => s.activeMissionId);
  const activeStepIndex = useGameStore((s) => s.activeStepIndex);
  const activeMissionAccepted = useGameStore((s) => s.activeMissionAccepted);
  const campaignSession = useGameStore((s) => s.campaign.activeSession);
  const gpsRoute = useGameStore((s) => s.gpsRoute);
  const gpsDestination = useGameStore((s) => s.gpsDestination);
  const minimapMode = useGameStore((s) => s.minimapMode);
  const policeBlips = useGameStore((s) => s.policeBlips);
  const wantedLevel = useGameStore((s) => s.wantedLevel);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const terrainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastDrawStateRef = useRef<{ qx: number; qz: number; mode: string; qh: number }>({
    qx: 999999,
    qz: 999999,
    mode: '',
    qh: 9999,
  });

  const mission =
    INITIAL_MISSIONS.find((m) => m.id === activeMissionId) || INITIAL_MISSIONS[0];
  const step = mission.steps[activeStepIndex] || mission.steps[0];

  // Radar view covers ~340 m diameter around player on true world terrain
  const scale = 0.36;
  const headingRad = minimapMode === 'player_heading' ? -playerHeading : 0;
  const cosH = Math.cos(headingRad);
  const sinH = Math.sin(headingRad);

  const toSvg = (wx: number, wz: number) => {
    const dx = wx - playerPos.x;
    const dz = wz - playerPos.z;
    const rx = minimapMode === 'player_heading' ? dx * cosH - dz * sinH : dx;
    const rz = minimapMode === 'player_heading' ? dx * sinH + dz * cosH : dz;
    return {
      x: 60 + rx * scale,
      y: 60 + rz * scale,
    };
  };

  // Quantize terrain redraw to ~4m movement steps so minimap renders cleanly without overhead
  const qx = Math.round(playerPos.x / 4);
  const qz = Math.round(playerPos.z / 4);
  const qh = minimapMode === 'player_heading' ? Math.round(playerHeading * 8) : 0;

  useEffect(() => {
    const canvas = terrainCanvasRef.current;
    if (!canvas) return;
    const prev = lastDrawStateRef.current;
    if (prev.qx === qx && prev.qz === qz && prev.mode === minimapMode && prev.qh === qh) {
      return;
    }
    lastDrawStateRef.current = { qx, qz, mode: minimapMode, qh };

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = 60;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const px = qx * 4;
    const pz = qz * 4;
    const invCos = Math.cos(-headingRad);
    const invSin = Math.sin(-headingRad);
    const metersPerCell = 2 / scale; // 120px canvas / 60 grid cells

    for (let sy = 0; sy < size; sy++) {
      for (let sx = 0; sx < size; sx++) {
        const lx = (sx - size * 0.5) * metersPerCell;
        const lz = (sy - size * 0.5) * metersPerCell;
        const wx = px + (minimapMode === 'player_heading' ? lx * invCos - lz * invSin : lx);
        const wz = pz + (minimapMode === 'player_heading' ? lx * invSin + lz * invCos : lz);

        const s = sampleBiomeAndHeight(wx, wz);
        const w = sampleWaterBodyAt(wx, wz);
        const idx = (sy * size + sx) * 4;
        let r = 12;
        let g = 46;
        let b = 82;

        if (!s.isLand) {
          r = 12;
          g = 58;
          b = 98;
        } else if (w.inWater) {
          r = 24;
          g = 110;
          b = 172;
        } else if (s.biome === 'road') {
          r = 88;
          g = 96;
          b = 112;
        } else if (s.biome === 'beach') {
          r = 196;
          g = 166;
          b = 112;
        } else if (s.biome === 'urban') {
          r = 56;
          g = 64;
          b = 78;
        } else if (s.biome === 'alpine_snow') {
          r = 218;
          g = 228;
          b = 240;
        } else if (s.biome === 'alpine_rock') {
          r = 102;
          g = 110;
          b = 124;
        } else if (s.biome === 'farmland') {
          r = 92;
          g = 128;
          b = 48;
        } else {
          r = 32;
          g = 82;
          b = 48;
        }

        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
  }, [qx, qz, qh, minimapMode, headingRad]);

  const hasAcceptedMission =
    activeMissionAccepted || campaignSession?.status === 'in_progress';
  const targetSvg = toSvg(step.targetPos.x, step.targetPos.z);
  const clampedTargetX = Math.max(14, Math.min(106, targetSvg.x));
  const clampedTargetY = Math.max(14, Math.min(106, targetSvg.y));

  const carSvg = toSvg(vehiclePos.x, vehiclePos.z);
  const celesteSvg = toSvg(celestePos.x, celestePos.z);
  const arrowRotDeg =
    minimapMode === 'player_heading' ? 0 : (-playerHeading * 180) / Math.PI + 180;
  const nearViceBay = Math.hypot(playerPos.x, playerPos.z) < 320;
  const nearMetrovale = Math.hypot(playerPos.x - -2400, playerPos.z - -5400) < 420;
  const nearSunridge = Math.hypot(playerPos.x - -13600, playerPos.z - 5400) < 420;
  const nearIronridge = Math.hypot(playerPos.x - -1100, playerPos.z - -3300) < 440;
  const nearParadise = Math.hypot(playerPos.x - -1550, playerPos.z - -7500) < 440;
  const nearEvergreen = Math.hypot(playerPos.x - -6400, playerPos.z - -7200) < 440;
  const nearFrostpeak = Math.hypot(playerPos.x - -11400, playerPos.z - -8900) < 440;
  const nearZenith = Math.hypot(playerPos.x - -10400, playerPos.z - -5350) < 440;
  const nearRiverview = Math.hypot(playerPos.x - -17200, playerPos.z - -7050) < 440;
  const nearAirport = Math.hypot(playerPos.x - -17400, playerPos.z - -2400) < 640;
  const nearWestridge = Math.hypot(playerPos.x - -21400, playerPos.z - -800) < 440;
  const nearOceanview = Math.hypot(playerPos.x - -19200, playerPos.z - 5200) < 440;
  const nearSilverSands = Math.hypot(playerPos.x - -10200, playerPos.z - 9600) < 440;
  const nearDreamland = Math.hypot(playerPos.x - -6600, playerPos.z - 4600) < 460;
  const nearGreenfield = Math.hypot(playerPos.x - -3600, playerPos.z - 6600) < 500;
  const nearPortRoyale = Math.hypot(playerPos.x - -100, playerPos.z - 7400) < 460;
  const nearEasternFrontier = Math.hypot(playerPos.x - 420, playerPos.z - 3600) < 460;

  return (
    <button
      type="button"
      onClick={() => setActiveModal('map')}
      title="Open World Map"
      data-testid="hud-minimap-btn"
      className="relative w-[78px] h-[78px] sm:w-[126px] sm:h-[126px] rounded-full bg-[#131824]/95 border-2 border-white/55 shadow-[0_10px_30px_rgba(0,0,0,0.75)] overflow-hidden select-none shrink-0 group cursor-pointer hover:border-violet-300 transition-all"
    >
      {/* Live World-Coordinate Terrain Radar Backdrop */}
      <canvas
        ref={terrainCanvasRef}
        width={60}
        height={60}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      <svg
        viewBox="0 0 120 120"
        className="relative w-full h-full"
        aria-label="Urbanverse Circular World Radar Minimap"
      >
        {/* Nearby Island Railways */}
        {ISLAND_RAILWAY_LINES.map((rail) =>
          rail.points.slice(0, -1).map((p0, idx) => {
            const p1 = rail.points[idx + 1];
            const minX = Math.min(p0.x, p1.x) - 260;
            const maxX = Math.max(p0.x, p1.x) + 260;
            const minZ = Math.min(p0.z, p1.z) - 260;
            const maxZ = Math.max(p0.z, p1.z) + 260;
            if (playerPos.x < minX || playerPos.x > maxX || playerPos.z < minZ || playerPos.z > maxZ) {
              return null;
            }
            const a = toSvg(p0.x, p0.z);
            const b = toSvg(p1.x, p1.z);
            return (
              <g key={`${rail.id}_${idx}`}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#1e293b" strokeWidth={4} strokeLinecap="round" />
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="3 2.5"
                  strokeLinecap="round"
                />
              </g>
            );
          })
        )}

        {/* Nearby Island Highways, Local Streets, Rural Roads, Mountain Passes, Bridges & Tunnels */}
        {ISLAND_HIGHWAY_SEGMENTS.map((seg) => {
          const minX = Math.min(seg.ax, seg.bx) - 240;
          const maxX = Math.max(seg.ax, seg.bx) + 240;
          const minZ = Math.min(seg.az, seg.bz) - 240;
          const maxZ = Math.max(seg.az, seg.bz) + 240;
          if (playerPos.x < minX || playerPos.x > maxX || playerPos.z < minZ || playerPos.z > maxZ) {
            return null;
          }
          const a = toSvg(seg.ax, seg.az);
          const b = toSvg(seg.bx, seg.bz);
          const roadType = seg.roadType ?? (seg.isBridge ? 'bridge' : seg.isTunnel ? 'tunnel' : 'main');
          const spec = getRoadCategorySpec(roadType);
          const strokeWidth =
            roadType === 'highway'
              ? 5.6
              : seg.isBridge
                ? 5.2
                : roadType === 'dirt_gravel' || roadType === 'pedestrian'
                  ? 3.2
                  : roadType === 'rural' || roadType === 'farm' || roadType === 'forest'
                    ? 3.8
                    : 4.5;
          const dash = seg.isTunnel
            ? '3.2 2'
            : roadType === 'dirt_gravel' || roadType === 'pedestrian'
              ? '2.2 1.8'
              : undefined;
          return (
            <line
              key={seg.id}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={spec.minimapHex}
              strokeWidth={strokeWidth}
              strokeDasharray={dash}
              strokeLinecap="round"
            />
          );
        })}

        {/* Local Vice Bay Road Grid, Bike Lanes, Harbour Quay, Bus Stops & 18 Landmarks */}
        {nearViceBay && (
          <>
            {/* Bayview Park Green & South Harbour Concrete Quay */}
            {(() => {
              const parkTl = toSvg(14, 4);
              const quayTl = toSvg(48, 96);
              return (
                <>
                  <rect
                    x={parkTl.x}
                    y={parkTl.y}
                    width={18 * scale}
                    height={28 * scale}
                    fill="#166534"
                    opacity={0.7}
                    rx={2}
                  />
                  <rect
                    x={quayTl.x}
                    y={quayTl.y}
                    width={28 * scale}
                    height={40 * scale}
                    fill="#475569"
                    stroke="#94a3b8"
                    strokeWidth={0.5}
                    opacity={0.85}
                    rx={1}
                  />
                </>
              );
            })()}
            {/* North-South Corridors: West Route 1 (-60), Ocean Drive (0), Coastal Ave (40.5) */}
            {[
              { x: -60, w: 3.6, minZ: -115, maxZ: 175 },
              { x: 0, w: 4.8, minZ: -145, maxZ: 175 },
              { x: 40.5, w: 2.6, minZ: -85, maxZ: 162 },
            ].map((rd) => {
              const p1 = toSvg(rd.x, rd.minZ);
              const p2 = toSvg(rd.x, rd.maxZ);
              return (
                <line
                  key={`vroad_${rd.x}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#525a60"
                  strokeWidth={rd.w}
                />
              );
            })}
            {/* East-West Cross Boulevards across all 18 Vice Bay Districts */}
            {[-105, -80, -40, 0, 40, 80, 120, 152].map((rz) => {
              const p1 = toSvg(-100, rz);
              const p2 = toSvg(52, rz);
              return (
                <line
                  key={`hroad_${rz}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#525a60"
                  strokeWidth={3.6}
                />
              );
            })}
            {/* Dedicated Emerald Cycle Lanes */}
            {[8.8, 36.8].map((bx) => {
              const b1 = toSvg(bx, -95);
              const b2 = toSvg(bx, 155);
              return (
                <line
                  key={`bike_${bx}`}
                  x1={b1.x}
                  y1={b1.y}
                  x2={b2.x}
                  y2={b2.y}
                  stroke="#10b981"
                  strokeWidth={1.1}
                  opacity={0.75}
                />
              );
            })}
            {/* All 18 Enterable Vice Bay Buildings color-coded by role */}
            {VICE_BAY_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const roleFill =
                b.purpose === 'Hospital' || b.purpose === 'Fire Station'
                  ? '#b91c1c'
                  : b.purpose === 'Police Station'
                    ? '#1d4ed8'
                    : b.purpose === 'Civic Center' || b.purpose === 'Bank & Financial'
                      ? '#d97706'
                      : b.purpose === 'Technology Hub'
                        ? '#0284c7'
                        : b.purpose === 'Entertainment'
                          ? '#7c3aed'
                          : '#475569';
              return (
                <rect
                  key={b.id}
                  x={tl.x}
                  y={tl.y}
                  width={Math.max(2, w)}
                  height={Math.max(2, d)}
                  fill={roleFill}
                  stroke={b.enterable ? '#e2e8f0' : 'none'}
                  strokeWidth={0.6}
                  opacity={0.92}
                  rx={1}
                />
              );
            })}
            {/* 8 Transit Bus Stop Beacons */}
            {VICE_BAY_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return (
                <circle
                  key={stop.id}
                  cx={sp.x}
                  cy={sp.y}
                  r={1.7}
                  fill="#38bdf8"
                  stroke="#0f172a"
                  strokeWidth={0.5}
                />
              );
            })}
          </>
        )}

        {/* Local Metrovale City Road Grid, Roundabout, Centennial Park, Marina Basin, Cycle Lanes, Bus Stops & 32 Buildings */}
        {nearMetrovale && (
          <>
            {(() => {
              const parkTl = toSvg(-2482, -5593);
              const marinaTl = toSvg(-2215, -5294);
              const roundCenter = toSvg(-2400, -5400);
              return (
                <>
                  <rect
                    x={parkTl.x}
                    y={parkTl.y}
                    width={165 * scale}
                    height={76 * scale}
                    fill="#166534"
                    opacity={0.75}
                    rx={2}
                  />
                  <rect
                    x={marinaTl.x}
                    y={marinaTl.y}
                    width={40 * scale}
                    height={78 * scale}
                    fill="#0284c7"
                    stroke="#38bdf8"
                    strokeWidth={0.6}
                    opacity={0.85}
                    rx={1}
                  />
                  <circle
                    cx={roundCenter.x}
                    cy={roundCenter.y}
                    r={18 * scale}
                    fill="#334155"
                    stroke="#f59e0b"
                    strokeWidth={0.8}
                  />
                </>
              );
            })()}
            {/* Metrovale North-South Avenues: West Financial (-2510), Sovereign Grand (-2400), East Corporate (-2290) */}
            {[
              { x: -2510, w: 3.4, minZ: -5600, maxZ: -5195 },
              { x: -2400, w: 4.8, minZ: -5605, maxZ: -5185 },
              { x: -2290, w: 3.4, minZ: -5600, maxZ: -5195 },
            ].map((rd) => {
              const p1 = toSvg(rd.x, rd.minZ);
              const p2 = toSvg(rd.x, rd.maxZ);
              return (
                <line
                  key={`mv_vroad_${rd.x}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#525a60"
                  strokeWidth={rd.w}
                />
              );
            })}
            {/* Metrovale East-West Cross Boulevards */}
            {[-5500, -5400, -5300, -5210].map((rz) => {
              const p1 = toSvg(-2605, rz);
              const p2 = toSvg(-2195, rz);
              return (
                <line
                  key={`mv_hroad_${rz}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#525a60"
                  strokeWidth={rz === -5400 ? 4.4 : 3.4}
                />
              );
            })}
            {/* Elevated Orbital Flyover at Z = -5480 */}
            {(() => {
              const f1 = toSvg(-2485, -5480);
              const f2 = toSvg(-2315, -5480);
              return (
                <line
                  x1={f1.x}
                  y1={f1.y}
                  x2={f2.x}
                  y2={f2.y}
                  stroke="#38bdf8"
                  strokeWidth={2.2}
                />
              );
            })()}
            {/* Dedicated Emerald Cycle Lanes */}
            {[-2390.2, -2281.5].map((bx) => {
              const b1 = toSvg(bx, -5585);
              const b2 = toSvg(bx, -5205);
              return (
                <line
                  key={`mv_bike_${bx}`}
                  x1={b1.x}
                  y1={b1.y}
                  x2={b2.x}
                  y2={b2.y}
                  stroke="#10b981"
                  strokeWidth={1.1}
                  opacity={0.75}
                />
              );
            })}
            {/* All 32 Metrovale Buildings color-coded by role */}
            {ALL_METROVALE_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const roleFill =
                b.purpose === 'Hospital'
                  ? '#b91c1c'
                  : b.purpose === 'Police Station'
                    ? '#1d4ed8'
                    : b.purpose === 'Bank & Financial' || b.purpose === 'Civic Center'
                      ? '#d97706'
                      : b.purpose === 'Technology Hub'
                        ? '#0284c7'
                        : b.purpose === 'Entertainment'
                          ? '#7c3aed'
                          : '#475569';
              return (
                <rect
                  key={b.id}
                  x={tl.x}
                  y={tl.y}
                  width={Math.max(2, w)}
                  height={Math.max(2, d)}
                  fill={roleFill}
                  stroke={b.enterable ? '#fef08a' : 'none'}
                  strokeWidth={0.6}
                  opacity={0.92}
                  rx={1}
                />
              );
            })}
            {/* 4 Metrovale Route 201 Bus Stop Beacons */}
            {METROVALE_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return (
                <circle
                  key={stop.id}
                  cx={sp.x}
                  cy={sp.y}
                  r={1.7}
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth={0.5}
                />
              );
            })}
          </>
        )}

        {/* Local Sunridge Hills Suburban Road Grid, Central Roundabout, Willow Creek, Community Park, Cycle Lanes, Bus Stops & 35 Buildings */}
        {nearSunridge && (
          <>
            {(() => {
              const parkTl = toSvg(-13604, 5431);
              const creek1 = toSvg(-13492, 5185);
              const creek2 = toSvg(-13492, 5615);
              const pondCenter = toSvg(-13554, 5482);
              const roundCenter = toSvg(-13600, 5400);
              return (
                <>
                  <rect
                    x={parkTl.x}
                    y={parkTl.y}
                    width={92 * scale}
                    height={76 * scale}
                    fill="#166534"
                    opacity={0.78}
                    rx={2}
                  />
                  <line
                    x1={creek1.x}
                    y1={creek1.y}
                    x2={creek2.x}
                    y2={creek2.y}
                    stroke="#0284c7"
                    strokeWidth={3.2}
                    opacity={0.88}
                  />
                  <circle
                    cx={pondCenter.x}
                    cy={pondCenter.y}
                    r={12 * scale}
                    fill="#0284c7"
                    stroke="#38bdf8"
                    strokeWidth={0.6}
                  />
                  <circle
                    cx={roundCenter.x}
                    cy={roundCenter.y}
                    r={17 * scale}
                    fill="#334155"
                    stroke="#22c55e"
                    strokeWidth={0.8}
                  />
                </>
              );
            })()}
            {/* Sunridge North-South Streets: West Maple Ave (-13665), Central Sunridge Parkway (-13600), East Oakwood Drive (-13510) */}
            {[
              { x: -13665, w: 3.4, minZ: 5190, maxZ: 5605 },
              { x: -13600, w: 4.6, minZ: 5180, maxZ: 5615 },
              { x: -13510, w: 3.4, minZ: 5190, maxZ: 5605 },
            ].map((rd) => {
              const p1 = toSvg(rd.x, rd.minZ);
              const p2 = toSvg(rd.x, rd.maxZ);
              return (
                <line
                  key={`sr_vroad_${rd.x}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#525a60"
                  strokeWidth={rd.w}
                />
              );
            })}
            {/* Sunridge East-West Streets: North Crestview Ridge (5280), Main Sunridge Blvd (5400), South Countryside Lane (5515) */}
            {[5280, 5400, 5515].map((rz) => {
              const p1 = toSvg(-13795, rz);
              const p2 = toSvg(-13410, rz);
              return (
                <line
                  key={`sr_hroad_${rz}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#525a60"
                  strokeWidth={rz === 5400 ? 4.2 : 3.4}
                />
              );
            })}
            {/* Dedicated Emerald Cycle Lanes */}
            {[-13591.5, -13503.2].map((bx) => {
              const b1 = toSvg(bx, 5190);
              const b2 = toSvg(bx, 5605);
              return (
                <line
                  key={`sr_bike_${bx}`}
                  x1={b1.x}
                  y1={b1.y}
                  x2={b2.x}
                  y2={b2.y}
                  stroke="#10b981"
                  strokeWidth={1.1}
                  opacity={0.78}
                />
              );
            })}
            {/* All 35 Sunridge Hills Houses, Villas, Public Facilities & Shops */}
            {ALL_SUNRIDGE_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const roleFill =
                b.purpose === 'Hospital'
                  ? '#b91c1c'
                  : b.purpose === 'Police Station'
                    ? '#1d4ed8'
                    : b.purpose === 'Civic Center' || b.purpose === 'School & College'
                      ? '#d97706'
                      : b.purpose === 'Shopping Mall' || b.purpose === 'Restaurant & Lounge' || b.purpose === 'Auto Garage & Fuel' || b.purpose === 'Car Showroom'
                        ? '#0284c7'
                        : '#15803d';
              return (
                <rect
                  key={b.id}
                  x={tl.x}
                  y={tl.y}
                  width={Math.max(2, w)}
                  height={Math.max(2, d)}
                  fill={roleFill}
                  stroke={b.enterable ? '#86efac' : 'none'}
                  strokeWidth={0.6}
                  opacity={0.92}
                  rx={1}
                />
              );
            })}
            {/* 4 Sunridge Route 301 Bus Stop Beacons */}
            {SUNRIDGE_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return (
                <circle
                  key={stop.id}
                  cx={sp.x}
                  cy={sp.y}
                  r={1.7}
                  fill="#4ade80"
                  stroke="#0f172a"
                  strokeWidth={0.5}
                />
              );
            })}
          </>
        )}

        {/* Local Ironridge Industrial Zone Road Grid, Dual Freight Railway Tracks, Water Clarifier Basins, 38 Buildings & Route 401 Bus Stops */}
        {nearIronridge && (
          <>
            {(() => {
              const clarifier1 = toSvg(-1305, -3235);
              const clarifier2 = toSvg(-1292, -3235);
              const railYardTl = toSvg(-1096, -3425);
              return (
                <>
                  <rect
                    x={railYardTl.x}
                    y={railYardTl.y}
                    width={32 * scale}
                    height={195 * scale}
                    fill="#334155"
                    stroke="#f59e0b"
                    strokeWidth={0.5}
                    opacity={0.78}
                  />
                  <circle
                    cx={clarifier1.x}
                    cy={clarifier1.y}
                    r={6 * scale}
                    fill="#0284c7"
                    stroke="#38bdf8"
                    strokeWidth={0.5}
                  />
                  <circle
                    cx={clarifier2.x}
                    cy={clarifier2.y}
                    r={6 * scale}
                    fill="#0284c7"
                    stroke="#38bdf8"
                    strokeWidth={0.5}
                  />
                </>
              );
            })()}
            {/* Ironridge North-South Heavy-Vehicle Avenues: West Foundry (-1210), Central Freight Spine (-1100), East Logistics (-985) */}
            {[
              { x: -1210, w: 3.8, minZ: -3530, maxZ: -3070 },
              { x: -1100, w: 5.0, minZ: -3540, maxZ: -3060 },
              { x: -985, w: 3.8, minZ: -3530, maxZ: -3070 },
            ].map((rd) => {
              const p1 = toSvg(rd.x, rd.minZ);
              const p2 = toSvg(rd.x, rd.maxZ);
              return (
                <line
                  key={`ir_vroad_${rd.x}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#525a60"
                  strokeWidth={rd.w}
                />
              );
            })}
            {/* Ironridge East-West Freight Boulevards: South Steelworks (-3415), Mid-Zone Intermodal (-3300), North Admin (-3195), North Gate (-3110) */}
            {[-3415, -3300, -3195, -3110].map((rz) => {
              const p1 = toSvg(-1340, rz);
              const p2 = toSvg(-860, rz);
              return (
                <line
                  key={`ir_hroad_${rz}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#525a60"
                  strokeWidth={rz === -3300 ? 4.6 : 3.6}
                />
              );
            })}
            {/* Dual Ironridge Freight Railway Sidings (Track 1 @ X = -1088, Track 2 @ X = -1080) */}
            {[-1088, -1080].map((rx) => {
              const r1 = toSvg(rx, -3540);
              const r2 = toSvg(rx, -3060);
              return (
                <line
                  key={`ir_rail_${rx}`}
                  x1={r1.x}
                  y1={r1.y}
                  x2={r2.x}
                  y2={r2.y}
                  stroke="#f59e0b"
                  strokeWidth={1.6}
                  strokeDasharray="2.5 1.8"
                />
              );
            })}
            {/* All 38 Ironridge Factories, Foundries, Warehouses & Industrial Buildings */}
            {ALL_IRONRIDGE_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const roleFill =
                b.id.includes('steel') || b.id.includes('heavy') || b.id.includes('alloy')
                  ? '#ea580c'
                  : b.id.includes('rail') || b.id.includes('logistics') || b.id.includes('warehouse')
                    ? '#d97706'
                    : b.id.includes('research') || b.id.includes('electronics') || b.id.includes('auto')
                      ? '#0284c7'
                      : b.id.includes('water') || b.id.includes('chemical')
                        ? '#059669'
                        : '#475569';
              return (
                <rect
                  key={b.id}
                  x={tl.x}
                  y={tl.y}
                  width={Math.max(2, w)}
                  height={Math.max(2, d)}
                  fill={roleFill}
                  stroke={b.enterable ? '#fde047' : 'none'}
                  strokeWidth={0.6}
                  opacity={0.92}
                  rx={1}
                />
              );
            })}
            {/* 4 Ironridge Route 401 Bus Stop Beacons */}
            {IRONRIDGE_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return (
                <circle
                  key={stop.id}
                  cx={sp.x}
                  cy={sp.y}
                  r={1.7}
                  fill="#f59e0b"
                  stroke="#0f172a"
                  strokeWidth={0.5}
                />
              );
            })}
          </>
        )}

        {/* Phase 15: Paradise Beach Coastal Resort, Boardwalk, Marina & Lagoon Radar Overlay */}
        {nearParadise && (
          <>
            {/* Golden Sand Beach Strip & Turquoise Resort Lagoon */}
            {(() => {
              const sandTl = toSvg(-1434, -7732);
              const lagTl = toSvg(-1395, -7732);
              return (
                <>
                  <rect
                    x={sandTl.x}
                    y={sandTl.y}
                    width={39 * scale}
                    height={464 * scale}
                    fill="#f6e2b3"
                    opacity={0.78}
                  />
                  <rect
                    x={lagTl.x}
                    y={lagTl.y}
                    width={82 * scale}
                    height={464 * scale}
                    fill="#06b6d4"
                    opacity={0.75}
                  />
                </>
              );
            })()}
            {/* North-South Coastal Boulevards & Timber Boardwalk */}
            {[
              { x: -1660, color: '#475569', w: 3.4 },
              { x: -1550, color: '#475569', w: 4.4 },
              { x: -1440, color: '#b48252', w: 4.0 },
            ].map((rd) => {
              const p1 = toSvg(rd.x, -7730);
              const p2 = toSvg(rd.x, -7270);
              return (
                <line
                  key={`pb_vroad_${rd.x}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={rd.color}
                  strokeWidth={rd.w}
                />
              );
            })}
            {/* East-West Coastal Roads & Marina Piers */}
            {[-7620, -7500, -7390, -7305].map((rz) => {
              const p1 = toSvg(-1780, rz);
              const p2 = toSvg(-1440, rz);
              return (
                <line
                  key={`pb_hroad_${rz}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#475569"
                  strokeWidth={rz === -7500 ? 4.2 : 3.2}
                />
              );
            })}
            {[-7500, -7452, -7414, -7356].map((pz) => {
              const p1 = toSvg(-1402, pz);
              const p2 = toSvg(-1364, pz);
              return (
                <line
                  key={`pb_pier_${pz}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#d97706"
                  strokeWidth={2.4}
                />
              );
            })}
            {/* All 38 Paradise Beach Resorts, Hotels, Restaurants, Marina & Cabins */}
            {ALL_PARADISE_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const roleFill =
                b.id.includes('resort') || b.id.includes('hotel')
                  ? '#0ea5e9'
                  : b.id.includes('marina') || b.id.includes('reef')
                    ? '#06b6d4'
                    : b.id.includes('marlin') || b.id.includes('solis') || b.id.includes('club')
                      ? '#f43f5e'
                      : b.id.includes('conservation') || b.id.includes('camp')
                        ? '#22c55e'
                        : '#f59e0b';
              return (
                <rect
                  key={b.id}
                  x={tl.x}
                  y={tl.y}
                  width={Math.max(2, w)}
                  height={Math.max(2, d)}
                  fill={roleFill}
                  stroke={b.enterable ? '#fef08a' : 'none'}
                  strokeWidth={0.6}
                  opacity={0.94}
                  rx={1}
                />
              );
            })}
            {/* 4 Paradise Beach Route 501 Shuttle Stop Beacons */}
            {PARADISE_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return (
                <circle
                  key={stop.id}
                  cx={sp.x}
                  cy={sp.y}
                  r={1.7}
                  fill="#38bdf8"
                  stroke="#0f172a"
                  strokeWidth={0.5}
                />
              );
            })}
          </>
        )}

        {/* Phase 16: Evergreen Forest River, Woodland Lake, Wetland Marsh & Forestry Trails Radar Overlay */}
        {nearEvergreen && (
          <>
            {/* Forest River Channel & Emerald Woodland Lake */}
            {(() => {
              const riverTl = toSvg(-6354, -7425);
              const lakeTl = toSvg(-6272, -7268);
              const marshTl = toSvg(-6272, -7074);
              return (
                <>
                  <rect
                    x={riverTl.x}
                    y={riverTl.y}
                    width={18 * scale}
                    height={450 * scale}
                    fill="#0284c7"
                    opacity={0.76}
                  />
                  <rect
                    x={lakeTl.x}
                    y={lakeTl.y}
                    width={90 * scale}
                    height={124 * scale}
                    rx={6}
                    fill="#0d9488"
                    opacity={0.82}
                  />
                  <rect
                    x={marshTl.x}
                    y={marshTl.y}
                    width={84 * scale}
                    height={92 * scale}
                    rx={4}
                    fill="#115e59"
                    opacity={0.62}
                  />
                </>
              );
            })()}
            {/* North-South Forestry Roads */}
            {[-6510, -6400, -6290].map((rx) => {
              const p1 = toSvg(rx, -7430);
              const p2 = toSvg(rx, -6970);
              return (
                <line
                  key={`ef_vroad_${rx}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#78716c"
                  strokeWidth={rx === -6400 ? 4.0 : 3.2}
                />
              );
            })}
            {/* East-West Forestry Roads & Bridges */}
            {[-7320, -7200, -7090, -7005].map((rz) => {
              const p1 = toSvg(-6625, rz);
              const p2 = toSvg(-6175, rz);
              return (
                <line
                  key={`ef_hroad_${rz}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#78716c"
                  strokeWidth={rz === -7200 ? 4.0 : 3.0}
                />
              );
            })}
            {/* All 38 Evergreen Forest Facilities, Cabins & Lookout Tower */}
            {ALL_EVERGREEN_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const roleFill =
                b.id.includes('fire') || b.id.includes('ranger')
                  ? '#f59e0b'
                  : b.id.includes('research') || b.id.includes('education') || b.id.includes('botanical')
                    ? '#38bdf8'
                    : b.id.includes('lake') || b.id.includes('wetland')
                      ? '#14b8a6'
                      : b.id.includes('camp') || b.id.includes('lodge')
                        ? '#a16207'
                        : '#22c55e';
              return (
                <rect
                  key={b.id}
                  x={tl.x}
                  y={tl.y}
                  width={Math.max(2, w)}
                  height={Math.max(2, d)}
                  fill={roleFill}
                  stroke={b.enterable ? '#fef08a' : 'none'}
                  strokeWidth={0.6}
                  opacity={0.94}
                  rx={1}
                />
              );
            })}
            {/* 4 Evergreen Forest Route 601 Eco-Shuttle Stop Beacons */}
            {EVERGREEN_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return (
                <circle
                  key={stop.id}
                  cx={sp.x}
                  cy={sp.y}
                  r={1.7}
                  fill="#4ade80"
                  stroke="#052e16"
                  strokeWidth={0.5}
                />
              );
            })}
          </>
        )}

        {/* Phase 17: Frostpeak Mountains Glacier, Snowmelt River, Glacial Lake, Cable-Car & Alpine Roads Radar Overlay */}
        {nearFrostpeak && (
          <>
            {/* Glacier Ice Field, Snowmelt River & Glacial Alpine Lake */}
            {(() => {
              const glacierTl = toSvg(-11285, -9125);
              const riverTl = toSvg(-11354, -9125);
              const lakeTl = toSvg(-11272, -8968);
              const cableP1 = toSvg(-11459, -9076);
              const cableP2 = toSvg(-11459, -8748);
              return (
                <>
                  <rect
                    x={glacierTl.x}
                    y={glacierTl.y}
                    width={110 * scale}
                    height={138 * scale}
                    rx={4}
                    fill="#7dd3fc"
                    opacity={0.62}
                  />
                  <rect
                    x={riverTl.x}
                    y={riverTl.y}
                    width={18 * scale}
                    height={450 * scale}
                    fill="#0284c7"
                    opacity={0.78}
                  />
                  <rect
                    x={lakeTl.x}
                    y={lakeTl.y}
                    width={90 * scale}
                    height={124 * scale}
                    rx={6}
                    fill="#0ea5e9"
                    opacity={0.82}
                  />
                  <line
                    x1={cableP1.x}
                    y1={cableP1.y}
                    x2={cableP2.x}
                    y2={cableP2.y}
                    stroke="#fb923c"
                    strokeWidth={1.3}
                    strokeDasharray="2.5 2"
                  />
                </>
              );
            })()}
            {/* North-South Alpine Pass Roads */}
            {[-11510, -11400, -11290].map((rx) => {
              const p1 = toSvg(rx, -9130);
              const p2 = toSvg(rx, -8670);
              return (
                <line
                  key={`fp_vroad_${rx}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#94a3b8"
                  strokeWidth={rx === -11400 ? 4.0 : 3.2}
                />
              );
            })}
            {/* East-West Mountain Pass Roads & Stone Bridges */}
            {[-9020, -8900, -8790, -8705].map((rz) => {
              const p1 = toSvg(-11625, rz);
              const p2 = toSvg(-11175, rz);
              return (
                <line
                  key={`fp_hroad_${rz}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="#94a3b8"
                  strokeWidth={rz === -8900 ? 4.0 : 3.0}
                />
              );
            })}
            {/* All 38 Frostpeak Mountains Alpine Facilities, Chalets & Observatory Dome */}
            {ALL_FROSTPEAK_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const roleFill =
                b.id.includes('observatory') || b.id.includes('glaciology') || b.id.includes('ice_core')
                  ? '#38bdf8'
                  : b.id.includes('cablecar') || b.id.includes('rescue') || b.id.includes('clinic')
                    ? '#f97316'
                    : b.id.includes('resort') || b.id.includes('tavern') || b.id.includes('village')
                      ? '#fbbf24'
                      : b.id.includes('lake') || b.id.includes('refuge')
                        ? '#22d3ee'
                        : '#cbd5e1';
              return (
                <rect
                  key={b.id}
                  x={tl.x}
                  y={tl.y}
                  width={Math.max(2, w)}
                  height={Math.max(2, d)}
                  fill={roleFill}
                  stroke={b.enterable ? '#ffffff' : 'none'}
                  strokeWidth={0.6}
                  opacity={0.94}
                  rx={1}
                />
              );
            })}
            {/* 4 Frostpeak Mountains Route 701 Alpine Shuttle Beacons */}
            {FROSTPEAK_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return (
                <circle
                  key={stop.id}
                  cx={sp.x}
                  cy={sp.y}
                  r={1.7}
                  fill="#38bdf8"
                  stroke="#082f49"
                  strokeWidth={0.5}
                />
              );
            })}
          </>
        )}

        {/* Phase 18: Zenith Lake Reservoir Coves, Mirror Island, Hydro Dam, Roads, 38 Facilities & Route 801 */}
        {nearZenith && (
          <>
            {(() => {
              const northTl = toSvg(-10630, -5580);
              const eastTl = toSvg(-10202, -5415);
              const islandC = toSvg(-10400, -5562);
              return (
                <>
                  <rect x={northTl.x} y={northTl.y} width={460 * scale} height={36 * scale} fill="#0284c7" opacity={0.85} />
                  <rect x={eastTl.x} y={eastTl.y} width={32 * scale} height={110 * scale} fill="#0ea5e9" opacity={0.82} />
                  <ellipse cx={islandC.x} cy={islandC.y} rx={16 * scale} ry={8 * scale} fill="#22c55e" opacity={0.85} />
                </>
              );
            })()}
            {[-10510, -10400, -10290].map((rx) => {
              const p1 = toSvg(rx, -5545);
              const p2 = toSvg(rx, -5120);
              return <line key={`zl_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#94a3b8" strokeWidth={rx === -10400 ? 3.8 : 3.0} />;
            })}
            {[-5430, -5280].map((rz) => {
              const p1 = toSvg(-10630, rz);
              const p2 = toSvg(-10170, rz);
              return <line key={`zl_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#94a3b8" strokeWidth={3.4} />;
            })}
            {ALL_ZENITH_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('marina') || b.id.includes('ferry') || b.id.includes('rowing')
                ? '#38bdf8'
                : b.id.includes('hydro') || b.id.includes('lab') || b.id.includes('pavilion')
                  ? '#14b8a6'
                  : b.id.includes('lodge') || b.id.includes('village') || b.id.includes('market')
                    ? '#fbbf24'
                    : '#cbd5e1';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {ZENITH_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.7} fill="#06b6d4" stroke="#083344" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 19: Riverview Town River Channel, 4 Bridges, Roads, 38 Town Buildings & Route 901 */}
        {nearRiverview && (
          <>
            {(() => {
              const rivTl = toSvg(-17430, -7158);
              const sandbarC = toSvg(-17255, -7136);
              return (
                <>
                  <rect x={rivTl.x} y={rivTl.y} width={460 * scale} height={44 * scale} fill="#0284c7" opacity={0.85} />
                  <ellipse cx={sandbarC.x} cy={sandbarC.y} rx={15 * scale} ry={7 * scale} fill="#84cc16" opacity={0.85} />
                </>
              );
            })()}
            {[-17310, -17200, -17090].map((rx) => {
              const p1 = toSvg(rx, -7280);
              const p2 = toSvg(rx, -6820);
              return <line key={`rv_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === -17200 ? 4.0 : 3.2} />;
            })}
            {[-7205, -7055, -6980].map((rz) => {
              const p1 = toSvg(-17430, rz);
              const p2 = toSvg(-16970, rz);
              return <line key={`rv_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#94a3b8" strokeWidth={rz === -7055 ? 3.8 : 3.0} />;
            })}
            {ALL_RIVERVIEW_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('hospital') || b.id.includes('police') || b.id.includes('town_hall')
                ? '#f97316'
                : b.id.includes('college') || b.id.includes('library') || b.id.includes('museum')
                  ? '#a78bfa'
                  : b.id.includes('market') || b.id.includes('bakery') || b.id.includes('bistro') || b.id.includes('hotel')
                    ? '#fbbf24'
                    : '#cbd5e1';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {RIVERVIEW_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.7} fill="#34d399" stroke="#064e3b" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 20: UrbanVerse International Airport Dual Runways, Taxiways, Aprons, 38 Facilities & Route 1001 */}
        {nearAirport && (
          <>
            {(() => {
              const rwyN = toSvg(-17820, -2658);
              const rwyS = toSvg(-17710, -2160);
              const twyA = toSvg(-17800, -2576);
              return (
                <>
                  <rect x={rwyN.x} y={rwyN.y} width={840 * scale} height={44 * scale} fill="#1e293b" stroke="#f8fafc" strokeWidth={0.7} />
                  <rect x={twyA.x} y={twyA.y} width={800 * scale} height={20 * scale} fill="#334155" stroke="#facc15" strokeWidth={0.5} />
                  <rect x={rwyS.x} y={rwyS.y} width={620 * scale} height={36 * scale} fill="#1e293b" stroke="#f8fafc" strokeWidth={0.7} />
                </>
              );
            })()}
            {[-17620, -17400, -17180].map((rx) => {
              const p1 = toSvg(rx, -2420);
              const p2 = toSvg(rx, -2180);
              return <line key={`ap_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#94a3b8" strokeWidth={3.2} />;
            })}
            {[-2332, -2220].map((rz) => {
              const p1 = toSvg(-17820, rz);
              const p2 = toSvg(-16980, rz);
              return <line key={`ap_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === -2332 ? 4.0 : 3.0} />;
            })}
            {ALL_AIRPORT_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('terminal') || b.id.includes('jetway')
                ? '#38bdf8'
                : b.id.includes('atc') || b.id.includes('arff')
                  ? '#f97316'
                  : b.id.includes('hangar') || b.id.includes('cargo') || b.id.includes('fuel')
                    ? '#fbbf24'
                    : '#cbd5e1';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {AIRPORT_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.7} fill="#f59e0b" stroke="#451a03" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 21: Westridge Cliffs Coastal Rim, Pacific Skywalk, Basalt Sea Arch, Lighthouse, 38 Facilities & Route 1101 */}
        {nearWestridge && (
          <>
            {(() => {
              const oceanTl = toSvg(-21630, -1030);
              const skywalkC = toSvg(-21545, -905);
              const archC = toSvg(-21562, -790);
              return (
                <>
                  <rect x={oceanTl.x} y={oceanTl.y} width={96 * scale} height={460 * scale} fill="#0284c7" opacity={0.85} />
                  <circle cx={skywalkC.x} cy={skywalkC.y} r={14 * scale} fill="none" stroke="#38bdf8" strokeWidth={1.6} />
                  <circle cx={archC.x} cy={archC.y} r={12 * scale} fill="#78716c" stroke="#fef08a" strokeWidth={0.8} />
                </>
              );
            })()}
            {[-21495, -21400, -21290].map((rx) => {
              const p1 = toSvg(rx, -1025);
              const p2 = toSvg(rx, -575);
              return <line key={`wc_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#94a3b8" strokeWidth={rx === -21400 ? 4.0 : 3.2} />;
            })}
            {[-920, -800, -680].map((rz) => {
              const p1 = toSvg(-21530, rz);
              const p2 = toSvg(-21175, rz);
              return <line key={`wc_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === -800 ? 3.8 : 3.0} />;
            })}
            {ALL_WESTRIDGE_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('lighthouse') || b.id.includes('rescue')
                ? '#f43f5e'
                : b.id.includes('observatory') || b.id.includes('geology') || b.id.includes('skywalk')
                  ? '#38bdf8'
                  : b.id.includes('bistro') || b.id.includes('lodge') || b.id.includes('inn')
                    ? '#fbbf24'
                    : '#cbd5e1';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {WESTRIDGE_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.7} fill="#fb923c" stroke="#431407" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 22: Oceanview Bay Harbour, Pelican Isle, Marina Piers, Boardwalk, 38 Facilities & Route 1201 */}
        {nearOceanview && (
          <>
            {(() => {
              const bayTl = toSvg(-19430, 4970);
              const isleC = toSvg(-19392, 5195);
              return (
                <>
                  <rect x={bayTl.x} y={bayTl.y} width={118 * scale} height={460 * scale} fill="#0284c7" opacity={0.85} />
                  <ellipse cx={isleC.x} cy={isleC.y} rx={16 * scale} ry={18 * scale} fill="#22c55e" stroke="#fef08a" strokeWidth={0.6} />
                </>
              );
            })()}
            {[5025, 5068, 5112, 5350].map((pz) => {
              const p1 = toSvg(-19306, pz);
              const p2 = toSvg(-19352, pz);
              return <line key={`ob_pier_${pz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#d97706" strokeWidth={2.2} />;
            })}
            {[-19296, -19280, -19185, -19080].map((rx) => {
              const p1 = toSvg(rx, 4975);
              const p2 = toSvg(rx, 5425);
              return <line key={`ob_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={rx === -19296 ? '#b48252' : '#94a3b8'} strokeWidth={rx === -19280 ? 4.0 : 3.2} />;
            })}
            {[5080, 5200, 5320].map((rz) => {
              const p1 = toSvg(-19296, rz);
              const p2 = toSvg(-18975, rz);
              return <line key={`ob_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === 5200 ? 3.8 : 3.0} />;
            })}
            {ALL_OCEANVIEW_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('yacht') || b.id.includes('harbor') || b.id.includes('aquarium')
                ? '#06b6d4'
                : b.id.includes('hotel') || b.id.includes('seafood') || b.id.includes('bistro')
                  ? '#fbbf24'
                  : b.id.includes('clinic') || b.id.includes('guard')
                    ? '#f43f5e'
                    : '#cbd5e1';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {OCEANVIEW_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.7} fill="#22d3ee" stroke="#083344" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 23: Silver Sands Beach White Sand, 140m Ocean Pier, Boardwalk, 38 Facilities & Route 1301 */}
        {nearSilverSands && (
          <>
            {(() => {
              const sandTl = toSvg(-10430, 9590);
              const surfTl = toSvg(-10430, 9672);
              const pier1 = toSvg(-10200, 9675);
              const pier2 = toSvg(-10200, 9820);
              return (
                <>
                  <rect x={sandTl.x} y={sandTl.y} width={460 * scale} height={82 * scale} fill="#fef3c7" opacity={0.82} />
                  <rect x={surfTl.x} y={surfTl.y} width={460 * scale} height={158 * scale} fill="#06b6d4" opacity={0.84} />
                  <line x1={pier1.x} y1={pier1.y} x2={pier2.x} y2={pier2.y} stroke="#d97706" strokeWidth={3.2} />
                </>
              );
            })()}
            {[9460, 9525, 9568, 9584].map((rz) => {
              const p1 = toSvg(-10425, rz);
              const p2 = toSvg(-9975, rz);
              return <line key={`ss_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={rz === 9584 ? '#b48252' : '#94a3b8'} strokeWidth={rz === 9568 ? 4.0 : 3.2} />;
            })}
            {[-10320, -10200, -10080].map((rx) => {
              const p1 = toSvg(rx, 9375);
              const p2 = toSvg(rx, 9584);
              return <line key={`ss_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === -10200 ? 3.8 : 3.0} />;
            })}
            {ALL_SILVER_SANDS_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('resort') || b.id.includes('hotel') || b.id.includes('villa')
                ? '#38bdf8'
                : b.id.includes('lifeguard') || b.id.includes('clinic')
                  ? '#f43f5e'
                  : b.id.includes('grill') || b.id.includes('club') || b.id.includes('surf')
                    ? '#fbbf24'
                    : '#cbd5e1';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {SILVER_SANDS_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.7} fill="#38bdf8" stroke="#0c4a6e" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 24: Dreamland Entertainment Parks, Water Park Pools, Coaster, 38 Facilities & Route 1401 */}
        {nearDreamland && (
          <>
            {DREAMLAND_WATER_ZONES.map((wz) => {
              const tl = toSvg(wz.minX, wz.minZ);
              return (
                <rect
                  key={wz.id}
                  x={tl.x}
                  y={tl.y}
                  width={(wz.maxX - wz.minX) * scale}
                  height={(wz.maxZ - wz.minZ) * scale}
                  fill="#06b6d4"
                  opacity={0.85}
                  rx={2}
                />
              );
            })}
            {[4520, 4600, 4680].map((rz) => {
              const p1 = toSvg(-6830, rz);
              const p2 = toSvg(-6370, rz);
              return <line key={`dl_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#f59e0b" strokeWidth={rz === 4600 ? 3.8 : 2.8} opacity={0.85} />;
            })}
            {[-6715, -6600, -6485].map((rx) => {
              const p1 = toSvg(rx, 4370);
              const p2 = toSvg(rx, 4830);
              return <line key={`dl_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#f59e0b" strokeWidth={rx === -6600 ? 3.8 : 2.8} opacity={0.85} />;
            })}
            {ALL_DREAMLAND_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('hotel') || b.id.includes('cinema') || b.id.includes('theatre') || b.id.includes('arena')
                ? '#f43f5e'
                : b.id.includes('water') || b.id.includes('arcade') || b.id.includes('emporium')
                  ? '#a855f7'
                  : b.id.includes('first_aid') || b.id.includes('security')
                    ? '#22d3ee'
                    : '#f59e0b';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {DREAMLAND_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.8} fill="#f43f5e" stroke="#ffffff" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 25: Greenfield Farms Crop Plots, Irrigated Rice Paddies, Canals, 38 Buildings & Route 1501 */}
        {nearGreenfield && (
          <>
            {GREENFIELD_FARM_FIELDS.map((field) => {
              const tl = toSvg(field.minX, field.minZ);
              const color =
                field.cropType === 'wheat'
                  ? '#eab308'
                  : field.cropType === 'corn'
                    ? '#84cc16'
                    : field.cropType === 'rice'
                      ? '#06b6d4'
                      : field.cropType === 'flowers'
                        ? '#f472b6'
                        : field.cropType === 'orchard'
                          ? '#16a34a'
                          : '#65a30d';
              return (
                <rect
                  key={field.id}
                  x={tl.x}
                  y={tl.y}
                  width={(field.maxX - field.minX) * scale}
                  height={(field.maxZ - field.minZ) * scale}
                  fill={color}
                  opacity={0.46}
                  rx={1.5}
                />
              );
            })}
            {GREENFIELD_WATER_ZONES.map((wz) => {
              const tl = toSvg(wz.minX, wz.minZ);
              return (
                <rect
                  key={wz.id}
                  x={tl.x}
                  y={tl.y}
                  width={(wz.maxX - wz.minX) * scale}
                  height={(wz.maxZ - wz.minZ) * scale}
                  fill="#0ea5e9"
                  opacity={0.85}
                  rx={1.5}
                />
              );
            })}
            {[6515, 6600, 6685].map((rz) => {
              const p1 = toSvg(-3850, rz);
              const p2 = toSvg(-3350, rz);
              return <line key={`gf_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#d6d3d1" strokeWidth={rz === 6600 ? 3.8 : 2.8} />;
            })}
            {[-3725, -3600, -3475].map((rx) => {
              const p1 = toSvg(rx, 6350);
              const p2 = toSvg(rx, 6850);
              return <line key={`gf_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#d6d3d1" strokeWidth={rx === -3600 ? 3.8 : 2.8} />;
            })}
            {ALL_GREENFIELD_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('barn') || b.id.includes('dairy') || b.id.includes('silo')
                ? '#dc2626'
                : b.id.includes('market') || b.id.includes('coop') || b.id.includes('packhouse')
                  ? '#22c55e'
                  : b.id.includes('greenhouse') || b.id.includes('lab')
                    ? '#38bdf8'
                    : '#eab308';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {GREENFIELD_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.8} fill="#22c55e" stroke="#052e16" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 26: Port Royale Harbor Basin, Piers, Freight Rail, 38 Buildings & Route 1601 */}
        {nearPortRoyale && (
          <>
            {PORT_ROYALE_WATER_ZONES.map((wz) => {
              const tl = toSvg(wz.minX, wz.minZ);
              return (
                <rect
                  key={wz.id}
                  x={tl.x}
                  y={tl.y}
                  width={(wz.maxX - wz.minX) * scale}
                  height={(wz.maxZ - wz.minZ) * scale}
                  fill="#0284c7"
                  opacity={0.86}
                />
              );
            })}
            {[-290, -162, 88].map((px) => {
              const p1 = toSvg(px, 7535);
              const p2 = toSvg(px, 7690);
              return <line key={`pr_pier_${px}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#94a3b8" strokeWidth={5.2} />;
            })}
            {[7350, 7400, 7525].map((rz) => {
              const p1 = toSvg(-350, rz);
              const p2 = toSvg(150, rz);
              return <line key={`pr_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === 7400 ? 3.8 : 2.8} />;
            })}
            {[-225, -100, 25].map((rx) => {
              const p1 = toSvg(rx, 7180);
              const p2 = toSvg(rx, 7535);
              return <line key={`pr_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === -100 ? 3.8 : 2.8} />;
            })}
            {(() => {
              const r1 = toSvg(-113, 7160);
              const r2 = toSvg(-113, 7345);
              return <line x1={r1.x} y1={r1.y} x2={r2.x} y2={r2.y} stroke="#f59e0b" strokeWidth={2.0} strokeDasharray="3 2" />;
            })()}
            {ALL_PORT_ROYALE_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('ferry') || b.id.includes('harbor_master') || b.id.includes('pilot')
                ? '#0ea5e9'
                : b.id.includes('warehouse') || b.id.includes('cold') || b.id.includes('silo')
                  ? '#f59e0b'
                  : b.id.includes('gate') || b.id.includes('customs') || b.id.includes('clinic')
                    ? '#ef4444'
                    : '#94a3b8';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {PORT_ROYALE_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.8} fill="#0ea5e9" stroke="#ffffff" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* Phase 27: Eastern Frontier Stream & Mirror Pond, Cape Road Grid, 38 Buildings & Route 1701 */}
        {nearEasternFrontier && (
          <>
            {EASTERN_FRONTIER_WATER_ZONES.map((wz) => {
              const tl = toSvg(wz.minX, wz.minZ);
              return (
                <rect
                  key={wz.id}
                  x={tl.x}
                  y={tl.y}
                  width={(wz.maxX - wz.minX) * scale}
                  height={(wz.maxZ - wz.minZ) * scale}
                  fill="#0284c7"
                  opacity={0.86}
                  rx={wz.id.includes('pond') ? 6 : 2}
                />
              );
            })}
            {EASTERN_FRONTIER_ROAD_CORRIDORS.ewZs.map((rz) => {
              const p1 = toSvg(170, rz);
              const p2 = toSvg(670, rz);
              return <line key={`efr_h_${rz}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rz === 3600 ? 3.8 : 2.8} />;
            })}
            {EASTERN_FRONTIER_ROAD_CORRIDORS.nsXs.map((rx) => {
              const p1 = toSvg(rx, 3360);
              const p2 = toSvg(rx, 3840);
              return <line key={`efr_v_${rx}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#cbd5e1" strokeWidth={rx === 420 ? 3.8 : 2.8} />;
            })}
            {ALL_EASTERN_FRONTIER_BUILDINGS.map((b) => {
              const tl = toSvg(b.minX, b.minZ);
              const w = (b.maxX - b.minX) * scale;
              const d = (b.maxZ - b.minZ) * scale;
              const fill = b.id.includes('clinic') || b.id.includes('service')
                ? '#ef4444'
                : b.id.includes('store') || b.id.includes('diner') || b.id.includes('hardware')
                  ? '#f97316'
                  : b.id.includes('civic') || b.id.includes('school') || b.id.includes('inn')
                    ? '#38bdf8'
                    : b.id.includes('sawmill') || b.id.includes('farm') || b.id.includes('watermill')
                      ? '#d97706'
                      : '#22c55e';
              return (
                <rect key={b.id} x={tl.x} y={tl.y} width={Math.max(2, w)} height={Math.max(2, d)} fill={fill} stroke={b.enterable ? '#ffffff' : 'none'} strokeWidth={0.6} opacity={0.94} rx={1} />
              );
            })}
            {EASTERN_FRONTIER_BUS_STOPS.map((stop) => {
              const sp = toSvg(stop.pos.x, stop.pos.z);
              return <circle key={stop.id} cx={sp.x} cy={sp.y} r={1.8} fill="#38bdf8" stroke="#ffffff" strokeWidth={0.5} />;
            })}
          </>
        )}

        {/* World Mission Trigger Zones gated behind active acceptance */}

        {/* Road-Following GPS Navigation Polyline */}
        {gpsRoute && gpsRoute.waypoints.length >= 2 && (
          <>
            <polyline
              fill="none"
              stroke="#a855f7"
              strokeWidth={4.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.4}
              points={gpsRoute.waypoints
                .map((pt) => {
                  const p = toSvg(pt.x, pt.z);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(' ')}
            />
            <polyline
              fill="none"
              stroke="#d946ef"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.95}
              points={gpsRoute.waypoints
                .map((pt) => {
                  const p = toSvg(pt.x, pt.z);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(' ')}
            />
          </>
        )}

        {/* Custom GPS Waypoint Pin */}
        {gpsDestination && (
          <circle
            cx={Math.max(14, Math.min(106, toSvg(gpsDestination.x, gpsDestination.z).x))}
            cy={Math.max(14, Math.min(106, toSvg(gpsDestination.x, gpsDestination.z).y))}
            r={3.8}
            fill="#d946ef"
            stroke="#ffffff"
            strokeWidth={1.2}
          />
        )}

        {/* Vehicle Blip (when on foot) */}
        {!inVehicle && (
          <rect
            x={carSvg.x - 2.6}
            y={carSvg.y - 2.6}
            width={5.2}
            height={5.2}
            rx={1.2}
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth={0.8}
          />
        )}

        {/* Celeste Morgan Blip */}
        <circle
          cx={celesteSvg.x}
          cy={celesteSvg.y}
          r={2.8}
          fill="#c084fc"
          stroke="#ffffff"
          strokeWidth={0.9}
        />

        {/* Police Patrol & Pursuit Cruiser Blips */}
        {policeBlips.map((unit, idx) => {
          const p = toSvg(unit.x, unit.z);
          const dx = p.x - 60;
          const dy = p.y - 60;
          const dist = Math.hypot(dx, dy);
          if (!unit.pursuing && dist > 54) return null;
          const clampedX = dist > 54 ? 60 + (dx / dist) * 54 : p.x;
          const clampedY = dist > 54 ? 60 + (dy / dist) * 54 : p.y;
          const flashBlue = idx % 2 === 0;
          return (
            <g key={unit.id} transform={`translate(${clampedX}, ${clampedY})`}>
              {wantedLevel > 0 && (
                <circle
                  r={4.6}
                  fill={flashBlue ? 'rgba(59,130,246,0.35)' : 'rgba(239,68,68,0.35)'}
                  className="animate-ping"
                />
              )}
              <circle
                r={wantedLevel > 0 ? 3.2 : 2.3}
                fill={flashBlue ? '#3b82f6' : '#ef4444'}
                stroke={wantedLevel > 0 ? (flashBlue ? '#ef4444' : '#3b82f6') : '#ffffff'}
                strokeWidth={wantedLevel > 0 ? 1.2 : 0.7}
              />
            </g>
          );
        })}

        {/* Active Mission Objective Purple Diamond Beacon (only when accepted) */}
        {hasAcceptedMission && (
          <g transform={`translate(${clampedTargetX}, ${clampedTargetY})`}>
            <polygon
              points="0,-5.5 5.5,0 0,5.5 -5.5,0"
              fill="#a855f7"
              stroke="#f5d0fe"
              strokeWidth={1.2}
            />
          </g>
        )}

        {/* Player Arrow at Center */}
        <g transform={`translate(60, 60) rotate(${arrowRotDeg})`}>
          <polygon
            points="0,-7.5 5.5,5.5 0,2.5 -5.5,5.5"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth={1.2}
          />
        </g>
      </svg>

      {/* North ("N") Compass Badge */}
      <div
        style={{
          transform:
            minimapMode === 'player_heading'
              ? `translate(-50%, 0) rotate(${(playerHeading * 180) / Math.PI}deg)`
              : 'translate(-50%, 0)',
        }}
        className="absolute top-0.5 left-1/2 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-slate-950/90 border border-white/40 flex items-center justify-center text-[8px] sm:text-[10px] font-display font-black text-white shadow"
      >
        N
      </div>
    </button>
  );
};
