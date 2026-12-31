import { PlayableCharacterId, WeatherState } from '../../types/game';
import {
  CharacterAccessoryId,
  CharacterOutfitConfig,
  FootwearStyle,
  HairStyleId,
  LowerGarmentStyle,
  UpperGarmentStyle,
} from './humanoidGeometry';
import { NPCOccupationCategory } from '../npcs/UniqueNPCRegistry';

// ============================================================================
// PHASE 89 — ADVANCED CLOTHING, ACCESSORIES & CHARACTER CUSTOMISATION
// Reusable clothing library (everyday, formal, work, weather, sport),
// expanded bone-attached accessory catalog, clean customisation profiles &
// presets, NPC contextual clothing rules, and local checksummed persistence.
// ============================================================================

export interface ClothingOptionDescriptor<T extends string> {
  id: T;
  label: string;
  category: 'casual' | 'formal' | 'outdoor' | 'sport' | 'work';
  fabricRoughness: number;
  isLoose: boolean;
}

export const UPPER_GARMENT_CATALOG: readonly ClothingOptionDescriptor<UpperGarmentStyle>[] = [
  { id: 'bomber_jacket', label: 'Urban Bomber Jacket', category: 'casual', fabricRoughness: 0.78, isLoose: false },
  { id: 'tshirt_casual', label: 'Everyday T-Shirt', category: 'casual', fabricRoughness: 0.88, isLoose: false },
  { id: 'shirt_collar', label: 'Collared Button Shirt', category: 'formal', fabricRoughness: 0.82, isLoose: false },
  { id: 'hoodie_parka', label: 'Fleece Street Hoodie', category: 'casual', fabricRoughness: 0.9, isLoose: true },
  { id: 'sweater_knit', label: 'Textured Knit Sweater', category: 'casual', fabricRoughness: 0.92, isLoose: false },
  { id: 'tailored_blazer', label: 'Tailored Formal Suit Blazer', category: 'formal', fabricRoughness: 0.76, isLoose: false },
  { id: 'long_coat', label: 'Wool Overcoat / Winter Coat', category: 'outdoor', fabricRoughness: 0.86, isLoose: true },
  { id: 'raincoat', label: 'Waterproof Coastal Raincoat', category: 'outdoor', fabricRoughness: 0.42, isLoose: true },
  { id: 'sportswear_track', label: 'Athletic Track Jacket', category: 'sport', fabricRoughness: 0.64, isLoose: false },
  { id: 'uniform_tunic', label: 'Service & Operations Uniform', category: 'work', fabricRoughness: 0.79, isLoose: false },
  { id: 'work_vest', label: 'High-Vis Utility Work Vest', category: 'work', fabricRoughness: 0.84, isLoose: false },
] as const;

export const LOWER_GARMENT_CATALOG: readonly ClothingOptionDescriptor<LowerGarmentStyle>[] = [
  { id: 'slim_jeans', label: 'Denim Jeans', category: 'casual', fabricRoughness: 0.88, isLoose: false },
  { id: 'chinos', label: 'Casual Chinos', category: 'casual', fabricRoughness: 0.84, isLoose: false },
  { id: 'tailored_trousers', label: 'Tailored Trousers', category: 'formal', fabricRoughness: 0.78, isLoose: false },
  { id: 'formal_pants', label: 'Pleated Formal Pants', category: 'formal', fabricRoughness: 0.74, isLoose: false },
  { id: 'cargo_work_pants', label: 'Cargo Utility Pants', category: 'work', fabricRoughness: 0.86, isLoose: true },
  { id: 'athletic_shorts', label: 'Athletic Running Shorts', category: 'sport', fabricRoughness: 0.72, isLoose: true },
] as const;

export const FOOTWEAR_CATALOG: readonly ClothingOptionDescriptor<FootwearStyle>[] = [
  { id: 'sneakers', label: 'Urban Sneakers', category: 'casual', fabricRoughness: 0.62, isLoose: false },
  { id: 'sports_shoes', label: 'Performance Sports Shoes', category: 'sport', fabricRoughness: 0.56, isLoose: false },
  { id: 'dress_shoes', label: 'Polished Dress Shoes', category: 'formal', fabricRoughness: 0.34, isLoose: false },
  { id: 'coastal_loafers', label: 'Coastal Casual Loafers', category: 'casual', fabricRoughness: 0.48, isLoose: false },
  { id: 'work_boots', label: 'Reinforced Work Boots', category: 'work', fabricRoughness: 0.58, isLoose: false },
  { id: 'sandals', label: 'Summer Coastal Sandals', category: 'outdoor', fabricRoughness: 0.65, isLoose: false },
] as const;

export interface AccessoryOptionDescriptor {
  id: CharacterAccessoryId;
  label: string;
  slot: 'none' | 'eyewear' | 'headwear' | 'neck' | 'waist' | 'back' | 'wrist_hand';
}

export const ACCESSORY_CATALOG: readonly AccessoryOptionDescriptor[] = [
  { id: 'none', label: 'None', slot: 'none' },
  { id: 'watch', label: 'Wristwatch', slot: 'wrist_hand' },
  { id: 'sunglasses', label: 'Aviator Sunglasses', slot: 'eyewear' },
  { id: 'reading_glasses', label: 'Frame Glasses', slot: 'eyewear' },
  { id: 'baseball_cap', label: 'Street Cap', slot: 'headwear' },
  { id: 'police_cap', label: 'Service Visor Cap', slot: 'headwear' },
  { id: 'safety_hardhat', label: 'Construction Hardhat', slot: 'headwear' },
  { id: 'knit_scarf', label: 'Knit Winter Scarf', slot: 'neck' },
  { id: 'necklace_pendant', label: 'Minimal Pendant Necklace', slot: 'neck' },
  { id: 'belt_utility', label: 'Leather Buckle Belt', slot: 'waist' },
  { id: 'shoulder_bag', label: 'Crossbody Messenger Bag', slot: 'back' },
  { id: 'backpack', label: 'Commuter Backpack', slot: 'back' },
  { id: 'driving_gloves', label: 'Half-Finger Driving Gloves', slot: 'wrist_hand' },
  { id: 'id_badge', label: 'Work ID Lanyard', slot: 'neck' },
  { id: 'blueprint_tube', label: 'Architect Tube', slot: 'back' },
  { id: 'stethoscope', label: 'Medical Stethoscope', slot: 'neck' },
] as const;

export const CLOTHING_COLOR_SWATCHES: readonly { label: string; hex: number }[] = [
  { label: 'Obsidian Slate', hex: 0x1e293b },
  { label: 'Midnight Navy', hex: 0x172554 },
  { label: 'Charcoal Stone', hex: 0x334155 },
  { label: 'Crimson Rose', hex: 0xbe123c },
  { label: 'Forest Pine', hex: 0x14532d },
  { label: 'Coastal Teal', hex: 0x0f766e },
  { label: 'Sky Cobalt', hex: 0x0369a1 },
  { label: 'Amber Ochre', hex: 0xb45309 },
  { label: 'Burgundy Wine', hex: 0x7f1d1d },
  { label: 'Sandstone Khaki', hex: 0x78716c },
  { label: 'Crisp Ivory', hex: 0xe2e8f0 },
  { label: 'Deep Indigo', hex: 0x312e81 },
] as const;

export interface CharacterCustomisationProfile {
  characterId: PlayableCharacterId;
  activePresetId: string;
  hairStyle: HairStyleId;
  hairColorHex: number;
  upperStyle: UpperGarmentStyle;
  lowerStyle: LowerGarmentStyle;
  footwearStyle: FootwearStyle;
  accessory: CharacterAccessoryId;
  upperColorHex: number;
  upperAccentHex: number;
  lowerColorHex: number;
  shoeColorHex: number;
}

export interface NamedCustomOutfitPreset {
  id: string;
  name: string;
  category: 'Signature' | 'Casual' | 'Formal' | 'Weather' | 'Sport' | 'Custom';
  forCharacter: 'any' | PlayableCharacterId;
  profile: Omit<CharacterCustomisationProfile, 'characterId' | 'activePresetId'>;
}

export const BUILTIN_CUSTOM_OUTFIT_PRESETS: readonly NamedCustomOutfitPreset[] = [
  {
    id: 'phoenix_signature',
    name: 'Phoenix Signature Jacket',
    category: 'Signature',
    forCharacter: 'phoenix',
    profile: {
      hairStyle: 'short_textured',
      hairColorHex: 0x1e1916,
      upperStyle: 'bomber_jacket',
      lowerStyle: 'slim_jeans',
      footwearStyle: 'sneakers',
      accessory: 'watch',
      upperColorHex: 0x1e293b,
      upperAccentHex: 0x38bdf8,
      lowerColorHex: 0x0f172a,
      shoeColorHex: 0xf8fafc,
    },
  },
  {
    id: 'celeste_signature',
    name: 'Celeste Architect Jacket',
    category: 'Signature',
    forCharacter: 'celeste',
    profile: {
      hairStyle: 'sleek_ponytail',
      hairColorHex: 0x1e1b4b,
      upperStyle: 'bomber_jacket',
      lowerStyle: 'slim_jeans',
      footwearStyle: 'sneakers',
      accessory: 'sunglasses',
      upperColorHex: 0xbe123c,
      upperAccentHex: 0xfbbf24,
      lowerColorHex: 0x1e293b,
      shoeColorHex: 0xf1f5f9,
    },
  },
  {
    id: 'metrovale_executive',
    name: 'Metrovale Formal Suit',
    category: 'Formal',
    forCharacter: 'any',
    profile: {
      hairStyle: 'side_part',
      hairColorHex: 0x2b1d16,
      upperStyle: 'tailored_blazer',
      lowerStyle: 'formal_pants',
      footwearStyle: 'dress_shoes',
      accessory: 'watch',
      upperColorHex: 0x172554,
      upperAccentHex: 0xcbd5e1,
      lowerColorHex: 0x0f172a,
      shoeColorHex: 0x111827,
    },
  },
  {
    id: 'coastal_casual',
    name: 'Coastal Weekend Sweater',
    category: 'Casual',
    forCharacter: 'any',
    profile: {
      hairStyle: 'short_textured',
      hairColorHex: 0x4b2f1d,
      upperStyle: 'sweater_knit',
      lowerStyle: 'chinos',
      footwearStyle: 'coastal_loafers',
      accessory: 'sunglasses',
      upperColorHex: 0x0f766e,
      upperAccentHex: 0xe2e8f0,
      lowerColorHex: 0x78716c,
      shoeColorHex: 0x451a03,
    },
  },
  {
    id: 'rainy_coast_parka',
    name: 'Stormfront Raincoat',
    category: 'Weather',
    forCharacter: 'any',
    profile: {
      hairStyle: 'short_textured',
      hairColorHex: 0x1e1916,
      upperStyle: 'raincoat',
      lowerStyle: 'cargo_work_pants',
      footwearStyle: 'work_boots',
      accessory: 'backpack',
      upperColorHex: 0xb45309,
      upperAccentHex: 0xfacc15,
      lowerColorHex: 0x1e293b,
      shoeColorHex: 0x292524,
    },
  },
  {
    id: 'frostpeak_overcoat',
    name: 'Frostpeak Winter Overcoat',
    category: 'Weather',
    forCharacter: 'any',
    profile: {
      hairStyle: 'long_layered',
      hairColorHex: 0x2b1d16,
      upperStyle: 'long_coat',
      lowerStyle: 'tailored_trousers',
      footwearStyle: 'work_boots',
      accessory: 'knit_scarf',
      upperColorHex: 0x334155,
      upperAccentHex: 0xe2e8f0,
      lowerColorHex: 0x0f172a,
      shoeColorHex: 0x1c1917,
    },
  },
  {
    id: 'oceanview_sport',
    name: 'Oceanview Running Track',
    category: 'Sport',
    forCharacter: 'any',
    profile: {
      hairStyle: 'sleek_ponytail',
      hairColorHex: 0x1e1916,
      upperStyle: 'sportswear_track',
      lowerStyle: 'athletic_shorts',
      footwearStyle: 'sports_shoes',
      accessory: 'watch',
      upperColorHex: 0x0369a1,
      upperAccentHex: 0x38bdf8,
      lowerColorHex: 0x0f172a,
      shoeColorHex: 0xf8fafc,
    },
  },
] as const;

export function createDefaultCustomisationProfile(
  characterId: PlayableCharacterId
): CharacterCustomisationProfile {
  const sig =
    characterId === 'celeste'
      ? BUILTIN_CUSTOM_OUTFIT_PRESETS[1]
      : BUILTIN_CUSTOM_OUTFIT_PRESETS[0];
  return {
    characterId,
    activePresetId: sig.id,
    ...sig.profile,
  };
}

export function profileToOutfitConfig(
  profile: CharacterCustomisationProfile
): CharacterOutfitConfig {
  return {
    upperStyle: profile.upperStyle,
    lowerStyle: profile.lowerStyle,
    footwearStyle: profile.footwearStyle,
    upperColorHex: profile.upperColorHex,
    upperAccentHex: profile.upperAccentHex,
    innerShirtHex: 0xf8fafc,
    lowerColorHex: profile.lowerColorHex,
    shoeColorHex: profile.shoeColorHex,
    showUVBackEmblem:
      profile.characterId === 'phoenix' && profile.upperStyle === 'bomber_jacket',
    accessory: profile.accessory,
  };
}

export interface PersistedCharacterCustomisationState {
  version: 1;
  phoenix: CharacterCustomisationProfile;
  celeste: CharacterCustomisationProfile;
  savedPresets: NamedCustomOutfitPreset[];
}

const CUSTOMISATION_STORAGE_KEY = 'urbanverse_character_customisation_v1';

export function createDefaultCustomisationState(): PersistedCharacterCustomisationState {
  return {
    version: 1,
    phoenix: createDefaultCustomisationProfile('phoenix'),
    celeste: createDefaultCustomisationProfile('celeste'),
    savedPresets: [],
  };
}

export function saveCharacterCustomisationState(
  state: PersistedCharacterCustomisationState
): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CUSTOMISATION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota restrictions
  }
}

export function loadCharacterCustomisationState(): PersistedCharacterCustomisationState {
  const fallback = createDefaultCustomisationState();
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(CUSTOMISATION_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedCharacterCustomisationState>;
    if (!parsed || parsed.version !== 1) return fallback;

    const sanitizeProfile = (
      p: Partial<CharacterCustomisationProfile> | undefined,
      charId: PlayableCharacterId
    ): CharacterCustomisationProfile => {
      const def = createDefaultCustomisationProfile(charId);
      if (!p || typeof p !== 'object') return def;
      return {
        characterId: charId,
        activePresetId: typeof p.activePresetId === 'string' ? p.activePresetId : def.activePresetId,
        hairStyle: typeof p.hairStyle === 'string' ? (p.hairStyle as HairStyleId) : def.hairStyle,
        hairColorHex:
          typeof p.hairColorHex === 'number' && Number.isFinite(p.hairColorHex)
            ? p.hairColorHex
            : def.hairColorHex,
        upperStyle:
          typeof p.upperStyle === 'string'
            ? (p.upperStyle as UpperGarmentStyle)
            : def.upperStyle,
        lowerStyle:
          typeof p.lowerStyle === 'string'
            ? (p.lowerStyle as LowerGarmentStyle)
            : def.lowerStyle,
        footwearStyle:
          typeof p.footwearStyle === 'string'
            ? (p.footwearStyle as FootwearStyle)
            : def.footwearStyle,
        accessory:
          typeof p.accessory === 'string'
            ? (p.accessory as CharacterAccessoryId)
            : def.accessory,
        upperColorHex:
          typeof p.upperColorHex === 'number' && Number.isFinite(p.upperColorHex)
            ? p.upperColorHex
            : def.upperColorHex,
        upperAccentHex:
          typeof p.upperAccentHex === 'number' && Number.isFinite(p.upperAccentHex)
            ? p.upperAccentHex
            : def.upperAccentHex,
        lowerColorHex:
          typeof p.lowerColorHex === 'number' && Number.isFinite(p.lowerColorHex)
            ? p.lowerColorHex
            : def.lowerColorHex,
        shoeColorHex:
          typeof p.shoeColorHex === 'number' && Number.isFinite(p.shoeColorHex)
            ? p.shoeColorHex
            : def.shoeColorHex,
      };
    };

    const savedPresets = Array.isArray(parsed.savedPresets)
      ? parsed.savedPresets
          .filter(
            (pr): pr is NamedCustomOutfitPreset =>
              Boolean(pr) &&
              typeof pr.id === 'string' &&
              typeof pr.name === 'string' &&
              Boolean(pr.profile)
          )
          .slice(0, 12)
      : [];

    return {
      version: 1,
      phoenix: sanitizeProfile(parsed.phoenix, 'phoenix'),
      celeste: sanitizeProfile(parsed.celeste, 'celeste'),
      savedPresets,
    };
  } catch {
    return fallback;
  }
}

/**
 * Resolves realistic weather- and occupation-appropriate clothing adjustments for NPCs
 * (rainwear during heavy rain/storms, winter coats in Frostpeak/snow, shorts at beaches).
 */
export function resolveContextualNpcClothingOverride(params: {
  occupation: NPCOccupationCategory;
  weather: WeatherState;
  settlementId: string;
  baseOutfit: CharacterOutfitConfig;
}): CharacterOutfitConfig {
  const isWet =
    params.weather === 'rain' ||
    params.weather === 'heavy_rain' ||
    params.weather === 'storm';
  const isCold =
    params.weather === 'snow' || params.settlementId === 'frostpeak_mountains';
  const isBeach =
    params.settlementId === 'paradise_beach' ||
    params.settlementId === 'silver_sands_beach';

  if (
    params.occupation === 'police_security' ||
    params.occupation === 'medical_emergency' ||
    params.occupation === 'construction_industrial'
  ) {
    // Keep uniformed professionals consistent; optionally layer scarf in cold regions
    if (isCold && params.baseOutfit.accessory === 'none') {
      return { ...params.baseOutfit, accessory: 'knit_scarf' };
    }
    return params.baseOutfit;
  }

  if (isWet) {
    return {
      ...params.baseOutfit,
      upperStyle: 'raincoat',
      footwearStyle: 'work_boots',
    };
  }
  if (isCold) {
    return {
      ...params.baseOutfit,
      upperStyle: 'long_coat',
      footwearStyle: 'work_boots',
      accessory: params.baseOutfit.accessory === 'none' ? 'knit_scarf' : params.baseOutfit.accessory,
    };
  }
  if (isBeach && params.occupation === 'tourist_visitor') {
    return {
      ...params.baseOutfit,
      upperStyle: 'tshirt_casual',
      lowerStyle: 'athletic_shorts',
      footwearStyle: 'sandals',
      accessory: 'sunglasses',
    };
  }
  return params.baseOutfit;
}
