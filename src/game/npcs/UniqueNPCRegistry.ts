import { ISLAND_SETTLEMENTS, SettlementLocation } from '../world/islandGeography';
import { groundHeightAt } from '../physics/collision';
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
import { NPC_WALK_STYLES, NPCWalkStyle } from '../characters/humanoidAnimations';
import { LivingNPCProfile, NPCScheduleSlot } from '../../types/game';

export type NPCOccupationCategory =
  | 'office_worker'
  | 'shopkeeper_owner'
  | 'restaurant_cafe'
  | 'police_security'
  | 'medical_emergency'
  | 'teacher_student'
  | 'construction_industrial'
  | 'driver_transit'
  | 'architect_engineer'
  | 'farmer_rural'
  | 'tourist_visitor'
  | 'port_airport'
  | 'entertainment_hospitality';

export const UNIQUE_NPC_CATEGORY_QUOTAS: Record<NPCOccupationCategory, number> = {
  office_worker: 12,
  shopkeeper_owner: 10,
  restaurant_cafe: 8,
  police_security: 8,
  medical_emergency: 6,
  teacher_student: 8,
  construction_industrial: 8,
  driver_transit: 8,
  architect_engineer: 5,
  farmer_rural: 6,
  tourist_visitor: 8,
  port_airport: 5,
  entertainment_hospitality: 8,
};

export interface UniqueNPCRecord {
  index: number;
  id: string;
  name: string;
  category: NPCOccupationCategory;
  categoryLabel: string;
  occupation: string;
  age: number;
  gender: 'male' | 'female';
  settlementId: string;
  settlementName: string;
  personality: string;
  voiceProfile: { pitchHz: number; cadence: 'warm' | 'crisp' | 'calm' | 'energetic' };
  walkStyle: NPCWalkStyle;
  socialTies: string[];
  appearance: HumanAppearanceSpec;
  profile: LivingNPCProfile;
}

const FIRST_NAMES_FEMALE = [
  'Nadia', 'amara', 'Claire', 'Sienna', 'Leila', 'Tessa', 'Yuki', 'Camila',
  'Zara', 'Mina', 'Bianca', 'Noor', 'Iris', 'Valeria', 'Keiko', 'Freya',
  'Simone', 'Carmen', 'Talia', 'Amina', 'esther', 'Linnea', 'Rhea', 'Juno',
  'Maren', 'Anya', 'Daria', 'Hana', 'Lucia', 'Kira', 'Vera', 'Elena_B',
  'Mila', 'Nora', 'Sora', 'Gemma', 'Lydia', 'Petra', 'Sabine', 'Ines',
  'Farah', 'Celine', 'Alma', 'Adele', 'Maeve', 'Naomi', 'Rosa', 'Fiona',
  'Tanya', 'Erica',
].map((n) => (n === 'Elena_B' ? 'Alina' : n[0].toUpperCase() + n.slice(1)));

const FIRST_NAMES_MALE = [
  'Kieran', 'Mateo', 'Tariq', 'Jonah', 'Kenji', 'Rafael', 'Soren', 'Malik',
  'Theo', 'Darius', 'Rohan', 'Henrik', 'Omar', 'Julian', 'Devon', 'Caleb',
  'Samir', 'Leo', 'Nikolai', 'Gabriel', 'Isaac', 'Damian', 'Andre', 'Evan',
  'Haruto', 'Idris', 'Callum', 'Bram', 'Kofi', 'Gavin', 'Tomas', 'Elias',
  'Rafael_B', 'Hugo', 'Felix', 'Nolan', 'Ravi', 'Xavier', 'Milo', 'Enzo',
  'Cedric', 'Arthur', 'Victor_K', 'Emil', 'Rowan', 'Quinn', 'Jonas', 'Yusuf',
  'Kieran_B', 'Wesley',
].map((n) =>
  n === 'Rafael_B'
    ? 'Lukas'
    : n === 'Victor_K'
    ? 'Alistair'
    : n === 'Kieran_B'
    ? 'Declan'
    : n[0].toUpperCase() + n.slice(1)
);

const LAST_NAMES = [
  'Alvarez', 'Sato', 'Kowalska', 'Benson', 'Okafor', 'Mercer', 'Lindqvist', 'Hassan',
  'Ferreira', 'choi', 'Keller', 'Montoya', 'Diallo', 'Castellano', 'Nakamura', 'Vargas',
  'Halvorsen', 'Bhatia', 'Moreau', 'kovacs', 'Ndiaye', 'Solis', 'Takahashi', 'Novak',
  'Delgado', 'Serrano', 'Osei', 'Gallagher', 'Reeves', 'Yamamoto', 'bennett', 'salazar',
  'Petrov', 'Haddad', 'Morita', 'Richter', 'Cruz', 'Olsen', 'Carvalho', 'Singh',
  'Aoki', 'Weber', 'Duval', 'Santos', 'Chavez', 'fischer', 'Mendoza', 'Kimura',
  'Nassar', 'Bergman', 'Ibrahim', 'Reyes', 'Costa', 'Romero', 'Tanaka', 'Hayes',
  'bauer', 'Ortega', 'Mori', 'Conti', 'Farooq', 'Park', 'Gomez', 'Larson',
  'Peralta', 'Suzuki', 'hoffman', 'Camacho', 'Esposito', 'Nolan', 'Ziegler', 'Kulkarni',
  'Vidal', 'Kato', 'castro', 'Lindholm', 'Abbasi', 'Silva_M', 'Wagner', 'Cordero',
  'Shimizu', 'Amato', 'Almeida', 'Bauer_B', 'Medina', 'Ito', 'Pacheco', 'Molina',
  'kaufman', 'Rojas', 'Ramos', 'Kobayashi', 'Navas', 'Gallo', 'Fuentes', 'Sasaki',
  'Bianchi', 'Valdez', 'Salim', 'Houghton',
].map((l) =>
  l === 'Silva_M'
    ? 'Fontana'
    : l === 'Bauer_B'
    ? 'Kerr'
    : l[0].toUpperCase() + l.slice(1)
);

const SKIN_TONES = [
  0xf6d5be, 0xefc2a2, 0xe2ae84, 0xd49664, 0xc6824e, 0xa8693b, 0x8a5128, 0x67391c,
];

const HAIR_COLORS = [
  0x0f172a, 0x1e1b4b, 0x3b2314, 0x5c3a21, 0x854d0e, 0xa16207, 0xb45309, 0x94a3b8, 0xdbeafe,
];

const EYE_COLORS = [0x3b2f2f, 0x1e3a8a, 0x047857, 0x78350f, 0x475569, 0x0284c7];

const HAIR_STYLES_FEMALE: HairStyleId[] = [
  'sleek_ponytail',
  'bob_cut',
  'wavy_shoulder',
  'bun_updo',
  'curly_crop',
  'side_part',
];

const HAIR_STYLES_MALE: HairStyleId[] = [
  'short_textured',
  'side_part',
  'buzz_fade',
  'curly_crop',
  'receding_senior',
];

const PERSONALITIES = [
  'Methodical and punctual, keeps a tidy daily planner',
  'Warm conversationalist who greets neighbours across the block',
  'Observant optimist who enjoys morning coastal air',
  'Pragmatic craftsperson proud of reliable island infrastructure',
  'Energetic multitasker balancing work shifts and evening walks',
  'Quiet thinker who appreciates scenic viewpoints at dusk',
  'Community-minded neighbour who tracks local transit schedules',
  'Adventurous spirit exploring different districts on weekends',
];

interface CategoryMeta {
  label: string;
  roles: string[];
  preferredSettlements: string[];
  upperStyle: UpperGarmentStyle;
  lowerStyle: LowerGarmentStyle;
  footwearStyle: FootwearStyle;
  palette: number[];
  trouserPalette: number[];
  accessories: CharacterAccessoryId[];
  walkBias: NPCWalkStyle[];
}

const CATEGORY_METADATA: Record<NPCOccupationCategory, CategoryMeta> = {
  office_worker: {
    label: 'Office Worker',
    roles: [
      'Corporate Risk Analyst',
      'Municipal Records Coordinator',
      'Financial Accounts Specialist',
      'Commercial Leasing Associate',
      'Urban Systems Operations Planner',
    ],
    preferredSettlements: ['vice_bay_city', 'metrovale_city', 'urbanverse_airport'],
    upperStyle: 'tailored_blazer',
    lowerStyle: 'tailored_trousers',
    footwearStyle: 'dress_shoes',
    palette: [0x1e293b, 0x1e3a8a, 0x334155, 0x312e81, 0x475569],
    trouserPalette: [0x0f172a, 0x1e293b, 0x334155],
    accessories: ['id_badge', 'reading_glasses', 'watch', 'shoulder_bag'],
    walkBias: ['professional', 'brisk', 'confident'],
  },
  shopkeeper_owner: {
    label: 'Shopkeeper & Business Owner',
    roles: [
      'Boutique Apparel Proprietor',
      'Neighborhood Market Owner',
      'Electronics & Audio Shopkeeper',
      'Artisan Bakery Proprietor',
      'Hardware & Supply Merchant',
    ],
    preferredSettlements: [
      'vice_bay_city',
      'metrovale_city',
      'sunridge_hills',
      'riverview_town',
      'eastern_frontier',
    ],
    upperStyle: 'shirt_collar',
    lowerStyle: 'chinos',
    footwearStyle: 'coastal_loafers',
    palette: [0x0d9488, 0x0284c7, 0xb45309, 0x6d28d9, 0x15803d],
    trouserPalette: [0x1e293b, 0x334155, 0x292524],
    accessories: ['reading_glasses', 'watch', 'none'],
    walkBias: ['relaxed', 'confident', 'professional'],
  },
  restaurant_cafe: {
    label: 'Restaurant & Café Worker',
    roles: [
      'Sous Chef',
      'Specialty Espresso Barista',
      'Waterfront Bistro Server',
      'Pastry Kitchen Lead',
    ],
    preferredSettlements: [
      'vice_bay_city',
      'paradise_beach',
      'silver_sands_beach',
      'oceanview_bay',
      'dreamland_entertainment',
    ],
    upperStyle: 'tshirt_casual',
    lowerStyle: 'slim_jeans',
    footwearStyle: 'sneakers',
    palette: [0xf97316, 0x9f1239, 0x0f172a, 0x15803d, 0xd97706],
    trouserPalette: [0x0f172a, 0x18181b],
    accessories: ['none', 'watch'],
    walkBias: ['brisk', 'relaxed', 'athletic'],
  },
  police_security: {
    label: 'Police & Security Personnel',
    roles: [
      'Precinct Patrol Officer',
      'Highway Corridor Trooper',
      'Port Terminal Security Officer',
      'Civic Plaza Watch Officer',
    ],
    preferredSettlements: [
      'vice_bay_city',
      'metrovale_city',
      'port_royale_harbor',
      'urbanverse_airport',
      'riverview_town',
    ],
    upperStyle: 'uniform_tunic',
    lowerStyle: 'tailored_trousers',
    footwearStyle: 'work_boots',
    palette: [0x1d4ed8, 0x1e3a8a, 0x0f172a],
    trouserPalette: [0x0f172a, 0x1e293b],
    accessories: ['police_cap', 'sunglasses', 'id_badge'],
    walkBias: ['confident', 'brisk', 'professional'],
  },
  medical_emergency: {
    label: 'Medical & Emergency Worker',
    roles: [
      'Emergency Paramedic',
      'Triage Attending Nurse',
      'Rescue Dispatch Specialist',
      'Regional Clinic Physician',
    ],
    preferredSettlements: [
      'vice_bay_city',
      'metrovale_city',
      'sunridge_hills',
      'frostpeak_mountains',
    ],
    upperStyle: 'shirt_collar',
    lowerStyle: 'chinos',
    footwearStyle: 'sneakers',
    palette: [0xf8fafc, 0x0ea5e9, 0x0d9488, 0xdc2626],
    trouserPalette: [0x0f766e, 0x1e293b, 0x334155],
    accessories: ['stethoscope', 'id_badge'],
    walkBias: ['brisk', 'professional'],
  },
  teacher_student: {
    label: 'Teacher & Student',
    roles: [
      'Coastal College Lecturer',
      'Civil Design Graduate Student',
      'Marine Biology Researcher',
      'High School Literature Teacher',
    ],
    preferredSettlements: [
      'vice_bay_city',
      'sunridge_hills',
      'metrovale_city',
      'riverview_town',
      'zenith_lake',
    ],
    upperStyle: 'hoodie_parka',
    lowerStyle: 'slim_jeans',
    footwearStyle: 'sneakers',
    palette: [0x0284c7, 0x7c3aed, 0x059669, 0x475569, 0xb91c1c],
    trouserPalette: [0x1e293b, 0x334155, 0x1e3a8a],
    accessories: ['shoulder_bag', 'reading_glasses', 'none'],
    walkBias: ['relaxed', 'brisk', 'athletic'],
  },
  construction_industrial: {
    label: 'Construction & Industrial Worker',
    roles: [
      'Structural Steel Foreman',
      'Freight Rail Technician',
      'Bridge Maintenance Welder',
      'Heavy Site Surveyor',
    ],
    preferredSettlements: [
      'ironridge_industrial',
      'port_royale_harbor',
      'metrovale_city',
      'frostpeak_mountains',
      'eastern_frontier',
    ],
    upperStyle: 'work_vest',
    lowerStyle: 'cargo_work_pants',
    footwearStyle: 'work_boots',
    palette: [0xea580c, 0xeab308, 0xd97706, 0xca8a04],
    trouserPalette: [0x334155, 0x292524, 0x1e293b],
    accessories: ['safety_hardhat', 'watch'],
    walkBias: ['heavy_work', 'confident'],
  },
  driver_transit: {
    label: 'Taxi, Bus & Delivery Driver',
    roles: [
      'Island Express Coach Operator',
      'Vice Bay Taxi Driver',
      'Intercity Cargo Courier',
      'Coastal Shuttle Driver',
    ],
    preferredSettlements: [
      'vice_bay_city',
      'metrovale_city',
      'urbanverse_airport',
      'dreamland_entertainment',
      'sunridge_hills',
    ],
    upperStyle: 'bomber_jacket',
    lowerStyle: 'cargo_work_pants',
    footwearStyle: 'sneakers',
    palette: [0xf59e0b, 0x0369a1, 0x334155, 0x0f172a],
    trouserPalette: [0x1e293b, 0x0f172a],
    accessories: ['sunglasses', 'id_badge', 'watch'],
    walkBias: ['relaxed', 'brisk', 'confident'],
  },
  architect_engineer: {
    label: 'Architect & Engineer',
    roles: [
      'Structural Bridge Engineer',
      'Urban Waterfront Architect',
      'Hydrological Dam Engineer',
      'Sustainable Timber Designer',
    ],
    preferredSettlements: [
      'vice_bay_city',
      'metrovale_city',
      'zenith_lake',
      'westridge_cliffs',
      'sunridge_hills',
    ],
    upperStyle: 'tailored_blazer',
    lowerStyle: 'chinos',
    footwearStyle: 'dress_shoes',
    palette: [0x334155, 0x1e293b, 0x0f766e, 0x78350f],
    trouserPalette: [0x1e293b, 0x475569],
    accessories: ['blueprint_tube', 'reading_glasses'],
    walkBias: ['professional', 'confident'],
  },
  farmer_rural: {
    label: 'Farmer & Rural Worker',
    roles: [
      'Orchard Agronomist',
      'Greenfield Produce Grower',
      'Timber Reserve Forester',
      'Highland Livestock Keeper',
    ],
    preferredSettlements: [
      'greenfield_farms',
      'evergreen_forest',
      'riverview_town',
      'zenith_lake',
    ],
    upperStyle: 'shirt_collar',
    lowerStyle: 'cargo_work_pants',
    footwearStyle: 'work_boots',
    palette: [0x15803d, 0x9a3412, 0xb45309, 0x365314],
    trouserPalette: [0x292524, 0x334155, 0x1e3a8a],
    accessories: ['none', 'watch'],
    walkBias: ['heavy_work', 'relaxed', 'elderly_cautious'],
  },
  tourist_visitor: {
    label: 'Tourist & Visitor',
    roles: [
      'Coastal Resort Sightseer',
      'Landscape Travel Photographer',
      'Alpine Trail Visitor',
      'Island Ferry Vacationer',
    ],
    preferredSettlements: [
      'paradise_beach',
      'silver_sands_beach',
      'oceanview_bay',
      'westridge_cliffs',
      'frostpeak_mountains',
      'vice_bay_city',
    ],
    upperStyle: 'tshirt_casual',
    lowerStyle: 'chinos',
    footwearStyle: 'coastal_loafers',
    palette: [0x06b6d4, 0xf43f5e, 0x10b981, 0xf59e0b, 0xa855f7],
    trouserPalette: [0x475569, 0x334155, 0x78716c],
    accessories: ['sunglasses', 'shoulder_bag', 'none'],
    walkBias: ['tourist', 'relaxed'],
  },
  port_airport: {
    label: 'Port & Airport Worker',
    roles: [
      'Airfield Ground Marshaler',
      'Deep-Water Crane Coordinator',
      'Maritime Customs Inspector',
      'Aviation Baggage Supervisor',
    ],
    preferredSettlements: ['urbanverse_airport', 'port_royale_harbor', 'eastern_frontier'],
    upperStyle: 'uniform_tunic',
    lowerStyle: 'cargo_work_pants',
    footwearStyle: 'work_boots',
    palette: [0x0369a1, 0xea580c, 0x0f766e, 0x1e293b],
    trouserPalette: [0x0f172a, 0x334155],
    accessories: ['safety_hardhat', 'id_badge', 'sunglasses'],
    walkBias: ['brisk', 'heavy_work', 'professional'],
  },
  entertainment_hospitality: {
    label: 'Entertainment & Hospitality Worker',
    roles: [
      'Dreamland Arena Event Host',
      'Grand Resort Concierge',
      'Waterfront Live Sound Tech',
      'Marina Lounge Hospitality Lead',
    ],
    preferredSettlements: [
      'dreamland_entertainment',
      'vice_bay_city',
      'paradise_beach',
      'silver_sands_beach',
      'oceanview_bay',
    ],
    upperStyle: 'tailored_blazer',
    lowerStyle: 'tailored_trousers',
    footwearStyle: 'dress_shoes',
    palette: [0x9f1239, 0x7e22ce, 0x0284c7, 0x0f172a, 0xb45309],
    trouserPalette: [0x0f172a, 0x18181b],
    accessories: ['watch', 'id_badge', 'none'],
    walkBias: ['confident', 'athletic', 'relaxed'],
  },
};

function seededHash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function buildSettlementSchedule(
  settlement: SettlementLocation,
  index: number,
  occupation: string
): NPCScheduleSlot[] {
  const angleA = (index * 1.618) % (Math.PI * 2);
  const angleB = (angleA + Math.PI * 0.68) % (Math.PI * 2);
  const angleC = (angleA + Math.PI * 1.35) % (Math.PI * 2);

  // Keep Vice Bay NPCs off road centerline (-10..+10 X) by offsetting smoothly onto outer promenades/parks
  const pickPoint = (ang: number, rad: number) => {
    let wx = settlement.x + Math.cos(ang) * rad;
    let wz = settlement.z + Math.sin(ang) * rad;
    if (settlement.id === 'vice_bay_city') {
      wx = Math.cos(ang) >= 0 ? 11.5 + (index % 4) * 2.5 : -11.5 - (index % 4) * 2.5;
      wz = -34 + ((index * 13 + Math.round(rad)) % 78);
    }
    const wy = groundHeightAt(wx, wz);
    return { x: Number(wx.toFixed(2)), y: Number(wy.toFixed(2)), z: Number(wz.toFixed(2)) };
  };

  const homePt = pickPoint(angleA, 22 + (index % 5) * 6);
  const workPt = pickPoint(angleB, 14 + (index % 6) * 5);
  const leisurePt = pickPoint(angleC, 28 + (index % 4) * 7);

  return [
    {
      startHour: 6,
      endHour: 9,
      activity: `Morning stroll around ${settlement.name}`,
      locationName: `${settlement.name} Morning Walk`,
      targetPos: homePt,
    },
    {
      startHour: 9,
      endHour: 17,
      activity: `Working as ${occupation} in ${settlement.name}`,
      locationName: `${settlement.name} District`,
      targetPos: workPt,
    },
    {
      startHour: 17,
      endHour: 22,
      activity: `Evening leisure near ${settlement.name}`,
      locationName: `${settlement.name} Promenade`,
      targetPos: leisurePt,
    },
    {
      startHour: 22,
      endHour: 6,
      activity: `Resting at residence in ${settlement.name}`,
      locationName: `${settlement.name} Residence`,
      targetPos: homePt,
    },
  ];
}

function generateUnique100NPCs(): UniqueNPCRecord[] {
  const orderedCategories: NPCOccupationCategory[] = [];
  (Object.keys(UNIQUE_NPC_CATEGORY_QUOTAS) as NPCOccupationCategory[]).forEach((cat) => {
    const count = UNIQUE_NPC_CATEGORY_QUOTAS[cat];
    for (let i = 0; i < count; i++) {
      orderedCategories.push(cat);
    }
  });

  // Guarantee all settlements appear cleanly across the 100 NPC templates
  const settlementById = new Map(ISLAND_SETTLEMENTS.map((s) => [s.id, s]));
  const records: UniqueNPCRecord[] = [];
  const usedNames = new Set<string>();
  let femaleIdx = 0;
  let maleIdx = 0;

  for (let i = 0; i < orderedCategories.length; i++) {
    const category = orderedCategories[i];
    const meta = CATEGORY_METADATA[category];
    const h1 = seededHash(i * 7 + 1);
    const h2 = seededHash(i * 11 + 3);
    const h3 = seededHash(i * 17 + 5);
    const h4 = seededHash(i * 23 + 9);

    const isFemale = i % 2 === 1;
    const firstName = isFemale
      ? FIRST_NAMES_FEMALE[femaleIdx++ % FIRST_NAMES_FEMALE.length]
      : FIRST_NAMES_MALE[maleIdx++ % FIRST_NAMES_MALE.length];
    let lastName = LAST_NAMES[i % LAST_NAMES.length];
    let fullName = `${firstName} ${lastName}`;
    let bump = 1;
    while (usedNames.has(fullName)) {
      lastName = LAST_NAMES[(i + bump) % LAST_NAMES.length];
      fullName = `${firstName} ${lastName}`;
      bump++;
    }
    usedNames.add(fullName);

    // First 25 NPCs anchor one per settlement in ISLAND_SETTLEMENTS so every region is populated;
    // Remaining 75 follow category-appropriate preferred settlements
    const assignedSettlement =
      i < ISLAND_SETTLEMENTS.length
        ? ISLAND_SETTLEMENTS[i]
        : settlementById.get(
            meta.preferredSettlements[i % meta.preferredSettlements.length]
          ) ?? ISLAND_SETTLEMENTS[i % ISLAND_SETTLEMENTS.length];

    const role = meta.roles[i % meta.roles.length];
    const age =
      category === 'teacher_student' && i % 2 === 1
        ? 20 + Math.floor(h1 * 6)
        : 22 + Math.floor(h1 * 48);
    const ageGroup: 'Young Adult' | 'Adult' | 'Senior' =
      age < 30 ? 'Young Adult' : age >= 58 ? 'Senior' : 'Adult';

    const skinToneHex = SKIN_TONES[Math.floor(h2 * SKIN_TONES.length)];
    const hairColorHex =
      age >= 58 ? 0xcbd5e1 : HAIR_COLORS[Math.floor(h3 * (HAIR_COLORS.length - 1))];
    const eyeColorHex = EYE_COLORS[Math.floor(h4 * EYE_COLORS.length)];
    const hairStyle = isFemale
      ? HAIR_STYLES_FEMALE[i % HAIR_STYLES_FEMALE.length]
      : age >= 58
      ? 'receding_senior'
      : HAIR_STYLES_MALE[i % (HAIR_STYLES_MALE.length - 1)];

    const facialHair: FacialHairId =
      isFemale
        ? 'none'
        : i % 5 === 0
        ? 'trimmed_beard'
        : i % 5 === 2
        ? 'light_stubble'
        : i % 7 === 4
        ? 'mustache'
        : 'none';

    const upperColorHex = meta.palette[i % meta.palette.length];
    const lowerColorHex = meta.trouserPalette[i % meta.trouserPalette.length];
    const accessory = meta.accessories[i % meta.accessories.length];
    const walkStyle: NPCWalkStyle =
      age >= 60
        ? 'elderly_cautious'
        : meta.walkBias[i % meta.walkBias.length] ?? NPC_WALK_STYLES[i % NPC_WALK_STYLES.length];

    const outfit: CharacterOutfitConfig = {
      upperStyle: meta.upperStyle,
      lowerStyle: meta.lowerStyle,
      footwearStyle: meta.footwearStyle,
      upperColorHex,
      upperAccentHex: 0x38bdf8,
      innerShirtHex: 0xf8fafc,
      lowerColorHex,
      shoeColorHex: meta.footwearStyle === 'sneakers' ? 0xf8fafc : 0x1e293b,
      showUVBackEmblem: false,
      accessory,
    };

    const heightScale = Number((0.92 + h1 * 0.14).toFixed(3));
    const appearance: HumanAppearanceSpec = {
      id: `npc_100_${String(i + 1).padStart(3, '0')}`,
      isFemale,
      proportions: {
        heightScale,
        shoulderWidth: Number((0.9 + h2 * 0.2).toFixed(3)),
        hipWidth: Number((0.92 + h3 * 0.18).toFixed(3)),
        torsoDepth: Number((0.92 + h4 * 0.16).toFixed(3)),
        waistRatio: Number((0.86 + h2 * 0.22).toFixed(3)),
        muscleTone: Number((0.25 + h3 * 0.55).toFixed(2)),
        isFemale,
      },
      skinToneHex,
      hairColorHex,
      eyeColorHex,
      hairStyle,
      facialHair,
      jawWidth: Number((-0.12 + h1 * 0.26).toFixed(3)),
      cheekFullness: Number((-0.1 + h2 * 0.24).toFixed(3)),
      noseLength: Number((-0.1 + h3 * 0.24).toFixed(3)),
      lipFullness: Number((-0.08 + h4 * 0.24).toFixed(3)),
      browStrength: Number((-0.06 + h1 * 0.22).toFixed(3)),
      outfit,
      detailLevel: 'npc_full',
    };

    const schedule = buildSettlementSchedule(assignedSettlement, i, role);
    const personality = PERSONALITIES[i % PERSONALITIES.length];
    const id = appearance.id;

    const profile: LivingNPCProfile = {
      id,
      name: fullName,
      age,
      ageGroup,
      occupation: `${role} at ${assignedSettlement.name}`,
      personality,
      homeLocation: `${assignedSettlement.name} Residences`,
      workplace: `${assignedSettlement.name} ${meta.label} Hub`,
      friends: [],
      preferences: `${assignedSettlement.name} coastal air, ${meta.label.toLowerCase()} craft`,
      shirtColor: upperColorHex,
      trouserColor: lowerColorHex,
      skinToneHex,
      hairColorHex,
      schedule,
      dialogues: {
        greeting: `Hello! I'm ${fullName}, ${role} here in ${assignedSettlement.name}.`,
        work: `Keeping busy today with my shift as ${role} in ${assignedSettlement.name}.`,
        rain: `Looks like weather is rolling across ${assignedSettlement.name}—stay safe out there!`,
        evening: `Nothing beats the evening atmosphere around ${assignedSettlement.name} after work.`,
      },
    };

    records.push({
      index: i + 1,
      id,
      name: fullName,
      category,
      categoryLabel: meta.label,
      occupation: role,
      age,
      gender: isFemale ? 'female' : 'male',
      settlementId: assignedSettlement.id,
      settlementName: assignedSettlement.name,
      personality,
      voiceProfile: {
        pitchHz: isFemale ? Math.round(185 + h2 * 45) : Math.round(105 + h2 * 38),
        cadence: (['warm', 'crisp', 'calm', 'energetic'] as const)[i % 4],
      },
      walkStyle,
      socialTies: [],
      appearance,
      profile,
    });
  }

  // Link realistic social ties within same/adjacent settlements
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    const friendA = records[(i + 1) % records.length].name;
    const friendB = records[(i + 17) % records.length].name;
    r.socialTies = [friendA, friendB];
    r.profile.friends = [friendA, friendB];
  }

  return records;
}

export const UNIQUE_100_NPC_REGISTRY: UniqueNPCRecord[] = generateUnique100NPCs();
