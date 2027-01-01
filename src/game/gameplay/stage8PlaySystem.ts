import { BoundingBox2D } from '../../types/game';
import { STAGE5_SHOP_DEFS, Stage5ShopDef, Stage5ShopKey } from '../world/stage5BuildingsAndShops';

/**
 * STAGE 8 — PLAY: MOVEMENT SPEEDS, SOLID COLLISIONS, BENCH/AUTO/CAR,
 * GREETING + SHOP DIRECTIONS, AND ₹2000 WALLET / SHOP PURCHASES.
 */

export const STAGE8_WALK_SPEED_MPS = 1.4;
export const STAGE8_RUN_SPEED_MPS = 4.0;
export const STAGE8_STARTING_WALLET_INR = 2000;

export interface Stage8PurchasedItem {
  shopKey: Stage5ShopKey;
  itemName: string;
  priceInr: number;
}

export interface Stage8WalletState {
  walletInr: number;
  bagCount: number;
  items: Stage8PurchasedItem[];
}

export interface Stage8CircleCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface Stage8Bench {
  id: string;
  label: string;
  x: number;
  z: number;
  facingRad: number;
  seatY: number;
}

export const STAGE8_BENCHES: ReadonlyArray<Stage8Bench> = [
  { id: 's8_bench_market_n', label: 'Market Bench North', x: -67.6, z: -22.2, facingRad: Math.PI / 2, seatY: 0.5 },
  { id: 's8_bench_market_s', label: 'Market Bench South', x: -67.6, z: 15.6, facingRad: Math.PI / 2, seatY: 0.5 },
  { id: 's8_bench_park_w', label: 'Bayview Park Bench West', x: 22.8, z: 20.5, facingRad: Math.PI / 2, seatY: 0.5 },
  { id: 's8_bench_park_e', label: 'Bayview Park Bench East', x: 31.2, z: 20.5, facingRad: -Math.PI / 2, seatY: 0.5 },
];

export const STAGE8_RESIDENT_NAMES: ReadonlyArray<string> = [
  'Aarav Mehta',
  'Priya Nair',
  'Rohan Kulkarni',
  'Meera Iyer',
  'Vikram Rao',
  'Ananya Desai',
  'Kabir Sharma',
  'Sneha Joshi',
];

export function createInitialWalletState(): Stage8WalletState {
  return {
    walletInr: STAGE8_STARTING_WALLET_INR,
    bagCount: 0,
    items: [],
  };
}

export function purchaseShopItem(
  state: Stage8WalletState,
  shopKey: Stage5ShopKey,
  itemName: string,
  priceInr: number
): { ok: boolean; nextState: Stage8WalletState; message: string } {
  const cleanPrice = Math.round(Number(priceInr));
  if (!Number.isFinite(cleanPrice) || cleanPrice <= 0) {
    return { ok: false, nextState: state, message: 'Invalid item price.' };
  }
  if (state.walletInr < cleanPrice) {
    return {
      ok: false,
      nextState: state,
      message: `Not enough rupees for ${itemName} (need ₹${cleanPrice}, have ₹${state.walletInr}).`,
    };
  }
  const nextState: Stage8WalletState = {
    walletInr: state.walletInr - cleanPrice,
    bagCount: state.bagCount + 1,
    items: [...state.items, { shopKey, itemName, priceInr: cleanPrice }],
  };
  return {
    ok: true,
    nextState,
    message: `Bought ${itemName} for ₹${cleanPrice}. Wallet: ₹${nextState.walletInr}.`,
  };
}

export function resolveSolidCircleObstacles(
  x: number,
  z: number,
  playerRadius: number,
  obstacles: ReadonlyArray<Stage8CircleCollider>
): { x: number; z: number; collided: boolean } {
  let px = x;
  let pz = z;
  let collided = false;
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const minDist = playerRadius + o.radius;
    const dx = px - o.x;
    const dz = pz - o.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist) {
      const dist = Math.sqrt(dSq);
      if (dist < 1e-4) {
        px += minDist;
      } else {
        const push = (minDist - dist) / dist;
        px += dx * push;
        pz += dz * push;
      }
      collided = true;
    }
  }
  return { x: px, z: pz, collided };
}

export function resolveSolidAabbWalls(
  x: number,
  z: number,
  playerRadius: number,
  walls: ReadonlyArray<BoundingBox2D>
): { x: number; z: number; collided: boolean } {
  let px = x;
  let pz = z;
  let collided = false;
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    const closestX = Math.max(w.minX, Math.min(w.maxX, px));
    const closestZ = Math.max(w.minZ, Math.min(w.maxZ, pz));
    const dx = px - closestX;
    const dz = pz - closestZ;
    const dSq = dx * dx + dz * dz;
    if (dSq < playerRadius * playerRadius) {
      const dist = Math.sqrt(dSq);
      if (dist > 1e-4) {
        const push = (playerRadius - dist) / dist;
        px += dx * push;
        pz += dz * push;
      } else {
        const penL = px - w.minX;
        const penR = w.maxX - px;
        const penT = pz - w.minZ;
        const penB = w.maxZ - pz;
        const minPen = Math.min(penL, penR, penT, penB);
        if (minPen === penL) px = w.minX - playerRadius;
        else if (minPen === penR) px = w.maxX + playerRadius;
        else if (minPen === penT) pz = w.minZ - playerRadius;
        else pz = w.maxZ + playerRadius;
      }
      collided = true;
    }
  }
  return { x: px, z: pz, collided };
}

export function findNearestStage8Bench(
  x: number,
  z: number,
  maxDistM = 2.8
): Stage8Bench | null {
  let best: Stage8Bench | null = null;
  let bestDist = maxDistM;
  for (const b of STAGE8_BENCHES) {
    const d = Math.hypot(x - b.x, z - b.z);
    if (d <= bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}

export function findNearestStage8Shop(
  x: number,
  z: number,
  maxDistM = 7.2
): Stage5ShopDef | null {
  let best: Stage5ShopDef | null = null;
  let bestDist = maxDistM;
  for (const s of STAGE5_SHOP_DEFS) {
    const d = Math.hypot(x - s.centerX, z - s.centerZ);
    if (d <= bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

function compassDirection(dx: number, dz: number): string {
  const angle = (Math.atan2(dx, -dz) * 180) / Math.PI; // 0 = N (+X = E, -Z = N)
  const norm = (angle + 360) % 360;
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  return dirs[Math.round(norm / 45) % 8];
}

export interface Stage8GreetingPayload {
  speakerName: string;
  targetShopKey: Stage5ShopKey;
  distanceM: number;
  direction: string;
  line: string;
}

export function buildStage8ShopDirection(
  fromX: number,
  fromZ: number,
  speakerName: string,
  shopKey: Stage5ShopKey
): Stage8GreetingPayload {
  const shop = STAGE5_SHOP_DEFS.find((s) => s.key === shopKey) || STAGE5_SHOP_DEFS[0];
  const dx = shop.centerX - fromX;
  const dz = shop.centerZ - fromZ;
  const distanceM = Math.max(1, Math.round(Math.hypot(dx, dz)));
  const direction = compassDirection(dx, dz);
  return {
    speakerName,
    targetShopKey: shop.key,
    distanceM,
    direction,
    line: `Hi, I'm ${speakerName}! ${shop.label} is about ${distanceM} m ${direction} along West Highway Market.`,
  };
}

export type Stage8CarEntryStage =
  | 'walk_to_door'
  | 'open_door'
  | 'step_in_left_foot'
  | 'step_in_right_foot'
  | 'sit_close_door'
  | 'hands_on_wheel';

/**
 * Maps normalized vehicle entry progress (0..1) to an explicit no-clip staged sequence.
 * Reverse progress (1..0) produces the exact reverse exit sequence.
 */
export function resolveCarEntryAnimationPose(progress01: number): {
  stage: Stage8CarEntryStage;
  doorOpenRatio: number;
  seatBlend: number;
  handOnWheelBlend: number;
  leftFootBlend: number;
  rightFootBlend: number;
} {
  const t = Math.max(0, Math.min(1, Number.isFinite(progress01) ? progress01 : 0));
  if (t < 0.2) {
    return {
      stage: 'walk_to_door',
      doorOpenRatio: 0,
      seatBlend: 0,
      handOnWheelBlend: 0,
      leftFootBlend: 0,
      rightFootBlend: 0,
    };
  }
  if (t < 0.38) {
    const f = (t - 0.2) / 0.18;
    return {
      stage: 'open_door',
      doorOpenRatio: f,
      seatBlend: 0,
      handOnWheelBlend: 0,
      leftFootBlend: 0,
      rightFootBlend: 0,
    };
  }
  if (t < 0.56) {
    const f = (t - 0.38) / 0.18;
    return {
      stage: 'step_in_left_foot',
      doorOpenRatio: 1,
      seatBlend: f * 0.35,
      handOnWheelBlend: 0,
      leftFootBlend: f,
      rightFootBlend: 0,
    };
  }
  if (t < 0.74) {
    const f = (t - 0.56) / 0.18;
    return {
      stage: 'step_in_right_foot',
      doorOpenRatio: 1,
      seatBlend: 0.35 + f * 0.5,
      handOnWheelBlend: 0,
      leftFootBlend: 1,
      rightFootBlend: f,
    };
  }
  if (t < 0.9) {
    const f = (t - 0.74) / 0.16;
    return {
      stage: 'sit_close_door',
      doorOpenRatio: 1 - f,
      seatBlend: 0.85 + f * 0.15,
      handOnWheelBlend: f * 0.55,
      leftFootBlend: 1,
      rightFootBlend: 1,
    };
  }
  return {
    stage: 'hands_on_wheel',
    doorOpenRatio: 0,
    seatBlend: 1,
    handOnWheelBlend: 0.55 + ((t - 0.9) / 0.1) * 0.45,
    leftFootBlend: 1,
    rightFootBlend: 1,
  };
}
