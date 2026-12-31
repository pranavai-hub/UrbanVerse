import { PlayableCharacterId } from '../../types/game';
import { CHARACTER_DISPLAY_NAMES } from '../characters/characterMigration';

export type MissionHistoryCharacter =
  | 'Phoenix Carter'
  | 'Celeste Morgan'
  | 'Phoenix Carter & Celeste Morgan';

export type MissionHistoryCategory =
  | 'Story Objective'
  | 'World Mission'
  | 'Shared Moment';

export type MissionHistoryFilter = 'all' | 'phoenix' | 'celeste' | 'duo';

export interface MissionHistoryEntry {
  id: string;
  objectiveTitle: string;
  missionTitle: string;
  summary: string;
  characterName: MissionHistoryCharacter;
  category: MissionHistoryCategory;
  district: string;
  completedAtLabel: string;
  rewardCash: number;
  rewardReputation: number;
  choiceLabel?: string;
}

const STORAGE_KEY = 'urbanverse_mission_history_v1';
const MAX_HISTORY_ENTRIES = 120;

const STUDIO_PLACEHOLDER = '__PRANAV_PC_GAME_STUDIO_BRAND__';

/**
 * Guarantees all mission history text uses Phoenix Carter and Celeste Morgan
 * while preserving the PRANAV PC GAME STUDIO brand name if referenced.
 */
export function sanitizeMissionHistoryNames(text: string): string {
  if (!text) return '';
  return text
    .replace(/PRANAV\s+PC\s+GAME\s+STUDIO/gi, STUDIO_PLACEHOLDER)
    .replace(/\bPranav\s+Carter\b/gi, 'Phoenix Carter')
    .replace(/\bPranav\b/gi, 'Phoenix Carter')
    .replace(/\bChandrima\s+Morgan\b/gi, 'Celeste Morgan')
    .replace(/\bChandrima\b/gi, 'Celeste Morgan')
    .replace(new RegExp(STUDIO_PLACEHOLDER, 'g'), 'PRANAV PC GAME STUDIO');
}

export function normalizeHistoryCharacter(
  raw: string | PlayableCharacterId
): MissionHistoryCharacter {
  const lower = String(raw).trim().toLowerCase();
  if (
    (lower.includes('phoenix') || lower.includes('pranav')) &&
    (lower.includes('celeste') || lower.includes('chandrima'))
  ) {
    return 'Phoenix Carter & Celeste Morgan';
  }
  if (lower === 'celeste' || lower.includes('celeste') || lower.includes('chandrima')) {
    return 'Celeste Morgan';
  }
  if (lower === 'phoenix') {
    return CHARACTER_DISPLAY_NAMES.phoenix as MissionHistoryCharacter;
  }
  return 'Phoenix Carter';
}

export function formatInGameClock(hourOfDay: number): string {
  const normalized = ((hourOfDay % 24) + 24) % 24;
  const hours = Math.floor(normalized);
  const mins = Math.floor((normalized - hours) * 60);
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour.toString().padStart(2, '0')}:${mins
    .toString()
    .padStart(2, '0')} ${ampm}`;
}

export function createMissionHistoryEntry(params: {
  id: string;
  objectiveTitle: string;
  missionTitle: string;
  summary: string;
  characterName: string | PlayableCharacterId;
  category: MissionHistoryCategory;
  district: string;
  hourOfDay: number;
  rewardCash?: number;
  rewardReputation?: number;
  choiceLabel?: string;
}): MissionHistoryEntry {
  return {
    id: params.id,
    objectiveTitle: sanitizeMissionHistoryNames(params.objectiveTitle),
    missionTitle: sanitizeMissionHistoryNames(params.missionTitle),
    summary: sanitizeMissionHistoryNames(params.summary),
    characterName: normalizeHistoryCharacter(params.characterName),
    category: params.category,
    district: sanitizeMissionHistoryNames(params.district),
    completedAtLabel: formatInGameClock(params.hourOfDay),
    rewardCash: Math.max(0, Math.round(params.rewardCash ?? 0)),
    rewardReputation: Math.max(0, Math.round(params.rewardReputation ?? 0)),
    choiceLabel: params.choiceLabel
      ? sanitizeMissionHistoryNames(params.choiceLabel)
      : undefined,
  };
}

export function seedInitialMissionHistory(): MissionHistoryEntry[] {
  return [
    {
      id: 'hist_seed_04_celeste_marina',
      objectiveTitle: 'Synchronized Vice Bay Coastal Telemetry',
      missionTitle: 'Chapter 1: Ferry Arrival at Vice Bay',
      summary:
        'Celeste Morgan calibrated the Marina Pier relay array and shared encrypted shipping manifests with Phoenix Carter.',
      characterName: 'Celeste Morgan',
      category: 'Story Objective',
      district: 'Vice Bay Marina Pier',
      completedAtLabel: '02:45 PM',
      rewardCash: 450,
      rewardReputation: 35,
    },
    {
      id: 'hist_seed_03_duo_espresso',
      objectiveTitle: 'Reviewed Urban Renewal Blueprints at Neon Bites',
      missionTitle: 'Vice Bay Foundations',
      summary:
        'Phoenix Carter and Celeste Morgan mapped out honest business districts across Vice Bay Central and Sunridge.',
      characterName: 'Phoenix Carter & Celeste Morgan',
      category: 'Shared Moment',
      district: 'Ocean Drive Promenade',
      completedAtLabel: '01:20 PM',
      rewardCash: 0,
      rewardReputation: 25,
    },
    {
      id: 'hist_seed_02_phoenix_room',
      objectiveTitle: 'Secured Starter Room & Commercial License',
      missionTitle: 'Chapter 1: First Footing on Urbanverse Island',
      summary:
        'Phoenix Carter registered his rented room in Sunridge Residential and activated his starter bank ledger.',
      characterName: 'Phoenix Carter',
      category: 'World Mission',
      district: 'Sunridge Residential',
      completedAtLabel: '11:30 AM',
      rewardCash: 750,
      rewardReputation: 40,
      choiceLabel: 'Honest Registration Route',
    },
    {
      id: 'hist_seed_01_phoenix_arrival',
      objectiveTitle: 'Arrived at Vice Bay Harbour Ferry Terminal',
      missionTitle: 'Prologue: New Horizon',
      summary:
        'Phoenix Carter stepped off the morning ferry onto Ocean Drive to begin his independent life on Urbanverse Island.',
      characterName: 'Phoenix Carter',
      category: 'Story Objective',
      district: 'Vice Bay Central',
      completedAtLabel: '08:15 AM',
      rewardCash: 500,
      rewardReputation: 30,
    },
  ];
}

export function appendMissionHistoryEntry(
  existing: MissionHistoryEntry[],
  entry: MissionHistoryEntry
): MissionHistoryEntry[] {
  const sanitized: MissionHistoryEntry = {
    ...entry,
    objectiveTitle: sanitizeMissionHistoryNames(entry.objectiveTitle),
    missionTitle: sanitizeMissionHistoryNames(entry.missionTitle),
    summary: sanitizeMissionHistoryNames(entry.summary),
    characterName: normalizeHistoryCharacter(entry.characterName),
    district: sanitizeMissionHistoryNames(entry.district),
    choiceLabel: entry.choiceLabel
      ? sanitizeMissionHistoryNames(entry.choiceLabel)
      : undefined,
  };
  const deduped = existing.filter((item) => item.id !== sanitized.id);
  return [sanitized, ...deduped].slice(0, MAX_HISTORY_ENTRIES);
}

export function filterMissionHistory(
  entries: MissionHistoryEntry[],
  filter: MissionHistoryFilter,
  query: string
): MissionHistoryEntry[] {
  const trimmed = query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (filter === 'phoenix' && entry.characterName !== 'Phoenix Carter') {
      return false;
    }
    if (filter === 'celeste' && entry.characterName !== 'Celeste Morgan') {
      return false;
    }
    if (filter === 'duo' && entry.characterName !== 'Phoenix Carter & Celeste Morgan') {
      return false;
    }
    if (!trimmed) return true;
    const haystack = [
      entry.objectiveTitle,
      entry.missionTitle,
      entry.summary,
      entry.characterName,
      entry.district,
      entry.category,
      entry.choiceLabel ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(trimmed);
  });
}

export function loadMissionHistory(): MissionHistoryEntry[] {
  if (typeof window === 'undefined') {
    return seedInitialMissionHistory();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedInitialMissionHistory();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return seedInitialMissionHistory();
    }
    const cleaned: MissionHistoryEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Partial<MissionHistoryEntry>;
      if (!rec.id || !rec.objectiveTitle) continue;
      cleaned.push({
        id: String(rec.id),
        objectiveTitle: sanitizeMissionHistoryNames(String(rec.objectiveTitle)),
        missionTitle: sanitizeMissionHistoryNames(String(rec.missionTitle ?? 'Urbanverse Campaign')),
        summary: sanitizeMissionHistoryNames(String(rec.summary ?? '')),
        characterName: normalizeHistoryCharacter(String(rec.characterName ?? 'Phoenix Carter')),
        category:
          rec.category === 'World Mission' || rec.category === 'Shared Moment'
            ? rec.category
            : 'Story Objective',
        district: sanitizeMissionHistoryNames(String(rec.district ?? 'Vice Bay Central')),
        completedAtLabel: String(rec.completedAtLabel ?? '12:00 PM'),
        rewardCash: typeof rec.rewardCash === 'number' ? Math.max(0, rec.rewardCash) : 0,
        rewardReputation:
          typeof rec.rewardReputation === 'number' ? Math.max(0, rec.rewardReputation) : 0,
        choiceLabel: rec.choiceLabel
          ? sanitizeMissionHistoryNames(String(rec.choiceLabel))
          : undefined,
      });
    }
    return cleaned.length > 0 ? cleaned.slice(0, MAX_HISTORY_ENTRIES) : seedInitialMissionHistory();
  } catch {
    return seedInitialMissionHistory();
  }
}

export function persistMissionHistory(entries: MissionHistoryEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)));
  } catch {
    // ignore storage quota errors
  }
}
