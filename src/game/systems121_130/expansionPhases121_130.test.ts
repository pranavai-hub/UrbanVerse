import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ABILITY_TREE_121,
  CharacterSkillsPhase121,
  SKILL_DEFINITIONS_121,
} from './characterSkillsPhase121';
import {
  CLOTHING_STORES_122,
  CLOTHING_STORE_CATALOG_122,
  ClothingCustomisationPhase122,
  areAccessoriesCompatible122,
  evaluateWeatherClothingComfort122,
} from './clothingCustomisationPhase122';
import {
  CharacterAnimationController123,
  mapEnvironmentTargetToAction123,
  mapNpcRoutineToAnim123,
  resolveMovementAnimState123,
  selectAnimationLod123,
} from './characterAnimationActionsPhase123';
import {
  DashboardVehicleCategory124,
  VehicleDashboardPhase124,
  buildVehicleDashboardTelemetry124,
  convertSpeed124,
  resolveDashboardLayout124,
} from './vehicleDashboardPhase124';
import {
  RADIO_STATIONS_125,
  VehicleRadioPhase125,
} from './vehicleRadioPhase125';
import {
  GARAGE_WORKSHOPS_126,
  VehicleCustomisationGaragePhase126,
  computeVehicleUpgradeMultipliers126,
  estimateResaleValue126,
} from './vehicleCustomisationGaragePhase126';
import {
  BUS_CATEGORY_SPECS_127,
  PublicTransportExperiencePhase127,
} from './publicTransportExperiencePhase127';
import {
  AviationOperationsPhase128,
  FICTIONAL_AIRLINES_128,
} from './aviationOperationsPhase128';
import {
  MarineOperationsPhase129,
  VESSEL_CATEGORIES_129,
  computeBuoyancyResponse129,
} from './marineOperationsPhase129';
import {
  ROAD_CLASSES_130,
  ROAD_SURFACES_130,
  TrafficIntelligencePhase130,
  computeTrafficSafetyFactors130,
} from './trafficIntelligencePhase130';
import { WorldExpansionPhase121To130 } from './worldExpansionPhase121To130';

describe('Phase 121 — Character Skills, Abilities & Progression', () => {
  it('defines 15 skills, keeps Phoenix and Celeste separate, enforces prerequisites and snapshot guard', () => {
    assert.equal(SKILL_DEFINITIONS_121.length, 15);
    const sys = new CharacterSkillsPhase121();

    const pBefore = sys.getProfile('phoenix');
    const cBefore = sys.getProfile('celeste');
    assert.ok(pBefore.skills.driving.xp >= 0);
    assert.ok(cBefore.skills.driving.xp >= 0);

    // Award XP with duplicate guard
    const first = sys.awardActivityXp('phoenix', 'driving_practice', { day: 1, completionKey: 'evt_drv_1' });
    assert.equal(first.ok, true);
    assert.ok(first.xpAwarded > 0);
    const dup = sys.awardActivityXp('phoenix', 'driving_practice', { day: 1, completionKey: 'evt_drv_1' });
    assert.equal(dup.ok, false);

    // Celeste stays unaffected by Phoenix training
    const pAfter = sys.getProfile('phoenix');
    const cAfter = sys.getProfile('celeste');
    assert.ok(pAfter.skills.driving.xp > pBefore.skills.driving.xp || pAfter.skills.driving.level > pBefore.skills.driving.level);
    assert.equal(cAfter.skills.driving.xp, cBefore.skills.driving.xp);

    // Ability tree prerequisite check
    assert.ok(ABILITY_TREE_121.length >= 10);
    const lockedAttempt = sys.unlockAbility('phoenix', 'ab_route_mastery', 1);
    assert.equal(lockedAttempt.ok, false);

    // Aggregated NPC groups advance cleanly
    assert.ok(sys.getNpcSkillGroups().length >= 3);
    sys.stepNpcProgressionDay();

    // Malformed snapshot guard
    assert.equal(sys.importSnapshot(null), false);
    assert.equal(sys.importSnapshot({ version: 99 }), false);
    const snap = sys.exportSnapshot();
    const copy = new CharacterSkillsPhase121();
    assert.equal(copy.importSnapshot(snap), true);
  });
});

describe('Phase 122 — Clothing, Accessories & Customisation', () => {
  it('supports store purchases, care, outfit CRUD, slot compatibility, weather comfort, and NPC outfit hints', () => {
    assert.equal(CLOTHING_STORES_122.length, 6);
    assert.ok(CLOTHING_STORE_CATALOG_122.length >= 6);

    const sys = new ClothingCustomisationPhase122();
    const item = CLOTHING_STORE_CATALOG_122.find((i) => !sys.isOwned(i.id))!;
    assert.ok(item);
    const buy = sys.purchaseItem(item.id, 10);
    assert.equal(buy.ok, true);
    assert.ok(buy.pricePaid < item.priceCredits);
    assert.equal(sys.isOwned(item.id), true);

    assert.equal(sys.washItem(item.id).ok, true);
    assert.equal(sys.repairItem(item.id).ok, true);
    const cond = sys.getCondition(item.id);
    assert.equal(cond.cleanlinessPct, 100);
    assert.equal(cond.conditionPct, 100);

    // Outfit CRUD
    const saved = sys.saveOutfit({
      characterId: 'phoenix',
      name: 'Bay Cruise',
      upperRef: 'bomber_jacket',
      lowerRef: 'denim_jeans',
      footwearRef: 'urban_sneakers',
      accessoryRefs: [],
    });
    assert.equal(saved.ok, true);
    assert.ok(saved.outfit);
    const oid = saved.outfit!.id;
    assert.equal(sys.renameOutfit(oid, 'Night Cruise').ok, true);
    const dup = sys.duplicateOutfit(oid);
    assert.equal(dup.ok, true);
    assert.equal(sys.deleteOutfit(oid).ok, true);

    // Story default outfit protection
    const def = sys.restoreDefaultOutfit('phoenix');
    assert.equal(sys.deleteOutfit(def.id).ok, false);

    // Accessory slot compatibility check
    const compatOk = areAccessoriesCompatible122([]);
    assert.equal(compatOk.compatible, true);

    // Weather comfort & NPC outfit hint
    const comfort = evaluateWeatherClothingComfort122('bomber_jacket', 'rain');
    assert.ok(['Optimal', 'Comfortable', 'Light Adjustment'].includes(comfort.rating));
    const npcHint = sys.resolveNpcOutfitHint('Police Officer', 'rain');
    assert.ok(npcHint.upper.length > 0);
  });
});

describe('Phase 123 — Character Animation & Interactive Actions', () => {
  it('resolves movement states, env targets, NPC routines, LOD tiers, blending, and interruption', () => {
    assert.equal(resolveMovementAnimState123({ speedMps: 0 }), 'idle');
    assert.equal(resolveMovementAnimState123({ speedMps: 1.5 }), 'walk');
    assert.equal(resolveMovementAnimState123({ speedMps: 3.0 }), 'jog');
    assert.equal(resolveMovementAnimState123({ speedMps: 5.0 }), 'run');
    assert.equal(resolveMovementAnimState123({ speedMps: 7.0 }), 'sprint');
    assert.equal(resolveMovementAnimState123({ speedMps: 0, crouching: true }), 'crouch');
    assert.equal(resolveMovementAnimState123({ speedMps: 2, airborne: true }), 'jump');
    assert.equal(resolveMovementAnimState123({ speedMps: 1.5, onStairs: true }), 'stairs');

    assert.equal(mapEnvironmentTargetToAction123('chair').action, 'sit');
    assert.equal(mapEnvironmentTargetToAction123('shop_counter').action, 'converse');
    assert.equal(mapNpcRoutineToAnim123('study at library').action, 'read_book');

    assert.equal(selectAnimationLod123(10).tier, 'near');
    assert.equal(selectAnimationLod123(50).tier, 'mid');
    assert.equal(selectAnimationLod123(100).tier, 'far');
    assert.equal(selectAnimationLod123(250).tier, 'culled');

    const ctrl = new CharacterAnimationController123();
    const a1 = ctrl.triggerAction('drink_eat', 'greet', 'relaxed');
    assert.equal(a1.action, 'drink_eat');
    const a2 = ctrl.updateMovement('run', 0.25);
    assert.equal(a2.movement, 'run');
    assert.equal(a2.action, 'none'); // movement interrupts low-priority action gracefully
    assert.ok(ctrl.getAuditSummary().gesturesAvailable > 0);
  });
});

describe('Phase 124 — Universal Vehicle Dashboard & Telemetry', () => {
  it('supports 11 vehicle categories, KM/H↔MPH conversion, heading wraparound, and zero false warnings', () => {
    const categories: DashboardVehicleCategory124[] = [
      'car', 'suv', 'sports', 'supercar', 'motorcycle', 'truck', 'bus', 'van', 'emergency', 'aircraft', 'boat',
    ];
    for (const c of categories) {
      assert.ok(resolveDashboardLayout124(c).length > 0);
    }

    assert.equal(convertSpeed124(100, 'KMH'), 100);
    assert.equal(convertSpeed124(100, 'MPH'), 62);

    const dash = new VehicleDashboardPhase124();
    const settings = dash.getSettings();

    // EV gets zero ICE-only warnings
    const evTel = buildVehicleDashboardTelemetry124({
      category: 'car',
      speedKmh: 60,
      isElectric: true,
      batteryPct: 80,
      engineHealthPct: 100,
      tyreHealthPct: 100,
      brakeHealthPct: 100,
      settings,
    });
    assert.equal(evTel.showRpm, false);
    assert.equal(evTel.fuelPct, null);
    assert.equal(evTel.warnings.length, 0);

    // Aircraft gets altitude and normalized heading, no tyre/door warnings
    const aeroTel = buildVehicleDashboardTelemetry124({
      category: 'aircraft',
      speedKmh: 320,
      altitudeM: 450,
      headingDeg: -30,
      doorOpen: true,
      tyreHealthPct: 10,
      settings,
    });
    assert.equal(aeroTel.showAltitudeM, 450);
    assert.equal(aeroTel.showHeadingDeg, 330);
    assert.equal(aeroTel.warnings.some((w) => w.id === 'tyre_pressure' || w.id === 'door_open'), false);

    // Low fuel & damage alerts fire accurately on ICE cars
    const alertTel = buildVehicleDashboardTelemetry124({
      category: 'sports',
      speedKmh: 120,
      fuelPct: 6,
      engineHealthPct: 25,
      settings,
    });
    assert.ok(alertTel.warnings.some((w) => w.id === 'low_fuel' && w.severity === 'red'));
    assert.ok(alertTel.warnings.some((w) => w.id === 'damage' && w.severity === 'red'));

    // Toggle unit & snapshot roundtrip
    assert.equal(dash.toggleSpeedUnit(), 'MPH');
    const restored = new VehicleDashboardPhase124();
    assert.equal(restored.importSnapshot(dash.exportSnapshot()), true);
    assert.equal(restored.getSettings().speedUnit, 'MPH');
  });
});

describe('Phase 125 — Vehicle Radio & 20 Fictional Stations', () => {
  it('preserves Song 001 real audio, keeps Song 002 source note honest, and handles playback/EQ/bulletins', () => {
    assert.equal(RADIO_STATIONS_125.length, 20);
    const uvfm = RADIO_STATIONS_125.find((s) => s.id === 'rad_01');
    const horizon = RADIO_STATIONS_125.find((s) => s.id === 'rad_10');
    assert.ok(uvfm);
    assert.equal(uvfm.hasRealAudioFile, true);
    assert.ok(uvfm.audioUrl && /run-into-the-unknown/i.test(uvfm.audioUrl));
    assert.ok(horizon);
    assert.match(horizon.sourceNote ?? '', /urbanverse-theme\.m4a/i);

    const others = RADIO_STATIONS_125.filter((s) => s.id !== 'rad_01' && s.id !== 'rad_10');
    assert.equal(others.length, 18);
    assert.ok(others.every((s) => s.hasRealAudioFile === false));

    const radio = new VehicleRadioPhase125();
    radio.setEnabled(true);
    radio.setVolume(0.8);
    assert.ok(radio.computeEffectiveVolume(true) > 0);
    assert.ok(radio.computeEffectiveVolume(false) < radio.computeEffectiveVolume(true));

    radio.toggleMute();
    assert.equal(radio.computeEffectiveVolume(true), 0);
    radio.toggleMute();

    const next = radio.nextStation();
    const prev = radio.prevStation();
    assert.notEqual(next.id, prev.id);

    radio.setEqPreset('bass_boost');
    radio.toggleFavourite('rad_05');
    radio.pushWorldEventBulletin('sports', 'Bay Sharks win 3-1!', 2);
    const st = radio.getState();
    assert.equal(st.eqPreset, 'bass_boost');
    assert.ok(st.favouriteStationIds.includes('rad_05'));
    assert.ok(st.bulletins.some((b) => b.headline.includes('Bay Sharks')));
  });
});

describe('Phase 126 — Vehicle Customisation & Garage', () => {
  it('supports 6 workshops, storage capacity, appearance, upgrades, physics multipliers, resale, and presets', () => {
    assert.equal(GARAGE_WORKSHOPS_126.length, 6);
    const garage = new VehicleCustomisationGaragePhase126();
    const vehs = garage.getVehicles();
    assert.ok(vehs.length >= 1);
    const v0 = vehs[0];

    assert.equal(garage.renameVehicle(v0.vehicleId, 'Bay Interceptor'), true);
    assert.equal(garage.applyAppearance(v0.vehicleId, { primaryColorHex: '#e11d48', finish: 'metallic' }).ok, true);

    const startEngine = garage.getVehicle(v0.vehicleId)!.upgrades.engine;
    const baseResale = estimateResaleValue126(garage.getVehicle(v0.vehicleId)!);
    const up = garage.installUpgrade(v0.vehicleId, 'engine', 10);
    assert.equal(up.ok, true);
    assert.equal(up.newLevel, startEngine + 1);

    const afterVeh = garage.getVehicle(v0.vehicleId)!;
    const muls = computeVehicleUpgradeMultipliers126(afterVeh);
    assert.ok(muls.topSpeedMul > 1);
    assert.ok(estimateResaleValue126(afterVeh) >= baseResale);

    const preset = garage.savePreset('Track Spec', v0.vehicleId);
    assert.ok(preset);
    assert.equal(garage.applyPreset(v0.vehicleId, preset!.id), true);

    // Retrieve and store
    assert.equal(garage.storeOrRetrieve(v0.vehicleId, null).ok, true);
    assert.equal(garage.storeOrRetrieve(v0.vehicleId, GARAGE_WORKSHOPS_126[0].id).ok, true);
  });
});

describe('Phase 127 — Public Transportation & Passenger Experience', () => {
  it('reuses Phase 34 routes/stops, supports tickets/passes, taxi bookings/ratings, and weather events', () => {
    assert.equal(BUS_CATEGORY_SPECS_127.length, 9);
    const transit = new PublicTransportExperiencePhase127();
    const net = transit.getNetworkSummary();
    assert.ok(net.routesCount > 0);
    assert.ok(net.stopsCount > 0);
    assert.ok(net.taxiStandsCount > 0);

    const passRes = transit.purchaseTicket({ type: 'day_pass', originName: 'Central', destinationName: 'Harbour', day: 1 });
    assert.equal(passRes.ok, true);
    assert.equal(transit.getActivePass(), 'day_pass');

    const freeRide = transit.purchaseTicket({ type: 'single', originName: 'Central', destinationName: 'Campus', day: 1 });
    assert.equal(freeRide.ok, true);
    assert.equal(freeRide.fare, 0);

    const taxi = transit.bookTaxi('Central Plaza', 'Vice Bay Airport', 5.0);
    assert.equal(taxi.ok, true);
    assert.equal(transit.rateTaxi(taxi.booking.id, 5), true);

    transit.stepTransitDay(2, 'storm');
    assert.ok(transit.getEvents().length > 0);
  });
});

describe('Phase 128 — Aviation, Airports & Operations', () => {
  it('reuses Phase 32 airports, runs 4 fictional airlines, delays in storm, and advances booking lifecycle', () => {
    assert.equal(FICTIONAL_AIRLINES_128.length, 4);
    const av = new AviationOperationsPhase128();
    const airports = av.getAirportsSummary();
    assert.ok(airports.length > 0);
    assert.ok(airports.every((a) => a.code.length > 0));

    const stormBoard = av.getScheduleBoard('storm');
    assert.ok(stormBoard.some((f) => f.status === 'Delayed'));

    const book = av.bookFlight('fl_1', 'clear');
    assert.equal(book.ok, true);
    assert.ok(book.booking);
    const bid = book.booking!.id;
    assert.equal(av.advanceBookingStage(bid).stage, 'checked_in');
    assert.equal(av.advanceBookingStage(bid).stage, 'boarded');
    assert.equal(av.advanceBookingStage(bid).stage, 'arrived');
    assert.ok(av.getCargoManifests().length > 0);
  });
});

describe('Phase 129 — Marine Transportation & Harbour Operations', () => {
  it('reuses Phase 33 marine facilities, supports 12 vessel categories, ferry tickets, rentals, and buoyancy math', () => {
    assert.equal(VESSEL_CATEGORIES_129.length, 12);
    const mar = new MarineOperationsPhase129();
    assert.ok(mar.getFacilitiesSummary().length > 0);

    const sch = mar.getFerrySchedule('clear');
    assert.ok(sch.length > 0);
    const ticket = mar.buyFerryTicket(sch[0].id, 'clear');
    assert.equal(ticket.ok, true);

    const r1 = mar.toggleBoatRental('Harbour Cruiser 32');
    assert.equal(r1.rented, true);
    const r2 = mar.toggleBoatRental('Harbour Cruiser 32');
    assert.equal(r2.rented, false);

    const calm = computeBuoyancyResponse129({ baseWaterY: 0, waveHeightM: 0.3, timeSec: 1.2, vesselStability: 0.8 });
    const rough = computeBuoyancyResponse129({ baseWaterY: 0, waveHeightM: 2.2, timeSec: 1.2, vesselStability: 0.8 });
    assert.ok(Math.abs(rough.pitchRad) > Math.abs(calm.pitchRad));
    assert.ok(mar.getFishStockKg() > 0);
  });
});

describe('Phase 130 — Traffic Intelligence & Road Infrastructure', () => {
  it('defines 13 road classes, 7 surfaces, adaptive signals, night amber flash, TMC feed, parking, and closures', () => {
    assert.equal(ROAD_CLASSES_130.length, 13);
    assert.equal(ROAD_SURFACES_130.length, 7);

    const tr = new TrafficIntelligencePhase130();
    const juncs = tr.getJunctions();
    assert.ok(juncs.length > 0);

    tr.cycleSignals(2); // Late night amber flash mode
    assert.ok(tr.getJunctions().some((j) => j.aspect === 'amber_flash'));

    assert.equal(tr.setEmergencyPriority(juncs[0].id, true), true);
    const feed = tr.getManagementCentreFeed(18, 'rain');
    assert.ok(feed.openParkingSpaces > 0);
    assert.ok(tr.getParking().length === 6);

    const closure = tr.addRoadClosure('Bayfront Causeway');
    assert.equal(closure.roadName, 'Bayfront Causeway');
    assert.equal(tr.toggleMaintenanceComplete(closure.id), true);

    const clearSafety = computeTrafficSafetyFactors130({ gameHour: 12, weather: 'clear', activeClosures: 0 });
    const wetSafety = computeTrafficSafetyFactors130({ gameHour: 22, weather: 'rain', activeClosures: 2 });
    assert.ok(wetSafety.speedScale < clearSafety.speedScale);
    assert.ok(wetSafety.safeFollowingGapM > clearSafety.safeFollowingGapM);
  });
});

describe('Phases 121–130 Unified Coordinator', () => {
  it('steps day idempotently, bridges sports headlines to radio bulletins, roundtrips snapshot, and does not start Phase 131', () => {
    const exp = new WorldExpansionPhase121To130();
    const s1 = exp.stepExpansionDay(1, { weather: 'rain', gameHour: 19, matchHeadline: 'Vice Bay Titans 2-0' });
    assert.equal(s1.settled, true);
    const sDup = exp.stepExpansionDay(1, { weather: 'clear' });
    assert.equal(sDup.settled, false);

    assert.ok(exp.radio.getState().bulletins.some((b) => b.headline.includes('Vice Bay Titans')));

    const audit = exp.getPhase121To130Audit();
    assert.equal(audit.phase131Started, false);
    assert.deepEqual(audit.phasesImplemented, [121, 122, 123, 124, 125, 126, 127, 128, 129, 130]);

    const snap = exp.exportSnapshot();
    const restored = new WorldExpansionPhase121To130();
    assert.equal(restored.importSnapshot(snap), true);
    assert.equal(restored.getCurrentDay(), 1);
  });
});
