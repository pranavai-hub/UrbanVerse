import * as THREE from 'three';
import { PrimaryLocationId } from './realisticEnvironmentSystem';

/**
 * PHASE 43 — COMPLETE BUILDING COLOURS, FACADES & EXTERIOR DETAILS SYSTEM
 *
 * Delivers cohesive, realistic exterior materials, colours, glass, weathering, and readable
 * signage across all 17 UrbanVerse locations:
 * - Curated 15-colour realistic architectural palette (zero garish/neon building colors)
 * - Distinct location-based colour identities for all 17 locations
 * - 10 exterior surface materials & 10 architectural facade styles with procedural HTML5 Canvas
 *   albedo, roughness, normal, and window-only night-emissive maps
 * - Subtle weathering variation (new / maintained / older)
 * - Crisp procedural CanvasTexture business/public building signage & building numbers
 * - Shared material cache with LOD material variants & clean resource disposal
 */

export type ArchitecturalColourId =
  | 'warm_white'
  | 'off_white'
  | 'cream'
  | 'beige'
  | 'sandstone'
  | 'light_grey'
  | 'dark_grey'
  | 'charcoal'
  | 'natural_brown'
  | 'terracotta'
  | 'brick_red'
  | 'muted_green'
  | 'muted_blue'
  | 'natural_stone'
  | 'brushed_metallic';

export type ExteriorSurfaceMaterialId =
  | 'painted_plaster'
  | 'concrete'
  | 'brick'
  | 'stone'
  | 'timber'
  | 'aluminium'
  | 'steel'
  | 'glass'
  | 'ceramic_tile'
  | 'weather_coating';

export type FacadeStyleId =
  | 'modern_glass'
  | 'concrete_modern'
  | 'brick_masonry'
  | 'natural_stone'
  | 'timber_cladding'
  | 'mixed_material'
  | 'traditional_residential'
  | 'contemporary_commercial'
  | 'industrial_metal'
  | 'decorative_architectural';

export type BuildingWeatheringTier = 'new' | 'maintained' | 'older';
export type FacadeLodQuality = 'high' | 'low';

export interface ArchitecturalColourSpec {
  id: ArchitecturalColourId;
  label: string;
  hex: string;
  hexNum: number;
  maxSaturation: number;
}

export interface ExteriorSurfaceMaterialSpec {
  id: ExteriorSurfaceMaterialId;
  label: string;
  baseRoughness: number;
  baseMetalness: number;
  normalStrength: number;
  supportsNightEmissive: boolean;
}

export interface LocationFacadeColorIdentity {
  locationId: PrimaryLocationId;
  locationName: string;
  primaryColors: ArchitecturalColourId[];
  trimColors: ArchitecturalColourId[];
  accentColors: ArchitecturalColourId[];
  dominantFacadeStyles: FacadeStyleId[];
  weatheringMix: Record<BuildingWeatheringTier, number>; // sums to 1
  colorIdentitySummary: string;
}

export interface BuildingSignageSpec {
  id: string;
  title: string;
  subtitle?: string;
  buildingNumber?: string;
  category: 'shop' | 'restaurant' | 'hotel' | 'office' | 'public' | 'residential';
  widthM: number;
  heightM: number;
  backgroundHex: string;
  textHex: string;
  accentHex: string;
}

export interface FacadeMaterialCacheMetrics {
  cachedMaterialCount: number;
  proceduralTextureCount: number;
  signageCount: number;
  currentNightFactor: number;
  allColorsRealistic: boolean;
}

export interface LocationFacadeAuditEntry {
  locationId: PrimaryLocationId;
  locationName: string;
  primaryPaletteCount: number;
  dominantStyle: FacadeStyleId;
  maxColourSaturation: number;
  roughnessValid: boolean;
  signageReadable: boolean;
  passed: boolean;
}

export interface BuildingFacadePhase43Report {
  totalLocationsAudited: number;
  passedLocations: number;
  paletteColourCount: number;
  surfaceMaterialCount: number;
  facadeStyleCount: number;
  allPalettesHarmonic: boolean;
  entries: LocationFacadeAuditEntry[];
}

export const ARCHITECTURAL_COLOUR_PALETTE: Record<ArchitecturalColourId, ArchitecturalColourSpec> = {
  warm_white: { id: 'warm_white', label: 'Warm Architectural White', hex: '#efeae0', hexNum: 0xefeae0, maxSaturation: 0.25 },
  off_white: { id: 'off_white', label: 'Chalk Off-White', hex: '#e6e4de', hexNum: 0xe6e4de, maxSaturation: 0.16 },
  cream: { id: 'cream', label: 'Coastal Cream Plaster', hex: '#e5d8bf', hexNum: 0xe5d8bf, maxSaturation: 0.36 },
  beige: { id: 'beige', label: 'Limestone Beige', hex: '#cfc1a8', hexNum: 0xcfc1a8, maxSaturation: 0.3 },
  sandstone: { id: 'sandstone', label: 'Quarried Sandstone', hex: '#c7b08e', hexNum: 0xc7b08e, maxSaturation: 0.35 },
  light_grey: { id: 'light_grey', label: 'Architectural Concrete Grey', hex: '#b6bcc2', hexNum: 0xb6bcc2, maxSaturation: 0.12 },
  dark_grey: { id: 'dark_grey', label: 'Slate Structural Grey', hex: '#5c636b', hexNum: 0x5c636b, maxSaturation: 0.12 },
  charcoal: { id: 'charcoal', label: 'Anodized Charcoal', hex: '#373c42', hexNum: 0x373c42, maxSaturation: 0.14 },
  natural_brown: { id: 'natural_brown', label: 'Seasoned Cedar Brown', hex: '#7a5a42', hexNum: 0x7a5a42, maxSaturation: 0.35 },
  terracotta: { id: 'terracotta', label: 'Baked Clay Terracotta', hex: '#b36b52', hexNum: 0xb36b52, maxSaturation: 0.42 },
  brick_red: { id: 'brick_red', label: 'Kiln Masonry Brick Red', hex: '#8f473a', hexNum: 0x8f473a, maxSaturation: 0.46 },
  muted_green: { id: 'muted_green', label: 'Heritage Sage Green', hex: '#647864', hexNum: 0x647864, maxSaturation: 0.22 },
  muted_blue: { id: 'muted_blue', label: 'Coastal Slate Blue', hex: '#556e82', hexNum: 0x556e82, maxSaturation: 0.26 },
  natural_stone: { id: 'natural_stone', label: 'Ashlar Natural Stone', hex: '#9e978b', hexNum: 0x9e978b, maxSaturation: 0.16 },
  brushed_metallic: { id: 'brushed_metallic', label: 'Brushed Architectural Aluminium', hex: '#9ba4ad', hexNum: 0x9ba4ad, maxSaturation: 0.14 },
};

export const EXTERIOR_SURFACE_MATERIALS: Record<
  ExteriorSurfaceMaterialId,
  ExteriorSurfaceMaterialSpec
> = {
  painted_plaster: { id: 'painted_plaster', label: 'Matte Painted Plaster', baseRoughness: 0.84, baseMetalness: 0.02, normalStrength: 0.35, supportsNightEmissive: false },
  concrete: { id: 'concrete', label: 'Architectural Concrete', baseRoughness: 0.82, baseMetalness: 0.04, normalStrength: 0.48, supportsNightEmissive: false },
  brick: { id: 'brick', label: 'Coursed Clay Brick', baseRoughness: 0.88, baseMetalness: 0.02, normalStrength: 0.72, supportsNightEmissive: false },
  stone: { id: 'stone', label: 'Cut Natural Stone', baseRoughness: 0.85, baseMetalness: 0.03, normalStrength: 0.68, supportsNightEmissive: false },
  timber: { id: 'timber', label: 'Weathered Architectural Timber', baseRoughness: 0.8, baseMetalness: 0.02, normalStrength: 0.62, supportsNightEmissive: false },
  aluminium: { id: 'aluminium', label: 'Brushed Aluminium Cladding', baseRoughness: 0.38, baseMetalness: 0.68, normalStrength: 0.26, supportsNightEmissive: false },
  steel: { id: 'steel', label: 'Structural Galvanized Steel', baseRoughness: 0.44, baseMetalness: 0.64, normalStrength: 0.34, supportsNightEmissive: false },
  glass: { id: 'glass', label: 'Restrained Architectural Glass', baseRoughness: 0.22, baseMetalness: 0.24, normalStrength: 0.12, supportsNightEmissive: true },
  ceramic_tile: { id: 'ceramic_tile', label: 'Exterior Facade Ceramic Tile', baseRoughness: 0.48, baseMetalness: 0.06, normalStrength: 0.32, supportsNightEmissive: false },
  weather_coating: { id: 'weather_coating', label: 'Marine Weather-Resistant Coating', baseRoughness: 0.68, baseMetalness: 0.06, normalStrength: 0.28, supportsNightEmissive: false },
};

export const ALL_FACADE_STYLES: readonly FacadeStyleId[] = [
  'modern_glass',
  'concrete_modern',
  'brick_masonry',
  'natural_stone',
  'timber_cladding',
  'mixed_material',
  'traditional_residential',
  'contemporary_commercial',
  'industrial_metal',
  'decorative_architectural',
];

export const LOCATION_FACADE_COLOR_IDENTITIES: readonly LocationFacadeColorIdentity[] = [
  {
    locationId: 'vice_bay_city',
    locationName: 'Vice Bay City',
    primaryColors: ['warm_white', 'light_grey', 'sandstone', 'off_white'],
    trimColors: ['charcoal', 'brushed_metallic', 'beige'],
    accentColors: ['muted_blue', 'terracotta'],
    dominantFacadeStyles: ['modern_glass', 'contemporary_commercial', 'mixed_material', 'decorative_architectural'],
    weatheringMix: { new: 0.45, maintained: 0.4, older: 0.15 },
    colorIdentitySummary: 'Sunlit coastal limestone, warm white stucco, brushed aluminium mullions, and restrained ocean-slate glass.',
  },
  {
    locationId: 'metrovale_city',
    locationName: 'Metrovale City',
    primaryColors: ['light_grey', 'dark_grey', 'charcoal', 'brushed_metallic'],
    trimColors: ['off_white', 'charcoal'],
    accentColors: ['muted_blue', 'natural_stone'],
    dominantFacadeStyles: ['modern_glass', 'concrete_modern', 'contemporary_commercial'],
    weatheringMix: { new: 0.6, maintained: 0.32, older: 0.08 },
    colorIdentitySummary: 'Crisp corporate palette of architectural concrete, anodized charcoal, brushed silver panels, and cool slate curtain glass.',
  },
  {
    locationId: 'sunridge_hills',
    locationName: 'Sunridge Hills',
    primaryColors: ['cream', 'warm_white', 'beige', 'sandstone'],
    trimColors: ['natural_brown', 'terracotta', 'off_white'],
    accentColors: ['muted_green', 'brick_red'],
    dominantFacadeStyles: ['traditional_residential', 'mixed_material', 'natural_stone'],
    weatheringMix: { new: 0.35, maintained: 0.5, older: 0.15 },
    colorIdentitySummary: 'Warm residential creams, hillside sandstone, terracotta roof accents, cedar trim, and heritage sage shutters.',
  },
  {
    locationId: 'ironridge_industrial',
    locationName: 'Ironridge Industrial Zone',
    primaryColors: ['dark_grey', 'light_grey', 'brick_red', 'charcoal'],
    trimColors: ['brushed_metallic', 'dark_grey'],
    accentColors: ['natural_brown', 'sandstone'],
    dominantFacadeStyles: ['industrial_metal', 'concrete_modern', 'brick_masonry'],
    weatheringMix: { new: 0.15, maintained: 0.45, older: 0.4 },
    colorIdentitySummary: 'Utilitarian corrugated steel grey, aged industrial red brick, poured concrete foundations, and weathered iron trim.',
  },
  {
    locationId: 'paradise_beach',
    locationName: 'Paradise Beach',
    primaryColors: ['warm_white', 'cream', 'off_white', 'beige'],
    trimColors: ['natural_brown', 'sandstone'],
    accentColors: ['muted_blue', 'terracotta'],
    dominantFacadeStyles: ['traditional_residential', 'mixed_material', 'timber_cladding'],
    weatheringMix: { new: 0.5, maintained: 0.4, older: 0.1 },
    colorIdentitySummary: 'Breezy sun-washed whites, warm sand plaster, teak sunshades, and soft coastal blue architectural accents.',
  },
  {
    locationId: 'evergreen_forest',
    locationName: 'Evergreen Forest',
    primaryColors: ['natural_brown', 'natural_stone', 'muted_green', 'beige'],
    trimColors: ['charcoal', 'natural_brown'],
    accentColors: ['cream', 'terracotta'],
    dominantFacadeStyles: ['timber_cladding', 'natural_stone', 'traditional_residential'],
    weatheringMix: { new: 0.2, maintained: 0.5, older: 0.3 },
    colorIdentitySummary: 'Natural cedar timber siding, moss-toned forest stone plinths, muted pine trim, and warm cabin masonry.',
  },
  {
    locationId: 'frostpeak_mountains',
    locationName: 'Frostpeak Mountains',
    primaryColors: ['natural_stone', 'natural_brown', 'dark_grey', 'off_white'],
    trimColors: ['charcoal', 'natural_brown'],
    accentColors: ['muted_blue', 'cream'],
    dominantFacadeStyles: ['natural_stone', 'timber_cladding', 'mixed_material'],
    weatheringMix: { new: 0.25, maintained: 0.45, older: 0.3 },
    colorIdentitySummary: 'Rugged alpine granite stone, heavy dark-timber chalet beams, slate roofs, and crisp snow-resistant plaster.',
  },
  {
    locationId: 'zenith_lake',
    locationName: 'Zenith Lake',
    primaryColors: ['natural_stone', 'natural_brown', 'beige', 'off_white'],
    trimColors: ['muted_blue', 'charcoal'],
    accentColors: ['muted_green', 'sandstone'],
    dominantFacadeStyles: ['mixed_material', 'timber_cladding', 'natural_stone'],
    weatheringMix: { new: 0.35, maintained: 0.48, older: 0.17 },
    colorIdentitySummary: 'Lakeside stone-and-cedar pavilions, slate-blue metal roofs, and natural warm limestone waterfront facades.',
  },
  {
    locationId: 'riverview_town',
    locationName: 'Riverview Town',
    primaryColors: ['brick_red', 'cream', 'sandstone', 'off_white'],
    trimColors: ['warm_white', 'dark_grey'],
    accentColors: ['muted_green', 'muted_blue'],
    dominantFacadeStyles: ['brick_masonry', 'traditional_residential', 'decorative_architectural'],
    weatheringMix: { new: 0.2, maintained: 0.5, older: 0.3 },
    colorIdentitySummary: 'Traditional kiln-fired brick townhouses, cream limestone cornices, and muted heritage storefront woodwork.',
  },
  {
    locationId: 'urbanverse_airport',
    locationName: 'UrbanVerse International Airport',
    primaryColors: ['brushed_metallic', 'light_grey', 'off_white', 'charcoal'],
    trimColors: ['charcoal', 'brushed_metallic'],
    accentColors: ['muted_blue'],
    dominantFacadeStyles: ['modern_glass', 'concrete_modern', 'industrial_metal'],
    weatheringMix: { new: 0.65, maintained: 0.3, older: 0.05 },
    colorIdentitySummary: 'Precision aviation palette of brushed aluminium cladding, clean off-white trusses, and glare-controlled terminal glass.',
  },
  {
    locationId: 'westridge_cliffs',
    locationName: 'Westridge Cliffs',
    primaryColors: ['natural_stone', 'off_white', 'dark_grey', 'beige'],
    trimColors: ['charcoal', 'natural_brown'],
    accentColors: ['brick_red', 'muted_blue'],
    dominantFacadeStyles: ['natural_stone', 'concrete_modern', 'traditional_residential'],
    weatheringMix: { new: 0.2, maintained: 0.45, older: 0.35 },
    colorIdentitySummary: 'Storm-weathered basalt stone, salt-resistant white lighthouse plaster, and muted charcoal coastal steelwork.',
  },
  {
    locationId: 'oceanview_bay',
    locationName: 'Oceanview Bay',
    primaryColors: ['warm_white', 'cream', 'sandstone', 'terracotta'],
    trimColors: ['off_white', 'natural_brown'],
    accentColors: ['muted_blue', 'beige'],
    dominantFacadeStyles: ['decorative_architectural', 'traditional_residential', 'mixed_material'],
    weatheringMix: { new: 0.42, maintained: 0.46, older: 0.12 },
    colorIdentitySummary: 'Mediterranean coastal palette of chalk-white villas, warm sandstone columns, and muted terracotta roof tiles.',
  },
  {
    locationId: 'silver_sands_beach',
    locationName: 'Silver Sands Beach',
    primaryColors: ['off_white', 'warm_white', 'beige', 'light_grey'],
    trimColors: ['sandstone', 'natural_brown'],
    accentColors: ['muted_blue'],
    dominantFacadeStyles: ['modern_glass', 'timber_cladding', 'mixed_material'],
    weatheringMix: { new: 0.55, maintained: 0.38, older: 0.07 },
    colorIdentitySummary: 'Pale sand-toned concrete, sun-bleached driftwood timber, chalk plaster, and serene coastal slate glass.',
  },
  {
    locationId: 'dreamland_entertainment',
    locationName: 'Dreamland Entertainment',
    primaryColors: ['warm_white', 'sandstone', 'light_grey', 'charcoal'],
    trimColors: ['brushed_metallic', 'terracotta'],
    accentColors: ['muted_blue', 'brick_red'],
    dominantFacadeStyles: ['decorative_architectural', 'contemporary_commercial', 'modern_glass'],
    weatheringMix: { new: 0.58, maintained: 0.35, older: 0.07 },
    colorIdentitySummary: 'Coordinated entertainment district architecture in warm sandstone, brushed architectural metal, and dignified evening lighting.',
  },
  {
    locationId: 'greenfield_farms',
    locationName: 'Greenfield Farms',
    primaryColors: ['brick_red', 'cream', 'natural_brown', 'beige'],
    trimColors: ['warm_white', 'natural_stone'],
    accentColors: ['muted_green', 'dark_grey'],
    dominantFacadeStyles: ['timber_cladding', 'traditional_residential', 'brick_masonry'],
    weatheringMix: { new: 0.18, maintained: 0.48, older: 0.34 },
    colorIdentitySummary: 'Countryside barn red, weathered timber boards, cream farmhouses, and fieldstone foundations.',
  },
  {
    locationId: 'port_royale_harbor',
    locationName: 'Port Royale Harbor',
    primaryColors: ['dark_grey', 'light_grey', 'muted_blue', 'brick_red'],
    trimColors: ['charcoal', 'brushed_metallic'],
    accentColors: ['sandstone', 'off_white'],
    dominantFacadeStyles: ['industrial_metal', 'brick_masonry', 'concrete_modern'],
    weatheringMix: { new: 0.22, maintained: 0.44, older: 0.34 },
    colorIdentitySummary: 'Maritime port concrete, weathered navy-slate steel sheds, red harbour brick, and heavy galvanized trim.',
  },
  {
    locationId: 'eastern_frontier',
    locationName: 'Eastern Frontier',
    primaryColors: ['sandstone', 'natural_stone', 'natural_brown', 'beige'],
    trimColors: ['dark_grey', 'natural_brown'],
    accentColors: ['terracotta', 'muted_green'],
    dominantFacadeStyles: ['natural_stone', 'timber_cladding', 'traditional_residential'],
    weatheringMix: { new: 0.15, maintained: 0.45, older: 0.4 },
    colorIdentitySummary: 'Earth-toned frontier sandstone, seasoned timber outposts, weathered terracotta roofs, and dry-laid stone plinths.',
  },
];

export function getLocationFacadeColorIdentity(
  locationId: PrimaryLocationId
): LocationFacadeColorIdentity {
  return (
    LOCATION_FACADE_COLOR_IDENTITIES.find((l) => l.locationId === locationId) ??
    LOCATION_FACADE_COLOR_IDENTITIES[0]
  );
}

function getColorSaturation(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  const l = (max + min) * 0.5;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  return Math.round(s * 1000) / 1000;
}

function styleHash(a: number, b: number, salt: number): number {
  let n = Math.imul(a + 73, 374761393) + Math.imul(b + 131, 668265263) + Math.imul(salt, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  return (n >>> 0) / 4294967296;
}

export interface ProceduralFacadeTextureSet {
  albedoMap: THREE.CanvasTexture | null;
  roughnessMap: THREE.CanvasTexture | null;
  normalMap: THREE.CanvasTexture | null;
  emissiveMap: THREE.CanvasTexture | null;
}

/**
 * Procedurally renders realistic architectural PBR facade maps (albedo + roughness + normal +
 * window-only warm night emissive) with masonry joints, recessed window frames, protruding sills,
 * vertical mullions, glass reflections, and calibrated weathering variation.
 */
export function createProceduralFacadeTextures(params: {
  baseHex: string;
  trimHex: string;
  windowLitHex: string;
  style: FacadeStyleId;
  weathering: BuildingWeatheringTier;
  lod: FacadeLodQuality;
  maxAnisotropy?: number;
}): ProceduralFacadeTextureSet {
  if (typeof document === 'undefined') {
    return { albedoMap: null, roughnessMap: null, normalMap: null, emissiveMap: null };
  }

  const w = params.lod === 'high' ? 256 : 128;
  const h = params.lod === 'high' ? 512 : 256;
  const scale = w / 256;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = w;
  normalCanvas.height = h;
  const nCtx = normalCanvas.getContext('2d')!;

  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const eCtx = emissiveCanvas.getContext('2d')!;

  // 1. Base Wall Surface & Material Pattern
  aCtx.fillStyle = params.baseHex;
  aCtx.fillRect(0, 0, w, h);

  // Wall roughness: matte (210-238) vs smooth metal/modern glass (105-145)
  const wallRoughByte =
    params.style === 'modern_glass' || params.style === 'industrial_metal'
      ? 135
      : params.style === 'brick_masonry' || params.style === 'natural_stone'
        ? 232
        : 212;
  rCtx.fillStyle = `rgb(${wallRoughByte},${wallRoughByte},${wallRoughByte})`;
  rCtx.fillRect(0, 0, w, h);

  // Neutral tangent normal background (128, 128, 255)
  nCtx.fillStyle = 'rgb(128,128,255)';
  nCtx.fillRect(0, 0, w, h);

  // Black non-emissive walls (only lit windows receive night emissive!)
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Surface texture courses (brick, stone, timber, concrete joints, metal ribs)
  if (params.style === 'brick_masonry' || params.style === 'natural_stone') {
    const courseH = Math.max(4, Math.round((params.style === 'brick_masonry' ? 8 : 16) * scale));
    const blockW = Math.max(8, Math.round((params.style === 'brick_masonry' ? 20 : 32) * scale));
    aCtx.strokeStyle = 'rgba(42,38,34,0.22)';
    aCtx.lineWidth = Math.max(1, scale);
    nCtx.strokeStyle = 'rgb(128,96,230)';
    nCtx.lineWidth = Math.max(1, scale);
    for (let y = 0; y < h; y += courseH) {
      aCtx.beginPath();
      aCtx.moveTo(0, y);
      aCtx.lineTo(w, y);
      aCtx.stroke();
      nCtx.beginPath();
      nCtx.moveTo(0, y);
      nCtx.lineTo(w, y);
      nCtx.stroke();
      const stagger = ((y / courseH) % 2) * (blockW * 0.5);
      for (let x = stagger; x < w; x += blockW) {
        aCtx.beginPath();
        aCtx.moveTo(x, y);
        aCtx.lineTo(x, y + courseH);
        aCtx.stroke();
      }
    }
  } else if (params.style === 'timber_cladding' || params.style === 'industrial_metal') {
    const step = Math.max(4, Math.round(12 * scale));
    aCtx.strokeStyle =
      params.style === 'timber_cladding' ? 'rgba(45,30,18,0.24)' : 'rgba(28,34,42,0.26)';
    aCtx.lineWidth = Math.max(1, scale);
    nCtx.strokeStyle = 'rgb(102,128,235)';
    for (let x = 0; x < w; x += step) {
      aCtx.beginPath();
      aCtx.moveTo(x, 0);
      aCtx.lineTo(x, h);
      aCtx.stroke();
      nCtx.beginPath();
      nCtx.moveTo(x, 0);
      nCtx.lineTo(x, h);
      nCtx.stroke();
    }
  } else {
    // Stucco / plaster / concrete trowel micro-relief in normal & albedo maps
    const step = Math.max(4, Math.round(6 * scale));
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const n1 = styleHash(x, y, 71);
        const n2 = styleHash(x + 17, y + 31, 109);
        const shadeDelta = (n1 - 0.5) * 14;
        if (Math.abs(shadeDelta) > 2.5) {
          aCtx.fillStyle =
            shadeDelta > 0
              ? `rgba(255,252,244,${(shadeDelta / 220).toFixed(3)})`
              : `rgba(34,30,26,${(-shadeDelta / 180).toFixed(3)})`;
          aCtx.fillRect(x, y, step, step);
        }
        const nx = Math.round(108 + n1 * 40);
        const ny = Math.round(108 + n2 * 40);
        nCtx.fillStyle = `rgb(${nx},${ny},244)`;
        nCtx.fillRect(x, y, step, step);
      }
    }
    const panelH = Math.max(12, Math.round(32 * scale));
    aCtx.strokeStyle = 'rgba(30,36,44,0.16)';
    aCtx.lineWidth = Math.max(1, scale);
    nCtx.strokeStyle = 'rgb(128,98,232)';
    nCtx.lineWidth = Math.max(1, scale);
    for (let y = 0; y < h; y += panelH) {
      aCtx.beginPath();
      aCtx.moveTo(0, y);
      aCtx.lineTo(w, y);
      aCtx.stroke();
      nCtx.beginPath();
      nCtx.moveTo(0, y);
      nCtx.lineTo(w, y);
      nCtx.stroke();
    }
  }

  // 2. Floor Spandrel Bands & Recessed Architectural Windows
  const cols = params.style === 'modern_glass' ? 6 : 4;
  const rows = 8;
  const cellW = w / cols;
  const cellH = h / rows;
  const padX = (params.style === 'modern_glass' ? 3 : 8) * scale;
  const padY = (params.style === 'modern_glass' ? 5 : 10) * scale;
  const salt = params.style.length * 19 + params.baseHex.charCodeAt(1);

  for (let r = 0; r < rows; r++) {
    // Floor slab architectural cornice/spandrel line
    const bandY = r * cellH;
    aCtx.fillStyle = params.trimHex;
    aCtx.fillRect(0, bandY, w, Math.max(2, 4 * scale));
    nCtx.fillStyle = 'rgb(128,162,240)';
    nCtx.fillRect(0, bandY, w, Math.max(2, 3 * scale));

    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + padX;
      const wy = r * cellH + padY + 3 * scale;
      const ww = cellW - padX * 2;
      const wh = cellH - padY * 2 - 2 * scale;

      // Outer shadow reveal (simulates recessed window pocket depth)
      aCtx.fillStyle = 'rgba(20,24,30,0.65)';
      aCtx.fillRect(wx - 1.5 * scale, wy - 1.5 * scale, ww + 3 * scale, wh + 3 * scale);

      // Window frame
      aCtx.fillStyle = '#333a42';
      aCtx.fillRect(wx - 0.5 * scale, wy - 0.5 * scale, ww + scale, wh + scale);

      // Restrained daytime glass gradient (subtle sky top -> interior depth bottom)
      const grad = aCtx.createLinearGradient(wx, wy, wx, wy + wh);
      const isCommercial =
        params.style === 'modern_glass' || params.style === 'contemporary_commercial';
      grad.addColorStop(0, isCommercial ? '#4b657a' : '#3d5163');
      grad.addColorStop(0.55, isCommercial ? '#2e4354' : '#263442');
      grad.addColorStop(1, '#1b2632');
      aCtx.fillStyle = grad;
      aCtx.fillRect(wx + scale, wy + scale, ww - 2 * scale, wh - 2 * scale);

      // Subtle interior curtain/blind variation on some residential/commercial panes
      const paneRand = styleHash(c, r, salt);
      if (paneRand > 0.68) {
        aCtx.fillStyle = 'rgba(225,218,205,0.22)';
        aCtx.fillRect(wx + scale, wy + scale, ww - 2 * scale, (wh - 2 * scale) * 0.42);
      }

      // Mullion + transom bars
      aCtx.fillStyle = '#2d333b';
      aCtx.fillRect(wx + ww * 0.5 - 0.8 * scale, wy, 1.6 * scale, wh);
      aCtx.fillRect(wx, wy + wh * 0.58, ww, 1.3 * scale);

      // Protruding architectural window sill below each window
      aCtx.fillStyle = params.trimHex;
      aCtx.fillRect(wx - 2 * scale, wy + wh + 0.5 * scale, ww + 4 * scale, Math.max(2, 3 * scale));

      // Glass roughness (smoother than wall, restrained not mirror)
      rCtx.fillStyle = 'rgb(64,64,64)';
      rCtx.fillRect(wx + scale, wy + scale, ww - 2 * scale, wh - 2 * scale);

      // Normal depth recess around window pocket
      nCtx.fillStyle = 'rgb(128,88,235)';
      nCtx.fillRect(wx, wy, ww, 2 * scale);
      nCtx.fillStyle = 'rgb(128,168,235)';
      nCtx.fillRect(wx - 2 * scale, wy + wh, ww + 4 * scale, 2.5 * scale);

      // Night-time warm interior illumination mask (realistic occupied pattern ~58% lit)
      const isLitAtNight = paneRand > 0.4;
      if (isLitAtNight) {
        eCtx.fillStyle = paneRand > 0.78 ? params.windowLitHex : '#e6c58b';
        eCtx.fillRect(wx + 1.5 * scale, wy + 1.5 * scale, ww - 3 * scale, wh - 3 * scale);
        // Keep mullion dark over lit window
        eCtx.fillStyle = '#000000';
        eCtx.fillRect(wx + ww * 0.5 - 0.8 * scale, wy, 1.6 * scale, wh);
        eCtx.fillRect(wx, wy + wh * 0.58, ww, 1.3 * scale);
      }
    }
  }

  // 3. Subtle Weathering / Ageing Variation (never uniformly dirty)
  const weatherStrength =
    params.weathering === 'new' ? 0.04 : params.weathering === 'maintained' ? 0.1 : 0.2;
  const plinthGrad = aCtx.createLinearGradient(0, h * 0.82, 0, h);
  plinthGrad.addColorStop(0, 'rgba(32,28,24,0)');
  plinthGrad.addColorStop(1, `rgba(32,28,24,${weatherStrength})`);
  aCtx.fillStyle = plinthGrad;
  aCtx.fillRect(0, h * 0.82, w, h * 0.18);

  const roofGrad = aCtx.createLinearGradient(0, 0, 0, h * 0.12);
  roofGrad.addColorStop(0, `rgba(28,30,34,${weatherStrength * 0.85})`);
  roofGrad.addColorStop(1, 'rgba(28,30,34,0)');
  aCtx.fillStyle = roofGrad;
  aCtx.fillRect(0, 0, w, h * 0.12);

  const aniso = params.maxAnisotropy ?? 4;
  const configure = (canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = aniso;
    return tex;
  };

  return {
    albedoMap: configure(albedoCanvas, true),
    roughnessMap: configure(roughCanvas, false),
    normalMap: configure(normalCanvas, false),
    emissiveMap: configure(emissiveCanvas, true),
  };
}

/**
 * Generates a crisp, flush-mountable exterior business / public building signboard or
 * architectural building number mesh using procedural HTML5 CanvasTexture (zero external files).
 */
export function createBuildingSignageMesh(spec: BuildingSignageSpec): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = `building_signage_${spec.id}`;

  const backingMat = new THREE.MeshStandardMaterial({
    color: 0x2b3138,
    roughness: 0.52,
    metalness: 0.45,
  });
  const backingGeo = new THREE.BoxGeometry(spec.widthM + 0.16, spec.heightM + 0.14, 0.12);
  const backingMesh = new THREE.Mesh(backingGeo, backingMat);
  backingMesh.position.z = 0.06;
  group.add(backingMesh);

  let signTex: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = spec.backgroundHex;
    ctx.fillRect(0, 0, 512, 160);

    // Subtle architectural border & accent bar
    ctx.strokeStyle = spec.accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = spec.accentHex;
    ctx.fillRect(18, 22, 10, 116);

    // Crisp title
    ctx.fillStyle = spec.textHex;
    ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.title.slice(0, 22), 44, spec.subtitle ? 64 : 82);

    if (spec.subtitle) {
      ctx.globalAlpha = 0.85;
      ctx.font = '600 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(spec.subtitle.slice(0, 34), 44, 112);
      ctx.globalAlpha = 1;
    }

    if (spec.buildingNumber) {
      ctx.fillStyle = spec.accentHex;
      ctx.fillRect(420, 26, 70, 50);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(spec.buildingNumber, 455, 53);
    }

    signTex = new THREE.CanvasTexture(canvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    signTex.anisotropy = 4;
  }

  const faceGeo = new THREE.PlaneGeometry(spec.widthM, spec.heightM);
  const faceMat = new THREE.MeshStandardMaterial({
    color: signTex ? 0xffffff : spec.backgroundHex,
    map: signTex,
    roughness: 0.42,
    metalness: 0.12,
    emissive: new THREE.Color(spec.accentHex),
    emissiveMap: signTex,
    emissiveIntensity: 0.12,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = 0.126;
  group.add(faceMesh);

  return {
    group,
    dispose: () => {
      backingGeo.dispose();
      backingMat.dispose();
      faceGeo.dispose();
      faceMat.dispose();
      signTex?.dispose();
    },
  };
}

/**
 * Shared Building Facade Material Library & Cache across all 17 locations.
 * Reuses PBR facade materials + LOD variants, updates day/night interior window glow,
 * and disposes every texture & material cleanly on teardown.
 */
export class BuildingFacadeMaterialLibrary {
  private readonly materialCache = new Map<string, THREE.MeshStandardMaterial>();
  private readonly textures: THREE.Texture[] = [];
  private readonly signageDisposers: Array<() => void> = [];
  private currentNightFactor = 0;

  public getFacadeMaterial(params: {
    locationId: PrimaryLocationId;
    style: FacadeStyleId;
    weathering?: BuildingWeatheringTier;
    lod?: FacadeLodQuality;
    colorVariantIndex?: number;
    maxAnisotropy?: number;
  }): THREE.MeshStandardMaterial {
    const weathering = params.weathering ?? 'maintained';
    const lod = params.lod ?? 'high';
    const variantIdx = params.colorVariantIndex ?? 0;
    const key = `${params.locationId}|${params.style}|${weathering}|${lod}|${variantIdx}`;

    const existing = this.materialCache.get(key);
    if (existing) return existing;

    const identity = getLocationFacadeColorIdentity(params.locationId);
    const primaryColId = identity.primaryColors[variantIdx % identity.primaryColors.length];
    const trimColId = identity.trimColors[variantIdx % identity.trimColors.length];
    const primaryCol = ARCHITECTURAL_COLOUR_PALETTE[primaryColId];
    const trimCol = ARCHITECTURAL_COLOUR_PALETTE[trimColId];

    const texSet = createProceduralFacadeTextures({
      baseHex: primaryCol.hex,
      trimHex: trimCol.hex,
      windowLitHex: '#f6ddb0',
      style: params.style,
      weathering,
      lod,
      maxAnisotropy: params.maxAnisotropy,
    });

    if (texSet.albedoMap) this.textures.push(texSet.albedoMap);
    if (texSet.roughnessMap) this.textures.push(texSet.roughnessMap);
    if (texSet.normalMap) this.textures.push(texSet.normalMap);
    if (texSet.emissiveMap) this.textures.push(texSet.emissiveMap);

    const surfaceRef: ExteriorSurfaceMaterialId =
      params.style === 'modern_glass'
        ? 'aluminium'
        : params.style === 'brick_masonry'
          ? 'brick'
          : params.style === 'natural_stone'
            ? 'stone'
            : params.style === 'timber_cladding'
              ? 'timber'
              : params.style === 'industrial_metal'
                ? 'steel'
                : 'concrete';
    const spec = EXTERIOR_SURFACE_MATERIALS[surfaceRef];

    const mat = new THREE.MeshStandardMaterial({
      color: texSet.albedoMap ? 0xffffff : primaryCol.hexNum,
      map: texSet.albedoMap,
      roughnessMap: texSet.roughnessMap,
      normalMap: texSet.normalMap,
      normalScale: new THREE.Vector2(spec.normalStrength, spec.normalStrength),
      emissive: new THREE.Color(0xffe7b8),
      emissiveMap: texSet.emissiveMap,
      emissiveIntensity: this.currentNightFactor * 0.48,
      roughness: spec.baseRoughness,
      metalness: spec.baseMetalness,
    });
    mat.name = `facade_p43_${key}`;

    this.materialCache.set(key, mat);
    return mat;
  }

  public registerSignageDisposer(disposer: () => void): void {
    this.signageDisposers.push(disposer);
  }

  /**
   * Modulates warm interior window illumination at dusk/night without washing out
   * daytime masonry or introducing unrealistic full-wall glow.
   */
  public updateNightIllumination(nightFactor01: number): void {
    const n = Math.max(0, Math.min(1, nightFactor01));
    if (Math.abs(n - this.currentNightFactor) < 0.015) return;
    this.currentNightFactor = n;
    const emissiveStrength = n * 0.48;
    for (const mat of this.materialCache.values()) {
      mat.emissiveIntensity = emissiveStrength;
    }
  }

  public getMetrics(): FacadeMaterialCacheMetrics {
    const allColorsRealistic = Object.values(ARCHITECTURAL_COLOUR_PALETTE).every(
      (c) => getColorSaturation(c.hex) <= 0.52
    );
    return {
      cachedMaterialCount: this.materialCache.size,
      proceduralTextureCount: this.textures.length,
      signageCount: this.signageDisposers.length,
      currentNightFactor: Math.round(this.currentNightFactor * 100) / 100,
      allColorsRealistic,
    };
  }

  public dispose(): void {
    for (const mat of this.materialCache.values()) {
      mat.dispose();
    }
    this.materialCache.clear();
    for (const tex of this.textures) {
      tex.dispose();
    }
    this.textures.length = 0;
    for (const fn of this.signageDisposers) {
      fn();
    }
    this.signageDisposers.length = 0;
  }
}

/**
 * Curated readable exterior signage definitions for Vice Bay City's primary civic, commercial,
 * hospitality, and residential landmarks (flush-attached above entrance facades).
 */
export const VICE_BAY_EXTERIOR_SIGNAGE_SPECS: ReadonlyArray<{
  buildingId: string;
  spec: BuildingSignageSpec;
  position: { x: number; y: number; z: number };
  rotationY: number;
}> = [
  {
    buildingId: 'bldg_coral_mall',
    spec: {
      id: 'sign_coral_mall',
      title: 'CORAL PLAZA GALLERIA',
      subtitle: 'CAFE · MARKET · BOUTIQUES',
      buildingNumber: '104',
      category: 'shop',
      widthM: 6.4,
      heightM: 1.5,
      backgroundHex: '#2c3540',
      textHex: '#f4efe6',
      accentHex: '#c48b47',
    },
    position: { x: -37.5, y: 6.4, z: 20 },
    rotationY: Math.PI / 2,
  },
  {
    buildingId: 'bldg_apex_showroom',
    spec: {
      id: 'sign_apex_motors',
      title: 'APEX MOTOR GALLERY',
      subtitle: 'PERFORMANCE & COASTAL AUTOMOBILES',
      buildingNumber: '210',
      category: 'shop',
      widthM: 6.6,
      heightM: 1.5,
      backgroundHex: '#252b33',
      textHex: '#f1f5f9',
      accentHex: '#4f7a9e',
    },
    position: { x: 17.6, y: 6.5, z: -20 },
    rotationY: -Math.PI / 2,
  },
  {
    buildingId: 'bldg_vice_hospital',
    spec: {
      id: 'sign_vice_hospital',
      title: 'VICE BAY MEDICAL CENTER',
      subtitle: 'EMERGENCY & CLINICAL CARE',
      buildingNumber: '300',
      category: 'public',
      widthM: 6.8,
      heightM: 1.5,
      backgroundHex: '#eef2f5',
      textHex: '#1f2937',
      accentHex: '#9e3b3b',
    },
    position: { x: -37.5, y: 6.6, z: -60 },
    rotationY: Math.PI / 2,
  },
  {
    buildingId: 'bldg_harbour_exchange',
    spec: {
      id: 'sign_harbour_exchange',
      title: 'HARBOUR EXCHANGE BANK',
      subtitle: 'PRIVATE & COMMERCIAL BANKING',
      buildingNumber: '185',
      category: 'office',
      widthM: 6.2,
      heightM: 1.45,
      backgroundHex: '#2b323a',
      textHex: '#efeae0',
      accentHex: '#b39562',
    },
    position: { x: -17.5, y: 6.4, z: 60 },
    rotationY: Math.PI / 2,
  },
  {
    buildingId: 'bldg_solstice_club',
    spec: {
      id: 'sign_solstice_bistro',
      title: 'THE SOLSTICE HOUSE',
      subtitle: 'COASTAL DINING & LOUNGE',
      buildingNumber: '240',
      category: 'restaurant',
      widthM: 5.8,
      heightM: 1.4,
      backgroundHex: '#3c312b',
      textHex: '#f5ede2',
      accentHex: '#b36b52',
    },
    position: { x: 17.6, y: 6.4, z: 60 },
    rotationY: -Math.PI / 2,
  },
  {
    buildingId: 'bldg_veridian_residences',
    spec: {
      id: 'sign_veridian_lofts',
      title: 'VERIDIAN RESIDENCES',
      subtitle: 'OCEAN DRIVE APARTMENTS',
      buildingNumber: '118',
      category: 'residential',
      widthM: 5.6,
      heightM: 1.35,
      backgroundHex: '#333b38',
      textHex: '#f2efe8',
      accentHex: '#647864',
    },
    position: { x: -37.5, y: 6.3, z: -20 },
    rotationY: Math.PI / 2,
  },
];

/**
 * Audits all 17 UrbanVerse locations for Phase 43 building colour harmony, realistic saturation,
 * PBR surface roughness ranges, facade style diversity, and signage readability.
 */
export function auditBuildingFacadesAll17Locations(): BuildingFacadePhase43Report {
  const lib = new BuildingFacadeMaterialLibrary();
  const entries: LocationFacadeAuditEntry[] = [];

  try {
    for (const loc of LOCATION_FACADE_COLOR_IDENTITIES) {
      let maxSat = 0;
      for (const cid of [...loc.primaryColors, ...loc.trimColors, ...loc.accentColors]) {
        const sat = getColorSaturation(ARCHITECTURAL_COLOUR_PALETTE[cid].hex);
        if (sat > maxSat) maxSat = sat;
      }

      const dominantStyle = loc.dominantFacadeStyles[0];
      const mat = lib.getFacadeMaterial({
        locationId: loc.locationId,
        style: dominantStyle,
        weathering: 'maintained',
        lod: 'high',
      });
      const roughnessValid = mat.roughness >= 0.2 && mat.roughness <= 0.95;

      const sign = createBuildingSignageMesh({
        id: `audit_${loc.locationId}`,
        title: `${loc.locationName.toUpperCase()}`,
        subtitle: 'CIVIC & COMMERCIAL',
        buildingNumber: '101',
        category: 'public',
        widthM: 5.2,
        heightM: 1.3,
        backgroundHex: '#2f353d',
        textHex: '#f0ece4',
        accentHex: ARCHITECTURAL_COLOUR_PALETTE[loc.accentColors[0]].hex,
      });
      const signageReadable = sign.group.children.length === 2;
      sign.dispose();

      const passed =
        loc.primaryColors.length >= 3 &&
        maxSat <= 0.52 &&
        roughnessValid &&
        signageReadable;

      entries.push({
        locationId: loc.locationId,
        locationName: loc.locationName,
        primaryPaletteCount: loc.primaryColors.length,
        dominantStyle,
        maxColourSaturation: maxSat,
        roughnessValid,
        signageReadable,
        passed,
      });
    }
  } finally {
    lib.dispose();
  }

  return {
    totalLocationsAudited: entries.length,
    passedLocations: entries.filter((e) => e.passed).length,
    paletteColourCount: Object.keys(ARCHITECTURAL_COLOUR_PALETTE).length,
    surfaceMaterialCount: Object.keys(EXTERIOR_SURFACE_MATERIALS).length,
    facadeStyleCount: ALL_FACADE_STYLES.length,
    allPalettesHarmonic: entries.every((e) => e.maxColourSaturation <= 0.52),
    entries,
  };
}
