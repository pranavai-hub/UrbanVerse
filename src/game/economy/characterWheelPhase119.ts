import { PlayableCharacterId } from '../../types/game';

// ============================================================================
// PHASE 119 — ADVANCED CHARACTER INTERACTION & SELECTION WHEEL SYSTEM
// Reuses existing playable characters ('phoenix', 'celeste') without creating
// duplicate controllers or records. Provides compatibility guards & context actions.
// ============================================================================

export interface PlayableCharacterCard119 {
  id: PlayableCharacterId;
  name: string;
  role: string;
  accentHex: string;
  storySummary: string;
  abilities: Array<{ name: string; description: string; status: 'unlocked' }>;
}

export interface ContextInteractionOption119 {
  id: 'talk' | 'inspect' | 'enter_exit' | 'phone' | 'inventory' | 'medical';
  label: string;
  hint: string;
  enabled: boolean;
}

export const PLAYABLE_CHARACTER_PROFILES_119: PlayableCharacterCard119[] = [
  {
    id: 'phoenix',
    name: 'Phoenix Carter',
    role: 'Civic Driver & Entrepreneur',
    accentHex: '#38bdf8',
    storySummary: 'Building a legitimate life across Vice Bay through honest work, property, and community ties.',
    abilities: [
      { name: 'Precision Drive', description: 'Steady handling across highways, docks, and mountain passes.', status: 'unlocked' },
      { name: 'Civic Network', description: 'Quick access to municipal desks, transit, and property records.', status: 'unlocked' },
    ],
  },
  {
    id: 'celeste',
    name: 'Celeste Morgan',
    role: 'Architect & Urban Strategist',
    accentHex: '#fb7185',
    storySummary: 'Designing sustainable villas, solar corridors, and revitalised spaces across the island.',
    abilities: [
      { name: 'Site Inspection', description: 'Evaluate property condition, renovation tiers, and city zoning.', status: 'unlocked' },
      { name: 'Energy Planning', description: 'Coordinate clean rooftop solar and campus infrastructure.', status: 'unlocked' },
    ],
  },
];

export function canSwitchCharacter119(options: {
  targetChar: PlayableCharacterId;
  currentChar: PlayableCharacterId;
  missionLockedChar?: PlayableCharacterId | null;
  isBusted?: boolean;
}): { ok: boolean; reason: string } {
  if (options.targetChar === options.currentChar) {
    return { ok: false, reason: 'Already controlling this character.' };
  }
  if (options.isBusted) {
    return { ok: false, reason: 'Character switching is disabled during police processing.' };
  }
  if (options.missionLockedChar && options.missionLockedChar !== options.targetChar) {
    return { ok: false, reason: `Active mission requires ${options.missionLockedChar === 'phoenix' ? 'Phoenix Carter' : 'Celeste Morgan'}.` };
  }
  return { ok: true, reason: 'Switch ready.' };
}

export function buildContextInteractions119(ctx: {
  inVehicle: boolean;
  nearbyShopName: string | null;
  interactionPrompt: string | null;
  insideBuildingName: string | null;
}): ContextInteractionOption119[] {
  const options: ContextInteractionOption119[] = [
    {
      id: 'enter_exit',
      label: ctx.inVehicle ? 'Exit Vehicle' : ctx.insideBuildingName ? 'Exit Building' : ctx.interactionPrompt ? ctx.interactionPrompt : 'Interact',
      hint: 'E',
      enabled: Boolean(ctx.inVehicle || ctx.insideBuildingName || ctx.interactionPrompt),
    },
    {
      id: 'inspect',
      label: ctx.nearbyShopName ? `Browse ${ctx.nearbyShopName}` : 'Inspect Surroundings',
      hint: 'Look',
      enabled: true,
    },
    {
      id: 'talk',
      label: 'Talk / Citizens',
      hint: 'Chat',
      enabled: true,
    },
    {
      id: 'phone',
      label: 'Open Smartphone',
      hint: '5G',
      enabled: true,
    },
    {
      id: 'inventory',
      label: 'Open Inventory',
      hint: 'Gear',
      enabled: true,
    },
    {
      id: 'medical',
      label: 'Medical Desk',
      hint: 'Care',
      enabled: true,
    },
  ];
  return options;
}
