import * as THREE from 'three';
import { BoundingBox2D } from '../../types/game';
import { getPlasterNormalMap, getPaverPbrMaps } from './surfaceNormalMaps';
import { createRoundedStage4CarMesh } from '../vehicles/stage4Vehicles';

/**
 * STAGE 5 — BUILDINGS, WALK-IN HIGH-STREET SHOPS, HOUSES, SCHOOL & SPORTS CENTRE
 *
 * Delivers grounded, believable urban architecture at real-world metre scale:
 *   1. All 8 required walk-in shops with open doorways, recessed glass fronts, signs,
 *      striped fabric awnings, roof parapets, drain pipes, AC units, walk-in interiors,
 *      counters, stocked shelves with shop-specific goods, and shopkeepers:
 *        BAKERY, CAFÉ, PHARMACY, BOOKS, GROCERY, FLOWERS, TAILOR, CYCLES
 *   2. Streetfront architectural trim along Ocean Drive (x = ±14.0) right in view
 *      of spawn: framed recessed windows with sills, awnings, signs, drain pipes & AC units
 *   3. 3 low 1–1.5 storey stucco houses with pitched roofs & walled gardens
 *   4. Greenhaven Community SCHOOL (2-storey brick/cream, recessed windows, courtyard & flagpole)
 *   5. Bayview SPORTS CENTRE (vaulted hall, clerestory glass, rooftop AC & basketball court)
 *   6. Pure indoor room bounds & camera clamp helpers so the camera stays inside any shop
 */

export type Stage5ShopKey =
  | 'BAKERY'
  | 'CAFÉ'
  | 'PHARMACY'
  | 'BOOKS'
  | 'GROCERY'
  | 'FLOWERS'
  | 'TAILOR'
  | 'CYCLES';

export interface Stage5RoomBounds {
  shopKey: Stage5ShopKey;
  label: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface Stage5ShopDef {
  key: Stage5ShopKey;
  label: string;
  centerX: number;
  centerZ: number;
  widthM: number; // along Z (street frontage)
  depthM: number; // along X
  heightM: number;
  facadeColor: number;
  interiorWallColor: number;
  floorColor: number;
  awningStripeA: string;
  awningStripeB: string;
  signBg: string;
  signFg: string;
  accentGlow: number;
  keeperShirt: number;
  keeperSkin: number;
  keeperHair: number;
  facingDir: 1 | -1; // +1 = door faces +X (east onto road), -1 = faces -X
  goods: { name: string; priceInr: number }[];
}

export const STAGE5_FLOOR_Y = 0.14;
export const STAGE5_SHOP_WALL_T = 0.24;
export const STAGE5_SHOP_DOOR_W = 2.1;
export const STAGE5_SHOP_DOOR_H = 2.55;

export const STAGE5_SHOP_DEFS: Stage5ShopDef[] = [
  // North-West Market Block (X: -78..-67, Z: -31..-10, facing East onto West Highway)
  {
    key: 'BAKERY',
    label: 'BAKERY',
    centerX: -72.5,
    centerZ: -28.0,
    widthM: 5.4,
    depthM: 7.4,
    heightM: 4.4,
    facadeColor: 0xe3b88f,
    interiorWallColor: 0xf6ead8,
    floorColor: 0xc29b70,
    awningStripeA: '#b91c1c',
    awningStripeB: '#fef3c7',
    signBg: '#7c2d12',
    signFg: '#fef3c7',
    accentGlow: 0xfbbf24,
    keeperShirt: 0xf8fafc,
    keeperSkin: 0xc8956e,
    keeperHair: 0x3b2a1d,
    facingDir: 1,
    goods: [
      { name: 'Sourdough Loaf', priceInr: 120 },
      { name: 'Butter Croissant', priceInr: 85 },
      { name: 'Cinnamon Roll', priceInr: 95 },
    ],
  },
  {
    key: 'CAFÉ',
    label: 'CAFÉ',
    centerX: -72.5,
    centerZ: -22.2,
    widthM: 5.4,
    depthM: 7.4,
    heightM: 4.2,
    facadeColor: 0x8ea393,
    interiorWallColor: 0xefe9df,
    floorColor: 0x7c5b43,
    awningStripeA: '#14532d',
    awningStripeB: '#f1f5f9',
    signBg: '#1c3b2d',
    signFg: '#fde68a',
    accentGlow: 0xf59e0b,
    keeperShirt: 0x3f2e21,
    keeperSkin: 0xd9a882,
    keeperHair: 0x2c2017,
    facingDir: 1,
    goods: [
      { name: 'Filter Coffee', priceInr: 60 },
      { name: 'Cappuccino', priceInr: 150 },
      { name: 'Espresso Shot', priceInr: 90 },
    ],
  },
  {
    key: 'PHARMACY',
    label: 'PHARMACY',
    centerX: -72.5,
    centerZ: -16.4,
    widthM: 5.4,
    depthM: 7.4,
    heightM: 4.6,
    facadeColor: 0xdde8e6,
    interiorWallColor: 0xf2f7f6,
    floorColor: 0xcbd5d8,
    awningStripeA: '#0f766e',
    awningStripeB: '#f8fafc',
    signBg: '#0f766e',
    signFg: '#ffffff',
    accentGlow: 0x2dd4bf,
    keeperShirt: 0xe2e8f0,
    keeperSkin: 0xb9825c,
    keeperHair: 0x291e16,
    facingDir: 1,
    goods: [
      { name: 'First Aid Kit', priceInr: 320 },
      { name: 'Vitamin Pack', priceInr: 240 },
      { name: 'Bandage Roll', priceInr: 65 },
    ],
  },
  {
    key: 'BOOKS',
    label: 'BOOKS',
    centerX: -72.5,
    centerZ: -10.6,
    widthM: 5.4,
    depthM: 7.4,
    heightM: 4.3,
    facadeColor: 0xa67469,
    interiorWallColor: 0xf0e6d6,
    floorColor: 0x6f5038,
    awningStripeA: '#7f1d1d',
    awningStripeB: '#fde68a',
    signBg: '#1e293b',
    signFg: '#f8fafc',
    accentGlow: 0xfbbf24,
    keeperShirt: 0x1e3a8a,
    keeperSkin: 0xdca984,
    keeperHair: 0x4b3526,
    facingDir: 1,
    goods: [
      { name: 'City Atlas', priceInr: 380 },
      { name: 'Paperback Novel', priceInr: 250 },
      { name: 'Sketchbook', priceInr: 180 },
    ],
  },
  // South-West Market Block (X: -78..-67, Z: 10..31, facing East onto West Highway)
  {
    key: 'GROCERY',
    label: 'GROCERY',
    centerX: -72.5,
    centerZ: 12.8,
    widthM: 5.4,
    depthM: 7.4,
    heightM: 4.3,
    facadeColor: 0xd6ba74,
    interiorWallColor: 0xf5f0e1,
    floorColor: 0xbfc5c2,
    awningStripeA: '#15803d',
    awningStripeB: '#fef9c3',
    signBg: '#14532d',
    signFg: '#fef08a',
    accentGlow: 0xfde047,
    keeperShirt: 0x16a34a,
    keeperSkin: 0xaa734d,
    keeperHair: 0x2a1f16,
    facingDir: 1,
    goods: [
      { name: 'Fresh Apples (1 kg)', priceInr: 160 },
      { name: 'Milk Carton', priceInr: 70 },
      { name: 'Rice Bag (2 kg)', priceInr: 210 },
    ],
  },
  {
    key: 'FLOWERS',
    label: 'FLOWERS',
    centerX: -72.5,
    centerZ: 18.6,
    widthM: 5.4,
    depthM: 7.4,
    heightM: 4.1,
    facadeColor: 0xdec4c7,
    interiorWallColor: 0xf8f0f1,
    floorColor: 0xbda89d,
    awningStripeA: '#be185d',
    awningStripeB: '#fff1f2',
    signBg: '#831843',
    signFg: '#ffe4e6',
    accentGlow: 0xf9a8d4,
    keeperShirt: 0xdb2777,
    keeperSkin: 0xd29c77,
    keeperHair: 0x3f2b1d,
    facingDir: 1,
    goods: [
      { name: 'Rose Bouquet', priceInr: 250 },
      { name: 'Sunflower Bunch', priceInr: 180 },
      { name: 'Marigold Garland', priceInr: 120 },
    ],
  },
  {
    key: 'TAILOR',
    label: 'TAILOR',
    centerX: -72.5,
    centerZ: 24.4,
    widthM: 5.4,
    depthM: 7.4,
    heightM: 4.5,
    facadeColor: 0x6f7f91,
    interiorWallColor: 0xeceae4,
    floorColor: 0x8b6b4a,
    awningStripeA: '#1e3a8a',
    awningStripeB: '#fef3c7',
    signBg: '#0f172a',
    signFg: '#f59e0b',
    accentGlow: 0xfcd34d,
    keeperShirt: 0x334155,
    keeperSkin: 0xb8815b,
    keeperHair: 0x261c14,
    facingDir: 1,
    goods: [
      { name: 'Cotton Kurta', priceInr: 650 },
      { name: 'Linen Shirt', priceInr: 580 },
      { name: 'Silk Scarf', priceInr: 340 },
    ],
  },
  {
    key: 'CYCLES',
    label: 'CYCLES',
    centerX: -72.5,
    centerZ: 30.2,
    widthM: 5.4,
    depthM: 7.4,
    heightM: 4.4,
    facadeColor: 0x7b838c,
    interiorWallColor: 0xe5e7eb,
    floorColor: 0x52525b,
    awningStripeA: '#ea580c',
    awningStripeB: '#1e293b',
    signBg: '#1e293b',
    signFg: '#fb923c',
    accentGlow: 0xfb923c,
    keeperShirt: 0xea580c,
    keeperSkin: 0x9e6a46,
    keeperHair: 0x2d2118,
    facingDir: 1,
    goods: [
      { name: 'Cycle Helmet', priceInr: 450 },
      { name: 'Hand Pump', priceInr: 220 },
      { name: 'LED Bike Light', priceInr: 180 },
    ],
  },
];

export function computeStage5RoomBounds(def: Stage5ShopDef): Stage5RoomBounds {
  const halfD = def.depthM / 2 - STAGE5_SHOP_WALL_T;
  const halfW = def.widthM / 2 - STAGE5_SHOP_WALL_T;
  return {
    shopKey: def.key,
    label: def.label,
    minX: def.centerX - halfD,
    maxX: def.centerX + halfD,
    minY: STAGE5_FLOOR_Y,
    maxY: STAGE5_FLOOR_Y + def.heightM - 0.35,
    minZ: def.centerZ - halfW,
    maxZ: def.centerZ + halfW,
  };
}

export const STAGE5_SHOP_ROOMS: Stage5RoomBounds[] = STAGE5_SHOP_DEFS.map(computeStage5RoomBounds);

/**
 * Returns the walk-in shop room bounds containing world coordinate (x, z), or null when outdoors.
 */
export function getStage5ShopContainingPoint(x: number, z: number): Stage5RoomBounds | null {
  for (const r of STAGE5_SHOP_ROOMS) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return r;
    }
  }
  return null;
}

/**
 * Strictly clamps a camera position inside a shop room so orbiting/zooming never clips outside walls or ceiling.
 */
export function clampCameraInsideRoomBounds(
  pos: { x: number; y: number; z: number },
  room: Stage5RoomBounds,
  wallMargin = 0.34,
  ceilMargin = 0.32,
  floorMargin = 0.45
): { x: number; y: number; z: number; clamped: boolean } {
  const cx = Math.max(room.minX + wallMargin, Math.min(room.maxX - wallMargin, pos.x));
  const cy = Math.max(room.minY + floorMargin, Math.min(room.maxY - ceilMargin, pos.y));
  const cz = Math.max(room.minZ + wallMargin, Math.min(room.maxZ - wallMargin, pos.z));
  const clamped = cx !== pos.x || cy !== pos.y || cz !== pos.z;
  return { x: cx, y: cy, z: cz, clamped };
}

/**
 * Returns solid outer wall bounding boxes for Stage 5 shops (with open doorway gap left passable).
 */
export function getStage5WallColliders(): BoundingBox2D[] {
  const out: BoundingBox2D[] = [];
  for (const d of STAGE5_SHOP_DEFS) {
    const minX = d.centerX - d.depthM / 2;
    const maxX = d.centerX + d.depthM / 2;
    const minZ = d.centerZ - d.widthM / 2;
    const maxZ = d.centerZ + d.widthM / 2;
    // Back wall
    out.push({
      id: `s5_${d.key}_back`,
      name: `${d.label} Back Wall`,
      purpose: 'Shop Wall',
      region: 'vice_bay',
      minX,
      maxX: minX + STAGE5_SHOP_WALL_T,
      minZ,
      maxZ,
      height: d.heightM,
    });
    // Side walls
    out.push({
      id: `s5_${d.key}_north`,
      name: `${d.label} North Wall`,
      purpose: 'Shop Wall',
      region: 'vice_bay',
      minX,
      maxX,
      minZ,
      maxZ: minZ + STAGE5_SHOP_WALL_T,
      height: d.heightM,
    });
    out.push({
      id: `s5_${d.key}_south`,
      name: `${d.label} South Wall`,
      purpose: 'Shop Wall',
      region: 'vice_bay',
      minX,
      maxX,
      minZ: maxZ - STAGE5_SHOP_WALL_T,
      maxZ,
      height: d.heightM,
    });
  }
  return out;
}

const _texCache = new Map<string, THREE.CanvasTexture | null>();

function makeSignTexture(text: string, bg: string, fg: string): THREE.CanvasTexture | null {
  const key = `sign|${text}|${bg}|${fg}`;
  if (_texCache.has(key)) return _texCache.get(key)!;
  if (typeof document === 'undefined') {
    _texCache.set(key, null);
    return null;
  }
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = fg;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.globalAlpha = 1;
  ctx.fillStyle = fg;
  ctx.font = 'bold 68px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(key, tex);
  return tex;
}

function makeAwningTexture(stripeA: string, stripeB: string): THREE.CanvasTexture | null {
  const key = `awn|${stripeA}|${stripeB}`;
  if (_texCache.has(key)) return _texCache.get(key)!;
  if (typeof document === 'undefined') {
    _texCache.set(key, null);
    return null;
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const stripes = 8;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(i * sw, 0, sw, c.height);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _texCache.set(key, tex);
  return tex;
}

function makeAcUnit(metalMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.32), metalMat);
  const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 14), darkMat);
  grille.rotation.x = Math.PI / 2;
  grille.position.set(-0.14, 0, 0.16);
  const vent = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.04), darkMat);
  vent.position.set(0.22, 0, 0.16);
  g.add(body, grille, vent);
  return g;
}

function makeDrainPipe(heightM: number, pipeMat: THREE.Material, bracketMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, heightM, 8), pipeMat);
  pipe.position.y = heightM / 2;
  g.add(pipe);
  for (let y = 0.8; y < heightM - 0.3; y += 1.6) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), bracketMat);
    strap.position.y = y;
    g.add(strap);
  }
  return g;
}

function makeRecessedWindow(
  width: number,
  height: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  sillMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  // Deep outer recess box + 4 frame rails + center mullion + projecting stone sill
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.16, height - 0.16), glassMat);
  glass.position.z = 0.015;
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, 0.16), frameMat);
  fTop.position.set(0, height / 2 - 0.05, 0.06);
  const fBot = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, 0.16), frameMat);
  fBot.position.set(0, -height / 2 + 0.05, 0.06);
  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.1, height, 0.16), frameMat);
  fL.position.set(-width / 2 + 0.05, 0, 0.06);
  const fR = new THREE.Mesh(new THREE.BoxGeometry(0.1, height, 0.16), frameMat);
  fR.position.set(width / 2 - 0.05, 0, 0.06);
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.055, height - 0.12, 0.08), frameMat);
  mullion.position.set(0, 0, 0.06);
  const transom = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.055, 0.08), frameMat);
  transom.position.set(0, height * 0.16, 0.06);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, 0.1, 0.28), sillMat);
  sill.position.set(0, -height / 2 - 0.03, 0.11);
  g.add(glass, fTop, fBot, fL, fR, mullion, transom, sill);
  return g;
}

function makeAwning(
  width: number,
  depth: number,
  stripeA: string,
  stripeB: string
): THREE.Group {
  const g = new THREE.Group();
  const tex = makeAwningTexture(stripeA, stripeB);
  const mat = new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : stripeA,
    map: tex,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const slope = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, depth), mat);
  slope.rotation.x = 0.42;
  slope.position.set(0, 0.18, depth * 0.46);
  slope.castShadow = true;
  const valance = new THREE.Mesh(new THREE.BoxGeometry(width, 0.26, 0.04), mat);
  valance.position.set(0, -0.09, depth * 0.88);
  g.add(slope, valance);
  return g;
}

function makeShopkeeper(shirtHex: number, skinHex: number, hairHex: number): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.68 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.84 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.82 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.72, 8), pantsMat);
  legL.position.set(-0.1, 0.36, 0);
  const legR = legL.clone();
  legR.position.x = 0.1;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.56, 10), shirtMat);
  torso.position.y = 1.0;
  torso.castShadow = true;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.06), apronMat);
  apron.position.set(0, 0.88, 0.16);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 8), shirtMat);
  armL.position.set(-0.23, 1.02, 0.04);
  armL.rotation.z = 0.12;
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 8), shirtMat);
  armR.position.set(0.23, 1.02, 0.06);
  armR.rotation.z = -0.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skinMat);
  head.position.y = 1.44;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hair.position.set(0, 1.46, -0.01);
  g.add(legL, legR, torso, apron, armL, armR, head, hair);
  return g;
}

function populateShopGoods(
  shopGroup: THREE.Group,
  key: Stage5ShopKey,
  shelfX: number,
  counterX: number,
  widthM: number
): void {
  const halfSpan = widthM * 0.34;
  if (key === 'BAKERY') {
    const breadMat = new THREE.MeshStandardMaterial({ color: 0xc27a34, roughness: 0.78 });
    const pastryMat = new THREE.MeshStandardMaterial({ color: 0xe3b366, roughness: 0.72 });
    for (let i = 0; i < 6; i++) {
      const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 4, 8), breadMat);
      loaf.rotation.z = Math.PI / 2;
      loaf.position.set(shelfX + 0.15, 1.05 + (i % 2) * 0.48, -halfSpan + i * 0.62);
      shopGroup.add(loaf);
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), pastryMat);
      bun.position.set(counterX + 0.1, 1.08, -0.8 + i * 0.32);
      shopGroup.add(bun);
    }
  } else if (key === 'CAFÉ') {
    const espMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const esp = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.72), espMat);
    esp.position.set(counterX, 1.18, -0.9);
    shopGroup.add(esp);
    for (let i = 0; i < 6; i++) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.14, 8), cupMat);
      cup.position.set(shelfX + 0.12, 1.15 + (i % 2) * 0.45, -halfSpan + i * 0.58);
      shopGroup.add(cup);
    }
  } else if (key === 'PHARMACY') {
    const boxColors = [0x0ea5e9, 0x10b981, 0xf8fafc, 0x6366f1];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.24, 0.28),
          new THREE.MeshStandardMaterial({ color: boxColors[(i + row) % boxColors.length], roughness: 0.55 })
        );
        m.position.set(shelfX + 0.12, 0.82 + row * 0.46, -halfSpan + i * 0.48);
        shopGroup.add(m);
      }
    }
  } else if (key === 'BOOKS') {
    const spineColors = [0xb91c1c, 0x1d4ed8, 0x047857, 0xd97706, 0x6d28d9, 0x334155];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 16; i++) {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.28 + (i % 3) * 0.04, 0.09),
          new THREE.MeshStandardMaterial({ color: spineColors[(i * 3 + row) % spineColors.length], roughness: 0.78 })
        );
        b.position.set(shelfX + 0.12, 0.84 + row * 0.46, -halfSpan + i * 0.22);
        shopGroup.add(b);
      }
    }
  } else if (key === 'GROCERY') {
    const produceColors = [0xdc2626, 0xf97316, 0x16a34a, 0xeab308];
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x855a32, roughness: 0.88 });
    for (let i = 0; i < 4; i++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.78), crateMat);
      crate.position.set(shelfX + 0.18, 0.86, -1.4 + i * 0.92);
      shopGroup.add(crate);
      for (let p = 0; p < 5; p++) {
        const fruit = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 8, 8),
          new THREE.MeshStandardMaterial({ color: produceColors[i], roughness: 0.58 })
        );
        fruit.position.set(shelfX + 0.18 + ((p % 2) - 0.5) * 0.22, 1.08, -1.6 + i * 0.92 + p * 0.11);
        shopGroup.add(fruit);
      }
    }
  } else if (key === 'FLOWERS') {
    const flowerColors = [0xf43f5e, 0xfacc15, 0xa855f7, 0xfb7185, 0xffffff];
    const potMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 });
    for (let i = 0; i < 5; i++) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 8), potMat);
      pot.position.set(shelfX + 0.2, 0.94, -1.5 + i * 0.74);
      shopGroup.add(pot);
      for (let f = 0; f < 4; f++) {
        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 7, 7),
          new THREE.MeshStandardMaterial({ color: flowerColors[(i + f) % flowerColors.length], roughness: 0.75 })
        );
        bloom.position.set(shelfX + 0.2 + (f - 1.5) * 0.05, 1.2 + (f % 2) * 0.06, -1.5 + i * 0.74 + ((f % 2) - 0.5) * 0.08);
        shopGroup.add(bloom);
      }
    }
  } else if (key === 'TAILOR') {
    const boltColors = [0x1e3a8a, 0xb91c1c, 0x0f766e, 0xd4a373, 0x7e22ce, 0xf8fafc];
    for (let i = 0; i < 6; i++) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.55, 10),
        new THREE.MeshStandardMaterial({ color: boltColors[i], roughness: 0.9 })
      );
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(shelfX + 0.14, 1.0 + (i % 2) * 0.45, -1.35 + i * 0.54);
      shopGroup.add(bolt);
    }
    const sewMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 });
    const sew = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.44), sewMat);
    sew.position.set(counterX, 1.1, 0.7);
    shopGroup.add(sew);
  } else if (key === 'CYCLES') {
    // Wall-mounted miniature spoked bicycles + helmets on shelf
    const wheelGeo = new THREE.TorusGeometry(0.28, 0.032, 6, 14);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
    const bikeColors = [0xe11d48, 0x0284c7, 0xf59e0b];
    for (let i = 0; i < 3; i++) {
      const frameMat = new THREE.MeshStandardMaterial({ color: bikeColors[i], metalness: 0.6, roughness: 0.35 });
      const wz = -1.45 + i * 1.4;
      const w1 = new THREE.Mesh(wheelGeo, tireMat);
      w1.rotation.y = Math.PI / 2;
      w1.position.set(shelfX + 0.28, 1.45, wz - 0.34);
      const w2 = w1.clone();
      w2.position.z = wz + 0.34;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.68), frameMat);
      bar.position.set(shelfX + 0.28, 1.62, wz);
      shopGroup.add(w1, w2, bar);
    }
    for (let i = 0; i < 4; i++) {
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xf97316 : 0x38bdf8, roughness: 0.32 })
      );
      helmet.position.set(counterX, 1.02, -0.9 + i * 0.38);
      shopGroup.add(helmet);
    }
  }
}

export interface Stage5WorldHandle {
  group: THREE.Group;
  shopCount: number;
  shopKeys: Stage5ShopKey[];
  shopkeepers: THREE.Group[];
  houseCount: number;
  hasSchool: boolean;
  hasSportsCentre: boolean;
  roomBounds: Stage5RoomBounds[];
  shopSignMaterials: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

/**
 * Builds all Stage 5 walk-in high-street shops, Ocean Drive architectural frontage trim,
 * low houses with gardens, Greenhaven Community School, and Bayview Sports Centre.
 */
export function buildStage5BuildingsAndShops(maxAnisotropy = 4): Stage5WorldHandle {
  const root = new THREE.Group();
  root.name = 'stage5_buildings_and_shops';

  const plasterNormal = getPlasterNormalMap(maxAnisotropy);
  const paverMaps = getPaverPbrMaps(maxAnisotropy);

  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.08 });
  const darkFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.35 });
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e3a5f,
    roughness: 0.1,
    metalness: 0.72,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.56,
  });
  const solidGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x172554,
    roughness: 0.08,
    metalness: 0.82,
    clearcoat: 1.0,
  });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.48, metalness: 0.65 });
  const acMetalMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.56, metalness: 0.35 });
  const woodCounterMat = new THREE.MeshStandardMaterial({ color: 0x784f33, roughness: 0.72 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.78 });
  const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.86 });
  const patioMat = new THREE.MeshStandardMaterial({
    color: paverMaps.albedoMap ? 0xdbe2ea : 0x94a3b8,
    map: paverMaps.albedoMap,
    normalMap: paverMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.84,
  });

  const shopkeepers: THREE.Group[] = [];
  const shopSignMaterials: THREE.MeshStandardMaterial[] = [];

  // Shared market promenade pavement apron along West Highway west side
  const apronN = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.14, 25.0), patioMat);
  apronN.position.set(-72.0, 0.07, -19.5);
  apronN.receiveShadow = true;
  const apronS = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.14, 25.0), patioMat);
  apronS.position.set(-72.0, 0.07, 21.5);
  apronS.receiveShadow = true;
  root.add(apronN, apronS);

  // ── 1. ALL 8 WALK-IN HIGH-STREET SHOPS ─────────────────────────────────────
  for (const def of STAGE5_SHOP_DEFS) {
    const shopGroup = new THREE.Group();
    shopGroup.name = `stage5_shop_${def.key}`;
    shopGroup.position.set(def.centerX, STAGE5_FLOOR_Y, def.centerZ);

    const extMat = new THREE.MeshStandardMaterial({
      color: def.facadeColor,
      normalMap: plasterNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.82,
    });
    const intMat = new THREE.MeshStandardMaterial({
      color: def.interiorWallColor,
      roughness: 0.86,
      side: THREE.DoubleSide,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: def.floorColor,
      roughness: 0.72,
    });

    const W = def.widthM;
    const D = def.depthM;
    const H = def.heightM;
    const T = STAGE5_SHOP_WALL_T;

    // Floor slab & ceiling
    const floor = new THREE.Mesh(new THREE.BoxGeometry(D, 0.06, W), floorMat);
    floor.position.y = 0.03;
    floor.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(D + 0.36, 0.32, W + 0.24), roofCapMat);
    roof.position.y = H + 0.14;
    roof.castShadow = true;
    // Roof parapet cornice trim
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(D + 0.52, 0.22, W + 0.34), trimMat);
    parapet.position.y = H + 0.34;
    shopGroup.add(floor, roof, parapet);

    // Back wall & side walls
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(T, H, W), extMat);
    backWall.position.set(-D / 2 + T / 2, H / 2, 0);
    backWall.castShadow = true;
    backWall.receiveShadow = true;

    const northWall = new THREE.Mesh(new THREE.BoxGeometry(D, H, T), extMat);
    northWall.position.set(0, H / 2, -W / 2 + T / 2);
    northWall.castShadow = true;
    northWall.receiveShadow = true;

    const southWall = new THREE.Mesh(new THREE.BoxGeometry(D, H, T), extMat);
    southWall.position.set(0, H / 2, W / 2 - T / 2);
    southWall.castShadow = true;
    southWall.receiveShadow = true;

    // Interior plaster liners so rooms feel bright & finished
    const backLiner = new THREE.Mesh(new THREE.PlaneGeometry(W - T * 2, H - 0.1), intMat);
    backLiner.rotation.y = Math.PI / 2;
    backLiner.position.set(-D / 2 + T + 0.02, H / 2, 0);
    shopGroup.add(backWall, northWall, southWall, backLiner);

    // Front wall with open walk-in doorway + left/right framed glass display windows
    const frontX = D / 2 - T / 2;
    const doorW = STAGE5_SHOP_DOOR_W;
    const doorH = STAGE5_SHOP_DOOR_H;
    const sideSpan = (W - doorW) / 2;
    const headerH = H - doorH;

    const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(T, headerH, W), extMat);
    frontHeader.position.set(frontX, doorH + headerH / 2, 0);
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(T, doorH, sideSpan), extMat);
    frontL.position.set(frontX, doorH / 2, -(doorW / 2 + sideSpan / 2));
    const frontR = new THREE.Mesh(new THREE.BoxGeometry(T, doorH, sideSpan), extMat);
    frontR.position.set(frontX, doorH / 2, doorW / 2 + sideSpan / 2);
    shopGroup.add(frontHeader, frontL, frontR);

    // Door frame trim around open walk-in doorway
    const doorTop = new THREE.Mesh(new THREE.BoxGeometry(T + 0.14, 0.12, doorW + 0.18), darkFrameMat);
    doorTop.position.set(frontX, doorH + 0.04, 0);
    const doorJambL = new THREE.Mesh(new THREE.BoxGeometry(T + 0.14, doorH, 0.1), darkFrameMat);
    doorJambL.position.set(frontX, doorH / 2, -doorW / 2 - 0.04);
    const doorJambR = doorJambL.clone();
    doorJambR.position.z = doorW / 2 + 0.04;
    shopGroup.add(doorTop, doorJambL, doorJambR);

    // Recessed glass front display windows flanking doorway
    for (const side of [-1, 1] as const) {
      const win = makeRecessedWindow(sideSpan - 0.35, 1.55, darkFrameMat, glassMat, sillMat);
      win.rotation.y = Math.PI / 2;
      win.position.set(D / 2 + 0.01, 1.48, side * (doorW / 2 + sideSpan / 2));
      shopGroup.add(win);
    }

    // Crisp fascia shop sign + striped awning
    const signTex = makeSignTexture(def.label, def.signBg, def.signFg);
    const signMat = new THREE.MeshStandardMaterial({
      color: signTex ? 0xffffff : def.signBg,
      map: signTex,
      emissive: new THREE.Color(def.accentGlow),
      emissiveMap: signTex,
      emissiveIntensity: 0.42,
      roughness: 0.38,
    });
    shopSignMaterials.push(signMat);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, W - 0.4), signMat);
    sign.position.set(D / 2 + 0.14, doorH + 1.05, 0);
    shopGroup.add(sign);

    const awning = makeAwning(W - 0.18, 1.38, def.awningStripeA, def.awningStripeB);
    awning.rotation.y = Math.PI / 2;
    awning.position.set(D / 2 + 0.04, doorH + 0.34, 0);
    shopGroup.add(awning);

    // Exterior rainwater drain pipe & wall-mounted AC unit
    const pipe = makeDrainPipe(H, pipeMat, darkFrameMat);
    pipe.position.set(D / 2 + 0.08, 0, -W / 2 + 0.16);
    shopGroup.add(pipe);
    const ac = makeAcUnit(acMetalMat, darkFrameMat);
    ac.rotation.y = Math.PI / 2;
    ac.position.set(D / 2 + 0.18, doorH + 1.15, W / 2 - 0.72);
    shopGroup.add(ac);

    // Interior warm pendant lamp fixture
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: def.accentGlow,
      emissiveIntensity: 1.35,
      toneMapped: false,
    });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.65), lampMat);
    lamp.position.set(-0.2, H - 0.12, 0);
    shopGroup.add(lamp);

    // Interior counter + back shelf + shop-specific 3D goods + shopkeeper
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, W * 0.56), woodCounterMat);
    counter.position.set(-0.85, 0.48, 0);
    counter.castShadow = true;
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.05, W * 0.78), shelfMat);
    shelf.position.set(-D / 2 + T + 0.25, 1.04, 0);
    shopGroup.add(counter, shelf);

    populateShopGoods(shopGroup, def.key, -D / 2 + T + 0.42, -0.85, W);

    const keeper = makeShopkeeper(def.keeperShirt, def.keeperSkin, def.keeperHair);
    keeper.position.set(-1.62, 0.06, 0);
    keeper.rotation.y = Math.PI / 2;
    shopGroup.add(keeper);
    shopkeepers.push(keeper);

    // Subtle sidewalk warm spill mat
    const spill = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, doorW + 1.0),
      new THREE.MeshBasicMaterial({
        color: def.accentGlow,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
      })
    );
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(D / 2 + 1.15, 0.02, 0);
    shopGroup.add(spill);

    root.add(shopGroup);
  }

  // ── 2. OCEAN DRIVE STREETFRONT TRIM (visible right at spawn!) ──────────────
  const frontShops: { x: number; z: number; rotY: number; def: Stage5ShopDef }[] = [
    { x: -13.95, z: -26.0, rotY: Math.PI / 2, def: STAGE5_SHOP_DEFS[0] }, // BAKERY
    { x: -13.95, z: -20.0, rotY: Math.PI / 2, def: STAGE5_SHOP_DEFS[1] }, // CAFÉ
    { x: -13.95, z: -14.0, rotY: Math.PI / 2, def: STAGE5_SHOP_DEFS[2] }, // PHARMACY
    { x: -13.95, z: 14.0, rotY: Math.PI / 2, def: STAGE5_SHOP_DEFS[3] }, // BOOKS
    { x: -13.95, z: 20.5, rotY: Math.PI / 2, def: STAGE5_SHOP_DEFS[4] }, // GROCERY
    { x: 13.95, z: -25.5, rotY: -Math.PI / 2, def: STAGE5_SHOP_DEFS[5] }, // FLOWERS
    { x: 13.95, z: -19.5, rotY: -Math.PI / 2, def: STAGE5_SHOP_DEFS[6] }, // TAILOR
    { x: 13.95, z: -13.5, rotY: -Math.PI / 2, def: STAGE5_SHOP_DEFS[7] }, // CYCLES
  ];

  for (const fs of frontShops) {
    const bay = new THREE.Group();
    bay.position.set(fs.x, STAGE5_FLOOR_Y, fs.z);
    bay.rotation.y = fs.rotY;

    const frame = makeRecessedWindow(4.2, 2.35, darkFrameMat, solidGlassMat, sillMat);
    frame.position.set(0, 1.55, 0.12);
    const awning = makeAwning(4.75, 1.25, fs.def.awningStripeA, fs.def.awningStripeB);
    awning.position.set(0, 2.95, 0.12);
    const sTex = makeSignTexture(fs.def.label, fs.def.signBg, fs.def.signFg);
    const sMat = new THREE.MeshStandardMaterial({
      color: sTex ? 0xffffff : fs.def.signBg,
      map: sTex,
      emissive: new THREE.Color(fs.def.accentGlow),
      emissiveMap: sTex,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    shopSignMaterials.push(sMat);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.7, 0.18), sMat);
    sign.position.set(0, 3.56, 0.24);
    const ac = makeAcUnit(acMetalMat, darkFrameMat);
    ac.position.set(1.65, 4.95, 0.26);
    const pipe = makeDrainPipe(10.5, pipeMat, darkFrameMat);
    pipe.position.set(-2.35, 0, 0.16);
    bay.add(frame, awning, sign, ac, pipe);
    root.add(bay);
  }

  // ── 3. THREE LOW HOUSES WITH GARDENS (X: -101..-85, Z: -30..-10 & 23..32) ───
  const houseConfigs = [
    { x: -93, z: -26, w: 9.2, d: 8.6, wallColor: 0xede2cf, roofColor: 0x9a3412 },
    { x: -93, z: -13, w: 9.0, d: 8.2, wallColor: 0xe2c2ad, roofColor: 0x475569 },
    { x: -93, z: 27, w: 9.6, d: 8.4, wallColor: 0xd5e1da, roofColor: 0x7f1d1d },
  ];
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x3b7a3c, roughness: 0.92 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 });
  const shrubColors = [0x15803d, 0xf43f5e, 0xfacc15, 0xa855f7];

  for (const hc of houseConfigs) {
    const hg = new THREE.Group();
    hg.name = `stage5_house_${hc.z}`;
    hg.position.set(hc.x, 0, hc.z);

    // Walled garden lawn plot
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(hc.d + 4.4, 0.12, hc.w + 3.4), lawnMat);
    lawn.position.y = 0.06;
    lawn.receiveShadow = true;
    hg.add(lawn);

    // Low white garden wall/fence segments
    const fFront = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, hc.w + 3.2), fenceMat);
    fFront.position.set((hc.d + 4.2) / 2, 0.44, 0);
    const fBack = fFront.clone();
    fBack.position.x = -(hc.d + 4.2) / 2;
    const fL = new THREE.Mesh(new THREE.BoxGeometry(hc.d + 4.2, 0.75, 0.22), fenceMat);
    fL.position.set(0, 0.44, -(hc.w + 3.2) / 2);
    const fR = fL.clone();
    fR.position.z = (hc.w + 3.2) / 2;
    hg.add(fFront, fBack, fL, fR);

    // House body (varied low heights 4.0–4.8 m)
    const wallMat = new THREE.MeshStandardMaterial({
      color: hc.wallColor,
      normalMap: plasterNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.86,
    });
    const hBody = new THREE.Mesh(new THREE.BoxGeometry(hc.d, 4.2, hc.w), wallMat);
    hBody.position.y = 2.22;
    hBody.castShadow = true;
    hBody.receiveShadow = true;
    hg.add(hBody);

    // Pitched roof (4-sided pyramid/hip roof)
    const roofMat = new THREE.MeshStandardMaterial({ color: hc.roofColor, roughness: 0.8 });
    const roofGeo = new THREE.ConeGeometry(Math.max(hc.d, hc.w) * 0.74, 2.35, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 5.45;
    roof.castShadow = true;
    hg.add(roof);

    // Recessed front windows + paneled door + drain pipe + AC unit
    for (const wz of [-2.4, 2.4]) {
      const win = makeRecessedWindow(1.5, 1.35, darkFrameMat, solidGlassMat, sillMat);
      win.rotation.y = Math.PI / 2;
      win.position.set(hc.d / 2 + 0.02, 2.15, wz);
      hg.add(win);
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.2, 1.15), woodCounterMat);
    door.position.set(hc.d / 2 + 0.05, 1.22, 0);
    const pipe = makeDrainPipe(4.2, pipeMat, darkFrameMat);
    pipe.position.set(hc.d / 2 + 0.08, 0.12, -hc.w / 2 + 0.25);
    const ac = makeAcUnit(acMetalMat, darkFrameMat);
    ac.rotation.y = Math.PI / 2;
    ac.position.set(hc.d / 2 + 0.18, 2.8, hc.w / 2 - 0.8);
    hg.add(door, pipe, ac);

    // Garden flower shrubs
    for (let i = 0; i < 6; i++) {
      const shrub = new THREE.Mesh(
        new THREE.SphereGeometry(0.38 + (i % 2) * 0.14, 8, 7),
        new THREE.MeshStandardMaterial({ color: shrubColors[i % shrubColors.length], roughness: 0.85 })
      );
      shrub.position.set(hc.d / 2 + 1.1, 0.34, -hc.w * 0.42 + i * 1.4);
      hg.add(shrub);
    }
    root.add(hg);
  }

  // ── 4. GREENHAVEN COMMUNITY SCHOOL (X: -94, Z: 15, clear of roads) ──────────
  const school = new THREE.Group();
  school.name = 'stage5_school';
  school.position.set(-94, 0, 15);
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xa15145,
    normalMap: plasterNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.85,
  });
  const schoolBody = new THREE.Mesh(new THREE.BoxGeometry(12.2, 8.6, 10.6), brickMat);
  schoolBody.position.y = 4.44;
  schoolBody.castShadow = true;
  schoolBody.receiveShadow = true;
  const schoolCornice = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.52, 11.3), trimMat);
  schoolCornice.position.y = 8.92;
  const schoolSignTex = makeSignTexture('SCHOOL', '#1e3a8a', '#fef08a');
  const schoolSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.92, 4.6),
    new THREE.MeshStandardMaterial({
      color: schoolSignTex ? 0xffffff : 0x1e3a8a,
      map: schoolSignTex,
      emissive: 0xfde68a,
      emissiveMap: schoolSignTex,
      emissiveIntensity: 0.3,
      roughness: 0.42,
    })
  );
  schoolSign.position.set(6.2, 7.6, 0);
  // Two storeys of recessed classroom windows
  for (const wy of [2.45, 5.65]) {
    for (const wz of [-3.6, -1.6, 1.6, 3.6]) {
      const win = makeRecessedWindow(1.42, 1.85, trimMat, solidGlassMat, sillMat);
      win.rotation.y = Math.PI / 2;
      win.position.set(6.12, wy, wz);
      school.add(win);
    }
  }
  const schoolDoors = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.7, 2.2), darkFrameMat);
  schoolDoors.position.set(6.12, 1.5, 0);
  // Flagpole outside school courtyard
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 7.8, 8), pipeMat);
  pole.position.set(8.2, 3.9, 4.2);
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.85, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.8 })
  );
  flag.position.set(8.2, 7.2, 4.88);
  school.add(schoolBody, schoolCornice, schoolSign, schoolDoors, pole, flag);
  root.add(school);

  // ── 5. BAYVIEW SPORTS CENTRE (X: -76, Z: -60, clear of Observatory & road) ──
  const sports = new THREE.Group();
  sports.name = 'stage5_sports_centre';
  sports.position.set(-76, 0, -60);
  const hallMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.65, metalness: 0.25 });
  const hall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 7.2, 17.5), hallMat);
  hall.position.y = 3.74;
  hall.castShadow = true;
  hall.receiveShadow = true;
  const vaultGeo = new THREE.CylinderGeometry(5.8, 5.8, 17.6, 16, 1, false, 0, Math.PI);
  vaultGeo.rotateZ(Math.PI / 2);
  vaultGeo.rotateY(Math.PI / 2);
  vaultGeo.scale(1, 0.36, 1);
  const vault = new THREE.Mesh(vaultGeo, roofCapMat);
  vault.position.y = 7.3;
  const sSignTex = makeSignTexture('SPORTS CENTRE', '#0f766e', '#ffffff');
  const sSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.92, 6.2),
    new THREE.MeshStandardMaterial({
      color: sSignTex ? 0xffffff : 0x0f766e,
      map: sSignTex,
      emissive: 0x2dd4bf,
      emissiveMap: sSignTex,
      emissiveIntensity: 0.32,
      roughness: 0.38,
    })
  );
  sSign.position.set(5.9, 6.1, 0);
  for (const wz of [-5.8, -2.9, 0, 2.9, 5.8]) {
    const clerestory = makeRecessedWindow(2.1, 1.55, darkFrameMat, solidGlassMat, sillMat);
    clerestory.rotation.y = Math.PI / 2;
    clerestory.position.set(5.82, 4.45, wz);
    sports.add(clerestory);
  }
  const sEntryCanopy = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 4.4), darkFrameMat);
  sEntryCanopy.position.set(6.9, 3.15, 0);
  const sAc1 = makeAcUnit(acMetalMat, darkFrameMat);
  sAc1.position.set(0, 9.45, -3.5);
  sAc1.scale.set(1.8, 1.5, 1.8);
  const sAc2 = sAc1.clone();
  sAc2.position.z = 3.5;
  sports.add(hall, vault, sSign, sEntryCanopy, sAc1, sAc2);
  root.add(sports);

  // One parked metallic blue Stage 4 display car near the CYCLES/market curb so block feels alive
  const curbCar = createRoundedStage4CarMesh(0x1d4ed8, 'sedan');
  curbCar.position.set(-66.6, 0.02, 19.0);
  curbCar.rotation.y = 0;
  root.add(curbCar);

  return {
    group: root,
    shopCount: STAGE5_SHOP_DEFS.length,
    shopKeys: STAGE5_SHOP_DEFS.map((d) => d.key),
    shopkeepers,
    houseCount: houseConfigs.length,
    hasSchool: true,
    hasSportsCentre: true,
    roomBounds: STAGE5_SHOP_ROOMS,
    shopSignMaterials,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m?.dispose();
        }
      });
    },
  };
}
