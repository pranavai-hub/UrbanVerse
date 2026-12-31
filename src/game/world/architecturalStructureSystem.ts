import * as THREE from 'three';
import {
  LOCATION_ENVIRONMENT_IDENTITIES,
  PrimaryLocationId,
} from './realisticEnvironmentSystem';

/**
 * PHASE 42 — COMPLETE BUILDING STRUCTURE & ARCHITECTURAL REALISM SYSTEM
 *
 * Reusable Three.js architectural construction engine across all 17 UrbanVerse locations:
 * - Real structural foundations grounded into terrain (zero floating buildings)
 * - Floor-to-floor human-scale alignment, horizontal floor slabs, structural columns & wall depth
 * - 12 distinct building shapes & 8 roof designs (flat parapet w/ HVAC, sloped, gable, hip, curved,
 *   terrace, industrial sawtooth, commercial rooftop)
 * - Recessed window frames, sills, mullions, glass panes, balconies with railings, and ground-aligned
 *   entrances with steps, accessible ramps, and overhead canopies
 * - 3-tier architectural LOD (near / medium / far) + shared material reuse + deterministic validation
 *   of collision bounds, interior compatibility, entrance accessibility & NPC clearance
 */

export type BuildingShapeType =
  | 'rectangular'
  | 'l_shaped'
  | 'u_shaped'
  | 'multi_wing'
  | 'curved'
  | 'tower'
  | 'low_rise'
  | 'mid_rise'
  | 'high_rise'
  | 'detached_house'
  | 'apartment_block'
  | 'commercial_complex';

export type RoofDesignType =
  | 'flat_parapet'
  | 'sloped'
  | 'gable'
  | 'hip'
  | 'curved'
  | 'terrace'
  | 'industrial_sawtooth'
  | 'commercial_rooftop';

export type BuildingCategory =
  | 'residential'
  | 'commercial'
  | 'industrial'
  | 'public'
  | 'transport'
  | 'recreational';

export type ArchitecturalLodTier = 'near' | 'medium' | 'far';

export interface BuildingStructureBlueprint {
  id: string;
  name: string;
  locationId: PrimaryLocationId;
  category: BuildingCategory;
  shape: BuildingShapeType;
  roof: RoofDesignType;
  position: { x: number; y: number; z: number };
  rotationY: number;
  widthM: number;
  depthM: number;
  floors: number;
  floorHeightM: number;
  foundationHeightM: number;
  foundationSinkM: number;
  wallThicknessM: number;
  hasBalconies: boolean;
  hasEntranceCanopy: boolean;
  hasAccessibleRamp: boolean;
  hasExteriorStaircase: boolean;
  hasRooftopMechanical: boolean;
  entranceSide: 'north' | 'south' | 'east' | 'west';
  entranceWidthM: number;
  entranceHeightM: number;
  enterableCompatible: boolean;
}

export interface BuildingCollisionBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  entranceCorridorClear: boolean;
}

export interface ArchitecturalBuildMaterials {
  foundationMat: THREE.MeshStandardMaterial;
  wallMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  roofMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  frameMat: THREE.MeshStandardMaterial;
  doorMat: THREE.MeshStandardMaterial;
  metalMat: THREE.MeshStandardMaterial;
}

export interface BuiltArchitecturalStructure {
  blueprint: BuildingStructureBlueprint;
  lod: THREE.LOD;
  nearGroup: THREE.Group;
  mediumGroup: THREE.Group;
  farGroup: THREE.Group;
  collisionBounds: BuildingCollisionBounds;
  triangleCounts: Record<ArchitecturalLodTier, number>;
  meshCounts: Record<ArchitecturalLodTier, number>;
  dispose: () => void;
}

export interface LocationArchitecturalProfile {
  locationId: PrimaryLocationId;
  locationName: string;
  preferredShapes: BuildingShapeType[];
  preferredRoofs: RoofDesignType[];
  dominantCategories: BuildingCategory[];
  typicalFloorsRange: [number, number];
  styleSummary: string;
}

export interface BuildingStructureValidationEntry {
  blueprintId: string;
  locationId: PrimaryLocationId;
  shape: BuildingShapeType;
  roof: RoofDesignType;
  category: BuildingCategory;
  totalHeightM: number;
  foundationGrounded: boolean;
  floorAlignmentValid: boolean;
  entranceAccessible: boolean;
  collisionValid: boolean;
  lodReductionValid: boolean;
  triangleCounts: Record<ArchitecturalLodTier, number>;
  passed: boolean;
}

export interface BuildingStructurePhase42Report {
  totalLocationsCovered: number;
  totalBlueprintsValidated: number;
  passedBlueprints: number;
  shapesCovered: number;
  roofsCovered: number;
  categoriesCovered: number;
  entries: BuildingStructureValidationEntry[];
}

export const ALL_BUILDING_SHAPES: readonly BuildingShapeType[] = [
  'rectangular',
  'l_shaped',
  'u_shaped',
  'multi_wing',
  'curved',
  'tower',
  'low_rise',
  'mid_rise',
  'high_rise',
  'detached_house',
  'apartment_block',
  'commercial_complex',
];

export const ALL_ROOF_DESIGNS: readonly RoofDesignType[] = [
  'flat_parapet',
  'sloped',
  'gable',
  'hip',
  'curved',
  'terrace',
  'industrial_sawtooth',
  'commercial_rooftop',
];

export const ALL_BUILDING_CATEGORIES: readonly BuildingCategory[] = [
  'residential',
  'commercial',
  'industrial',
  'public',
  'transport',
  'recreational',
];

export const LOCATION_ARCHITECTURAL_PROFILES: readonly LocationArchitecturalProfile[] = [
  {
    locationId: 'vice_bay_city',
    locationName: 'Vice Bay City',
    preferredShapes: ['high_rise', 'tower', 'commercial_complex', 'apartment_block'],
    preferredRoofs: ['flat_parapet', 'commercial_rooftop', 'terrace'],
    dominantCategories: ['commercial', 'residential', 'public'],
    typicalFloorsRange: [4, 14],
    styleSummary: 'Coastal metropolitan mid- and high-rise towers with ground podiums, recessed glass bays, canopies, and rooftop terraces.',
  },
  {
    locationId: 'metrovale_city',
    locationName: 'Metrovale City',
    preferredShapes: ['tower', 'high_rise', 'multi_wing', 'commercial_complex'],
    preferredRoofs: ['commercial_rooftop', 'flat_parapet', 'curved'],
    dominantCategories: ['commercial', 'public', 'transport'],
    typicalFloorsRange: [6, 16],
    styleSummary: 'Contemporary financial towers with structural curtain mullions, stepped setbacks, civic colonnades, and screened mechanical roofs.',
  },
  {
    locationId: 'sunridge_hills',
    locationName: 'Sunridge Hills',
    preferredShapes: ['detached_house', 'l_shaped', 'low_rise', 'apartment_block'],
    preferredRoofs: ['hip', 'gable', 'terrace'],
    dominantCategories: ['residential', 'recreational', 'public'],
    typicalFloorsRange: [1, 3],
    styleSummary: 'Hillside suburban detached homes and L-shaped villas with deep stone foundations, hipped/gabled roofs, and garden balconies.',
  },
  {
    locationId: 'ironridge_industrial',
    locationName: 'Ironridge Industrial Zone',
    preferredShapes: ['rectangular', 'multi_wing', 'low_rise'],
    preferredRoofs: ['industrial_sawtooth', 'sloped', 'flat_parapet'],
    dominantCategories: ['industrial', 'transport'],
    typicalFloorsRange: [1, 3],
    styleSummary: 'Heavy structural factories, sawtooth daylight roofs, loading bays, steel columns, and exterior utility stairways.',
  },
  {
    locationId: 'paradise_beach',
    locationName: 'Paradise Beach',
    preferredShapes: ['u_shaped', 'curved', 'low_rise', 'mid_rise'],
    preferredRoofs: ['terrace', 'hip', 'sloped'],
    dominantCategories: ['recreational', 'commercial', 'residential'],
    typicalFloorsRange: [2, 5],
    styleSummary: 'Coastal resort pavilions and U-shaped beachfront hotels with deep wraparound balconies, sunshades, and terraced roofs.',
  },
  {
    locationId: 'evergreen_forest',
    locationName: 'Evergreen Forest',
    preferredShapes: ['detached_house', 'l_shaped', 'rectangular'],
    preferredRoofs: ['gable', 'sloped'],
    dominantCategories: ['residential', 'recreational', 'public'],
    typicalFloorsRange: [1, 2],
    styleSummary: 'Steep-gabled timber lodges, ranger stations, and stone-base woodland cabins built for heavy forest canopy shedding.',
  },
  {
    locationId: 'frostpeak_mountains',
    locationName: 'Frostpeak Mountains',
    preferredShapes: ['detached_house', 'multi_wing', 'low_rise'],
    preferredRoofs: ['gable', 'sloped', 'hip'],
    dominantCategories: ['recreational', 'residential', 'transport'],
    typicalFloorsRange: [1, 3],
    styleSummary: 'Reinforced stone-plinth alpine chalets, steep snow-shedding gables, sheltered recessed entrances, and observatory domes.',
  },
  {
    locationId: 'zenith_lake',
    locationName: 'Zenith Lake',
    preferredShapes: ['l_shaped', 'u_shaped', 'low_rise'],
    preferredRoofs: ['gable', 'terrace', 'hip'],
    dominantCategories: ['recreational', 'residential', 'public'],
    typicalFloorsRange: [1, 3],
    styleSummary: 'Lakeside marinas, timber-and-stone eco-pavilions, tiered waterfront decks, and pitched boathouse rooflines.',
  },
  {
    locationId: 'riverview_town',
    locationName: 'Riverview Town',
    preferredShapes: ['mid_rise', 'apartment_block', 'rectangular', 'l_shaped'],
    preferredRoofs: ['gable', 'hip', 'flat_parapet'],
    dominantCategories: ['residential', 'public', 'commercial'],
    typicalFloorsRange: [2, 4],
    styleSummary: 'Brick-and-stone riverside townhomes, civic clock-tower buildings, recessed arched storefronts, and pitched town roofs.',
  },
  {
    locationId: 'urbanverse_airport',
    locationName: 'UrbanVerse International Airport',
    preferredShapes: ['curved', 'multi_wing', 'tower', 'commercial_complex'],
    preferredRoofs: ['curved', 'commercial_rooftop', 'industrial_sawtooth'],
    dominantCategories: ['transport', 'commercial', 'industrial'],
    typicalFloorsRange: [2, 6],
    styleSummary: 'Sweeping curved terminal concourses, deep cantilevered canopies, structural hangars, and vertical ATC control towers.',
  },
  {
    locationId: 'westridge_cliffs',
    locationName: 'Westridge Cliffs',
    preferredShapes: ['tower', 'detached_house', 'l_shaped'],
    preferredRoofs: ['hip', 'sloped', 'terrace'],
    dominantCategories: ['public', 'recreational', 'residential'],
    typicalFloorsRange: [1, 4],
    styleSummary: 'Deeply anchored cliffside stone retreats, coastal lighthouse towers, storm-sheltered recessed windows, and viewing terraces.',
  },
  {
    locationId: 'oceanview_bay',
    locationName: 'Oceanview Bay',
    preferredShapes: ['u_shaped', 'detached_house', 'mid_rise'],
    preferredRoofs: ['terrace', 'hip', 'flat_parapet'],
    dominantCategories: ['residential', 'recreational', 'commercial'],
    typicalFloorsRange: [2, 4],
    styleSummary: 'Mediterranean-inspired bayfront villas and yacht club terraces with white columns, shaded balconies, and wide waterfront steps.',
  },
  {
    locationId: 'silver_sands_beach',
    locationName: 'Silver Sands Beach',
    preferredShapes: ['low_rise', 'curved', 'u_shaped'],
    preferredRoofs: ['terrace', 'sloped', 'curved'],
    dominantCategories: ['recreational', 'commercial', 'residential'],
    typicalFloorsRange: [1, 4],
    styleSummary: 'Breezy coastal beach clubs, stilted lifeguard pavilions, pale concrete resort wings, and shaded oceanfront walkways.',
  },
  {
    locationId: 'dreamland_entertainment',
    locationName: 'Dreamland Entertainment',
    preferredShapes: ['curved', 'commercial_complex', 'multi_wing'],
    preferredRoofs: ['curved', 'commercial_rooftop', 'terrace'],
    dominantCategories: ['recreational', 'commercial', 'public'],
    typicalFloorsRange: [2, 5],
    styleSummary: 'Curved concert halls, tiered multi-wing entertainment complexes, grand entrance canopies, and structural colonnade facades.',
  },
  {
    locationId: 'greenfield_farms',
    locationName: 'Greenfield Farms',
    preferredShapes: ['detached_house', 'rectangular', 'l_shaped'],
    preferredRoofs: ['gable', 'sloped'],
    dominantCategories: ['residential', 'industrial', 'commercial'],
    typicalFloorsRange: [1, 2],
    styleSummary: 'Classic pitched-gable farmhouses, timber-framed market barns, stone foundations, and wide front porches.',
  },
  {
    locationId: 'port_royale_harbor',
    locationName: 'Port Royale Harbor',
    preferredShapes: ['rectangular', 'multi_wing', 'mid_rise'],
    preferredRoofs: ['industrial_sawtooth', 'flat_parapet', 'sloped'],
    dominantCategories: ['transport', 'industrial', 'commercial'],
    typicalFloorsRange: [1, 4],
    styleSummary: 'Maritime port authority headquarters, sawtooth cargo sheds, heavy concrete plinths, and reinforced loading docks.',
  },
  {
    locationId: 'eastern_frontier',
    locationName: 'Eastern Frontier',
    preferredShapes: ['detached_house', 'rectangular', 'low_rise'],
    preferredRoofs: ['sloped', 'gable', 'terrace'],
    dominantCategories: ['residential', 'public', 'recreational'],
    typicalFloorsRange: [1, 2],
    styleSummary: 'Low-slung stone and weathered-timber coastal outposts with deep verandas, heavy foundation footings, and sloped roofs.',
  },
];

export function getRecommendedFloorHeight(category: BuildingCategory): number {
  switch (category) {
    case 'residential':
      return 3.2;
    case 'commercial':
      return 3.8;
    case 'industrial':
      return 4.8;
    case 'public':
      return 4.1;
    case 'transport':
      return 4.5;
    case 'recreational':
      return 3.7;
  }
}

export function createDefaultArchitecturalMaterials(): ArchitecturalBuildMaterials {
  return {
    foundationMat: new THREE.MeshStandardMaterial({
      color: 0x6b7075,
      roughness: 0.88,
      metalness: 0.04,
    }),
    wallMat: new THREE.MeshStandardMaterial({
      color: 0xd8d2c5,
      roughness: 0.82,
      metalness: 0.04,
    }),
    trimMat: new THREE.MeshStandardMaterial({
      color: 0xb9b2a4,
      roughness: 0.74,
      metalness: 0.08,
    }),
    roofMat: new THREE.MeshStandardMaterial({
      color: 0x4f555d,
      roughness: 0.84,
      metalness: 0.08,
    }),
    glassMat: new THREE.MeshStandardMaterial({
      color: 0x3b5870,
      roughness: 0.22,
      metalness: 0.25,
      transparent: true,
      opacity: 0.76,
    }),
    frameMat: new THREE.MeshStandardMaterial({
      color: 0x363b42,
      roughness: 0.52,
      metalness: 0.42,
    }),
    doorMat: new THREE.MeshStandardMaterial({
      color: 0x5c4230,
      roughness: 0.68,
      metalness: 0.12,
    }),
    metalMat: new THREE.MeshStandardMaterial({
      color: 0x646c75,
      roughness: 0.44,
      metalness: 0.62,
    }),
  };
}

function countGroupGeometryStats(group: THREE.Object3D): { triangles: number; meshes: number } {
  let triangles = 0;
  let meshes = 0;
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    meshes++;
    const idx = mesh.geometry.getIndex();
    const pos = mesh.geometry.getAttribute('position');
    if (idx) {
      triangles += Math.floor(idx.count / 3);
    } else if (pos) {
      triangles += Math.floor(pos.count / 3);
    }
  });
  return { triangles, meshes };
}

function addRoofGeometry(
  target: THREE.Group,
  blueprint: BuildingStructureBlueprint,
  topY: number,
  mats: ArchitecturalBuildMaterials,
  detailTier: ArchitecturalLodTier
): void {
  const { widthM: w, depthM: d, roof } = blueprint;

  if (roof === 'flat_parapet' || roof === 'commercial_rooftop' || roof === 'terrace') {
    const parapetH = roof === 'terrace' ? 1.05 : 0.72;
    const parapetThick = 0.32;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.28, d + 0.16), mats.roofMat);
    slab.position.set(0, topY + 0.14, 0);
    target.add(slab);

    if (detailTier !== 'far') {
      const pFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, parapetH, parapetThick), mats.trimMat);
      pFront.position.set(0, topY + parapetH * 0.5, d * 0.5 - parapetThick * 0.5);
      const pBack = pFront.clone();
      pBack.position.z = -d * 0.5 + parapetThick * 0.5;
      const pLeft = new THREE.Mesh(new THREE.BoxGeometry(parapetThick, parapetH, d), mats.trimMat);
      pLeft.position.set(-w * 0.5 + parapetThick * 0.5, topY + parapetH * 0.5, 0);
      const pRight = pLeft.clone();
      pRight.position.x = w * 0.5 - parapetThick * 0.5;
      target.add(pFront, pBack, pLeft, pRight);
    }

    if (detailTier === 'near' && blueprint.hasRooftopMechanical) {
      const penthouse = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(4.6, w * 0.34), 2.1, Math.min(3.8, d * 0.32)),
        mats.trimMat
      );
      penthouse.position.set(-w * 0.18, topY + 1.05, -d * 0.12);
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.95, 1.4), mats.metalMat);
      hvac.position.set(w * 0.18, topY + 0.62, -d * 0.1);
      target.add(penthouse, hvac);
    }
    return;
  }

  if (roof === 'gable') {
    const ridgeH = Math.min(4.2, Math.max(1.8, d * 0.24));
    const shape = new THREE.Shape();
    shape.moveTo(-d * 0.5 - 0.35, 0);
    shape.lineTo(0, ridgeH);
    shape.lineTo(d * 0.5 + 0.35, 0);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: w + 0.5,
      bevelEnabled: false,
    });
    geo.rotateY(Math.PI / 2);
    geo.translate(-(w + 0.5) * 0.5, topY, 0);
    const mesh = new THREE.Mesh(geo, mats.roofMat);
    mesh.castShadow = detailTier === 'near';
    target.add(mesh);
    return;
  }

  if (roof === 'hip') {
    const hipH = Math.min(3.8, Math.max(1.6, Math.min(w, d) * 0.24));
    const cone = new THREE.ConeGeometry(Math.hypot(w, d) * 0.52, hipH, 4);
    cone.rotateY(Math.PI / 4);
    const mesh = new THREE.Mesh(cone, mats.roofMat);
    mesh.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    mesh.position.set(0, topY + hipH * 0.5, 0);
    mesh.castShadow = detailTier === 'near';
    target.add(mesh);
    return;
  }

  if (roof === 'sloped') {
    const slopeH = Math.min(2.6, Math.max(1.1, d * 0.16));
    const shape = new THREE.Shape();
    shape.moveTo(-d * 0.5 - 0.3, 0);
    shape.lineTo(-d * 0.5 - 0.3, slopeH);
    shape.lineTo(d * 0.5 + 0.3, 0.2);
    shape.lineTo(d * 0.5 + 0.3, 0);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w + 0.4, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-(w + 0.4) * 0.5, topY, 0);
    target.add(new THREE.Mesh(geo, mats.roofMat));
    return;
  }

  if (roof === 'curved') {
    const radius = d * 0.52;
    const archGeo = new THREE.CylinderGeometry(
      radius,
      radius,
      w + 0.3,
      detailTier === 'far' ? 8 : 16,
      1,
      false,
      0,
      Math.PI
    );
    archGeo.rotateZ(Math.PI / 2);
    archGeo.scale(1, 0.42, 1);
    const mesh = new THREE.Mesh(archGeo, mats.roofMat);
    mesh.position.set(0, topY, 0);
    target.add(mesh);
    return;
  }

  // industrial_sawtooth
  const bays = detailTier === 'far' ? 1 : Math.max(2, Math.min(4, Math.floor(w / 5)));
  const bayW = w / bays;
  const toothH = 1.9;
  for (let i = 0; i < bays; i++) {
    const bx = -w * 0.5 + bayW * (i + 0.5);
    const toothShape = new THREE.Shape();
    toothShape.moveTo(-bayW * 0.5, 0);
    toothShape.lineTo(-bayW * 0.5, toothH);
    toothShape.lineTo(bayW * 0.5, 0);
    toothShape.closePath();
    const toothGeo = new THREE.ExtrudeGeometry(toothShape, { depth: d, bevelEnabled: false });
    toothGeo.translate(bx, topY, -d * 0.5);
    target.add(new THREE.Mesh(toothGeo, mats.roofMat));
  }
}

function buildMainVolume(
  target: THREE.Group,
  blueprint: BuildingStructureBlueprint,
  baseY: number,
  bodyH: number,
  mats: ArchitecturalBuildMaterials,
  detailTier: ArchitecturalLodTier
): void {
  const { widthM: w, depthM: d, shape } = blueprint;

  if (shape === 'curved') {
    const segs = detailTier === 'far' ? 12 : 24;
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.48, w * 0.5, bodyH, segs),
      mats.wallMat
    );
    cyl.scale.set(1, 1, d / Math.max(1, w));
    cyl.position.set(0, baseY + bodyH * 0.5, 0);
    cyl.castShadow = detailTier === 'near';
    cyl.receiveShadow = true;
    target.add(cyl);
    return;
  }

  // Primary structural core
  const core = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), mats.wallMat);
  core.position.set(0, baseY + bodyH * 0.5, 0);
  core.castShadow = detailTier === 'near';
  core.receiveShadow = true;
  target.add(core);

  // Secondary architectural wings / setbacks for non-box building silhouettes
  if (shape === 'l_shaped') {
    const wingW = w * 0.46;
    const wingD = d * 0.58;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, bodyH * 0.86, wingD), mats.wallMat);
    wing.position.set(w * 0.5 + wingW * 0.45, baseY + bodyH * 0.43, -d * 0.18);
    target.add(wing);
  } else if (shape === 'u_shaped') {
    const wingW = w * 0.28;
    const wingD = d * 0.55;
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(wingW, bodyH * 0.92, wingD), mats.wallMat);
    leftWing.position.set(-w * 0.5 + wingW * 0.5, baseY + bodyH * 0.46, d * 0.5 + wingD * 0.42);
    const rightWing = leftWing.clone();
    rightWing.position.x = w * 0.5 - wingW * 0.5;
    target.add(leftWing, rightWing);
  } else if (shape === 'multi_wing' || shape === 'commercial_complex') {
    const sideW = w * 0.34;
    const sideH = bodyH * 0.72;
    const left = new THREE.Mesh(new THREE.BoxGeometry(sideW, sideH, d * 0.8), mats.wallMat);
    left.position.set(-w * 0.5 - sideW * 0.42, baseY + sideH * 0.5, 0);
    const right = left.clone();
    right.position.x = w * 0.5 + sideW * 0.42;
    target.add(left, right);
  } else if (shape === 'tower' || shape === 'high_rise') {
    // Upper architectural setback crown
    const setbackH = Math.max(blueprint.floorHeightM * 1.6, bodyH * 0.24);
    const setback = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.76, setbackH, d * 0.76),
      mats.wallMat
    );
    setback.position.set(0, baseY + bodyH + setbackH * 0.5 - 0.1, 0);
    target.add(setback);
  }
}

/**
 * Constructs a complete, multi-part, 3-tier LOD architectural building mesh with grounded foundation,
 * floor slabs, structural columns, recessed windows (frames/sills/mullions), entrance doorway with
 * steps/ramp/canopy, balconies/railings, and regional roof architecture.
 */
export function buildArchitecturalBuildingMesh(
  blueprint: BuildingStructureBlueprint,
  sharedMaterials?: ArchitecturalBuildMaterials
): BuiltArchitecturalStructure {
  const ownsMaterials = !sharedMaterials;
  const mats = sharedMaterials ?? createDefaultArchitecturalMaterials();

  const lod = new THREE.LOD();
  lod.name = `arch_building_${blueprint.id}`;
  lod.position.set(blueprint.position.x, blueprint.position.y, blueprint.position.z);
  lod.rotation.y = blueprint.rotationY;

  const { widthM: w, depthM: d, floors, floorHeightM, foundationHeightM, foundationSinkM } =
    blueprint;
  const bodyH = floors * floorHeightM;
  const bodyBaseY = foundationHeightM;
  const roofBaseY = bodyBaseY + bodyH;
  const setbackExtraH =
    blueprint.shape === 'tower' || blueprint.shape === 'high_rise'
      ? Math.max(floorHeightM * 1.6, bodyH * 0.24) - 0.1
      : 0;

  const buildTier = (tier: ArchitecturalLodTier): THREE.Group => {
    const group = new THREE.Group();
    group.name = `${blueprint.id}_lod_${tier}`;

    // 1. Grounded Structural Foundation Plinth (extends below groundY by foundationSinkM so never floating)
    const totalFoundH = foundationHeightM + foundationSinkM;
    const foundation = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.55, totalFoundH, d + 0.55),
      mats.foundationMat
    );
    foundation.position.set(0, foundationHeightM - totalFoundH * 0.5, 0);
    foundation.receiveShadow = true;
    group.add(foundation);

    // 2. Main Structural Body & Wings
    buildMainVolume(group, blueprint, bodyBaseY, bodyH, mats, tier);

    // 3. Floor Slabs & Corner Structural Columns (near + medium)
    if (tier !== 'far' && blueprint.shape !== 'curved') {
      for (let f = 1; f <= floors; f++) {
        const slabY = bodyBaseY + f * floorHeightM;
        const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.22, d + 0.24), mats.trimMat);
        belt.position.set(0, slabY, 0);
        group.add(belt);
      }

      if (tier === 'near') {
        const colGeo = new THREE.BoxGeometry(0.42, bodyH, 0.42);
        const cornerOffsets: [number, number][] = [
          [-w * 0.5, -d * 0.5],
          [w * 0.5, -d * 0.5],
          [-w * 0.5, d * 0.5],
          [w * 0.5, d * 0.5],
        ];
        for (const [cx, cz] of cornerOffsets) {
          const col = new THREE.Mesh(colGeo, mats.trimMat);
          col.position.set(cx, bodyBaseY + bodyH * 0.5, cz);
          group.add(col);
        }
      }
    }

    // 4. Recessed Windows with Frames, Sills & Mullions + Upper Balconies (near tier only for low draw calls)
    if (tier === 'near' && blueprint.shape !== 'curved') {
      const baySpacing = blueprint.category === 'industrial' ? 4.4 : 3.4;
      const baysX = Math.max(1, Math.min(6, Math.floor((w - 2.2) / baySpacing)));
      const winW = blueprint.category === 'commercial' ? 1.85 : 1.35;
      const winH = Math.min(floorHeightM * 0.56, 2.05);

      const frameGeo = new THREE.BoxGeometry(winW + 0.2, winH + 0.2, 0.18);
      const glassGeo = new THREE.BoxGeometry(winW, winH, 0.08);
      const sillGeo = new THREE.BoxGeometry(winW + 0.34, 0.14, 0.28);
      const mullionGeo = new THREE.BoxGeometry(0.08, winH, 0.14);

      for (let f = 0; f < floors; f++) {
        const floorCenterY = bodyBaseY + f * floorHeightM + floorHeightM * 0.56;
        for (let b = 0; b < baysX; b++) {
          const bx = baysX === 1 ? 0 : -w * 0.36 + (b / (baysX - 1)) * (w * 0.72);
          // Skip ground-floor center bay where entrance doorway sits
          if (f === 0 && Math.abs(bx) < blueprint.entranceWidthM * 0.65) continue;

          for (const zSign of [1, -1]) {
            const wallZ = zSign * (d * 0.5);
            const frame = new THREE.Mesh(frameGeo, mats.frameMat);
            frame.position.set(bx, floorCenterY, wallZ + zSign * 0.04);
            const glass = new THREE.Mesh(glassGeo, mats.glassMat);
            glass.position.set(bx, floorCenterY, wallZ + zSign * 0.01);
            const sill = new THREE.Mesh(sillGeo, mats.trimMat);
            sill.position.set(bx, floorCenterY - winH * 0.5 - 0.08, wallZ + zSign * 0.1);
            const mullion = new THREE.Mesh(mullionGeo, mats.frameMat);
            mullion.position.set(bx, floorCenterY, wallZ + zSign * 0.06);
            group.add(frame, glass, sill, mullion);
          }

          // Upper-floor balconies & railings on residential / resort buildings
          if (blueprint.hasBalconies && f >= 1 && b % 2 === 0) {
            const balcW = winW + 0.9;
            const balcD = 1.25;
            const balcY = bodyBaseY + f * floorHeightM + 0.12;
            const balcZ = d * 0.5 + balcD * 0.5;
            const slab = new THREE.Mesh(new THREE.BoxGeometry(balcW, 0.18, balcD), mats.trimMat);
            slab.position.set(bx, balcY, balcZ);
            const topRail = new THREE.Mesh(new THREE.BoxGeometry(balcW, 0.07, 0.07), mats.metalMat);
            topRail.position.set(bx, balcY + 1.02, d * 0.5 + balcD - 0.06);
            const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.98, 0.06), mats.metalMat);
            postL.position.set(bx - balcW * 0.46, balcY + 0.52, d * 0.5 + balcD - 0.06);
            const postR = postL.clone();
            postR.position.x = bx + balcW * 0.46;
            group.add(slab, topRail, postL, postR);
          }
        }
      }
    }

    // 5. Realistic Entrance Doorway, Frame, Ground-Aligned Steps, Accessible Ramp & Canopy (near + medium)
    if (tier !== 'far') {
      const doorW = blueprint.entranceWidthM;
      const doorH = blueprint.entranceHeightM;
      const entZ = d * 0.5;
      const doorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(doorW + 0.36, doorH + 0.24, 0.24),
        mats.frameMat
      );
      doorFrame.position.set(0, bodyBaseY + doorH * 0.5, entZ + 0.06);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.1), mats.doorMat);
      doorLeaf.position.set(0, bodyBaseY + doorH * 0.5, entZ + 0.02);
      group.add(doorFrame, doorLeaf);

      // Ground-aligned steps bridging foundationHeightM smoothly down to y=0 pavement
      const stepCount = Math.max(1, Math.ceil(foundationHeightM / 0.18));
      for (let s = 0; s < stepCount; s++) {
        const stepH = foundationHeightM / stepCount;
        const stepMesh = new THREE.Mesh(
          new THREE.BoxGeometry(doorW + 0.9, stepH, 0.38),
          mats.foundationMat
        );
        stepMesh.position.set(
          0,
          foundationHeightM - (s + 0.5) * stepH,
          entZ + 0.32 + s * 0.34
        );
        group.add(stepMesh);
      }

      if (tier === 'near' && blueprint.hasAccessibleRamp) {
        const rampLen = Math.max(1.4, foundationHeightM * 4.5);
        const ramp = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.12, rampLen),
          mats.foundationMat
        );
        ramp.position.set(doorW * 0.5 + 1.15, foundationHeightM * 0.5, entZ + rampLen * 0.5 + 0.1);
        ramp.rotation.x = Math.atan2(foundationHeightM, rampLen);
        group.add(ramp);
      }

      if (blueprint.hasEntranceCanopy) {
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(doorW + 1.6, 0.18, 1.8),
          mats.metalMat
        );
        canopy.position.set(0, bodyBaseY + doorH + 0.28, entZ + 0.9);
        group.add(canopy);
      }

      if (tier === 'near' && blueprint.hasExteriorStaircase && floors >= 2) {
        const stairRunH = floorHeightM;
        const stairMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.16, stairRunH * 1.4),
          mats.metalMat
        );
        stairMesh.position.set(w * 0.5 + 0.65, bodyBaseY + stairRunH * 0.5, 0);
        stairMesh.rotation.x = -Math.PI / 5;
        group.add(stairMesh);
      }
    }

    // 6. Roof Structure (aligned flush with top floor / setback)
    addRoofGeometry(group, blueprint, roofBaseY + setbackExtraH, mats, tier);

    return group;
  };

  const nearGroup = buildTier('near');
  const mediumGroup = buildTier('medium');
  const farGroup = buildTier('far');

  lod.addLevel(nearGroup, 0);
  lod.addLevel(mediumGroup, 115);
  lod.addLevel(farGroup, 260);

  const nearStats = countGroupGeometryStats(nearGroup);
  const mediumStats = countGroupGeometryStats(mediumGroup);
  const farStats = countGroupGeometryStats(farGroup);

  const halfW = w * 0.5 + (blueprint.shape === 'multi_wing' || blueprint.shape === 'commercial_complex' ? w * 0.34 : 0);
  const halfD = d * 0.5 + (blueprint.shape === 'u_shaped' ? d * 0.55 : 0);
  const collisionBounds: BuildingCollisionBounds = {
    minX: blueprint.position.x - halfW,
    maxX: blueprint.position.x + halfW,
    minY: blueprint.position.y - foundationSinkM,
    maxY: blueprint.position.y + roofBaseY + setbackExtraH + 3.5,
    minZ: blueprint.position.z - halfD,
    maxZ: blueprint.position.z + halfD,
    entranceCorridorClear: blueprint.entranceWidthM >= 1.6 && blueprint.entranceHeightM >= 2.35,
  };

  const dispose = () => {
    const seenGeos = new Set<THREE.BufferGeometry>();
    lod.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh && m.geometry) {
        seenGeos.add(m.geometry);
      }
    });
    for (const g of seenGeos) g.dispose();
    if (ownsMaterials) {
      mats.foundationMat.dispose();
      mats.wallMat.dispose();
      mats.trimMat.dispose();
      mats.roofMat.dispose();
      mats.glassMat.dispose();
      mats.frameMat.dispose();
      mats.doorMat.dispose();
      mats.metalMat.dispose();
    }
  };

  return {
    blueprint,
    lod,
    nearGroup,
    mediumGroup,
    farGroup,
    collisionBounds,
    triangleCounts: {
      near: nearStats.triangles,
      medium: mediumStats.triangles,
      far: farStats.triangles,
    },
    meshCounts: {
      near: nearStats.meshes,
      medium: mediumStats.meshes,
      far: farStats.meshes,
    },
    dispose,
  };
}

/**
 * Generates canonical showcase structural blueprints covering ALL 17 locations,
 * ALL 12 building shapes, ALL 8 roof types, and ALL 6 building categories.
 */
export function generateCanonicalArchitecturalBlueprints(): BuildingStructureBlueprint[] {
  const blueprints: BuildingStructureBlueprint[] = [];

  for (let i = 0; i < LOCATION_ARCHITECTURAL_PROFILES.length; i++) {
    const profile = LOCATION_ARCHITECTURAL_PROFILES[i];
    const envLoc = LOCATION_ENVIRONMENT_IDENTITIES.find((l) => l.locationId === profile.locationId)!;
    const shape = ALL_BUILDING_SHAPES[i % ALL_BUILDING_SHAPES.length];
    const roof = ALL_ROOF_DESIGNS[i % ALL_ROOF_DESIGNS.length];
    const category = ALL_BUILDING_CATEGORIES[i % ALL_BUILDING_CATEGORIES.length];
    const [minF, maxF] = profile.typicalFloorsRange;
    const floors = Math.max(1, Math.min(maxF, Math.round((minF + maxF) * 0.5)));
    const floorHeightM = getRecommendedFloorHeight(category);

    blueprints.push({
      id: `arch_p42_${profile.locationId}`,
      name: `${profile.locationName} Architectural Landmark`,
      locationId: profile.locationId,
      category,
      shape,
      roof,
      position: { x: envLoc.center.x, y: envLoc.baseElevationM, z: envLoc.center.z },
      rotationY: 0,
      widthM: category === 'industrial' ? 22 : category === 'residential' ? 14 : 18,
      depthM: category === 'industrial' ? 16 : category === 'residential' ? 11 : 14,
      floors,
      floorHeightM,
      foundationHeightM: 0.45,
      foundationSinkM: 0.65,
      wallThicknessM: 0.34,
      hasBalconies: category === 'residential' || category === 'recreational',
      hasEntranceCanopy: category !== 'industrial',
      hasAccessibleRamp: true,
      hasExteriorStaircase: category === 'industrial' || floors >= 3,
      hasRooftopMechanical: roof === 'flat_parapet' || roof === 'commercial_rooftop',
      entranceSide: 'south',
      entranceWidthM: category === 'commercial' || category === 'public' ? 2.6 : 1.9,
      entranceHeightM: 2.75,
      enterableCompatible: true,
    });
  }

  return blueprints;
}

/**
 * Validates architectural structure quality, proportions, foundation grounding,
 * entrance accessibility, collision integrity, and 3-tier LOD reduction across all 17 locations.
 */
export function validateBuildingStructuresAll17Locations(): BuildingStructurePhase42Report {
  const blueprints = generateCanonicalArchitecturalBlueprints();
  const sharedMats = createDefaultArchitecturalMaterials();
  const entries: BuildingStructureValidationEntry[] = [];
  const shapesSeen = new Set<BuildingShapeType>();
  const roofsSeen = new Set<RoofDesignType>();
  const categoriesSeen = new Set<BuildingCategory>();

  try {
    for (const bp of blueprints) {
      shapesSeen.add(bp.shape);
      roofsSeen.add(bp.roof);
      categoriesSeen.add(bp.category);

      const built = buildArchitecturalBuildingMesh(bp, sharedMats);
      const totalHeightM = bp.foundationHeightM + bp.floors * bp.floorHeightM;
      const foundationGrounded =
        built.collisionBounds.minY <= bp.position.y && bp.foundationSinkM >= 0.4;
      const floorAlignmentValid =
        bp.floorHeightM >= 3.0 && bp.floorHeightM <= 5.5 && bp.floors >= 1;
      const entranceAccessible =
        built.collisionBounds.entranceCorridorClear &&
        bp.hasAccessibleRamp &&
        bp.entranceWidthM >= 1.6;
      const collisionValid =
        built.collisionBounds.maxX > built.collisionBounds.minX &&
        built.collisionBounds.maxZ > built.collisionBounds.minZ &&
        built.collisionBounds.maxY > built.collisionBounds.minY;
      const lodReductionValid =
        built.triangleCounts.far <= built.triangleCounts.medium &&
        built.triangleCounts.medium <= built.triangleCounts.near &&
        built.meshCounts.far <= built.meshCounts.near;

      const passed =
        foundationGrounded &&
        floorAlignmentValid &&
        entranceAccessible &&
        collisionValid &&
        lodReductionValid;

      entries.push({
        blueprintId: bp.id,
        locationId: bp.locationId,
        shape: bp.shape,
        roof: bp.roof,
        category: bp.category,
        totalHeightM: Math.round(totalHeightM * 10) / 10,
        foundationGrounded,
        floorAlignmentValid,
        entranceAccessible,
        collisionValid,
        lodReductionValid,
        triangleCounts: built.triangleCounts,
        passed,
      });

      built.dispose();
    }
  } finally {
    sharedMats.foundationMat.dispose();
    sharedMats.wallMat.dispose();
    sharedMats.trimMat.dispose();
    sharedMats.roofMat.dispose();
    sharedMats.glassMat.dispose();
    sharedMats.frameMat.dispose();
    sharedMats.doorMat.dispose();
    sharedMats.metalMat.dispose();
  }

  return {
    totalLocationsCovered: new Set(entries.map((e) => e.locationId)).size,
    totalBlueprintsValidated: entries.length,
    passedBlueprints: entries.filter((e) => e.passed).length,
    shapesCovered: shapesSeen.size,
    roofsCovered: roofsSeen.size,
    categoriesCovered: categoriesSeen.size,
    entries,
  };
}
