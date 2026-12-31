import {
  CharacterAccessoryId,
  CharacterOutfitConfig,
  FacialHairId,
  FootwearStyle,
  HairStyleId,
  HumanAppearanceSpec,
  LowerGarmentStyle,
  UpperGarmentStyle,
} from '../characters/humanoidGeometry';
import {
  CharacterAnimState,
  FacialExpressionState,
  NPCWalkStyle,
} from '../characters/humanoidAnimations';
import { HumanBodyProportions } from '../characters/humanoidSkeleton';
import {
  NPCOccupationCategory,
  UNIQUE_100_NPC_REGISTRY,
  UNIQUE_NPC_CATEGORY_QUOTAS,
  UniqueNPCRecord,
} from './UniqueNPCRegistry';
import { ISLAND_SETTLEMENTS } from '../world/islandGeography';
import {
  createCelesteAppearanceSpec,
  createPhoenixAppearanceSpec,
} from '../characters/characterModels';

// ============================================================================
// PHASE 36 — COMPLETE NPC CHARACTER DESIGN AND IDENTITY SYSTEM
// Reusable realistic human structure, face/hair/clothing libraries,
// 100 distinct profession character templates, compact 600k-scalable identity
// records, regional clothing/profession rules, 4-tier LOD, and strict
// preservation of Phoenix Carter, Celeste Morgan & established cast.
// ============================================================================

export type BodyArchetypeId =
  | 'adult_average_m'
  | 'adult_average_f'
  | 'adult_athletic_m'
  | 'adult_athletic_f'
  | 'adult_broad_m'
  | 'adult_slender_f'
  | 'younger_student_m'
  | 'younger_student_f'
  | 'senior_adult_m'
  | 'senior_adult_f';

export type FaceShapeId =
  | 'oval'
  | 'square'
  | 'heart'
  | 'round'
  | 'oblong'
  | 'diamond'
  | 'angular'
  | 'soft_broad';

export type ClothingLibraryCategory = 'everyday' | 'professional' | 'outdoor_regional';

export type ClothingGarmentKind =
  // Everyday (11)
  | 't_shirt'
  | 'collared_shirt'
  | 'trousers'
  | 'jeans'
  | 'jacket'
  | 'sweater'
  | 'hoodie'
  | 'skirt'
  | 'casual_dress'
  | 'shoes'
  | 'sneakers'
  // Professional (11)
  | 'office_wear'
  | 'business_suit'
  | 'formal_dress'
  | 'medical_uniform'
  | 'teacher_attire'
  | 'construction_workwear'
  | 'industrial_ppe'
  | 'retail_uniform'
  | 'airport_uniform'
  | 'railway_uniform'
  | 'port_worker_uniform'
  // Outdoor & Regional (7)
  | 'farm_workwear'
  | 'rainwear'
  | 'winter_coat'
  | 'hiking_gear'
  | 'beachwear'
  | 'sportswear'
  | 'casual_tourist';

export type NpcCharacterLodTier = 'near' | 'medium' | 'far' | 'very_far';

export interface BodyArchetypeSpec {
  id: BodyArchetypeId;
  ageGroup: 'younger' | 'adult' | 'senior';
  nonSexualizedValidated: true;
  proportions: HumanBodyProportions;
}

export interface FaceShapePreset {
  id: FaceShapeId;
  foreheadHeight: number;
  eyeSpacing: number;
  browStrength: number;
  noseLength: number;
  earScale: number;
  lipFullness: number;
  jawWidth: number;
  cheekFullness: number;
  chinProminence: number;
}

export interface ClothingCatalogEntry {
  id: ClothingGarmentKind;
  label: string;
  category: ClothingLibraryCategory;
  upperStyle: UpperGarmentStyle;
  lowerStyle: LowerGarmentStyle;
  footwearStyle: FootwearStyle;
  defaultUpperHex: number;
  defaultAccentHex: number;
  defaultLowerHex: number;
  defaultShoeHex: number;
  defaultAccessory: CharacterAccessoryId;
}

export interface HairStyleCatalogEntry {
  id: HairStyleId;
  label: string;
  lengthClass: 'short' | 'medium' | 'long';
  textureClass: 'straight' | 'wavy' | 'curly';
  hairlineType: 'standard' | 'high' | 'receding';
  supportsLodSimplification: boolean;
}

export interface NpcProfessionDesignTemplate {
  templateIndex: number; // 0..99
  templateId: string;
  sourceUniqueNpcId: string;
  category: NPCOccupationCategory;
  categoryLabel: string;
  professionTitle: string;
  bodyArchetype: BodyArchetypeId;
  faceShape: FaceShapeId;
  defaultExpression: FacialExpressionState;
  hairStyle: HairStyleId;
  facialHair: FacialHairId;
  clothingKind: ClothingGarmentKind;
  clothingCategory: ClothingLibraryCategory;
  accessory: CharacterAccessoryId;
  walkStyle: NPCWalkStyle;
  regionalAffinities: string[];
  appearance: HumanAppearanceSpec;
}

export interface CompactNpcIdentityRecord {
  numericId: number;
  id: string;
  displayName: string;
  templateIndex: number; // 0..99
  templateId: string;
  category: NPCOccupationCategory;
  profession: string;
  age: number;
  gender: 'male' | 'female';
  homeSettlementId: string;
  workSettlementId: string;
  faceShape: FaceShapeId;
  skinToneHex: number;
  hairStyle: HairStyleId;
  hairColorHex: number;
  facialHair: FacialHairId;
  clothingKind: ClothingGarmentKind;
  upperColorHex: number;
  lowerColorHex: number;
  personalityTrait: string;
  communicationStyle: 'friendly' | 'formal' | 'concise' | 'warm' | 'analytical';
  socialPreference: 'extroverted' | 'balanced' | 'reserved';
  simulationState: 'active_near' | 'active_medium' | 'background_far' | 'statistical_only';
  isPreservedStoryCharacter: boolean;
}

// ============================================================================
// 1. REALISTIC HUMAN BODY ARCHETYPES (NON-SEXUALIZED, ANATOMICALLY PROPORTIONED)
// ============================================================================

export const BODY_ARCHETYPES: Record<BodyArchetypeId, BodyArchetypeSpec> = {
  adult_average_m: {
    id: 'adult_average_m',
    ageGroup: 'adult',
    nonSexualizedValidated: true,
    proportions: { heightScale: 1.0, shoulderWidth: 1.03, hipWidth: 0.96, torsoDepth: 1.0, waistRatio: 0.96, muscleTone: 0.56, isFemale: false },
  },
  adult_average_f: {
    id: 'adult_average_f',
    ageGroup: 'adult',
    nonSexualizedValidated: true,
    proportions: { heightScale: 0.95, shoulderWidth: 0.93, hipWidth: 1.0, torsoDepth: 0.96, waistRatio: 0.9, muscleTone: 0.42, isFemale: true },
  },
  adult_athletic_m: {
    id: 'adult_athletic_m',
    ageGroup: 'adult',
    nonSexualizedValidated: true,
    proportions: { heightScale: 1.04, shoulderWidth: 1.08, hipWidth: 0.95, torsoDepth: 1.04, waistRatio: 0.94, muscleTone: 0.74, isFemale: false },
  },
  adult_athletic_f: {
    id: 'adult_athletic_f',
    ageGroup: 'adult',
    nonSexualizedValidated: true,
    proportions: { heightScale: 0.98, shoulderWidth: 0.96, hipWidth: 0.98, torsoDepth: 0.98, waistRatio: 0.91, muscleTone: 0.58, isFemale: true },
  },
  adult_broad_m: {
    id: 'adult_broad_m',
    ageGroup: 'adult',
    nonSexualizedValidated: true,
    proportions: { heightScale: 1.02, shoulderWidth: 1.1, hipWidth: 1.02, torsoDepth: 1.08, waistRatio: 1.04, muscleTone: 0.62, isFemale: false },
  },
  adult_slender_f: {
    id: 'adult_slender_f',
    ageGroup: 'adult',
    nonSexualizedValidated: true,
    proportions: { heightScale: 0.94, shoulderWidth: 0.9, hipWidth: 0.96, torsoDepth: 0.93, waistRatio: 0.89, muscleTone: 0.38, isFemale: true },
  },
  younger_student_m: {
    id: 'younger_student_m',
    ageGroup: 'younger',
    nonSexualizedValidated: true,
    proportions: { heightScale: 0.91, shoulderWidth: 0.92, hipWidth: 0.92, torsoDepth: 0.93, waistRatio: 0.94, muscleTone: 0.36, isFemale: false },
  },
  younger_student_f: {
    id: 'younger_student_f',
    ageGroup: 'younger',
    nonSexualizedValidated: true,
    proportions: { heightScale: 0.89, shoulderWidth: 0.88, hipWidth: 0.93, torsoDepth: 0.91, waistRatio: 0.92, muscleTone: 0.32, isFemale: true },
  },
  senior_adult_m: {
    id: 'senior_adult_m',
    ageGroup: 'senior',
    nonSexualizedValidated: true,
    proportions: { heightScale: 0.97, shoulderWidth: 0.99, hipWidth: 0.99, torsoDepth: 1.03, waistRatio: 1.05, muscleTone: 0.38, isFemale: false },
  },
  senior_adult_f: {
    id: 'senior_adult_f',
    ageGroup: 'senior',
    nonSexualizedValidated: true,
    proportions: { heightScale: 0.92, shoulderWidth: 0.91, hipWidth: 0.99, torsoDepth: 0.98, waistRatio: 0.98, muscleTone: 0.32, isFemale: true },
  },
};

export const SUPPORTED_NPC_ANIMATION_STATES: readonly CharacterAnimState[] = [
  'idle',
  'walk_slow',
  'walk',
  'walk_fast',
  'run',
  'turn_left',
  'turn_right',
  'sit',
  'interact',
  'talk',
  'greet',
  'phone_use',
  'architect_work',
  'vehicle_entry',
  'driving',
  'vehicle_exit',
] as const;

// ============================================================================
// 2. FACE, HEAD & HAIR LIBRARY
// ============================================================================

export const FACE_SHAPE_PRESETS: Record<FaceShapeId, FaceShapePreset> = {
  oval: { id: 'oval', foreheadHeight: 0.02, eyeSpacing: 0.0, browStrength: 0.02, noseLength: 0.01, earScale: 1.0, lipFullness: 0.04, jawWidth: -0.02, cheekFullness: 0.03, chinProminence: 0.01 },
  square: { id: 'square', foreheadHeight: 0.0, eyeSpacing: 0.03, browStrength: 0.12, noseLength: 0.05, earScale: 1.04, lipFullness: 0.0, jawWidth: 0.14, cheekFullness: 0.02, chinProminence: 0.08 },
  heart: { id: 'heart', foreheadHeight: 0.05, eyeSpacing: 0.02, browStrength: -0.02, noseLength: -0.03, earScale: 0.96, lipFullness: 0.08, jawWidth: -0.09, cheekFullness: 0.07, chinProminence: -0.04 },
  round: { id: 'round', foreheadHeight: -0.02, eyeSpacing: 0.01, browStrength: -0.01, noseLength: -0.04, earScale: 0.98, lipFullness: 0.06, jawWidth: 0.04, cheekFullness: 0.14, chinProminence: -0.03 },
  oblong: { id: 'oblong', foreheadHeight: 0.07, eyeSpacing: -0.02, browStrength: 0.05, noseLength: 0.09, earScale: 1.02, lipFullness: 0.01, jawWidth: -0.03, cheekFullness: -0.05, chinProminence: 0.06 },
  diamond: { id: 'diamond', foreheadHeight: 0.03, eyeSpacing: 0.02, browStrength: 0.04, noseLength: 0.02, earScale: 0.98, lipFullness: 0.05, jawWidth: -0.06, cheekFullness: 0.09, chinProminence: 0.04 },
  angular: { id: 'angular', foreheadHeight: 0.02, eyeSpacing: 0.01, browStrength: 0.14, noseLength: 0.07, earScale: 1.03, lipFullness: -0.02, jawWidth: 0.11, cheekFullness: -0.07, chinProminence: 0.1 },
  soft_broad: { id: 'soft_broad', foreheadHeight: -0.01, eyeSpacing: 0.03, browStrength: 0.04, noseLength: 0.01, earScale: 1.05, lipFullness: 0.07, jawWidth: 0.08, cheekFullness: 0.11, chinProminence: 0.02 },
};

export const HAIR_STYLE_LIBRARY: HairStyleCatalogEntry[] = [
  { id: 'short_textured', label: 'Short Textured Crop', lengthClass: 'short', textureClass: 'straight', hairlineType: 'standard', supportsLodSimplification: true },
  { id: 'buzz_fade', label: 'Short Tapered Fade', lengthClass: 'short', textureClass: 'straight', hairlineType: 'standard', supportsLodSimplification: true },
  { id: 'curly_crop', label: 'Short Curly Crop', lengthClass: 'short', textureClass: 'curly', hairlineType: 'standard', supportsLodSimplification: true },
  { id: 'side_part', label: 'Classic Side Part', lengthClass: 'medium', textureClass: 'straight', hairlineType: 'standard', supportsLodSimplification: true },
  { id: 'bob_cut', label: 'Structured Medium Bob', lengthClass: 'medium', textureClass: 'straight', hairlineType: 'standard', supportsLodSimplification: true },
  { id: 'wavy_shoulder', label: 'Wavy Shoulder-Length', lengthClass: 'long', textureClass: 'wavy', hairlineType: 'standard', supportsLodSimplification: true },
  { id: 'sleek_ponytail', label: 'Long Tied Ponytail', lengthClass: 'long', textureClass: 'straight', hairlineType: 'high', supportsLodSimplification: true },
  { id: 'bun_updo', label: 'Gathered Bun Updo', lengthClass: 'long', textureClass: 'wavy', hairlineType: 'high', supportsLodSimplification: true },
  { id: 'receding_senior', label: 'Mature Receding Trim', lengthClass: 'short', textureClass: 'straight', hairlineType: 'receding', supportsLodSimplification: true },
  { id: 'long_layered', label: 'Long Layered Flow', lengthClass: 'long', textureClass: 'wavy', hairlineType: 'standard', supportsLodSimplification: true },
  { id: 'braided_crown', label: 'Braided Crown & Tail', lengthClass: 'long', textureClass: 'wavy', hairlineType: 'high', supportsLodSimplification: true },
  { id: 'curly_voluminous', label: 'Voluminous Natural Curls', lengthClass: 'medium', textureClass: 'curly', hairlineType: 'standard', supportsLodSimplification: true },
];

export const FACIAL_HAIR_LIBRARY: readonly FacialHairId[] = [
  'none',
  'light_stubble',
  'trimmed_beard',
  'mustache',
] as const;

export const NATURAL_SKIN_TONES: readonly number[] = [
  0xf6d5be, 0xefc2a2, 0xe2ae84, 0xd49664, 0xc6824e, 0xa8693b, 0x8a5128, 0x67391c,
];

export const NATURAL_HAIR_COLORS: readonly number[] = [
  0x0f172a, 0x1c1917, 0x3b2314, 0x5c3a21, 0x7c4a1d, 0xa16207, 0x9a3412, 0x94a3b8, 0xcbd5e1,
];

// ============================================================================
// 3. COMPLETE CLOTHING LIBRARY (EVERYDAY + PROFESSIONAL + OUTDOOR/REGIONAL)
// ============================================================================

export const CLOTHING_CATALOG: Record<ClothingGarmentKind, ClothingCatalogEntry> = {
  // Everyday (11)
  t_shirt: { id: 't_shirt', label: 'Everyday T-Shirt & Chinos', category: 'everyday', upperStyle: 'tshirt_casual', lowerStyle: 'chinos', footwearStyle: 'sneakers', defaultUpperHex: 0x0284c7, defaultAccentHex: 0xf8fafc, defaultLowerHex: 0x334155, defaultShoeHex: 0xf1f5f9, defaultAccessory: 'none' },
  collared_shirt: { id: 'collared_shirt', label: 'Button-Down Collared Shirt', category: 'everyday', upperStyle: 'shirt_collar', lowerStyle: 'chinos', footwearStyle: 'coastal_loafers', defaultUpperHex: 0x0d9488, defaultAccentHex: 0xe2e8f0, defaultLowerHex: 0x1e293b, defaultShoeHex: 0x451a03, defaultAccessory: 'watch' },
  trousers: { id: 'trousers', label: 'Smart Casual Trousers Set', category: 'everyday', upperStyle: 'shirt_collar', lowerStyle: 'tailored_trousers', footwearStyle: 'dress_shoes', defaultUpperHex: 0x475569, defaultAccentHex: 0xcbd5e1, defaultLowerHex: 0x1e293b, defaultShoeHex: 0x18181b, defaultAccessory: 'watch' },
  jeans: { id: 'jeans', label: 'Casual Denim Jeans & Top', category: 'everyday', upperStyle: 'tshirt_casual', lowerStyle: 'slim_jeans', footwearStyle: 'sneakers', defaultUpperHex: 0x3b82f6, defaultAccentHex: 0xf8fafc, defaultLowerHex: 0x1e3a8a, defaultShoeHex: 0xf8fafc, defaultAccessory: 'none' },
  jacket: { id: 'jacket', label: 'Urban Bomber Jacket', category: 'everyday', upperStyle: 'bomber_jacket', lowerStyle: 'slim_jeans', footwearStyle: 'sneakers', defaultUpperHex: 0x334155, defaultAccentHex: 0x38bdf8, defaultLowerHex: 0x0f172a, defaultShoeHex: 0xe2e8f0, defaultAccessory: 'watch' },
  sweater: { id: 'sweater', label: 'Knit Everyday Sweater', category: 'everyday', upperStyle: 'shirt_collar', lowerStyle: 'chinos', footwearStyle: 'coastal_loafers', defaultUpperHex: 0x9f1239, defaultAccentHex: 0xfecdd3, defaultLowerHex: 0x292524, defaultShoeHex: 0x451a03, defaultAccessory: 'reading_glasses' },
  hoodie: { id: 'hoodie', label: 'Casual Street Hoodie', category: 'everyday', upperStyle: 'hoodie_parka', lowerStyle: 'slim_jeans', footwearStyle: 'sneakers', defaultUpperHex: 0x4338ca, defaultAccentHex: 0xa5b4fc, defaultLowerHex: 0x1e293b, defaultShoeHex: 0xf8fafc, defaultAccessory: 'shoulder_bag' },
  skirt: { id: 'skirt', label: 'Daytime Skirt & Blouse', category: 'everyday', upperStyle: 'shirt_collar', lowerStyle: 'tailored_trousers', footwearStyle: 'coastal_loafers', defaultUpperHex: 0x0f766e, defaultAccentHex: 0x99f6e4, defaultLowerHex: 0x1e293b, defaultShoeHex: 0x1e293b, defaultAccessory: 'shoulder_bag' },
  casual_dress: { id: 'casual_dress', label: 'Casual Summer Dress', category: 'everyday', upperStyle: 'tshirt_casual', lowerStyle: 'chinos', footwearStyle: 'coastal_loafers', defaultUpperHex: 0xe11d48, defaultAccentHex: 0xfda4af, defaultLowerHex: 0xbe123c, defaultShoeHex: 0x78350f, defaultAccessory: 'sunglasses' },
  shoes: { id: 'shoes', label: 'Everyday Leather Footwear Set', category: 'everyday', upperStyle: 'shirt_collar', lowerStyle: 'chinos', footwearStyle: 'dress_shoes', defaultUpperHex: 0x334155, defaultAccentHex: 0x94a3b8, defaultLowerHex: 0x1e293b, defaultShoeHex: 0x292524, defaultAccessory: 'none' },
  sneakers: { id: 'sneakers', label: 'Everyday Sneaker Commuter Set', category: 'everyday', upperStyle: 'tshirt_casual', lowerStyle: 'slim_jeans', footwearStyle: 'sneakers', defaultUpperHex: 0x0369a1, defaultAccentHex: 0x7dd3fc, defaultLowerHex: 0x1e293b, defaultShoeHex: 0xf8fafc, defaultAccessory: 'shoulder_bag' },

  // Professional (11)
  office_wear: { id: 'office_wear', label: 'Modern Office Wear', category: 'professional', upperStyle: 'shirt_collar', lowerStyle: 'tailored_trousers', footwearStyle: 'dress_shoes', defaultUpperHex: 0x1e3a8a, defaultAccentHex: 0x93c5fd, defaultLowerHex: 0x0f172a, defaultShoeHex: 0x18181b, defaultAccessory: 'id_badge' },
  business_suit: { id: 'business_suit', label: 'Tailored Executive Business Suit', category: 'professional', upperStyle: 'tailored_blazer', lowerStyle: 'tailored_trousers', footwearStyle: 'dress_shoes', defaultUpperHex: 0x1e293b, defaultAccentHex: 0x38bdf8, defaultLowerHex: 0x0f172a, defaultShoeHex: 0x090d16, defaultAccessory: 'watch' },
  formal_dress: { id: 'formal_dress', label: 'Formal Business & Hospitality Dress', category: 'professional', upperStyle: 'tailored_blazer', lowerStyle: 'tailored_trousers', footwearStyle: 'dress_shoes', defaultUpperHex: 0x4c1d95, defaultAccentHex: 0xd8b4fe, defaultLowerHex: 0x1e1b4b, defaultShoeHex: 0x18181b, defaultAccessory: 'watch' },
  medical_uniform: { id: 'medical_uniform', label: 'Hospital Scrubs & Medical Coat', category: 'professional', upperStyle: 'uniform_tunic', lowerStyle: 'tailored_trousers', footwearStyle: 'sneakers', defaultUpperHex: 0xf8fafc, defaultAccentHex: 0x0d9488, defaultLowerHex: 0x0f766e, defaultShoeHex: 0xf1f5f9, defaultAccessory: 'stethoscope' },
  teacher_attire: { id: 'teacher_attire', label: 'Academic Faculty Blazer & Trousers', category: 'professional', upperStyle: 'tailored_blazer', lowerStyle: 'chinos', footwearStyle: 'coastal_loafers', defaultUpperHex: 0x78350f, defaultAccentHex: 0xfde68a, defaultLowerHex: 0x334155, defaultShoeHex: 0x451a03, defaultAccessory: 'reading_glasses' },
  construction_workwear: { id: 'construction_workwear', label: 'Construction High-Vis Safety Vest', category: 'professional', upperStyle: 'work_vest', lowerStyle: 'cargo_work_pants', footwearStyle: 'work_boots', defaultUpperHex: 0xea580c, defaultAccentHex: 0xfacc15, defaultLowerHex: 0x334155, defaultShoeHex: 0x451a03, defaultAccessory: 'safety_hardhat' },
  industrial_ppe: { id: 'industrial_ppe', label: 'Industrial Protective Workwear', category: 'professional', upperStyle: 'work_vest', lowerStyle: 'cargo_work_pants', footwearStyle: 'work_boots', defaultUpperHex: 0xd97706, defaultAccentHex: 0xfef08a, defaultLowerHex: 0x1e293b, defaultShoeHex: 0x292524, defaultAccessory: 'safety_hardhat' },
  retail_uniform: { id: 'retail_uniform', label: 'Retail & Store Associate Uniform', category: 'professional', upperStyle: 'shirt_collar', lowerStyle: 'chinos', footwearStyle: 'sneakers', defaultUpperHex: 0x0284c7, defaultAccentHex: 0xbae6fd, defaultLowerHex: 0x1e293b, defaultShoeHex: 0x18181b, defaultAccessory: 'id_badge' },
  airport_uniform: { id: 'airport_uniform', label: 'Airport Operations & Crew Uniform', category: 'professional', upperStyle: 'uniform_tunic', lowerStyle: 'tailored_trousers', footwearStyle: 'dress_shoes', defaultUpperHex: 0x1e3a8a, defaultAccentHex: 0xfbbf24, defaultLowerHex: 0x0f172a, defaultShoeHex: 0x0f172a, defaultAccessory: 'id_badge' },
  railway_uniform: { id: 'railway_uniform', label: 'Railway & Metro Operator Uniform', category: 'professional', upperStyle: 'uniform_tunic', lowerStyle: 'tailored_trousers', footwearStyle: 'work_boots', defaultUpperHex: 0x0369a1, defaultAccentHex: 0x38bdf8, defaultLowerHex: 0x0f172a, defaultShoeHex: 0x18181b, defaultAccessory: 'police_cap' },
  port_worker_uniform: { id: 'port_worker_uniform', label: 'Port & Dockside Logistics Workwear', category: 'professional', upperStyle: 'work_vest', lowerStyle: 'cargo_work_pants', footwearStyle: 'work_boots', defaultUpperHex: 0x0ea5e9, defaultAccentHex: 0xfacc15, defaultLowerHex: 0x1e293b, defaultShoeHex: 0x451a03, defaultAccessory: 'safety_hardhat' },

  // Outdoor & Regional (7)
  farm_workwear: { id: 'farm_workwear', label: 'Agricultural Field & Farm Workwear', category: 'outdoor_regional', upperStyle: 'shirt_collar', lowerStyle: 'cargo_work_pants', footwearStyle: 'work_boots', defaultUpperHex: 0x15803d, defaultAccentHex: 0xfde047, defaultLowerHex: 0x44403c, defaultShoeHex: 0x451a03, defaultAccessory: 'none' },
  rainwear: { id: 'rainwear', label: 'Waterproof Coastal Rain Parka', category: 'outdoor_regional', upperStyle: 'hoodie_parka', lowerStyle: 'cargo_work_pants', footwearStyle: 'work_boots', defaultUpperHex: 0xca8a04, defaultAccentHex: 0xfef08a, defaultLowerHex: 0x1e293b, defaultShoeHex: 0x18181b, defaultAccessory: 'none' },
  winter_coat: { id: 'winter_coat', label: 'Frostpeak Alpine Insulated Parka', category: 'outdoor_regional', upperStyle: 'hoodie_parka', lowerStyle: 'cargo_work_pants', footwearStyle: 'work_boots', defaultUpperHex: 0x1e40af, defaultAccentHex: 0xe2e8f0, defaultLowerHex: 0x0f172a, defaultShoeHex: 0x292524, defaultAccessory: 'none' },
  hiking_gear: { id: 'hiking_gear', label: 'Evergreen Forest Hiking Jacket & Boots', category: 'outdoor_regional', upperStyle: 'bomber_jacket', lowerStyle: 'cargo_work_pants', footwearStyle: 'work_boots', defaultUpperHex: 0x166534, defaultAccentHex: 0x86efac, defaultLowerHex: 0x3f3f46, defaultShoeHex: 0x451a03, defaultAccessory: 'shoulder_bag' },
  beachwear: { id: 'beachwear', label: 'Resort Coastal Casual Beachwear', category: 'outdoor_regional', upperStyle: 'tshirt_casual', lowerStyle: 'chinos', footwearStyle: 'coastal_loafers', defaultUpperHex: 0x06b6d4, defaultAccentHex: 0xfde047, defaultLowerHex: 0xd6d3d1, defaultShoeHex: 0x78350f, defaultAccessory: 'sunglasses' },
  sportswear: { id: 'sportswear', label: 'Athletic Running & Recreation Wear', category: 'outdoor_regional', upperStyle: 'tshirt_casual', lowerStyle: 'slim_jeans', footwearStyle: 'sneakers', defaultUpperHex: 0x10b981, defaultAccentHex: 0xf8fafc, defaultLowerHex: 0x18181b, defaultShoeHex: 0xf8fafc, defaultAccessory: 'watch' },
  casual_tourist: { id: 'casual_tourist', label: 'Island Visitor & Sightseeing Outfit', category: 'outdoor_regional', upperStyle: 'tshirt_casual', lowerStyle: 'chinos', footwearStyle: 'sneakers', defaultUpperHex: 0xf97316, defaultAccentHex: 0xfef08a, defaultLowerHex: 0x475569, defaultShoeHex: 0xf8fafc, defaultAccessory: 'sunglasses' },
};

// ============================================================================
// 4. 100 DISTINCT PROFESSION CHARACTER DESIGN TEMPLATES
// Exact counts across all 13 categories: 12+10+8+8+6+8+8+8+5+6+8+5+8 = 100
// ============================================================================

export const PROFESSION_TEMPLATE_QUOTAS = UNIQUE_NPC_CATEGORY_QUOTAS;

const FACE_SHAPE_LIST = Object.keys(FACE_SHAPE_PRESETS) as FaceShapeId[];

function pickClothingKindForUniqueNpc(rec: UniqueNPCRecord): ClothingGarmentKind {
  const idx = rec.index;
  switch (rec.category) {
    case 'office_worker':
      return idx % 3 === 0 ? 'business_suit' : idx % 3 === 1 ? 'office_wear' : 'formal_dress';
    case 'shopkeeper_owner':
      return idx % 3 === 0 ? 'retail_uniform' : idx % 3 === 1 ? 'collared_shirt' : 'sweater';
    case 'restaurant_cafe':
      return idx % 2 === 0 ? 'retail_uniform' : 't_shirt';
    case 'police_security':
      return 'airport_uniform';
    case 'medical_emergency':
      return 'medical_uniform';
    case 'teacher_student':
      return rec.age < 24 ? (idx % 2 === 0 ? 'hoodie' : 'jeans') : 'teacher_attire';
    case 'construction_industrial':
      return idx % 2 === 0 ? 'construction_workwear' : 'industrial_ppe';
    case 'driver_transit':
      return idx % 2 === 0 ? 'railway_uniform' : 'jacket';
    case 'architect_engineer':
      return idx % 2 === 0 ? 'office_wear' : 'construction_workwear';
    case 'farmer_rural':
      return idx % 3 === 0 ? 'rainwear' : 'farm_workwear';
    case 'tourist_visitor':
      return idx % 3 === 0 ? 'casual_tourist' : idx % 3 === 1 ? 'beachwear' : 'hiking_gear';
    case 'port_airport':
      return idx % 2 === 0 ? 'port_worker_uniform' : 'airport_uniform';
    case 'entertainment_hospitality':
      return idx % 3 === 0 ? 'formal_dress' : idx % 3 === 1 ? 'casual_dress' : 'sportswear';
  }
}

function pickBodyArchetype(rec: UniqueNPCRecord): BodyArchetypeId {
  if (rec.age < 23) return rec.gender === 'female' ? 'younger_student_f' : 'younger_student_m';
  if (rec.age >= 58) return rec.gender === 'female' ? 'senior_adult_f' : 'senior_adult_m';
  if (rec.category === 'police_security' || rec.category === 'construction_industrial') {
    return rec.gender === 'female' ? 'adult_athletic_f' : 'adult_broad_m';
  }
  if (rec.index % 3 === 0) {
    return rec.gender === 'female' ? 'adult_athletic_f' : 'adult_athletic_m';
  }
  if (rec.index % 3 === 1) {
    return rec.gender === 'female' ? 'adult_slender_f' : 'adult_average_m';
  }
  return rec.gender === 'female' ? 'adult_average_f' : 'adult_average_m';
}

function pickDefaultExpression(rec: UniqueNPCRecord): FacialExpressionState {
  switch (rec.category) {
    case 'police_security':
    case 'construction_industrial':
      return 'serious';
    case 'tourist_visitor':
    case 'entertainment_hospitality':
    case 'restaurant_cafe':
      return 'happy';
    default:
      return rec.index % 4 === 0 ? 'happy' : 'neutral';
  }
}

export const NPC_100_PROFESSION_TEMPLATES: NpcProfessionDesignTemplate[] =
  UNIQUE_100_NPC_REGISTRY.map((rec): NpcProfessionDesignTemplate => {
    const faceShape = FACE_SHAPE_LIST[rec.index % FACE_SHAPE_LIST.length];
    const bodyArchetype = pickBodyArchetype(rec);
    const clothingKind = pickClothingKindForUniqueNpc(rec);
    const clothingEntry = CLOTHING_CATALOG[clothingKind];
    const facePreset = FACE_SHAPE_PRESETS[faceShape];

    const appearance: HumanAppearanceSpec = {
      ...rec.appearance,
      proportions: { ...BODY_ARCHETYPES[bodyArchetype].proportions },
      jawWidth: facePreset.jawWidth,
      cheekFullness: facePreset.cheekFullness,
      noseLength: facePreset.noseLength,
      lipFullness: facePreset.lipFullness,
      browStrength: facePreset.browStrength,
    };

    return {
      templateIndex: rec.index,
      templateId: `tpl_npc_${String(rec.index + 1).padStart(3, '0')}_${rec.category}`,
      sourceUniqueNpcId: rec.id,
      category: rec.category,
      categoryLabel: rec.categoryLabel,
      professionTitle: rec.occupation,
      bodyArchetype,
      faceShape,
      defaultExpression: pickDefaultExpression(rec),
      hairStyle: rec.appearance.hairStyle,
      facialHair: rec.appearance.facialHair,
      clothingKind,
      clothingCategory: clothingEntry.category,
      accessory: rec.appearance.outfit.accessory ?? clothingEntry.defaultAccessory,
      walkStyle: rec.walkStyle,
      regionalAffinities: [rec.settlementId],
      appearance,
    };
  });

// ============================================================================
// 5. PRESERVATION GUARD FOR PHOENIX CARTER, CELESTE MORGAN & ESTABLISHED CAST
// ============================================================================

export const PRESERVED_HERO_CHARACTER_SPECS = {
  phoenix_carter: createPhoenixAppearanceSpec(),
  celeste_morgan: createCelesteAppearanceSpec('casual'),
} as const;

export const PRESERVED_STORY_CAST_IDS = new Set<string>([
  'phoenix_carter',
  'celeste_morgan',
  'npc_arjun_mehta',
  'npc_maya_lin',
  'npc_dev_kapoor',
  'npc_elena_vance',
  'npc_priya_nair',
  'npc_marcus_cole',
]);

export function isPreservedStoryCharacter(id: string): boolean {
  return PRESERVED_STORY_CAST_IDS.has(id);
}

// ============================================================================
// 6. REGIONAL PROFESSION & CLOTHING DISTRIBUTION + COMPACT 600K IDENTITY SYSTEM
// ============================================================================

const REGION_CATEGORY_WEIGHTS: Record<string, NPCOccupationCategory[]> = {
  vice_bay_city: ['office_worker', 'shopkeeper_owner', 'restaurant_cafe', 'tourist_visitor', 'driver_transit', 'police_security', 'medical_emergency', 'entertainment_hospitality'],
  metrovale_city: ['office_worker', 'architect_engineer', 'shopkeeper_owner', 'police_security', 'driver_transit', 'medical_emergency', 'teacher_student'],
  ironridge_industrial: ['construction_industrial', 'driver_transit', 'architect_engineer', 'port_airport', 'police_security'],
  port_royale_harbor: ['port_airport', 'driver_transit', 'construction_industrial', 'police_security', 'shopkeeper_owner', 'tourist_visitor'],
  urbanverse_airport: ['port_airport', 'tourist_visitor', 'driver_transit', 'police_security', 'office_worker', 'entertainment_hospitality'],
  greenfield_farms: ['farmer_rural', 'shopkeeper_owner', 'driver_transit', 'teacher_student'],
  eastern_frontier: ['farmer_rural', 'tourist_visitor', 'driver_transit', 'shopkeeper_owner'],
  frostpeak_mountains: ['tourist_visitor', 'entertainment_hospitality', 'medical_emergency', 'farmer_rural'],
  evergreen_forest: ['farmer_rural', 'tourist_visitor', 'teacher_student'],
  paradise_beach: ['tourist_visitor', 'entertainment_hospitality', 'restaurant_cafe', 'shopkeeper_owner'],
  silver_sands_beach: ['tourist_visitor', 'entertainment_hospitality', 'restaurant_cafe'],
  oceanview_bay: ['tourist_visitor', 'restaurant_cafe', 'shopkeeper_owner', 'port_airport'],
  dreamland_entertainment: ['entertainment_hospitality', 'tourist_visitor', 'restaurant_cafe', 'shopkeeper_owner', 'driver_transit'],
  sunridge_hills: ['teacher_student', 'office_worker', 'shopkeeper_owner', 'medical_emergency', 'driver_transit'],
  riverview_town: ['teacher_student', 'shopkeeper_owner', 'medical_emergency', 'restaurant_cafe', 'office_worker'],
  zenith_lake: ['tourist_visitor', 'entertainment_hospitality', 'architect_engineer', 'restaurant_cafe'],
  westridge_cliffs: ['farmer_rural', 'tourist_visitor', 'port_airport', 'shopkeeper_owner'],
};

const PERSONALITY_TRAITS = [
  'Observant & methodical',
  'Warm & community-focused',
  'Energetic & outgoing',
  'Calm & dependable',
  'Curious & detail-oriented',
  'Practical & straightforward',
  'Cheerful & hospitable',
  'Focused & disciplined',
];

const COMM_STYLES: CompactNpcIdentityRecord['communicationStyle'][] = [
  'friendly',
  'formal',
  'concise',
  'warm',
  'analytical',
];

const SOCIAL_PREFS: CompactNpcIdentityRecord['socialPreference'][] = [
  'extroverted',
  'balanced',
  'reserved',
];

const COMPACT_FIRST_M = ['Liam', 'Noah', 'Mateo', 'Kenji', 'Tariq', 'Rohan', 'Soren', 'Devon', 'Caleb', 'Omar', 'Julian', 'Henrik', 'Gabriel', 'Isaac', 'Elias', 'Hugo'];
const COMPACT_FIRST_F = ['Nadia', 'Claire', 'Sienna', 'Yuki', 'Camila', 'Zara', 'Mina', 'Bianca', 'Noor', 'Iris', 'Freya', 'Simone', 'Talia', 'Amina', 'Maren', 'Anya'];
const COMPACT_LAST = ['Alvarez', 'Sato', 'Kowalska', 'Benson', 'Okafor', 'Mercer', 'Lindqvist', 'Hassan', 'Ferreira', 'Choi', 'Keller', 'Montoya', 'Diallo', 'Nakamura', 'Vargas', 'Bhatia'];

function hashU32(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

export function selectProfessionTemplateForRegion(
  settlementId: string,
  seed: number
): NpcProfessionDesignTemplate {
  const allowedCats = REGION_CATEGORY_WEIGHTS[settlementId] ?? ['office_worker', 'shopkeeper_owner', 'tourist_visitor'];
  const h = hashU32(seed);
  const chosenCategory = allowedCats[h % allowedCats.length];
  const candidates = NPC_100_PROFESSION_TEMPLATES.filter((t) => t.category === chosenCategory);
  if (candidates.length === 0) {
    return NPC_100_PROFESSION_TEMPLATES[h % NPC_100_PROFESSION_TEMPLATES.length];
  }
  return candidates[(h >>> 8) % candidates.length];
}

export function resolveNpcCharacterLodTier(distanceMeters: number): NpcCharacterLodTier {
  if (distanceMeters < 40) return 'near';
  if (distanceMeters < 110) return 'medium';
  if (distanceMeters < 240) return 'far';
  return 'very_far';
}

export function buildAppearanceFromIdentity(record: CompactNpcIdentityRecord): HumanAppearanceSpec {
  const tpl = NPC_100_PROFESSION_TEMPLATES[record.templateIndex] ?? NPC_100_PROFESSION_TEMPLATES[0];
  const facePreset = FACE_SHAPE_PRESETS[record.faceShape] ?? FACE_SHAPE_PRESETS.oval;
  const cloth = CLOTHING_CATALOG[record.clothingKind] ?? CLOTHING_CATALOG.t_shirt;

  return {
    ...tpl.appearance,
    id: record.id,
    isFemale: record.gender === 'female',
    skinToneHex: record.skinToneHex,
    hairColorHex: record.hairColorHex,
    hairStyle: record.hairStyle,
    facialHair: record.gender === 'female' ? 'none' : record.facialHair,
    jawWidth: facePreset.jawWidth,
    cheekFullness: facePreset.cheekFullness,
    noseLength: facePreset.noseLength,
    lipFullness: facePreset.lipFullness,
    browStrength: facePreset.browStrength,
    outfit: {
      upperStyle: cloth.upperStyle,
      lowerStyle: cloth.lowerStyle,
      footwearStyle: cloth.footwearStyle,
      upperColorHex: record.upperColorHex,
      upperAccentHex: cloth.defaultAccentHex,
      innerShirtHex: 0xf8fafc,
      lowerColorHex: record.lowerColorHex,
      shoeColorHex: cloth.defaultShoeHex,
      showUVBackEmblem: false,
      accessory: tpl.accessory,
    },
    detailLevel: 'npc_full',
  };
}

/**
 * Deterministic compact NPC identity generator scalable to 600,000 persistent identities
 * without pre-allocating 600,000 3D meshes or heavy objects.
 */
export class NPCIdentityRegistry {
  public readonly maxSupportedCapacity = 600_000;
  private readonly overrideCache = new Map<number, CompactNpcIdentityRecord>();

  public getIdentity(numericId: number, preferredSettlementId?: string): CompactNpcIdentityRecord {
    const safeId = Math.max(0, Math.min(this.maxSupportedCapacity - 1, Math.floor(numericId)));
    const cached = this.overrideCache.get(safeId);
    if (cached) return cached;

    // Indices 0..99 map 1:1 to the 100 canonical Unique NPC templates
    if (safeId < NPC_100_PROFESSION_TEMPLATES.length) {
      const rec = UNIQUE_100_NPC_REGISTRY[safeId];
      const tpl = NPC_100_PROFESSION_TEMPLATES[safeId];
      return {
        numericId: safeId,
        id: rec.id,
        displayName: rec.name,
        templateIndex: safeId,
        templateId: tpl.templateId,
        category: tpl.category,
        profession: tpl.professionTitle,
        age: rec.age,
        gender: rec.gender,
        homeSettlementId: rec.settlementId,
        workSettlementId: rec.settlementId,
        faceShape: tpl.faceShape,
        skinToneHex: tpl.appearance.skinToneHex,
        hairStyle: tpl.hairStyle,
        hairColorHex: tpl.appearance.hairColorHex,
        facialHair: tpl.facialHair,
        clothingKind: tpl.clothingKind,
        upperColorHex: tpl.appearance.outfit.upperColorHex,
        lowerColorHex: tpl.appearance.outfit.lowerColorHex,
        personalityTrait: rec.personality,
        communicationStyle: COMM_STYLES[safeId % COMM_STYLES.length],
        socialPreference: SOCIAL_PREFS[safeId % SOCIAL_PREFS.length],
        simulationState: 'statistical_only',
        isPreservedStoryCharacter: false,
      };
    }

    // Compact deterministic generation for IDs 100..599,999
    const h1 = hashU32(safeId * 73 + 19);
    const h2 = hashU32(safeId * 197 + 41);
    const primarySettlements = ISLAND_SETTLEMENTS.slice(0, 17);
    const homeSettlementId =
      preferredSettlementId ?? primarySettlements[h1 % primarySettlements.length].id;
    const workSettlementId =
      (h2 & 3) === 0
        ? primarySettlements[(h2 >>> 4) % primarySettlements.length].id
        : homeSettlementId;

    const tpl = selectProfessionTemplateForRegion(workSettlementId, h1);
    const gender: 'male' | 'female' = (h2 & 1) === 0 ? 'female' : 'male';
    const first =
      gender === 'female'
        ? COMPACT_FIRST_F[(h1 >>> 4) % COMPACT_FIRST_F.length]
        : COMPACT_FIRST_M[(h1 >>> 4) % COMPACT_FIRST_M.length];
    const last = COMPACT_LAST[(h2 >>> 6) % COMPACT_LAST.length];
    const age = 19 + ((h1 >>> 12) % 48);

    // Regional weather/climate clothing adaptation
    let clothingKind = tpl.clothingKind;
    if (homeSettlementId === 'frostpeak_mountains' && tpl.clothingCategory === 'everyday') {
      clothingKind = 'winter_coat';
    } else if (
      (homeSettlementId === 'paradise_beach' || homeSettlementId === 'silver_sands_beach') &&
      tpl.clothingCategory === 'everyday'
    ) {
      clothingKind = 'beachwear';
    } else if (homeSettlementId === 'evergreen_forest' && tpl.clothingCategory === 'everyday') {
      clothingKind = 'hiking_gear';
    }

    const clothEntry = CLOTHING_CATALOG[clothingKind];
    const skinToneHex = NATURAL_SKIN_TONES[(h1 >>> 16) % NATURAL_SKIN_TONES.length];
    const hairColorHex =
      age >= 58 ? 0x94a3b8 : NATURAL_HAIR_COLORS[(h2 >>> 12) % (NATURAL_HAIR_COLORS.length - 1)];
    const hairStyle = HAIR_STYLE_LIBRARY[(h1 >>> 20) % HAIR_STYLE_LIBRARY.length].id;
    const facialHair: FacialHairId =
      gender === 'female' ? 'none' : FACIAL_HAIR_LIBRARY[(h2 >>> 18) % FACIAL_HAIR_LIBRARY.length];

    return {
      numericId: safeId,
      id: `citizen_${String(safeId).padStart(6, '0')}`,
      displayName: `${first} ${last}`,
      templateIndex: tpl.templateIndex,
      templateId: tpl.templateId,
      category: tpl.category,
      profession: tpl.professionTitle,
      age,
      gender,
      homeSettlementId,
      workSettlementId,
      faceShape: FACE_SHAPE_LIST[(h2 >>> 22) % FACE_SHAPE_LIST.length],
      skinToneHex,
      hairStyle,
      hairColorHex,
      facialHair,
      clothingKind,
      upperColorHex: clothEntry.defaultUpperHex,
      lowerColorHex: clothEntry.defaultLowerHex,
      personalityTrait: PERSONALITY_TRAITS[(h1 >>> 24) % PERSONALITY_TRAITS.length],
      communicationStyle: COMM_STYLES[(h2 >>> 2) % COMM_STYLES.length],
      socialPreference: SOCIAL_PREFS[(h2 >>> 10) % SOCIAL_PREFS.length],
      simulationState: 'statistical_only',
      isPreservedStoryCharacter: false,
    };
  }
}

export const globalNpcIdentityRegistry = new NPCIdentityRegistry();

export function auditNpcDesignLibrary(): {
  valid: boolean;
  totalTemplates: number;
  categoryCounts: Record<NPCOccupationCategory, number>;
  clothingItemCount: number;
  faceShapeCount: number;
  hairStyleCount: number;
  bodyArchetypeCount: number;
  issues: string[];
} {
  const issues: string[] = [];
  const counts = {} as Record<NPCOccupationCategory, number>;
  for (const key of Object.keys(PROFESSION_TEMPLATE_QUOTAS) as NPCOccupationCategory[]) {
    counts[key] = 0;
  }
  const seenIds = new Set<string>();
  for (const tpl of NPC_100_PROFESSION_TEMPLATES) {
    counts[tpl.category] = (counts[tpl.category] ?? 0) + 1;
    if (seenIds.has(tpl.templateId)) {
      issues.push(`Duplicate templateId ${tpl.templateId}`);
    }
    seenIds.add(tpl.templateId);
  }

  for (const [cat, expected] of Object.entries(PROFESSION_TEMPLATE_QUOTAS)) {
    const actual = counts[cat as NPCOccupationCategory] ?? 0;
    if (actual !== expected) {
      issues.push(`Category ${cat} count mismatch: expected ${expected}, got ${actual}`);
    }
  }

  if (NPC_100_PROFESSION_TEMPLATES.length !== 100) {
    issues.push(`Expected 100 profession templates, got ${NPC_100_PROFESSION_TEMPLATES.length}`);
  }

  // Verify Phoenix & Celeste remain preserved
  if (PRESERVED_HERO_CHARACTER_SPECS.phoenix_carter.id !== 'phoenix_carter') {
    issues.push('Phoenix Carter hero spec altered');
  }
  if (PRESERVED_HERO_CHARACTER_SPECS.celeste_morgan.id !== 'celeste_morgan') {
    issues.push('Celeste Morgan hero spec altered');
  }

  return {
    valid: issues.length === 0,
    totalTemplates: NPC_100_PROFESSION_TEMPLATES.length,
    categoryCounts: counts,
    clothingItemCount: Object.keys(CLOTHING_CATALOG).length,
    faceShapeCount: Object.keys(FACE_SHAPE_PRESETS).length,
    hairStyleCount: HAIR_STYLE_LIBRARY.length,
    bodyArchetypeCount: Object.keys(BODY_ARCHETYPES).length,
    issues,
  };
}
