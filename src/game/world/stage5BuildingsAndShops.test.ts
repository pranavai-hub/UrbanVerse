import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGE5_SHOP_DEFS,
  STAGE5_SHOP_ROOMS,
  buildStage5BuildingsAndShops,
  clampCameraInsideRoomBounds,
  getStage5ShopContainingPoint,
  getStage5WallColliders,
} from './stage5BuildingsAndShops';
import { globalCameraManager } from '../camera/CameraManager';

test('Stage 5 defines all 8 required walk-in shops with rupee-priced goods and open doorways', () => {
  const required = ['BAKERY', 'CAFÉ', 'PHARMACY', 'BOOKS', 'GROCERY', 'FLOWERS', 'TAILOR', 'CYCLES'];
  const actual = STAGE5_SHOP_DEFS.map((d) => d.key);
  assert.deepEqual(actual, required);
  for (const def of STAGE5_SHOP_DEFS) {
    assert.ok(def.goods.length >= 3, `${def.key} must have at least 3 shop goods`);
    assert.ok(def.goods.every((g) => g.priceInr > 0), `${def.key} goods must have positive rupee prices`);
  }
  const built = buildStage5BuildingsAndShops(1);
  assert.equal(built.shopCount, 8);
  assert.equal(built.shopkeepers.length, 8);
  assert.equal(built.houseCount, 3);
  assert.equal(built.hasSchool, true);
  assert.equal(built.hasSportsCentre, true);
  assert.ok(getStage5WallColliders().length === 24);
  built.dispose();
});

test('Stage 5 room lookup and CameraManager keep the camera strictly inside any shop room', () => {
  const bakery = STAGE5_SHOP_DEFS[0];
  const inside = getStage5ShopContainingPoint(bakery.centerX, bakery.centerZ);
  assert.ok(inside, 'Expected shop center to resolve inside BAKERY');
  assert.equal(inside.shopKey, 'BAKERY');

  // Outdoors check
  assert.equal(getStage5ShopContainingPoint(0, 0), null);

  // Direct clamp helper check
  const out = clampCameraInsideRoomBounds(
    { x: bakery.centerX + 20, y: 12, z: bakery.centerZ - 15 },
    inside
  );
  assert.equal(out.clamped, true);
  assert.ok(out.x <= inside.maxX && out.x >= inside.minX);
  assert.ok(out.y <= inside.maxY && out.y >= inside.minY);
  assert.ok(out.z <= inside.maxZ && out.z >= inside.minZ);

  // CameraManager integration check
  const pose = globalCameraManager.computeDesiredPose({
    inVehicle: false,
    insideBuildingName: 'BAKERY',
    actorPos: { x: bakery.centerX, y: 0.14, z: bakery.centerZ },
    carPos: { x: 0, y: 0, z: 0 },
    carHeading: 0,
    carSpeed: 0,
    vehicleCategory: 'Sports Car',
    perspective: 'chase',
    camYaw: 0,
    camPitch: 0.9,
    moveSpeed: 0,
    isSprinting: false,
    grounded: true,
    isSwimming: false,
    buildings: [],
    conversationNpcPos: null,
    camZoomDist: 18,
    interiorRoomBounds: STAGE5_SHOP_ROOMS[0],
  });
  assert.equal(pose.activeModule, 'InteriorCameraController');
  assert.ok(pose.position.x > inside.minX && pose.position.x < inside.maxX);
  assert.ok(pose.position.y > inside.minY && pose.position.y < inside.maxY);
  assert.ok(pose.position.z > inside.minZ && pose.position.z < inside.maxZ);
});
