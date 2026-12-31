import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  VICE_BAY_18_DISTRICTS,
  VICE_BAY_METRO_LANDMARKS,
  VICE_BAY_ROAD_SIGNS,
  getViceBayDistrict18At,
} from './viceBayDistricts';
import {
  VICE_BAY_BUILDINGS,
  VICE_BAY_CORE_BUILDINGS,
} from './cities/worldData';
import {
  ELEVATOR_UPPER_FLOOR_Y,
  VICE_BAY_BUS_STOPS,
  VICE_BAY_INTERACTABLES,
  findNearestViceBayInteractable,
  getBusStopDestination,
  getInteriorFloorElevationAt,
} from './viceBayInteractions';
import { GENERATED_CITY_BUILDINGS } from './cityBuildingGenerator';
import { resolveBuildingCollision } from '../physics/collision';
import { globalGPSManager } from '../navigation/GPSManager';
import { SHOP_CATALOG, VICE_BAY_SHOP_ZONES, isShopOpenAtHour } from '../shops/shopCatalog';
import {
  NPCSystemManager,
  VICE_BAY_CITIZENS,
  VICE_BAY_DISTRICT_CITIZENS,
  getActiveScheduleSlot,
} from '../npcs/NPCSystem';
import { LivingCityManager } from '../npcs/livingCityManager';
import { WildlifeSimulation } from '../wildlife/WildlifeSimulationManager';
import { ANIMAL_SPECIES_CATALOG } from '../wildlife/AnimalSpeciesCatalog';

test('Phase 11 Vice Bay Redevelopment: 18 interconnected districts, road signs & 6 new landmark interiors', () => {
  assert.equal(VICE_BAY_18_DISTRICTS.length, 18);
  assert.equal(VICE_BAY_CORE_BUILDINGS.length, 12);
  assert.equal(VICE_BAY_METRO_LANDMARKS.length, 6);
  const viceBay18Buildings = VICE_BAY_BUILDINGS.filter(
    (b) => b.region === 'vice_bay' || b.region === 'vice_bay_metro'
  );
  assert.equal(viceBay18Buildings.length, 18);
  assert.ok(VICE_BAY_ROAD_SIGNS.length >= 6);

  // Every district center resolves to a valid district definition
  for (const dist of VICE_BAY_18_DISTRICTS) {
    const resolved = getViceBayDistrict18At(dist.centerX, dist.centerZ);
    assert.ok(resolved !== null, `Expected district lookup at (${dist.centerX}, ${dist.centerZ})`);
  }

  // All 18 Vice Bay buildings (12 core + 6 metro landmarks) are enterable with open doorways & GPS routes
  for (const b of viceBay18Buildings) {
    assert.equal(b.enterable, true, `${b.name} must be enterable`);
    assert.equal(b.initiallyUnlocked, true, `${b.name} must be unlocked`);
    const door = b.walkInDoor ?? b.interiorDoor;
    assert.ok(door, `${b.name} must have a doorway`);
    const doorCheck = resolveBuildingCollision(door!.x, door!.z, 0.45, VICE_BAY_BUILDINGS, false);
    assert.equal(doorCheck.collided, false, `Doorway for ${b.name} must be walkable`);

    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const inside = resolveBuildingCollision(cx, cz, 0.45, VICE_BAY_BUILDINGS, false);
    assert.equal(inside.insideBuildingId, b.id, `Center of ${b.name} must resolve containment`);

    const route = globalGPSManager.calculateRoute(
      { x: 0, y: 0, z: 14 },
      { x: door!.x, y: 0, z: door!.z },
      'driving'
    );
    assert.ok(route.waypoints.length >= 2, `GPS route must reach ${b.name}`);
  }

  // Doors for all 18 Vice Bay buildings + new elevators & upper floor stairs
  const doors = VICE_BAY_INTERACTABLES.filter(
    (i) =>
      i.type === 'door' &&
      !i.id.startsWith('int_mv_') &&
      !i.id.startsWith('int_sr_') &&
      !i.id.startsWith('door_bldg_pb_') &&
      !i.id.startsWith('door_bldg_ef_') &&
      !i.id.startsWith('door_bldg_fp_') &&
      !i.id.startsWith('door_bldg_zl_') &&
      !i.id.startsWith('door_bldg_rv_') &&
      !i.id.startsWith('door_bldg_ap_') &&
      !i.id.startsWith('door_bldg_wc_') &&
      !i.id.startsWith('door_bldg_ob_') &&
      !i.id.startsWith('door_bldg_ss_') &&
      !i.id.startsWith('door_bldg_dl_') &&
      !i.id.startsWith('door_bldg_gf_') &&
      !i.id.startsWith('door_bldg_pr_') &&
      !i.id.startsWith('door_bldg_efr_') &&
      !i.id.startsWith('int_ir_')
  );
  assert.equal(doors.length, 18);

  const cityHallElevG = findNearestViceBayInteractable(-30, 0, 99);
  assert.equal(cityHallElevG?.type, 'elevator');
  assert.equal(cityHallElevG?.targetFloor, 1);

  const techHubElevF2 = findNearestViceBayInteractable(-49, ELEVATOR_UPPER_FLOOR_Y, 99);
  assert.equal(techHubElevF2?.type, 'elevator');
  assert.equal(techHubElevF2?.targetFloor, 0);

  const cityHallStairMid = getInteriorFloorElevationAt(-28.5, 107.5, 0);
  assert.ok(cityHallStairMid !== null && cityHallStairMid > 0.5 && cityHallStairMid < ELEVATOR_UPPER_FLOOR_Y);
});

test('Phase 11 Architectural Diversity, 8-Stop Transit Loop, Expanded Businesses & Multi-Artery Traffic', () => {
  assert.ok(GENERATED_CITY_BUILDINGS.length >= 5000);
  const archetypes = new Set(GENERATED_CITY_BUILDINGS.map((b) => b.archetype));
  assert.ok(archetypes.size >= 6, `Expected >= 6 architectural archetypes, got ${archetypes.size}`);
  assert.ok(GENERATED_CITY_BUILDINGS.some((b) => b.hasPodium));
  assert.ok(GENERATED_CITY_BUILDINGS.some((b) => b.hasSetback));
  assert.ok(GENERATED_CITY_BUILDINGS.some((b) => b.hasPitchedRoof));
  assert.ok(GENERATED_CITY_BUILDINGS.some((b) => b.hasHvacRoof));

  // All 8 Vice Bay bus stops form a closed transit loop
  assert.equal(VICE_BAY_BUS_STOPS.length, 8);
  const visitedStops = new Set<string>();
  let cur = VICE_BAY_BUS_STOPS[0];
  for (let i = 0; i < VICE_BAY_BUS_STOPS.length; i++) {
    visitedStops.add(cur.id);
    cur = getBusStopDestination(cur.id)!;
  }
  assert.equal(visitedStops.size, 8);
  assert.equal(cur.id, VICE_BAY_BUS_STOPS[0].id);

  // Expanded Vice Bay shops & catalog items
  const vbShopZones = VICE_BAY_SHOP_ZONES.filter(
    (z) =>
      !z.id.startsWith('shop_mv_') &&
      !z.id.startsWith('shop_sr_') &&
      !z.id.startsWith('shop_ir_') &&
      !z.id.startsWith('shop_pb_') &&
      !z.id.startsWith('shop_ef_') &&
      !z.id.startsWith('shop_fp_') &&
      !z.id.startsWith('shop_zl_') &&
      !z.id.startsWith('shop_rv_') &&
      !z.id.startsWith('shop_ap_') &&
      !z.id.startsWith('shop_wc_') &&
      !z.id.startsWith('shop_ob_') &&
      !z.id.startsWith('shop_ss_') &&
      !z.id.startsWith('shop_dl_') &&
      !z.id.startsWith('shop_gf_') &&
      !z.id.startsWith('shop_pr_') &&
      !z.id.startsWith('shop_efr_')
  );
  const vbCatalogItems = SHOP_CATALOG.filter(
    (i) =>
      !i.id.startsWith('item_mv_') &&
      !i.id.startsWith('item_sr_') &&
      !i.id.startsWith('item_ir_') &&
      !i.id.startsWith('item_pb_') &&
      !i.id.startsWith('item_ef_') &&
      !i.id.startsWith('item_fp_') &&
      !i.id.startsWith('item_zl_') &&
      !i.id.startsWith('item_rv_') &&
      !i.id.startsWith('item_ap_') &&
      !i.id.startsWith('item_wc_') &&
      !i.id.startsWith('item_ob_') &&
      !i.id.startsWith('item_ss_') &&
      !i.id.startsWith('item_dl_') &&
      !i.id.startsWith('item_gf_') &&
      !i.id.startsWith('item_pr_') &&
      !i.id.startsWith('item_efr_')
  );
  assert.equal(vbShopZones.length, 9);
  assert.equal(vbCatalogItems.length, 17);
  for (const zone of VICE_BAY_SHOP_ZONES) {
    assert.equal(isShopOpenAtHour(zone.id, 13.5).isOpen, true);
  }

  // Expanded multi-corridor traffic fleet (Ocean Drive + West Route 1 + Coastal Promenade Ave + Route 101/102 Buses)
  const scene = new THREE.Scene();
  const trafficMgr = new LivingCityManager(scene);
  const fleet = trafficMgr.getTrafficFleet();
  assert.ok(fleet.length >= 16);
  assert.ok(fleet.filter((v) => v.isTransitBus).length >= 2);
  assert.ok(fleet.some((v) => v.laneX < -50), 'Expected traffic on West Coastal Route 1');
  assert.ok(fleet.some((v) => v.laneX > 35), 'Expected traffic on Coastal Promenade Avenue');
});

test('Phase 11 Living District Citizens & Urban Wildlife Safety Rules in Vice Bay', () => {
  assert.equal(VICE_BAY_CITIZENS.length, 16);
  assert.equal(VICE_BAY_DISTRICT_CITIZENS.length, 8);

  for (const citizen of VICE_BAY_DISTRICT_CITIZENS) {
    for (let h = 0; h < 24; h++) {
      const slot = getActiveScheduleSlot(citizen, h + 0.5);
      assert.ok(slot.activity.length > 0);
    }
  }

  const scene = new THREE.Scene();
  const npcMgr = new NPCSystemManager(scene, 8, false);
  assert.equal(npcMgr.districtNpcs.length, 8);
  assert.ok(npcMgr.allSimulated.length >= 124);

  // Urban Wildlife Check: NO wild forest/savannah/livestock animals inside Vice Bay City core
  const sim = new WildlifeSimulation(40_000, 14.0);
  const urbanAllowed = new Set(['dog', 'cat', 'squirrel', 'songbird', 'seagull', 'fish']);
  let illegalUrbanAnimals = 0;
  for (let i = 0; i < sim.count; i++) {
    const x = sim.posX[i];
    const z = sim.posZ[i];
    if (x >= -135 && x <= 75 && z >= -185 && z <= 195) {
      const spec = ANIMAL_SPECIES_CATALOG[sim.speciesIdx[i]];
      if (!urbanAllowed.has(spec.id)) {
        illegalUrbanAnimals++;
      }
    }
  }
  assert.equal(illegalUrbanAnimals, 0, 'Vice Bay urban zone must contain zero wild/livestock fauna');
});
