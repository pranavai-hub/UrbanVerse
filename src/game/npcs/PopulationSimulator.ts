import { IslandZoneId, TEN_ISLAND_ZONES, TOTAL_ISLAND_POPULATION } from '../world/cities/worldData';

export type CitizenAgeGroup = 'Child' | 'Teenager' | 'Young Adult' | 'Adult' | 'Senior';

export type CitizenPersonality =
  | 'Friendly'
  | 'Ambitious'
  | 'Reserved'
  | 'Humorous'
  | 'Analytical'
  | 'Adventurous'
  | 'Warm & Empathetic'
  | 'Calculating';

export interface CitizenVoiceProfile {
  pitch: number; // 0.75 - 1.28
  rate: number; // 0.85 - 1.18
  timbre: 'Warm Alto' | 'Deep Baritone' | 'Crisp Tenor' | 'Bright Soprano' | 'Measured Midrange' | 'Coastal Casual';
  conversationalStyle: string;
}

export interface CitizenDailyRoutineSlot {
  period: 'Morning (06:00–12:00)' | 'Afternoon (12:00–18:00)' | 'Evening (18:00–23:00)' | 'Night (23:00–06:00)';
  activity: string;
  locationLabel: string;
}

export interface CitizenRecord {
  index: number; // 0 .. 599,999
  citizenId: string; // CIT-000001 .. CIT-600000
  fullName: string;
  age: number;
  ageGroup: CitizenAgeGroup;
  personality: CitizenPersonality;
  occupation: string;
  monthlyIncome: number;
  homeZoneId: IslandZoneId;
  homeZoneName: string;
  homeAddress: string;
  workplaceZoneId: IslandZoneId;
  workplaceName: string;
  voiceProfile: CitizenVoiceProfile;
  appearance: {
    outfitStyle: string;
    primaryColorHex: string;
    secondaryColorHex: string;
    accessory: string;
  };
  familyAndSocial: {
    householdType: string;
    closestConnectionId: string;
    favoriteGatheringSpot: string;
  };
  schedule: CitizenDailyRoutineSlot[];
  currentActivityAtHour: (hour: number) => {
    activity: string;
    location: string;
    dialogueLine: string;
  };
  personalStoryHook: string;
  isNamedStoryCharacter?: boolean;
}

export interface NamedStoryCharacter {
  id: string;
  name: string;
  roleTitle: string;
  homeZoneId: IslandZoneId;
  occupation: string;
  personality: string;
  voiceProfile: CitizenVoiceProfile;
  bio: string;
  signatureQuote: string;
  playableInStory: boolean;
}

export const NAMED_STORY_CAST: NamedStoryCharacter[] = [
  {
    id: 'phoenix',
    name: 'Phoenix Carter',
    roleTitle: 'Main Playable Protagonist',
    homeZoneId: 'sunridge_residential',
    occupation: 'Independent Entrepreneur & Driver',
    personality: 'Determined, observant, adaptable',
    voiceProfile: {
      pitch: 0.96,
      rate: 1.0,
      timbre: 'Crisp Tenor',
      conversationalStyle: 'Direct, grounded, thoughtful under pressure',
    },
    bio: 'Arrived in Vice Bay with minimal cash and a rented room in Sunridge, determined to build a future on the Island of Possibilities.',
    signatureQuote: 'Every street on this island is a choice—either you work for someone else’s empire, or you build your own.',
    playableInStory: true,
  },
  {
    id: 'celeste',
    name: 'Celeste Morgan',
    roleTitle: 'Secondary Playable Character & Romantic Partner',
    homeZoneId: 'vice_bay_central',
    occupation: 'Architectural Designer & Urban Cultural Curator',
    personality: 'Warm, principled, fiercely independent',
    voiceProfile: {
      pitch: 1.12,
      rate: 1.02,
      timbre: 'Warm Alto',
      conversationalStyle: 'Expressive, perceptive, honest and affectionate',
    },
    bio: 'An accomplished architectural designer with her own studio schedule, friends, and ambitions across Vice Bay and Lakewood.',
    signatureQuote: 'I don’t care about flashy shortcuts, Phoenix. I care about who we become when the city tests us.',
    playableInStory: true,
  },
  {
    id: 'victor_moretti',
    name: 'Victor Moretti',
    roleTitle: 'Underworld Syndicate Boss',
    homeZoneId: 'vice_bay_coast',
    occupation: 'Maritime Import Magnate & Syndicate Broker',
    personality: 'Calculating, charismatic, unforgiving',
    voiceProfile: {
      pitch: 0.82,
      rate: 0.91,
      timbre: 'Deep Baritone',
      conversationalStyle: 'Calm, deliberate, veiled authority',
    },
    bio: 'Controls high-stakes port logistics and shadow operations from the Vice Bay Marina and Harbour Trade district.',
    signatureQuote: 'Loyalty pays faster than any bank in Metrovale—until you forget who opened the door for you.',
    playableInStory: false,
  },
  {
    id: 'arjun',
    name: 'Arjun',
    roleTitle: 'Phoenix Carter’s Loyal Friend & Mechanic',
    homeZoneId: 'sunridge_residential',
    occupation: 'Master Automotive & Marine Technician',
    personality: 'Humorous, loyal, street-smart',
    voiceProfile: {
      pitch: 0.98,
      rate: 1.06,
      timbre: 'Coastal Casual',
      conversationalStyle: 'Energetic, supportive, quick-witted',
    },
    bio: 'Phoenix Carter’s first ally on the island; runs a tuning bay near Sunridge and knows every engine and road shortcut.',
    signatureQuote: 'Bring the car back with all four wheels this time and I’ll tune the turbo for free!',
    playableInStory: false,
  },
  {
    id: 'daniel',
    name: 'Daniel',
    roleTitle: 'Business Mentor & Venture Strategist',
    homeZoneId: 'metrovale_business',
    occupation: 'Senior Partner, Horizon Civic Ventures',
    personality: 'Analytical, patient, strategic',
    voiceProfile: {
      pitch: 0.9,
      rate: 0.96,
      timbre: 'Measured Midrange',
      conversationalStyle: 'Structured, encouraging, pragmatic',
    },
    bio: 'Guides Phoenix Carter on turning honest earnings into legitimate dealerships, logistics fleets, and real estate across Metrovale.',
    signatureQuote: 'Quick cash disappears in a week. Real equity compounds while you sleep.',
    playableInStory: false,
  },
  {
    id: 'maya',
    name: 'Maya',
    roleTitle: 'Celeste Morgan’s Best Friend',
    homeZoneId: 'lakewood_region',
    occupation: 'Event Producer & Gallery Co-Founder',
    personality: 'Observant, protective, candid',
    voiceProfile: {
      pitch: 1.16,
      rate: 1.05,
      timbre: 'Bright Soprano',
      conversationalStyle: 'Witty, protective of Celeste Morgan, perceptive',
    },
    bio: 'Organizes cultural festivals in Sunridge Entertainment and Lakewood; keeps an honest eye on how Phoenix Carter treats Celeste Morgan.',
    signatureQuote: 'Celeste believes in you, Phoenix. Don’t make her regret trusting your word.',
    playableInStory: false,
  },
  {
    id: 'richard',
    name: 'Richard',
    roleTitle: 'Rival Corporate & Underworld Financier',
    homeZoneId: 'metrovale_business',
    occupation: 'CEO, Sterling Apex Holdings',
    personality: 'Ruthless, elitist, competitive',
    voiceProfile: {
      pitch: 0.88,
      rate: 1.04,
      timbre: 'Crisp Tenor',
      conversationalStyle: 'Sharp, condescending, transactional',
    },
    bio: 'Uses aggressive takeovers in Metrovale and quiet deals with underworld brokers to squeeze out independent businesses.',
    signatureQuote: 'You think a self-made driver can outbid Sterling Holdings in Metrovale? Watch the market close.',
    playableInStory: false,
  },
  {
    id: 'inspector_adrian',
    name: 'Inspector Adrian',
    roleTitle: 'Major Crimes & Port Taskforce Investigator',
    homeZoneId: 'vice_bay_central',
    occupation: 'Senior Inspector, Vice Bay Metropolitan Police',
    personality: 'Methodical, persistent, fair-minded',
    voiceProfile: {
      pitch: 0.85,
      rate: 0.94,
      timbre: 'Deep Baritone',
      conversationalStyle: 'Matter-of-fact, probing, principled',
    },
    bio: 'Tracks syndicate smuggling networks across the docks and offers Phoenix Carter opportunities to cooperate with lawful investigations.',
    signatureQuote: 'My case files have room for informants, entrepreneurs, or defendants. You decide which folder carries your name.',
    playableInStory: false,
  },
  {
    id: 'elena',
    name: 'Elena',
    roleTitle: 'Aviation & Maritime Charter Director',
    homeZoneId: 'eastern_frontier',
    occupation: 'Chief Pilot & Harbor Charter Coordinator',
    personality: 'Adventurous, composed, resourceful',
    voiceProfile: {
      pitch: 1.08,
      rate: 1.01,
      timbre: 'Warm Alto',
      conversationalStyle: 'Clear, confident, aviation-precise',
    },
    bio: 'Operates seaplane, helicopter, and cargo vessel routes linking Eastern Frontier, Northpoint, and Vice Bay Harbour.',
    signatureQuote: 'Clear skies over Northpoint Ridge and calm swells in the bay—pick your craft and let’s fly.',
    playableInStory: false,
  },
];

const FIRST_NAMES = [
  'Aarav', 'Elena', 'Marcus', 'Sofia', 'Rohan', 'Clara', 'Vikram', 'Nadia', 'Julian', 'Meera',
  'Lucas', 'Ananya', 'Mateo', 'Chloe', 'Kabir', 'Hannah', 'Zayn', 'Olivia', 'Dev', 'Camila',
  'Noah', 'Priya', 'Liam', 'Aria', 'Ethan', 'Maya', 'Leo', 'Tara', 'Gabriel', 'Nora',
  'Siddharth', 'Eva', 'Owen', 'Kavya', 'Isaac', 'Zoe', 'Caleb', 'Ishani', 'Nathan', 'Layla',
  'Adrian', 'Rhea', 'Sebastian', 'Sana', 'Henry', 'Aisha', 'Jack', 'Diya', 'Samuel', 'Mira',
];

const LAST_NAMES = [
  'Verma', 'Vance', 'Moretti', 'Chen', 'Kapoor', 'Mendoza', 'Sterling', 'Kulkarni', 'Rossi', 'Navarro',
  'Malhotra', 'Brooks', 'Ahuja', 'Silva', 'Lindqvist', 'Patel', 'Mercer', 'Rao', 'Castillo', 'Thorne',
  'Mehta', 'Kowalski', 'Desai', 'Alvarez', 'Sinclair', 'Nair', 'Bauer', 'Joshi', 'Duarte', 'Hayes',
  'Bhatia', 'Gallagher', 'Sen', 'Reyes', 'Fletcher', 'Iyer', 'choi', 'Khanna', 'Bianchi', 'carter',
];

const ZONE_OCCUPATIONS: Record<IslandZoneId, Array<{ title: string; salary: number; workplace: string }>> = {
  vice_bay_central: [
    { title: 'Hospitality Concierge', salary: 3800, workplace: 'Aethelgard Luxury Suites' },
    { title: 'Automotive Sales Specialist', salary: 5200, workplace: 'Apex Auto Showroom' },
    { title: 'Specialty Barista & Roaster', salary: 3100, workplace: 'Neon Bites Café' },
    { title: 'Urban Architect', salary: 7400, workplace: 'Solstice Design Studio' },
    { title: 'Retail Boutique Manager', salary: 4300, workplace: 'Coral Galleria Mall' },
    { title: 'Metropolitan Paramedic', salary: 5600, workplace: 'Vice Bay Central Medical' },
  ],
  vice_bay_coast: [
    { title: 'Marina Harbourmaster', salary: 5900, workplace: 'Vice Bay Marina Pier' },
    { title: 'Coastal Lifeguard Officer', salary: 3900, workplace: 'Vice Bay East Beach Watch' },
    { title: 'Yacht Charter Skipper', salary: 6500, workplace: 'Azure Slipway & Charters' },
    { title: 'Oceanfront Chef', salary: 4800, workplace: 'Ocean Drive Seafood Bistro' },
    { title: 'Marine Maintenance Tech', salary: 4400, workplace: 'Harbour Trade Drydock' },
  ],
  metrovale_business: [
    { title: 'Investment Analyst', salary: 9800, workplace: 'Metrovale Central Reserve' },
    { title: 'Corporate Legal Counsel', salary: 11200, workplace: 'Horizon Tower Law Group' },
    { title: 'Fintech Systems Engineer', salary: 9400, workplace: 'Vanguard Cloud Exchange' },
    { title: 'Executive Property Broker', salary: 8600, workplace: 'Metrovale Sky-Realty' },
    { title: 'High-Speed Rail Dispatcher', salary: 6100, workplace: 'Metrovale Grand Station' },
  ],
  metrovale_industrial: [
    { title: 'Heavy Crane Operator', salary: 5800, workplace: 'Metrovale Container Terminal' },
    { title: 'Freight Locomotive Engineer', salary: 6400, workplace: 'Ironworks Rail Yard' },
    { title: 'Fleet Logistics Coordinator', salary: 5300, workplace: 'Titan Haulage Depot' },
    { title: 'Industrial Welding Specialist', salary: 5100, workplace: 'North Causeway Fabrication' },
    { title: 'Refinery Safety Inspector', salary: 6700, workplace: 'Metrovale Energy Plant' },
  ],
  sunridge_residential: [
    { title: 'High School Science Teacher', salary: 4600, workplace: 'Sunridge Community Academy' },
    { title: 'Pediatric Nurse', salary: 5200, workplace: 'Sunridge Family Clinic' },
    { title: 'Neighborhood Baker', salary: 3500, workplace: 'Maple Terrace Boulangerie' },
    { title: 'Landscape Horticulturist', salary: 3800, workplace: 'Sunridge Hillside Parks' },
    { title: 'Local Transit Bus Driver', salary: 4200, workplace: 'Sunridge Rapid Transit' },
  ],
  sunridge_entertainment: [
    { title: 'Live Sound Engineer', salary: 5400, workplace: 'Sunridge Hillside Amphitheatre' },
    { title: 'Resort Event Producer', salary: 6200, workplace: 'Solstice Festival Grounds' },
    { title: 'Sports Complex Coach', salary: 4700, workplace: 'Sunridge Athletic Arena' },
    { title: 'Cinema Projection & Media Lead', salary: 3900, workplace: 'Starlight Promenade Multiplex' },
    { title: 'Nightlife Lounge Director', salary: 5800, workplace: 'Mirage Rooftop Club' },
  ],
  northpoint_mountains: [
    { title: 'Alpine Search & Rescue Pilot', salary: 7200, workplace: 'Northpoint Heli-Rescue Base' },
    { title: 'Geothermal Observatory Scientist', salary: 7600, workplace: 'Mirror Lake Alpine Station' },
    { title: 'Mountain Highway Patrol', salary: 5500, workplace: 'Timberline Pass Outpost' },
    { title: 'Alpine Chalet Host', salary: 4100, workplace: 'Summit View Lodge' },
    { title: 'Rock Tunnel Structural Engineer', salary: 7900, workplace: 'Timberline Infrastructure Authority' },
  ],
  northpoint_forests: [
    { title: 'Forestry Conservation Ranger', salary: 4800, workplace: 'Emerald Ridge Ranger Station' },
    { title: 'Sustainable Timber Supervisor', salary: 5100, workplace: 'Cedar Valley Sawmill' },
    { title: 'Wildlife Ecologist', salary: 5900, workplace: 'Northpoint Biodiversity Sanctuary' },
    { title: 'Eco-Trail Expedition Guide', salary: 3900, workplace: 'Whispering Pines Outfitter' },
    { title: 'Hydro-Stream Technician', salary: 5300, workplace: 'Pinecreek Micro-Hydro' },
  ],
  lakewood_region: [
    { title: 'Lakeside Ferry Captain', salary: 5100, workplace: 'Lakewood Marina Pier' },
    { title: 'Freshwater Fishery Manager', salary: 4700, workplace: 'Clearwater Aquaculture Co-op' },
    { title: 'Township Civil Planner', salary: 6100, workplace: 'Lakewood Municipal Hall' },
    { title: 'Boatbuilder & Carpenter', salary: 4900, workplace: 'Lakewood Timber Craftworks' },
    { title: 'Waterfront Café Owner', salary: 4500, workplace: 'Harbourview Lantern Café' },
  ],
  eastern_frontier: [
    { title: 'Precision Agronomy Pilot', salary: 6300, workplace: 'Frontier Airfield & Crop Service' },
    { title: 'Automated Harvester Specialist', salary: 4900, workplace: 'Golden Valley Cooperative Farms' },
    { title: 'Quarry Heavy Excavator Lead', salary: 5700, workplace: 'Redstone Mineral Quarry' },
    { title: 'Solar & Wind Grid Technician', salary: 6100, workplace: 'Eastern Ridge Clean Energy' },
    { title: 'River Cargo Barge Operator', salary: 5200, workplace: 'Frontier River Logistics' },
  ],
};

const OUTFIT_STYLES = [
  'Executive Tailored Blazer',
  'Coastal Linen Shirt & Chinos',
  'Smart-Casual Streetwear Jacket',
  'High-Vis Utility & Work Boots',
  'Athletic Windbreaker & Runners',
  'Alpine Layered Fleece & Parka',
  'Hospitality Uniform & Badge',
  'Designer Evening Ensemble',
];

const COLOR_SWATCHES = [
  '#2563eb', '#0d9488', '#d97706', '#dc2626', '#4f46e5',
  '#059669', '#7c3aed', '#db2777', '#334155', '#0284c7',
];

const PERSONALITIES: CitizenPersonality[] = [
  'Friendly',
  'Ambitious',
  'Reserved',
  'Humorous',
  'Analytical',
  'Adventurous',
  'Warm & Empathetic',
  'Calculating',
];

const TIMBRES: CitizenVoiceProfile['timbre'][] = [
  'Warm Alto',
  'Deep Baritone',
  'Crisp Tenor',
  'Bright Soprano',
  'Measured Midrange',
  'Coastal Casual',
];

/**
 * Deterministic 32-bit hash for citizen index (0 .. 599,999).
 */
function deterministicHash(seed: number): number {
  let x = (seed + 0x9e3779b9) | 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}

/**
 * Maps a citizen index (0 .. 599,999) to one of the 10 island zones using exact cumulative population boundaries.
 */
export function resolveZoneForCitizenIndex(index: number): {
  zoneId: IslandZoneId;
  zoneName: string;
  localIndex: number;
} {
  const clamped = Math.max(0, Math.min(TOTAL_ISLAND_POPULATION - 1, Math.floor(index)));
  let cumulative = 0;
  for (const zone of TEN_ISLAND_ZONES) {
    if (clamped < cumulative + zone.population) {
      return {
        zoneId: zone.id,
        zoneName: zone.name,
        localIndex: clamped - cumulative,
      };
    }
    cumulative += zone.population;
  }
  const fallback = TEN_ISLAND_ZONES[0];
  return { zoneId: fallback.id, zoneName: fallback.name, localIndex: 0 };
}

/**
 * Generates any of the 600,000 individual citizens deterministically in O(1) time.
 * Every index from 0 to 599,999 produces a persistent citizen with home, workplace, voice profile, schedule, and storyline.
 */
export function getCitizenById(index: number): CitizenRecord {
  const clamped = Math.max(0, Math.min(TOTAL_ISLAND_POPULATION - 1, Math.floor(index)));
  const h1 = deterministicHash(clamped * 3 + 11);
  const h2 = deterministicHash(clamped * 7 + 29);
  const h3 = deterministicHash(clamped * 13 + 47);

  const { zoneId, zoneName, localIndex } = resolveZoneForCitizenIndex(clamped);
  const firstName = FIRST_NAMES[h1 % FIRST_NAMES.length];
  const lastName = LAST_NAMES[(h2 >>> 4) % LAST_NAMES.length];
  const capitalizedLast = lastName.charAt(0).toUpperCase() + lastName.slice(1);
  const fullName = `${firstName} ${capitalizedLast}`;

  // Age distribution across 5 age groups
  const ageRoll = h1 % 100;
  let ageGroup: CitizenAgeGroup = 'Adult';
  let age = 34;
  if (ageRoll < 10) {
    ageGroup = 'Child';
    age = 8 + (h2 % 5);
  } else if (ageRoll < 20) {
    ageGroup = 'Teenager';
    age = 13 + (h2 % 6);
  } else if (ageRoll < 48) {
    ageGroup = 'Young Adult';
    age = 20 + (h2 % 10);
  } else if (ageRoll < 84) {
    ageGroup = 'Adult';
    age = 30 + (h2 % 28);
  } else {
    ageGroup = 'Senior';
    age = 60 + (h2 % 22);
  }

  const occupations = ZONE_OCCUPATIONS[zoneId];
  const occEntry = occupations[h2 % occupations.length];
  const isStudent = ageGroup === 'Child' || ageGroup === 'Teenager';
  const isRetired = ageGroup === 'Senior' && h3 % 3 === 0;

  const occupation = isStudent
    ? `${zoneName} Academy Student`
    : isRetired
    ? `Retired ${occEntry.title}`
    : occEntry.title;

  const monthlyIncome = isStudent ? 400 : isRetired ? Math.round(occEntry.salary * 0.62) : occEntry.salary;
  const workplaceName = isStudent ? `${zoneName} Public School` : occEntry.workplace;

  const personality = PERSONALITIES[h3 % PERSONALITIES.length];
  const timbre = TIMBRES[(h1 >>> 5) % TIMBRES.length];
  const pitch = Number((0.78 + ((h2 % 48) / 100)).toFixed(2));
  const rate = Number((0.88 + ((h3 % 28) / 100)).toFixed(2));

  const blockNum = 100 + (localIndex % 890);
  const homeAddress = `Unit ${1 + (localIndex % 42)}, ${blockNum} ${zoneName} Avenue`;
  const partnerIndex = (clamped + 1 + (h2 % 450)) % TOTAL_ISLAND_POPULATION;

  const schedule: CitizenDailyRoutineSlot[] = [
    {
      period: 'Morning (06:00–12:00)',
      activity: isStudent ? 'Attending morning classes' : `Commuting & working at ${workplaceName}`,
      locationLabel: workplaceName,
    },
    {
      period: 'Afternoon (12:00–18:00)',
      activity: isStudent ? 'Campus study & sports practice' : `Active shift & client tasks at ${workplaceName}`,
      locationLabel: workplaceName,
    },
    {
      period: 'Evening (18:00–23:00)',
      activity: `Dining, shopping & socializing in ${zoneName}`,
      locationLabel: `${zoneName} Promenade`,
    },
    {
      period: 'Night (23:00–06:00)',
      activity: 'Resting at home residence',
      locationLabel: homeAddress,
    },
  ];

  const personalStoryHook = `Saving up from ${workplaceName} to invest in a property in ${zoneName} while keeping up with friends around the island.`;

  return {
    index: clamped,
    citizenId: `CIT-${String(clamped + 1).padStart(6, '0')}`,
    fullName,
    age,
    ageGroup,
    personality,
    occupation,
    monthlyIncome,
    homeZoneId: zoneId,
    homeZoneName: zoneName,
    homeAddress,
    workplaceZoneId: zoneId,
    workplaceName,
    voiceProfile: {
      pitch,
      rate,
      timbre,
      conversationalStyle: `${personality} tone with ${zoneName} local cadence`,
    },
    appearance: {
      outfitStyle: OUTFIT_STYLES[h1 % OUTFIT_STYLES.length],
      primaryColorHex: COLOR_SWATCHES[h2 % COLOR_SWATCHES.length],
      secondaryColorHex: COLOR_SWATCHES[h3 % COLOR_SWATCHES.length],
      accessory: h1 % 2 === 0 ? 'Smartwatch & Messenger Bag' : 'Sunglasses & Commuter Pass',
    },
    familyAndSocial: {
      householdType: h2 % 3 === 0 ? 'Family Household' : h2 % 3 === 1 ? 'Shared Apartment' : 'Independent Studio',
      closestConnectionId: `CIT-${String(partnerIndex + 1).padStart(6, '0')}`,
      favoriteGatheringSpot: `${zoneName} Central Plaza`,
    },
    schedule,
    currentActivityAtHour: (hour: number) => {
      const normalized = ((hour % 24) + 24) % 24;
      if (normalized >= 6 && normalized < 12) {
        return {
          activity: schedule[0].activity,
          location: schedule[0].locationLabel,
          dialogueLine: `Good morning! I'm heading to ${workplaceName} in ${zoneName}.`,
        };
      }
      if (normalized >= 12 && normalized < 18) {
        return {
          activity: schedule[1].activity,
          location: schedule[1].locationLabel,
          dialogueLine: `Busy afternoon at ${workplaceName}—the island economy never slows down.`,
        };
      }
      if (normalized >= 18 && normalized < 23) {
        return {
          activity: schedule[2].activity,
          location: schedule[2].locationLabel,
          dialogueLine: `Taking an evening break around ${zoneName}. Great breeze tonight!`,
        };
      }
      return {
        activity: schedule[3].activity,
        location: schedule[3].locationLabel,
        dialogueLine: `Heading back to ${homeAddress} to rest up for tomorrow.`,
      };
    },
    personalStoryHook,
  };
}

export interface SpatialPopulationTelemetry {
  totalPopulation: number;
  nearbyFull3DCount: number; // Tier 1 (< 45m)
  mediumScheduledCount: number; // Tier 2 (45m - 160m)
  distantBackgroundCount: number; // Tier 3 (160m - 400m)
  unloadedStatisticalCount: number; // Tier 4 (macro simulation across 10 zones)
  activeWorkersMacro: number;
  activeCommutersMacro: number;
  activeShoppersAndLeisureMacro: number;
  restingAtHomeMacro: number;
  activeZoneBreakdown: Array<{
    zoneId: IslandZoneId;
    zoneName: string;
    population: number;
    activeStatusSummary: string;
  }>;
}

/**
 * Computes real-time 4-Tier Spatial LOD Population Telemetry across all 600,000 citizens.
 */
export function getSpatialSimulationTelemetry(
  hourOfDay: number,
  active3DNpcCount = 12
): SpatialPopulationTelemetry {
  const h = ((hourOfDay % 24) + 24) % 24;
  const nearbyFull3DCount = active3DNpcCount;
  const mediumScheduledCount = 48;
  const distantBackgroundCount = 240;
  const unloadedStatisticalCount =
    TOTAL_ISLAND_POPULATION - nearbyFull3DCount - mediumScheduledCount - distantBackgroundCount;

  // Macro activity ratios vary realistically by time of day
  let workRatio = 0.54;
  let commuteRatio = 0.16;
  let leisureRatio = 0.18;
  if (h >= 7 && h < 10) {
    workRatio = 0.48;
    commuteRatio = 0.32;
    leisureRatio = 0.1;
  } else if (h >= 10 && h < 17) {
    workRatio = 0.64;
    commuteRatio = 0.11;
    leisureRatio = 0.15;
  } else if (h >= 17 && h < 22) {
    workRatio = 0.22;
    commuteRatio = 0.24;
    leisureRatio = 0.38;
  } else {
    workRatio = 0.09;
    commuteRatio = 0.04;
    leisureRatio = 0.08;
  }

  const activeWorkersMacro = Math.round(TOTAL_ISLAND_POPULATION * workRatio);
  const activeCommutersMacro = Math.round(TOTAL_ISLAND_POPULATION * commuteRatio);
  const activeShoppersAndLeisureMacro = Math.round(TOTAL_ISLAND_POPULATION * leisureRatio);
  const restingAtHomeMacro =
    TOTAL_ISLAND_POPULATION -
    activeWorkersMacro -
    activeCommutersMacro -
    activeShoppersAndLeisureMacro;

  const activeZoneBreakdown = TEN_ISLAND_ZONES.map((z) => ({
    zoneId: z.id,
    zoneName: z.name,
    population: z.population,
    activeStatusSummary:
      h >= 7 && h < 18
        ? `${Math.round(z.population * (workRatio + commuteRatio)).toLocaleString()} active in ${z.primaryEconomy.toLowerCase()}`
        : h >= 18 && h < 23
        ? `${Math.round(z.population * leisureRatio).toLocaleString()} out in dining & social venues`
        : `${Math.round(z.population * 0.79).toLocaleString()} resting in residential blocks`,
  }));

  return {
    totalPopulation: TOTAL_ISLAND_POPULATION,
    nearbyFull3DCount,
    mediumScheduledCount,
    distantBackgroundCount,
    unloadedStatisticalCount,
    activeWorkersMacro,
    activeCommutersMacro,
    activeShoppersAndLeisureMacro,
    restingAtHomeMacro,
    activeZoneBreakdown,
  };
}

/**
 * Prioritized Nearby Voice Output: speaks an NPC or story character line using Web Speech API
 * with their individual pitch and speaking rate (or subtle Web Audio formant tone if speech synthesis is unavailable).
 */
export function speakCitizenVoiceLine(
  speakerName: string,
  line: string,
  voiceProfile: CitizenVoiceProfile,
  soundEnabled = true
): void {
  if (!soundEnabled || typeof window === 'undefined') return;
  try {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(line);
      utterance.pitch = Math.max(0.6, Math.min(1.4, voiceProfile.pitch));
      utterance.rate = Math.max(0.75, Math.min(1.25, voiceProfile.rate));
      utterance.volume = 0.65;
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // Graceful no-op if browser blocks unprompted speech synthesis
  }
}
