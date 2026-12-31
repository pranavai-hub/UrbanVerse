import { PlayableCharacterId, WeatherState } from '../../types/game';
import {
  ACCESSORY_CATALOG,
  FOOTWEAR_CATALOG,
  LOWER_GARMENT_CATALOG,
  UPPER_GARMENT_CATALOG,
} from '../characters/clothingLibraryPhase89';

// ============================================================================
// PHASE 122 — ADVANCED CLOTHING, ACCESSORIES & CHARACTER CUSTOMISATION
// Extends existing clothingLibraryPhase89 without duplicating garment catalogs.
// Adds clothing stores/brands, ownership, care/wash/repair condition, saved
// outfit CRUD (save/rename/duplicate/delete/restore), multi-accessory slot
// compatibility, weather comfort simulation, and NPC contextual outfit lookup.
// ============================================================================

export type ExtendedClothingCategory122 =
  | 'T-Shirts & Shirts'
  | 'Jackets & Coats'
  | 'Hoodies & Sweatshirts'
  | 'Trousers & Jeans'
  | 'Shorts'
  | 'Formal Suits'
  | 'Traditional'
  | 'Sportswear'
  | 'Casual'
  | 'Footwear'
  | 'Seasonal'
  | 'Special Event'
  | 'Accessories';

export interface ClothingStoreItem122 {
  id: string;
  name: string;
  brand: string;
  storeId: string;
  category: ExtendedClothingCategory122;
  priceCredits: number;
  slot: 'upper' | 'lower' | 'footwear' | 'accessory';
  refId: string;
  weatherSuitability: 'all' | 'rain' | 'cold' | 'warm';
  description: string;
}

export interface ClothingStore122 {
  id: string;
  name: string;
  storeType: 'fashion' | 'sportswear' | 'footwear' | 'luxury' | 'accessories' | 'department';
  district: string;
  brand: string;
  hasFittingArea: boolean;
}

export interface SavedOutfitRecord122 {
  id: string;
  characterId: PlayableCharacterId;
  name: string;
  upperRef: string;
  lowerRef: string;
  footwearRef: string;
  accessoryRefs: string[]; // compatible multi-accessory slots
  primaryHex: string;
  storyProtected: boolean;
}

export interface ClothingConditionState122 {
  itemId: string;
  conditionPct: number;
  cleanlinessPct: number;
}

export interface ClothingSnapshotP122 {
  version: 1;
  ownedItemIds: string[];
  conditionByItem: Record<string, ClothingConditionState122>;
  savedOutfits: SavedOutfitRecord122[];
  activeOutfitIdByChar: Record<PlayableCharacterId, string>;
  outfitSeq: number;
}

export const CLOTHING_STORES_122: readonly ClothingStore122[] = [
  { id: 'cstore_coral_atelier', name: 'Coral Galleria Fashion Atelier', storeType: 'fashion', district: 'Downtown Vice Bay', brand: 'Maris & Co.', hasFittingArea: true },
  { id: 'cstore_ocean_sport', name: 'Ocean Drive Athletics', storeType: 'sportswear', district: 'Ocean Drive', brand: 'PulseTrack', hasFittingArea: true },
  { id: 'cstore_harbour_sole', name: 'Harbour Sole Footwear Studio', storeType: 'footwear', district: 'Port Royale', brand: 'StrideLab', hasFittingArea: true },
  { id: 'cstore_aethel_lux', name: 'Aethelgard Luxury House', storeType: 'luxury', district: 'Metrovale Core', brand: 'Aethelgard', hasFittingArea: true },
  { id: 'cstore_vicewave_acc', name: 'ViceWave Accessories Boutique', storeType: 'accessories', district: 'Coral Galleria', brand: 'Silverline', hasFittingArea: false },
  { id: 'cstore_metro_dept', name: 'Metrovale Department Apparel', storeType: 'department', district: 'Metrovale Central', brand: 'CivicLine', hasFittingArea: true },
] as const;

export const CLOTHING_STORE_CATALOG_122: readonly ClothingStoreItem122[] = [
  { id: 'cloth_bomber_bay', name: 'Vice Bay Bomber Jacket', brand: 'Maris & Co.', storeId: 'cstore_coral_atelier', category: 'Jackets & Coats', priceCredits: 95, slot: 'upper', refId: 'bomber_jacket', weatherSuitability: 'all', description: 'Classic coastal zip jacket with crisp shoulders.' },
  { id: 'cloth_raincoat_pro', name: 'Waterproof Coastal Raincoat', brand: 'Maris & Co.', storeId: 'cstore_coral_atelier', category: 'Seasonal', priceCredits: 120, slot: 'upper', refId: 'raincoat', weatherSuitability: 'rain', description: 'Sealed shell crafted for heavy Vice Bay showers.' },
  { id: 'cloth_wool_coat', name: 'Frostpeak Wool Overcoat', brand: 'Aethelgard', storeId: 'cstore_aethel_lux', category: 'Seasonal', priceCredits: 220, slot: 'upper', refId: 'long_coat', weatherSuitability: 'cold', description: 'Warm tailored overcoat suited for mountain passes.' },
  { id: 'cloth_formal_blazer', name: 'Aethelgard Formal Suit Blazer', brand: 'Aethelgard', storeId: 'cstore_aethel_lux', category: 'Formal Suits', priceCredits: 260, slot: 'upper', refId: 'tailored_blazer', weatherSuitability: 'all', description: 'Sharp boardroom and gala-ready jacket.' },
  { id: 'cloth_traditional_kurta', name: 'Heritage Woven Tunic Set', brand: 'CivicLine', storeId: 'cstore_metro_dept', category: 'Traditional', priceCredits: 110, slot: 'upper', refId: 'shirt_collar', weatherSuitability: 'warm', description: 'Festive breathable woven tunic for cultural events.' },
  { id: 'cloth_event_gala', name: 'Starlight Event Evening Jacket', brand: 'Aethelgard', storeId: 'cstore_aethel_lux', category: 'Special Event', priceCredits: 310, slot: 'upper', refId: 'tailored_blazer', weatherSuitability: 'all', description: 'Limited concert & awards night edition.' },
  { id: 'cloth_hoodie_street', name: 'Harbour Fleece Hoodie', brand: 'PulseTrack', storeId: 'cstore_ocean_sport', category: 'Hoodies & Sweatshirts', priceCredits: 65, slot: 'upper', refId: 'hoodie_parka', weatherSuitability: 'cold', description: 'Soft midweight street hoodie.' },
  { id: 'cloth_tee_everyday', name: 'Everyday Cotton T-Shirt', brand: 'CivicLine', storeId: 'cstore_metro_dept', category: 'T-Shirts & Shirts', priceCredits: 35, slot: 'upper', refId: 'tshirt_casual', weatherSuitability: 'warm', description: 'Breathable coastal tee.' },
  { id: 'cloth_track_jacket', name: 'PulseTrack Athletic Jacket', brand: 'PulseTrack', storeId: 'cstore_ocean_sport', category: 'Sportswear', priceCredits: 85, slot: 'upper', refId: 'sportswear_track', weatherSuitability: 'all', description: 'Lightweight stretch running jacket.' },
  { id: 'cloth_jeans_slim', name: 'Indigo Slim Denim Jeans', brand: 'Maris & Co.', storeId: 'cstore_coral_atelier', category: 'Trousers & Jeans', priceCredits: 70, slot: 'lower', refId: 'slim_jeans', weatherSuitability: 'all', description: 'Durable everyday denim.' },
  { id: 'cloth_shorts_run', name: 'Coastal Running Shorts', brand: 'PulseTrack', storeId: 'cstore_ocean_sport', category: 'Shorts', priceCredits: 42, slot: 'lower', refId: 'athletic_shorts', weatherSuitability: 'warm', description: 'Quick-dry athletic shorts.' },
  { id: 'cloth_sneakers_urban', name: 'StrideLab Urban Sneakers', brand: 'StrideLab', storeId: 'cstore_harbour_sole', category: 'Footwear', priceCredits: 90, slot: 'footwear', refId: 'sneakers', weatherSuitability: 'all', description: 'Cushioned street sneakers.' },
  { id: 'cloth_dress_shoes', name: 'Polished Oxford Shoes', brand: 'Aethelgard', storeId: 'cstore_harbour_sole', category: 'Footwear', priceCredits: 165, slot: 'footwear', refId: 'dress_shoes', weatherSuitability: 'all', description: 'Formal leather dress shoes.' },
  { id: 'cloth_acc_watch', name: 'Silverline Chrono Watch', brand: 'Silverline', storeId: 'cstore_vicewave_acc', category: 'Accessories', priceCredits: 140, slot: 'accessory', refId: 'watch', weatherSuitability: 'all', description: 'Stainless bezel wristwatch.' },
  { id: 'cloth_acc_shades', name: 'Aviator Sun Glasses', brand: 'Silverline', storeId: 'cstore_vicewave_acc', category: 'Accessories', priceCredits: 55, slot: 'accessory', refId: 'sunglasses', weatherSuitability: 'warm', description: 'UV-tinted coastal shades.' },
  { id: 'cloth_acc_cap', name: 'Vice Bay Street Cap', brand: 'PulseTrack', storeId: 'cstore_vicewave_acc', category: 'Accessories', priceCredits: 32, slot: 'accessory', refId: 'baseball_cap', weatherSuitability: 'warm', description: 'Adjustable curved-brim cap.' },
  { id: 'cloth_acc_necklace', name: 'Minimal Pendant Necklace', brand: 'Silverline', storeId: 'cstore_vicewave_acc', category: 'Accessories', priceCredits: 88, slot: 'accessory', refId: 'necklace_pendant', weatherSuitability: 'all', description: 'Subtle geometric pendant.' },
  { id: 'cloth_acc_backpack', name: 'Commuter Day Backpack', brand: 'CivicLine', storeId: 'cstore_vicewave_acc', category: 'Accessories', priceCredits: 75, slot: 'accessory', refId: 'backpack', weatherSuitability: 'all', description: 'Water-resistant daily pack.' },
  { id: 'cloth_acc_scarf', name: 'Knit Winter Scarf', brand: 'Maris & Co.', storeId: 'cstore_vicewave_acc', category: 'Accessories', priceCredits: 40, slot: 'accessory', refId: 'knit_scarf', weatherSuitability: 'cold', description: 'Soft knitted cold-weather scarf.' },
  { id: 'cloth_acc_gloves', name: 'Half-Finger Driving Gloves', brand: 'StrideLab', storeId: 'cstore_vicewave_acc', category: 'Accessories', priceCredits: 48, slot: 'accessory', refId: 'driving_gloves', weatherSuitability: 'all', description: 'Grip-lined leather gloves.' },
] as const;

export function areAccessoriesCompatible122(accessoryIds: string[]): { compatible: boolean; conflictSlot: string | null } {
  const usedSlots = new Set<string>();
  for (const id of accessoryIds) {
    if (!id || id === 'none') continue;
    const desc = ACCESSORY_CATALOG.find((a) => a.id === id);
    if (!desc || desc.slot === 'none') continue;
    if (usedSlots.has(desc.slot)) {
      return { compatible: false, conflictSlot: desc.slot };
    }
    usedSlots.add(desc.slot);
  }
  return { compatible: true, conflictSlot: null };
}

export function evaluateWeatherClothingComfort122(upperRef: string, weather: WeatherState): { rating: 'Optimal' | 'Comfortable' | 'Light Adjustment'; note: string } {
  if (weather === 'rain' || weather === 'heavy_rain' || weather === 'storm') {
    return upperRef === 'raincoat'
      ? { rating: 'Optimal', note: 'Waterproof raincoat keeps you dry in Vice Bay rain.' }
      : { rating: 'Light Adjustment', note: 'A raincoat offers better weather comfort during rain.' };
  }
  if (weather === 'snow') {
    return upperRef === 'long_coat' || upperRef === 'hoodie_parka'
      ? { rating: 'Optimal', note: 'Insulated outer layer matches mountain snow conditions.' }
      : { rating: 'Light Adjustment', note: 'A wool coat or hoodie adds warmth in snow.' };
  }
  return { rating: 'Comfortable', note: 'Outfit suits current weather conditions.' };
}

export class ClothingCustomisationPhase122 {
  private ownedItemIds = new Set<string>(['cloth_bomber_bay', 'cloth_tee_everyday', 'cloth_jeans_slim', 'cloth_sneakers_urban', 'cloth_acc_watch']);
  private conditionByItem: Record<string, ClothingConditionState122> = {
    cloth_bomber_bay: { itemId: 'cloth_bomber_bay', conditionPct: 95, cleanlinessPct: 92 },
    cloth_jeans_slim: { itemId: 'cloth_jeans_slim', conditionPct: 96, cleanlinessPct: 90 },
    cloth_sneakers_urban: { itemId: 'cloth_sneakers_urban', conditionPct: 91, cleanlinessPct: 84 },
  };
  private savedOutfits: SavedOutfitRecord122[] = [
    { id: 'out_phoenix_default', characterId: 'phoenix', name: 'Phoenix Signature', upperRef: 'bomber_jacket', lowerRef: 'slim_jeans', footwearRef: 'sneakers', accessoryRefs: ['watch'], primaryHex: '#0284c7', storyProtected: true },
    { id: 'out_celeste_default', characterId: 'celeste', name: 'Celeste Architect', upperRef: 'tailored_blazer', lowerRef: 'tailored_trousers', footwearRef: 'coastal_loafers', accessoryRefs: ['reading_glasses', 'watch'], primaryHex: '#e11d48', storyProtected: true },
  ];
  private activeOutfitIdByChar: Record<PlayableCharacterId, string> = {
    phoenix: 'out_phoenix_default',
    celeste: 'out_celeste_default',
  };
  private outfitSeq = 1;

  public getOwnedIds(): string[] {
    return [...this.ownedItemIds];
  }

  public isOwned(itemId: string): boolean {
    return this.ownedItemIds.has(itemId);
  }

  public purchaseItem(itemId: string, discountPct = 0): { ok: boolean; reason: string; pricePaid: number; item: ClothingStoreItem122 | null } {
    const item = CLOTHING_STORE_CATALOG_122.find((c) => c.id === itemId);
    if (!item) return { ok: false, reason: 'Clothing item not found.', pricePaid: 0, item: null };
    if (this.ownedItemIds.has(itemId)) return { ok: false, reason: `${item.name} is already owned.`, pricePaid: 0, item };
    const safeDisc = Math.max(0, Math.min(30, discountPct));
    const pricePaid = Math.max(1, Math.round(item.priceCredits * (1 - safeDisc / 100)));
    this.ownedItemIds.add(itemId);
    this.conditionByItem[itemId] = { itemId, conditionPct: 100, cleanlinessPct: 100 };
    return { ok: true, reason: `Purchased ${item.name} (${item.brand}) for $${pricePaid}.`, pricePaid, item };
  }

  public washItem(itemId: string): { ok: boolean; reason: string } {
    const state = this.conditionByItem[itemId];
    if (!state) return { ok: false, reason: 'Item not found in wardrobe care.' };
    state.cleanlinessPct = 100;
    return { ok: true, reason: 'Clothing washed and refreshed (100% clean).' };
  }

  public repairItem(itemId: string): { ok: boolean; reason: string } {
    const state = this.conditionByItem[itemId];
    if (!state) return { ok: false, reason: 'Item not found in wardrobe care.' };
    state.conditionPct = 100;
    return { ok: true, reason: 'Garment stitched and restored (100% condition).' };
  }

  public getCondition(itemId: string): ClothingConditionState122 {
    return this.conditionByItem[itemId]
      ? { ...this.conditionByItem[itemId] }
      : { itemId, conditionPct: 100, cleanlinessPct: 100 };
  }

  public getOutfits(characterId?: PlayableCharacterId): SavedOutfitRecord122[] {
    return this.savedOutfits
      .filter((o) => !characterId || o.characterId === characterId)
      .map((o) => ({ ...o, accessoryRefs: [...o.accessoryRefs] }));
  }

  public saveOutfit(params: {
    characterId: PlayableCharacterId;
    name: string;
    upperRef: string;
    lowerRef: string;
    footwearRef: string;
    accessoryRefs: string[];
    primaryHex?: string;
  }): { ok: boolean; reason: string; outfit: SavedOutfitRecord122 | null } {
    const cleanName = params.name.trim();
    if (!cleanName) return { ok: false, reason: 'Enter an outfit name.', outfit: null };
    const accCheck = areAccessoriesCompatible122(params.accessoryRefs);
    if (!accCheck.compatible) {
      return { ok: false, reason: `Two accessories conflict on the ${accCheck.conflictSlot} slot.`, outfit: null };
    }
    const outfit: SavedOutfitRecord122 = {
      id: `out_${params.characterId}_${this.outfitSeq++}`,
      characterId: params.characterId,
      name: cleanName.slice(0, 40),
      upperRef: params.upperRef,
      lowerRef: params.lowerRef,
      footwearRef: params.footwearRef,
      accessoryRefs: [...new Set(params.accessoryRefs.filter((a) => a && a !== 'none'))],
      primaryHex: params.primaryHex ?? '#0284c7',
      storyProtected: false,
    };
    this.savedOutfits.push(outfit);
    this.activeOutfitIdByChar[params.characterId] = outfit.id;
    return { ok: true, reason: `Saved outfit "${outfit.name}".`, outfit };
  }

  public renameOutfit(outfitId: string, newName: string): { ok: boolean; reason: string } {
    const o = this.savedOutfits.find((x) => x.id === outfitId);
    if (!o) return { ok: false, reason: 'Outfit not found.' };
    if (o.storyProtected) return { ok: false, reason: 'Story signature outfits cannot be renamed.' };
    const clean = newName.trim();
    if (!clean) return { ok: false, reason: 'Name cannot be empty.' };
    o.name = clean.slice(0, 40);
    return { ok: true, reason: `Renamed outfit to "${o.name}".` };
  }

  public duplicateOutfit(outfitId: string): { ok: boolean; reason: string; outfit: SavedOutfitRecord122 | null } {
    const o = this.savedOutfits.find((x) => x.id === outfitId);
    if (!o) return { ok: false, reason: 'Outfit not found.', outfit: null };
    const copy: SavedOutfitRecord122 = {
      ...o,
      id: `out_${o.characterId}_${this.outfitSeq++}`,
      name: `${o.name} Copy`.slice(0, 40),
      accessoryRefs: [...o.accessoryRefs],
      storyProtected: false,
    };
    this.savedOutfits.push(copy);
    return { ok: true, reason: `Duplicated "${copy.name}".`, outfit: copy };
  }

  public deleteOutfit(outfitId: string): { ok: boolean; reason: string } {
    const idx = this.savedOutfits.findIndex((x) => x.id === outfitId);
    if (idx === -1) return { ok: false, reason: 'Outfit not found.' };
    const target = this.savedOutfits[idx];
    if (target.storyProtected) return { ok: false, reason: 'Default story appearance is protected.' };
    this.savedOutfits.splice(idx, 1);
    if (this.activeOutfitIdByChar[target.characterId] === outfitId) {
      this.activeOutfitIdByChar[target.characterId] = target.characterId === 'phoenix' ? 'out_phoenix_default' : 'out_celeste_default';
    }
    return { ok: true, reason: `Deleted "${target.name}".` };
  }

  public restoreDefaultOutfit(characterId: PlayableCharacterId): SavedOutfitRecord122 {
    const defId = characterId === 'phoenix' ? 'out_phoenix_default' : 'out_celeste_default';
    this.activeOutfitIdByChar[characterId] = defId;
    return { ...(this.savedOutfits.find((o) => o.id === defId) ?? this.savedOutfits[0]) };
  }

  public selectActiveOutfit(characterId: PlayableCharacterId, outfitId: string): boolean {
    const o = this.savedOutfits.find((x) => x.id === outfitId && x.characterId === characterId);
    if (!o) return false;
    this.activeOutfitIdByChar[characterId] = o.id;
    return true;
  }

  public resolveNpcOutfitHint(occupation: string, weather: WeatherState): { upper: string; note: string } {
    if (weather === 'rain' || weather === 'heavy_rain' || weather === 'storm') return { upper: 'raincoat', note: 'Rainwear' };
    if (weather === 'snow') return { upper: 'long_coat', note: 'Winter Coat' };
    const lower = occupation.toLowerCase();
    if (lower.includes('doctor') || lower.includes('police') || lower.includes('driver')) return { upper: 'uniform_tunic', note: 'Work Uniform' };
    if (lower.includes('engineer') || lower.includes('builder')) return { upper: 'work_vest', note: 'Safety Vest' };
    if (lower.includes('athlete') || lower.includes('coach')) return { upper: 'sportswear_track', note: 'Sportswear' };
    if (lower.includes('bank') || lower.includes('architect') || lower.includes('manager')) return { upper: 'tailored_blazer', note: 'Formal' };
    return { upper: 'tshirt_casual', note: 'Casual' };
  }

  public getAuditSummary() {
    return {
      upperCatalogCount: UPPER_GARMENT_CATALOG.length,
      lowerCatalogCount: LOWER_GARMENT_CATALOG.length,
      footwearCatalogCount: FOOTWEAR_CATALOG.length,
      accessoryCatalogCount: ACCESSORY_CATALOG.length,
      storesCount: CLOTHING_STORES_122.length,
      storeItemsCount: CLOTHING_STORE_CATALOG_122.length,
      ownedCount: this.ownedItemIds.size,
      savedOutfitsCount: this.savedOutfits.length,
    };
  }

  public exportSnapshot(): ClothingSnapshotP122 {
    return {
      version: 1,
      ownedItemIds: [...this.ownedItemIds],
      conditionByItem: Object.fromEntries(Object.entries(this.conditionByItem).map(([k, v]) => [k, { ...v }])),
      savedOutfits: this.getOutfits(),
      activeOutfitIdByChar: { ...this.activeOutfitIdByChar },
      outfitSeq: this.outfitSeq,
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<ClothingSnapshotP122>;
    if (snap.version !== 1) return false;
    if (Array.isArray(snap.ownedItemIds)) {
      const valid = new Set(CLOTHING_STORE_CATALOG_122.map((c) => c.id));
      for (const id of snap.ownedItemIds) {
        if (typeof id === 'string' && valid.has(id)) this.ownedItemIds.add(id);
      }
    }
    if (snap.conditionByItem && typeof snap.conditionByItem === 'object') {
      for (const [k, v] of Object.entries(snap.conditionByItem)) {
        if (v && Number.isFinite(v.conditionPct) && Number.isFinite(v.cleanlinessPct)) {
          this.conditionByItem[k] = {
            itemId: k,
            conditionPct: Math.max(0, Math.min(100, v.conditionPct)),
            cleanlinessPct: Math.max(0, Math.min(100, v.cleanlinessPct)),
          };
        }
      }
    }
    if (Array.isArray(snap.savedOutfits) && snap.savedOutfits.length >= 2) {
      this.savedOutfits = snap.savedOutfits.map((o) => ({ ...o, accessoryRefs: Array.isArray(o.accessoryRefs) ? [...o.accessoryRefs] : [] }));
    }
    if (snap.activeOutfitIdByChar) {
      this.activeOutfitIdByChar = { ...this.activeOutfitIdByChar, ...snap.activeOutfitIdByChar };
    }
    if (typeof snap.outfitSeq === 'number' && Number.isFinite(snap.outfitSeq)) {
      this.outfitSeq = Math.max(1, Math.floor(snap.outfitSeq));
    }
    return true;
  }
}
