// ============================================================================
// PHASE 120 — ADVANCED PLAYER INVENTORY & EQUIPMENT MANAGEMENT SYSTEM
// Unifies starter essentials + purchased shop items with quantities, condition,
// wear/repair, equipment slots, and storage transfers (Backpack / Home / Trunk).
// Strictly stops at Phase 120 — NO Phase 121 code.
// ============================================================================

export type InventoryCategory120 =
  | 'Personal'
  | 'Clothing'
  | 'Devices'
  | 'Food & Drink'
  | 'Medical'
  | 'Tools'
  | 'Documents'
  | 'Collectibles';

export type EquipmentSlot120 = 'clothing' | 'accessory' | 'device' | 'utility';

export type StorageContainer120 = 'backpack' | 'home_safe' | 'vehicle_trunk';

export interface InventoryItemRecord120 {
  id: string;
  name: string;
  category: InventoryCategory120;
  description: string;
  quantity: number;
  conditionPct: number;
  consumable: boolean;
  healthRestore: number;
  equipSlot: EquipmentSlot120 | null;
  container: StorageContainer120;
  weightKg: number;
}

export interface InventorySnapshotP120 {
  version: 1;
  items: InventoryItemRecord120[];
  equipped: Record<EquipmentSlot120, string | null>;
}

export const CONTAINER_CAPACITY_120: Record<StorageContainer120, number> = {
  backpack: 30,
  home_safe: 60,
  vehicle_trunk: 15,
};

export class PlayerInventoryPhase120 {
  private items: InventoryItemRecord120[] = [];
  private equipped: Record<EquipmentSlot120, string | null> = {
    clothing: null,
    accessory: null,
    device: 'inv_smartphone',
    utility: null,
  };

  constructor() {
    this.seedDefaultItems();
  }

  private seedDefaultItems(): void {
    this.items = [
      { id: 'inv_smartphone', name: 'ViceWave 5G Smartphone', category: 'Devices', description: 'Primary mobile device for calls, messages, news, and banking.', quantity: 1, conditionPct: 98, consumable: false, healthRestore: 0, equipSlot: 'device', container: 'backpack', weightKg: 0.2 },
      { id: 'inv_resident_id', name: 'UrbanVerse Resident Card', category: 'Documents', description: 'Fictional digital & wallet civic ID for Vice Bay services.', quantity: 1, conditionPct: 100, consumable: false, healthRestore: 0, equipSlot: null, container: 'backpack', weightKg: 0.1 },
      { id: 'inv_jacket_coastal', name: 'Coastal Driving Jacket', category: 'Clothing', description: 'Breathable evening jacket tailored for Ocean Drive.', quantity: 1, conditionPct: 94, consumable: false, healthRestore: 0, equipSlot: 'clothing', container: 'backpack', weightKg: 1.0 },
      { id: 'inv_watch_bay', name: 'Silverline Chrono Watch', category: 'Personal', description: 'Classic analog-digital timepiece.', quantity: 1, conditionPct: 96, consumable: false, healthRestore: 0, equipSlot: 'accessory', container: 'home_safe', weightKg: 0.2 },
      { id: 'inv_water_bottle', name: 'Chilled Mineral Water', category: 'Food & Drink', description: 'Refreshing hydration pack that restores a small amount of health.', quantity: 3, conditionPct: 100, consumable: true, healthRestore: 12, equipSlot: null, container: 'backpack', weightKg: 0.5 },
      { id: 'inv_first_aid', name: 'Compact First-Aid Kit', category: 'Medical', description: 'Fictional game recovery item restoring +35 health.', quantity: 2, conditionPct: 100, consumable: true, healthRestore: 35, equipSlot: null, container: 'backpack', weightKg: 0.8 },
      { id: 'inv_diag_kit', name: 'Vehicle Diagnostic Scanner', category: 'Tools', description: 'Handheld scanner for checking engine and battery health.', quantity: 1, conditionPct: 86, consumable: false, healthRestore: 0, equipSlot: 'utility', container: 'vehicle_trunk', weightKg: 1.2 },
      { id: 'inv_transit_pass', name: 'Island Transit Pass', category: 'Documents', description: 'Unlimited rides on Vice Bay buses and campus loops.', quantity: 1, conditionPct: 100, consumable: false, healthRestore: 0, equipSlot: null, container: 'backpack', weightKg: 0.1 },
    ];
    this.equipped.clothing = 'inv_jacket_coastal';
  }

  public getItems(filter?: { container?: StorageContainer120; category?: InventoryCategory120 | 'All'; query?: string }): InventoryItemRecord120[] {
    const q = (filter?.query ?? '').trim().toLowerCase();
    return this.items
      .filter((item) => {
        if (filter?.container && item.container !== filter.container) return false;
        if (filter?.category && filter.category !== 'All' && item.category !== filter.category) return false;
        if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) return false;
        return true;
      })
      .map((i) => ({ ...i }));
  }

  public getEquipped(): Record<EquipmentSlot120, string | null> {
    return { ...this.equipped };
  }

  public getContainerCount(container: StorageContainer120): number {
    return this.items
      .filter((i) => i.container === container)
      .reduce((sum, i) => sum + i.quantity, 0);
  }

  public syncExternalPurchasedItems(purchasedIds: string[]): void {
    for (const pid of purchasedIds) {
      if (this.items.some((i) => i.id === pid)) continue;
      this.items.push({
        id: pid,
        name: pid.replace(/^item_|^shop_/g, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        category: 'Collectibles',
        description: 'Owned item imported from your UrbanVerse shop purchases.',
        quantity: 1,
        conditionPct: 100,
        consumable: false,
        healthRestore: 0,
        equipSlot: null,
        container: 'backpack',
        weightKg: 0.5,
      });
    }
  }

  public useConsumable(itemId: string): { ok: boolean; healthRestore: number; message: string } {
    const idx = this.items.findIndex((i) => i.id === itemId);
    if (idx === -1) return { ok: false, healthRestore: 0, message: 'Item not found.' };
    const item = this.items[idx];
    if (!item.consumable) return { ok: false, healthRestore: 0, message: `${item.name} is not consumable.` };
    item.quantity -= 1;
    const restored = item.healthRestore;
    const name = item.name;
    if (item.quantity <= 0) this.items.splice(idx, 1);
    return { ok: true, healthRestore: restored, message: `Used ${name}${restored > 0 ? ` (+${restored} health)` : ''}.` };
  }

  public toggleEquip(itemId: string): { ok: boolean; equippedSlot: EquipmentSlot120 | null; message: string } {
    const item = this.items.find((i) => i.id === itemId);
    if (!item) return { ok: false, equippedSlot: null, message: 'Item not found.' };
    if (!item.equipSlot) return { ok: false, equippedSlot: null, message: `${item.name} cannot be equipped.` };
    if (this.equipped[item.equipSlot] === item.id) {
      this.equipped[item.equipSlot] = null;
      return { ok: true, equippedSlot: null, message: `Unequipped ${item.name}.` };
    }
    item.container = 'backpack';
    this.equipped[item.equipSlot] = item.id;
    return { ok: true, equippedSlot: item.equipSlot, message: `Equipped ${item.name} (${item.equipSlot}).` };
  }

  public transferItem(itemId: string, toContainer: StorageContainer120): { ok: boolean; message: string } {
    const item = this.items.find((i) => i.id === itemId);
    if (!item) return { ok: false, message: 'Item not found.' };
    if (item.container === toContainer) return { ok: false, message: 'Already in selected storage.' };
    const used = this.getContainerCount(toContainer);
    if (used + item.quantity > CONTAINER_CAPACITY_120[toContainer]) {
      return { ok: false, message: `${toContainer.replace('_', ' ')} is full.` };
    }
    if (item.equipSlot && this.equipped[item.equipSlot] === item.id && toContainer !== 'backpack') {
      this.equipped[item.equipSlot] = null;
    }
    item.container = toContainer;
    return { ok: true, message: `Moved ${item.name} to ${toContainer.replace('_', ' ')}.` };
  }

  public repairItem(itemId: string): { ok: boolean; fee: number; message: string } {
    const item = this.items.find((i) => i.id === itemId);
    if (!item) return { ok: false, fee: 0, message: 'Item not found.' };
    if (item.conditionPct >= 100) return { ok: false, fee: 0, message: `${item.name} is already at 100% condition.` };
    const fee = Math.max(5, Math.round((100 - item.conditionPct) * 0.5));
    item.conditionPct = 100;
    return { ok: true, fee, message: `Serviced ${item.name} to 100% ($${fee}).` };
  }

  public dropItem(itemId: string): { ok: boolean; message: string } {
    const idx = this.items.findIndex((i) => i.id === itemId);
    if (idx === -1) return { ok: false, message: 'Item not found.' };
    const item = this.items[idx];
    if (item.category === 'Documents' || item.id === 'inv_smartphone') {
      return { ok: false, message: `${item.name} is an essential item and cannot be dropped.` };
    }
    if (item.equipSlot && this.equipped[item.equipSlot] === item.id) {
      this.equipped[item.equipSlot] = null;
    }
    this.items.splice(idx, 1);
    return { ok: true, message: `Dropped ${item.name}.` };
  }

  public getAuditSummary() {
    return {
      uniqueItems: this.items.length,
      totalUnits: this.items.reduce((a, i) => a + i.quantity, 0),
      backpackUsed: this.getContainerCount('backpack'),
      homeSafeUsed: this.getContainerCount('home_safe'),
      trunkUsed: this.getContainerCount('vehicle_trunk'),
      equippedCount: Object.values(this.equipped).filter(Boolean).length,
    };
  }

  public exportSnapshot(): InventorySnapshotP120 {
    return {
      version: 1,
      items: this.items.map((i) => ({ ...i })),
      equipped: { ...this.equipped },
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<InventorySnapshotP120>;
    if (snap.version !== 1 || !Array.isArray(snap.items)) return false;
    this.items = snap.items.slice(0, 80).map((i) => ({ ...i }));
    if (snap.equipped && typeof snap.equipped === 'object') {
      this.equipped = {
        clothing: snap.equipped.clothing ?? null,
        accessory: snap.equipped.accessory ?? null,
        device: snap.equipped.device ?? null,
        utility: snap.equipped.utility ?? null,
      };
    }
    return true;
  }
}
