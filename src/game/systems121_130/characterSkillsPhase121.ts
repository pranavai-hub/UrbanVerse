import { PlayableCharacterId } from '../../types/game';

// ============================================================================
// PHASE 121 — ADVANCED CHARACTER SKILLS, ABILITIES & PROGRESSION SYSTEM
// Uses existing playable characters ('phoenix', 'celeste') with separate
// progression records, 15 gameplay-linked skills, prerequisite skill tree,
// activity-gated XP, mission compatibility (never blocks main story), and
// aggregated background NPC progression.
// ============================================================================

export type SkillCategory121 =
  | 'driving'
  | 'flying'
  | 'swimming'
  | 'athletics'
  | 'strength'
  | 'stamina'
  | 'intelligence'
  | 'technology'
  | 'business'
  | 'negotiation'
  | 'social'
  | 'navigation'
  | 'stealth'
  | 'mechanical'
  | 'leadership';

export interface SkillDefinition121 {
  id: SkillCategory121;
  label: string;
  branch: 'mobility' | 'physical' | 'mind_tech' | 'social_econ';
  description: string;
  effectSummary: string;
}

export const SKILL_DEFINITIONS_121: readonly SkillDefinition121[] = [
  { id: 'driving', label: 'Driving', branch: 'mobility', description: 'Road control, cornering, and highway poise.', effectSummary: 'Improves vehicle handling and reduces wear.' },
  { id: 'flying', label: 'Flying', branch: 'mobility', description: 'Simulated aircraft and helicopter steadiness.', effectSummary: 'Smoother aviation controls and weather handling.' },
  { id: 'swimming', label: 'Swimming', branch: 'mobility', description: 'Aquatic pacing and shoreline endurance.', effectSummary: 'Better swim control and slower fatigue in water.' },
  { id: 'navigation', label: 'Navigation', branch: 'mobility', description: 'Route reading across 17 settlements.', effectSummary: 'Faster GPS planning and shortcut insights.' },
  { id: 'athletics', label: 'Athletics', branch: 'physical', description: 'Agility, jump control, and sports balance.', effectSummary: 'Boosts movement responsiveness and sports results.' },
  { id: 'strength', label: 'Strength', branch: 'physical', description: 'Carrying poise and physical fitness simulation.', effectSummary: 'Supports heavier gear comfort and sports play.' },
  { id: 'stamina', label: 'Stamina', branch: 'physical', description: 'Sustained running and daily endurance.', effectSummary: 'Reduces sprint fatigue and boosts recovery.' },
  { id: 'stealth', label: 'Stealth', branch: 'physical', description: 'Quiet movement and low-profile gameplay.', effectSummary: 'Lower detection radius during stealth missions.' },
  { id: 'intelligence', label: 'Intelligence', branch: 'mind_tech', description: 'Academic reasoning and planning depth.', effectSummary: 'Accelerates learning XP and exam scores.' },
  { id: 'technology', label: 'Technology', branch: 'mind_tech', description: 'Diagnostics, telecoms, and digital systems.', effectSummary: 'Improves device repair and tech project payouts.' },
  { id: 'mechanical', label: 'Mechanical', branch: 'mind_tech', description: 'Engines, brakes, and workshop knowledge.', effectSummary: 'Lowers vehicle maintenance and repair costs.' },
  { id: 'business', label: 'Business', branch: 'social_econ', description: 'Store operations and commercial strategy.', effectSummary: 'Improves business revenue efficiency.' },
  { id: 'negotiation', label: 'Negotiation', branch: 'social_econ', description: 'Value-focused deals and contract terms.', effectSummary: 'Unlocks better retail and workshop discounts.' },
  { id: 'social', label: 'Social', branch: 'social_econ', description: 'Warm citizen rapport and conversation depth.', effectSummary: 'Opens extra dialogue options and friendship XP.' },
  { id: 'leadership', label: 'Leadership', branch: 'social_econ', description: 'Coordinating teams, crews, and civic efforts.', effectSummary: 'Increases mission bonus rewards and morale.' },
] as const;

export interface SkillNodeState121 {
  level: number; // 1 .. 10
  xp: number;
}

export interface AbilityDefinition121 {
  id: string;
  name: string;
  branch: SkillDefinition121['branch'];
  description: string;
  effectLabel: string;
  requiredSkill: SkillCategory121;
  requiredLevel: number;
  prerequisiteAbilityId: string | null;
  skillPointCost: number;
}

export const ABILITY_TREE_121: readonly AbilityDefinition121[] = [
  { id: 'ab_precision_handling', name: 'Precision Handling', branch: 'mobility', description: 'Tighter cornering and braking balance across Vice Bay.', effectLabel: '+8% vehicle control', requiredSkill: 'driving', requiredLevel: 2, prerequisiteAbilityId: null, skillPointCost: 1 },
  { id: 'ab_route_mastery', name: 'Route Mastery', branch: 'mobility', description: 'Enhanced navigation hints and fuel-efficient route choice.', effectLabel: '+10% navigation & fuel savings', requiredSkill: 'navigation', requiredLevel: 3, prerequisiteAbilityId: 'ab_precision_handling', skillPointCost: 1 },
  { id: 'ab_coastal_swimmer', name: 'Coastal Swimmer', branch: 'mobility', description: 'Balanced strokes and stronger buoyancy recovery.', effectLabel: '+12% swimming efficiency', requiredSkill: 'swimming', requiredLevel: 2, prerequisiteAbilityId: null, skillPointCost: 1 },
  { id: 'ab_stamina_stride', name: 'Efficient Stride', branch: 'physical', description: 'Steady breathing while jogging, sprinting, or playing sports.', effectLabel: '+12% stamina efficiency', requiredSkill: 'stamina', requiredLevel: 2, prerequisiteAbilityId: null, skillPointCost: 1 },
  { id: 'ab_quick_gear', name: 'Quick Gear Handling', branch: 'physical', description: 'Faster equipment swapping and lighter pack ergonomics.', effectLabel: 'Instant equipment swaps', requiredSkill: 'athletics', requiredLevel: 3, prerequisiteAbilityId: 'ab_stamina_stride', skillPointCost: 1 },
  { id: 'ab_smart_diagnostics', name: 'Smart Diagnostics', branch: 'mind_tech', description: 'Spot vehicle and device faults before breakdowns happen.', effectLabel: '-10% repair & service cost', requiredSkill: 'mechanical', requiredLevel: 2, prerequisiteAbilityId: null, skillPointCost: 1 },
  { id: 'ab_systems_architect', name: 'Systems Architect', branch: 'mind_tech', description: 'Solve telecom, energy, and campus technical projects faster.', effectLabel: '+15% tech project rewards', requiredSkill: 'technology', requiredLevel: 3, prerequisiteAbilityId: 'ab_smart_diagnostics', skillPointCost: 1 },
  { id: 'ab_diplomatic_voice', name: 'Diplomatic Voice', branch: 'social_econ', description: 'Warm, constructive phrasing that unlocks extra social options.', effectLabel: '+10% social rapport', requiredSkill: 'social', requiredLevel: 2, prerequisiteAbilityId: null, skillPointCost: 1 },
  { id: 'ab_shrewd_deal', name: 'Fair Deal Negotiator', branch: 'social_econ', description: 'Negotiate smarter prices at shops, garages, and brokers.', effectLabel: '5% shop & garage discount', requiredSkill: 'negotiation', requiredLevel: 3, prerequisiteAbilityId: 'ab_diplomatic_voice', skillPointCost: 1 },
  { id: 'ab_civic_leader', name: 'Civic Leader', branch: 'social_econ', description: 'Inspire teams across businesses and volunteer efforts.', effectLabel: '+8% business & mission bonus', requiredSkill: 'leadership', requiredLevel: 4, prerequisiteAbilityId: 'ab_shrewd_deal', skillPointCost: 2 },
] as const;

export type SkillActivityId121 =
  | 'driving_practice'
  | 'flying_session'
  | 'swimming_lap'
  | 'sports_match'
  | 'education_lesson'
  | 'business_task'
  | 'tech_project'
  | 'social_chat'
  | 'exploration'
  | 'mission_complete'
  | 'garage_maintenance';

const ACTIVITY_SKILL_REWARDS: Record<SkillActivityId121, { primary: SkillCategory121; secondary: SkillCategory121; baseXp: number; label: string }> = {
  driving_practice: { primary: 'driving', secondary: 'navigation', baseXp: 32, label: 'Driving practice' },
  flying_session: { primary: 'flying', secondary: 'navigation', baseXp: 40, label: 'Flight session' },
  swimming_lap: { primary: 'swimming', secondary: 'stamina', baseXp: 28, label: 'Swimming practice' },
  sports_match: { primary: 'athletics', secondary: 'strength', baseXp: 38, label: 'Sports participation' },
  education_lesson: { primary: 'intelligence', secondary: 'leadership', baseXp: 36, label: 'Academic activity' },
  business_task: { primary: 'business', secondary: 'negotiation', baseXp: 35, label: 'Business management' },
  tech_project: { primary: 'technology', secondary: 'mechanical', baseXp: 38, label: 'Technical project' },
  social_chat: { primary: 'social', secondary: 'negotiation', baseXp: 24, label: 'Citizen interaction' },
  exploration: { primary: 'navigation', secondary: 'stamina', baseXp: 26, label: 'Island exploration' },
  mission_complete: { primary: 'leadership', secondary: 'intelligence', baseXp: 70, label: 'Mission completion' },
  garage_maintenance: { primary: 'mechanical', secondary: 'technology', baseXp: 30, label: 'Workshop maintenance' },
};

export interface ProgressionHistoryEntry121 {
  id: string;
  characterId: PlayableCharacterId;
  summary: string;
  xpAwarded: number;
  day: number;
  timestampIso: string;
}

export interface CharacterProgressionProfile121 {
  characterId: PlayableCharacterId;
  displayName: string;
  level: number;
  totalXp: number;
  availableSkillPoints: number;
  skills: Record<SkillCategory121, SkillNodeState121>;
  unlockedAbilityIds: string[];
  history: ProgressionHistoryEntry121[];
}

export interface NpcSkillGroupSummary121 {
  group: 'athletes' | 'drivers' | 'engineers' | 'business_owners' | 'teachers_researchers';
  label: string;
  population: number;
  avgProficiency: number; // 1 .. 100
  primarySkill: SkillCategory121;
}

export interface ProgressionSnapshotP121 {
  version: 1;
  profiles: Record<PlayableCharacterId, CharacterProgressionProfile121>;
  npcGroups: NpcSkillGroupSummary121[];
  historySeq: number;
}

export const MAX_SKILL_LEVEL_121 = 10;
export const MAX_CHAR_LEVEL_121 = 50;

export function xpRequiredForSkillLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_SKILL_LEVEL_121, Math.floor(level)));
  return clamped * 100;
}

export function xpRequiredForCharLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_CHAR_LEVEL_121, Math.floor(level)));
  return 180 + (clamped - 1) * 140;
}

function makeInitialSkills(overrides: Partial<Record<SkillCategory121, number>>): Record<SkillCategory121, SkillNodeState121> {
  const skills = {} as Record<SkillCategory121, SkillNodeState121>;
  for (const def of SKILL_DEFINITIONS_121) {
    skills[def.id] = { level: Math.max(1, Math.min(MAX_SKILL_LEVEL_121, overrides[def.id] ?? 1)), xp: 0 };
  }
  return skills;
}

export class CharacterSkillsPhase121 {
  private profiles: Record<PlayableCharacterId, CharacterProgressionProfile121>;
  private npcGroups: NpcSkillGroupSummary121[];
  private historySeq = 1;
  private activityLedger = new Set<string>();

  constructor() {
    this.profiles = this.createSeedProfiles();
    this.npcGroups = this.createSeedNpcGroups();
  }

  private createSeedProfiles(): Record<PlayableCharacterId, CharacterProgressionProfile121> {
    return {
      phoenix: {
        characterId: 'phoenix',
        displayName: 'Phoenix Carter',
        level: 2,
        totalXp: 210,
        availableSkillPoints: 2,
        skills: makeInitialSkills({ driving: 3, navigation: 2, business: 2, social: 2, stamina: 2, mechanical: 2 }),
        unlockedAbilityIds: ['ab_precision_handling'],
        history: [{ id: 'XP-0000', characterId: 'phoenix', summary: 'Starter driving & civic profile loaded.', xpAwarded: 0, day: 0, timestampIso: new Date().toISOString() }],
      },
      celeste: {
        characterId: 'celeste',
        displayName: 'Celeste Morgan',
        level: 2,
        totalXp: 225,
        availableSkillPoints: 2,
        skills: makeInitialSkills({ intelligence: 3, technology: 3, leadership: 2, negotiation: 2, social: 2, navigation: 2 }),
        unlockedAbilityIds: [],
        history: [{ id: 'XP-0000', characterId: 'celeste', summary: 'Starter architecture & strategy profile loaded.', xpAwarded: 0, day: 0, timestampIso: new Date().toISOString() }],
      },
    };
  }

  private createSeedNpcGroups(): NpcSkillGroupSummary121[] {
    return [
      { group: 'athletes', label: 'Athletes & Sports Clubs', population: 1420, avgProficiency: 68, primarySkill: 'athletics' },
      { group: 'drivers', label: 'Transit & Commercial Drivers', population: 4860, avgProficiency: 71, primarySkill: 'driving' },
      { group: 'engineers', label: 'Engineers & Technicians', population: 2940, avgProficiency: 74, primarySkill: 'technology' },
      { group: 'business_owners', label: 'Business Owners & Merchants', population: 1980, avgProficiency: 66, primarySkill: 'business' },
      { group: 'teachers_researchers', label: 'Teachers & Researchers', population: 1650, avgProficiency: 77, primarySkill: 'intelligence' },
    ];
  }

  public getProfile(characterId: PlayableCharacterId): CharacterProgressionProfile121 {
    const p = this.profiles[characterId];
    return {
      ...p,
      skills: Object.fromEntries(Object.entries(p.skills).map(([k, v]) => [k, { ...v }])) as Record<SkillCategory121, SkillNodeState121>,
      unlockedAbilityIds: [...p.unlockedAbilityIds],
      history: p.history.map((h) => ({ ...h })),
    };
  }

  public getComputedAttributes(characterId: PlayableCharacterId) {
    const p = this.profiles[characterId];
    const has = (id: string) => p.unlockedAbilityIds.includes(id);
    return {
      movementCapability: Number((1 + (p.skills.athletics.level - 1) * 0.025 + (has('ab_quick_gear') ? 0.04 : 0)).toFixed(3)),
      endurance: Number((1 + (p.skills.stamina.level - 1) * 0.03 + (has('ab_stamina_stride') ? 0.12 : 0)).toFixed(3)),
      vehicleControl: Number((1 + (p.skills.driving.level - 1) * 0.03 + (has('ab_precision_handling') ? 0.08 : 0)).toFixed(3)),
      learningRate: Number((1 + (p.skills.intelligence.level - 1) * 0.035).toFixed(3)),
      technicalCapability: Number((1 + (p.skills.technology.level - 1) * 0.035 + (has('ab_systems_architect') ? 0.15 : 0)).toFixed(3)),
      socialDiscountPct: Math.min(18, (p.skills.negotiation.level - 1) * 1.2 + (has('ab_shrewd_deal') ? 5 : 0)),
      fitnessRating: Math.min(100, Math.round(45 + (p.skills.stamina.level + p.skills.athletics.level + p.skills.strength.level) * 2.5)),
      repairDiscountPct: Math.min(25, (p.skills.mechanical.level - 1) * 1.5 + (has('ab_smart_diagnostics') ? 10 : 0)),
    };
  }

  public awardActivityXp(
    characterId: PlayableCharacterId,
    activity: SkillActivityId121,
    options: { day?: number; completionKey?: string; multiplier?: number } = {}
  ): { ok: boolean; reason: string; xpAwarded: number; leveledUp: boolean; skillsRaised: SkillCategory121[] } {
    if (options.completionKey) {
      if (this.activityLedger.has(options.completionKey)) {
        return { ok: false, reason: 'XP already awarded for this completed activity.', xpAwarded: 0, leveledUp: false, skillsRaised: [] };
      }
      this.activityLedger.add(options.completionKey);
      if (this.activityLedger.size > 300) {
        const first = this.activityLedger.values().next().value;
        if (first) this.activityLedger.delete(first);
      }
    }

    const spec = ACTIVITY_SKILL_REWARDS[activity];
    const profile = this.profiles[characterId];
    const mult = Math.max(0.5, Math.min(2.0, Number.isFinite(options.multiplier ?? 1) ? (options.multiplier ?? 1) : 1));
    const intelligenceBonus = 1 + (profile.skills.intelligence.level - 1) * 0.03;
    const totalGrant = Math.round(spec.baseXp * mult * intelligenceBonus);

    const skillsRaised: SkillCategory121[] = [];
    this.addSkillXp(profile, spec.primary, totalGrant, skillsRaised);
    this.addSkillXp(profile, spec.secondary, Math.round(totalGrant * 0.55), skillsRaised);

    profile.totalXp += totalGrant;
    let leveledUp = false;
    while (profile.level < MAX_CHAR_LEVEL_121 && profile.totalXp >= this.cumulativeXpForLevel(profile.level + 1)) {
      profile.level += 1;
      profile.availableSkillPoints += 1;
      leveledUp = true;
    }

    const id = `XP-${String(this.historySeq++).padStart(4, '0')}`;
    const summary = `${spec.label}: +${totalGrant} XP (${spec.primary}${skillsRaised.length ? ` · Lvl Up: ${skillsRaised.join(', ')}` : ''})${leveledUp ? ` · Character Lv.${profile.level}!` : ''}`;
    profile.history.unshift({
      id,
      characterId,
      summary,
      xpAwarded: totalGrant,
      day: options.day ?? 0,
      timestampIso: new Date().toISOString(),
    });
    if (profile.history.length > 40) profile.history.length = 40;

    return { ok: true, reason: summary, xpAwarded: totalGrant, leveledUp, skillsRaised };
  }

  private cumulativeXpForLevel(targetLevel: number): number {
    let sum = 0;
    for (let lv = 1; lv < targetLevel; lv++) sum += xpRequiredForCharLevel(lv);
    return sum;
  }

  private addSkillXp(profile: CharacterProgressionProfile121, skillId: SkillCategory121, amount: number, raised: SkillCategory121[]): void {
    const node = profile.skills[skillId];
    if (node.level >= MAX_SKILL_LEVEL_121) {
      node.xp = 0;
      return;
    }
    node.xp += Math.max(0, Math.round(amount));
    while (node.level < MAX_SKILL_LEVEL_121 && node.xp >= xpRequiredForSkillLevel(node.level)) {
      node.xp -= xpRequiredForSkillLevel(node.level);
      node.level += 1;
      profile.availableSkillPoints += 1;
      raised.push(skillId);
    }
  }

  public canUnlockAbility(characterId: PlayableCharacterId, abilityId: string): { ok: boolean; reason: string } {
    const ability = ABILITY_TREE_121.find((a) => a.id === abilityId);
    if (!ability) return { ok: false, reason: 'Ability not found.' };
    const profile = this.profiles[characterId];
    if (profile.unlockedAbilityIds.includes(abilityId)) return { ok: false, reason: 'Ability already unlocked.' };
    if (ability.prerequisiteAbilityId && !profile.unlockedAbilityIds.includes(ability.prerequisiteAbilityId)) {
      const pre = ABILITY_TREE_121.find((a) => a.id === ability.prerequisiteAbilityId);
      return { ok: false, reason: `Unlock "${pre?.name ?? ability.prerequisiteAbilityId}" first.` };
    }
    const skillLevel = profile.skills[ability.requiredSkill].level;
    if (skillLevel < ability.requiredLevel) {
      return { ok: false, reason: `Requires ${ability.requiredSkill} Lv.${ability.requiredLevel} (current Lv.${skillLevel}).` };
    }
    if (profile.availableSkillPoints < ability.skillPointCost) {
      return { ok: false, reason: `Requires ${ability.skillPointCost} skill point(s).` };
    }
    return { ok: true, reason: 'Ready to unlock.' };
  }

  public unlockAbility(characterId: PlayableCharacterId, abilityId: string, day = 0): { ok: boolean; reason: string } {
    const check = this.canUnlockAbility(characterId, abilityId);
    if (!check.ok) return check;
    const ability = ABILITY_TREE_121.find((a) => a.id === abilityId)!;
    const profile = this.profiles[characterId];
    profile.availableSkillPoints -= ability.skillPointCost;
    profile.unlockedAbilityIds.push(ability.id);
    profile.history.unshift({
      id: `XP-${String(this.historySeq++).padStart(4, '0')}`,
      characterId,
      summary: `Unlocked ability: ${ability.name} (${ability.effectLabel}).`,
      xpAwarded: 0,
      day,
      timestampIso: new Date().toISOString(),
    });
    if (profile.history.length > 40) profile.history.length = 40;
    return { ok: true, reason: `Unlocked ${ability.name}!` };
  }

  /** Optional mission bonus check — ALWAYS allows main story progression regardless of skill level. */
  public evaluateMissionSkillOption(characterId: PlayableCharacterId, skill: SkillCategory121, recommendedLevel: number) {
    const lv = this.profiles[characterId].skills[skill].level;
    return {
      mainStoryBlocked: false,
      bonusOptionUnlocked: lv >= recommendedLevel,
      currentLevel: lv,
      recommendedLevel,
      note: lv >= recommendedLevel
        ? `Optional ${skill} approach unlocked (Lv.${lv}).`
        : `Standard mission path remains open (${skill} Lv.${lv}/${recommendedLevel} for bonus approach).`,
    };
  }

  public getNpcSkillGroups(): NpcSkillGroupSummary121[] {
    return this.npcGroups.map((g) => ({ ...g }));
  }

  public stepNpcProgressionDay(): void {
    for (const g of this.npcGroups) {
      g.avgProficiency = Math.min(98, Number((g.avgProficiency + 0.15).toFixed(2)));
    }
  }

  public getAuditSummary() {
    return {
      skillsCount: SKILL_DEFINITIONS_121.length,
      abilitiesCount: ABILITY_TREE_121.length,
      phoenixLevel: this.profiles.phoenix.level,
      celesteLevel: this.profiles.celeste.level,
      npcGroupsCount: this.npcGroups.length,
    };
  }

  public exportSnapshot(): ProgressionSnapshotP121 {
    return {
      version: 1,
      profiles: {
        phoenix: this.getProfile('phoenix'),
        celeste: this.getProfile('celeste'),
      },
      npcGroups: this.getNpcSkillGroups(),
      historySeq: this.historySeq,
    };
  }

  public importSnapshot(raw: unknown): boolean {
    if (!raw || typeof raw !== 'object') return false;
    const snap = raw as Partial<ProgressionSnapshotP121>;
    if (snap.version !== 1 || !snap.profiles) return false;
    for (const cid of ['phoenix', 'celeste'] as PlayableCharacterId[]) {
      const incoming = snap.profiles[cid];
      if (!incoming || typeof incoming !== 'object') continue;
      const base = this.profiles[cid];
      const safeSkills = { ...base.skills };
      if (incoming.skills && typeof incoming.skills === 'object') {
        for (const def of SKILL_DEFINITIONS_121) {
          const item = incoming.skills[def.id];
          if (item && Number.isFinite(item.level) && Number.isFinite(item.xp)) {
            safeSkills[def.id] = {
              level: Math.max(1, Math.min(MAX_SKILL_LEVEL_121, Math.floor(item.level))),
              xp: Math.max(0, Math.floor(item.xp)),
            };
          }
        }
      }
      const validIds = new Set(ABILITY_TREE_121.map((a) => a.id));
      const safeUnlocked = Array.isArray(incoming.unlockedAbilityIds)
        ? [...new Set(incoming.unlockedAbilityIds.filter((id) => typeof id === 'string' && validIds.has(id)))]
        : base.unlockedAbilityIds;
      this.profiles[cid] = {
        characterId: cid,
        displayName: base.displayName,
        level: Number.isFinite(incoming.level) ? Math.max(1, Math.min(MAX_CHAR_LEVEL_121, Math.floor(incoming.level))) : base.level,
        totalXp: Number.isFinite(incoming.totalXp) ? Math.max(0, Math.floor(incoming.totalXp)) : base.totalXp,
        availableSkillPoints: Number.isFinite(incoming.availableSkillPoints) ? Math.max(0, Math.floor(incoming.availableSkillPoints)) : base.availableSkillPoints,
        skills: safeSkills,
        unlockedAbilityIds: safeUnlocked,
        history: Array.isArray(incoming.history) ? incoming.history.slice(0, 40) : base.history,
      };
    }
    if (Array.isArray(snap.npcGroups) && snap.npcGroups.length > 0) {
      this.npcGroups = snap.npcGroups.map((g) => ({
        ...g,
        avgProficiency: Number.isFinite(g.avgProficiency) ? Math.max(1, Math.min(100, g.avgProficiency)) : 65,
      }));
    }
    if (typeof snap.historySeq === 'number' && Number.isFinite(snap.historySeq)) {
      this.historySeq = Math.max(1, Math.floor(snap.historySeq));
    }
    return true;
  }
}
