// ============================================================================
// PHASE 99 — ADVANCED NPC LIFE STORIES, PERSONAL HISTORY & BACKGROUND SIM
// Structured personal histories for named cast + deterministic seeded records
// for 600,000 identities, chronological life timeline with deduplication,
// independent background progression (never instant chaos), personal storyline
// stages, progressive player discovery gated by familiarity, and compact save.
// ============================================================================

export type LifeEventKind =
  | 'started_job'
  | 'moved_home'
  | 'met_friend'
  | 'learned_skill'
  | 'attended_event'
  | 'achieved_goal'
  | 'birthday'
  | 'community_gathering'
  | 'business_milestone'
  | 'story_milestone';

export interface LifeTimelineEvent {
  eventId: string;
  dedupeKey: string;
  npcId: string;
  kind: LifeEventKind;
  dayNumber: number;
  summary: string;
  relatedActorId: string | null;
  settlementId: string;
}

export interface PersonalStorylineState {
  storylineId: string;
  title: string;
  stage: number; // 0..maxStage
  maxStage: number;
  stageSummary: string;
  nextMilestoneDay: number;
  completed: boolean;
}

export interface NpcLifeHistoryRecord {
  npcId: string;
  displayName: string;
  hometownSettlementId: string;
  education: string;
  familySummary: string;
  occupationHistory: string[];
  achievements: string[];
  interests: string[];
  ambition: string;
  timeline: LifeTimelineEvent[];
  storyline: PersonalStorylineState;
  isNamedDetailed: boolean;
}

export interface CompactLifeStoriesSaveSnapshot {
  version: 1;
  records: NpcLifeHistoryRecord[];
  lastProgressedDay: number;
}

const HOMETOWNS = [
  'vice_bay_city',
  'metrovale_city',
  'sunridge_hills',
  'riverview_town',
  'oceanview_bay',
  'greenfield_farms',
];
const EDUCATIONS = [
  'Horizon Coastal College',
  'Metrovale Institute of Technology',
  'Sunridge Trades Academy',
  'Urbanverse Civic University',
  'Port Royale Maritime School',
];
const AMBITIONS = [
  'earn a senior leadership position',
  'mentor younger colleagues across Vice Bay',
  'launch an independent neighborhood studio',
  'save enough to upgrade into a sea-view residence',
  'document every district on Urbanverse Island',
  'bring local communities together through annual events',
];

function hashStr(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

const NAMED_HISTORIES: Record<string, () => NpcLifeHistoryRecord> = {
  phoenix_carter: () => ({
    npcId: 'phoenix_carter',
    displayName: 'Phoenix Carter',
    hometownSettlementId: 'vice_bay_city',
    education: 'Horizon Coastal College',
    familySummary: 'Independent roots across coastal Vice Bay.',
    occupationHistory: ['Freelance Driver & Navigator', 'Vice Bay Explorer'],
    achievements: ['Completed initial coastal orientation across Ocean Drive'],
    interests: ['driving', 'coastal exploration', 'photography'],
    ambition: 'chart a lasting future across Urbanverse Island alongside Celeste',
    timeline: [
      {
        eventId: 'evt_phoenix_0',
        dedupeKey: 'phoenix_arrival_vb',
        npcId: 'phoenix_carter',
        kind: 'story_milestone',
        dayNumber: 1,
        summary: 'Arrived along Ocean Drive Promenade to begin the Vice Bay chapter.',
        relatedActorId: 'celeste_morgan',
        settlementId: 'vice_bay_city',
      },
    ],
    storyline: {
      storylineId: 'sl_phoenix_horizon',
      title: 'Island Horizons',
      stage: 0,
      maxStage: 4,
      stageSummary: 'Getting grounded across Vice Bay and coordinating leads with Celeste.',
      nextMilestoneDay: 4,
      completed: false,
    },
    isNamedDetailed: true,
  }),
  celeste_morgan: () => ({
    npcId: 'celeste_morgan',
    displayName: 'Celeste Morgan',
    hometownSettlementId: 'oceanview_bay',
    education: 'Metrovale Institute of Technology',
    familySummary: 'Close-knit family near Oceanview Bay; mentored by Prof. Hannah Chen.',
    occupationHistory: ['Radio Systems Intern', 'Communications Specialist'],
    achievements: ['Established the Vice Bay coastal telemetry relay'],
    interests: ['sketching', 'astronomy', 'waterfront cafés'],
    ambition: 'keep communications reliable and help Phoenix uncover the island network',
    timeline: [
      {
        eventId: 'evt_celeste_0',
        dedupeKey: 'celeste_relay_launch',
        npcId: 'celeste_morgan',
        kind: 'started_job',
        dayNumber: -30,
        summary: 'Started full-time communications specialist role covering Vice Bay.',
        relatedActorId: 'npc_hannah_chen',
        settlementId: 'vice_bay_city',
      },
      {
        eventId: 'evt_celeste_1',
        dedupeKey: 'celeste_phoenix_team',
        npcId: 'celeste_morgan',
        kind: 'met_friend',
        dayNumber: 1,
        summary: 'Synced comms channels with Phoenix Carter along Marina Pier.',
        relatedActorId: 'phoenix_carter',
        settlementId: 'vice_bay_city',
      },
    ],
    storyline: {
      storylineId: 'sl_celeste_signal',
      title: 'Clear Signal',
      stage: 1,
      maxStage: 4,
      stageSummary: 'Monitoring harbor and district relays for subtle schedule anomalies.',
      nextMilestoneDay: 5,
      completed: false,
    },
    isNamedDetailed: true,
  }),
  npc_maya_lin: () => ({
    npcId: 'npc_maya_lin',
    displayName: 'Maya Lin',
    hometownSettlementId: 'zenith_lake',
    education: 'Port Royale Maritime School',
    familySummary: 'Sister to naval architect Kai Lin; close confidante to Celeste Morgan.',
    occupationHistory: ['Hydrographic Analyst', 'Marine Telemetry Architect'],
    achievements: ['Upgraded tidal monitoring buoys along Vice Bay Harbour'],
    interests: ['coastal engineering', 'morning coffee', 'sailing'],
    ambition: 'connect every harbor sensor network across the island',
    timeline: [
      {
        eventId: 'evt_maya_0',
        dedupeKey: 'maya_harbour_role',
        npcId: 'npc_maya_lin',
        kind: 'started_job',
        dayNumber: -90,
        summary: 'Appointed Marine Telemetry Architect at Vice Bay Harbour.',
        relatedActorId: 'celeste_morgan',
        settlementId: 'vice_bay_city',
      },
    ],
    storyline: {
      storylineId: 'sl_maya_tides',
      title: 'Quiet Tides',
      stage: 0,
      maxStage: 3,
      stageSummary: 'Calibrating harbor sensors after coastal weather swings.',
      nextMilestoneDay: 6,
      completed: false,
    },
    isNamedDetailed: true,
  }),
  npc_arjun_mehta: () => ({
    npcId: 'npc_arjun_mehta',
    displayName: 'Arjun Mehta',
    hometownSettlementId: 'sunridge_hills',
    education: 'Sunridge Trades Academy',
    familySummary: 'Cousin to Dev Kapoor; mentors apprentice mechanics from Sunridge.',
    occupationHistory: ['Performance Technician', 'Senior Automotive Curator'],
    achievements: ['Restored a classic grand tourer for the Apex Showroom display'],
    interests: ['classic cars', 'weekend canyon drives', 'espresso'],
    ambition: 'open an independent coastal restoration bay in Vice Bay',
    timeline: [
      {
        eventId: 'evt_arjun_0',
        dedupeKey: 'arjun_apex_start',
        npcId: 'npc_arjun_mehta',
        kind: 'started_job',
        dayNumber: -120,
        summary: 'Joined Apex Luxury Showroom as Senior Automotive Curator.',
        relatedActorId: 'npc_dev_kapoor',
        settlementId: 'vice_bay_city',
      },
    ],
    storyline: {
      storylineId: 'sl_arjun_garage',
      title: 'Restoration Row',
      stage: 0,
      maxStage: 3,
      stageSummary: 'Planning an apprentice showcase for Sunridge mechanics.',
      nextMilestoneDay: 7,
      completed: false,
    },
    isNamedDetailed: true,
  }),
  npc_sofia_rossi: () => ({
    npcId: 'npc_sofia_rossi',
    displayName: 'Chef Sofia Rossi',
    hometownSettlementId: 'greenfield_farms',
    education: 'Urbanverse Civic University',
    familySummary: 'Sister to orchardist Marco Rossi; sources organic produce from Greenfield Farms.',
    occupationHistory: ['Sous Chef', 'Head Chef at Solstice Bay Restaurant'],
    achievements: ['Launched the seasonal farm-to-pier coastal tasting menu'],
    interests: ['coastal cooking', 'botanical herbs', 'live acoustic nights'],
    ambition: 'host a yearly harvest supper connecting farms and the waterfront',
    timeline: [
      {
        eventId: 'evt_sofia_0',
        dedupeKey: 'sofia_menu_launch',
        npcId: 'npc_sofia_rossi',
        kind: 'business_milestone',
        dayNumber: -45,
        summary: 'Opened the seasonal tasting menu at Solstice Bay Restaurant.',
        relatedActorId: 'npc_meera_patel',
        settlementId: 'vice_bay_city',
      },
    ],
    storyline: {
      storylineId: 'sl_sofia_harvest',
      title: 'Harbor Harvest',
      stage: 0,
      maxStage: 3,
      stageSummary: 'Organizing fresh coastal produce deliveries with Greenfield Farms.',
      nextMilestoneDay: 8,
      completed: false,
    },
    isNamedDetailed: true,
  }),
};

export function createSeededLifeHistory(
  npcId: string,
  displayName = npcId,
  occupation = 'Resident',
  settlementId = 'vice_bay_city'
): NpcLifeHistoryRecord {
  const namedFactory = NAMED_HISTORIES[npcId];
  if (namedFactory) return namedFactory();

  const h = hashStr(npcId);
  return {
    npcId,
    displayName,
    hometownSettlementId: HOMETOWNS[h % HOMETOWNS.length],
    education: EDUCATIONS[(h >>> 4) % EDUCATIONS.length],
    familySummary: (h & 1) === 0 ? 'Lives with close family ties nearby.' : 'Maintains an independent household with local friends.',
    occupationHistory: [`Junior ${occupation}`, occupation],
    achievements: [`Completed first year living in ${settlementId.replace(/_/g, ' ')}`],
    interests: ['local walks', 'music'],
    ambition: AMBITIONS[(h >>> 8) % AMBITIONS.length],
    timeline: [
      {
        eventId: `evt_${(h & 0xffff).toString(16)}_0`,
        dedupeKey: `start_${npcId}`,
        npcId,
        kind: 'started_job',
        dayNumber: -((h % 240) + 15),
        summary: `Began working as ${occupation} in ${settlementId.replace(/_/g, ' ')}.`,
        relatedActorId: null,
        settlementId,
      },
    ],
    storyline: {
      storylineId: `sl_${npcId}`,
      title: 'Everyday Momentum',
      stage: 0,
      maxStage: 2,
      stageSummary: `Pursuing a steady life and goal to ${AMBITIONS[(h >>> 8) % AMBITIONS.length]}.`,
      nextMilestoneDay: 10 + (h % 14),
      completed: false,
    },
    isNamedDetailed: false,
  };
}

export class NpcLifeStoriesManager {
  private readonly records = new Map<string, NpcLifeHistoryRecord>();
  private lastProgressedDay = 0;
  private readonly maxRecords = 220;
  private readonly maxTimelinePerNpc = 14;

  constructor() {
    for (const key of Object.keys(NAMED_HISTORIES)) {
      this.records.set(key, NAMED_HISTORIES[key]());
    }
  }

  public getOrCreateHistory(
    npcId: string,
    displayName = npcId,
    occupation = 'Resident',
    settlementId = 'vice_bay_city'
  ): NpcLifeHistoryRecord {
    let rec = this.records.get(npcId);
    if (!rec) {
      if (this.records.size >= this.maxRecords) {
        for (const [k, v] of this.records.entries()) {
          if (!v.isNamedDetailed) {
            this.records.delete(k);
            break;
          }
        }
      }
      rec = createSeededLifeHistory(npcId, displayName, occupation, settlementId);
      this.records.set(npcId, rec);
    }
    return rec;
  }

  public recordLifeEvent(event: Omit<LifeTimelineEvent, 'eventId'>): boolean {
    const rec = this.getOrCreateHistory(event.npcId);
    if (rec.timeline.some((e) => e.dedupeKey === event.dedupeKey)) {
      return false;
    }
    rec.timeline.push({
      ...event,
      eventId: `evt_${event.npcId}_${rec.timeline.length}_${event.dayNumber}`,
    });
    rec.timeline.sort((a, b) => a.dayNumber - b.dayNumber);
    if (rec.timeline.length > this.maxTimelinePerNpc) {
      rec.timeline.splice(0, rec.timeline.length - this.maxTimelinePerNpc);
    }
    return true;
  }

  /**
   * Advances independent background life progression when game days advance.
   * Deterministic and idempotent per day number (no instant random spam).
   */
  public advanceBackgroundDay(currentDay: number): { eventsAdded: number; storylinesAdvanced: number } {
    const dayInt = Math.floor(currentDay);
    if (dayInt <= this.lastProgressedDay) {
      return { eventsAdded: 0, storylinesAdvanced: 0 };
    }
    let eventsAdded = 0;
    let storylinesAdvanced = 0;

    for (const rec of this.records.values()) {
      if (!rec.storyline.completed && dayInt >= rec.storyline.nextMilestoneDay) {
        rec.storyline.stage = Math.min(rec.storyline.maxStage, rec.storyline.stage + 1);
        rec.storyline.completed = rec.storyline.stage >= rec.storyline.maxStage;
        rec.storyline.nextMilestoneDay = dayInt + 6;
        storylinesAdvanced++;
        const added = this.recordLifeEvent({
          dedupeKey: `sl_${rec.storyline.storylineId}_stage_${rec.storyline.stage}`,
          npcId: rec.npcId,
          kind: rec.storyline.completed ? 'achieved_goal' : 'community_gathering',
          dayNumber: dayInt,
          summary: rec.storyline.completed
            ? `Completed personal goal: ${rec.ambition}.`
            : `Progressed storyline "${rec.storyline.title}" to chapter ${rec.storyline.stage}.`,
          relatedActorId: null,
          settlementId: rec.hometownSettlementId,
        });
        if (added) eventsAdded++;
      }
    }

    this.lastProgressedDay = dayInt;
    return { eventsAdded, storylinesAdvanced };
  }

  /**
   * Progressively reveals an NPC's personal history based on familiarity (0..100)
   * so players discover stories organically rather than all at once.
   */
  public getDiscoverableSnippet(npcId: string, familiarity0to100: number): string {
    const rec = this.getOrCreateHistory(npcId);
    if (familiarity0to100 < 25) {
      return `${rec.displayName} prefers to keep things light for now — you know they're working toward a personal goal.`;
    }
    if (familiarity0to100 < 55) {
      const hometown = rec.hometownSettlementId
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
      return `${rec.displayName} originally comes from ${hometown} and studied at ${rec.education}.`;
    }
    if (familiarity0to100 < 80) {
      return `${rec.displayName} wants to ${rec.ambition}. Family note: ${rec.familySummary}`;
    }
    const latest = rec.timeline[rec.timeline.length - 1];
    return `${rec.displayName} trusts you with their story: "${rec.storyline.title}" (${rec.storyline.stage}/${rec.storyline.maxStage}). ${latest ? `Latest: ${latest.summary}` : ''}`;
  }

  public getStats(): { trackedHistories: number; namedDetailedCount: number; totalTimelineEvents: number; lastProgressedDay: number } {
    let namedDetailedCount = 0;
    let totalTimelineEvents = 0;
    for (const r of this.records.values()) {
      if (r.isNamedDetailed) namedDetailedCount++;
      totalTimelineEvents += r.timeline.length;
    }
    return {
      trackedHistories: this.records.size,
      namedDetailedCount,
      totalTimelineEvents,
      lastProgressedDay: this.lastProgressedDay,
    };
  }

  public exportCompactSnapshot(): CompactLifeStoriesSaveSnapshot {
    return {
      version: 1,
      lastProgressedDay: this.lastProgressedDay,
      records: Array.from(this.records.values()).slice(0, this.maxRecords),
    };
  }

  public importCompactSnapshot(snap: CompactLifeStoriesSaveSnapshot | null | undefined): boolean {
    if (!snap || snap.version !== 1 || !Array.isArray(snap.records)) return false;
    this.lastProgressedDay = Number.isFinite(snap.lastProgressedDay) ? snap.lastProgressedDay : 0;
    for (const r of snap.records.slice(0, this.maxRecords)) {
      if (
        !r ||
        typeof r.npcId !== 'string' ||
        !r.npcId ||
        !Array.isArray(r.timeline) ||
        !r.storyline ||
        typeof r.storyline !== 'object'
      ) {
        continue;
      }
      this.records.set(r.npcId, {
        ...r,
        timeline: r.timeline.slice(-this.maxTimelinePerNpc),
      });
    }
    return true;
  }
}
