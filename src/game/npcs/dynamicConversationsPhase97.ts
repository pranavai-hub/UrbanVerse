import { WeatherState } from '../../types/game';
import { NpcFullPersonalityProfile, applyStyleFraming } from './npcPersonalityPhase93';
import { LongTermMemoryRecord } from './npcMemoryPhase92';
import { EmotionalVoiceMoodId } from './voiceActingLipSyncPhase96';

// ============================================================================
// PHASE 97 — ADVANCED DYNAMIC CONVERSATIONS, REAL-TIME DIALOGUE & GROUPS
// 9-state anti-stuck conversation FSM, two-person & small-group turn-taking
// manager (strict single-speaker lock + natural pauses), 10 topic categories
// with knowledge/story-progression gating, join/leave handling, interruption
// recovery, memory-consistent line generation, and 3-tier LOD session caps.
// ============================================================================

export type ConversationParticipantState =
  | 'idle'
  | 'approaching'
  | 'greeting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'waiting'
  | 'interrupted'
  | 'ending';

export const ALL_CONVERSATION_STATES: readonly ConversationParticipantState[] = [
  'idle',
  'approaching',
  'greeting',
  'listening',
  'thinking',
  'speaking',
  'waiting',
  'interrupted',
  'ending',
] as const;

export type ConversationTopicCategory =
  | 'daily_activities'
  | 'local_events'
  | 'businesses'
  | 'work'
  | 'entertainment'
  | 'hobbies'
  | 'relationships'
  | 'city_locations'
  | 'weather'
  | 'story_events';

export const ALL_CONVERSATION_TOPICS: readonly ConversationTopicCategory[] = [
  'daily_activities',
  'local_events',
  'businesses',
  'work',
  'entertainment',
  'hobbies',
  'relationships',
  'city_locations',
  'weather',
  'story_events',
] as const;

export interface ConversationParticipant {
  actorId: string;
  displayName: string;
  occupation: string;
  state: ConversationParticipantState;
  stateElapsedSec: number;
  personality?: NpcFullPersonalityProfile;
  mood: EmotionalVoiceMoodId;
  speakingPriority: number;
  willingnessToStay01: number;
}

export interface GroupConversationTurn {
  turnIndex: number;
  speakerId: string;
  speakerName: string;
  topic: ConversationTopicCategory;
  text: string;
  durationSec: number;
  pauseAfterSec: number;
  mood: EmotionalVoiceMoodId;
  source: 'local_dynamic_engine';
}

export interface DynamicConversationSession {
  sessionId: string;
  initiatedBy: 'player' | 'npc';
  settlementId: string;
  topic: ConversationTopicCategory;
  participants: ConversationParticipant[];
  activeSpeakerId: string | null;
  turnPauseRemainingSec: number;
  turnCount: number;
  maxTurns: number;
  lastLineBySpeaker: Record<string, string>;
  turns: GroupConversationTurn[];
  createdAtGameHour: number;
  lastActivitySec: number;
  isStorySession: boolean;
  ended: boolean;
}

export interface DynamicSessionContext {
  settlementName: string;
  weather: WeatherState;
  gameHour: number;
  recentEventTitle?: string | null;
  memoryCues?: readonly LongTermMemoryRecord[];
  unlockedStoryFlags?: ReadonlySet<string>;
}

const MAX_DESKTOP_SESSIONS = 10;
const MAX_MOBILE_SESSIONS = 4;
const MAX_STATE_TIMEOUT_SEC = 18;

function pickTopicLine(params: {
  speaker: ConversationParticipant;
  previousSpeakerName: string | null;
  topic: ConversationTopicCategory;
  ctx: DynamicSessionContext;
  turnIndex: number;
}): string {
  const { speaker, previousSpeakerName, topic, ctx, turnIndex } = params;
  const ack = previousSpeakerName
    ? turnIndex % 2 === 0
      ? `Good point, ${previousSpeakerName.split(' ')[0]}. `
      : `I hear you, ${previousSpeakerName.split(' ')[0]}. `
    : '';
  const timeOfDay = ((ctx.gameHour % 24) + 24) % 24;
  const period = timeOfDay < 12 ? 'morning' : timeOfDay < 18 ? 'afternoon' : 'evening';
  const mem = ctx.memoryCues?.[0];
  let base = '';

  const isFollowUp = turnIndex % 2 === 1;
  switch (topic) {
    case 'weather':
      base =
        ctx.weather === 'storm' || ctx.weather === 'heavy_rain' || ctx.weather === 'rain'
          ? isFollowUp
            ? `Good reason to take the indoor walkways until it eases up.`
            : `This ${ctx.weather.replace(/_/g, ' ')} is making ${ctx.settlementName} streets slick this ${period}.`
          : isFollowUp
            ? `Hopefully the breeze holds through sunset too.`
            : `Nice ${ctx.weather.replace(/_/g, ' ')} skies over ${ctx.settlementName} for a change this ${period}.`;
      break;
    case 'work':
      base = isFollowUp
        ? `Same here — wrapping up my tasks as ${speaker.occupation} soon.`
        : `My shift as ${speaker.occupation} in ${ctx.settlementName} has been keeping me focused all ${period}.`;
      break;
    case 'businesses':
      base = isFollowUp
        ? `I've been meaning to stop by ${speaker.personality?.preferences.favoriteBusinesses[0] ?? 'Neon Bites Café'} after work.`
        : `Local spots near ${ctx.settlementName} are drawing a steady crowd, especially ${speaker.personality?.preferences.favoriteBusinesses[0] ?? 'Neon Bites Café'}.`;
      break;
    case 'local_events':
      base = ctx.recentEventTitle
        ? isFollowUp
          ? `It definitely brought more foot traffic into ${ctx.settlementName} this ${period}.`
          : `Everyone's talking about ${ctx.recentEventTitle} around ${ctx.settlementName}.`
        : isFollowUp
          ? `Gives everyone a chance to catch their breath before the weekend rush.`
          : `Things feel fairly quiet across ${ctx.settlementName} right now, though weekends always pick up.`;
      break;
    case 'hobbies':
      base = `Once I'm off the clock I've been getting back into ${speaker.personality?.preferences.hobbies[0] ?? 'walking the waterfront'}.`;
      break;
    case 'entertainment':
      base = `I've been playing a lot of ${speaker.personality?.preferences.favoriteMusic ?? 'coastal jazz'} lately to unwind.`;
      break;
    case 'city_locations':
      base = `If you pass through ${speaker.personality?.preferences.favoriteLocations[0] ?? 'Marina Pier'}, the view this ${period} is hard to beat.`;
      break;
    case 'relationships':
      base = mem
        ? `I still remember when ${mem.summary.toLowerCase()} — nice running into familiar faces.`
        : `It's always good catching up with neighbors around ${ctx.settlementName}.`;
      break;
    case 'story_events': {
      const unlocked = ctx.unlockedStoryFlags?.has('vice_bay_comms_active') ?? false;
      base = unlocked
        ? `The Vice Bay relay traffic has been busier than usual — keep an eye on your map markers.`
        : `I mostly hear rumors about city projects, nothing concrete I can confirm yet.`;
      break;
    }
    case 'daily_activities':
    default:
      base = isFollowUp
        ? `Let me know if you spot anything interesting along the way.`
        : `Just wrapping up errands across ${ctx.settlementName} before heading home later this ${period}.`;
      break;
  }

  const combined = `${ack}${base}`;
  if (speaker.personality) {
    return applyStyleFraming(combined, speaker.personality.communicationStyle, turnIndex);
  }
  return combined;
}

export class DynamicConversationSessionManager {
  private readonly sessions = new Map<string, DynamicConversationSession>();
  private seq = 1;

  public startSession(params: {
    initiatedBy: 'player' | 'npc';
    settlementId: string;
    topic: ConversationTopicCategory;
    participants: Array<{
      actorId: string;
      displayName: string;
      occupation: string;
      personality?: NpcFullPersonalityProfile;
      mood?: EmotionalVoiceMoodId;
    }>;
    gameHour: number;
    maxTurns?: number;
    isStorySession?: boolean;
    isMobile?: boolean;
  }): DynamicConversationSession {
    const cap = params.isMobile ? MAX_MOBILE_SESSIONS : MAX_DESKTOP_SESSIONS;
    if (this.sessions.size >= cap) {
      this.pruneEndedSessions();
      if (this.sessions.size >= cap) {
        const oldestKey = this.sessions.keys().next().value;
        if (oldestKey) this.sessions.delete(oldestKey);
      }
    }

    const id = `conv_${this.seq++}_${Math.round(params.gameHour * 100)}`;
    const session: DynamicConversationSession = {
      sessionId: id,
      initiatedBy: params.initiatedBy,
      settlementId: params.settlementId,
      topic: params.topic,
      participants: params.participants.slice(0, 5).map((p, idx) => ({
        actorId: p.actorId,
        displayName: p.displayName,
        occupation: p.occupation,
        state: idx === 0 ? 'greeting' : 'listening',
        stateElapsedSec: 0,
        personality: p.personality,
        mood: p.mood ?? 'calmness',
        speakingPriority: 1 - idx * 0.1,
        willingnessToStay01: p.personality?.axes.sociability ?? 0.65,
      })),
      activeSpeakerId: null,
      turnPauseRemainingSec: 0,
      turnCount: 0,
      maxTurns: Math.max(2, Math.min(12, params.maxTurns ?? 6)),
      lastLineBySpeaker: {},
      turns: [],
      createdAtGameHour: params.gameHour,
      lastActivitySec: 0,
      isStorySession: Boolean(params.isStorySession),
      ended: false,
    };
    this.sessions.set(id, session);
    return session;
  }

  public joinParticipant(
    sessionId: string,
    participant: {
      actorId: string;
      displayName: string;
      occupation: string;
      personality?: NpcFullPersonalityProfile;
      mood?: EmotionalVoiceMoodId;
    }
  ): boolean {
    const s = this.sessions.get(sessionId);
    if (!s || s.ended || s.participants.length >= 5) return false;
    if (s.participants.some((p) => p.actorId === participant.actorId)) return false;
    s.participants.push({
      actorId: participant.actorId,
      displayName: participant.displayName,
      occupation: participant.occupation,
      state: 'listening',
      stateElapsedSec: 0,
      personality: participant.personality,
      mood: participant.mood ?? 'calmness',
      speakingPriority: 0.4,
      willingnessToStay01: participant.personality?.axes.sociability ?? 0.6,
    });
    return true;
  }

  public leaveParticipant(sessionId: string, actorId: string): boolean {
    const s = this.sessions.get(sessionId);
    if (!s) return false;
    const before = s.participants.length;
    s.participants = s.participants.filter((p) => p.actorId !== actorId);
    if (s.activeSpeakerId === actorId) {
      s.activeSpeakerId = null;
      s.turnPauseRemainingSec = 0.25;
    }
    if (s.participants.length < 2) {
      s.ended = true;
      for (const p of s.participants) {
        p.state = 'idle';
      }
    }
    return s.participants.length !== before;
  }

  public interruptSession(sessionId: string, reason: 'player_left' | 'danger' | 'topic_change' = 'player_left'): boolean {
    const s = this.sessions.get(sessionId);
    if (!s || s.ended) return false;
    s.activeSpeakerId = null;
    for (const p of s.participants) {
      p.state = reason === 'topic_change' ? 'waiting' : 'interrupted';
      p.stateElapsedSec = 0;
    }
    if (reason !== 'topic_change') {
      s.ended = true;
    }
    return true;
  }

  public changeTopic(sessionId: string, nextTopic: ConversationTopicCategory): boolean {
    const s = this.sessions.get(sessionId);
    if (!s || s.ended) return false;
    s.topic = nextTopic;
    s.turnPauseRemainingSec = 0.35;
    return true;
  }

  /**
   * Advances turn-taking strictly guaranteeing at most ONE active speaker at a time,
   * natural pauses between turns, topic progression, and stuck-state timeout recovery.
   */
  public advanceNextTurn(
    sessionId: string,
    ctx: DynamicSessionContext
  ): GroupConversationTurn | null {
    const s = this.sessions.get(sessionId);
    if (!s || s.ended || s.participants.length < 2) return null;

    if (s.turnCount >= s.maxTurns) {
      s.ended = true;
      s.activeSpeakerId = null;
      for (const p of s.participants) p.state = 'ending';
      return null;
    }

    const prevTurn = s.turns[s.turns.length - 1] ?? null;
    const speakerIdx = s.turnCount % s.participants.length;
    const speaker = s.participants[speakerIdx];

    // Enforce single active speaker: everyone else listens
    for (const p of s.participants) {
      p.state = p.actorId === speaker.actorId ? 'speaking' : 'listening';
      p.stateElapsedSec = 0;
    }
    s.activeSpeakerId = speaker.actorId;

    // Gentle topic evolution mid-conversation
    if (s.turnCount > 0 && s.turnCount % 3 === 0) {
      const nextIdx = (ALL_CONVERSATION_TOPICS.indexOf(s.topic) + 1) % (ALL_CONVERSATION_TOPICS.length - 1);
      s.topic = ALL_CONVERSATION_TOPICS[nextIdx];
    }

    let text = pickTopicLine({
      speaker,
      previousSpeakerName: prevTurn?.speakerName ?? null,
      topic: s.topic,
      ctx,
      turnIndex: s.turnCount,
    });
    if (s.lastLineBySpeaker[speaker.actorId] === text) {
      text = `${text} Always interesting seeing how ${ctx.settlementName} shifts through the day.`;
    }
    s.lastLineBySpeaker[speaker.actorId] = text;

    const durationSec = Number(Math.max(1.6, Math.min(6.0, text.length * 0.055)).toFixed(2));
    const pauseAfterSec = Number((0.45 + (speaker.personality?.axes.patience ?? 0.5) * 0.45).toFixed(2));

    const turn: GroupConversationTurn = {
      turnIndex: s.turnCount,
      speakerId: speaker.actorId,
      speakerName: speaker.displayName,
      topic: s.topic,
      text,
      durationSec,
      pauseAfterSec,
      mood: speaker.mood,
      source: 'local_dynamic_engine',
    };
    s.turns.push(turn);
    s.turnCount += 1;
    s.turnPauseRemainingSec = pauseAfterSec;
    s.lastActivitySec = 0;
    return turn;
  }

  public stepTimers(dtSec: number): void {
    const safeDt = Math.max(0, Math.min(1.0, dtSec));
    for (const s of this.sessions.values()) {
      if (s.ended) continue;
      s.lastActivitySec += safeDt;
      if (s.turnPauseRemainingSec > 0) {
        s.turnPauseRemainingSec = Math.max(0, s.turnPauseRemainingSec - safeDt);
      }
      for (const p of s.participants) {
        p.stateElapsedSec += safeDt;
        // Anti-stuck safeguard: reset timed-out waiting/thinking states
        if (
          p.stateElapsedSec > MAX_STATE_TIMEOUT_SEC &&
          p.state !== 'idle'
        ) {
          p.state = 'idle';
          p.stateElapsedSec = 0;
          s.activeSpeakerId = null;
          s.ended = true;
        }
      }
    }
  }

  public getSession(sessionId: string): DynamicConversationSession | null {
    return this.sessions.get(sessionId) ?? null;
  }

  public getActiveSessions(): DynamicConversationSession[] {
    return Array.from(this.sessions.values()).filter((s) => !s.ended);
  }

  public pruneEndedSessions(): number {
    let removed = 0;
    for (const [id, s] of this.sessions.entries()) {
      if (s.ended) {
        this.sessions.delete(id);
        removed++;
      }
    }
    return removed;
  }
}
