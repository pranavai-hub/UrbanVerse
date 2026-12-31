import { WeatherState } from '../../types/game';
import {
  EmotionalExpressionSync,
  EmotionalStateVector,
} from './emotionalSocialPhase91';
import { LongTermMemoryRecord, NpcRecognitionResult } from './npcMemoryPhase92';
import {
  NpcFullPersonalityProfile,
  applyStyleFraming,
} from './npcPersonalityPhase93';
import {
  VoiceCapabilities,
  VoiceConversationController,
} from './voiceConversationService';

// ============================================================================
// PHASE 95 — ADVANCED NPC CONVERSATION, NATURAL LANGUAGE & VOICE INTERACTION
// Local NLP intent/entity classifier, follow-up context resolution, knowledge
// boundary gating, anti-repetition contextual generator, server-side Gemini
// client adapter (with timeout/abort & honest fallback classification), and
// modular voice STT/TTS adapters extending Phase 81 VoiceConversationController.
// ============================================================================

export type ConversationIntent =
  | 'greeting'
  | 'directions'
  | 'business_shop'
  | 'job_work'
  | 'weather_event'
  | 'relationship_people'
  | 'mission_story'
  | 'activity_routine'
  | 'entertainment_hobby'
  | 'help_assistance'
  | 'farewell'
  | 'general_chat'
  | 'unclear';

export type ProviderAvailabilityStatus =
  | 'functional'
  | 'simulated'
  | 'unavailable'
  | 'awaiting_configuration';

export interface NlpParseResult {
  intent: ConversationIntent;
  confidence01: number;
  mentionedLocations: string[];
  mentionedCharacters: string[];
  isFollowUp: boolean;
  needsClarification: boolean;
}

export interface ConversationMessageTurn {
  role: 'player' | 'npc';
  speaker: string;
  text: string;
  intent: ConversationIntent;
  source: 'player_text' | 'player_voice' | 'gemini_server' | 'local_nlp_fallback';
  timestampMs: number;
}

export interface NpcConversationContext {
  npcId: string;
  speakerName: string;
  occupation: string;
  settlementName: string;
  currentActivity: string;
  weather: WeatherState;
  gameHour: number;
  personality: NpcFullPersonalityProfile;
  emotion: EmotionalStateVector;
  expressionSync: EmotionalExpressionSync;
  recognition: NpcRecognitionResult;
  memories: readonly LongTermMemoryRecord[];
  history: readonly ConversationMessageTurn[];
  playerMessage: string;
  inputMode?: 'text' | 'voice';
}

export interface NpcDialogueReplyResult {
  reply: string;
  intent: ConversationIntent;
  source: 'gemini_server' | 'local_nlp_fallback';
  providerStatus: ProviderAvailabilityStatus;
  emotionLabel: string;
  voicePitch: number;
  voiceRate: number;
  pauseMsBeforeClose: number;
  suggestedFollowUps: string[];
  rememberedCueUsed: string | null;
}

export interface SttAdapter {
  getStatus(): ProviderAvailabilityStatus;
  startPushToTalk(
    onResult: (transcript: string) => void,
    onError: (msg: string) => void
  ): void;
  stop(): void;
}

export interface TtsAdapter {
  getStatus(): ProviderAvailabilityStatus;
  speak(text: string, opts: { pitch: number; rate: number; onEnd?: () => void }): boolean;
  stop(): void;
}

export interface NlpDialogueProvider {
  generateReply(
    ctx: NpcConversationContext,
    parsed: NlpParseResult,
    signal?: AbortSignal
  ): Promise<NpcDialogueReplyResult>;
}

const KNOWN_LOCATIONS = [
  'vice bay',
  'ocean drive',
  'marina pier',
  'metrovale',
  'sunridge',
  'zenith lake',
  'paradise beach',
  'silver sands',
  'evergreen forest',
  'frostpeak',
  'port royale',
  'dreamland',
  'airport',
  'downtown',
];

const KNOWN_CHARACTERS = ['phoenix', 'celeste', 'marcus', 'elena', 'viktor', 'maya', 'david'];

const INTENT_KEYWORDS: Array<{ intent: ConversationIntent; patterns: RegExp[]; weight: number }> = [
  { intent: 'farewell', patterns: [/\b(bye|goodbye|see you|later|take care|gotta go)\b/i], weight: 0.92 },
  { intent: 'greeting', patterns: [/\b(hi|hello|hey|good morning|good evening|good afternoon|greetings)\b/i], weight: 0.88 },
  { intent: 'directions', patterns: [/\b(where|how do i get|directions|way to|route|map|located|find)\b/i], weight: 0.9 },
  { intent: 'weather_event', patterns: [/\b(weather|rain|storm|sunny|fog|snow|wind|forecast|event|festival)\b/i], weight: 0.88 },
  { intent: 'business_shop', patterns: [/\b(shop|store|cafe|coffee|buy|price|food|eat|market|bakery|business|open)\b/i], weight: 0.86 },
  { intent: 'job_work', patterns: [/\b(job|work|shift|career|occupation|office|busy|do for a living)\b/i], weight: 0.85 },
  { intent: 'mission_story', patterns: [/\b(mission|story|quest|objective|case|signal|lead|clue)\b/i], weight: 0.86 },
  { intent: 'relationship_people', patterns: [/\b(celeste|phoenix|friend|family|know|trust|remember|people)\b/i], weight: 0.82 },
  { intent: 'activity_routine', patterns: [/\b(doing|plans|routine|today|tonight|going|schedule|heading)\b/i], weight: 0.8 },
  { intent: 'entertainment_hobby', patterns: [/\b(hobby|hobbies|music|fun|weekend|movie|sport|favorite|like)\b/i], weight: 0.82 },
  { intent: 'help_assistance', patterns: [/\b(help|assist|advice|tip|recommend|stuck|need)\b/i], weight: 0.82 },
];

export function classifyPlayerIntentAndEntities(
  message: string,
  history: readonly ConversationMessageTurn[] = []
): NlpParseResult {
  const clean = message.trim();
  const lower = clean.toLowerCase();

  if (clean.length < 2 || /^[^a-z0-9]+$/i.test(clean)) {
    return {
      intent: 'unclear',
      confidence01: 0.15,
      mentionedLocations: [],
      mentionedCharacters: [],
      isFollowUp: false,
      needsClarification: true,
    };
  }

  const mentionedLocations = KNOWN_LOCATIONS.filter((loc) => lower.includes(loc));
  const mentionedCharacters = KNOWN_CHARACTERS.filter((ch) => lower.includes(ch));

  const isFollowUp =
    /^(and|also|what about|how about|why|really|tell me more|there|that|it)\b/i.test(clean) &&
    history.length > 0;

  let bestIntent: ConversationIntent = 'general_chat';
  let bestScore = 0.35;

  for (const rule of INTENT_KEYWORDS) {
    let hits = 0;
    for (const re of rule.patterns) {
      if (re.test(clean)) hits++;
    }
    if (hits > 0 && rule.weight > bestScore) {
      bestScore = rule.weight;
      bestIntent = rule.intent;
    }
  }

  if (bestIntent === 'general_chat' && isFollowUp) {
    const prevNpcTurn = [...history].reverse().find((t) => t.role === 'npc');
    if (prevNpcTurn && prevNpcTurn.intent !== 'unclear') {
      bestIntent = prevNpcTurn.intent;
      bestScore = 0.68;
    }
  }

  // Short ambiguous fragment with no clear keywords
  if (
    bestIntent === 'general_chat' &&
    clean.split(/\s+/).length <= 2 &&
    mentionedLocations.length === 0 &&
    mentionedCharacters.length === 0
  ) {
    return {
      intent: 'unclear',
      confidence01: 0.3,
      mentionedLocations,
      mentionedCharacters,
      isFollowUp,
      needsClarification: true,
    };
  }

  return {
    intent: bestIntent,
    confidence01: bestScore,
    mentionedLocations,
    mentionedCharacters,
    isFollowUp,
    needsClarification: false,
  };
}

export function deriveVoiceProfileFromEmotionAndPersonality(
  emotion: EmotionalStateVector,
  personality: NpcFullPersonalityProfile
): { pitch: number; rate: number; pauseMsBeforeClose: number } {
  let pitch = 0.96 + (personality.axes.friendliness - 0.5) * 0.14;
  let rate = 0.95 + (personality.axes.confidence - 0.5) * 0.14;
  let pauseMsBeforeClose = 240;

  if (emotion.fatigue > 0.65) {
    rate -= 0.1;
    pitch -= 0.05;
    pauseMsBeforeClose = 420;
  } else if (emotion.happiness > 0.72) {
    rate += 0.08;
    pitch += 0.07;
  } else if (emotion.stress > 0.62 || emotion.fear > 0.55) {
    rate += 0.1;
    pauseMsBeforeClose = 180;
  }

  return {
    pitch: Number(Math.max(0.75, Math.min(1.25, pitch)).toFixed(2)),
    rate: Number(Math.max(0.78, Math.min(1.22, rate)).toFixed(2)),
    pauseMsBeforeClose,
  };
}

const MAX_RECENT_REPLY_NPCS = 250;
const recentLocalReplies = new Map<string, string[]>();

export function generateLocalContextualReply(
  ctx: NpcConversationContext,
  parsed: NlpParseResult
): NpcDialogueReplyResult {
  const voice = deriveVoiceProfileFromEmotionAndPersonality(ctx.emotion, ctx.personality);
  const style = ctx.personality.communicationStyle;
  const recentList = recentLocalReplies.get(ctx.npcId) ?? [];
  const variant = recentList.length;

  const isLocalKnowledge =
    parsed.mentionedLocations.length === 0 ||
    parsed.mentionedLocations.some((l) => ctx.settlementName.toLowerCase().includes(l)) ||
    parsed.mentionedLocations.some((l) => l === 'vice bay' || l === 'marina pier' || l === 'ocean drive') ||
    ctx.recognition.tier === 'canonical_partner';

  const remembered = ctx.memories.find((m) => m.relevance01 >= 0.28) ?? null;
  let coreLine = '';
  let rememberedCueUsed: string | null = null;
  let suggestedFollowUps: string[] = ['How is your day going?', 'Any places nearby?'];

  if (parsed.needsClarification) {
    coreLine = 'I want to make sure I heard you right — are you asking about directions, local spots, or my work around here?';
    suggestedFollowUps = ['Where is Marina Pier?', 'What do you do for work?', 'How is the weather?'];
  } else if (parsed.intent === 'greeting') {
    if (ctx.recognition.tier === 'canonical_partner') {
      coreLine = `Good to hear you, Phoenix. Conditions in ${ctx.settlementName} are steady while I'm ${ctx.currentActivity.replace(/_/g, ' ')}.`;
    } else if (ctx.recognition.tier === 'rival') {
      coreLine = `Keep it brief. I'm busy with ${ctx.currentActivity.replace(/_/g, ' ')} here in ${ctx.settlementName}.`;
    } else if (
      ctx.recognition.tier === 'friend' ||
      ctx.recognition.tier === 'close_friend' ||
      ctx.recognition.tier === 'family'
    ) {
      coreLine = `Good seeing you again in ${ctx.settlementName}! ${remembered ? `Still thinking about when ${remembered.summary.toLowerCase()}.` : 'How have things been?'}`;
      if (remembered) rememberedCueUsed = remembered.summary;
    } else {
      coreLine = `Hello there. I'm ${ctx.speakerName}, working as a ${ctx.occupation} around ${ctx.settlementName}.`;
    }
    suggestedFollowUps = ['What are you working on?', 'Any good places to visit?', 'How is the weather?'];
  } else if (parsed.intent === 'directions') {
    const rawDest = parsed.mentionedLocations[0] ?? 'marina pier';
    const dest = rawDest.replace(/\b\w/g, (ch) => ch.toUpperCase());
    if (!isLocalKnowledge && ctx.personality.axes.cautiousness > 0.45) {
      coreLine = `I don't travel to ${dest} often enough to give exact turns, so I'd check the world map before heading out.`;
    } else {
      coreLine = `To reach ${dest}, follow the main coastal avenue out of ${ctx.settlementName} and watch for the transit signs.`;
    }
    suggestedFollowUps = ['What is open near there?', 'Anything else happening today?'];
  } else if (parsed.intent === 'weather_event') {
    coreLine =
      ctx.weather === 'storm' || ctx.weather === 'heavy_rain' || ctx.weather === 'rain'
        ? `It's ${ctx.weather.replace(/_/g, ' ')} over ${ctx.settlementName} right now, so I'm keeping my outdoor stops short.`
        : `Weather is ${ctx.weather.replace(/_/g, ' ')} around ${ctx.settlementName} — pretty comfortable for walking or errands.`;
    suggestedFollowUps = ['What are your plans later?', 'Any good cafes nearby?'];
  } else if (parsed.intent === 'business_shop') {
    const biz = ctx.personality.preferences.favoriteBusinesses[0] ?? 'Neon Bites Café';
    coreLine = `If you want somewhere reliable near ${ctx.settlementName}, I usually stop by ${biz}.`;
    suggestedFollowUps = ['How do I get there?', 'What do you like to do after work?'];
  } else if (parsed.intent === 'job_work') {
    coreLine = `I'm a ${ctx.occupation} here in ${ctx.settlementName}, currently focused on ${ctx.currentActivity.replace(/_/g, ' ')}.`;
    suggestedFollowUps = ['What are your hobbies?', 'Any tips for around here?'];
  } else if (parsed.intent === 'entertainment_hobby') {
    const hobby = ctx.personality.preferences.hobbies[0] ?? 'coastal walks';
    const music = ctx.personality.preferences.favoriteMusic;
    coreLine = `Off shift I enjoy ${hobby} and listening to ${music}. Helps me unwind after a long day.`;
    suggestedFollowUps = ['Favorite spot in the city?', 'What are you working on today?'];
  } else if (parsed.intent === 'relationship_people') {
    if (parsed.mentionedCharacters.includes('celeste')) {
      coreLine =
        ctx.recognition.tier === 'canonical_partner'
          ? `Always right here with you on comms, Phoenix. We'll take Vice Bay one lead at a time.`
          : `Celeste Morgan? Everyone knows she handles comms around Vice Bay — sharp and reliable.`;
    } else if (ctx.recognition.tier === 'rival') {
      coreLine = `I keep my distance after our last disagreement. Clear communication helps if we're working through it.`;
    } else if (remembered) {
      coreLine = `I still remember: ${remembered.summary}. People around ${ctx.settlementName} don't forget good turns easily.`;
      rememberedCueUsed = remembered.summary;
    } else {
      coreLine = `Folks in ${ctx.settlementName} stick together when the city gets busy. Trust builds one conversation at a time.`;
    }
    suggestedFollowUps = ['How is your day going?', 'Any local news?'];
  } else if (parsed.intent === 'mission_story') {
    coreLine =
      ctx.recognition.tier === 'canonical_partner'
        ? `Check the active objective marker on your map — I'll keep tracking ${ctx.settlementName} traffic and relays.`
        : `I mostly focus on my own work as a ${ctx.occupation}, so I wouldn't know the inside details of your mission.`;
    suggestedFollowUps = ['Where is the nearest landmark?', 'How is the weather?'];
  } else if (parsed.intent === 'help_assistance') {
    coreLine =
      ctx.recognition.willingnessToHelp01 > 0.45
        ? `Happy to help. Around ${ctx.settlementName}, keep an eye on the main map markers and stop by ${ctx.personality.preferences.favoriteLocations[0] ?? 'Ocean Drive Promenade'}.`
        : `I'm a bit stretched thin right now, so I can only point you toward the main map directory.`;
  } else if (parsed.intent === 'farewell') {
    coreLine = `Take care out there in ${ctx.settlementName}. Catch you next time.`;
    suggestedFollowUps = [];
  } else {
    coreLine = `Just taking ${ctx.settlementName} in stride while ${ctx.currentActivity.replace(/_/g, ' ')}. My main goal right now is to ${ctx.personality.personalGoal}.`;
    suggestedFollowUps = ['What do you do for work?', 'Any favorite places nearby?'];
  }

  let formatted = applyStyleFraming(coreLine, style, variant);
  // Anti-repetition check
  if (recentList.includes(formatted)) {
    formatted = applyStyleFraming(
      `${coreLine} Always good checking in around ${ctx.settlementName}.`,
      style,
      variant + 1
    );
  }
  recentList.push(formatted);
  if (recentList.length > 6) recentList.shift();
  if (!recentLocalReplies.has(ctx.npcId) && recentLocalReplies.size >= MAX_RECENT_REPLY_NPCS) {
    const oldestKey = recentLocalReplies.keys().next().value;
    if (oldestKey) recentLocalReplies.delete(oldestKey);
  }
  recentLocalReplies.set(ctx.npcId, recentList);

  return {
    reply: formatted,
    intent: parsed.intent,
    source: 'local_nlp_fallback',
    providerStatus: 'simulated',
    emotionLabel: ctx.expressionSync.dominantEmotion,
    voicePitch: voice.pitch,
    voiceRate: voice.rate,
    pauseMsBeforeClose: voice.pauseMsBeforeClose,
    suggestedFollowUps,
    rememberedCueUsed,
  };
}

export class HybridServerNpcDialogueProvider implements NlpDialogueProvider {
  private lastProviderStatus: ProviderAvailabilityStatus = 'awaiting_configuration';

  public getLastProviderStatus(): ProviderAvailabilityStatus {
    return this.lastProviderStatus;
  }

  public async generateReply(
    ctx: NpcConversationContext,
    parsed: NlpParseResult,
    signal?: AbortSignal
  ): Promise<NpcDialogueReplyResult> {
    const localFallback = generateLocalContextualReply(ctx, parsed);
    if (typeof fetch === 'undefined') {
      this.lastProviderStatus = 'simulated';
      return localFallback;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7500);
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    try {
      const response = await fetch('/api/npc-dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          speaker: ctx.speakerName,
          occupation: ctx.occupation,
          settlement: ctx.settlementName,
          topic: parsed.intent,
          playerMessage: ctx.playerMessage.slice(0, 280),
          personalityStyle: ctx.personality.communicationStyle,
          emotionLabel: ctx.expressionSync.dominantEmotion,
          recognitionLabel: ctx.recognition.label,
          relationshipSummary: ctx.recognition.rememberedSummary ?? '',
          memorySummaries: ctx.memories.slice(0, 3).map((m) => m.summary),
          activity: ctx.currentActivity,
          weather: ctx.weather,
          history: ctx.history.slice(-4).map((t) => ({ role: t.role, text: t.text })),
          intent: parsed.intent,
        }),
      });

      if (!response.ok) {
        this.lastProviderStatus = 'unavailable';
        return { ...localFallback, providerStatus: 'unavailable' };
      }

      const data = (await response.json()) as {
        reply?: string;
        source?: 'gemini_server' | 'local_fallback';
        providerStatus?: string;
      };

      if (data.source === 'gemini_server' && typeof data.reply === 'string' && data.reply.trim()) {
        this.lastProviderStatus = 'functional';
        return {
          ...localFallback,
          reply: data.reply.trim(),
          source: 'gemini_server',
          providerStatus: 'functional',
        };
      }

      this.lastProviderStatus = 'awaiting_configuration';
      return {
        ...localFallback,
        source: 'local_nlp_fallback',
        providerStatus: 'awaiting_configuration',
      };
    } catch {
      if (signal?.aborted) {
        return {
          ...localFallback,
          source: 'local_nlp_fallback',
          providerStatus: this.lastProviderStatus,
        };
      }
      this.lastProviderStatus = 'simulated';
      return {
        ...localFallback,
        source: 'local_nlp_fallback',
        providerStatus: 'simulated',
      };
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
    }
  }
}

export class BrowserVoiceAdapterBridge implements SttAdapter, TtsAdapter {
  public readonly controller: VoiceConversationController;

  constructor(controller?: VoiceConversationController) {
    this.controller = controller ?? new VoiceConversationController(null);
  }

  public probeStatus(): VoiceCapabilities {
    return this.controller.getCapabilities();
  }

  public getStatus(): ProviderAvailabilityStatus {
    const st = this.controller.getCapabilities();
    if (st.hasSpeechRecognitionApi || st.hasSpeechSynthesisApi) {
      return st.permissionState === 'denied' ? 'unavailable' : 'functional';
    }
    return 'unavailable';
  }

  public startPushToTalk(
    onResult: (transcript: string) => void,
    onError: (msg: string) => void
  ): void {
    this.controller.startListeningOnce({
      onTranscript: onResult,
      onError,
    });
  }

  public speak(
    text: string,
    opts: { pitch: number; rate: number; onEnd?: () => void }
  ): boolean {
    return this.controller.speakText(text, {
      pitch: opts.pitch,
      rate: opts.rate,
      onEnd: opts.onEnd,
    });
  }

  public stop(): void {
    this.controller.interrupt();
  }
}
