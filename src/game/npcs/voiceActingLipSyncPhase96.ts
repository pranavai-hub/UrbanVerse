import { CommunicationStyleId, NpcFullPersonalityProfile } from './npcPersonalityPhase93';
import { EmotionalDimensionId, EmotionalStateVector } from './emotionalSocialPhase91';

// ============================================================================
// PHASE 96 — ADVANCED REALISTIC VOICE ACTING, DIALOGUE DELIVERY & LIP-SYNC
// Individual voice profiles for named cast + deterministic seeded profiles for
// 600,000 identities, 8 emotional delivery modulations, phoneme/viseme timeline
// generator synchronised to real playback duration, bounded LRU voice asset
// cache, DialoguePerformanceController coordinating audio/lip/face/body/subs,
// story-only cinematic camera cues, and strict LOD + mobile performance caps.
// ============================================================================

export type VocalToneId =
  | 'warm'
  | 'crisp'
  | 'bright'
  | 'calm'
  | 'deep'
  | 'measured'
  | 'energetic'
  | 'expressive';

export type AccentRegionId =
  | 'coastal_neutral'
  | 'pacific_urban'
  | 'atlantic_classic'
  | 'mediterranean_soft'
  | 'south_asian_english'
  | 'east_asian_english'
  | 'nordic_crisp'
  | 'hispanic_warm';

export type EmotionalVoiceMoodId =
  | 'happiness'
  | 'sadness'
  | 'surprise'
  | 'curiosity'
  | 'frustration'
  | 'concern'
  | 'excitement'
  | 'calmness';

export const ALL_EMOTIONAL_VOICE_MOODS: readonly EmotionalVoiceMoodId[] = [
  'happiness',
  'sadness',
  'surprise',
  'curiosity',
  'frustration',
  'concern',
  'excitement',
  'calmness',
] as const;

export type VisemeId =
  | 'rest'
  | 'open_ah'
  | 'wide_ee'
  | 'round_oo'
  | 'pressed_mbp'
  | 'teeth_fv'
  | 'alveolar_tdn'
  | 'soft_s';

export interface VisemeFrame {
  viseme: VisemeId;
  startSec: number;
  endSec: number;
  jawOpen: number; // 0..1
  lipRound: number; // 0..1
  lipSpread: number; // 0..1
  intensity: number; // 0..1
}

export interface LipSyncSample {
  viseme: VisemeId;
  jawOpen: number;
  lipRound: number;
  lipSpread: number;
  isSpeaking: boolean;
  progress01: number;
}

export interface NpcVoiceProfile {
  npcId: string;
  voiceIdentity: string;
  pitch: number; // 0.7..1.3
  rate: number; // 0.75..1.25
  vocalTone: VocalToneId;
  accent: AccentRegionId;
  pronunciationStyle: 'clear' | 'relaxed' | 'clipped' | 'melodic';
  emotionalExpressiveness01: number; // 0..1
  pauseScale: number; // 0.7..1.4
  communicationStyle: CommunicationStyleId;
  preferredLang: string;
  isNamedProfile: boolean;
}

export interface EmotionalVoiceDeliveryParams {
  mood: EmotionalVoiceMoodId;
  pitch: number;
  rate: number;
  pauseMs: number;
  emphasis01: number;
  volume01: number;
}

export interface SubtitleCue {
  text: string;
  startSec: number;
  endSec: number;
  speakerName: string;
}

export interface StoryCameraCue {
  shouldUseCinematicCamera: boolean;
  shotKind: 'none' | 'over_shoulder' | 'medium_closeup' | 'two_shot' | 'reaction_push';
  fovDeg: number;
  transitionMs: number;
  distanceM: number;
}

export interface VoiceAssetEntry {
  cacheKey: string;
  npcId: string;
  byteSizeEstimate: number;
  format: 'pcm_stream' | 'opus_compressed' | 'tts_cue_metadata';
  lastAccessedMs: number;
  loaded: boolean;
}

export interface TtsProviderAdapter {
  readonly providerId: string;
  readonly isExternalConfigured: boolean;
  synthesize(params: {
    text: string;
    profile: NpcVoiceProfile;
    delivery: EmotionalVoiceDeliveryParams;
    signal?: AbortSignal;
  }): Promise<{
    mode: 'external_audio' | 'browser_tts' | 'text_only_fallback';
    durationSec: number;
    audioUrl?: string;
    reason?: string;
  }>;
  stop(): void;
}

export interface DialoguePerformanceState {
  state: 'idle' | 'preparing' | 'speaking' | 'paused' | 'interrupted' | 'completed';
  npcId: string | null;
  speakerName: string;
  text: string;
  mood: EmotionalVoiceMoodId;
  elapsedSec: number;
  durationSec: number;
  visemeTimeline: VisemeFrame[];
  subtitleCues: SubtitleCue[];
  activeSubtitle: string;
  currentLipSync: LipSyncSample;
  gestureHint: 'none' | 'explain' | 'nod' | 'wave' | 'open_palm' | 'listen_tilt';
  headNodIntensity01: number;
  gazeLockPartner: boolean;
  cameraCue: StoryCameraCue;
  voiceSourceMode: 'external_audio' | 'browser_tts' | 'text_only_fallback';
  voiceProviderStatus: string;
}

export const PHASE96_LIPSYNC_LOD_M = {
  fullVisemeMaxM: 20,
  simplifiedJawMaxM: 50,
} as const;

export function resolveVoiceLipSyncLod(
  distanceMeters: number,
  isMobile = false
): 'full_viseme' | 'simplified_jaw' | 'none' {
  const fullMax = isMobile ? 14 : PHASE96_LIPSYNC_LOD_M.fullVisemeMaxM;
  const simpMax = isMobile ? 34 : PHASE96_LIPSYNC_LOD_M.simplifiedJawMaxM;
  if (distanceMeters < fullMax) return 'full_viseme';
  if (distanceMeters < simpMax) return 'simplified_jaw';
  return 'none';
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return (lo + hi) * 0.5;
  return Math.max(lo, Math.min(hi, v));
}

function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export const NAMED_NPC_VOICE_PROFILES: Record<string, NpcVoiceProfile> = {
  phoenix_carter: {
    npcId: 'phoenix_carter',
    voiceIdentity: 'urbanverse_phoenix_baritone',
    pitch: 0.94,
    rate: 1.0,
    vocalTone: 'crisp',
    accent: 'pacific_urban',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.65,
    pauseScale: 0.95,
    communicationStyle: 'confident',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  celeste_morgan: {
    npcId: 'celeste_morgan',
    voiceIdentity: 'urbanverse_celeste_alto',
    pitch: 1.06,
    rate: 0.98,
    vocalTone: 'warm',
    accent: 'coastal_neutral',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.72,
    pauseScale: 1.05,
    communicationStyle: 'thoughtful',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_arjun_mehta: {
    npcId: 'npc_arjun_mehta',
    voiceIdentity: 'urbanverse_arjun_tenor',
    pitch: 1.02,
    rate: 1.06,
    vocalTone: 'energetic',
    accent: 'south_asian_english',
    pronunciationStyle: 'melodic',
    emotionalExpressiveness01: 0.78,
    pauseScale: 0.9,
    communicationStyle: 'casual',
    preferredLang: 'en-IN',
    isNamedProfile: true,
  },
  npc_maya_lin: {
    npcId: 'npc_maya_lin',
    voiceIdentity: 'urbanverse_maya_clear',
    pitch: 1.08,
    rate: 0.96,
    vocalTone: 'calm',
    accent: 'east_asian_english',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.58,
    pauseScale: 1.08,
    communicationStyle: 'thoughtful',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_dev_kapoor: {
    npcId: 'npc_dev_kapoor',
    voiceIdentity: 'urbanverse_dev_fast',
    pitch: 0.96,
    rate: 1.12,
    vocalTone: 'crisp',
    accent: 'south_asian_english',
    pronunciationStyle: 'clipped',
    emotionalExpressiveness01: 0.62,
    pauseScale: 0.82,
    communicationStyle: 'confident',
    preferredLang: 'en-IN',
    isNamedProfile: true,
  },
  npc_elena_vance: {
    npcId: 'npc_elena_vance',
    voiceIdentity: 'urbanverse_elena_expressive',
    pitch: 1.09,
    rate: 1.01,
    vocalTone: 'bright',
    accent: 'atlantic_classic',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.74,
    pauseScale: 1.0,
    communicationStyle: 'casual',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_priya_nair: {
    npcId: 'npc_priya_nair',
    voiceIdentity: 'urbanverse_priya_warm',
    pitch: 1.03,
    rate: 0.94,
    vocalTone: 'measured',
    accent: 'south_asian_english',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.6,
    pauseScale: 1.12,
    communicationStyle: 'formal',
    preferredLang: 'en-IN',
    isNamedProfile: true,
  },
  npc_marcus_cole: {
    npcId: 'npc_marcus_cole',
    voiceIdentity: 'urbanverse_marcus_deep',
    pitch: 0.86,
    rate: 0.92,
    vocalTone: 'deep',
    accent: 'atlantic_classic',
    pronunciationStyle: 'clipped',
    emotionalExpressiveness01: 0.45,
    pauseScale: 1.14,
    communicationStyle: 'formal',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_liam_brooks: {
    npcId: 'npc_liam_brooks',
    voiceIdentity: 'urbanverse_liam_bright',
    pitch: 0.95,
    rate: 1.05,
    vocalTone: 'energetic',
    accent: 'coastal_neutral',
    pronunciationStyle: 'relaxed',
    emotionalExpressiveness01: 0.76,
    pauseScale: 0.92,
    communicationStyle: 'confident',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_sofia_rossi: {
    npcId: 'npc_sofia_rossi',
    voiceIdentity: 'urbanverse_sofia_melodic',
    pitch: 1.05,
    rate: 1.02,
    vocalTone: 'expressive',
    accent: 'mediterranean_soft',
    pronunciationStyle: 'melodic',
    emotionalExpressiveness01: 0.82,
    pauseScale: 1.0,
    communicationStyle: 'humorous',
    preferredLang: 'en-GB',
    isNamedProfile: true,
  },
  npc_vikram_rao: {
    npcId: 'npc_vikram_rao',
    voiceIdentity: 'urbanverse_vikram_composed',
    pitch: 0.89,
    rate: 0.9,
    vocalTone: 'measured',
    accent: 'south_asian_english',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.42,
    pauseScale: 1.2,
    communicationStyle: 'formal',
    preferredLang: 'en-GB',
    isNamedProfile: true,
  },
  npc_hannah_chen: {
    npcId: 'npc_hannah_chen',
    voiceIdentity: 'urbanverse_hannah_academic',
    pitch: 1.04,
    rate: 0.95,
    vocalTone: 'warm',
    accent: 'east_asian_english',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.64,
    pauseScale: 1.1,
    communicationStyle: 'thoughtful',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_matteo_bellini: {
    npcId: 'npc_matteo_bellini',
    voiceIdentity: 'urbanverse_matteo_polished',
    pitch: 0.91,
    rate: 0.93,
    vocalTone: 'warm',
    accent: 'mediterranean_soft',
    pronunciationStyle: 'melodic',
    emotionalExpressiveness01: 0.68,
    pauseScale: 1.16,
    communicationStyle: 'formal',
    preferredLang: 'en-GB',
    isNamedProfile: true,
  },
  npc_dante_morales: {
    npcId: 'npc_dante_morales',
    voiceIdentity: 'urbanverse_dante_relaxed',
    pitch: 0.92,
    rate: 1.04,
    vocalTone: 'expressive',
    accent: 'hispanic_warm',
    pronunciationStyle: 'relaxed',
    emotionalExpressiveness01: 0.72,
    pauseScale: 0.94,
    communicationStyle: 'humorous',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_meera_patel: {
    npcId: 'npc_meera_patel',
    voiceIdentity: 'urbanverse_meera_steady',
    pitch: 1.07,
    rate: 0.99,
    vocalTone: 'warm',
    accent: 'south_asian_english',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.66,
    pauseScale: 1.02,
    communicationStyle: 'casual',
    preferredLang: 'en-IN',
    isNamedProfile: true,
  },
  npc_chloe_navarro: {
    npcId: 'npc_chloe_navarro',
    voiceIdentity: 'urbanverse_chloe_bright',
    pitch: 1.12,
    rate: 1.05,
    vocalTone: 'bright',
    accent: 'hispanic_warm',
    pronunciationStyle: 'melodic',
    emotionalExpressiveness01: 0.78,
    pauseScale: 0.94,
    communicationStyle: 'casual',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_lucas_silva: {
    npcId: 'npc_lucas_silva',
    voiceIdentity: 'urbanverse_lucas_upbeat',
    pitch: 1.01,
    rate: 1.07,
    vocalTone: 'energetic',
    accent: 'hispanic_warm',
    pronunciationStyle: 'relaxed',
    emotionalExpressiveness01: 0.75,
    pauseScale: 0.9,
    communicationStyle: 'humorous',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
  npc_carlos_mendez: {
    npcId: 'npc_carlos_mendez',
    voiceIdentity: 'urbanverse_carlos_grounded',
    pitch: 0.88,
    rate: 0.93,
    vocalTone: 'deep',
    accent: 'hispanic_warm',
    pronunciationStyle: 'clear',
    emotionalExpressiveness01: 0.5,
    pauseScale: 1.12,
    communicationStyle: 'reserved',
    preferredLang: 'en-US',
    isNamedProfile: true,
  },
};

const TONE_POOL: readonly VocalToneId[] = [
  'warm',
  'crisp',
  'bright',
  'calm',
  'deep',
  'measured',
  'energetic',
  'expressive',
];
const ACCENT_POOL: readonly AccentRegionId[] = [
  'coastal_neutral',
  'pacific_urban',
  'atlantic_classic',
  'mediterranean_soft',
  'south_asian_english',
  'east_asian_english',
  'nordic_crisp',
  'hispanic_warm',
];
const PRON_POOL: readonly NpcVoiceProfile['pronunciationStyle'][] = [
  'clear',
  'relaxed',
  'clipped',
  'melodic',
];

export function resolveNpcVoiceProfile(
  npcId: string,
  personality?: NpcFullPersonalityProfile
): NpcVoiceProfile {
  const named = NAMED_NPC_VOICE_PROFILES[npcId];
  if (named) return named;

  const h = hashStr(npcId);
  const style = personality?.communicationStyle ?? 'casual';
  let pitch = 0.84 + ((h & 0xff) / 255) * 0.34;
  let rate = 0.9 + (((h >>> 8) & 0xff) / 255) * 0.2;
  let pauseScale = 0.92 + (((h >>> 16) & 0xff) / 255) * 0.26;

  if (style === 'confident') {
    rate = clamp(rate + 0.04, 0.8, 1.2);
    pauseScale = clamp(pauseScale - 0.06, 0.78, 1.32);
  } else if (style === 'reserved') {
    rate = clamp(rate - 0.05, 0.78, 1.18);
    pauseScale = clamp(pauseScale + 0.12, 0.85, 1.38);
  } else if (style === 'formal') {
    rate = clamp(rate - 0.03, 0.8, 1.16);
    pauseScale = clamp(pauseScale + 0.08, 0.85, 1.35);
  } else if (style === 'humorous') {
    pitch = clamp(pitch + 0.04, 0.75, 1.25);
  }

  return {
    npcId,
    voiceIdentity: `urbanverse_proc_${(h & 0xffff).toString(16)}`,
    pitch: Number(clamp(pitch, 0.75, 1.26).toFixed(2)),
    rate: Number(clamp(rate, 0.78, 1.22).toFixed(2)),
    vocalTone: TONE_POOL[(h >>> 4) % TONE_POOL.length],
    accent: ACCENT_POOL[(h >>> 12) % ACCENT_POOL.length],
    pronunciationStyle: PRON_POOL[(h >>> 20) % PRON_POOL.length],
    emotionalExpressiveness01: Number((0.4 + (((h >>> 24) & 0xff) / 255) * 0.45).toFixed(2)),
    pauseScale: Number(pauseScale.toFixed(2)),
    communicationStyle: style,
    preferredLang: 'en-US',
    isNamedProfile: false,
  };
}

export function deriveMoodFromEmotionVector(
  vec: EmotionalStateVector,
  surpriseSignal01 = 0
): EmotionalVoiceMoodId {
  const candidates: Array<{ mood: EmotionalVoiceMoodId; score: number }> = [
    { mood: 'surprise', score: clamp(surpriseSignal01, 0, 1) * 0.95 },
    { mood: 'excitement', score: vec.happiness * 0.6 + vec.confidence * 0.4 },
    { mood: 'happiness', score: vec.happiness * 0.85 },
    { mood: 'frustration', score: vec.frustration * 0.95 },
    { mood: 'concern', score: vec.stress * 0.6 + vec.fear * 0.5 },
    { mood: 'curiosity', score: vec.curiosity * 0.88 },
    { mood: 'sadness', score: (1 - vec.happiness) * 0.6 + vec.fatigue * 0.3 },
    { mood: 'calmness', score: (1 - vec.stress) * 0.55 + (1 - vec.frustration) * 0.25 },
  ];
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].mood;
}

const MOOD_MODIFIERS: Record<
  EmotionalVoiceMoodId,
  { pitchDelta: number; rateDelta: number; pauseMs: number; emphasis: number; volume: number }
> = {
  happiness: { pitchDelta: 0.05, rateDelta: 0.04, pauseMs: 180, emphasis: 0.62, volume: 0.95 },
  sadness: { pitchDelta: -0.06, rateDelta: -0.09, pauseMs: 360, emphasis: 0.32, volume: 0.78 },
  surprise: { pitchDelta: 0.09, rateDelta: 0.06, pauseMs: 220, emphasis: 0.8, volume: 1.0 },
  curiosity: { pitchDelta: 0.04, rateDelta: 0.0, pauseMs: 250, emphasis: 0.58, volume: 0.92 },
  frustration: { pitchDelta: -0.02, rateDelta: 0.06, pauseMs: 150, emphasis: 0.76, volume: 0.98 },
  concern: { pitchDelta: -0.03, rateDelta: -0.03, pauseMs: 280, emphasis: 0.52, volume: 0.86 },
  excitement: { pitchDelta: 0.07, rateDelta: 0.09, pauseMs: 140, emphasis: 0.84, volume: 1.0 },
  calmness: { pitchDelta: 0.0, rateDelta: -0.02, pauseMs: 240, emphasis: 0.42, volume: 0.88 },
};

export function computeEmotionalVoiceDelivery(
  profile: NpcVoiceProfile,
  mood: EmotionalVoiceMoodId
): EmotionalVoiceDeliveryParams {
  const m = MOOD_MODIFIERS[mood];
  const scale = 0.5 + profile.emotionalExpressiveness01 * 0.5;
  return {
    mood,
    pitch: Number(clamp(profile.pitch + m.pitchDelta * scale, 0.72, 1.3).toFixed(2)),
    rate: Number(clamp(profile.rate + m.rateDelta * scale, 0.75, 1.25).toFixed(2)),
    pauseMs: Math.round(m.pauseMs * profile.pauseScale),
    emphasis01: Number(clamp(m.emphasis * scale, 0.15, 1.0).toFixed(2)),
    volume01: Number(clamp(m.volume, 0.6, 1.0).toFixed(2)),
  };
}

function charToViseme(ch: string): { viseme: VisemeId; jaw: number; round: number; spread: number } {
  const c = ch.toLowerCase();
  if (c === 'a' || c === 'h') return { viseme: 'open_ah', jaw: 0.72, round: 0.12, spread: 0.25 };
  if (c === 'e' || c === 'i' || c === 'y') return { viseme: 'wide_ee', jaw: 0.34, round: 0.06, spread: 0.72 };
  if (c === 'o' || c === 'u' || c === 'w') return { viseme: 'round_oo', jaw: 0.38, round: 0.86, spread: 0.05 };
  if (c === 'm' || c === 'b' || c === 'p') return { viseme: 'pressed_mbp', jaw: 0.04, round: 0.22, spread: 0.1 };
  if (c === 'f' || c === 'v') return { viseme: 'teeth_fv', jaw: 0.12, round: 0.1, spread: 0.35 };
  if (c === 't' || c === 'd' || c === 'n' || c === 'l' || c === 'r') {
    return { viseme: 'alveolar_tdn', jaw: 0.26, round: 0.15, spread: 0.28 };
  }
  if (c === 's' || c === 'z' || c === 'c') return { viseme: 'soft_s', jaw: 0.16, round: 0.1, spread: 0.45 };
  if (/[a-z]/.test(c)) return { viseme: 'open_ah', jaw: 0.4, round: 0.15, spread: 0.22 };
  return { viseme: 'rest', jaw: 0.0, round: 0.0, spread: 0.0 };
}

/**
 * Generates a deterministic phoneme/viseme animation timeline strictly tied to
 * spoken text cadence, punctuation pauses, and effective speaking rate.
 */
export function buildVisemeTimelineFromText(
  text: string,
  rate = 1.0,
  emphasis01 = 0.6
): { frames: VisemeFrame[]; totalDurationSec: number } {
  const clean = text.trim();
  if (!clean) {
    return { frames: [], totalDurationSec: 0 };
  }
  const safeRate = clamp(rate, 0.7, 1.35);
  const charDur = 0.062 / safeRate;
  const frames: VisemeFrame[] = [];
  let cursor = 0;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === ' ') {
      const gap = charDur * 0.55;
      frames.push({
        viseme: 'rest',
        startSec: cursor,
        endSec: cursor + gap,
        jawOpen: 0.03,
        lipRound: 0,
        lipSpread: 0,
        intensity: 0.05,
      });
      cursor += gap;
      continue;
    }
    if (ch === ',' || ch === ';' || ch === '—') {
      const pause = 0.16 / safeRate;
      frames.push({
        viseme: 'rest',
        startSec: cursor,
        endSec: cursor + pause,
        jawOpen: 0,
        lipRound: 0,
        lipSpread: 0,
        intensity: 0,
      });
      cursor += pause;
      continue;
    }
    if (ch === '.' || ch === '!' || ch === '?') {
      const pause = 0.28 / safeRate;
      frames.push({
        viseme: 'rest',
        startSec: cursor,
        endSec: cursor + pause,
        jawOpen: 0,
        lipRound: 0,
        lipSpread: 0,
        intensity: 0,
      });
      cursor += pause;
      continue;
    }
    const mapped = charToViseme(ch);
    const amp = 0.65 + emphasis01 * 0.35;
    const prev = frames[frames.length - 1];
    if (prev && prev.viseme === mapped.viseme && mapped.viseme !== 'rest') {
      prev.endSec += charDur * 0.8;
      cursor = prev.endSec;
    } else {
      frames.push({
        viseme: mapped.viseme,
        startSec: cursor,
        endSec: cursor + charDur,
        jawOpen: Number((mapped.jaw * amp).toFixed(3)),
        lipRound: Number((mapped.round * amp).toFixed(3)),
        lipSpread: Number((mapped.spread * amp).toFixed(3)),
        intensity: Number(amp.toFixed(3)),
      });
      cursor += charDur;
    }
  }

  return {
    frames,
    totalDurationSec: Number(Math.max(0.25, cursor).toFixed(3)),
  };
}

export function sampleLipSyncAtTime(
  frames: readonly VisemeFrame[],
  elapsedSec: number,
  totalDurationSec: number
): LipSyncSample {
  if (frames.length === 0 || elapsedSec < 0 || elapsedSec >= totalDurationSec) {
    return {
      viseme: 'rest',
      jawOpen: 0,
      lipRound: 0,
      lipSpread: 0,
      isSpeaking: false,
      progress01: elapsedSec >= totalDurationSec && totalDurationSec > 0 ? 1 : 0,
    };
  }
  const active =
    frames.find((f) => elapsedSec >= f.startSec && elapsedSec < f.endSec) ?? frames[frames.length - 1];
  const localSpan = Math.max(0.001, active.endSec - active.startSec);
  const localT = clamp((elapsedSec - active.startSec) / localSpan, 0, 1);
  // Smooth ease envelope so mouth never snaps abruptly
  const env = Math.sin(localT * Math.PI);
  const blend = 0.35 + env * 0.65;
  return {
    viseme: active.viseme,
    jawOpen: Number((active.jawOpen * blend).toFixed(3)),
    lipRound: Number((active.lipRound * blend).toFixed(3)),
    lipSpread: Number((active.lipSpread * blend).toFixed(3)),
    isSpeaking: active.viseme !== 'rest',
    progress01: Number(clamp(elapsedSec / Math.max(0.001, totalDurationSec), 0, 1).toFixed(3)),
  };
}

export function buildSubtitleCues(
  speakerName: string,
  text: string,
  totalDurationSec: number
): SubtitleCue[] {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length === 0) return [];
  const totalChars = sentences.reduce((sum, s) => sum + s.length, 0) || 1;
  let cursor = 0;
  return sentences.map((s, idx) => {
    const share = (s.length / totalChars) * totalDurationSec;
    const end = idx === sentences.length - 1 ? totalDurationSec : cursor + share;
    const cue = {
      text: s,
      startSec: Number(cursor.toFixed(3)),
      endSec: Number(end.toFixed(3)),
      speakerName,
    };
    cursor = end;
    return cue;
  });
}

export function resolveStoryCameraCue(params: {
  isStoryScene: boolean;
  mood: EmotionalVoiceMoodId;
  participantCount: number;
}): StoryCameraCue {
  if (!params.isStoryScene) {
    return {
      shouldUseCinematicCamera: false,
      shotKind: 'none',
      fovDeg: 60,
      transitionMs: 0,
      distanceM: 0,
    };
  }
  if (params.participantCount >= 3) {
    return {
      shouldUseCinematicCamera: true,
      shotKind: 'two_shot',
      fovDeg: 52,
      transitionMs: 650,
      distanceM: 4.2,
    };
  }
  if (params.mood === 'concern' || params.mood === 'surprise' || params.mood === 'sadness') {
    return {
      shouldUseCinematicCamera: true,
      shotKind: 'medium_closeup',
      fovDeg: 44,
      transitionMs: 520,
      distanceM: 2.3,
    };
  }
  return {
    shouldUseCinematicCamera: true,
    shotKind: 'over_shoulder',
    fovDeg: 48,
    transitionMs: 580,
    distanceM: 2.9,
  };
}

export class VoiceAssetCache {
  private readonly entries = new Map<string, VoiceAssetEntry>();
  private readonly maxEntries: number;
  private readonly maxBytes: number;
  private currentBytes = 0;

  constructor(maxEntries = 48, maxBytes = 8 * 1024 * 1024) {
    this.maxEntries = maxEntries;
    this.maxBytes = maxBytes;
  }

  public acquire(
    cacheKey: string,
    npcId: string,
    byteSizeEstimate: number,
    format: VoiceAssetEntry['format'] = 'tts_cue_metadata'
  ): VoiceAssetEntry {
    const existing = this.entries.get(cacheKey);
    if (existing) {
      existing.lastAccessedMs = Date.now();
      return existing;
    }
    const safeBytes = Math.max(0, byteSizeEstimate);
    while (
      this.entries.size >= this.maxEntries ||
      this.currentBytes + safeBytes > this.maxBytes
    ) {
      const oldestKey = this.pickOldestKey();
      if (!oldestKey) break;
      this.release(oldestKey);
    }
    const entry: VoiceAssetEntry = {
      cacheKey,
      npcId,
      byteSizeEstimate: safeBytes,
      format,
      lastAccessedMs: Date.now(),
      loaded: true,
    };
    this.entries.set(cacheKey, entry);
    this.currentBytes += safeBytes;
    return entry;
  }

  private pickOldestKey(): string | null {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [k, v] of this.entries.entries()) {
      if (v.lastAccessedMs < oldestTime) {
        oldestTime = v.lastAccessedMs;
        oldestKey = k;
      }
    }
    return oldestKey;
  }

  public release(cacheKey: string): boolean {
    const existing = this.entries.get(cacheKey);
    if (!existing) return false;
    existing.loaded = false;
    this.currentBytes = Math.max(0, this.currentBytes - existing.byteSizeEstimate);
    return this.entries.delete(cacheKey);
  }

  public clearAll(): void {
    this.entries.clear();
    this.currentBytes = 0;
  }

  public getStats(): { entryCount: number; totalBytes: number; maxBytes: number } {
    return {
      entryCount: this.entries.size,
      totalBytes: this.currentBytes,
      maxBytes: this.maxBytes,
    };
  }
}

export class DialoguePerformanceController {
  public readonly assetCache = new VoiceAssetCache();
  private state: DialoguePerformanceState = {
    state: 'idle',
    npcId: null,
    speakerName: '',
    text: '',
    mood: 'calmness',
    elapsedSec: 0,
    durationSec: 0,
    visemeTimeline: [],
    subtitleCues: [],
    activeSubtitle: '',
    currentLipSync: { viseme: 'rest', jawOpen: 0, lipRound: 0, lipSpread: 0, isSpeaking: false, progress01: 0 },
    gestureHint: 'none',
    headNodIntensity01: 0,
    gazeLockPartner: false,
    cameraCue: { shouldUseCinematicCamera: false, shotKind: 'none', fovDeg: 60, transitionMs: 0, distanceM: 0 },
    voiceSourceMode: 'text_only_fallback',
    voiceProviderStatus: 'awaiting_external_tts_config',
  };
  private adapter: TtsProviderAdapter | null = null;

  public setTtsAdapter(adapter: TtsProviderAdapter | null): void {
    this.adapter = adapter;
  }

  public startPerformance(params: {
    npcId: string;
    speakerName: string;
    text: string;
    personality?: NpcFullPersonalityProfile;
    mood?: EmotionalVoiceMoodId;
    isStoryScene?: boolean;
    participantCount?: number;
    speakViaBrowserTts?: boolean;
    voiceSourceMode?: DialoguePerformanceState['voiceSourceMode'];
  }): DialoguePerformanceState {
    const profile = resolveNpcVoiceProfile(params.npcId, params.personality);
    const mood = params.mood ?? 'calmness';
    const delivery = computeEmotionalVoiceDelivery(profile, mood);
    const { frames, totalDurationSec } = buildVisemeTimelineFromText(
      params.text,
      delivery.rate,
      delivery.emphasis01
    );
    const subtitleCues = buildSubtitleCues(params.speakerName, params.text, totalDurationSec);
    const cameraCue = resolveStoryCameraCue({
      isStoryScene: Boolean(params.isStoryScene),
      mood,
      participantCount: params.participantCount ?? 2,
    });

    this.assetCache.acquire(
      `cue:${params.npcId}:${hashStr(params.text).toString(16)}_${params.text.length}`,
      params.npcId,
      Math.max(128, params.text.length * 4),
      'tts_cue_metadata'
    );

    const hasBrowserSpeech =
      typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.speechSynthesis?.speak === 'function';
    const voiceSourceMode: DialoguePerformanceState['voiceSourceMode'] =
      params.voiceSourceMode ??
      (this.adapter?.isExternalConfigured
        ? 'external_audio'
        : params.speakViaBrowserTts && hasBrowserSpeech
          ? 'browser_tts'
          : 'text_only_fallback');

    const gestureHint: DialoguePerformanceState['gestureHint'] =
      mood === 'excitement' || mood === 'happiness'
        ? 'open_palm'
        : mood === 'concern' || mood === 'curiosity'
          ? 'listen_tilt'
          : 'explain';

    this.state = {
      state: 'speaking',
      npcId: params.npcId,
      speakerName: params.speakerName,
      text: params.text,
      mood,
      elapsedSec: 0,
      durationSec: totalDurationSec,
      visemeTimeline: frames,
      subtitleCues,
      activeSubtitle: subtitleCues[0]?.text ?? params.text,
      currentLipSync: sampleLipSyncAtTime(frames, 0, totalDurationSec),
      gestureHint,
      headNodIntensity01: mood === 'happiness' || mood === 'calmness' ? 0.45 : 0.25,
      gazeLockPartner: true,
      cameraCue,
      voiceSourceMode,
      voiceProviderStatus: this.adapter?.isExternalConfigured
        ? 'external_provider_configured'
        : hasBrowserSpeech
          ? 'browser_tts_fallback_ready'
          : 'text_only_external_tts_unconfigured',
    };
    return this.getSnapshot();
  }

  public step(dtSec: number, distanceMeters = 4, isMobile = false): DialoguePerformanceState {
    if (this.state.state !== 'speaking') {
      return this.getSnapshot();
    }
    const safeDt = Math.max(0, Math.min(0.25, dtSec));
    const nextElapsed = this.state.elapsedSec + safeDt;
    const lod = resolveVoiceLipSyncLod(distanceMeters, isMobile);

    const activeCue = this.state.subtitleCues.find(
      (c) => nextElapsed >= c.startSec && nextElapsed <= c.endSec
    );

    if (nextElapsed >= this.state.durationSec) {
      this.state = {
        ...this.state,
        state: 'completed',
        elapsedSec: this.state.durationSec,
        activeSubtitle: this.state.subtitleCues[this.state.subtitleCues.length - 1]?.text ?? '',
        currentLipSync: { viseme: 'rest', jawOpen: 0, lipRound: 0, lipSpread: 0, isSpeaking: false, progress01: 1 },
        gestureHint: 'none',
        headNodIntensity01: 0,
      };
      return this.getSnapshot();
    }

    const fullLip = sampleLipSyncAtTime(
      this.state.visemeTimeline,
      nextElapsed,
      this.state.durationSec
    );
    const lip =
      lod === 'full_viseme'
        ? fullLip
        : lod === 'simplified_jaw'
          ? { ...fullLip, lipRound: 0, lipSpread: 0 }
          : { viseme: 'rest' as VisemeId, jawOpen: 0, lipRound: 0, lipSpread: 0, isSpeaking: true, progress01: fullLip.progress01 };

    this.state = {
      ...this.state,
      elapsedSec: Number(nextElapsed.toFixed(3)),
      activeSubtitle: activeCue?.text ?? this.state.activeSubtitle,
      currentLipSync: lip,
    };
    return this.getSnapshot();
  }

  public interrupt(): void {
    this.adapter?.stop();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.state = {
      ...this.state,
      state: 'interrupted',
      currentLipSync: { viseme: 'rest', jawOpen: 0, lipRound: 0, lipSpread: 0, isSpeaking: false, progress01: this.state.currentLipSync.progress01 },
      gestureHint: 'none',
      headNodIntensity01: 0,
    };
  }

  public dispose(): void {
    this.interrupt();
    this.assetCache.clearAll();
  }

  public getSnapshot(): DialoguePerformanceState {
    return { ...this.state };
  }
}

export function getEmotionDimensionLabel(mood: EmotionalVoiceMoodId): EmotionalDimensionId {
  switch (mood) {
    case 'happiness':
    case 'excitement':
      return 'happiness';
    case 'frustration':
      return 'frustration';
    case 'concern':
      return 'stress';
    case 'curiosity':
      return 'curiosity';
    case 'sadness':
      return 'fatigue';
    default:
      return 'trust';
  }
}
