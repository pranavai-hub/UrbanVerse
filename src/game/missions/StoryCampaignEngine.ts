import {
  ALL_1200_MISSIONS,
  CampaignEndingDefinition,
  SIXTEEN_CAMPAIGN_ENDINGS,
  TEN_STORY_CHAPTERS,
  WorldMissionRecord,
} from './MissionDatabase';

export type StoryCharacterId =
  | 'celeste'
  | 'victor'
  | 'daniel'
  | 'arjun'
  | 'maya'
  | 'richard'
  | 'adrian'
  | 'elena';

export type CampaignMissionCategory =
  | 'main_story'
  | 'side'
  | 'character'
  | 'business'
  | 'property'
  | 'exploration'
  | 'transportation'
  | 'random_event'
  | 'special';

export type CampaignMissionState =
  | 'locked'
  | 'available'
  | 'active'
  | 'completed'
  | 'failed';

export interface StoryCharacterProfile {
  id: StoryCharacterId;
  name: string;
  role: string;
  homeRegion: string;
  ambition: string;
  accentColor: string;
  initialScore: number;
  relationshipLabel: string;
}

export const STORY_CHARACTER_PROFILES: StoryCharacterProfile[] = [
  {
    id: 'celeste',
    name: 'Celeste Morgan',
    role: 'Architectural Designer & Urban Visionary',
    homeRegion: 'Vice Bay & Lakewood',
    ambition: 'Lead Solstice Design Studio and build sustainable civic architecture across the island.',
    accentColor: '#f472b6',
    initialScore: 55,
    relationshipLabel: 'Mutual Trust & Bond',
  },
  {
    id: 'victor',
    name: 'Victor Moretti',
    role: 'Harbour Logistics Broker & Syndicate Strategist',
    homeRegion: 'Vice Bay Coast & Port Royale',
    ambition: 'Control unmonitored maritime shipping lanes while staying ahead of taskforce scrutiny.',
    accentColor: '#f59e0b',
    initialScore: 25,
    relationshipLabel: 'Underworld Standing',
  },
  {
    id: 'daniel',
    name: 'Daniel',
    role: 'Metrovale Venture Strategist & Mentor',
    homeRegion: 'Metrovale City',
    ambition: 'Back principled founders who create lasting legitimate employment across Urbanverse.',
    accentColor: '#38bdf8',
    initialScore: 50,
    relationshipLabel: 'Mentorship & Equity Trust',
  },
  {
    id: 'arjun',
    name: 'Arjun',
    role: 'Master Motorsport Mechanic & Close Friend',
    homeRegion: 'Vice Bay & Sunridge',
    ambition: 'Grow his Apex tuning workshop into the island’s premier custom motorsport engineering bay.',
    accentColor: '#34d399',
    initialScore: 72,
    relationshipLabel: 'Brotherhood & Loyalty',
  },
  {
    id: 'maya',
    name: 'Maya',
    role: 'Cultural Curator & Celeste’s Best Friend',
    homeRegion: 'Dreamland Entertainment & Sunridge',
    ambition: 'Champion local artists and ensure Celeste’s independent voice thrives in Vice Bay.',
    accentColor: '#a78bfa',
    initialScore: 52,
    relationshipLabel: 'Friendship & Community',
  },
  {
    id: 'richard',
    name: 'Richard',
    role: 'Sterling Apex Holdings Corporate Rival',
    homeRegion: 'Metrovale Financial & Ironridge',
    ambition: 'Consolidate island real estate and port logistics under Sterling Apex Holdings.',
    accentColor: '#fb7185',
    initialScore: 20,
    relationshipLabel: 'Corporate Leverage',
  },
  {
    id: 'adrian',
    name: 'Inspector Adrian',
    role: 'Port Authority & Financial Crimes Investigator',
    homeRegion: 'Vice Bay Central & Metrovale',
    ambition: 'Dismantle port smuggling networks lawfully without harming honest working citizens.',
    accentColor: '#60a5fa',
    initialScore: 45,
    relationshipLabel: 'Lawful Cooperation',
  },
  {
    id: 'elena',
    name: 'Elena',
    role: 'Coastal Aviation & Maritime Charter Captain',
    homeRegion: 'Port Royale & Eastern Frontier',
    ambition: 'Connect every island settlement through clean, reliable air and sea transport.',
    accentColor: '#2dd4bf',
    initialScore: 58,
    relationshipLabel: 'Charter Partnership',
  },
];

export interface CelesteCareerMilestone {
  stage: number;
  title: string;
  project: string;
  summary: string;
  friendshipNote: string;
}

export const CELESTE_CAREER_MILESTONES: CelesteCareerMilestone[] = [
  {
    stage: 1,
    title: 'Junior Designer — Solstice Design Studio',
    project: 'Vice Bay Waterfront Pavilion Concept',
    summary: 'Celeste is balancing studio deadlines with evening waterfront sketches alongside Maya.',
    friendshipNote: 'Maya encourages Celeste to enter the Metrovale Civic Design Competition.',
  },
  {
    stage: 2,
    title: 'Lead Project Architect — Solstice Studio',
    project: 'Lakewood Causeway Heritage Gallery',
    summary: 'After pitching her own blueprint in Metrovale, Celeste wins her first solo municipal commission.',
    friendshipNote: 'Maya curates the opening exhibition at Riverview & Lakewood.',
  },
  {
    stage: 3,
    title: 'Independent Studio Partner',
    project: 'Zenith Lake & Mirror Lake Eco-Pavilion',
    summary: 'Celeste establishes her own architectural practice, turning down Richard’s restrictive buyout offer.',
    friendshipNote: 'Elena charters aerial survey flights for Celeste’s alpine site drawings.',
  },
  {
    stage: 4,
    title: 'Civic Renewal Director',
    project: 'Sunridge & Greenfield Sustainable Housing Trust',
    summary: 'Celeste leads island-wide green housing revitalization independent of syndicate pressure.',
    friendshipNote: 'Daniel’s civic foundation funds her public amphitheatre and transit plaza.',
  },
  {
    stage: 5,
    title: 'Chief Urban Architect of Urbanverse',
    project: 'Grand Vice Bay Civic Promenade',
    summary: 'Celebrated across all 17 settlements as the visionary who reshaped Urbanverse’s skyline.',
    friendshipNote: 'Maya, Elena, and Arjun celebrate her landmark dedication at Ocean Drive.',
  },
];

export interface CampaignObjectiveSpec {
  id: string;
  title: string;
  description: string;
  locationLabel: string;
  coordinates: { x: number; y: number; z: number };
  radius: number;
  requiresVehicle?: boolean;
  triggersDialogueNodeId?: string;
}

export interface CampaignDialogueChoice {
  id: string;
  label: string;
  consequenceSummary: string;
  nextNodeId?: string | null;
  relationshipDeltas?: Partial<Record<StoryCharacterId, number>>;
  reputationDelta?: number;
  cashDelta?: number;
  underworldDelta?: number;
  communityDelta?: number;
  setFlags?: Record<string, string>;
  unlocksBusinessOpportunity?: string;
  responseLine: string;
}

export interface CampaignDialogueNode {
  id: string;
  speakerId: StoryCharacterId | 'phoenix';
  speakerName: string;
  speakerRole: string;
  defaultLine: string;
  contextualVariants?: Array<{
    flagKey?: string;
    flagValue?: string;
    minRelationship?: { character: StoryCharacterId; score: number };
    maxRelationship?: { character: StoryCharacterId; score: number };
    line: string;
  }>;
  choices: CampaignDialogueChoice[];
}

export interface PlayableCampaignMission {
  id: string;
  title: string;
  chapterNumber: number; // 1..10 (0 for standalone side/event)
  category: CampaignMissionCategory;
  categoryLabel: string;
  regionLabel: string;
  description: string;
  cinematicIntro: {
    headline: string;
    subtitle: string;
    narration: string;
    audioCue: 'studio' | 'title';
  };
  requiredCharacters: string[];
  playableCharacter: 'Phoenix Carter' | 'Celeste Morgan' | 'Phoenix Carter & Celeste Morgan';
  startLocation: { label: string; x: number; z: number };
  objectives: CampaignObjectiveSpec[];
  dialogueNodes: CampaignDialogueNode[];
  completionCondition: string;
  rewards: {
    cash: number;
    reputation: number;
    celesteCareerStageUnlock?: number;
    unlocksChapter?: number;
    businessOpportunity?: string;
  };
  prerequisites: {
    requiredMissionIds?: string[];
    minChapter?: number;
    requiredFlag?: { key: string; value: string };
  };
  timedSeconds?: number;
  isHandcrafted: boolean;
}

export interface ActiveCampaignSession {
  missionId: string;
  status: 'intro_cinematic' | 'in_progress' | 'dialogue_choice' | 'completed' | 'failed';
  currentObjectiveIndex: number;
  completedObjectiveIds: string[];
  activeDialogueNodeId: string | null;
  lastDialogueResponse: { speaker: string; line: string } | null;
  selectedChoiceIds: string[];
  failReason: string | null;
  timeRemainingSec: number | null;
  attemptCount: number;
  rewardGranted: boolean;
  completionSummary: {
    cashAwarded: number;
    reputationAwarded: number;
    duplicateRewardPrevented: boolean;
    consequencesApplied: string[];
    unlockedChapterNumber: number | null;
  } | null;
}

export interface CampaignProgressState {
  unlockedChapter: number;
  completedCampaignMissionIds: string[];
  rewardedMissionIds: string[];
  failedMissionIds: string[];
  characterRelationships: Record<StoryCharacterId, number>;
  celesteCareerStage: number; // 1..5
  decisionFlags: Record<string, string>;
  unlockedBusinessOpportunities: string[];
  dialogueLog: Array<{
    missionId: string;
    speaker: string;
    choiceLabel: string;
    consequence: string;
    timeLabel: string;
  }>;
  activeSession: ActiveCampaignSession | null;
  pendingChapterTransition: number | null;
}

export function createInitialCharacterRelationships(): Record<StoryCharacterId, number> {
  const map = {} as Record<StoryCharacterId, number>;
  for (const p of STORY_CHARACTER_PROFILES) {
    map[p.id] = p.initialScore;
  }
  return map;
}

export function createInitialCampaignState(): CampaignProgressState {
  return {
    unlockedChapter: 1,
    completedCampaignMissionIds: [],
    rewardedMissionIds: [],
    failedMissionIds: [],
    characterRelationships: createInitialCharacterRelationships(),
    celesteCareerStage: 1,
    decisionFlags: {},
    unlockedBusinessOpportunities: [],
    dialogueLog: [],
    activeSession: null,
    pendingChapterTransition: null,
  };
}

// =============================================================================
// 33 HANDCRAFTED PLAYABLE MULTI-OBJECTIVE MISSIONS
// - Full 5-mission Chapter 1 ("A Stranger in Vice Bay")
// - 2 deep keystone story missions per chapter for Chapters 2–10 (18 missions)
// - 10 handcrafted missions across all 8 non-main categories
// =============================================================================
export const PLAYABLE_STORY_MISSIONS: PlayableCampaignMission[] = [
  // ================= CHAPTER 1: A STRANGER IN VICE BAY (5 FULL MISSIONS) =================
  {
    id: 'ch01_m01_stranger_in_vice_bay',
    title: 'Ch 1.1 — Arrival at Ocean Drive & Sunridge Room',
    chapterNumber: 1,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 1',
    regionLabel: 'Vice Bay City & Sunridge Hills',
    description:
      'Phoenix Carter arrives in Vice Bay with limited savings and a modest rented room. Check into Veridian/Sunridge housing, meet Arjun at Apex Auto Bay, and decide how to earn your first real paycheck.',
    cinematicIntro: {
      headline: 'CHAPTER 1 · A STRANGER IN VICE BAY',
      subtitle: 'Ocean Drive Promenade · Limited Funds, Unlimited Horizon',
      narration:
        'A duffel bag, a modest room key, and one trusted contact on the island. Phoenix Carter steps onto Ocean Drive determined to build a life on his own terms.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Arjun'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Ocean Drive Ferry Plaza, Vice Bay', x: 0, z: 14 },
    objectives: [
      {
        id: 'obj_ch01_m01_1',
        title: 'Inspect your starter residence check-in desk',
        description: 'Walk west from Ocean Drive to Veridian Lofts lobby to confirm your starter accommodation ledger.',
        locationLabel: 'Veridian Lofts Lobby, Vice Bay',
        coordinates: { x: -34, y: 0, z: -18 },
        radius: 9,
      },
      {
        id: 'obj_ch01_m01_2',
        title: 'Meet Arjun at Apex Auto Tuning Bay',
        description: 'Cross Ocean Drive to the Apex Luxury Showroom garage to reunite with your mechanic friend Arjun.',
        locationLabel: 'Apex Auto Showroom, Vice Bay',
        coordinates: { x: 18, y: 0, z: -20 },
        radius: 10,
        triggersDialogueNodeId: 'dlg_ch01_m01_arjun',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch01_m01_arjun',
        speakerId: 'arjun',
        speakerName: 'Arjun',
        speakerRole: 'Master Mechanic & Friend',
        defaultLine:
          'Phoenix! Good to see you made the crossing. Rent in Vice Bay climbs fast, so I lined up two options: an honest Coral Galleria delivery shift, or a late-night dock run a port broker dropped at my bay.',
        choices: [
          {
            id: 'ch01_m01_honest_shift',
            label: 'Take the honest Coral Galleria dispatch shift',
            consequenceSummary: '+8 Arjun Trust, +6 Community, +$1,200 clean wage, sets Principled Start flag',
            relationshipDeltas: { arjun: 8, adrian: 4 },
            reputationDelta: 40,
            cashDelta: 1200,
            underworldDelta: -4,
            communityDelta: 6,
            setFlags: { ch01_opening_path: 'honest_work' },
            unlocksBusinessOpportunity: 'Vice Bay Courier Preferred Vendor',
            responseLine:
              'Smart move, Phoenix. Build a clean name first—Elena at Marina Pier always pays reliable drivers.',
          },
          {
            id: 'ch01_m01_dock_run',
            label: 'Ask about the high-paying port broker run',
            consequenceSummary: '+6 Victor Standing, +$2,400 fast cash, -3 Arjun Trust, sets Dock Curiosity flag',
            relationshipDeltas: { victor: 8, arjun: -3 },
            reputationDelta: 25,
            cashDelta: 2400,
            underworldDelta: 6,
            communityDelta: -2,
            setFlags: { ch01_opening_path: 'dock_broker' },
            responseLine:
              'Just keep your eyes open down at Harbour Exchange. Victor Moretti’s favors always come with strings.',
          },
        ],
      },
    ],
    completionCondition: 'Check into starter residence and choose Phoenix’s first career step with Arjun.',
    rewards: { cash: 1800, reputation: 75 },
    prerequisites: { minChapter: 1 },
    isHandcrafted: true,
  },
  {
    id: 'ch01_m02_first_shift_ocean_drive',
    title: 'Ch 1.2 — First Shift Along Ocean Drive',
    chapterNumber: 1,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 1',
    regionLabel: 'Vice Bay Central & Coast',
    description:
      'Complete a commercial supply delivery from Coral Galleria to Vice Bay Marina Pier, where charter captain Elena evaluates Phoenix for island-wide transport contracts.',
    cinematicIntro: {
      headline: 'FIRST SHIFT · OCEAN DRIVE',
      subtitle: 'Coral Galleria → Vice Bay Marina Pier',
      narration:
        'Before dawn traffic peaks along Ocean Drive, Phoenix takes his first paid route across Vice Bay’s retail and coastal waterfront.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Elena'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Coral Galleria Mall, Vice Bay', x: -36, z: 20 },
    objectives: [
      {
        id: 'obj_ch01_m02_1',
        title: 'Collect cargo manifest at Coral Galleria',
        description: 'Pick up the café and marine provisioning crates at Coral Galleria Mall.',
        locationLabel: 'Coral Galleria Mall',
        coordinates: { x: -36, y: 0, z: 20 },
        radius: 10,
      },
      {
        id: 'obj_ch01_m02_2',
        title: 'Deliver provisions to Elena at Marina Pier',
        description: 'Drive or sprint east to the Marina Pier overlook to hand off the manifest to Captain Elena.',
        locationLabel: 'Vice Bay Marina Pier',
        coordinates: { x: 64, y: 0, z: 0 },
        radius: 11,
        triggersDialogueNodeId: 'dlg_ch01_m02_elena',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch01_m02_elena',
        speakerId: 'elena',
        speakerName: 'Elena',
        speakerRole: 'Coastal Aviation & Maritime Captain',
        defaultLine:
          'Right on schedule—rare for a newcomer. I run charters between Vice Bay, Port Royale, and the Eastern Frontier.',
        contextualVariants: [
          {
            flagKey: 'ch01_opening_path',
            flagValue: 'honest_work',
            line: 'Arjun radioed ahead that you turned down quick dock money for an honest shift. That kind of reliability earns a standing charter pass with my crew.',
          },
          {
            flagKey: 'ch01_opening_path',
            flagValue: 'dock_broker',
            line: 'I heard you were asking around the south docks already. Clean runs pay slower at first, Phoenix, but you keep your license and your sleep.',
          },
        ],
        choices: [
          {
            id: 'ch01_m02_partner_elena',
            label: 'Commit to Elena’s clean regional freight roster',
            consequenceSummary: '+10 Elena Trust, +5 Community, unlocks Port Royale Charter Route',
            relationshipDeltas: { elena: 10, daniel: 4 },
            reputationDelta: 55,
            cashDelta: 900,
            underworldDelta: -3,
            communityDelta: 5,
            setFlags: { elena_charter_ally: 'yes' },
            unlocksBusinessOpportunity: 'Elena Coastal Freight Partnership',
            responseLine:
              'Deal. Whenever you are ready to ship freight to Port Royale or Eastern Frontier, my deck is open.',
          },
          {
            id: 'ch01_m02_independent_driver',
            label: 'Stay freelance and keep your schedule flexible',
            consequenceSummary: '+4 Elena Trust, +$1,400 immediate courier fee',
            relationshipDeltas: { elena: 4 },
            reputationDelta: 35,
            cashDelta: 1400,
            setFlags: { elena_charter_ally: 'freelance' },
            responseLine:
              'Fair enough—everybody finds their own heading on this island. Radio me if you change your mind.',
          },
        ],
      },
    ],
    completionCondition: 'Collect supplies at Coral Galleria and complete delivery to Captain Elena at Marina Pier.',
    rewards: { cash: 2200, reputation: 90 },
    prerequisites: { requiredMissionIds: ['ch01_m01_stranger_in_vice_bay'], minChapter: 1 },
    isHandcrafted: true,
  },
  {
    id: 'ch01_m03_harbour_favor',
    title: 'Ch 1.3 — Harbour Dusk Dispatch',
    chapterNumber: 1,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 1',
    regionLabel: 'Vice Bay Harbour Exchange',
    description:
      'A high-paying evening contract at Harbour Exchange introduces Phoenix to Victor Moretti’s representatives. Decide how to handle an unverified customs crate.',
    cinematicIntro: {
      headline: 'HARBOUR DUSK DISPATCH',
      subtitle: 'Harbour Exchange · The Edge of the Underworld',
      narration:
        'As amber harbor lamps flicker on across Vice Bay South, Phoenix discovers how quickly money and compromise intersect near the piers.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Victor Moretti'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Harbour Exchange Plaza, Vice Bay', x: -16, z: 60 },
    objectives: [
      {
        id: 'obj_ch01_m03_1',
        title: 'Report to Harbour Exchange South Dock',
        description: 'Travel south along Ocean Drive to Harbour Exchange to inspect the evening dispatch.',
        locationLabel: 'Harbour Exchange, Vice Bay',
        coordinates: { x: -16, y: 0, z: 60 },
        radius: 10,
      },
      {
        id: 'obj_ch01_m03_2',
        title: 'Meet Victor Moretti’s broker near Solstice Pier',
        description: 'Cross to the Solstice waterfront promenade where Victor Moretti awaits your answer.',
        locationLabel: 'Solstice Waterfront, Vice Bay',
        coordinates: { x: 16, y: 0, z: 60 },
        radius: 10,
        triggersDialogueNodeId: 'dlg_ch01_m03_victor',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch01_m03_victor',
        speakerId: 'victor',
        speakerName: 'Victor Moretti',
        speakerRole: 'Harbour Broker & Syndicate Strategist',
        defaultLine:
          'You must be Phoenix Carter. Vice Bay rewards people who solve problems quietly. Deliver my sealed manifest north without customs delays, and I will double your bank account tonight.',
        contextualVariants: [
          {
            flagKey: 'ch01_opening_path',
            flagValue: 'dock_broker',
            line: 'Word travels fast—you already showed initiative at Arjun’s bay. Take my sealed contract tonight and you will skip five years of scraping by.',
          },
        ],
        choices: [
          {
            id: 'ch01_m03_refuse_victor',
            label: 'Decline the off-the-books run and insist on legal manifests',
            consequenceSummary: '+8 Inspector Adrian Trust, -6 Victor Standing, +5 Community',
            relationshipDeltas: { adrian: 8, victor: -6, arjun: 5 },
            reputationDelta: 65,
            cashDelta: 1000,
            underworldDelta: -8,
            communityDelta: 5,
            setFlags: { ch01_victor_offer: 'refused' },
            responseLine:
              'Principled. Let us see how long principles pay Vice Bay rent, Phoenix. My door stays open when reality hits.',
          },
          {
            id: 'ch01_m03_accept_victor',
            label: 'Accept Victor’s courier retainer for fast startup capital',
            consequenceSummary: '+12 Victor Standing, +$4,500 cash, -6 Adrian Trust, sets Victor Retainer flag',
            relationshipDeltas: { victor: 12, adrian: -6 },
            reputationDelta: 30,
            cashDelta: 4500,
            underworldDelta: 12,
            communityDelta: -4,
            setFlags: { ch01_victor_offer: 'accepted' },
            responseLine:
              'Wise choice. Consider this an advance—we have bigger plans for Port Royale and Ironridge.',
          },
        ],
      },
    ],
    completionCondition: 'Inspect the Harbour Exchange dispatch and respond to Victor Moretti’s offer.',
    rewards: { cash: 2500, reputation: 110 },
    prerequisites: { requiredMissionIds: ['ch01_m02_first_shift_ocean_drive'], minChapter: 1 },
    isHandcrafted: true,
  },
  {
    id: 'ch01_m04_marina_crossroads',
    title: 'Ch 1.4 — Questions at Central Bank Plaza',
    chapterNumber: 1,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 1',
    regionLabel: 'Vice Bay Financial District',
    description:
      'Inspector Adrian flags Phoenix after noticing Victor Moretti’s dock activity. Navigate the conversation carefully to shape your early standing with the Port Taskforce.',
    cinematicIntro: {
      headline: 'TASKFORCE SCRUTINY',
      subtitle: 'Urbanverse National Bank & Aethelgard Plaza',
      narration:
        'Nothing stays unseen in Vice Bay for long. Inspector Adrian of the Financial Crimes Taskforce wants to know where Phoenix Carter stands.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Inspector Adrian'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Aethelgard Plaza, Vice Bay', x: -16, z: -20 },
    objectives: [
      {
        id: 'obj_ch01_m04_1',
        title: 'Deposit earnings at Urbanverse National Bank Plaza',
        description: 'Visit the Financial Plaza outside Aethelgard Tower to verify your commercial account.',
        locationLabel: 'Aethelgard Financial Plaza',
        coordinates: { x: -16, y: 0, z: -20 },
        radius: 10,
      },
      {
        id: 'obj_ch01_m04_2',
        title: 'Speak with Inspector Adrian at Bayview Park',
        description: 'Meet Inspector Adrian at Bayview Sunset Park along the waterfront.',
        locationLabel: 'Bayview Sunset Park',
        coordinates: { x: 15, y: 0, z: 18 },
        radius: 11,
        triggersDialogueNodeId: 'dlg_ch01_m04_adrian',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch01_m04_adrian',
        speakerId: 'adrian',
        speakerName: 'Inspector Adrian',
        speakerRole: 'Port Authority & Financial Crimes Investigator',
        defaultLine:
          'Phoenix Carter. I know you just arrived on the island, and I know Victor Moretti makes a habit of recruiting ambitious newcomers.',
        contextualVariants: [
          {
            flagKey: 'ch01_victor_offer',
            flagValue: 'accepted',
            line: 'Our harbor cameras caught you taking a sealed retainer from Victor Moretti last night. You are not under arrest—yet—but this is your chance to decide which side of the law you belong on.',
          },
          {
            flagKey: 'ch01_victor_offer',
            flagValue: 'refused',
            line: 'My harbor observers noted you walked away from Victor Moretti’s off-the-books offer. It takes spine to say no to fast cash in Vice Bay.',
          },
        ],
        choices: [
          {
            id: 'ch01_m04_cooperate_adrian',
            label: 'Share what you saw at Harbour Exchange honestly',
            consequenceSummary: '+12 Adrian Trust, +5 Community, -5 Victor Standing, sets Taskforce Contact flag',
            relationshipDeltas: { adrian: 12, victor: -5 },
            reputationDelta: 75,
            cashDelta: 1500,
            underworldDelta: -8,
            communityDelta: 5,
            setFlags: { adrian_early_trust: 'cooperated' },
            responseLine:
              'Thank you, Phoenix. Keep your books clean—if Moretti pressures you again, you have my direct line.',
          },
          {
            id: 'ch01_m04_stay_guarded',
            label: 'Keep your distance and handle your own affairs privately',
            consequenceSummary: '+4 Victor Standing, -4 Adrian Trust, keeps underworld options open',
            relationshipDeltas: { victor: 4, adrian: -4 },
            reputationDelta: 40,
            cashDelta: 1200,
            underworldDelta: 5,
            setFlags: { adrian_early_trust: 'guarded' },
            responseLine:
              'Every newcomer thinks they can outmaneuver Moretti solo. Just do not let him pull your friends under.',
          },
        ],
      },
    ],
    completionCondition: 'Verify your bank standing and conclude your first meeting with Inspector Adrian.',
    rewards: { cash: 2600, reputation: 120 },
    prerequisites: { requiredMissionIds: ['ch01_m03_harbour_favor'], minChapter: 1 },
    isHandcrafted: true,
  },
  {
    id: 'ch01_m05_vice_bay_footing',
    title: 'Ch 1.5 — A Foothold in Vice Bay (Chapter 1 Finale)',
    chapterNumber: 1,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 1 Finale',
    regionLabel: 'Vice Bay City',
    description:
      'Regroup with Arjun and Elena at the Vice Bay North Causeway overlooking Metrovale, reflect on your first week in the city, and unlock Chapter 2: Working for the Wrong People.',
    cinematicIntro: {
      headline: 'CHAPTER 1 FINALE · A FOOTHOLD IN VICE BAY',
      subtitle: 'North Causeway Outlook · Toward the Wider Island',
      narration:
        'Phoenix Carter is no longer an invisible stranger. With first earnings secured and new allies watching closely, the road north toward Port Royale and Metrovale opens.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Arjun', 'Elena'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Central Ocean Drive, Vice Bay', x: 0, z: 0 },
    objectives: [
      {
        id: 'obj_ch01_m05_1',
        title: 'Drive or sprint to the I-95 North Causeway Outlook',
        description: 'Travel north along Ocean Drive to the bridge outlook linking Vice Bay to the northern island.',
        locationLabel: 'I-95 North Causeway Outlook',
        coordinates: { x: 0, y: 0, z: -68 },
        radius: 11,
        triggersDialogueNodeId: 'dlg_ch01_m05_finale',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch01_m05_finale',
        speakerId: 'arjun',
        speakerName: 'Arjun',
        speakerRole: 'Master Mechanic & Friend',
        defaultLine:
          'Look at that skyline, Phoenix. One week ago you stepped off the ferry with barely enough for rent. Now Port Royale and Metrovale both know your name.',
        contextualVariants: [
          {
            flagKey: 'ch01_victor_offer',
            flagValue: 'accepted',
            line: 'You made serious money fast, brother—just remember Victor Moretti is already calling in favors for Port Royale. Whatever comes next in Chapter 2, I have your back.',
          },
        ],
        choices: [
          {
            id: 'ch01_m05_promise_clean',
            label: 'Vow to build a legitimate empire without losing yourself',
            consequenceSummary: '+8 Arjun Trust, +6 Elena Trust, unlocks Chapter 2',
            relationshipDeltas: { arjun: 8, elena: 6, daniel: 5 },
            reputationDelta: 100,
            cashDelta: 2000,
            communityDelta: 6,
            setFlags: { ch01_vow: 'legitimate_builder' },
            responseLine:
              'That is the Phoenix I know. Let us see what Port Royale and Metrovale throw at us next.',
          },
          {
            id: 'ch01_m05_promise_power',
            label: 'Vow to outplay every broker and tycoon on the island',
            consequenceSummary: '+6 Victor Standing, +5 Richard Rivalry, +$3,000 bonus, unlocks Chapter 2',
            relationshipDeltas: { victor: 6, richard: 5, arjun: 3 },
            reputationDelta: 90,
            cashDelta: 3000,
            underworldDelta: 4,
            setFlags: { ch01_vow: 'ambitious_climber' },
            responseLine:
              'Bold ambition—just make sure you keep the people who care about you close when the stakes climb.',
          },
        ],
      },
    ],
    completionCondition: 'Reach the North Causeway Outlook and complete Chapter 1 to unlock Chapter 2.',
    rewards: { cash: 4000, reputation: 180, unlocksChapter: 2 },
    prerequisites: { requiredMissionIds: ['ch01_m04_marina_crossroads'], minChapter: 1 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 2: WORKING FOR THE WRONG PEOPLE =================
  {
    id: 'ch02_m01_moretti_ledger',
    title: 'Ch 2.1 — Sealed Manifests at Port Royale',
    chapterNumber: 2,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 2',
    regionLabel: 'Vice Bay Coast & Port Royale Harbor',
    description:
      'Victor Moretti escalates his harbor operations down to Port Royale’s deep-water container berths. Travel to Port Royale Harbor and decide whether to protect dockworkers or maximize Victor’s cut.',
    cinematicIntro: {
      headline: 'CHAPTER 2 · WORKING FOR THE WRONG PEOPLE',
      subtitle: 'Port Royale Deep-Water Harbor · High Stakes on the Docks',
      narration:
        'Big contracts bring bigger shadows. At Port Royale Harbor, Phoenix confronts the true reach of Victor Moretti’s maritime brokerage.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Victor Moretti', 'Arjun'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Port Royale Harbor Causeway', x: -100, z: 7400 },
    objectives: [
      {
        id: 'obj_ch02_m01_1',
        title: 'Travel to Port Royale Harbor Container Pier',
        description: 'Follow the southern coastal highway or harbor transit to Port Royale Harbor.',
        locationLabel: 'Port Royale Harbor',
        coordinates: { x: -100, y: 0, z: 7400 },
        radius: 120,
        triggersDialogueNodeId: 'dlg_ch02_m01_victor',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch02_m01_victor',
        speakerId: 'victor',
        speakerName: 'Victor Moretti',
        speakerRole: 'Harbour Broker',
        defaultLine:
          'Port Royale moves half the cargo on this island. Reroute Container Row 7 past the safety audit and we split twelve grand tonight.',
        choices: [
          {
            id: 'ch02_m01_protect_dockworkers',
            label: 'Refuse unsafe shortcuts and log the cargo properly',
            consequenceSummary: '+8 Community, +8 Adrian Trust, -6 Victor Standing',
            relationshipDeltas: { adrian: 8, arjun: 6, victor: -6 },
            reputationDelta: 90,
            cashDelta: 2800,
            underworldDelta: -8,
            communityDelta: 8,
            setFlags: { ch02_port_choice: 'safe_compliance' },
            responseLine: 'You cost us time, Phoenix—but you kept the port authority off our backs. For now.',
          },
          {
            id: 'ch02_m01_execute_reroute',
            label: 'Execute Victor’s express harbor reroute',
            consequenceSummary: '+12 Victor Standing, +$7,500 payout, -8 Adrian Trust',
            relationshipDeltas: { victor: 12, adrian: -8 },
            reputationDelta: 60,
            cashDelta: 7500,
            underworldDelta: 12,
            communityDelta: -5,
            setFlags: { ch02_port_choice: 'victor_reroute' },
            responseLine: 'Clean execution. You are starting to think like an operator, Phoenix.',
          },
        ],
      },
    ],
    completionCondition: 'Reach Port Royale Harbor and resolve the Container Row 7 manifest decision.',
    rewards: { cash: 4500, reputation: 150 },
    prerequisites: { minChapter: 2 },
    isHandcrafted: true,
  },
  {
    id: 'ch02_m02_ironridge_freight',
    title: 'Ch 2.2 — Ironridge Freight Crossroads',
    chapterNumber: 2,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 2 Finale',
    regionLabel: 'Ironridge Industrial Zone',
    description:
      'At the Ironridge Industrial rail yards, Arjun warns Phoenix that Victor’s syndicate is drawing unwanted attention from corporate rival Richard. Complete the yard audit and unlock Chapter 3.',
    cinematicIntro: {
      headline: 'IRONRIDGE FREIGHT CROSSROADS',
      subtitle: 'Ironridge Industrial Zone · Warnings in Steel & Steam',
      narration:
        'Between heavy freight trains and steel foundries, Phoenix sees the true price of working for the wrong people—and prepares for an unexpected meeting back in Vice Bay.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Arjun', 'Victor Moretti'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Ironridge Industrial Zone', x: -1100, z: -3300 },
    objectives: [
      {
        id: 'obj_ch02_m02_1',
        title: 'Inspect Ironridge Freight Rail Terminal',
        description: 'Travel north from Vice Bay to the Ironridge Industrial Zone freight depot.',
        locationLabel: 'Ironridge Industrial Zone',
        coordinates: { x: -1100, y: 0, z: -3300 },
        radius: 140,
        triggersDialogueNodeId: 'dlg_ch02_m02_arjun',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch02_m02_arjun',
        speakerId: 'arjun',
        speakerName: 'Arjun',
        speakerRole: 'Master Mechanic & Friend',
        defaultLine:
          'Phoenix, Richard’s corporate agents were photographing trucks leaving Victor’s warehouse. Get out of these dock errands before they trap you—I have a blueprint delivery back at Solstice Design Studio that pays clean.',
        choices: [
          {
            id: 'ch02_m02_heed_arjun',
            label: 'Take Arjun’s blueprint delivery to Solstice Design Studio',
            consequenceSummary: '+10 Arjun Trust, +5 Celeste First Impression, unlocks Chapter 3',
            relationshipDeltas: { arjun: 10, celeste: 5 },
            reputationDelta: 100,
            cashDelta: 3200,
            underworldDelta: -5,
            setFlags: { ch02_exit_stance: 'seeking_clean_start' },
            responseLine: 'Good call. Drop those architectural tubes off tomorrow—you might actually enjoy meeting the studio team.',
          },
          {
            id: 'ch02_m02_keep_both_doors',
            label: 'Take the studio job while keeping Victor’s payout line open',
            consequenceSummary: '+6 Victor Standing, +$4,800 cash, unlocks Chapter 3',
            relationshipDeltas: { victor: 6, arjun: 2 },
            reputationDelta: 80,
            cashDelta: 4800,
            underworldDelta: 5,
            setFlags: { ch02_exit_stance: 'hedging_bets' },
            responseLine: 'Walking two roads gets exhausting fast, Phoenix. Just be honest when it matters.',
          },
        ],
      },
    ],
    completionCondition: 'Complete the Ironridge rail yard briefing with Arjun to unlock Chapter 3.',
    rewards: { cash: 5000, reputation: 190, unlocksChapter: 3 },
    prerequisites: { requiredMissionIds: ['ch02_m01_moretti_ledger'], minChapter: 2 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 3: MEETING CELESTE =================
  {
    id: 'ch03_m01_solstice_blueprints',
    title: 'Ch 3.1 — Blueprints at Solstice Design Studio',
    chapterNumber: 3,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 3',
    regionLabel: 'Vice Bay City',
    description:
      'Delivering architectural models to Solstice Design Studio introduces Phoenix Carter to Celeste Morgan and her close friend Maya. Support Celeste’s independent civic design pitch.',
    cinematicIntro: {
      headline: 'CHAPTER 3 · MEETING CELESTE',
      subtitle: 'Solstice Design Studio · Vice Bay Waterfront',
      narration:
        'A routine blueprint delivery turns into a conversation that shifts Phoenix Carter’s entire outlook on Vice Bay.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Maya'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Solstice Design Studio, Vice Bay', x: 16, z: 60 },
    objectives: [
      {
        id: 'obj_ch03_m01_1',
        title: 'Deliver architectural blueprints to Celeste Morgan',
        description: 'Meet Celeste Morgan and Maya at Solstice Waterfront Studio in Vice Bay.',
        locationLabel: 'Solstice Waterfront, Vice Bay',
        coordinates: { x: 16, y: 0, z: 60 },
        radius: 12,
        triggersDialogueNodeId: 'dlg_ch03_m01_celeste',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch03_m01_celeste',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Architectural Designer',
        defaultLine:
          'You saved my presentation—these scaled models were supposed to reach Metrovale before noon. I am Celeste Morgan, and this is Maya. Tell me honestly: what do you see when you look at Vice Bay?',
        choices: [
          {
            id: 'ch03_m01_support_vision',
            label: '“A city that deserves honest builders, not just fast money.”',
            consequenceSummary: '+12 Celeste Trust, +8 Maya Trust, advances Celeste’s career arc',
            relationshipDeltas: { celeste: 12, maya: 8 },
            reputationDelta: 95,
            cashDelta: 2400,
            communityDelta: 6,
            setFlags: { celeste_first_impression: 'inspired_partner' },
            responseLine:
              'That is exactly why I am pitching the Lakewood Waterfront Pavilion—spaces built for real citizens. Would you drive me up to Zenith Lake Overlook after my studio review?',
          },
          {
            id: 'ch03_m01_pragmatic_ambition',
            label: '“A place where ambition wins—if you learn the rules quickly.”',
            consequenceSummary: '+6 Celeste Trust, +4 Daniel Trust, +$2,800 courier bonus',
            relationshipDeltas: { celeste: 6, daniel: 4 },
            reputationDelta: 75,
            cashDelta: 2800,
            setFlags: { celeste_first_impression: 'driven_pragmatist' },
            responseLine:
              'Honest answer. Ambition is good, Phoenix—just make sure what you build is something you are proud to put your name on.',
          },
        ],
      },
    ],
    completionCondition: 'Deliver the blueprints and meet Celeste Morgan and Maya.',
    rewards: { cash: 3600, reputation: 150, celesteCareerStageUnlock: 2 },
    prerequisites: { minChapter: 3 },
    isHandcrafted: true,
  },
  {
    id: 'ch03_m02_zenith_overlook',
    title: 'Ch 3.2 — Horizon Sketching at Zenith Lake',
    chapterNumber: 3,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 3 Finale',
    regionLabel: 'Zenith Lake',
    description:
      'Drive Celeste Morgan to Zenith Lake to survey her independent waterfront pavilion site and unlock Chapter 4: Money, Power and Consequences.',
    cinematicIntro: {
      headline: 'HORIZON OVER ZENITH LAKE',
      subtitle: 'Central Highland Reservoir · Shared Ambitions',
      narration:
        'High above the urban bustle, Celeste shares her independent architectural ambitions while Phoenix reflects on the kind of future he wants to build.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Zenith Lake Overlook', x: -10400, z: -5350 },
    objectives: [
      {
        id: 'obj_ch03_m02_1',
        title: 'Escort Celeste Morgan to Zenith Lake Overlook',
        description: 'Travel to the highland basin at Zenith Lake for Celeste’s independent architectural site survey.',
        locationLabel: 'Zenith Lake',
        coordinates: { x: -10400, y: 0, z: -5350 },
        radius: 160,
        triggersDialogueNodeId: 'dlg_ch03_m02_celeste',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch03_m02_celeste',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Lead Project Architect',
        defaultLine:
          'This shoreline is where I want to build the Civic Heritage Pavilion. Daniel from Metrovale offered to introduce ethical investors—will you come to the Metrovale briefing with me?',
        choices: [
          {
            id: 'ch03_m02_stand_with_celeste',
            label: 'Promise to back her vision and meet Daniel in Metrovale',
            consequenceSummary: '+10 Celeste Trust, +8 Daniel Trust, unlocks Chapter 4',
            relationshipDeltas: { celeste: 10, daniel: 8 },
            reputationDelta: 120,
            cashDelta: 3000,
            communityDelta: 6,
            setFlags: { ch03_celeste_pact: 'metrovale_allies' },
            responseLine: 'Thank you, Phoenix. Having someone who genuinely respects my work means everything.',
          },
          {
            id: 'ch03_m02_focus_own_venture',
            label: 'Cheer her on while negotiating your own separate Metrovale deal',
            consequenceSummary: '+5 Celeste Trust, +6 Daniel Trust, +$4,200, unlocks Chapter 4',
            relationshipDeltas: { celeste: 5, daniel: 6 },
            reputationDelta: 100,
            cashDelta: 4200,
            setFlags: { ch03_celeste_pact: 'parallel_careers' },
            responseLine: 'Independent paths can still walk side by side—I respect that honesty.',
          },
        ],
      },
    ],
    completionCondition: 'Complete Celeste Morgan’s site survey at Zenith Lake to unlock Chapter 4.',
    rewards: { cash: 4800, reputation: 200, unlocksChapter: 4 },
    prerequisites: { requiredMissionIds: ['ch03_m01_solstice_blueprints'], minChapter: 3 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 4: MONEY, POWER AND CONSEQUENCES =================
  {
    id: 'ch04_m01_metrovale_briefing',
    title: 'Ch 4.1 — Daniel’s Venture Briefing & Richard’s Bid',
    chapterNumber: 4,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 4',
    regionLabel: 'Metrovale City',
    description:
      'In Metrovale’s financial core, mentor Daniel offers Phoenix legitimate commercial equity while corporate rival Richard Sterling attempts an aggressive buyout of local workshops.',
    cinematicIntro: {
      headline: 'CHAPTER 4 · MONEY, POWER AND CONSEQUENCES',
      subtitle: 'Metrovale Financial Core · Boardrooms & Rivalries',
      narration:
        'Capital moves mountains in Metrovale—but Richard Sterling’s aggressive conglomerates test whether Phoenix values equity or dominance.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Daniel', 'Richard'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Metrovale City Financial Core', x: -2400, z: -5400 },
    objectives: [
      {
        id: 'obj_ch04_m01_1',
        title: 'Attend Daniel’s Venture Briefing in Metrovale City',
        description: 'Travel to Metrovale City to meet venture strategist Daniel and face Richard’s competing offer.',
        locationLabel: 'Metrovale City',
        coordinates: { x: -2400, y: 0, z: -5400 },
        radius: 160,
        triggersDialogueNodeId: 'dlg_ch04_m01_daniel',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch04_m01_daniel',
        speakerId: 'daniel',
        speakerName: 'Daniel',
        speakerRole: 'Metrovale Venture Mentor',
        defaultLine:
          'Richard wants to buy out independent garages and boutiques across Sunridge. Join my legitimate syndicate and we fund local owners together—or take Richard’s quick cash buyout.',
        choices: [
          {
            id: 'ch04_m01_back_daniel',
            label: 'Partner with Daniel to fund independent island businesses',
            consequenceSummary: '+12 Daniel Trust, +8 Community, -6 Richard Leverage, unlocks Metrovale Equity Fund',
            relationshipDeltas: { daniel: 12, arjun: 6, richard: -6 },
            reputationDelta: 130,
            cashDelta: 5000,
            communityDelta: 8,
            setFlags: { ch04_corporate_stance: 'daniel_mentor' },
            unlocksBusinessOpportunity: 'Metrovale Clean Equity Syndicate',
            responseLine: 'Now we are building something Richard can never buy out. Welcome to Metrovale, Phoenix.',
          },
          {
            id: 'ch04_m01_deal_with_richard',
            label: 'Accept Richard Sterling’s consulting fee and commercial alliance',
            consequenceSummary: '+14 Richard Leverage, +$11,000 fee, -8 Daniel Trust, -4 Celeste Trust',
            relationshipDeltas: { richard: 14, daniel: -8, celeste: -4 },
            reputationDelta: 90,
            cashDelta: 11000,
            communityDelta: -4,
            setFlags: { ch04_corporate_stance: 'richard_alliance' },
            responseLine: 'Daniel calls it compromise; I call it scale. You made the profitable call, Carter.',
          },
        ],
      },
    ],
    completionCondition: 'Complete the Metrovale investment briefing with Daniel and Richard.',
    rewards: { cash: 6500, reputation: 210 },
    prerequisites: { minChapter: 4 },
    isHandcrafted: true,
  },
  {
    id: 'ch04_m02_adrian_warning',
    title: 'Ch 4.2 — Inspector Adrian’s Taskforce Warning',
    chapterNumber: 4,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 4 Finale',
    regionLabel: 'Vice Bay City',
    description:
      'Inspector Adrian reveals that Victor Moretti’s dock ledger is under formal investigation, forcing Phoenix to weigh loyalty, safety, and honesty before Chapter 5.',
    cinematicIntro: {
      headline: 'THE WEIGHT OF A DOUBLE SCHEDULE',
      subtitle: 'Vice Bay Central · Law vs Shadow',
      narration:
        'As Phoenix’s profile rises across Metrovale, Inspector Adrian delivers an unmistakable warning about Victor Moretti’s collapsing cover.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Inspector Adrian', 'Victor Moretti'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Vice Bay Central Plaza', x: 0, z: 0 },
    objectives: [
      {
        id: 'obj_ch04_m02_1',
        title: 'Meet Inspector Adrian at Vice Bay Central Plaza',
        description: 'Return to Vice Bay Central to hear Inspector Adrian’s taskforce briefing.',
        locationLabel: 'Vice Bay Central',
        coordinates: { x: 0, y: 0, z: 0 },
        radius: 15,
        triggersDialogueNodeId: 'dlg_ch04_m02_adrian',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch04_m02_adrian',
        speakerId: 'adrian',
        speakerName: 'Inspector Adrian',
        speakerRole: 'Taskforce Investigator',
        defaultLine:
          'We have a subpoena coming down on Harbour Exchange. If you are still carrying water for Moretti, step clear now—for your sake and Celeste’s.',
        contextualVariants: [
          {
            flagKey: 'adrian_early_trust',
            flagValue: 'cooperated',
            line: 'Because you were straight with me in Chapter 1, I am giving you advance notice: Moretti’s Port Royale brokers are about to face federal indictments.',
          },
        ],
        choices: [
          {
            id: 'ch04_m02_pledge_clean',
            label: 'Pledge full lawful transparency with Inspector Adrian',
            consequenceSummary: '+12 Adrian Trust, +6 Celeste Trust, -10 Victor Standing, unlocks Chapter 5',
            relationshipDeltas: { adrian: 12, celeste: 6, victor: -10 },
            reputationDelta: 125,
            cashDelta: 4000,
            underworldDelta: -10,
            communityDelta: 6,
            setFlags: { ch04_adrian_accord: 'clean_pledge' },
            responseLine: 'Smart man. Keep Celeste and your workforce insulated—we will finish this lawfully.',
          },
          {
            id: 'ch04_m02_warn_victor',
            label: 'Quietly tip off Victor Moretti to buy time',
            consequenceSummary: '+12 Victor Standing, -12 Adrian Trust, -6 Celeste Trust, +$8,500, unlocks Chapter 5',
            relationshipDeltas: { victor: 12, adrian: -12, celeste: -6 },
            reputationDelta: 75,
            cashDelta: 8500,
            underworldDelta: 14,
            setFlags: { ch04_adrian_accord: 'tipped_victor' },
            responseLine: 'Wait and see, Carter. Secrets always surface when you least expect them.',
          },
        ],
      },
    ],
    completionCondition: 'Complete Inspector Adrian’s briefing to unlock Chapter 5.',
    rewards: { cash: 6800, reputation: 220, unlocksChapter: 5 },
    prerequisites: { requiredMissionIds: ['ch04_m01_metrovale_briefing'], minChapter: 4 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 5: THE RELATIONSHIP =================
  {
    id: 'ch05_m01_riverview_exhibition',
    title: 'Ch 5.1 — Celeste Morgan’s Riverview Exhibition',
    chapterNumber: 5,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 5',
    regionLabel: 'Riverview Town',
    description:
      'Celeste Morgan unveils her independent Lakewood & Riverview Heritage Pavilion curated by Maya. Show up wholeheartedly for her career milestone—or risk straining your bond.',
    cinematicIntro: {
      headline: 'CHAPTER 5 · THE RELATIONSHIP',
      subtitle: 'Riverview Town · Architecture, Trust & Independence',
      narration:
        'Celeste’s studio career is soaring on her own merit. At the Riverview Exhibition, Phoenix learns that showing up matters more than grand gestures.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Maya'],
    playableCharacter: 'Celeste Morgan',
    startLocation: { label: 'Riverview Town Bridge Plaza', x: -17200, z: -7050 },
    objectives: [
      {
        id: 'obj_ch05_m01_1',
        title: 'Attend Celeste’s Architectural Exhibition at Riverview Town',
        description: 'Travel across the northwestern highway to Riverview Town where Maya is hosting Celeste’s showcase.',
        locationLabel: 'Riverview Town',
        coordinates: { x: -17200, y: 0, z: -7050 },
        radius: 170,
        triggersDialogueNodeId: 'dlg_ch05_m01_celeste',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch05_m01_celeste',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Independent Studio Partner',
        defaultLine:
          'Maya packed the gallery, and the city council approved my pavilion sketches! Phoenix, Richard just tried to pressure me into signing exclusivity with Sterling Apex—and I turned him down.',
        choices: [
          {
            id: 'ch05_m01_celebrate_independence',
            label: 'Celebrate her independence and stay through the entire showcase',
            consequenceSummary: '+14 Celeste Trust, +10 Maya Trust, advances Celeste to Stage 3',
            relationshipDeltas: { celeste: 14, maya: 10 },
            reputationDelta: 130,
            cashDelta: 3500,
            communityDelta: 8,
            setFlags: { ch05_exhibition: 'devoted_support' },
            responseLine: 'You actually listened—and stayed until the last lamp went off. Let us drive through Evergreen Forest tomorrow.',
          },
          {
            id: 'ch05_m01_leave_early_call',
            label: 'Leave mid-exhibition to answer an urgent syndicate/corporate call',
            consequenceSummary: '-10 Celeste Trust, -6 Maya Trust, +$6,000 deal bonus',
            relationshipDeltas: { celeste: -10, maya: -6, victor: 5 },
            reputationDelta: 65,
            cashDelta: 6000,
            underworldDelta: 5,
            setFlags: { ch05_exhibition: 'walked_out_early' },
            responseLine: 'Go handle your call, Phoenix. Maya and I can close the gallery ourselves.',
          },
        ],
      },
    ],
    completionCondition: 'Complete Celeste Morgan’s Riverview Exhibition and navigate the relationship choice.',
    rewards: { cash: 5500, reputation: 220, celesteCareerStageUnlock: 3 },
    prerequisites: { minChapter: 5 },
    isHandcrafted: true,
  },
  {
    id: 'ch05_m02_evergreen_honesty',
    title: 'Ch 5.2 — Honesty Under the Evergreen Pines',
    chapterNumber: 5,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 5 Finale',
    regionLabel: 'Evergreen Forest',
    description:
      'During a quiet retreat in Evergreen Forest, Celeste asks Phoenix directly about Victor Moretti. Telling the whole truth or hiding the past reshapes the entire second half of the campaign.',
    cinematicIntro: {
      headline: 'TRUTH IN THE EVERGREEN PINES',
      subtitle: 'Evergreen Forest Timber Reserve · No More Half-Truths',
      narration:
        'Away from Vice Bay’s neon glare, Celeste asks the one question Phoenix can no longer deflect.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Evergreen Forest Retreat', x: -6400, z: -7200 },
    objectives: [
      {
        id: 'obj_ch05_m02_1',
        title: 'Meet Celeste Morgan at Evergreen Forest Reserve',
        description: 'Travel along the northern forest road to the Evergreen timber overlook.',
        locationLabel: 'Evergreen Forest',
        coordinates: { x: -6400, y: 0, z: -7200 },
        radius: 170,
        triggersDialogueNodeId: 'dlg_ch05_m02_celeste',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch05_m02_celeste',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Independent Studio Partner',
        defaultLine:
          'I care about you deeply, Phoenix—which is why I am asking you straight. Are you truly done with Victor Moretti’s docks, or are you hiding part of your life from me?',
        contextualVariants: [
          {
            flagKey: 'ch04_adrian_accord',
            flagValue: 'tipped_victor',
            line: 'Maya heard rumors that someone tipped off Moretti before the harbor audit. Look me in the eye, Phoenix—was that you?',
          },
        ],
        choices: [
          {
            id: 'ch05_m02_full_honesty',
            label: 'Tell Celeste the complete truth and commit to leaving the docks behind',
            consequenceSummary: '+15 Celeste Trust, -8 Underworld Loyalty, unlocks Chapter 6',
            relationshipDeltas: { celeste: 15, maya: 6 },
            reputationDelta: 150,
            cashDelta: 4000,
            underworldDelta: -8,
            setFlags: { ch05_honesty_choice: 'total_honesty' },
            responseLine: 'Thank you for trusting me with the truth. We face whatever comes next together—in the open.',
          },
          {
            id: 'ch05_m02_hide_truth',
            label: 'Downplay Victor’s involvement to keep control of your side dealings',
            consequenceSummary: '-14 Celeste Trust, +8 Victor Standing, unlocks Chapter 6',
            relationshipDeltas: { celeste: -14, victor: 8 },
            reputationDelta: 80,
            cashDelta: 5500,
            underworldDelta: 8,
            setFlags: { ch05_honesty_choice: 'concealed_past' },
            responseLine: 'I can tell when you are guarding a wall, Phoenix. I hope one day you decide trust is worth more than leverage.',
          },
        ],
      },
    ],
    completionCondition: 'Complete the Evergreen Forest conversation with Celeste to unlock Chapter 6.',
    rewards: { cash: 6200, reputation: 240, unlocksChapter: 6 },
    prerequisites: { requiredMissionIds: ['ch05_m01_riverview_exhibition'], minChapter: 5 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 6: BUILDING AN EMPIRE =================
  {
    id: 'ch06_m01_empire_logistics',
    title: 'Ch 6.1 — Island-Wide Commercial Fleet Expansion',
    chapterNumber: 6,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 6',
    regionLabel: 'Metrovale City & Port Royale Harbor',
    description:
      'Partner with Daniel and Elena to connect Vice Bay, Metrovale, and Port Royale into a legitimate multi-modal logistics empire generating real jobs across the island.',
    cinematicIntro: {
      headline: 'CHAPTER 6 · BUILDING AN EMPIRE',
      subtitle: 'Metrovale & Port Royale · Turning Vision Into Enterprise',
      narration:
        'From a single rented room to island-wide commerce: Phoenix Carter scales legitimate logistics, properties, and aviation charters.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Daniel', 'Elena'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Metrovale Exchange', x: -2400, z: -5400 },
    objectives: [
      {
        id: 'obj_ch06_m01_1',
        title: 'Sign commercial fleet charter in Metrovale City',
        description: 'Meet Daniel and Elena in Metrovale to launch your clean intercity transport corridor.',
        locationLabel: 'Metrovale City',
        coordinates: { x: -2400, y: 0, z: -5400 },
        radius: 170,
        triggersDialogueNodeId: 'dlg_ch06_m01_elena',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch06_m01_elena',
        speakerId: 'elena',
        speakerName: 'Elena',
        speakerRole: 'Charter Fleet Director',
        defaultLine:
          'With Daniel’s financing and your property network, we can hire two hundred local drivers and mechanics across Sunridge and Port Royale.',
        choices: [
          {
            id: 'ch06_m01_fair_wages',
            label: 'Invest profits into worker wages & community profit-sharing',
            consequenceSummary: '+12 Community, +10 Daniel & Elena Trust, +$7,000 dividend',
            relationshipDeltas: { daniel: 10, elena: 10, celeste: 6 },
            reputationDelta: 170,
            cashDelta: 7000,
            communityDelta: 12,
            setFlags: { ch06_empire_model: 'community_prosperity' },
            unlocksBusinessOpportunity: 'Island Clean Logistics Conglomerate',
            responseLine: 'Word is already spreading across Sunridge—every skilled pilot and driver wants on your roster.',
          },
          {
            id: 'ch06_m01_max_margin',
            label: 'Maximize quarterly profit margins to outbid Richard',
            consequenceSummary: '+$14,000 profit surge, +6 Richard Rivalry, -4 Community',
            relationshipDeltas: { richard: 6, daniel: 2 },
            reputationDelta: 140,
            cashDelta: 14000,
            communityDelta: -4,
            setFlags: { ch06_empire_model: 'aggressive_margin' },
            responseLine: 'The balance sheet looks fierce—just remember who keeps the wheels turning.',
          },
        ],
      },
    ],
    completionCondition: 'Launch the intercity commercial logistics expansion in Metrovale.',
    rewards: { cash: 9000, reputation: 260 },
    prerequisites: { minChapter: 6 },
    isHandcrafted: true,
  },
  {
    id: 'ch06_m02_richard_blockade',
    title: 'Ch 6.2 — Breaking Richard Sterling’s Supply Blockade',
    chapterNumber: 6,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 6 Finale',
    regionLabel: 'Ironridge Industrial Zone',
    description:
      'Corporate rival Richard attempts to freeze Ironridge freight access to force a hostile merger. Counter his scheme and unlock Chapter 7.',
    cinematicIntro: {
      headline: 'HOSTILE TAKEOVER AT IRONRIDGE',
      subtitle: 'Ironridge Industrial Zone · Corporate Clash',
      narration:
        'Richard Sterling refuses to share the island’s industrial spine—forcing a direct showdown over Ironridge’s freight contracts.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Richard', 'Daniel'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Ironridge Industrial Corridor', x: -1100, z: -3300 },
    objectives: [
      {
        id: 'obj_ch06_m02_1',
        title: 'Confront Richard Sterling at Ironridge Industrial Zone',
        description: 'Travel to Ironridge Industrial Zone to resolve the freight blockade.',
        locationLabel: 'Ironridge Industrial Zone',
        coordinates: { x: -1100, y: 0, z: -3300 },
        radius: 170,
        triggersDialogueNodeId: 'dlg_ch06_m02_richard',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch06_m02_richard',
        speakerId: 'richard',
        speakerName: 'Richard',
        speakerRole: 'Sterling Apex Holdings CEO',
        defaultLine:
          'Merge your assets into Sterling Apex Holdings today, Carter, and we will control every warehouse from Vice Bay to Metrovale. Refuse, and you fight both me and Victor’s dock brokers.',
        choices: [
          {
            id: 'ch06_m02_defeat_blockade',
            label: 'Expose Richard’s anti-competitive blockade to Daniel & the Trade Board',
            consequenceSummary: '+12 Daniel Trust, +10 Community, -10 Richard Leverage, unlocks Chapter 7',
            relationshipDeltas: { daniel: 12, adrian: 8, richard: -10 },
            reputationDelta: 185,
            cashDelta: 8000,
            communityDelta: 10,
            setFlags: { ch06_richard_outcome: 'exposed_richard' },
            responseLine: 'You think regulatory hearings stop me? Wait until Victor’s syndicate falls apart—everyone in this harbor will feel the shockwave.',
          },
          {
            id: 'ch06_m02_sterling_merger',
            label: 'Sign a strategic merger pact with Richard Sterling',
            consequenceSummary: '+18 Richard Leverage, +$18,000 signing bonus, -10 Daniel & Celeste Trust, unlocks Chapter 7',
            relationshipDeltas: { richard: 18, daniel: -10, celeste: -8 },
            reputationDelta: 140,
            cashDelta: 18000,
            communityDelta: -6,
            setFlags: { ch06_richard_outcome: 'merged_with_richard' },
            responseLine: 'Brilliant. Welcome to the top floor of Sterling Apex, Carter.',
          },
        ],
      },
    ],
    completionCondition: 'Resolve Richard’s Ironridge freight blockade to unlock Chapter 7.',
    rewards: { cash: 9500, reputation: 280, unlocksChapter: 7 },
    prerequisites: { requiredMissionIds: ['ch06_m01_empire_logistics'], minChapter: 6 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 7: THE UNDERWORLD COLLAPSES =================
  {
    id: 'ch07_m01_syndicate_fracture',
    title: 'Ch 7.1 — The Harbour Syndicate Fractures',
    chapterNumber: 7,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 7',
    regionLabel: 'Vice Bay Coast & Ironridge',
    description:
      'Victor Moretti’s underworld network implodes as Inspector Adrian serves grand jury warrants and rival brokers scatter. Protect Arjun and your legitimate dock staff from the fallout.',
    cinematicIntro: {
      headline: 'CHAPTER 7 · THE UNDERWORLD COLLAPSES',
      subtitle: 'Vice Bay Coast · Fractured Loyalties',
      narration:
        'Years of shadow deals unravel in a single night. Phoenix must shield the people he loves as Victor’s syndicate collapses.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Victor Moretti', 'Inspector Adrian', 'Arjun'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Vice Bay Harbour South', x: -16, z: 60 },
    objectives: [
      {
        id: 'obj_ch07_m01_1',
        title: 'Evacuate legitimate staff from Harbour Exchange',
        description: 'Reach Harbour Exchange in Vice Bay to escort Arjun and dock staff away from the taskforce lockdown.',
        locationLabel: 'Harbour Exchange, Vice Bay',
        coordinates: { x: -16, y: 0, z: 60 },
        radius: 15,
        triggersDialogueNodeId: 'dlg_ch07_m01_collapse',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch07_m01_collapse',
        speakerId: 'adrian',
        speakerName: 'Inspector Adrian',
        speakerRole: 'Taskforce Lead',
        defaultLine:
          'Moretti’s brokers are shredding manifests across Port Royale and Ironridge. Hand over the shipping records you saw and we seal the case tonight without endangering your crew.',
        choices: [
          {
            id: 'ch07_m01_hand_over_records',
            label: 'Deliver full shipping records to Inspector Adrian',
            consequenceSummary: '+15 Adrian Trust, +10 Arjun & Celeste Trust, -15 Victor Standing',
            relationshipDeltas: { adrian: 15, arjun: 10, celeste: 8, victor: -15 },
            reputationDelta: 200,
            cashDelta: 7500,
            underworldDelta: -18,
            communityDelta: 10,
            setFlags: { ch07_collapse_action: 'aided_taskforce' },
            responseLine: 'You just protected dozens of innocent dock families, Phoenix. Now go check on Celeste and Maya.',
          },
          {
            id: 'ch07_m01_shield_victor',
            label: 'Secure Victor’s escape corridor and claim his remaining assets',
            consequenceSummary: '+16 Victor Standing, -16 Adrian Trust, -12 Celeste Trust, +$16,000',
            relationshipDeltas: { victor: 16, adrian: -16, celeste: -12 },
            reputationDelta: 120,
            cashDelta: 16000,
            underworldDelta: 18,
            setFlags: { ch07_collapse_action: 'claimed_syndicate_assets' },
            responseLine: 'Victor left you the keys to the shadow ledger, Carter—and put a permanent target on your name.',
          },
        ],
      },
    ],
    completionCondition: 'Navigate the Harbour Exchange lockdown and protect your allies.',
    rewards: { cash: 10500, reputation: 290 },
    prerequisites: { minChapter: 7 },
    isHandcrafted: true,
  },
  {
    id: 'ch07_m02_safeguard_celeste_studio',
    title: 'Ch 7.2 — Safeguarding Celeste’s Studio Archives',
    chapterNumber: 7,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 7 Finale',
    regionLabel: 'Dreamland Entertainment',
    description:
      'Help Celeste Morgan and Maya transfer her independent civic blueprints to Dreamland’s secure cultural archive before Richard’s lawyers contest the municipal bid. Unlocks Chapter 8.',
    cinematicIntro: {
      headline: 'SAFEGUARDING THE ARCHIVES',
      subtitle: 'Dreamland Entertainment Cultural Pavilion',
      narration:
        'As sirens fade along the coast, Celeste refuses to let syndicate chaos or corporate intimidation derail her life’s work.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Maya'],
    playableCharacter: 'Celeste Morgan',
    startLocation: { label: 'Dreamland Entertainment District', x: -6600, z: 4600 },
    objectives: [
      {
        id: 'obj_ch07_m02_1',
        title: 'Escort Celeste & Maya to Dreamland Cultural Pavilion',
        description: 'Travel south to Dreamland Entertainment to file Celeste’s independent civic design archive.',
        locationLabel: 'Dreamland Entertainment',
        coordinates: { x: -6600, y: 0, z: 4600 },
        radius: 180,
        triggersDialogueNodeId: 'dlg_ch07_m02_maya',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch07_m02_maya',
        speakerId: 'maya',
        speakerName: 'Maya',
        speakerRole: 'Cultural Curator & Friend',
        defaultLine:
          'The cultural trust stamped every single blueprint! Celeste is officially appointed Civic Renewal Director—now Victor wants one final meeting at Frostpeak Mountains.',
        choices: [
          {
            id: 'ch07_m02_go_with_celeste_trust',
            label: 'Tell Celeste everything before heading to Frostpeak Summit',
            consequenceSummary: '+12 Celeste Trust, +8 Maya Trust, advances Celeste to Stage 4, unlocks Chapter 8',
            relationshipDeltas: { celeste: 12, maya: 8 },
            reputationDelta: 190,
            cashDelta: 6500,
            setFlags: { ch07_summit_prep: 'open_with_celeste' },
            responseLine: 'Celeste squeezed your hand: “Come back safely from Frostpeak, Phoenix—and end this chapter for good.”',
          },
          {
            id: 'ch07_m02_go_alone_quietly',
            label: 'Head to Frostpeak Summit alone without telling Celeste the stakes',
            consequenceSummary: '-6 Celeste Trust, +5 Victor Standing, unlocks Chapter 8',
            relationshipDeltas: { celeste: -6, victor: 5 },
            reputationDelta: 150,
            cashDelta: 8000,
            setFlags: { ch07_summit_prep: 'went_alone' },
            responseLine: 'Maya watches you go: “She deserves better than silence, Phoenix. Do the right thing up there.”',
          },
        ],
      },
    ],
    completionCondition: 'Secure Celeste’s architectural archives at Dreamland Entertainment to unlock Chapter 8.',
    rewards: { cash: 11000, reputation: 300, celesteCareerStageUnlock: 4, unlocksChapter: 8 },
    prerequisites: { requiredMissionIds: ['ch07_m01_syndicate_fracture'], minChapter: 7 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 8: THE TURNING POINT =================
  {
    id: 'ch08_m01_frostpeak_summit',
    title: 'Ch 8.1 — Summit at Frostpeak Mountains',
    chapterNumber: 8,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 8',
    regionLabel: 'Frostpeak Mountains',
    description:
      'High atop snow-capped Frostpeak Mountains, Phoenix Carter faces the defining moral crossroads of Urbanverse: dismantle the underworld with Inspector Adrian, walk away cleanly to an alpine life, or seize Victor Moretti’s syndicate crown.',
    cinematicIntro: {
      headline: 'CHAPTER 8 · THE TURNING POINT',
      subtitle: 'Frostpeak Mountains Summit · 395m Above the Island',
      narration:
        'Above the clouds of Frostpeak Pass, every alliance and every secret converges into one irreversible decision.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Victor Moretti', 'Inspector Adrian', 'Celeste Morgan'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Frostpeak Mountains Summit', x: -11400, z: -8900 },
    objectives: [
      {
        id: 'obj_ch08_m01_1',
        title: 'Ascend to Frostpeak Summit Observatory',
        description: 'Travel through Frostpeak Mountain Pass to the 395m alpine summit for the defining confrontation.',
        locationLabel: 'Frostpeak Mountains',
        coordinates: { x: -11400, y: 0, z: -8900 },
        radius: 200,
        triggersDialogueNodeId: 'dlg_ch08_m01_turning_point',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch08_m01_turning_point',
        speakerId: 'victor',
        speakerName: 'Victor Moretti',
        speakerRole: 'Former Harbour Boss',
        defaultLine:
          'Inspector Adrian’s helicopters are ten minutes away. Choose, Phoenix: sign the shadow network over to yourself and rule the coast, sign Adrian’s lawful accord and bury my empire, or walk away clean with Celeste.',
        choices: [
          {
            id: 'ch08_m01_clean_accord',
            label: 'Sign Inspector Adrian’s Lawful Accord & dismantle the syndicate',
            consequenceSummary: 'Sets Lawful Reform Path · +18 Adrian, +14 Celeste, -25 Underworld Loyalty',
            relationshipDeltas: { adrian: 18, celeste: 14, daniel: 10, victor: -25 },
            reputationDelta: 260,
            cashDelta: 10000,
            underworldDelta: -25,
            communityDelta: 15,
            setFlags: { turning_point_choice: 'lawful_accord' },
            responseLine: 'Victor exhales into the cold alpine air: “You actually chose the light, Carter. Maybe this island does have a future.”',
          },
          {
            id: 'ch08_m01_alpine_independence',
            label: 'Burn the shadow ledger and walk away for a free life with Celeste',
            consequenceSummary: 'Sets Alpine Freedom Path · +16 Celeste, +10 Elena & Arjun, -18 Underworld Loyalty',
            relationshipDeltas: { celeste: 16, elena: 10, arjun: 10, victor: -12 },
            reputationDelta: 230,
            cashDelta: 8000,
            underworldDelta: -18,
            communityDelta: 10,
            setFlags: { turning_point_choice: 'alpine_freedom' },
            responseLine: 'You drop the encrypted ledger into the snow. For the first time since arriving in Vice Bay, nobody owns your future.',
          },
          {
            id: 'ch08_m01_seize_syndicate',
            label: 'Claim Victor’s Shadow Harbor Crown and take over the syndicate',
            consequenceSummary: 'Sets Underworld Kingpin Path · +25 Victor/Underworld, -25 Celeste & Adrian, +$35,000',
            relationshipDeltas: { victor: 20, celeste: -25, adrian: -25 },
            reputationDelta: 180,
            cashDelta: 35000,
            underworldDelta: 30,
            communityDelta: -15,
            setFlags: { turning_point_choice: 'syndicate_crown' },
            responseLine: 'Victor hands over the master harbor cipher: “The docks are yours, Carter. Hope the crown keeps you warm.”',
          },
        ],
      },
    ],
    completionCondition: 'Make the defining moral decision at Frostpeak Mountains Summit.',
    rewards: { cash: 12000, reputation: 340 },
    prerequisites: { minChapter: 8 },
    isHandcrafted: true,
  },
  {
    id: 'ch08_m02_marina_reckoning',
    title: 'Ch 8.2 — Dawn Over Vice Bay Marina Pier',
    chapterNumber: 8,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 8 Finale',
    regionLabel: 'Vice Bay Coast',
    description:
      'Return to Vice Bay Marina Pier at sunrise to face the immediate personal and civic consequences of your Frostpeak decision and unlock Chapter 9: A New Life.',
    cinematicIntro: {
      headline: 'DAWN OVER VICE BAY',
      subtitle: 'Vice Bay Marina Pier · The Aftermath of Choice',
      narration:
        'Golden light breaks across Ocean Drive as the entire island reacts to what happened on Frostpeak Summit.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Inspector Adrian'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Vice Bay Marina Pier', x: 64, z: 0 },
    objectives: [
      {
        id: 'obj_ch08_m02_1',
        title: 'Regroup at Vice Bay Marina Pier at dawn',
        description: 'Return to the Marina Pier overlook to finalize the Chapter 8 turning point.',
        locationLabel: 'Vice Bay Marina Pier',
        coordinates: { x: 64, y: 0, z: 0 },
        radius: 14,
        triggersDialogueNodeId: 'dlg_ch08_m02_dawn',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch08_m02_dawn',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Civic Renewal Director',
        defaultLine:
          'You made it back before sunrise. Whatever path you chose on Frostpeak, nothing in Vice Bay will ever be the same.',
        contextualVariants: [
          {
            flagKey: 'turning_point_choice',
            flagValue: 'syndicate_crown',
            line: 'Inspector Adrian told me you took Moretti’s harbor cipher. I cannot build a future on shadow money, Phoenix—our paths divide here unless you change course.',
          },
          {
            flagKey: 'turning_point_choice',
            flagValue: 'lawful_accord',
            line: 'Adrian confirmed the syndicate is dismantled for good. I am so proud of the courage you showed up there, Phoenix.',
          },
        ],
        choices: [
          {
            id: 'ch08_m02_rebuild_together',
            label: 'Begin Chapter 9 focused on rebuilding trust and the island',
            consequenceSummary: '+10 Celeste Trust, +8 Community, unlocks Chapter 9',
            relationshipDeltas: { celeste: 10, daniel: 6 },
            reputationDelta: 220,
            cashDelta: 6000,
            communityDelta: 8,
            setFlags: { ch08_dawn_resolution: 'rebuilding' },
            responseLine: 'Let us head to Greenfield Farms and Eastern Frontier—the whole island is ready for a new life.',
          },
          {
            id: 'ch08_m02_consolidate_control',
            label: 'Begin Chapter 9 consolidating absolute financial control',
            consequenceSummary: '+8 Richard/Victor Leverage, +$12,000, unlocks Chapter 9',
            relationshipDeltas: { richard: 8, victor: 6, celeste: -4 },
            reputationDelta: 180,
            cashDelta: 12000,
            setFlags: { ch08_dawn_resolution: 'consolidating' },
            responseLine: 'Every empire has a price. Let us see what kind of legacy stands when Chapter 10 closes.',
          },
        ],
      },
    ],
    completionCondition: 'Meet at Vice Bay Marina Pier to unlock Chapter 9.',
    rewards: { cash: 13000, reputation: 360, unlocksChapter: 9 },
    prerequisites: { requiredMissionIds: ['ch08_m01_frostpeak_summit'], minChapter: 8 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 9: A NEW LIFE =================
  {
    id: 'ch09_m01_greenfield_renewal',
    title: 'Ch 9.1 — Greenfield Farms & Community Renewal',
    chapterNumber: 9,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 9',
    regionLabel: 'Greenfield Farms & Sunridge',
    description:
      'Travel to Greenfield Farms with Daniel and Celeste to fund rural cooperatives, affordable housing, and clean island agriculture.',
    cinematicIntro: {
      headline: 'CHAPTER 9 · A NEW LIFE',
      subtitle: 'Greenfield Farms · Restoring the Heartland',
      narration:
        'With the old syndicate behind them, Phoenix and his allies invest directly into the farmers, families, and neighborhoods that sustain Urbanverse.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Daniel'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Greenfield Farms Heartland', x: -3600, z: 6600 },
    objectives: [
      {
        id: 'obj_ch09_m01_1',
        title: 'Launch the Greenfield Agricultural & Housing Trust',
        description: 'Travel to Greenfield Farms along the southern highway to sign the community renewal charter.',
        locationLabel: 'Greenfield Farms',
        coordinates: { x: -3600, y: 0, z: 6600 },
        radius: 190,
        triggersDialogueNodeId: 'dlg_ch09_m01_daniel',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch09_m01_daniel',
        speakerId: 'daniel',
        speakerName: 'Daniel',
        speakerRole: 'Civic Foundation Chair',
        defaultLine:
          'Forty family farms and three Sunridge community centers are back in local hands thanks to this charter. How should we dedicate the endowment?',
        choices: [
          {
            id: 'ch09_m01_dedicate_sunridge',
            label: 'Endow Sunridge affordable housing & Celeste’s civic architecture',
            consequenceSummary: '+14 Community, +10 Celeste & Daniel Trust, unlocks Civic Champion eligibility',
            relationshipDeltas: { celeste: 10, daniel: 10, maya: 8 },
            reputationDelta: 240,
            cashDelta: 8000,
            communityDelta: 14,
            setFlags: { ch09_legacy_focus: 'community_housing' },
            responseLine: 'You never forgot where you started in Sunridge, Phoenix. The whole island will remember this.',
          },
          {
            id: 'ch09_m01_dedicate_agribusiness',
            label: 'Build a clean-energy & agribusiness export hub across the frontier',
            consequenceSummary: '+12 Daniel & Elena Trust, +$14,000 grant return, unlocks Frontier Baron eligibility',
            relationshipDeltas: { daniel: 12, elena: 10 },
            reputationDelta: 220,
            cashDelta: 14000,
            communityDelta: 8,
            setFlags: { ch09_legacy_focus: 'frontier_agribusiness' },
            responseLine: 'Self-sufficient clean energy and food supply across all 17 settlements—remarkable leadership.',
          },
        ],
      },
    ],
    completionCondition: 'Sign the Greenfield Community Renewal Charter.',
    rewards: { cash: 14000, reputation: 380 },
    prerequisites: { minChapter: 9 },
    isHandcrafted: true,
  },
  {
    id: 'ch09_m02_eastern_frontier_charter',
    title: 'Ch 9.2 — Eastern Frontier Clean Aviation & Motorsport Launch',
    chapterNumber: 9,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 9 Finale',
    regionLabel: 'Eastern Frontier',
    description:
      'Join Elena and Arjun at the Eastern Frontier coastal cape to inaugurate the clean air-sea transport corridor and unlock Chapter 10: The Island of Possibilities.',
    cinematicIntro: {
      headline: 'WINGS OVER THE EASTERN FRONTIER',
      subtitle: 'Eastern Frontier Coastal Cape · Chapter 9 Finale',
      narration:
        'At the easternmost tip of Urbanverse, Elena’s aviation network and Arjun’s motorsport engineering studio open a new era of connection.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Elena', 'Arjun'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Eastern Frontier Cape', x: 1850, z: 3200 },
    objectives: [
      {
        id: 'obj_ch09_m02_1',
        title: 'Inaugurate the Eastern Frontier Transport Hub',
        description: 'Travel to the Eastern Frontier coastal outpost to meet Elena and Arjun.',
        locationLabel: 'Eastern Frontier',
        coordinates: { x: 1850, y: 0, z: 3200 },
        radius: 190,
        triggersDialogueNodeId: 'dlg_ch09_m02_elena_arjun',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch09_m02_elena_arjun',
        speakerId: 'elena',
        speakerName: 'Elena',
        speakerRole: 'Aviation & Maritime Director',
        defaultLine:
          'Every runway and harbor from Riverview to Port Royale is now synced on one clean schedule, and Arjun’s Apex Motorsport team just won pole position!',
        choices: [
          {
            id: 'ch09_m02_champ_transport',
            label: 'Co-lead the island-wide Air, Sea & Rail Pioneer Network',
            consequenceSummary: '+14 Elena Trust, +12 Arjun Trust, unlocks Chapter 10',
            relationshipDeltas: { elena: 14, arjun: 12 },
            reputationDelta: 260,
            cashDelta: 12000,
            communityDelta: 8,
            setFlags: { ch09_frontier_specialty: 'transport_pioneer' },
            responseLine: 'From Vice Bay to Frostpeak—the whole island is connected. See you at the Grand Dedication!',
          },
          {
            id: 'ch09_m02_champ_motorsport',
            label: 'Back Arjun’s Apex Grand Prix Racing Works for the Championship',
            consequenceSummary: '+18 Arjun Trust, +8 Elena Trust, unlocks Chapter 10',
            relationshipDeltas: { arjun: 18, elena: 8 },
            reputationDelta: 260,
            cashDelta: 13500,
            setFlags: { ch09_frontier_specialty: 'motorsport_legend' },
            responseLine: 'Arjun grins: “Apex Grand Prix Champions—wait until Vice Bay hears these engines at the finale!”',
          },
        ],
      },
    ],
    completionCondition: 'Complete the Eastern Frontier inauguration to unlock Chapter 10.',
    rewards: { cash: 15000, reputation: 400, unlocksChapter: 10 },
    prerequisites: { requiredMissionIds: ['ch09_m01_greenfield_renewal'], minChapter: 9 },
    isHandcrafted: true,
  },

  // ================= CHAPTER 10: THE ISLAND OF POSSIBILITIES =================
  {
    id: 'ch10_m01_civic_plaza_dedication',
    title: 'Ch 10.1 — Grand Vice Bay Civic Plaza Dedication',
    chapterNumber: 10,
    category: 'main_story',
    categoryLabel: 'Main Story · Ch 10',
    regionLabel: 'Vice Bay City',
    description:
      'Celebrate Celeste Morgan’s crowning achievement as Chief Urban Architect at the Grand Vice Bay Civic Plaza alongside Arjun, Maya, Daniel, Elena, and Inspector Adrian.',
    cinematicIntro: {
      headline: 'CHAPTER 10 · THE ISLAND OF POSSIBILITIES',
      subtitle: 'Vice Bay Civic Plaza · Every Journey Converges',
      narration:
        'Ten chapters after stepping onto Ocean Drive with almost nothing, Phoenix Carter stands before a transformed metropolis shaped by every choice he made.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Arjun', 'Daniel', 'Maya', 'Elena', 'Inspector Adrian'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Ocean Drive Civic Plaza, Vice Bay', x: 0, z: 14 },
    objectives: [
      {
        id: 'obj_ch10_m01_1',
        title: 'Attend the Civic Plaza Dedication on Ocean Drive',
        description: 'Return to central Ocean Drive in Vice Bay to celebrate Celeste’s landmark dedication.',
        locationLabel: 'Ocean Drive, Vice Bay',
        coordinates: { x: 0, y: 0, z: 14 },
        radius: 16,
        triggersDialogueNodeId: 'dlg_ch10_m01_dedication',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch10_m01_dedication',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Chief Urban Architect of Urbanverse',
        defaultLine:
          'Look around Ocean Drive, Phoenix—Maya, Arjun, Daniel, Elena, even Inspector Adrian are all here. Every bridge, studio, and neighborhood carries our story.',
        contextualVariants: [
          {
            maxRelationship: { character: 'celeste', score: 42 },
            line: 'The civic plaza opened today on my own terms, Phoenix. Even though our personal paths diverged, I hope you find peace with the empire you built.',
          },
        ],
        choices: [
          {
            id: 'ch10_m01_toast_allies',
            label: 'Honor Celeste’s architectural legacy and every citizen of Urbanverse',
            consequenceSummary: '+12 Celeste Trust, +12 Community, advances Celeste to Stage 5',
            relationshipDeltas: { celeste: 12, maya: 8, arjun: 8, daniel: 8 },
            reputationDelta: 300,
            cashDelta: 15000,
            communityDelta: 12,
            setFlags: { ch10_dedication_toast: 'shared_future' },
            responseLine: 'One final sunset walk on the Marina Pier, Phoenix—let us see which horizon belongs to us.',
          },
          {
            id: 'ch10_m01_toast_dynasty',
            label: 'Declare a bold new era of island-wide commercial dominance',
            consequenceSummary: '+10 Richard Leverage, +$22,000 corporate dividend',
            relationshipDeltas: { richard: 10, daniel: 4 },
            reputationDelta: 260,
            cashDelta: 22000,
            setFlags: { ch10_dedication_toast: 'corporate_dynasty' },
            responseLine: 'The cameras flash across Ocean Drive. One final stop at the Marina Pier seals your legacy.',
          },
        ],
      },
    ],
    completionCondition: 'Complete the Civic Plaza Dedication on Ocean Drive.',
    rewards: { cash: 18000, reputation: 450, celesteCareerStageUnlock: 5 },
    prerequisites: { minChapter: 10 },
    isHandcrafted: true,
  },
  {
    id: 'ch10_m02_island_of_possibilities',
    title: 'Ch 10.2 — The Island of Possibilities (Campaign Finale)',
    chapterNumber: 10,
    category: 'main_story',
    categoryLabel: 'Main Story · Campaign Finale',
    regionLabel: 'Vice Bay Marina Pier',
    description:
      'Step onto Vice Bay Marina Pier for the culminating finale of Phoenix Carter’s journey. Your accumulated relationships, moral decisions, properties, and businesses determine which of the 16 endings unfolds.',
    cinematicIntro: {
      headline: 'CAMPAIGN FINALE · THE ISLAND OF POSSIBILITIES',
      subtitle: 'Vice Bay Coast · 16 Endings Shaped by Your Choices',
      narration:
        'Every promise kept, every alliance forged, and every risk weighed across the 500 km² island now converges at the edge of the sea.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Vice Bay Marina Pier Finale', x: 74, z: 0 },
    objectives: [
      {
        id: 'obj_ch10_m02_1',
        title: 'Reach the Marina Pier Horizon Overlook',
        description: 'Walk to the end of Vice Bay Marina Pier to conclude the 10-chapter story campaign.',
        locationLabel: 'Vice Bay Marina Pier',
        coordinates: { x: 74, y: 0, z: 0 },
        radius: 14,
        triggersDialogueNodeId: 'dlg_ch10_m02_finale',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_ch10_m02_finale',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Chief Urban Architect',
        defaultLine:
          'Ten chapters ago you arrived as a stranger with one room key. Look at the 500 km² horizon now—ready to write the final page of our story?',
        choices: [
          {
            id: 'ch10_m02_seal_destiny',
            label: 'Seal Phoenix Carter’s Final Legacy & Unlock Campaign Epilogue',
            consequenceSummary: 'Completes the 10-Chapter Story Campaign & locks your earned Campaign Ending!',
            relationshipDeltas: { celeste: 5, arjun: 5, daniel: 5, elena: 5, maya: 5 },
            reputationDelta: 500,
            cashDelta: 25000,
            setFlags: { campaign_finale_completed: 'yes' },
            responseLine: 'The sun sets golden over Vice Bay—and the Island of Possibilities remains yours to explore forever.',
          },
        ],
      },
    ],
    completionCondition: 'Complete the Marina Pier Finale to unlock your earned Campaign Ending.',
    rewards: { cash: 25000, reputation: 600 },
    prerequisites: { requiredMissionIds: ['ch10_m01_civic_plaza_dedication'], minChapter: 10 },
    isHandcrafted: true,
  },

  // ================= 10 HANDCRAFTED SIDE & CATEGORY MISSIONS (ALL 8 OTHER CATEGORIES) =================
  {
    id: 'side_arjun_drift_calibration',
    title: 'Side: Arjun’s Sunset Telemetry Calibration',
    chapterNumber: 0,
    category: 'side',
    categoryLabel: 'Side Mission',
    regionLabel: 'Vice Bay & Dreamland Entertainment',
    description:
      'Help Arjun test a bespoke suspension kit between Apex Auto Showroom and Dreamland Entertainment Plaza.',
    cinematicIntro: {
      headline: 'SIDE MISSION · TELEMETRY CALIBRATION',
      subtitle: 'Arjun’s Apex Motorsport Workshop',
      narration: 'Arjun tuned a custom coilover package and needs real coastal highway data before race day.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Arjun'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Apex Auto Showroom', x: 18, z: -20 },
    objectives: [
      {
        id: 'obj_side_arjun_1',
        title: 'Pick up telemetry sensors from Arjun at Apex Showroom',
        description: 'Visit Apex Auto Showroom on Ocean Drive.',
        locationLabel: 'Apex Auto Showroom',
        coordinates: { x: 18, y: 0, z: -20 },
        radius: 12,
      },
      {
        id: 'obj_side_arjun_2',
        title: 'Complete calibration lap to Dreamland Entertainment',
        description: 'Drive south to Dreamland Entertainment Plaza to log suspension telemetry.',
        locationLabel: 'Dreamland Entertainment',
        coordinates: { x: -6600, y: 0, z: 4600 },
        radius: 180,
        triggersDialogueNodeId: 'dlg_side_arjun',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_side_arjun',
        speakerId: 'arjun',
        speakerName: 'Arjun',
        speakerRole: 'Master Mechanic',
        defaultLine: 'Clean telemetry curves! Those damper rates are razor-sharp for the highway.',
        choices: [
          {
            id: 'side_arjun_share_credit',
            label: 'Credit Arjun’s workshop publicly to boost his clientele',
            consequenceSummary: '+8 Arjun Trust, +4 Community',
            relationshipDeltas: { arjun: 8 },
            reputationDelta: 75,
            communityDelta: 4,
            responseLine: 'Appreciate you, Phoenix—bookings are already up at the bay!',
          },
        ],
      },
    ],
    completionCondition: 'Collect telemetry sensors and log highway data at Dreamland Entertainment.',
    rewards: { cash: 3200, reputation: 110 },
    prerequisites: {},
    isHandcrafted: true,
  },
  {
    id: 'char_celeste_lakewood_pavilion',
    title: 'Character: Celeste’s Independent Pavilion Pitch',
    chapterNumber: 0,
    category: 'character',
    categoryLabel: 'Character Mission · Celeste',
    regionLabel: 'Zenith Lake & Riverview Town',
    description:
      'Step into Celeste Morgan’s independent architectural career as she gathers environmental light measurements at Zenith Lake for her solo municipal commission.',
    cinematicIntro: {
      headline: 'CHARACTER STORY · CELESTE MORGAN',
      subtitle: 'Zenith Lake · Independent Career Progression',
      narration: 'Celeste’s ambitions stand entirely on her own talent. Help her capture golden-hour site studies at Zenith Lake.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Celeste Morgan', 'Maya'],
    playableCharacter: 'Celeste Morgan',
    startLocation: { label: 'Zenith Lake Overlook', x: -10400, z: -5350 },
    objectives: [
      {
        id: 'obj_char_celeste_1',
        title: 'Capture architectural light readings at Zenith Lake',
        description: 'Visit the Zenith Lake shore as Celeste Morgan to complete her independent studio portfolio.',
        locationLabel: 'Zenith Lake',
        coordinates: { x: -10400, y: 0, z: -5350 },
        radius: 170,
        triggersDialogueNodeId: 'dlg_char_celeste_ind',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_char_celeste_ind',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Architectural Designer',
        defaultLine:
          'The reflection across Zenith Lake gives the pavilion natural passive cooling. Maya is submitting our final proposal to the council tonight.',
        choices: [
          {
            id: 'char_celeste_open_public',
            label: 'Dedicate the lower terrace as a free public art promenade',
            consequenceSummary: '+10 Celeste Trust, +8 Maya Trust, +8 Community',
            relationshipDeltas: { celeste: 10, maya: 8 },
            reputationDelta: 110,
            communityDelta: 8,
            setFlags: { celeste_pavilion_design: 'public_promenade' },
            responseLine: 'Public beauty belongs to everyone on the island. That design just won unanimous approval!',
          },
          {
            id: 'char_celeste_private_gallery',
            label: 'Include a funded private architectural museum wing',
            consequenceSummary: '+8 Celeste Trust, +6 Daniel Trust, +$2,500 stipend',
            relationshipDeltas: { celeste: 8, daniel: 6 },
            reputationDelta: 95,
            cashDelta: 2500,
            setFlags: { celeste_pavilion_design: 'museum_wing' },
            responseLine: 'Sustainable funding keeps Solstice Studio independent for a decade!',
          },
        ],
      },
    ],
    completionCondition: 'Complete Celeste Morgan’s independent site survey at Zenith Lake.',
    rewards: { cash: 3800, reputation: 140, celesteCareerStageUnlock: 2 },
    prerequisites: {},
    isHandcrafted: true,
  },
  {
    id: 'char_maya_solstice_gallery',
    title: 'Character: Maya’s Solstice Cultural Night',
    chapterNumber: 0,
    category: 'character',
    categoryLabel: 'Character Mission · Maya',
    regionLabel: 'Dreamland Entertainment',
    description:
      'Assist Maya in setting up the Solstice Arts Showcase in Dreamland Entertainment, strengthening community culture and Celeste’s circle of friends.',
    cinematicIntro: {
      headline: 'CHARACTER STORY · MAYA',
      subtitle: 'Dreamland Entertainment Cultural Amphitheatre',
      narration: 'Maya is bringing independent island musicians and architects together for an open-air cultural festival.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Maya', 'Celeste Morgan'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Dreamland Entertainment', x: -6600, z: 4600 },
    objectives: [
      {
        id: 'obj_char_maya_1',
        title: 'Deliver lighting rigs to Maya’s Amphitheatre Stage',
        description: 'Visit Dreamland Entertainment Plaza to help Maya open the cultural showcase.',
        locationLabel: 'Dreamland Entertainment',
        coordinates: { x: -6600, y: 0, z: 4600 },
        radius: 170,
        triggersDialogueNodeId: 'dlg_char_maya',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_char_maya',
        speakerId: 'maya',
        speakerName: 'Maya',
        speakerRole: 'Cultural Curator',
        defaultLine: 'You actually showed up with the acoustic panels on time! Celeste was right about you, Phoenix.',
        choices: [
          {
            id: 'char_maya_sponsor_youth',
            label: 'Sponsor free youth workshops for the festival',
            consequenceSummary: '+12 Maya Trust, +6 Celeste Trust, +10 Community',
            relationshipDeltas: { maya: 12, celeste: 6 },
            reputationDelta: 120,
            communityDelta: 10,
            responseLine: 'The entire Sunridge arts guild is cheering your name tonight!',
          },
        ],
      },
    ],
    completionCondition: 'Support Maya’s Solstice Arts Showcase in Dreamland Entertainment.',
    rewards: { cash: 2900, reputation: 125 },
    prerequisites: {},
    isHandcrafted: true,
  },
  {
    id: 'biz_daniel_metrovale_audit',
    title: 'Business: Metrovale Supply Chain Optimization',
    chapterNumber: 0,
    category: 'business',
    categoryLabel: 'Business Mission',
    regionLabel: 'Metrovale City',
    description:
      'Work with Daniel at Metrovale Financial Core to audit commercial inventory pipelines and boost legitimate business profit margins.',
    cinematicIntro: {
      headline: 'BUSINESS OPERATION · METROVALE AUDIT',
      subtitle: 'Metrovale Financial District',
      narration: 'Strong operations beat shortcuts every time. Daniel invites Phoenix to streamline Metrovale’s wholesale network.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Daniel'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Metrovale City', x: -2400, z: -5400 },
    objectives: [
      {
        id: 'obj_biz_daniel_1',
        title: 'Review commercial supply ledgers in Metrovale City',
        description: 'Travel to Metrovale City to complete the commercial logistics audit with Daniel.',
        locationLabel: 'Metrovale City',
        coordinates: { x: -2400, y: 0, z: -5400 },
        radius: 160,
        triggersDialogueNodeId: 'dlg_biz_daniel',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_biz_daniel',
        speakerId: 'daniel',
        speakerName: 'Daniel',
        speakerRole: 'Venture Strategist',
        defaultLine: 'Cutting idle freight transfers saves every commercial owner 14% per week.',
        choices: [
          {
            id: 'biz_daniel_reinvest',
            label: 'Deploy automated wholesale restocking across your empire',
            consequenceSummary: '+10 Daniel Trust, +$5,200 consulting payout',
            relationshipDeltas: { daniel: 10 },
            reputationDelta: 130,
            cashDelta: 5200,
            unlocksBusinessOpportunity: 'Metrovale Automated Wholesale Desk',
            responseLine: 'Smart capital allocation—your commercial properties will run smoother than ever.',
          },
        ],
      },
    ],
    completionCondition: 'Complete the Metrovale supply chain audit with Daniel.',
    rewards: { cash: 5400, reputation: 150 },
    prerequisites: {},
    isHandcrafted: true,
  },
  {
    id: 'prop_veridian_renovation_contract',
    title: 'Property: Veridian & Sunridge Heritage Restoration',
    chapterNumber: 0,
    category: 'property',
    categoryLabel: 'Property Mission',
    regionLabel: 'Vice Bay City',
    description:
      'Inspect residential structural standards at Veridian Lofts and coordinate a high-value property upgrade boosting rental reliability.',
    cinematicIntro: {
      headline: 'PROPERTY MISSION · HERITAGE RESTORATION',
      subtitle: 'Veridian Lofts · Real Estate Excellence',
      narration: 'Well-maintained properties attract reliable tenants and strengthen every neighborhood across Vice Bay.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Veridian Lofts, Vice Bay', x: -34, z: -18 },
    objectives: [
      {
        id: 'obj_prop_veridian_1',
        title: 'Inspect Veridian Lofts façade & residential lobby',
        description: 'Visit Veridian Lofts on Ocean Drive West to approve the eco-glazing renovation.',
        locationLabel: 'Veridian Lofts',
        coordinates: { x: -34, y: 0, z: -18 },
        radius: 12,
        triggersDialogueNodeId: 'dlg_prop_veridian',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_prop_veridian',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Architectural Consultant',
        defaultLine: 'Solar-tinted glass cuts building upkeep while keeping Ocean Drive views crystal clear.',
        choices: [
          {
            id: 'prop_veridian_green_cert',
            label: 'Approve green energy certification for residential properties',
            consequenceSummary: '+6 Celeste Trust, +6 Community, +$4,000 municipal rebate',
            relationshipDeltas: { celeste: 6 },
            reputationDelta: 105,
            cashDelta: 4000,
            communityDelta: 6,
            responseLine: 'Certified green housing—property values and tenant satisfaction both rise!',
          },
        ],
      },
    ],
    completionCondition: 'Inspect Veridian Lofts and approve the property restoration plan.',
    rewards: { cash: 4200, reputation: 130 },
    prerequisites: {},
    isHandcrafted: true,
  },
  {
    id: 'explore_frostpeak_survey',
    title: 'Exploration: Frostpeak & Evergreen Alpine Survey',
    chapterNumber: 0,
    category: 'exploration',
    categoryLabel: 'Exploration Mission',
    regionLabel: 'Frostpeak Mountains & Evergreen Forest',
    description:
      'Chart high-altitude weather beacons between Evergreen Forest and Frostpeak Mountains summit across the northern 500 km² wilderness.',
    cinematicIntro: {
      headline: 'EXPLORATION · ALPINE SURVEY',
      subtitle: 'Evergreen Forest → Frostpeak Mountains',
      narration: 'Few drivers conquer the switchbacks above Evergreen Forest to reach Frostpeak’s snowbound observatory.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Elena'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Evergreen Forest Trailhead', x: -6400, z: -7200 },
    objectives: [
      {
        id: 'obj_explore_1',
        title: 'Log timberline beacon in Evergreen Forest',
        description: 'Visit Evergreen Forest’s northern road checkpoint.',
        locationLabel: 'Evergreen Forest',
        coordinates: { x: -6400, y: 0, z: -7200 },
        radius: 180,
      },
      {
        id: 'obj_explore_2',
        title: 'Sync summit weather station at Frostpeak Mountains',
        description: 'Ascend Frostpeak Pass to calibrate the alpine weather beacon.',
        locationLabel: 'Frostpeak Mountains',
        coordinates: { x: -11400, y: 0, z: -8900 },
        radius: 200,
        triggersDialogueNodeId: 'dlg_explore_elena',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_explore_elena',
        speakerId: 'elena',
        speakerName: 'Elena',
        speakerRole: 'Aviation Captain',
        defaultLine: 'Clear summit telemetry received! Every flight crossing Northpoint now has accurate alpine wind data.',
        choices: [
          {
            id: 'explore_open_data',
            label: 'Publish alpine weather feeds free for all island pilots and hikers',
            consequenceSummary: '+8 Elena Trust, +8 Community',
            relationshipDeltas: { elena: 8 },
            reputationDelta: 125,
            communityDelta: 8,
            responseLine: 'That will save lives every winter season. Outstanding work, explorer!',
          },
        ],
      },
    ],
    completionCondition: 'Log Evergreen Forest and Frostpeak Summit weather beacons.',
    rewards: { cash: 4600, reputation: 160 },
    prerequisites: {},
    isHandcrafted: true,
  },
  {
    id: 'transport_elena_port_charter',
    title: 'Transportation: Port Royale to Eastern Frontier Express',
    chapterNumber: 0,
    category: 'transportation',
    categoryLabel: 'Transportation Mission',
    regionLabel: 'Port Royale Harbor & Eastern Frontier',
    description:
      'Execute an inter-regional maritime and coastal highway cargo relay connecting Port Royale Harbor to the Eastern Frontier cape.',
    cinematicIntro: {
      headline: 'TRANSPORTATION · COASTAL EXPRESS',
      subtitle: 'Port Royale Harbor → Eastern Frontier',
      narration: 'Reliable island logistics connect deep-water container cranes to remote coastal townships.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Elena'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Port Royale Harbor', x: -100, z: 7400 },
    objectives: [
      {
        id: 'obj_trans_1',
        title: 'Load bonded medical & solar cargo at Port Royale Harbor',
        description: 'Visit the deep-water terminal at Port Royale Harbor.',
        locationLabel: 'Port Royale Harbor',
        coordinates: { x: -100, y: 0, z: 7400 },
        radius: 170,
      },
      {
        id: 'obj_trans_2',
        title: 'Deliver express shipment to Eastern Frontier Cape',
        description: 'Drive or charter north-east along the coastal causeway to Eastern Frontier.',
        locationLabel: 'Eastern Frontier',
        coordinates: { x: 1850, y: 0, z: 3200 },
        radius: 180,
        triggersDialogueNodeId: 'dlg_trans_elena',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_trans_elena',
        speakerId: 'elena',
        speakerName: 'Elena',
        speakerRole: 'Charter Captain',
        defaultLine: 'Zero damaged crates and ahead of harbor tide tables—that is elite island logistics.',
        choices: [
          {
            id: 'trans_elena_bonus',
            label: 'Confirm regular weekly Eastern Frontier express runs',
            consequenceSummary: '+10 Elena Trust, +$3,600 express bonus',
            relationshipDeltas: { elena: 10 },
            reputationDelta: 120,
            cashDelta: 3600,
            responseLine: 'Locked on the manifest—our coastal route is officially humming!',
          },
        ],
      },
    ],
    completionCondition: 'Transport bonded cargo from Port Royale Harbor to Eastern Frontier.',
    rewards: { cash: 5200, reputation: 155 },
    prerequisites: {},
    isHandcrafted: true,
  },
  {
    id: 'event_greenfield_storm_relief',
    title: 'Random Event: Greenfield Farms Storm Relief Drop',
    chapterNumber: 0,
    category: 'random_event',
    categoryLabel: 'Random Event · Timed',
    regionLabel: 'Greenfield Farms',
    description:
      'A sudden coastal squall threatens Greenfield Farms’ generator relays. Deliver emergency waterproof parts before the timer runs out—or retry if delayed.',
    cinematicIntro: {
      headline: 'RANDOM EVENT · STORM RELIEF',
      subtitle: 'Greenfield Farms · Timed Emergency Response',
      narration: 'When island weather turns fierce, neighbors step up. Reach Greenfield Farms before the backup batteries fade.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Inspector Adrian'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Greenfield Farms Co-op', x: -3600, z: 6600 },
    objectives: [
      {
        id: 'obj_event_storm_1',
        title: 'Deliver emergency generator relays to Greenfield Farms',
        description: 'Reach Greenfield Farms before the storm countdown expires.',
        locationLabel: 'Greenfield Farms',
        coordinates: { x: -3600, y: 0, z: 6600 },
        radius: 190,
        triggersDialogueNodeId: 'dlg_event_storm',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_event_storm',
        speakerId: 'adrian',
        speakerName: 'Inspector Adrian',
        speakerRole: 'Emergency Coordinator',
        defaultLine: 'Generators are back online! You saved an entire season’s harvest for Greenfield Farms.',
        choices: [
          {
            id: 'event_storm_decline_fee',
            label: 'Wave the emergency service fee for the farming co-op',
            consequenceSummary: '+12 Community, +8 Adrian Trust',
            relationshipDeltas: { adrian: 8 },
            reputationDelta: 140,
            communityDelta: 12,
            responseLine: 'True civic spirit, Phoenix—Greenfield Farms will always stand behind you.',
          },
        ],
      },
    ],
    completionCondition: 'Deliver storm relief relays to Greenfield Farms within the time limit.',
    rewards: { cash: 3400, reputation: 145 },
    prerequisites: {},
    timedSeconds: 240,
    isHandcrafted: true,
  },
  {
    id: 'event_highway_commuter_rescue',
    title: 'Random Event: Ironridge Viaduct Roadside Assist',
    chapterNumber: 0,
    category: 'random_event',
    categoryLabel: 'Random Event',
    regionLabel: 'Vice Bay & Ironridge',
    description:
      'A stranded delivery van near the Vice Bay–Ironridge viaduct needs an alternator jump and safe tow guidance.',
    cinematicIntro: {
      headline: 'RANDOM EVENT · ROADSIDE ASSIST',
      subtitle: 'North Highway Viaduct',
      narration: 'Arjun picked up a distress call on the local mechanic channel along the northern viaduct.',
      audioCue: 'studio',
    },
    requiredCharacters: ['Phoenix Carter', 'Arjun'],
    playableCharacter: 'Phoenix Carter',
    startLocation: { label: 'Vice Bay North Causeway', x: 0, z: -68 },
    objectives: [
      {
        id: 'obj_event_road_1',
        title: 'Reach the stranded commuter at the North Causeway',
        description: 'Head north along Ocean Drive to the I-95 causeway approach.',
        locationLabel: 'North Causeway, Vice Bay',
        coordinates: { x: 0, y: 0, z: -68 },
        radius: 16,
        triggersDialogueNodeId: 'dlg_event_road',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_event_road',
        speakerId: 'arjun',
        speakerName: 'Arjun',
        speakerRole: 'Mechanic Support',
        defaultLine: 'Alternator jump worked on the first crank! Driver is safely back on the road.',
        choices: [
          {
            id: 'event_road_help',
            label: 'Give them a complimentary Apex Bay inspection voucher',
            consequenceSummary: '+6 Arjun Trust, +6 Community',
            relationshipDeltas: { arjun: 6 },
            reputationDelta: 85,
            communityDelta: 6,
            responseLine: 'Good karma travels fast along Route 1!',
          },
        ],
      },
    ],
    completionCondition: 'Assist the stranded driver at the Vice Bay North Causeway.',
    rewards: { cash: 1950, reputation: 95 },
    prerequisites: {},
    isHandcrafted: true,
  },
  {
    id: 'special_island_grand_circuit',
    title: 'Special: The 500 km² Urbanverse Grand Horizon Tour',
    chapterNumber: 0,
    category: 'special',
    categoryLabel: 'Special Mission',
    regionLabel: 'Vice Bay · Metrovale · Zenith Lake',
    description:
      'A commemorative multi-region grand tour celebrating Phoenix Carter and Celeste Morgan’s journey across Vice Bay, Metrovale, and Zenith Lake.',
    cinematicIntro: {
      headline: 'SPECIAL MISSION · GRAND HORIZON TOUR',
      subtitle: 'Three Landmarks Across the 500 km² Island',
      narration:
        'From coastal skyscrapers to highland lakes, celebrate the full sweep of Urbanverse in one unforgettable grand tour.',
      audioCue: 'title',
    },
    requiredCharacters: ['Phoenix Carter', 'Celeste Morgan', 'Elena'],
    playableCharacter: 'Phoenix Carter & Celeste Morgan',
    startLocation: { label: 'Ocean Drive, Vice Bay', x: 0, z: 14 },
    objectives: [
      {
        id: 'obj_spec_1',
        title: 'Check in at Vice Bay Ocean Drive Promenade',
        description: 'Begin the Grand Tour at central Ocean Drive.',
        locationLabel: 'Vice Bay City',
        coordinates: { x: 0, y: 0, z: 14 },
        radius: 16,
      },
      {
        id: 'obj_spec_2',
        title: 'Pass through Metrovale Financial Core',
        description: 'Travel north to Metrovale City’s central boulevard.',
        locationLabel: 'Metrovale City',
        coordinates: { x: -2400, y: 0, z: -5400 },
        radius: 180,
      },
      {
        id: 'obj_spec_3',
        title: 'Conclude the tour at Zenith Lake Overlook',
        description: 'Arrive at the highland overlook at Zenith Lake.',
        locationLabel: 'Zenith Lake',
        coordinates: { x: -10400, y: 0, z: -5350 },
        radius: 180,
        triggersDialogueNodeId: 'dlg_spec_tour',
      },
    ],
    dialogueNodes: [
      {
        id: 'dlg_spec_tour',
        speakerId: 'celeste',
        speakerName: 'Celeste Morgan',
        speakerRole: 'Chief Urban Architect',
        defaultLine: 'From ocean piers to mountain lakes—not a single mile of this 500 km² island feels ordinary with you.',
        choices: [
          {
            id: 'spec_tour_commemorate',
            label: 'Log the commemorative Grand Horizon Explorer plaque',
            consequenceSummary: '+10 Celeste Trust, +10 Community, unlocks Grand Explorer honor',
            relationshipDeltas: { celeste: 10, elena: 8 },
            reputationDelta: 250,
            communityDelta: 10,
            setFlags: { special_grand_tour_complete: 'yes' },
            responseLine: 'Officially inscribed in the Urbanverse Explorers’ Registry!',
          },
        ],
      },
    ],
    completionCondition: 'Visit Vice Bay, Metrovale, and Zenith Lake on the Grand Horizon Tour.',
    rewards: { cash: 10000, reputation: 320 },
    prerequisites: {},
    isHandcrafted: true,
  },
];

// Map MissionDatabase categories cleanly to the 9 Phase 7 mission categories
function mapDatabaseCategoryToPhase7(cat: WorldMissionRecord['category']): CampaignMissionCategory {
  switch (cat) {
    case 'MAIN_STORY':
      return 'main_story';
    case 'BUSINESS_EMPIRE':
      return 'business';
    case 'VEHICLE_TRANSPORT':
    case 'RACING_RECREATIONAL':
      return 'transportation';
    case 'EXPLORATION_DISCOVERY':
      return 'exploration';
    case 'RELATIONSHIP_CELESTE':
    case 'NPC_PERSONAL_STORIES':
      return 'character';
    case 'FARMING_FISHING_RURAL':
    case 'CITY_COMMUNITY':
      return 'property';
    case 'EMERGENCY_PUBLIC_SERVICE':
      return 'random_event';
    case 'SPECIAL_SEASONAL':
      return 'special';
    default:
      return 'side';
  }
}

/**
 * Dynamically hydrates any of the 1,200+ scalable MissionDatabase records into a
 * playable multi-objective mission session with real coordinates, dialogue, choices,
 * failure/retry, and duplicate-reward protection.
 */
export function buildPlayableMissionFromWorldRecord(
  record: WorldMissionRecord
): PlayableCampaignMission {
  const p7Cat = mapDatabaseCategoryToPhase7(record.category);
  const dialogueChoices: CampaignDialogueChoice[] = record.choices
    ? record.choices.map((c) => ({
        id: c.id,
        label: c.label,
        consequenceSummary: c.consequenceSummary,
        relationshipDeltas: {
          celeste: c.trustDeltaCeleste,
          victor: c.underworldLoyaltyDelta,
          daniel: c.businessReputationDelta,
        },
        reputationDelta: Math.max(15, c.businessReputationDelta * 10),
        cashDelta: Math.max(0, c.cashBonus - record.rewardCash),
        underworldDelta: c.underworldLoyaltyDelta,
        communityDelta: c.communityImpactDelta,
        setFlags: { [`world_choice_${record.id}`]: c.id },
        responseLine: `Consequence recorded: ${c.consequenceSummary}.`,
      }))
    : [
        {
          id: `${record.id}_complete_standard`,
          label: `Confirm completion with ${record.giverName}`,
          consequenceSummary: `Completes ${record.title} (+$${record.rewardCash.toLocaleString()})`,
          relationshipDeltas: { daniel: 2 },
          reputationDelta: record.respectReward,
          communityDelta: 2,
          responseLine: `${record.giverName}: Excellent execution across ${record.zoneName}. Payment cleared to your ledger.`,
        },
      ];

  return {
    id: record.id,
    title: record.title,
    chapterNumber: record.chapterNumber ?? 0,
    category: p7Cat,
    categoryLabel: record.categoryLabel,
    regionLabel: record.zoneName,
    description: record.summary,
    cinematicIntro: {
      headline: record.title.toUpperCase(),
      subtitle: `${record.zoneName} · ${record.giverName}`,
      narration: record.summary,
      audioCue: record.category === 'MAIN_STORY' ? 'title' : 'studio',
    },
    requiredCharacters: [record.playableCharacter, record.giverName],
    playableCharacter: record.playableCharacter,
    startLocation: {
      label: record.zoneName,
      x: record.triggerCoordinates.x,
      z: record.triggerCoordinates.z,
    },
    objectives: [
      {
        id: `${record.id}_obj_1`,
        title: record.objectiveSteps[0] ?? `Arrive at ${record.zoneName}`,
        description: `Navigate to the starting marker in ${record.zoneName}.`,
        locationLabel: record.zoneName,
        coordinates: { x: record.triggerCoordinates.x, y: 0, z: record.triggerCoordinates.z },
        radius: 18,
      },
      {
        id: `${record.id}_obj_2`,
        title: record.objectiveSteps[1] ?? `Coordinate with ${record.giverName}`,
        description: `Meet the contact and carry out the assignment objective.`,
        locationLabel: record.zoneName,
        coordinates: {
          x: Math.round((record.triggerCoordinates.x + record.destinationCoordinates.x) / 2),
          y: 0,
          z: Math.round((record.triggerCoordinates.z + record.destinationCoordinates.z) / 2),
        },
        radius: 20,
      },
      {
        id: `${record.id}_obj_3`,
        title: record.objectiveSteps[2] ?? `Complete handoff at destination`,
        description: `Reach the final objective marker and finalize the decision.`,
        locationLabel: record.zoneName,
        coordinates: {
          x: record.destinationCoordinates.x,
          y: 0,
          z: record.destinationCoordinates.z,
        },
        radius: 20,
        triggersDialogueNodeId: `${record.id}_dlg`,
      },
    ],
    dialogueNodes: [
      {
        id: `${record.id}_dlg`,
        speakerId:
          record.category === 'RELATIONSHIP_CELESTE'
            ? 'celeste'
            : record.category === 'CRIMINAL_UNDERWORLD'
              ? 'victor'
              : 'daniel',
        speakerName: record.giverName,
        speakerRole: record.categoryLabel,
        defaultLine: `${record.summary} How do you want to conclude this assignment, Phoenix?`,
        choices: dialogueChoices,
      },
    ],
    completionCondition: `Complete all 3 field objectives and resolve the closing briefing for ${record.title}.`,
    rewards: {
      cash: record.rewardCash,
      reputation: record.respectReward,
    },
    prerequisites: record.chapterNumber ? { minChapter: record.chapterNumber } : {},
    isHandcrafted: false,
  };
}

export function getPlayableCampaignMission(missionId: string): PlayableCampaignMission | null {
  const handcrafted = PLAYABLE_STORY_MISSIONS.find((m) => m.id === missionId);
  if (handcrafted) return handcrafted;
  const worldRec = ALL_1200_MISSIONS.find((m) => m.id === missionId);
  if (worldRec) return buildPlayableMissionFromWorldRecord(worldRec);
  return null;
}

export function evaluateMissionPrerequisites(
  mission: PlayableCampaignMission,
  state: CampaignProgressState
): { unlocked: boolean; reason: string | null } {
  if (mission.prerequisites.minChapter && state.unlockedChapter < mission.prerequisites.minChapter) {
    return {
      unlocked: false,
      reason: `Unlock Chapter ${mission.prerequisites.minChapter} first.`,
    };
  }
  if (mission.prerequisites.requiredMissionIds) {
    for (const reqId of mission.prerequisites.requiredMissionIds) {
      if (!state.completedCampaignMissionIds.includes(reqId)) {
        const reqMission = getPlayableCampaignMission(reqId);
        return {
          unlocked: false,
          reason: `Requires completing "${reqMission?.title ?? reqId}".`,
        };
      }
    }
  }
  if (mission.prerequisites.requiredFlag) {
    const actual = state.decisionFlags[mission.prerequisites.requiredFlag.key];
    if (actual !== mission.prerequisites.requiredFlag.value) {
      return {
        unlocked: false,
        reason: `Requires story branch decision (${mission.prerequisites.requiredFlag.key}).`,
      };
    }
  }
  return { unlocked: true, reason: null };
}

export function getMissionStateForPlayer(
  mission: PlayableCampaignMission,
  state: CampaignProgressState
): CampaignMissionState {
  if (state.activeSession?.missionId === mission.id) {
    if (state.activeSession.status === 'failed') return 'failed';
    if (state.activeSession.status !== 'completed') return 'active';
  }
  if (state.completedCampaignMissionIds.includes(mission.id)) return 'completed';
  if (state.failedMissionIds.includes(mission.id)) return 'failed';
  const prereq = evaluateMissionPrerequisites(mission, state);
  return prereq.unlocked ? 'available' : 'locked';
}

export function resolveContextualDialogueLine(
  node: CampaignDialogueNode,
  state: CampaignProgressState
): string {
  if (node.contextualVariants) {
    for (const v of node.contextualVariants) {
      const flagMatches =
        !v.flagKey || state.decisionFlags[v.flagKey] === v.flagValue;
      const minRelMatches =
        !v.minRelationship ||
        (state.characterRelationships[v.minRelationship.character] ?? 50) >=
          v.minRelationship.score;
      const maxRelMatches =
        !v.maxRelationship ||
        (state.characterRelationships[v.maxRelationship.character] ?? 50) <=
          v.maxRelationship.score;
      if (flagMatches && minRelMatches && maxRelMatches) {
        return v.line;
      }
    }
  }
  return node.defaultLine;
}

export function calculateMissionProgressPercent(
  completedObjectivesCount: number,
  totalObjectivesCount: number
): number {
  if (totalObjectivesCount <= 0) return 0;
  return Math.max(
    0,
    Math.min(100, Math.round((completedObjectivesCount / totalObjectivesCount) * 100))
  );
}

export function calculateChapterProgressSummary(state: CampaignProgressState): Array<{
  chapterNumber: number;
  title: string;
  unlocked: boolean;
  completedCount: number;
  totalHandcraftedCount: number;
  progressPercent: number;
}> {
  return TEN_STORY_CHAPTERS.map((ch) => {
    const chMissions = PLAYABLE_STORY_MISSIONS.filter(
      (m) => m.category === 'main_story' && m.chapterNumber === ch.chapterNumber
    );
    const completedCount = chMissions.filter((m) =>
      state.completedCampaignMissionIds.includes(m.id)
    ).length;
    return {
      chapterNumber: ch.chapterNumber,
      title: ch.title,
      unlocked: state.unlockedChapter >= ch.chapterNumber,
      completedCount,
      totalHandcraftedCount: chMissions.length,
      progressPercent: calculateMissionProgressPercent(completedCount, chMissions.length),
    };
  });
}

export interface EndingEligibilityStatus {
  ending: CampaignEndingDefinition;
  eligible: boolean;
  isCurrentProjected: boolean;
  matchScore: number; // 0..100
  requirementsSummary: string;
}

export function evaluateAll16CampaignEndings(params: {
  campaignState: CampaignProgressState;
  netWorthDollars: number;
  legitimateBusinessesOwned: number;
  ownedPropertiesCount: number;
  celesteRelationshipScore: number;
  underworldLoyaltyScore: number;
  communityStandingScore: number;
  cooperatedWithInspectorAdrian: boolean;
  discoveredDistrictsCount: number;
  legalStatus?: string;
  outstandingFines?: number;
}): {
  projectedEnding: CampaignEndingDefinition;
  allEndings: EndingEligibilityStatus[];
} {
  const {
    campaignState,
    netWorthDollars,
    legitimateBusinessesOwned,
    ownedPropertiesCount,
    celesteRelationshipScore,
    underworldLoyaltyScore,
    communityStandingScore,
    cooperatedWithInspectorAdrian,
    discoveredDistrictsCount,
    legalStatus,
    outstandingFines,
  } = params;
  const rel = campaignState.characterRelationships;
  const flags = campaignState.decisionFlags;

  const rules: Array<{
    endingIndex: number;
    eligible: boolean;
    matchScore: number;
    requirementsSummary: string;
  }> = [
    {
      endingIndex: 0, // Ending 01 — True Golden Ending
      eligible:
        celesteRelationshipScore >= 75 &&
        legitimateBusinessesOwned >= 3 &&
        underworldLoyaltyScore <= 30 &&
        netWorthDollars >= 150000 &&
        flags.turning_point_choice !== 'syndicate_crown',
      matchScore: Math.round(
        (Math.min(1, celesteRelationshipScore / 75) +
          Math.min(1, legitimateBusinessesOwned / 3) +
          (underworldLoyaltyScore <= 30 ? 1 : 0.3) +
          Math.min(1, netWorthDollars / 150000)) *
          25
      ),
      requirementsSummary: 'Celeste ≥ 75%, Businesses ≥ 3, Net Worth ≥ $150k, Underworld ≤ 30%',
    },
    {
      endingIndex: 1, // Ending 02 — Architects of a New Horizon
      eligible:
        celesteRelationshipScore >= 70 &&
        communityStandingScore >= 75 &&
        campaignState.celesteCareerStage >= 3 &&
        underworldLoyaltyScore <= 35,
      matchScore: Math.round(
        (Math.min(1, celesteRelationshipScore / 70) +
          Math.min(1, communityStandingScore / 75) +
          Math.min(1, campaignState.celesteCareerStage / 3)) *
          33.3
      ),
      requirementsSummary: 'Celeste ≥ 70%, Celeste Career Stage ≥ 3, Community ≥ 75%, Underworld ≤ 35%',
    },
    {
      endingIndex: 2, // Ending 03 — Quiet Freedom Above Mirror Lake
      eligible:
        celesteRelationshipScore >= 65 &&
        underworldLoyaltyScore <= 40 &&
        (flags.turning_point_choice === 'alpine_freedom' || ownedPropertiesCount >= 2),
      matchScore: Math.round(
        (Math.min(1, celesteRelationshipScore / 65) +
          (underworldLoyaltyScore <= 40 ? 1 : 0.3) +
          (flags.turning_point_choice === 'alpine_freedom' ? 1 : 0.5)) *
          33.3
      ),
      requirementsSummary: 'Celeste ≥ 65%, Underworld ≤ 40%, Choose Alpine Independence or ≥ 2 Properties',
    },
    {
      endingIndex: 3, // Ending 04 — The Lonely Tower in Metrovale
      eligible:
        netWorthDollars >= 250000 &&
        legitimateBusinessesOwned >= 4 &&
        celesteRelationshipScore < 45,
      matchScore: Math.round(
        (Math.min(1, netWorthDollars / 250000) +
          Math.min(1, legitimateBusinessesOwned / 4) +
          (celesteRelationshipScore < 45 ? 1 : 0.2)) *
          33.3
      ),
      requirementsSummary: 'Net Worth ≥ $250k, Businesses ≥ 4, Celeste Relationship < 45%',
    },
    {
      endingIndex: 4, // Ending 05 — Crown of the Shadow Harbour
      eligible:
        (underworldLoyaltyScore >= 75 || flags.turning_point_choice === 'syndicate_crown') &&
        celesteRelationshipScore < 45,
      matchScore: Math.round(
        (Math.min(1, underworldLoyaltyScore / 75) +
          (flags.turning_point_choice === 'syndicate_crown' ? 1 : 0.3) +
          (celesteRelationshipScore < 45 ? 1 : 0.2)) *
          33.3
      ),
      requirementsSummary: 'Claim Victor’s Syndicate Crown or Underworld ≥ 75%, Celeste < 45%',
    },
    {
      endingIndex: 5, // Ending 06 — Walking the Razor's Edge
      eligible: underworldLoyaltyScore >= 50 && legitimateBusinessesOwned >= 2,
      matchScore: Math.round(
        (Math.min(1, underworldLoyaltyScore / 50) + Math.min(1, legitimateBusinessesOwned / 2)) * 50
      ),
      requirementsSummary: 'Underworld Loyalty ≥ 50% alongside ≥ 2 Legitimate Businesses',
    },
    {
      endingIndex: 6, // Ending 07 — The Clean Harbor Accord
      eligible:
        (cooperatedWithInspectorAdrian || flags.turning_point_choice === 'lawful_accord') &&
        rel.adrian >= 65 &&
        underworldLoyaltyScore <= 25 &&
        (typeof outstandingFines !== 'number' || outstandingFines <= 2500) &&
        legalStatus !== 'Court Summons',
      matchScore: Math.round(
        (Math.min(1, rel.adrian / 65) +
          (cooperatedWithInspectorAdrian ? 1 : 0.2) +
          (underworldLoyaltyScore <= 25 ? 1 : 0.3)) *
          33.3
      ),
      requirementsSummary: 'Cooperate with Inspector Adrian (Trust ≥ 65%), Underworld ≤ 25%, Clean Civic Standing',
    },
    {
      endingIndex: 7, // Ending 08 — Wings & Sails Across the Frontier
      eligible:
        rel.elena >= 70 &&
        (flags.ch09_frontier_specialty === 'transport_pioneer' || legitimateBusinessesOwned >= 2),
      matchScore: Math.round(
        (Math.min(1, rel.elena / 70) +
          (flags.ch09_frontier_specialty === 'transport_pioneer' ? 1 : 0.5)) *
          50
      ),
      requirementsSummary: 'Elena Trust ≥ 70% & Pioneer Island Transport / ≥ 2 Businesses',
    },
    {
      endingIndex: 8, // Ending 09 — Never Forgot Where He Started
      eligible:
        communityStandingScore >= 70 &&
        (flags.ch09_legacy_focus === 'community_housing' || rel.maya >= 65),
      matchScore: Math.round(
        (Math.min(1, communityStandingScore / 70) + Math.min(1, rel.maya / 65)) * 50
      ),
      requirementsSummary: 'Community Standing ≥ 70% & Sunridge Housing / Maya Trust ≥ 65%',
    },
    {
      endingIndex: 9, // Ending 10 — Apex Grand Prix Champion
      eligible:
        rel.arjun >= 82 &&
        (flags.ch09_frontier_specialty === 'motorsport_legend' ||
          campaignState.completedCampaignMissionIds.includes('side_arjun_drift_calibration')),
      matchScore: Math.round(
        (Math.min(1, rel.arjun / 82) +
          (flags.ch09_frontier_specialty === 'motorsport_legend' ? 1 : 0.5)) *
          50
      ),
      requirementsSummary: 'Arjun Trust ≥ 82% & Back Apex Motorsport Championship',
    },
    {
      endingIndex: 10, // Ending 11 — Ashes on the Causeway
      eligible: underworldLoyaltyScore >= 65 && communityStandingScore < 35,
      matchScore: Math.round(
        (Math.min(1, underworldLoyaltyScore / 65) + (communityStandingScore < 35 ? 1 : 0.2)) * 50
      ),
      requirementsSummary: 'Underworld ≥ 65% while Community Standing drops below 35%',
    },
    {
      endingIndex: 11, // Ending 12 — The Sterling Merger
      eligible:
        flags.ch06_richard_outcome === 'merged_with_richard' ||
        (rel.richard >= 45 && netWorthDollars >= 120000),
      matchScore: Math.round(
        ((flags.ch06_richard_outcome === 'merged_with_richard' ? 1 : Math.min(1, rel.richard / 45)) +
          Math.min(1, netWorthDollars / 120000)) *
          50
      ),
      requirementsSummary: 'Sign Sterling Apex Merger Pact with Richard & Net Worth ≥ $120k',
    },
    {
      endingIndex: 12, // Ending 13 — Redemption by the Water
      eligible:
        celesteRelationshipScore >= 55 &&
        flags.ch01_victor_offer === 'accepted' &&
        flags.ch05_honesty_choice === 'total_honesty',
      matchScore: Math.round(
        (Math.min(1, celesteRelationshipScore / 55) +
          (flags.ch01_victor_offer === 'accepted' ? 1 : 0.3) +
          (flags.ch05_honesty_choice === 'total_honesty' ? 1 : 0.3)) *
          33.3
      ),
      requirementsSummary: 'Start with Victor’s retainer, choose Total Honesty in Ch 5, Celeste ≥ 55%',
    },
    {
      endingIndex: 13, // Ending 14 — Golden Harvest of the Eastern Frontier
      eligible:
        flags.ch09_legacy_focus === 'frontier_agribusiness' && rel.daniel >= 65,
      matchScore: Math.round(
        ((flags.ch09_legacy_focus === 'frontier_agribusiness' ? 1 : 0.3) +
          Math.min(1, rel.daniel / 65)) *
          50
      ),
      requirementsSummary: 'Choose Frontier Agribusiness Charter in Ch 9 & Daniel Trust ≥ 65%',
    },
    {
      endingIndex: 14, // Ending 15 — The Ghost Ledger
      eligible: cooperatedWithInspectorAdrian && underworldLoyaltyScore >= 45 && rel.adrian >= 60,
      matchScore: Math.round(
        ((cooperatedWithInspectorAdrian ? 1 : 0.2) +
          Math.min(1, underworldLoyaltyScore / 45) +
          Math.min(1, rel.adrian / 60)) *
          33.3
      ),
      requirementsSummary: 'Cooperate undercover with Inspector Adrian (≥ 60%) while Underworld ≥ 45%',
    },
    {
      endingIndex: 15, // Ending 16 — Citizen of Every Mile (Always reachable Explorer fallback)
      eligible:
        discoveredDistrictsCount >= 3 ||
        flags.special_grand_tour_complete === 'yes',
      matchScore: Math.min(100, Math.round((discoveredDistrictsCount / 10) * 100 + 25)),
      requirementsSummary: 'Explore Urbanverse’s 500 km² regions & complete the Grand Horizon Tour',
    },
  ];

  // Pick highest-priority eligible ending (specific story outcomes beat generic fallback)
  const priorityOrder = [0, 1, 6, 4, 3, 11, 12, 13, 9, 7, 8, 2, 14, 5, 10, 15];
  let projectedIdx = 15;
  for (const idx of priorityOrder) {
    if (rules[idx].eligible) {
      projectedIdx = idx;
      break;
    }
  }

  const projectedEnding = SIXTEEN_CAMPAIGN_ENDINGS[projectedIdx];
  const allEndings: EndingEligibilityStatus[] = rules.map((r) => ({
    ending: SIXTEEN_CAMPAIGN_ENDINGS[r.endingIndex],
    eligible: r.eligible,
    isCurrentProjected: r.endingIndex === projectedIdx,
    matchScore: Math.max(0, Math.min(100, r.matchScore)),
    requirementsSummary: r.requirementsSummary,
  }));

  return { projectedEnding, allEndings };
}

// =============================================================================
// PHASE 7 CAMPAIGN SAVE / LOAD SNAPSHOT (LOCAL + CLOUD BRIDGE + NODE FALLBACK)
// =============================================================================
export interface Phase7CampaignSaveSnapshot {
  unlockedChapter: number;
  completedCampaignMissionIds: string[];
  rewardedMissionIds: string[];
  failedMissionIds: string[];
  characterRelationships: Record<StoryCharacterId, number>;
  celesteCareerStage: number;
  decisionFlags: Record<string, string>;
  unlockedBusinessOpportunities: string[];
  dialogueLog: CampaignProgressState['dialogueLog'];
  activeSession: ActiveCampaignSession | null;
  completedWorldMissionIds: string[];
  celesteRelationshipScore: number;
  underworldLoyaltyScore: number;
  communityStandingScore: number;
  cooperatedWithInspectorAdrian: boolean;
}

const PHASE7_STORAGE_KEY = 'urbanverse_phase7_campaign_v1';
let memoryPhase7Snapshot: Phase7CampaignSaveSnapshot | null = null;

export function savePhase7CampaignSnapshot(snapshot: Phase7CampaignSaveSnapshot): void {
  memoryPhase7Snapshot = JSON.parse(JSON.stringify(snapshot)) as Phase7CampaignSaveSnapshot;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PHASE7_STORAGE_KEY, JSON.stringify(snapshot));
    }
  } catch {
    // ignore quota errors
  }
}

export function parsePhase7CampaignSnapshot(rawJson: string | null): Phase7CampaignSaveSnapshot | null {
  if (!rawJson || typeof rawJson !== 'string') return null;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (
      typeof parsed.unlockedChapter !== 'number' ||
      !Number.isFinite(parsed.unlockedChapter) ||
      !Array.isArray(parsed.completedCampaignMissionIds) ||
      !Array.isArray(parsed.rewardedMissionIds) ||
      !Array.isArray(parsed.failedMissionIds) ||
      typeof parsed.characterRelationships !== 'object' ||
      parsed.characterRelationships === null ||
      Array.isArray(parsed.characterRelationships) ||
      typeof parsed.celesteCareerStage !== 'number' ||
      !Number.isFinite(parsed.celesteCareerStage) ||
      typeof parsed.decisionFlags !== 'object' ||
      parsed.decisionFlags === null ||
      Array.isArray(parsed.decisionFlags) ||
      !Array.isArray(parsed.unlockedBusinessOpportunities) ||
      !Array.isArray(parsed.dialogueLog) ||
      !Array.isArray(parsed.completedWorldMissionIds) ||
      typeof parsed.celesteRelationshipScore !== 'number' ||
      !Number.isFinite(parsed.celesteRelationshipScore) ||
      typeof parsed.underworldLoyaltyScore !== 'number' ||
      !Number.isFinite(parsed.underworldLoyaltyScore) ||
      typeof parsed.communityStandingScore !== 'number' ||
      !Number.isFinite(parsed.communityStandingScore) ||
      typeof parsed.cooperatedWithInspectorAdrian !== 'boolean'
    ) {
      return null;
    }

    return {
      unlockedChapter: Math.max(1, Math.min(10, Math.floor(parsed.unlockedChapter))),
      completedCampaignMissionIds: parsed.completedCampaignMissionIds.filter(
        (v): v is string => typeof v === 'string'
      ),
      rewardedMissionIds: parsed.rewardedMissionIds.filter(
        (v): v is string => typeof v === 'string'
      ),
      failedMissionIds: parsed.failedMissionIds.filter((v): v is string => typeof v === 'string'),
      characterRelationships: parsed.characterRelationships as Record<StoryCharacterId, number>,
      celesteCareerStage: Math.max(1, Math.floor(parsed.celesteCareerStage)),
      decisionFlags: parsed.decisionFlags as Record<string, string>,
      unlockedBusinessOpportunities: parsed.unlockedBusinessOpportunities.filter(
        (v): v is string => typeof v === 'string'
      ),
      dialogueLog: parsed.dialogueLog as CampaignProgressState['dialogueLog'],
      activeSession:
        parsed.activeSession && typeof parsed.activeSession === 'object' && !Array.isArray(parsed.activeSession)
          ? (parsed.activeSession as ActiveCampaignSession)
          : null,
      completedWorldMissionIds: parsed.completedWorldMissionIds.filter(
        (v): v is string => typeof v === 'string'
      ),
      celesteRelationshipScore: Math.max(0, Math.min(100, parsed.celesteRelationshipScore)),
      underworldLoyaltyScore: Math.max(0, Math.min(100, parsed.underworldLoyaltyScore)),
      communityStandingScore: Math.max(0, Math.min(100, parsed.communityStandingScore)),
      cooperatedWithInspectorAdrian: parsed.cooperatedWithInspectorAdrian,
    };
  } catch {
    return null;
  }
}

export function loadPhase7CampaignSnapshot(): Phase7CampaignSaveSnapshot | null {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(PHASE7_STORAGE_KEY);
      const validated = parsePhase7CampaignSnapshot(raw);
      if (validated) {
        return validated;
      }
    }
  } catch {
    // ignore parse errors
  }
  return memoryPhase7Snapshot
    ? (JSON.parse(JSON.stringify(memoryPhase7Snapshot)) as Phase7CampaignSaveSnapshot)
    : null;
}
