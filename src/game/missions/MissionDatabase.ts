import { IslandZoneId, TEN_ISLAND_ZONES } from '../world/cities/worldData';

export type MissionCategoryCode =
  | 'MAIN_STORY'
  | 'CRIMINAL_UNDERWORLD'
  | 'RELATIONSHIP_CELESTE'
  | 'BUSINESS_EMPIRE'
  | 'JOBS_EMPLOYMENT'
  | 'VEHICLE_TRANSPORT'
  | 'NPC_PERSONAL_STORIES'
  | 'CITY_COMMUNITY'
  | 'EXPLORATION_DISCOVERY'
  | 'RACING_RECREATIONAL'
  | 'EMERGENCY_PUBLIC_SERVICE'
  | 'FARMING_FISHING_RURAL'
  | 'SPECIAL_SEASONAL';

export interface StoryChapterDefinition {
  chapterNumber: number; // 1 .. 10
  title: string;
  subtitle: string;
  focusZoneId: IslandZoneId;
  summary: string;
  keyCharacters: string[];
  missionRange: [number, number]; // e.g., [1, 10]
}

export interface MissionChoiceOption {
  id: string;
  label: string;
  consequenceSummary: string;
  trustDeltaCeleste: number;
  businessReputationDelta: number;
  underworldLoyaltyDelta: number;
  communityImpactDelta: number;
  cashBonus: number;
}

export interface WorldMissionRecord {
  id: string;
  globalNumber: number; // 1 .. 1200
  category: MissionCategoryCode;
  categoryLabel: string;
  chapterNumber?: number; // 1 .. 10 for MAIN_STORY
  title: string;
  giverName: string;
  zoneId: IslandZoneId;
  zoneName: string;
  triggerCoordinates: { x: number; z: number };
  destinationCoordinates: { x: number; z: number };
  playableCharacter: 'Phoenix Carter' | 'Celeste Morgan' | 'Phoenix Carter & Celeste Morgan';
  rewardCash: number;
  respectReward: number;
  summary: string;
  objectiveSteps: string[];
  choices?: [MissionChoiceOption, MissionChoiceOption];
}

export interface CampaignEndingDefinition {
  id: string;
  endingNumber: number; // 1 .. 16
  title: string;
  archetype: string;
  epilogueSummary: string;
  celesteOutcome: string;
  victorOutcome: string;
  islandLegacy: string;
}

export interface CampaignDecisionMetrics {
  completedStoryMissionsCount: number;
  netWorthDollars: number;
  legitimateBusinessesOwned: number;
  celesteRelationshipScore: number; // 0 .. 100
  underworldLoyaltyScore: number; // 0 .. 100 (high = tied to Victor Moretti, low = independent/reformed)
  communityStandingScore: number; // 0 .. 100
  cooperatedWithInspectorAdrian: boolean;
}

export const TEN_STORY_CHAPTERS: StoryChapterDefinition[] = [
  {
    chapterNumber: 1,
    title: 'Chapter 1 — A Stranger in Vice Bay',
    subtitle: 'Arriving with nothing but ambition, a rented room in Sunridge, and Arjun’s garage contact',
    focusZoneId: 'vice_bay_central',
    summary: 'Phoenix Carter arrives on the island, moves into a modest rented room in Sunridge Residential, meets his friend Arjun, and takes his first honest driving and delivery shifts along Ocean Drive.',
    keyCharacters: ['Phoenix Carter', 'Arjun', 'Elena'],
    missionRange: [1, 10],
  },
  {
    chapterNumber: 2,
    title: 'Chapter 2 — Working for the Wrong People',
    subtitle: 'High-paying dock errands draw Phoenix Carter into Victor Moretti’s orbit',
    focusZoneId: 'vice_bay_coast',
    summary: 'Tempted by fast payouts at Harbour Trade, Phoenix Carter accepts discrete transport contracts that introduce him to underworld broker Victor Moretti and the hidden tensions of Vice Bay Coast.',
    keyCharacters: ['Phoenix Carter', 'Victor Moretti', 'Arjun'],
    missionRange: [11, 20],
  },
  {
    chapterNumber: 3,
    title: 'Chapter 3 — Meeting Celeste',
    subtitle: 'A chance encounter with architectural designer Celeste Morgan changes Phoenix Carter’s perspective',
    focusZoneId: 'vice_bay_central',
    summary: 'While delivering blueprints to Solstice Design Studio and Neon Bites Café, Phoenix Carter meets Celeste Morgan. Their conversations spark an authentic connection built on shared dreams and mutual respect.',
    keyCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Maya'],
    missionRange: [21, 30],
  },
  {
    chapterNumber: 4,
    title: 'Chapter 4 — Money, Power and Consequences',
    subtitle: 'Balancing Metrovale ambitions against Victor’s demands and Inspector Adrian’s scrutiny',
    focusZoneId: 'metrovale_business',
    summary: 'Mentor Daniel introduces Phoenix Carter to legitimate venture investing in Metrovale, while Inspector Adrian warns Phoenix that Victor’s port network is under taskforce surveillance.',
    keyCharacters: ['Phoenix Carter', 'Daniel', 'Inspector Adrian', 'Victor Moretti'],
    missionRange: [31, 40],
  },
  {
    chapterNumber: 5,
    title: 'Chapter 5 — The Relationship',
    subtitle: 'Phoenix Carter and Celeste Morgan grow closer across Lakewood, Northpoint, and Sunridge',
    focusZoneId: 'lakewood_region',
    summary: 'Through sunset drives, mountain trips, and honest conversations, Phoenix Carter and Celeste Morgan build a deep bond—tested whenever Phoenix hides his risky underworld obligations.',
    keyCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Maya', 'Arjun'],
    missionRange: [41, 50],
  },
  {
    chapterNumber: 6,
    title: 'Chapter 6 — Building an Empire',
    subtitle: 'Acquiring dealerships, logistics fleets, restaurants, and waterfront properties',
    focusZoneId: 'metrovale_business',
    summary: 'Backed by Daniel and Elena, Phoenix Carter expands his legitimate commercial holdings across the 10 zones while corporate rival Richard attempts hostile buyouts.',
    keyCharacters: ['Phoenix Carter', 'Daniel', 'Richard', 'Elena'],
    missionRange: [51, 60],
  },
  {
    chapterNumber: 7,
    title: 'Chapter 7 — The Underworld Collapses',
    subtitle: 'Rival syndicates, Richard’s double-dealing, and port investigations collide',
    focusZoneId: 'metrovale_industrial',
    summary: 'Victor Moretti’s syndicate fractures under pressure from Richard and Inspector Adrian’s taskforce. Phoenix Carter must protect Celeste Morgan, Arjun, and his legitimate workforce from the fallout.',
    keyCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Victor Moretti', 'Richard', 'Inspector Adrian'],
    missionRange: [61, 70],
  },
  {
    chapterNumber: 8,
    title: 'Chapter 8 — The Turning Point',
    subtitle: 'Decisive moral choices between syndicate power, lawful testimony, and personal integrity',
    focusZoneId: 'northpoint_mountains',
    summary: 'At Mirror Lake Overlook and Metrovale Central Reserve, Phoenix Carter makes his defining choice: sever ties with the underworld or claim its throne, knowing Celeste Morgan values truth above wealth.',
    keyCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Victor Moretti', 'Inspector Adrian'],
    missionRange: [71, 80],
  },
  {
    chapterNumber: 9,
    title: 'Chapter 9 — A New Life',
    subtitle: 'Rebuilding trust, resolving rivalries, and securing the island’s economic future',
    focusZoneId: 'sunridge_entertainment',
    summary: 'The consequences of Phoenix Carter’s choices ripple through all 10 zones as Richard’s schemes are exposed, Victor’s fate is sealed, and Celeste Morgan and Phoenix chart their shared future.',
    keyCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Daniel', 'Arjun', 'Maya'],
    missionRange: [81, 90],
  },
  {
    chapterNumber: 10,
    title: 'Chapter 10 — The Island of Possibilities',
    subtitle: 'The culmination of Phoenix Carter’s journey across all 1,000 km² of Urbanverse',
    focusZoneId: 'vice_bay_coast',
    summary: 'From humble Sunridge beginnings to shaping the destiny of Vice Bay, Metrovale, Lakewood, Northpoint, and Eastern Frontier, Phoenix Carter’s choices determine which of the 16 endings unfolds.',
    keyCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Arjun', 'Daniel', 'Elena', 'Inspector Adrian'],
    missionRange: [91, 100],
  },
];

export const CATEGORY_QUOTAS: Array<{
  category: MissionCategoryCode;
  label: string;
  count: number;
  defaultGiver: string;
  baseReward: number;
}> = [
  { category: 'MAIN_STORY', label: '1. Main Story Campaign (10 Chapters)', count: 100, defaultGiver: 'Campaign Storyline', baseReward: 3500 },
  { category: 'CRIMINAL_UNDERWORLD', label: '2. Underworld & Syndicate Investigations', count: 150, defaultGiver: 'Victor Moretti / Port Brokers', baseReward: 4200 },
  { category: 'RELATIONSHIP_CELESTE', label: '3. Phoenix Carter & Celeste Morgan Relationship', count: 100, defaultGiver: 'Celeste Morgan', baseReward: 1800 },
  { category: 'BUSINESS_EMPIRE', label: '4. Business & Commercial Empire', count: 120, defaultGiver: 'Daniel (Venture Strategist)', baseReward: 5500 },
  { category: 'JOBS_EMPLOYMENT', label: '5. Honest Jobs & Career Shifts', count: 100, defaultGiver: 'Island Employment Board', baseReward: 1400 },
  { category: 'VEHICLE_TRANSPORT', label: '6. Vehicle, Aviation & Marine Transport', count: 100, defaultGiver: 'Elena & Arjun', baseReward: 2800 },
  { category: 'NPC_PERSONAL_STORIES', label: '7. Citizen Personal Stories', count: 120, defaultGiver: 'Island Citizens', baseReward: 1600 },
  { category: 'CITY_COMMUNITY', label: '8. Civic & Community Development', count: 100, defaultGiver: 'Municipal Council & Maya', baseReward: 2200 },
  { category: 'EXPLORATION_DISCOVERY', label: '9. 1,000 km² Island Exploration', count: 100, defaultGiver: 'Cartography & Survey Corps', baseReward: 1900 },
  { category: 'RACING_RECREATIONAL', label: '10. Motorsport, Regatta & Air Racing', count: 60, defaultGiver: 'Apex Motorsport Club', baseReward: 3200 },
  { category: 'EMERGENCY_PUBLIC_SERVICE', label: '11. Rescue, Medical & Civic Response', count: 50, defaultGiver: 'Inspector Adrian & Rescue Dispatch', baseReward: 2600 },
  { category: 'FARMING_FISHING_RURAL', label: '12. Farming, Forestry & Aquaculture', count: 50, defaultGiver: 'Eastern Frontier Co-op', baseReward: 2100 },
  { category: 'SPECIAL_SEASONAL', label: '13. Island Festivals & Seasonal Events', count: 50, defaultGiver: 'Solstice Festival Committee', baseReward: 3000 },
];

const CHAPTER_MISSION_TITLES: Record<number, string[]> = {
  1: [
    'Arrival at Ocean Drive Terminal',
    'Keys to the Sunridge Rented Room',
    'Arjun’s Tuning Bay Orientation',
    'First Shift at Neon Bites Café',
    'Late-Night Parcel Run to Veridian Lofts',
    'Helping a Stranded Commuter on Route 1',
    'Opening an Account at Urbanverse National Bank',
    'Test-Driving the Apex Showroom Fleet',
    'Evening Walk Along Vice Bay Marina Pier',
    'A Promise to Build Something Real',
  ],
  2: [
    'Harbour Trade After Midnight',
    'An Introduction to Victor Moretti',
    'Sealed Manifests at Pier 4',
    'The Metrovale Industrial Freight Handoff',
    'Arjun’s Warning About Fast Money',
    'Shadowing the Rival Logistics Convoy',
    'VIP Escort to Aethelgard Luxury Suites',
    'Unlisted Cargo at Eastern Frontier Airstrip',
    'Questions from the Port Authority',
    'Counting the Cost of Loyalty',
  ],
  3: [
    'Blueprints for Solstice Design Studio',
    'Coffee with Celeste Morgan at Neon Bites',
    'Walking the Coral Galleria Exhibition',
    'Celeste Morgan’s Vision for Lakewood Waterfront',
    'Driving Celeste Morgan to Mirror Lake Overlook',
    'Meeting Maya at the Sunridge Amphitheatre',
    'Playable Celeste Morgan: Studio Pitch in Metrovale',
    'Rainy Evening Shelter on Ocean Drive',
    'Shared Dreams Over the Marina Boardwalk',
    'Two Lives Beginning to Intertwine',
  ],
  4: [
    'Daniel’s Venture Briefing in Metrovale',
    'First Legitimate Commercial License',
    'Inspector Adrian’s Unofficial Warning',
    'Richard Sterling’s Hostile Bid',
    'Victor Demands a Priority Harbour Run',
    'Auditing the Metrovale Freight Corridor',
    'Protecting Arjun’s Garage from Collectors',
    'Crossroads at I-95 Suspension Bridge',
    'Choosing Between Clean Equity and Quick Cash',
    'The Weight of a Double Schedule',
  ],
  5: [
    'Sunset Drive to Lakewood Bridge',
    'Celeste Morgan’s Birthday Dinner at Ocean Bistro',
    'Weekend Cabin Retreat in Northpoint Forests',
    'An Uncomfortable Question About Victor',
    'Playable Celeste Morgan: Restoring the Heritage Pavilion',
    'Argument & Honesty After a Missed Evening',
    'Reconciliation Under the Northpoint Stars',
    'Supporting Celeste Morgan’s Architectural Showcase',
    'Moving Into a Shared Apartment at Veridian Lofts',
    'Trust Earned in the Open',
  ],
  6: [
    'Acquiring the First Dealership Share',
    'Launching the Island Logistics Fleet',
    'Elena’s Seaplane & Air Charter Partnership',
    'Opening a Waterfront Restaurant in Vice Bay',
    'Hiring Citizens Across Sunridge and Lakewood',
    'Countering Richard’s Supply Blockade',
    'Expanding Into Eastern Frontier Agribusiness',
    'High-Speed Rail Freight Contract in Metrovale',
    'Bell-Ringing at Metrovale Central Exchange',
    'Architects of a Legitimate Empire',
  ],
  7: [
    'Sabotage at the Industrial Container Yard',
    'Richard and Victor’s Broken Alliance',
    'Emergency Evacuation at Harbour Trade',
    'Inspector Adrian’s Grand Jury Subpoena',
    'Playable Celeste Morgan: Safeguarding the Studio Archives',
    'Rescuing Arjun from the Viaduct Ambush',
    'Securing the Maritime Charter Fleet',
    'Expose of Sterling Apex Holdings',
    'Night of Sirens Across Vice Bay Coast',
    'The Syndicate’s Final Ultimatum',
  ],
  8: [
    'Summit at Mirror Lake Alpine Station',
    'Victor’s Offer of the Syndicate Crown',
    'Inspector Adrian’s Lawful Cooperation Accord',
    'Celeste Morgan’s Heart-to-Heart Before Dawn',
    'Protecting the Witness Transfer on I-95',
    'Standing Down the Harbour Enforcers',
    'Freezing the Shadow Accounts in Metrovale',
    'A Defining Choice on the Marina Pier',
    'Breaking the Cycle of the Underworld',
    'Dawn Over Timberline Pass',
  ],
  9: [
    'Testimony and Restitution in Metrovale',
    'Reopening the Community Centers in Sunridge',
    'Celeste Morgan’s Landmark Commission in Lakewood',
    'Arjun’s Custom Motorsport Works Launch',
    'Elena’s Island-Wide Clean Aviation Corridor',
    'Daniel’s Civic Foundation Charter',
    'Restoring Emerald Ridge Sanctuary',
    'A Quiet Evening at the Northpoint Villa',
    'Looking Back at the Sunridge Rented Room',
    'Peace Earned Through Principle',
  ],
  10: [
    'Grand Opening of the Urbanverse Civic Plaza',
    'Touring All Ten Zones by Land, Sea, and Air',
    'Celeste Morgan & Phoenix Carter: The Harborfront Dedication',
    'Balancing the Final Ledger at Central Reserve',
    'Honoring the Citizens of the Island',
    'Solstice Festival at Sunridge Amphitheatre',
    'Final Flight Over the 1,000 km² Horizon',
    'Vows and Promises by the Coastline',
    'The Legacy of PRANAV PC GAME STUDIO',
    'The Island of Possibilities (Campaign Finale)',
  ],
};

const RELATIONSHIP_THEMES = [
  'Morning Espresso & Sketchbook Talk at Neon Bites',
  'Sunset Coastal Drive Along Vice Bay Beach',
  'Mountain Weekend Getaway to Mirror Lake',
  'Lakewood Ferry Ride & Lantern Café Dinner',
  'Supporting Celeste Morgan’s Architectural Exhibition',
  'Rainy Evening Cooking Together at Veridian Lofts',
  'Candid Conversation About Honesty & Ambition',
  'Double Date with Arjun and Maya at Sunridge Amphitheatre',
  'Stargazing Above Timberline Rock Tunnel',
  'Planning Future Home Designs in Northpoint',
];

function buildMissionDatabase(): WorldMissionRecord[] {
  const records: WorldMissionRecord[] = [];
  let globalNumber = 1;

  for (const quota of CATEGORY_QUOTAS) {
    for (let i = 0; i < quota.count; i++) {
      const zone = TEN_ISLAND_ZONES[(globalNumber + i) % TEN_ISLAND_ZONES.length];
      const destZone = TEN_ISLAND_ZONES[(globalNumber + i + 3) % TEN_ISLAND_ZONES.length];

      let title = '';
      let chapterNumber: number | undefined;
      let playableCharacter: WorldMissionRecord['playableCharacter'] = 'Phoenix Carter';
      let summary = '';
      let choices: [MissionChoiceOption, MissionChoiceOption] | undefined;

      if (quota.category === 'MAIN_STORY') {
        chapterNumber = Math.floor(i / 10) + 1;
        const idxInChapter = i % 10;
        const chapterDef = TEN_STORY_CHAPTERS[chapterNumber - 1];
        const baseTitle = CHAPTER_MISSION_TITLES[chapterNumber]?.[idxInChapter] ?? `Chapter ${chapterNumber} Operation ${idxInChapter + 1}`;
        title = `Ch.${chapterNumber}.${idxInChapter + 1}: ${baseTitle}`;
        if (baseTitle.includes('Playable Celeste Morgan')) {
          playableCharacter = 'Celeste Morgan';
        } else if (chapterNumber >= 5 && idxInChapter % 3 === 0) {
          playableCharacter = 'Phoenix Carter & Celeste Morgan';
        }
        summary = `${chapterDef.title} — ${chapterDef.summary}`;
        choices = [
          {
            id: `m_${globalNumber}_principled`,
            label: 'Prioritize lawful enterprise, transparency & Celeste Morgan’s trust',
            consequenceSummary: '+Celeste Morgan Trust, +Legitimate Business Reputation, +Community Standing',
            trustDeltaCeleste: 4,
            businessReputationDelta: 5,
            underworldLoyaltyDelta: -4,
            communityImpactDelta: 4,
            cashBonus: quota.baseReward,
          },
          {
            id: `m_${globalNumber}_ambitious_shortcut`,
            label: 'Leverage Victor Moretti’s underworld connections for maximum immediate payout',
            consequenceSummary: '+Fast Cash, +Underworld Syndicate Loyalty, -Celeste Morgan Trust',
            trustDeltaCeleste: -3,
            businessReputationDelta: -2,
            underworldLoyaltyDelta: 5,
            communityImpactDelta: -2,
            cashBonus: Math.round(quota.baseReward * 1.65),
          },
        ];
      } else if (quota.category === 'RELATIONSHIP_CELESTE') {
        const theme = RELATIONSHIP_THEMES[i % RELATIONSHIP_THEMES.length];
        title = `Heart & Horizon #${i + 1}: ${theme} (${zone.name})`;
        playableCharacter = i % 4 === 0 ? 'Celeste Morgan' : 'Phoenix Carter & Celeste Morgan';
        summary = `Spend quality time with Celeste Morgan in ${zone.name}, respecting her independent career schedule and deepening mutual trust.`;
        choices = [
          {
            id: `rel_${globalNumber}_attentive`,
            label: 'Be fully present, listen openly, and support her architectural goals',
            consequenceSummary: 'Deepens romantic bond and mutual trust (+6 Relationship)',
            trustDeltaCeleste: 6,
            businessReputationDelta: 1,
            underworldLoyaltyDelta: -1,
            communityImpactDelta: 2,
            cashBonus: quota.baseReward,
          },
          {
            id: `rel_${globalNumber}_distracted`,
            label: 'Cut the outing short to answer an urgent business/syndicate call',
            consequenceSummary: 'Earns extra cash but strains Celeste Morgan’s trust (-4 Relationship)',
            trustDeltaCeleste: -4,
            businessReputationDelta: 2,
            underworldLoyaltyDelta: 2,
            communityImpactDelta: 0,
            cashBonus: quota.baseReward + 1200,
          },
        ];
      } else if (quota.category === 'CRIMINAL_UNDERWORLD') {
        title = `Syndicate Dossier #${i + 1}: ${zone.name} Port & Broker Logistics`;
        summary = `High-stakes underground transport and intelligence operation in ${zone.name}. You can fulfill Victor Moretti’s contract or quietly share evidence with Inspector Adrian.`;
        choices = [
          {
            id: `uw_${globalNumber}_cooperate`,
            label: 'Divert manifest records to Inspector Adrian’s taskforce',
            consequenceSummary: 'Reduces underworld entanglement and protects civic safety',
            trustDeltaCeleste: 2,
            businessReputationDelta: 2,
            underworldLoyaltyDelta: -5,
            communityImpactDelta: 4,
            cashBonus: quota.baseReward,
          },
          {
            id: `uw_${globalNumber}_syndicate`,
            label: 'Execute Victor Moretti’s sealed contract without questions',
            consequenceSummary: 'Increases syndicate rank and illicit payout',
            trustDeltaCeleste: -3,
            businessReputationDelta: -2,
            underworldLoyaltyDelta: 6,
            communityImpactDelta: -3,
            cashBonus: Math.round(quota.baseReward * 1.5),
          },
        ];
      } else {
        title = `${quota.label.replace(/^[0-9]+\.\s*/, '')} #${i + 1} — ${zone.name} to ${destZone.name}`;
        summary = `Complete the ${quota.label.toLowerCase()} assignment originating at ${zone.landmarks[0]} in ${zone.name} and concluding at ${destZone.landmarks[0]} in ${destZone.name}.`;
      }

      const offsetX = ((globalNumber * 7) % 16) - 8;
      const offsetZ = ((globalNumber * 11) % 16) - 8;

      records.push({
        id: `mission_${String(globalNumber).padStart(4, '0')}`,
        globalNumber,
        category: quota.category,
        categoryLabel: quota.label,
        chapterNumber,
        title,
        giverName: quota.defaultGiver,
        zoneId: zone.id,
        zoneName: zone.name,
        triggerCoordinates: {
          x: Math.max(-78, Math.min(62, zone.centerX + offsetX)),
          z: Math.max(-125, Math.min(92, zone.centerZ + offsetZ)),
        },
        destinationCoordinates: {
          x: Math.max(-78, Math.min(62, destZone.centerX)),
          z: Math.max(-125, Math.min(92, destZone.centerZ)),
        },
        playableCharacter,
        rewardCash: quota.baseReward + (i % 12) * 250,
        respectReward: 15 + (i % 10) * 5,
        summary,
        objectiveSteps: [
          `Travel to ${zone.landmarks[0]} in ${zone.name}`,
          `Coordinate with ${quota.defaultGiver} and prepare vehicle/equipment`,
          `Navigate to ${destZone.landmarks[0]} in ${destZone.name} and complete objective`,
        ],
        choices,
      });

      globalNumber++;
    }
  }

  return records;
}

export const ALL_1200_MISSIONS: WorldMissionRecord[] = buildMissionDatabase();

export const TOTAL_MISSION_DATABASE_COUNT = ALL_1200_MISSIONS.length; // 1,200 distinct missions

export const SIXTEEN_CAMPAIGN_ENDINGS: CampaignEndingDefinition[] = [
  {
    id: 'ending_01_legitimate_visionary_with_celeste',
    endingNumber: 1,
    title: 'Ending 01 — The Island of Possibilities (True Golden Ending)',
    archetype: 'Self-Made Tycoon & Devoted Partner',
    epilogueSummary: 'Phoenix Carter severs all underworld ties, builds a thriving legitimate commercial empire across all 10 zones, and marries Celeste Morgan at the Lakewood Waterfront.',
    celesteOutcome: 'Partners with Phoenix Carter to design the new Vice Bay Civic Promenade; deep lifelong trust.',
    victorOutcome: 'Indicted by Inspector Adrian’s taskforce after Phoenix Carter’s lawful cooperation.',
    islandLegacy: 'Employment and civic prosperity reach an all-time high across all 600,000 citizens.',
  },
  {
    id: 'ending_02_architects_of_harmony',
    endingNumber: 2,
    title: 'Ending 02 — Architects of a New Horizon',
    archetype: 'Community Builder & Romantic Partnership',
    epilogueSummary: 'Focusing on community infrastructure, sustainable transport, and Celeste Morgan’s design studio, Phoenix Carter and Celeste Morgan transform Sunridge and Lakewood into model districts.',
    celesteOutcome: 'Becomes Chief Urban Architect of the island with Phoenix Carter managing sustainable logistics.',
    victorOutcome: 'Loses influence as legitimate jobs replace syndicate dock recruitment.',
    islandLegacy: 'Renowned green transit and cultural festival hub.',
  },
  {
    id: 'ending_03_quiet_alpine_freedom',
    endingNumber: 3,
    title: 'Ending 03 — Quiet Freedom Above Mirror Lake',
    archetype: 'Honest Independence & Love',
    epilogueSummary: 'Walking away from both corporate boardrooms and dock syndicates, Phoenix Carter and Celeste Morgan settle in Northpoint Mountains running an aviation charter with Elena and Arjun.',
    celesteOutcome: 'Designs alpine eco-lodges and lives peacefully with Phoenix Carter.',
    victorOutcome: 'Neutralized by rival corporate infighting with Richard.',
    islandLegacy: 'A respected independent life free of compromise.',
  },
  {
    id: 'ending_04_metrovale_titan_solo',
    endingNumber: 4,
    title: 'Ending 04 — The Lonely Tower in Metrovale',
    archetype: 'Billionaire Mogul Without Love',
    epilogueSummary: 'Phoenix Carter conquers Metrovale Central Reserve and outbids Richard Sterling, but his relentless workaholism and secrecy cause Celeste Morgan to depart for her own path.',
    celesteOutcome: 'Succeeds independently as an acclaimed architect, maintaining distant respect.',
    victorOutcome: 'Bought out and sidelined by Phoenix Carter’s holding company.',
    islandLegacy: 'Unmatched financial dominance, but an empty penthouse at Veridian Lofts.',
  },
  {
    id: 'ending_05_kingpin_of_vice_bay',
    endingNumber: 5,
    title: 'Ending 05 — Crown of the Shadow Harbour',
    archetype: 'Underworld Syndicate Boss',
    epilogueSummary: 'Phoenix Carter embraces Victor Moretti’s syndicate methods, taking over the Harbour Trade network. Wealth flows endlessly, but Celeste Morgan leaves behind her key and never looks back.',
    celesteOutcome: 'Breaks off the relationship permanently, refusing to live on syndicate money.',
    victorOutcome: 'Retires as advisor while Phoenix Carter rules the docks.',
    islandLegacy: 'Feared across the waterfront, constantly watched by Inspector Adrian.',
  },
  {
    id: 'ending_06_divided_allegiance',
    endingNumber: 6,
    title: 'Ending 06 — Walking the Razor’s Edge',
    archetype: 'Dual-World Broker',
    epilogueSummary: 'Phoenix Carter maintains both legitimate dealerships in Metrovale and quiet port agreements with Victor, living in permanent tension between two worlds.',
    celesteOutcome: 'Remains cautious and conflicted, urging Phoenix Carter to finalize his break from the past.',
    victorOutcome: 'Remains an uneasy shadow partner at the marina.',
    islandLegacy: 'High economic output shadowed by ongoing grand jury inquiries.',
  },
  {
    id: 'ending_07_justice_taskforce_ally',
    endingNumber: 7,
    title: 'Ending 07 — The Clean Harbor Accord',
    archetype: 'Lawful Reformer & State Witness',
    epilogueSummary: 'Working closely with Inspector Adrian and Daniel, Phoenix Carter dismantles both Victor’s smuggling ring and Richard’s corporate fraud, earning a civic medal.',
    celesteOutcome: 'Proud of Phoenix Carter’s courage; stands beside him at the Metrovale courthouse.',
    victorOutcome: 'Sentenced following comprehensive port ledger disclosures.',
    islandLegacy: 'A transparent, reformed port authority.',
  },
  {
    id: 'ending_08_aviation_maritime_pioneer',
    endingNumber: 8,
    title: 'Ending 08 — Wings & Sails Across the Frontier',
    archetype: 'Transport & Fleet Captain',
    epilogueSummary: 'With Elena and Arjun, Phoenix Carter builds the island’s premier air, rail, and marine transport network connecting all 10 zones.',
    celesteOutcome: 'Designs the new seaplane terminals and coastal piers alongside Phoenix Carter.',
    victorOutcome: 'Outcompeted by fast, lawful air and ferry logistics.',
    islandLegacy: 'Seamless mobility across all 1,000 km².',
  },
  {
    id: 'ending_09_peoples_champion_of_sunridge',
    endingNumber: 9,
    title: 'Ending 09 — Never Forgot Where He Started',
    archetype: 'Working-Class Hero',
    epilogueSummary: 'Phoenix Carter reinvests his earnings into Sunridge schools, affordable housing, and small-business grants for thousands of local citizens.',
    celesteOutcome: 'Leads the Sunridge Community Revitalization Trust with Phoenix Carter.',
    victorOutcome: 'Loses street support across Sunridge and Vice Bay.',
    islandLegacy: 'Beloved by the working citizens of the island.',
  },
  {
    id: 'ending_10_motorsport_legend',
    endingNumber: 10,
    title: 'Ending 10 — Apex Grand Prix Champion',
    archetype: 'Racing & Automotive Icon',
    epilogueSummary: 'Together with Arjun, Phoenix Carter turns Apex Auto Showroom into an international motorsport powerhouse winning every island circuit.',
    celesteOutcome: 'Celebrates in the winner’s paddock and designs the new Sunridge Racing Complex.',
    victorOutcome: 'Fades into irrelevance as Phoenix Carter’s legitimate fame grows.',
    islandLegacy: 'World-famous racing and automotive engineering capital.',
  },
  {
    id: 'ending_11_syndicate_civil_war_fallout',
    endingNumber: 11,
    title: 'Ending 11 — Ashes on the Causeway',
    archetype: 'Tragic Underworld Escalation',
    epilogueSummary: 'Betraying both Victor and Inspector Adrian while neglecting legitimate business leads to a dockside collapse and frozen assets.',
    celesteOutcome: 'Relocates to Lakewood with Maya to protect her studio.',
    victorOutcome: 'Clashes with Phoenix Carter in a mutually destructive port standoff.',
    islandLegacy: 'A cautionary tale echoed along Ocean Drive.',
  },
  {
    id: 'ending_12_corporate_compromise',
    endingNumber: 12,
    title: 'Ending 12 — The Sterling Merger',
    archetype: 'Pragmatic Corporate Executive',
    epilogueSummary: 'Phoenix Carter merges his holdings with Richard Sterling’s conglomerate for massive stock valuation, trading personal warmth for boardroom control.',
    celesteOutcome: 'Questions the corporate compromises, keeping her studio strictly independent.',
    victorOutcome: 'Cut out by corporate security contracts.',
    islandLegacy: 'High GDP dominated by mega-corporations.',
  },
  {
    id: 'ending_13_second_chance_at_lakewood',
    endingNumber: 13,
    title: 'Ending 13 — Redemption by the Water',
    archetype: 'Reformed Entrepreneur',
    epilogueSummary: 'After nearly losing Celeste Morgan over his early underworld errands, Phoenix Carter gives up his illicit profits, makes amends, and rebuilds honestly in Lakewood.',
    celesteOutcome: 'Forgives Phoenix Carter after seeing genuine change through his actions.',
    victorOutcome: 'Severs contact once Phoenix Carter returns the syndicate retainer.',
    islandLegacy: 'Proof that anyone on the island can choose a better path.',
  },
  {
    id: 'ending_14_frontier_agribusiness_baron',
    endingNumber: 14,
    title: 'Ending 14 — Golden Harvest of the Eastern Frontier',
    archetype: 'Rural & Industrial Innovator',
    epilogueSummary: 'Phoenix Carter transforms Eastern Frontier and Northpoint Forests into a clean-energy and agricultural powerhouse supplying the entire island.',
    celesteOutcome: 'Designs sustainable rural townships and timber pavilions with Phoenix Carter.',
    victorOutcome: 'Confined to shrinking urban dock operations.',
    islandLegacy: '100% food and clean-energy self-sufficiency.',
  },
  {
    id: 'ending_15_shadow_informant',
    endingNumber: 15,
    title: 'Ending 15 — The Ghost Ledger',
    archetype: 'Covert Operative',
    epilogueSummary: 'Phoenix Carter operates undercover inside Victor’s network on Inspector Adrian’s behalf, bringing down the syndicate from within at great personal risk.',
    celesteOutcome: 'Learns the truth only after the trial concludes; reunited after the danger passes.',
    victorOutcome: 'Arrested at Vice Bay Marina Pier.',
    islandLegacy: 'The largest organized crime dismantling in island history.',
  },
  {
    id: 'ending_16_open_horizon_explorer',
    endingNumber: 16,
    title: 'Ending 16 — Citizen of Every Mile',
    archetype: 'Master Explorer & Free Spirit',
    epilogueSummary: 'Having explored every road, mountain pass, sea lane, and skyway across all 10 zones, Phoenix Carter and Celeste Morgan live an adventurous life across land, sea, and air.',
    celesteOutcome: 'Travels the entire island with Phoenix Carter documenting its architecture and natural beauty.',
    victorOutcome: 'Left behind as a small chapter in a much larger island story.',
    islandLegacy: 'Inspires a generation of explorers across the 1,000 km² island.',
  },
];

/**
 * Deterministically calculates which of the 16 campaign endings the player currently qualifies for
 * based on their choices, legitimate net worth, relationship with Celeste Morgan, underworld loyalty, and community score.
 */
export function calculateCampaignEnding(metrics: CampaignDecisionMetrics): CampaignEndingDefinition {
  const {
    netWorthDollars,
    legitimateBusinessesOwned,
    celesteRelationshipScore,
    underworldLoyaltyScore,
    communityStandingScore,
    cooperatedWithInspectorAdrian,
  } = metrics;

  if (celesteRelationshipScore >= 75 && legitimateBusinessesOwned >= 3 && underworldLoyaltyScore <= 30 && netWorthDollars >= 150000) {
    return SIXTEEN_CAMPAIGN_ENDINGS[0]; // Ending 01: True Golden Ending
  }
  if (celesteRelationshipScore >= 70 && communityStandingScore >= 75 && underworldLoyaltyScore <= 35) {
    return SIXTEEN_CAMPAIGN_ENDINGS[1]; // Ending 02: Architects of a New Horizon
  }
  if (cooperatedWithInspectorAdrian && underworldLoyaltyScore <= 25 && celesteRelationshipScore >= 60) {
    return SIXTEEN_CAMPAIGN_ENDINGS[6]; // Ending 07: Clean Harbor Accord
  }
  if (underworldLoyaltyScore >= 75 && celesteRelationshipScore < 40) {
    return SIXTEEN_CAMPAIGN_ENDINGS[4]; // Ending 05: Crown of the Shadow Harbour
  }
  if (netWorthDollars >= 250000 && legitimateBusinessesOwned >= 4 && celesteRelationshipScore < 45) {
    return SIXTEEN_CAMPAIGN_ENDINGS[3]; // Ending 04: The Lonely Tower in Metrovale
  }
  if (underworldLoyaltyScore >= 50 && legitimateBusinessesOwned >= 2) {
    return SIXTEEN_CAMPAIGN_ENDINGS[5]; // Ending 06: Walking the Razor's Edge
  }
  if (cooperatedWithInspectorAdrian && underworldLoyaltyScore >= 45) {
    return SIXTEEN_CAMPAIGN_ENDINGS[14]; // Ending 15: The Ghost Ledger
  }
  if (communityStandingScore >= 70 && legitimateBusinessesOwned >= 1) {
    return SIXTEEN_CAMPAIGN_ENDINGS[8]; // Ending 09: Never Forgot Where He Started
  }
  if (celesteRelationshipScore >= 65 && underworldLoyaltyScore <= 40) {
    return SIXTEEN_CAMPAIGN_ENDINGS[2]; // Ending 03: Quiet Freedom Above Mirror Lake
  }
  if (legitimateBusinessesOwned >= 2 && netWorthDollars >= 80000) {
    return SIXTEEN_CAMPAIGN_ENDINGS[7]; // Ending 08: Wings & Sails Across the Frontier
  }
  if (celesteRelationshipScore >= 55 && underworldLoyaltyScore > 40) {
    return SIXTEEN_CAMPAIGN_ENDINGS[12]; // Ending 13: Redemption by the Water
  }
  if (underworldLoyaltyScore >= 65 && communityStandingScore < 35) {
    return SIXTEEN_CAMPAIGN_ENDINGS[10]; // Ending 11: Ashes on the Causeway
  }
  return SIXTEEN_CAMPAIGN_ENDINGS[15]; // Ending 16: Citizen of Every Mile
}
