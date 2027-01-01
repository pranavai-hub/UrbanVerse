import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_FOLLOW_LAMBDA,
  DEFAULT_CHARACTER_ZOOM_M,
  DEFAULT_VEHICLE_ZOOM_M,
  MAX_CAMERA_PITCH_RAD,
  MAX_CAMERA_ZOOM_M,
  MIN_CAMERA_PITCH_RAD,
  MIN_CAMERA_ZOOM_M,
  STAGE1_CAMERA_FOV,
  clampCameraPitchRad,
  clampCameraZoomDist,
  globalCameraManager,
} from '../camera/CameraManager';
import {
  PHASE1_SHADOW_BIAS,
  PHASE1_SHADOW_FAR_M,
  PHASE1_SHADOW_FRUSTUM_RADIUS_M,
  PHASE1_SHADOW_NORMAL_BIAS,
  PHASE1_SHADOW_RADIUS,
  PHASE1_SUN_OFFSET,
  computeGlobalLightingFrame,
  resolveDualSunShadowConfig,
} from './globalLightingSystem';
import { computeAtmosphericFrame } from './worldAtmosphereSystem';

test('Stage 1 light calibration: warm sun #ffdcae (~2.4), weak sky light (#a9c8f5 / #5d5136 ~0.34), exposure ~0.8', () => {
  const frame = computeGlobalLightingFrame({
    worldHour: 12.5,
    cloudCoverage: 0,
    rainIntensity: 0,
    fogDensityNorm: 0.02,
  });

  assert.equal(frame.sunColorHex, 0xffdcae);
  assert.ok(frame.sunIntensity >= 2.2 && frame.sunIntensity <= 2.6, `sunIntensity=${frame.sunIntensity}`);
  assert.equal(frame.hemiSkyColorHex, 0xa9c8f5);
  assert.equal(frame.hemiGroundColorHex, 0x5d5136);
  assert.ok(frame.hemiIntensity >= 0.3 && frame.hemiIntensity <= 0.38, `hemiIntensity=${frame.hemiIntensity}`);
  assert.ok(frame.exposure >= 0.76 && frame.exposure <= 0.84, `exposure=${frame.exposure}`);
});

test('Stage 1 haze matches #b4cbe4 in clear daytime atmosphere', () => {
  const lighting = computeGlobalLightingFrame({
    worldHour: 12.5,
    cloudCoverage: 0,
    rainIntensity: 0,
    fogDensityNorm: 0.02,
  });
  const atmo = computeAtmosphericFrame({
    worldX: 0,
    worldZ: 14,
    cameraAltitudeM: 4,
    lighting,
    weather: {
      activeCondition: 'clear',
      cloudCoverage: 0,
      rainIntensity: 0,
      snowIntensity: 0,
      fogDensity: 0.0005,
      windSpeedMs: 2.5,
      windDirectionRad: 0.4,
      lightningFlash: 0,
      thunderTriggered: false,
      temperatureC: 24,
      wetness: 0,
      surfaceGripFactor: 1,
      isIndoorsSheltered: false,
      activeRainParticles: 0,
      isSnow: false,
      puddleLevel: 0,
      visibilityM: 2200,
    } as never,
  });

  const r = (atmo.fogColorHex >> 16) & 255;
  const g = (atmo.fogColorHex >> 8) & 255;
  const b = atmo.fogColorHex & 255;
  assert.ok(Math.abs(r - 0xb4) <= 14, `fog R=${r}`);
  assert.ok(Math.abs(g - 0xcb) <= 14, `fog G=${g}`);
  assert.ok(Math.abs(b - 0xe4) <= 14, `fog B=${b}`);
});

test('Stage 1 camera: FOV 50 third-person, zoom clamped strictly 2 m to 30 m', () => {
  assert.equal(STAGE1_CAMERA_FOV, 50);
  assert.equal(MIN_CAMERA_ZOOM_M, 2.0);
  assert.equal(MAX_CAMERA_ZOOM_M, 30.0);
  assert.equal(clampCameraZoomDist(0.2), 2.0);
  assert.equal(clampCameraZoomDist(99), 30.0);
  assert.equal(clampCameraZoomDist(DEFAULT_CHARACTER_ZOOM_M), DEFAULT_CHARACTER_ZOOM_M);

  const closePose = globalCameraManager.computeDesiredPose({
    inVehicle: false,
    insideBuildingName: null,
    actorPos: { x: 0, y: 0, z: 14 },
    carPos: { x: 3, y: 0, z: 11 },
    carHeading: Math.PI,
    carSpeed: 0,
    vehicleCategory: 'Sports Car',
    perspective: 'chase',
    camYaw: 0,
    camPitch: 0.25,
    moveSpeed: 0,
    isSprinting: false,
    grounded: true,
    isSwimming: false,
    buildings: [],
    camZoomDist: 0.5,
  });
  const farPose = globalCameraManager.computeDesiredPose({
    inVehicle: false,
    insideBuildingName: null,
    actorPos: { x: 0, y: 0, z: 14 },
    carPos: { x: 3, y: 0, z: 11 },
    carHeading: Math.PI,
    carSpeed: 0,
    vehicleCategory: 'Sports Car',
    perspective: 'chase',
    camYaw: 0,
    camPitch: 0.25,
    moveSpeed: 0,
    isSprinting: false,
    grounded: true,
    isSwimming: false,
    buildings: [],
    camZoomDist: 45,
  });

  const closeDist = Math.hypot(
    closePose.position.x - closePose.lookAt.x,
    closePose.position.z - closePose.lookAt.z
  );
  const farDist = Math.hypot(
    farPose.position.x - farPose.lookAt.x,
    farPose.position.z - farPose.lookAt.z
  );

  assert.equal(closePose.fov, 50);
  assert.equal(farPose.fov, 50);
  assert.equal(DEFAULT_CHARACTER_ZOOM_M, 6.0);
  assert.equal(DEFAULT_VEHICLE_ZOOM_M, 9.0);
  assert.equal(MIN_CAMERA_PITCH_RAD, 0.0);
  assert.equal(MAX_CAMERA_PITCH_RAD, 1.3);
  assert.equal(CAMERA_FOLLOW_LAMBDA, 7.0);
  assert.equal(clampCameraPitchRad(-0.5), 0.0);
  assert.equal(clampCameraPitchRad(2.2), 1.3);
  assert.equal(closePose.lookAt.y, 1.35);
  assert.ok(closeDist >= 1.5 && closeDist <= 3.0, `closeDist=${closeDist}`);
  assert.ok(farDist >= 24 && farDist <= 30.5, `farDist=${farDist}`);

  const drivePose = globalCameraManager.computeDesiredPose({
    inVehicle: true,
    insideBuildingName: null,
    actorPos: { x: 0, y: 0, z: 14 },
    carPos: { x: 0, y: 0, z: 10 },
    carHeading: Math.PI,
    carSpeed: 0,
    vehicleCategory: 'Sports Car',
    perspective: 'chase',
    camYaw: 0,
    camPitch: 0.2,
    moveSpeed: 0,
    isSprinting: false,
    grounded: true,
    isSwimming: false,
    buildings: [],
  });
  assert.equal(drivePose.lookAt.y, 1.2);
  const driveDist = Math.hypot(
    drivePose.position.x - drivePose.lookAt.x,
    drivePose.position.z - drivePose.lookAt.z,
    drivePose.position.y - drivePose.lookAt.y
  );
  assert.ok(Math.abs(driveDist - 9.0) < 0.35, `driveDist=${driveDist}`);

  assert.deepEqual(PHASE1_SUN_OFFSET, { x: 28, y: 24, z: 12 });
  const cfg = resolveDualSunShadowConfig('High', false, false);
  assert.equal(cfg.near.mapSize, 2048);
  assert.equal(cfg.near.frustumRadiusM, PHASE1_SHADOW_FRUSTUM_RADIUS_M);
  assert.equal(cfg.near.farM, PHASE1_SHADOW_FAR_M);
  assert.equal(cfg.near.bias, PHASE1_SHADOW_BIAS);
  assert.equal(cfg.near.normalBias, PHASE1_SHADOW_NORMAL_BIAS);
  assert.equal(cfg.near.pcfRadius, PHASE1_SHADOW_RADIUS);
});
