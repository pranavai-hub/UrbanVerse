import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  LAGOON_REFLECTION_EXCLUDED_LAYER,
  LAGOON_WATER_CONSTANTS,
  OCEAN_WAVE_COMPONENTS,
  UNIFIED_LAKES_CATALOG,
  UNIFIED_WATERFALLS_CATALOG,
  UnifiedWaterDisturbanceRegistry,
  auditIslandRivers,
  computeAnimatedFoamFactor,
  computeLagoonReflectedCameraState,
  computeMarineVesselWaterSync,
  computeUnderwaterAtmosphere,
  computeWaterQualityTier,
  createLagoonPlanarReflectionPass,
  createProceduralLagoonNormalMap,
  createUnifiedOceanShaderMaterial,
  getSeaStateFromWeather,
  resolveLagoonReflectionConfig,
  sampleAnimatedCaustics,
  sampleOceanWaveHeightAndNormal,
  sampleRiverFlowAt,
  sampleWaterDepthAndSeafloor,
} from './unifiedWaterEngine';

describe('Phases 73–75: Unified Ocean, Rivers, Lakes, Waterfalls, Foam, Caustics & Underwater', () => {
  it('evaluates continuous multi-wave ocean heights with wind/storm scaling across chunk boundaries', () => {
    assert.ok(OCEAN_WAVE_COMPONENTS.length >= 5);
    const calm = getSeaStateFromWeather('clear', 6);
    const storm = getSeaStateFromWeather('storm', 48);
    assert.equal(calm.label, 'calm');
    assert.equal(storm.label, 'storm');
    assert.ok(storm.waveScale > calm.waveScale);

    // Identical world-coordinate evaluation guarantees seamless chunk boundaries
    const a = sampleOceanWaveHeightAndNormal(256.0, 128.0, 4.2, calm);
    const b = sampleOceanWaveHeightAndNormal(256.0, 128.0, 4.2, calm);
    assert.deepEqual(a, b);
    assert.ok(Math.abs(Math.hypot(a.normalX, a.normalY, a.normalZ) - 1) < 0.01);

    // Marine vessel pitch/roll/heave sync
    const vessel = computeMarineVesselWaterSync(120, 0, 0.4, 14, 4.5, 2.5, storm);
    assert.ok(Number.isFinite(vessel.heaveY));
    assert.ok(Math.abs(vessel.pitchRad) < 0.5);
    assert.ok(Math.abs(vessel.rollRad) < 0.5);
    assert.ok(vessel.wakeFoamIntensity > 0);
  });

  it('distinguishes shallow beach, coastal shelf, deep ocean, lakes, rivers, and dry land', () => {
    assert.equal(sampleWaterDepthAndSeafloor(0, 0).zone, 'dry_land');
    assert.equal(sampleWaterDepthAndSeafloor(70, 0).zone, 'shallow_beach');
    assert.equal(sampleWaterDepthAndSeafloor(130, 0).zone, 'coastal_shelf');
    assert.equal(sampleWaterDepthAndSeafloor(300, 0).zone, 'deep_ocean');
    const lake = sampleWaterDepthAndSeafloor(-10400, -6350);
    assert.equal(lake.zone, 'lake');
    assert.ok(lake.depthM > 0);
  });

  it('audits all rivers flow strictly downhill to the ocean and catalogs lakes & waterfalls', () => {
    const riverAudits = auditIslandRivers();
    assert.ok(riverAudits.length >= 4);
    for (const r of riverAudits) {
      assert.equal(
        r.flowsMonotonicallyDownhill,
        true,
        `River ${r.name} had ${r.uphillSegmentCount} uphill segment(s)`
      );
      assert.equal(r.connectsToOcean, true, `River ${r.name} must connect to ocean`);
      assert.ok(r.totalLengthM > 5000);
    }

    assert.ok(UNIFIED_LAKES_CATALOG.length >= 5);
    assert.ok(UNIFIED_WATERFALLS_CATALOG.length >= 4);
    for (const wf of UNIFIED_WATERFALLS_CATALOG) {
      assert.ok(wf.topY > wf.bottomY);
      assert.ok(wf.mistRadiusM > 0);
    }

    const flow = sampleRiverFlowAt(-13600, -7200);
    assert.equal(flow.inRiver, true);
    assert.ok(flow.speedMs > 0);
  });

  it('computes dynamic foam, caustics, quality tiers, underwater transition, and deduplicated disturbances', () => {
    const storm = getSeaStateFromWeather('storm', 45);
    const shoreFoam = computeAnimatedFoamFactor({
      crestFactor: 0.9,
      depthM: 0.6,
      elapsedSec: 1.0,
      seaState: storm,
      wakeIntensity: 0.5,
      waterfallProximity: 0.2,
    });
    assert.ok(shoreFoam > 0.5 && shoreFoam <= 1);

    const shallowCaustic = sampleAnimatedCaustics(10, 12, 1.5, 2.0, 0.7);
    const deepCaustic = sampleAnimatedCaustics(10, 12, 1.5, 30.0, 0.7);
    assert.ok(shallowCaustic >= 0 && shallowCaustic <= 1);
    assert.equal(deepCaustic, 0);

    assert.equal(computeWaterQualityTier(true, false), 'low');
    assert.equal(computeWaterQualityTier(false, true), 'medium');
    assert.equal(computeWaterQualityTier(false, false), 'high');

    const above = computeUnderwaterAtmosphere(4.0, -0.38, 0, 12);
    const below = computeUnderwaterAtmosphere(-3.5, -0.38, 3.12, 12);
    assert.equal(above.isSubmerged, false);
    assert.equal(below.isSubmerged, true);
    assert.ok(below.submergedBlend === 1);
    assert.ok(below.fogDensity > above.fogDensity);
    assert.ok(below.lightRayIntensity > 0);

    // Deduplicated disturbance registry never doubles up on the same sourceId
    const reg = new UnifiedWaterDisturbanceRegistry();
    reg.upsert({
      sourceId: 'player_swim',
      kind: 'character',
      x: 80,
      z: 0,
      radiusM: 8,
      strength: 0.8,
      forceX: 1,
      forceZ: 0,
      createdAtSec: 1.0,
      ttlSec: 1.0,
    });
    reg.upsert({
      sourceId: 'player_swim',
      kind: 'character',
      x: 80,
      z: 0,
      radiusM: 8,
      strength: 0.8,
      forceX: 1,
      forceZ: 0,
      createdAtSec: 1.1,
      ttlSec: 1.0,
    });
    assert.equal(reg.getActiveCount(), 1);
    const sample = reg.sampleNetDisturbanceAt(80, 0, 1.2);
    assert.equal(sample.activeCount, 1);
    assert.ok(sample.foamBoost > 0);
    reg.prune(3.0);
    assert.equal(reg.getActiveCount(), 0);

    // Calm lagoon water shader material creation, settings & disposal
    const shader = createUnifiedOceanShaderMaterial('low');
    assert.equal(shader.material.isMeshPhysicalMaterial, true);
    assert.equal(shader.material.fog, true);
    assert.equal(shader.material.toneMapped, true);
    assert.equal(shader.material.userData.isUnifiedLagoonWaterShader, true);
    assert.equal(shader.uniforms.uShallowColor.value.getHex(), 0x2f7f80);
    assert.equal(shader.uniforms.uDeepColor.value.getHex(), 0x0b3440);
    assert.equal(shader.uniforms.uTileSizeA.value, 6);
    assert.equal(shader.uniforms.uTileSizeB.value, 25);
    assert.equal(shader.uniforms.uScrollSpeedA.value, 0.03);
    assert.equal(shader.uniforms.uScrollSpeedB.value, 0.05);
    assert.equal(shader.uniforms.uFresnelF0.value, 0.02);
    assert.ok(LAGOON_WATER_CONSTANTS.maxCalmWaveAmplitudeM <= 0.05);

    const dirDot =
      LAGOON_WATER_CONSTANTS.scrollDirA[0] * LAGOON_WATER_CONSTANTS.scrollDirB[0] +
      LAGOON_WATER_CONSTANTS.scrollDirA[1] * LAGOON_WATER_CONSTANTS.scrollDirB[1];
    assert.ok(Math.abs(dirDot) < 0.3, 'Two normal maps should scroll in clearly different directions');

    const mapA = createProceduralLagoonNormalMap('fine_6m', 64);
    assert.equal(mapA.image.width, 64);
    assert.equal(mapA.image.height, 64);
    mapA.dispose();
    shader.dispose();
  });

  it('configures lagoon-only planar reflection with 1280x720 HalfFloat, phone halving + every-2nd-frame cadence, mirrored camera, and layer masking', () => {
    const desktopCfg = resolveLagoonReflectionConfig(false);
    assert.equal(desktopCfg.width, 1280);
    assert.equal(desktopCfg.height, 720);
    assert.equal(desktopCfg.updateIntervalFrames, 1);
    assert.equal(desktopCfg.waterHeight, -0.38);
    assert.equal(desktopCfg.distortionStrength, 0.02);
    assert.equal(desktopCfg.excludedLayer, LAGOON_REFLECTION_EXCLUDED_LAYER);

    const phoneCfg = resolveLagoonReflectionConfig(true);
    assert.equal(phoneCfg.width, 640);
    assert.equal(phoneCfg.height, 360);
    assert.equal(phoneCfg.updateIntervalFrames, 2);

    const mirrored = computeLagoonReflectedCameraState(
      [10, 4.62, -20],
      [0.8, -0.2, 0.5],
      [0, 1, 0],
      -0.38
    );
    assert.equal(mirrored.position[0], 10);
    assert.ok(Math.abs(mirrored.position[1] - -5.38) < 1e-6);
    assert.equal(mirrored.position[2], -20);
    assert.ok(Math.abs(mirrored.target[1] - -5.18) < 1e-6);
    assert.deepEqual(mirrored.up, [0, -1, 0]);

    const shader = createUnifiedOceanShaderMaterial('high');
    const pass = createLagoonPlanarReflectionPass(false, shader);
    const statsDesktop = pass.getStats();
    assert.equal(statsDesktop.width, 1280);
    assert.equal(statsDesktop.height, 720);
    assert.equal(statsDesktop.halfFloat, true);
    assert.equal(statsDesktop.updateIntervalFrames, 1);
    assert.equal(statsDesktop.distortionStrength, 0.02);
    assert.equal(shader.uniforms.uPlanarReflection.value, pass.renderTarget.texture);
    assert.equal(shader.uniforms.uReflectionNormalStrength.value, 0.02);
    assert.equal(pass.virtualCamera.layers.isEnabled(0), true);
    assert.equal(pass.virtualCamera.layers.isEnabled(LAGOON_REFLECTION_EXCLUDED_LAYER), false);

    pass.setPhoneMode(true);
    const statsPhone = pass.getStats();
    assert.equal(statsPhone.width, 640);
    assert.equal(statsPhone.height, 360);
    assert.equal(statsPhone.updateIntervalFrames, 2);

    pass.dispose();
    assert.equal(shader.uniforms.uPlanarReflection.value, null);
    shader.dispose();
  });
});
